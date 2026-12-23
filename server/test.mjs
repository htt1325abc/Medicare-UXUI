import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const dir = await mkdtemp(join(tmpdir(), 'medicare-test-'))
delete process.env.DATABASE_URL
process.env.MED_DB = dir
const { db, transaction, setup, rows, one, today } = await import('./db.mjs')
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
let serial = 0
const step = (id, action, version, token, reason = '', key = 'attempt-' + ++serial) =>
  call('queueAction', { id, action, version, key, reason }, token)
const startVisit = async (id, offset = -2) => {
  await rows(
    'update slots set day=$1 where id=(select slot from appointments where id=$2)',
    today(offset),
    id,
  )
  test.mock.timers.enable({ apis: ['Date'], now: Date.parse(today(offset) + 'T18:00:00+07:00') })
  try {
    await step(id, 'checkin', 0, admin)
    await step(id, 'call', 1, doctor)
    await step(id, 'start', 2, doctor)
  } finally {
    test.mock.timers.reset()
  }
}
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
  await assert.rejects(call('complete', { id, diagnosis: 'demo', notes: 'test' }, doctor), /Chưa đến giờ/)
  assert.ok(!(await data(patient)).results.some((x) => x.appointment === id))
  await startVisit(id)
  await call('complete', { id, diagnosis: 'demo', notes: 'test', drugs: [{ name: 'A', dose: 'B' }] }, doctor)
  assert.ok((await data(patient)).results.some((x) => x.appointment === id))
  assert.ok(!(await data(second)).results.some((x) => x.appointment === id))
  const shift = (await call('openCash', { amount: 0 }, admin)).id
  await call('collect', { id, shift }, admin)
  await assert.rejects(call('collect', { id, shift }, admin))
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
  await startVisit(id)
  await call('complete', { id, diagnosis: 'Mẫu', notes: 'Đã ghi nhận.', lab: 'Xét nghiệm mẫu' }, doctor)
  assert.equal((await data(patient)).results[0].lab, 'Xét nghiệm mẫu')
  await assert.rejects(call('xlsx', { days: 7 }, patient))
  const x = await call('xlsx', { days: 7 }, admin)
  assert.equal(Buffer.from(x.content, 'base64').subarray(0, 2).toString(), 'PK')
})
test('family booking checks ownership and separates notes, history and summaries', async () => {
  await call('personal', { kind: 'family', content: { name: 'Hồ sơ Bé An', value: 'Con' } }, patient)
  const ds = await data(patient),
    family = ds.personal.find((x) => x.kind === 'family').id
  const body = { id: await slotId('13:30'), key: 'family', family, symptoms: 'Khám mẫu cho An.' }
  await assert.rejects(call('hold', body, second))
  await assert.rejects(
    call('hold', { ...body, family: ds.personal.find((x) => x.kind === 'metric').id }, patient),
  )
  const { id } = await call('hold', body, patient)
  await assert.rejects(call('personal', { id: family }, patient))
  await call('pay', { id, method: 'counter' }, patient)
  await call('confirm', { id }, doctor)
  assert.equal((await data(doctor)).appointments.find((x) => x.id === id).patient_name, 'Hồ sơ Bé An')
  assert.deepEqual((await call('summary', { id }, doctor)).sources, [])
  await call('move', { id, slot: await slotId('13:00') }, patient)
  await call('confirm', { id }, doctor)
  await startVisit(id, -3)
  await call('complete', { id, diagnosis: 'Mẫu', notes: 'Ghi chú riêng của An.' }, doctor)
  const ownerVisit = (await data(patient)).appointments.find((x) => !x.family_id && x.status === 'completed')
  assert.ok(!(await call('summary', { id: ownerVisit.id }, doctor)).sources.includes(id))
  await call('personal', { id: family }, patient)
  const after = await data(patient)
  assert.ok(!after.personal.some((x) => x.id === family))
  assert.equal(after.appointments.find((x) => x.id === id).patient_name, 'Hồ sơ Bé An')
  assert.ok(!(await data(second)).results.some((x) => x.appointment === id))
  await assert.rejects(call('hold', { ...body, key: 'retired' }, patient))
})
test('a family-only booking does not expose the account owner’s clinical profile to the doctor', async () => {
  const { token } = await call('register', {
    name: 'Gia đình mẫu',
    email: 'family@medicare.test',
    password: 'demo-12345',
  })
  await call('personal', { kind: 'family', content: { name: 'Người được khám', value: 'Con' } }, token)
  const profile = await data(token)
  const { id } = await call(
    'hold',
    { id: await slotId('16:00'), family: profile.personal[0].id, key: 'guardian' },
    token,
  )
  await call('pay', { id, method: 'counter' }, token)
  await call('confirm', { id }, doctor)
  const staff = await data(doctor)
  assert.equal(staff.appointments.find((x) => x.id === id).patient_name, 'Người được khám')
  assert.ok(!staff.patients.some((x) => x.id === profile.me.id))
})
test('Excel totals and appointment IDs match the selected 7, 30 or 90 day period', async () => {
  const ExcelJS = (await import('exceljs')).default
  for (const offset of [-6, -7, -29, -30, -89, -90]) {
    const [s] = await rows(
      "insert into slots(doctor,day,hour) values(2,$1,'17:30') returning id",
      today(offset),
    )
    await rows(
      "insert into appointments(slot,patient,booked_by,status,fee,payment) values ($1,1,1,'completed',250000,'paid')",
      s.id,
    )
  }
  const visits = (await data(admin)).appointments
  for (const days of [7, 30, 90]) {
    const target = visits.filter((a) => a.day >= today(1 - days) && a.day <= today() && a.payment === 'paid')
    const file = await call('xlsx', { days }, admin)
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(Buffer.from(file.content, 'base64'))
    const sheet = wb.worksheets[0]
    assert.equal(sheet.rowCount, target.length + 2)
    assert.equal(
      sheet.lastRow.getCell(4).value,
      target.reduce((n, a) => n + a.fee, 0),
    )
    assert.deepEqual(
      sheet
        .getRows(2, target.length)
        .map((r) => r.getCell(1).value)
        .sort(),
      target.map((a) => 'MC-' + a.id).sort(),
    )
  }
})

