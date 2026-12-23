// Read-only smoke test against the deployed web/API endpoint. Only creates and closes test sessions.
import { strict as assert } from 'node:assert'
import { once } from 'node:events'
import WebSocket from 'ws'
const { TEAM_URL } = process.env
if (!TEAM_URL) throw Error('Specify TEAM_URL')
const { origin } = new URL(TEAM_URL)
assert.ok(origin.startsWith('https://'))
const call = async (op, body = {}, token = '', expected = 200, from = origin) => {
  const r = await fetch(origin + '/api/' + op, {
    method: 'POST',
    headers: { Origin: from, 'content-type': 'application/json', authorization: 'Bearer ' + token },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  })
  assert.equal(r.status, expected, op + ' responded ' + r.status)
  return r.ok ? r.json() : null
}
const tokens = []
let ws
try {
  const ready = await fetch(origin + '/healthz', { signal: AbortSignal.timeout(120000) })
  assert.equal(ready.status, 200)
  const html = await (await fetch(origin)).text()
  const entry = html.match(/src="(\/_expo\/static\/js\/web\/(?:index|entry)-[^"]+)"/)?.[1]
  assert.ok(entry)
  const js = await (await fetch(origin + entry)).text()
  assert.ok(!js.includes('teamLogin') && js.includes('makeRecovery'))
  assert.ok(js.includes('createSite'))
  const directory = await call('siteDirectory')
  assert.ok(directory.sites.every((s) => s.active) && directory.sites.some((s) => s.code === 'DN'))
  await call('teamLogin', { role: 'patient' }, '', 401)
  await call('register', { email: 'invalid' }, '', 400)
  await call('otp', {}, '', 401)
  await call('login', {}, '', 403, 'https://example.invalid')
  const snapshots = []
  for (const role of ['patient', 'doctor', 'admin']) {
    const password = process.env[role.toUpperCase() + '_PASSWORD']
    if (!password) throw Error('Set PATIENT_PASSWORD, DOCTOR_PASSWORD and ADMIN_PASSWORD')
    const result = await call('login', { email: role + '@medicare.test', password })
    tokens.push(result.token)
    const data = await call('data', {}, result.token)
    assert.equal(data.me.role, role)
    assert.equal(data.team, false)
    assert.equal(data.me.site.code, 'DN')
    assert.ok(data.doctors.every((doc) => Number.isInteger(doc.reviewCount)))
    if (role === 'admin') assert.ok(Array.isArray(data.ledger.entries))
    else assert.equal(data.ledger, null)
    if (role === 'doctor') assert.deepEqual(data.reviews, [])
    snapshots.push(data)
  }
  assert.equal(snapshots[2].results.length, 0)
  assert.ok(
    snapshots[0].appointments.some(
      (a) =>
        snapshots[1].appointments.some((b) => b.id === a.id) &&
        snapshots[2].appointments.some((c) => c.id === a.id),
    ),
  )
  await call('tables', { table: 'appointments' }, tokens[0], 403)
  await call('tables', { table: 'appointments' }, tokens[2])
  ws = new WebSocket(origin.replace(/^https:/, 'wss:') + '/updates', { origin, handshakeTimeout: 8000 })
  await once(ws, 'open', { signal: AbortSignal.timeout(10000) })
  ws.send(JSON.stringify({ token: tokens[0] }))
  // Ping and confirm a working WSS connection without touching the shared appointments.
  const pong = once(ws, 'pong', { signal: AbortSignal.timeout(8000) })
  ws.ping()
  await pong
  console.log('HTTPS, WSS, direct logins, role permissions and shared appointments passed')
} finally {
  ws?.close()
  for (const token of tokens) await call('logout', {}, token)
}
