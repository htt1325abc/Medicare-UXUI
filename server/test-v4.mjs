import { test, mock, after } from 'node:test'
import assert from 'node:assert/strict'
delete process.env.DATABASE_URL
process.env.MED_DB = 'memory://'
mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-21T11:17:00+07:00') })
const { setup, db, transaction, rows, one, today } = await import('./db.mjs')
const { service } = await import('./service.mjs')
const call = (op, b, t) => transaction(() => service(op, b, t))
const login = async (user, site = '') =>
  (await call('login', { site, email: user + '@medicare.test', password: 'Medicare2026!' })).token
const data = (t) => call('data', {}, t)
await setup()
const [p, d, a, other] = await Promise.all(['patient', 'doctor', 'admin', 'binh'].map((v) => login(v)))
await call(
  'staff',
  { level: 'Lễ tân', email: 'desk@medicare.test', name: 'Quầy', password: 'Medicare2026!' },
  a,
)
const desk = await login('desk')
after(async () => {
  await db.close()
  mock.timers.reset()
})
test('Arrival passes are scoped, expire, rotate, and cannot be redeemed twice', async () => {
  const { id } = await call('sampleVisit', {}, a)
  const issue = () => call('issuePass', { id }, p)
  const preview = (code) => call('previewPass', { code }, desk)
  await assert.rejects(call('issuePass', { id }, other), { status: 403 })
  await assert.rejects(call('issuePass', { id: 1 }, p), { status: 409 })
  const first = await issue()
  await assert.rejects(call('previewPass', first, d), { status: 403 })
  await assert.rejects(call('previewPass', first, p), { status: 403 })
  await assert.rejects(preview('bad'), { status: 400 })
  assert.equal((await preview('MCQR-' + first.code)).id, id)
  mock.timers.tick(300001)
  await assert.rejects(preview(first.code), { status: 409 })
  const old = await issue()
  const { code } = await issue()
  await assert.rejects(preview(old.code), { status: 409 })
  assert.deepEqual(Object.keys(await preview(code)).sort(), ['doctor', 'hour', 'id', 'patient'])
  assert.ok(!JSON.stringify(await data(desk)).includes(code))
  await assert.rejects(call('acceptPass', { id: 1, code }, a))
  const results = await Promise.allSettled([desk, a].map((t) => call('acceptPass', { id, code }, t)))
  assert.equal(results.filter((x) => x.status === 'fulfilled').length, 1)
  assert.equal((await rows('select * from visit_queue where appointment=$1', id)).length, 1)
  await assert.rejects(preview(code))
  await call('queueAction', { id, action: 'withdraw', version: 1, key: 'undo', reason: 'Thử thu hồi' }, desk)
  await assert.rejects(preview(code))
  const second = await issue()
  await rows("update appointments set status='cancelled' where id=$1", id)
  await assert.rejects(preview(second.code))
})