async function confirmed(hour, patientId = 1, doc = 2, day = today()) {
  const slot = await one(
    'insert into slots(doctor,day,hour) values($1,$2,$3) on conflict(doctor,day,hour) do update set enabled=true returning id',
    doc,
    day,
    hour,
  )
  return (
    await one(
      "insert into appointments(slot,patient,booked_by,status,fee,symptoms) values($1,$2,$2,'confirmed',200000,'Riêng tư') returning id",
      slot.id,
      patientId,
    )
  ).id
}
const read = async (id, token) => (await data(token)).queue.find((q) => q.appointment === id)
const at = (t, hour) =>
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(today() + 'T' + hour + ':00+07:00') })
test('one ticket per appointment across simultaneous reception desks, scope and atomic completion', async (t) => {
  at(t, '12:15')
  const id = await confirmed('11:00')
  for (const token of [patient, other, doctor])
    await assert.rejects(step(id, 'checkin', 0, token), { status: 403 })
  const [first] = await Promise.all([step(id, 'checkin', 0, admin), step(id, 'checkin', 0, admin)])
  assert.equal(first.ticket, 'A-001')
  assert.equal((await data(admin)).queue.filter((q) => q.appointment === id).length, 1)
  assert.equal((await read(id, admin)).symptoms, undefined)
  assert.equal((await read(id, doctor)).symptoms, 'Riêng tư')
  assert.equal(await read(id, second), undefined)
  assert.equal(await read(id, other), undefined)
  await assert.rejects(call('move', { id, slot: await slotId('09:00') }, patient), /tiếp nhận/)
  for (const token of [doctor, admin, patient])
    await assert.rejects(call('cancel', { id, reason: 'test' }, token), /tiếp nhận/)
  for (const token of [admin, patient, other])
    await assert.rejects(step(id, 'call', 1, token), { status: 403 })
  await assert.rejects(call('complete', { id, diagnosis: 'A', notes: 'B' }, doctor), /tiếp nhận/)
  await step(id, 'call', 1, doctor, '', 'replay')
  assert.ok((await step(id, 'call', 1, doctor, '', 'replay')).replay)
  assert.equal((await read(id, patient)).state, 'called')
  await assert.rejects(step(id, 'start', 1, doctor), { status: 409 })
  await step(id, 'start', 2, doctor)
  await assert.rejects(step(id, 'finish', 3, doctor))
  await assert.rejects(call('complete', { id }, doctor))
  assert.equal((await read(id, admin)).state, 'in_progress')
  for (let i = 0; i < 2; i++) await call('complete', { id, diagnosis: 'Mẫu V3', notes: 'Mẫu.' }, doctor)
  assert.equal((await read(id, patient)).state, 'done')
  assert.equal((await data(patient)).results.filter((e) => e.appointment === id).length, 1)
  assert.equal((await rows("select id from events where action='complete' and appointment=$1", id)).length, 1)
  assert.ok(
    (await call('tables', { table: 'visit_queue' }, admin)).rows.some(
      (q) => q.appointment === id && q.finished,
    ),
  )
})
test('arrival window, order by appointment, busy room, skip, recall, withdrawal and no-show', async (t) => {
  at(t, '11:29')
  const a = await confirmed('11:30'),
    b = await confirmed('11:00', 7, 2, today(1)),
    future = await confirmed('12:00', 7)
  await assert.rejects(step(b, 'checkin', 0, admin), /trong ngày/)
  await assert.rejects(step(future, 'checkin', 0, admin), /30 phút/)
  await step(a, 'checkin', 0, admin)
  await assert.rejects(step(a, 'call', 1, doctor), /Chưa đến giờ/)
  await assert.rejects(step(a, 'withdraw', 1, admin), { status: 400 })
  await step(a, 'withdraw', 1, admin, 'Nhầm mã')
  await step(a, 'checkin', 2, admin)
  const early = await confirmed('10:30', 7)
  await step(early, 'checkin', 0, admin)
  assert.equal((await read(a, patient)).ahead, 1)
  t.mock.timers.tick(60000)
  await assert.rejects(step(a, 'call', 3, doctor), /thứ tự/)
  await step(early, 'call', 1, doctor)
  await assert.rejects(step(a, 'call', 3, doctor), /bận/)
  await step(early, 'skip', 2, doctor)
  assert.equal((await read(a, patient)).ahead, 0)
  await step(early, 'requeue', 3, doctor)
  await step(early, 'call', 4, doctor)
  await step(early, 'repeat', 5, doctor)
  await step(early, 'skip', 6, doctor)
  await step(early, 'no_show', 7, admin, 'Không có mặt')
  await step(early, 'restore', 8, admin, 'Đã quay lại')
  await assert.rejects(step(future, 'no_show', 0, admin, 'Chưa đến'), /15 phút/)
  t.mock.timers.tick(45 * 60000)
  await step(future, 'no_show', 0, admin, 'Đã kiểm tra')
  assert.equal((await read(future, second)).queue_no, null)
  await step(future, 'restore', 1, admin, 'Đến muộn')
  assert.ok((await read(future, second)).ticket)
})

