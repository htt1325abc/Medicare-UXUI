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
test('Cash reconciliation is transactional, isolated from online payments and visit dates', async () => {
  const id = 1 // confirmed tomorrow
  for (const denied of [d, desk, p]) {
    assert.equal((await data(denied)).ledger, null)
    await assert.rejects(call('openCash', { amount: 0 }, denied), { status: 403 })
    await assert.rejects(call('tables', { table: 'ledger' }, denied), { status: 403 })
  }
  await assert.rejects(call('collect', { id }, a), { status: 409 })
  await assert.rejects(call('openCash', { amount: -1 }, a), { status: 400 })
  const { id: shift } = await call('openCash', { amount: '100000' }, a)
  await assert.rejects(call('openCash', { amount: 0 }, a), { status: 409 })
  await assert.rejects(call('collect', { id, shift }, desk), { status: 403 })
  const calls = await Promise.allSettled([1, 2].map(() => call('collect', { id, shift }, a)))
  assert.equal(calls.filter((r) => r.status === 'fulfilled').length, 1)
  const state = (await data(a)).ledger
  assert.equal(state.entries.length, 1)
  assert.equal(state.entries[0].day, today())
  assert.equal(Number(state.shifts[0].net), 200000)
  const close = { id: shift, amount: 299000, entries: 1 }
  await assert.rejects(call('closeCash', { ...close, entries: 0 }, a), { status: 409 })
  await assert.rejects(call('closeCash', close, a), { status: 400 })
  await assert.rejects(call('closeCash', { ...close, reason: 'Test' }, desk), { status: 403 })
  assert.equal((await call('closeCash', { ...close, reason: 'Thử lệch quầy' }, a)).delta, -1000)
  await assert.rejects(call('closeCash', close, a), { status: 409 })
  await call('cancel', { id, reason: 'Thử hoàn' }, a)
  await assert.rejects(call('refund', { id, shift }, a), { status: 409 })
  const next = await call('openCash', { amount: 200000 }, a)
  await call('refund', { id, shift: next.id }, a)
  await assert.rejects(call('refund', { id, shift: next.id }, a))
  const slot = (await data(p)).slots.find((x) => x.day === today(3) && x.doctor === 2)
  const book = await call('hold', { id: slot.id, key: 'bank-1' }, p)
  await call('pay', { id: book.id, method: 'bank', code: 'KHAMMOI20' }, p)
  await call('pay', { id: book.id, method: 'bank' }, p)
  await call('reject', { id: book.id, reason: 'Hết ca' }, d)
  await call('refund', { id: book.id }, a)
  const after = (await data(a)).ledger
  assert.equal(after.entries.length, 4)
  assert.deepEqual(
    after.entries.map((x) => x.amount),
    [160000, 160000, 200000, 200000],
  )
  assert.equal(after.entries[0].shift, null)
  assert.equal(Number(after.shifts[0].net), -200000)
  assert.equal(Number(after.shifts[1].expected), 300000)
  assert.equal((await call('closeCash', { id: next.id, amount: 0, entries: 1 }, a)).delta, 0)
  const ExcelJS = (await import('exceljs')).default
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(Buffer.from((await call('xlsx', { days: 7 }, a)).content, 'base64'))
  assert.deepEqual(wb.getWorksheet('Sổ thu hoàn').lastRow.values.slice(8), [360000, 360000, 0])
})
test('One review per completed visit, owner only, private notes and separate app feedback', async () => {
  const rating = { id: 5, score: 4, tag: 'Lắng nghe', content: 'Nội dung riêng tư' }
  await assert.rejects(call('review', rating, other), { status: 403 })
  await assert.rejects(call('review', rating, d), { status: 403 })
  await assert.rejects(call('review', { ...rating, id: 2 }, p))
  for (const score of [0, 2.5, 6, '3']) await assert.rejects(call('review', { ...rating, score }, p))
  await assert.rejects(call('review', { ...rating, tag: 'Không hợp lệ' }, p))
  await call('appReview', { score: 1, content: 'Góp ý riêng' }, p)
  const writes = await Promise.allSettled([1, 2].map(() => call('review', rating, p)))
  assert.equal(writes.filter((r) => r.status === 'fulfilled').length, 1)
  const r = (await data(a)).reviews.find((x) => x.appointment === 5)
  assert.equal(r.doctor, 2)
  assert.equal(r.owner, 1)
  const response = { id: r.id, reply: 'Đã tiếp nhận' }
  await assert.rejects(call('reply', response, desk), { status: 403 })
  await call('reply', response, a)
  await assert.rejects(call('reply', response, a), { status: 409 })
  assert.equal((await data(p)).reviews.find((x) => x.id === r.id).reply, response.reply)
  for (const t of [d, other, desk]) {
    const snap = await data(t)
    const doc = snap.doctors.find((x) => x.id === 2)
    assert.equal(doc.rating, 4)
    assert.equal(doc.reviewCount, 1)
    assert.deepEqual(doc.tags, [{ tag: rating.tag, count: 1 }])
    assert.ok(!JSON.stringify(snap).includes(rating.content))
    assert.ok(!JSON.stringify(snap).includes(response.reply))
  }
})
