import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const dir = await mkdtemp(join(tmpdir(), 'medicare-test-'))
delete process.env.DATABASE_URL
process.env.MED_DB = dir
const { db, transaction, setup, rows, today } = await import('./db.mjs')
const { service } = await import('./service.mjs')
const call = (op, body, token) => transaction(() => service(op, body, token))
const login = async (name) =>
  (await call('login', { email: name + '@medicare.test', password: 'Medicare2026!' })).token
await setup()
const [patient, doctor, admin, other, second] = await Promise.all(
  ['patient', 'doctor', 'admin', 'lan', 'binh'].map(login),
)
const data = (t) => call('data', {}, t)
const day = today(2)
const slotId = async (h) =>
  (await data(patient)).slots.find((s) => s.hour === h && s.day === day && s.doctor === 2).id
const hold = async (h, key, t = patient) => call('hold', { id: await slotId(h), key }, t)
test.after(async () => {
  await db.close()
  await rm(dir, { recursive: true, force: true })
})
test('role isolation and directory', async () => {
  await assert.rejects(data('bad'))
  await assert.rejects(call('tables', { table: 'slots' }, doctor))
  await assert.rejects(call('slot', { id: 2, day, hour: '17:00' }, patient))
  await call('slot', { id: 2, day, hour: '17:00' }, admin)
  assert.ok(await slotId('17:00'))
  assert.equal((await data(admin)).results.length, 0)
  assert.equal((await data(other)).patients.length, 0)
  assert.ok((await data(patient)).appointments.every((x) => x.patient === 1))
})
test('concurrent booking, idempotency, acceptance, results and AI', async () => {
  const slot = await slotId('08:00')
  const res = await Promise.allSettled([
    call('hold', { id: slot, key: 'same' }, patient),
    call('hold', { id: slot, key: 'second' }, second),
  ])
  assert.deepEqual(
    res.map((x) => x.status),
    ['fulfilled', 'rejected'],
  )
  const { id } = res[0].value
  assert.equal((await hold('08:00', 'same')).id, id)
  await call('pay', { id, method: 'counter' }, patient)
  await assert.rejects(call('confirm', { id }, other))
  await assert.rejects(call('confirm', { id }, patient))
  const race = await Promise.allSettled([
    call('confirm', { id }, doctor),
    call('reject', { id, reason: 'trùng' }, admin),
  ])
  assert.deepEqual(
    race.map((x) => x.status),
    ['fulfilled', 'rejected'],
  )
  await assert.rejects(call('complete', { id, diagnosis: 'demo', notes: 'test' }, admin))
  await assert.rejects(call('summary', { id }, other))
  assert.ok((await call('summary', { id }, doctor)).sources.length)
  await call('complete', { id, diagnosis: 'demo', notes: 'test', drugs: [{ name: 'A', dose: 'B' }] }, doctor)
  assert.ok((await data(patient)).results.some((x) => x.appointment === id))
  assert.ok(!(await data(second)).results.some((x) => x.appointment === id))
  await call('collect', { id }, admin)
  await assert.rejects(call('collect', { id }, admin))
})
test('move, reject, refund and availability', async () => {
  const { id } = await hold('09:30', 'move')
  await call('pay', { id, method: 'bank', code: 'KHAMMOI20' }, patient)
  await call('move', { id, slot: await slotId('10:30') }, patient)
  assert.equal((await data(admin)).appointments.find((x) => x.id === id).fee, 160000)
  await call('reject', { id, reason: 'Đổi ca' }, doctor)
  await call('refund', { id }, admin)
  await assert.rejects(call('refund', { id }, admin))
  const next = await hold('10:30', 'again')
  await call('release', next, patient)
  await assert.rejects(call('pay', { id: next.id, method: 'bank' }, patient))
})
test('expired reservation returns to inventory', async () => {
  const { id } = await hold('14:00', 'expire')
  await rows("update appointments set expires=now()-interval '6 minutes' where id=$1", id)
  await data(patient)
  assert.ok((await hold('14:00', 'new')).id !== id)
})
test('private conversations and personal records', async () => {
  await call('message', { id: 2, content: 'Tin nhắn 123' }, patient)
  assert.equal((await data(doctor)).messages.at(-1).content, 'Tin nhắn 123')
  assert.ok(!(await data(admin)).messages.length)
  await call('personal', { kind: 'metric', content: { name: 'demo' } }, patient)
  assert.ok(!(await data(second)).personal.length)
  await assert.rejects(call('message', { id: 2, content: 'X' }, admin))
})
test('discount preview, clinical note, lab result and export permissions', async () => {
  const { id } = await hold('15:30', 'lab')
  assert.equal((await call('quote', { id, code: 'khamMoi20' }, patient)).fee, 160000)
  await call('pay', { id, method: 'counter' }, patient)
  await call('confirm', { id }, admin)
  await call('complete', { id, diagnosis: 'Mẫu', notes: 'Đã ghi nhận.', lab: 'Xét nghiệm mẫu' }, doctor)
  assert.equal((await data(patient)).results[0].lab, 'Xét nghiệm mẫu')
  await assert.rejects(call('xlsx', { days: 7 }, patient))
  const x = await call('xlsx', { days: 7 }, admin)
  assert.equal(Buffer.from(x.content, 'base64').subarray(0, 2).toString(), 'PK')
})