test('receptionist cannot read clinical or financial data, concurrent doctors cannot call into a busy room', async (t) => {
  at(t, '16:30')
  await call(
    'staff',
    { name: 'Quầy', email: 'desk@medicare.test', level: 'Lễ tân', password: 'Medicare2026!' },
    admin,
  )
  const desk = await login('desk')
  const x = await confirmed('12:30', 8),
    y = await confirmed('14:30', 9, 4)
  await rows(
    'update slots set room_id=(select room_id from slots where id=(select slot from appointments where id=$1)) where id=(select slot from appointments where id=$2)',
    y,
    x,
  )
  await step(x, 'checkin', 0, desk)
  await step(y, 'checkin', 0, desk)
  const state = await data(desk)
  assert.ok(state.queue.every((q) => !('symptoms' in q)))
  assert.ok(state.appointments.every((a) => !('symptoms' in a) && !('payment' in a) && !('fee' in a)))
  assert.deepEqual(state.results, [])
  assert.deepEqual(state.queueStats, [])
  await assert.rejects(call('tables', { table: 'visit_queue' }, desk))
  await assert.rejects(call('sampleVisit', {}, desk))
  const race = await Promise.allSettled([step(x, 'call', 1, doctor), step(y, 'call', 1, other)])
  assert.equal(race.filter((r) => r.status === 'fulfilled').length, 1)
  assert.equal((await read(x, desk)).state, 'called')
  await assert.rejects(step(y, 'call', 1, other), /bận/)
  await step(x, 'start', 2, doctor)
  t.mock.timers.tick(86400000)
  assert.equal((await read(x, patient))?.state, undefined)
  assert.equal((await read(x, doctor)).state, 'in_progress')
  await call('complete', { id: x, diagnosis: 'Mẫu', notes: 'Mẫu' }, doctor)
  await assert.rejects(step(y, 'call', 1, other), /trong ngày/)
  assert.ok((await data(admin)).queueStats.some((r) => r.started > 0))
})

