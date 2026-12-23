// Persist a real queue and a pending draft, expire an invitation while the server is
// down, then verify both startup reconciliation and the signed patient view.
import { spawn } from 'node:child_process'
import WebSocket from 'ws'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const dir = await mkdtemp(join(tmpdir(), 'medicare-restart-'))
const env = { ...process.env, PORT: '0', HOST: '127.0.0.1', MED_DB: dir, DATABASE_URL: '' }
const cwd = new URL('.', import.meta.url)
let child, base
async function start(minute = 23) {
  child = spawn(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
 import {mock} from 'node:test'
 mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-21T11:${minute}:00+07:00')})
 await import('./api.mjs')
 `,
    ],
    { env, cwd, stdio: ['ignore', 'pipe', 'inherit'] },
  )
  const [ready] = await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(() => {
      throw Error('Server stopped before ready')
    }),
  ])
  base = 'http://127.0.0.1:' + String(ready).match(/port: (\d+)/)[1]
}
async function stop() {
  child.kill('SIGTERM')
  const [code] = await once(child, 'exit')
  assert.equal(code, 0)
}
const call = async (op, b, t = '') => {
  const res = await fetch(base + '/api/' + op, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t },
    body: JSON.stringify(b),
  })
  const data = await res.json()
  assert.ok(res.ok, data.error)
  return data
}
try {
  await start(17)
  const [a, d, p, next] = await Promise.all(
    ['admin', 'doctor', 'patient', 'binh'].map(
      async (r) => (await call('login', { email: r + '@medicare.test', password: 'Medicare2026!' })).token,
    ),
  )
  const { id } = await call('sampleVisit', {}, a)
  for (const [version, action] of ['checkin', 'call', 'start'].entries())
    await call('queueAction', { id, version, action, key: action }, version ? d : a)
  const content = { diagnosis: 'QA', notes: 'V3', drugs: [] }
  await call('saveDraft', { id, version: 0, content }, d)
  const day = '2026-12-22'
  for (const patient of [p, next])
    await call('waitForSlot', { doctor: 2, starts: day, ends: day, period: 'evening' }, patient)
  await call('slot', { day, id: 2, hour: '18:30' }, d)
  assert.equal((await call('data', {}, p)).waiting[0].state, 'offered')
  await stop()
  await start()
  assert.equal((await call('data', {}, next)).waiting[0].state, 'offered')
  assert.equal((await call('data', {}, p)).waiting[0].state, 'expired')
  const draft = (await call('data', {}, d)).drafts[0]
  assert.equal(draft.content.notes, content.notes)
  await call('complete', { id, version: draft.version, ...content }, d)
  await stop()
  await start()
  assert.ok(
    (await call('data', {}, p)).results.some((x) => x.appointment === id && x.notes === content.notes),
  )
  const doctor = await call('data', {}, d)
  assert.equal(doctor.queue.find((x) => x.appointment === id).state, 'done')
  assert.equal(doctor.drafts.length, 0)
  assert.equal((await call('data', {}, a)).results.length, 0)
  const credentials = { email: 'branch@example.test', password: 'ClinicTest!', site: 'WS' }
  await call(
    'createSite',
    { ...credentials, name: 'Cơ sở WS', code: 'WS', manager: 'Quản lý', address: 'Số 2' },
    a,
  )
  const branch = (await call('login', credentials)).token
  const second = { ...credentials, email: 'doctor@medicare.test' }
  const doc = await call(
    'doctor',
    { ...second, name: 'BS tại WS', specialty: 1, years: 1, fee: 120000, visible: true },
    branch,
  )
  assert.equal(doc.id, 2)
  const secondDoctor = (await call('login', second)).token
  const inbox = [[], [], []]
  const sockets = [p, d, secondDoctor].map((token, i) => {
    const s = new WebSocket(base.replace('http:', 'ws:') + '/updates')
    s.on('message', (m) => inbox[i].push(m.toString()))
    s.once('open', () => s.send(JSON.stringify({ token })))
    return s
  })
  try {
    const wait = (s) => once(s, 'message', { signal: AbortSignal.timeout(5000) })
    await Promise.all(sockets.map((s) => once(s, 'open', { signal: AbortSignal.timeout(5000) })))
    await new Promise((r) => setTimeout(r, 150))
    const received = wait(sockets[1])
    sockets[0].send(JSON.stringify({ to: 2, signal: { probe: 'DN' } }))
    const [m] = await received
    assert.deepEqual(JSON.parse(m), { signal: { probe: 'DN' }, from: 1 })
    const refreshed = wait(sockets[2])
    await call('slot', { id: doc.id, day, hour: '10:00' }, branch)
    await refreshed
    await new Promise((r) => setTimeout(r, 100))
    assert.deepEqual(inbox, [[], [String(m)], ['refresh']])
    console.log('WebSocket signaling and refresh isolated across clinics with overlapping IDs')
  } finally {
    sockets.forEach((s) => s.terminate())
  }
  // Exercise HTTP limits on disposable local accounts, never the hosted service.
  const localRequest = (op, body) =>
    fetch(base + '/api/' + op, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  for (let i = 0; i < 6; i++)
    assert.equal(
      (await localRequest('login', { email: 'unknown@example.test', password: 'rejected' })).status,
      400,
    )
  assert.equal((await localRequest('login', { email: 'Unknown@example.test' })).status, 429)
  assert.equal((await localRequest('login', { email: 'another@example.test' })).status, 400)
  for (let i = 0; i < 10; i++) assert.equal((await localRequest('register', { email: 'bad' })).status, 400)
  assert.equal((await localRequest('register', { email: 'bad' })).status, 429)
  console.log('Login failures and registration throttling verified')
  console.log('Persisted draft, queue, results and invitation handover across restarts passed')
} finally {
  if (child?.exitCode === null) await stop()
  await rm(dir, { recursive: true, force: true })
}