async function activeExam(t, n) {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(today(n) + 'T18:00:00+07:00') })
  const id = await confirmed('17:00')
  await step(id, 'checkin', 0, admin)
  await step(id, 'call', 1, doctor)
  await step(id, 'start', 2, doctor)
  return id
}
test('follow-up ownership, one concurrent booking, cancellation, reminder log and privacy', async (t) => {
  const id = await activeExam(t, 4)
  await call('personal', { kind: 'family', content: { name: 'Lan Anh', value: 'Con' } }, patient)
  const family = (await data(patient)).personal.find((x) => x.kind === 'family').id
  await rows('update appointments set family_id=$1 where id=$2', family, id)
  const body = {
    id,
    notes: 'mẫu',
    diagnosis: 'ví dụ',
    drugs: [{ name: 'A', dose: 'B' }],
    starts: today(1),
    ends: today(3),
  }
  await assert.rejects(call('complete', { ...body, starts: '2026-02-30' }, doctor))
  await call('complete', body, doctor)
  const slots = (await data(patient)).slots.filter((s) => s.day === today(1) && s.doctor === 2)
  const book = { id: slots[0].id, family, key: 'follow', followId: id }
  await assert.rejects(call('hold', { ...book, family: null }, patient))
  await assert.rejects(call('hold', book, second))
  const result = await Promise.allSettled([
    call('hold', book, patient),
    call('hold', { ...book, id: slots[1].id, key: 'parallel' }, patient),
  ])
  assert.deepEqual(
    result.map((r) => r.status),
    ['fulfilled', 'rejected'],
  )
  const next = result[0].value.id
  await call('pay', { id: next, method: 'counter' }, patient)
  assert.equal((await data(admin)).follows.find((f) => f.origin === id).next_id, next)
  const late = (await data(patient)).slots.find((s) => s.day === today(4) && s.doctor === 2)
  await assert.rejects(call('move', { id: next, slot: late.id }, patient))
  await call('cancel', { id: next, reason: 'bận' }, patient)
  assert.equal((await data(patient)).follows.find((f) => f.origin === id).next_id, null)
  await call('hold', { ...book, key: 'retry' }, patient)
  const r = { id, drug: 0, hour: '19:00', starts: today(), ends: today(4) }
  await assert.rejects(call('planReminder', r, second))
  await assert.rejects(call('planReminder', { ...r, drug: 1 }, patient))
  const plan = await call('planReminder', r, patient)
  await assert.rejects(call('planReminder', r, patient))
  const log = { id: plan.id, day: today(), state: 'taken' }
  await assert.rejects(call('logReminder', log, second))
  await call('logReminder', log, patient)
  await call('logReminder', { ...log, state: 'skipped' }, patient)
  assert.deepEqual(
    (await data(patient)).logs.map((l) => l.state),
    ['skipped'],
  )
  for (const token of [admin, doctor, second]) assert.equal((await data(token)).logs.length, 0)
  await call('stopReminder', plan, patient)
  await assert.rejects(call('logReminder', log, patient))
})

test('weekly shifts, approved leave, protected original, patient-selected alternative and audit trail', async () => {
  const starts = today(21),
    ends = today(29)
  const template = { starts, ends, weekdays: [new Date(starts).getUTCDay()], hours: ['08:00', '09:00'] }
  assert.equal((await call('weekTemplate', template, doctor)).count, 4)
  assert.equal((await call('weekTemplate', template, doctor)).count, 0)
  const id = await confirmed('08:00', 1, 2, starts)
  const leave = await call('timeOff', { starts, ends: starts, first: '08:00', last: '08:30' }, doctor)
  const approval = { ...leave, approve: true, preview: id + '-unpaid' }
  await assert.rejects(call('reviewLeave', approval, doctor))
  await assert.rejects(call('reviewLeave', { ...approval, preview: '' }, admin))
  await call('reviewLeave', approval, admin)
  const snap = await data(patient)
  const a = snap.appointments.find((a) => a.id === id)
  assert.ok(a.affected)
  await assert.rejects(call('slot', { day: starts, id: 2, hour: '08:30' }, doctor))
  await assert.rejects(step(id, 'checkin', 0, admin), /Ca đã đóng/)
  const slot = snap.slots.find((s) => s.doctor === 2 && s.day === starts && s.hour === '09:00').id
  await assert.rejects(call('move', { id, slot }, admin))
  await call('propose', { id, slots: [slot] }, admin)
  await call('respondChange', { id, state: 'contact', version: 1 }, patient)
  await assert.rejects(call('move', { id, slot, version: 1 }, patient))
  assert.equal((await one('select slot from appointments where id=$1', id)).slot, a.slot)
  await call('propose', { id, slots: [slot] }, admin)
  await call('move', { id, slot, version: 3 }, patient)
  await assert.rejects(call('move', { id, slot: a.slot, version: 3 }, patient), /Lịch đã thay đổi/)
  assert.equal((await one('select slot from appointments where id=$1', id)).slot, slot)
  assert.ok(
    (
      await one("select detail from events where appointment=$1 and action='move_history'", id)
    ).detail.includes('08:00'),
  )
})

test('exclusive waitlist, decline, transfer under race and advance on expiry', async () => {
  for (const n of [31, 32]) {
    const starts = today(n)
    const id = await confirmed('18:00', 8, 2, starts)
    const slot = (await one('select slot from appointments where id=$1', id)).slot
    const opt = { starts, ends: starts, period: 'evening', doctor: 2 }
    const first = await call('waitForSlot', opt, patient)
    const next = await call('waitForSlot', opt, second)
    await call('cancel', { id, reason: 'bận' }, admin)
    const offer = (await data(patient)).waiting.find((w) => w.id === first.id)
    assert.equal(offer.slot, slot)
    assert.ok(offer.remaining > 290 && offer.remaining <= 300)
    await assert.rejects(call('takeOffer', { id: offer.offer }, second))
    await assert.rejects(call('hold', { id: slot, key: 'direct' + n }, second))
    if (n === 31) await call('leaveWait', { ...first, state: 'offered' }, patient)
    else await rows("update slot_offers set expires=now()-interval '1 second' where id=$1", offer.offer)
    await assert.rejects(call('takeOffer', { id: offer.offer }, patient))
    const secondOffer = (await data(second)).waiting.find((w) => w.id === next.id)
    assert.equal(secondOffer.slot, slot)
    if (n === 31) {
      const race = await Promise.allSettled([
        call('hold', { id: slot, key: 'directrace' }, patient),
        call('takeOffer', { id: secondOffer.offer }, second),
      ])
      assert.deepEqual(
        race.map((r) => r.status),
        ['rejected', 'fulfilled'],
      )
      await call('pay', { id: race[1].value.id, method: 'counter' }, second)
    } else {
      await call('leaveWait', { ...next, state: 'offered' }, second)
      await call('hold', { id: slot, key: 'released' }, patient)
    }
  }
})

test('draft recovery, concurrent editor conflict, same-person citations and idempotent publication', async (t) => {
  const id = await activeExam(t, 5)
  const b = { id, version: 0, content: { diagnosis: 'Phiếu 1', notes: 'Mẫu chưa ký', drugs: [] } }
  await assert.rejects(call('saveDraft', b, other))
  const editor = await login('doctor')
  const r = await Promise.all([
    call('saveDraft', b, doctor),
    call('saveDraft', { ...b, content: { ...b.content, notes: 'Khác' } }, editor),
  ])
  assert.equal(r[0].version, 1)
  assert.equal(r[1].conflict, true)
  assert.equal((await data(editor)).drafts[0].content.notes, b.content.notes)
  for (const token of [admin, patient, other]) assert.deepEqual((await data(token)).drafts, [])
  const ai = await call('summary', { id }, doctor)
  assert.ok(ai.quotes.length > 0)
  for (const q of ai.quotes) {
    const src = await one(
      'select a.family_id,a.patient,a.symptoms,s.doctor,e.notes,e.diagnosis from appointments a join slots s on s.id=a.slot left join encounters e on e.appointment=a.id where a.id=$1',
      q.id,
    )
    assert.ok(src[q.field].includes(q.sentence))
    assert.deepEqual([src.patient, src.family_id, src.doctor], [1, null, 2])
  }
  const done = { id, ...b.content, due: today(3) }
  await assert.rejects(call('complete', done, doctor), /nháp/)
  await call('complete', { ...done, version: 1 }, editor)
  assert.equal((await data(doctor)).drafts.length, 0)
  assert.equal((await data(admin)).counts.pending, 1)
  const release = { id, version: 0, reviewed: true, content: 'Kết quả riêng' }
  await assert.rejects(call('publishResult', release, other))
  await assert.rejects(call('publishResult', { ...release, reviewed: false }, doctor))
  await Promise.all([call('publishResult', release, doctor), call('publishResult', release, editor)])
  await assert.rejects(call('publishResult', { ...release, content: 'Xung đột' }, doctor))
  assert.equal(
    (await data(patient)).notices.filter((n) => n.appointment === id && n.title === 'Có kết quả bổ sung')
      .length,
    1,
  )
  await call('publishResult', { ...release, version: 1, content: 'Bản điều chỉnh' }, doctor)
  assert.deepEqual(
    (await data(patient)).versions.map((v) => v.version),
    [2, 1],
  )
  assert.equal((await data(admin)).counts.pending, 0)
  for (const token of [admin, other, second]) assert.equal((await data(token)).versions.length, 0)
})

test('doctor portraits are private, atomic, versioned and removable', async () => {
  const sharp = (await import('sharp')).default
  const sample = sharp({ create: { width: 600, height: 380, channels: 3, background: '#54DEDA' } })
  const png = (await sample.png().toBuffer()).toString('base64')
  const webp = (await sample.webp().toBuffer()).toString('base64')
  const fields = {
    name: 'BS mẫu',
    email: 'portrait@medicare.test',
    password: 'temporary',
    specialty: 1,
    fee: 150000,
    years: 4,
    visible: true,
  }
  const read = (version, token) => call('doctorPhoto', { version }, token)
  const edit = (changes, token = admin) => call('doctor', { ...fields, ...changes }, token)
  await call(
    'staff',
    { name: 'Quầy ảnh', email: 'photo-desk@medicare.test', level: 'Lễ tân', password: 'Medicare2026!' },
    admin,
  )
  for (const token of [patient, doctor, await login('photo-desk')])
    await assert.rejects(edit({ portrait: png }, token), { status: 403 })
  for (const portrait of ['%%%', 'PHN2Zz4=', '/9j/AA==', 'a'.repeat(7_000_000)])
    await assert.rejects(edit({ portrait }), { status: 400 })
  assert.equal(await one('select id from accounts where email=$1', fields.email), undefined)
  const { id } = await edit({ portrait: png })
  const profile = async (token) => (await data(token)).doctors.find((d) => d.id === id)
  const v1 = (await profile(patient)).photo
  assert.equal(v1.length, 36)
  const { uri } = await read(v1, patient)
  const img = await sharp(Buffer.from(uri.split(',')[1], 'base64')).metadata()
  assert.deepEqual([img.width, img.height, img.format], [360, 360, 'jpeg'])
  await assert.rejects(edit({ id, name: 'failed', portrait: 'bad' }))
  assert.equal((await profile(admin)).name, fields.name)
  await edit({ id, visible: false })
  assert.equal((await profile(admin)).photo, v1)
  assert.equal(await profile(patient), undefined)
  await assert.rejects(read(v1, patient), { status: 404 })
  await assert.rejects(read(v1, doctor), { status: 404 })
  assert.equal((await read(v1, admin)).uri, uri)
  await edit({ id, portrait: webp })
  const v2 = (await profile(doctor)).photo
  assert.notEqual(v1, v2)
  await assert.rejects(read(v1, admin), { status: 404 })
  await edit({ id, portrait: null })
  assert.equal((await profile(patient)).photo, null)
  await assert.rejects(read(v2, admin), { status: 404 })
  const seeded = (await data(admin)).doctors.find((d) => d.id === 2)
  assert.equal(seeded.photo, 1)
  await edit({ ...seeded, portrait: null })
  assert.equal((await data(admin)).doctors.find((d) => d.id === 2).photo, null)
})
