import { test, mock, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
delete process.env.DATABASE_URL
process.env.TEAM_DEMO = '0'
process.env.RENDER = 'false'
// Never reuse a configured database. The optional pg run listens only on a private Unix socket.
const postgres = process.argv.includes('--postgres')
if (postgres) {
  const dir = mkdtempSync(join(tmpdir(), 'medicare-pg-'))
  const cluster = join(dir, 'db')
  let running = false
  process.on('exit', () => {
    if (running) execFileSync('pg_ctl', ['-D', cluster, '-m', 'immediate', '-w', 'stop'])
    rmSync(dir, { recursive: true, force: true })
  })
  execFileSync('initdb', [
    '-U',
    'postgres',
    '--no-sync',
    '--locale=C',
    '-E',
    'UTF8',
    '-A',
    'trust',
    '-D',
    cluster,
  ])
  execFileSync('pg_ctl', [
    '-D',
    cluster,
    '-l',
    join(dir, 'log'),
    '-o',
    "-c listen_addresses='' -k " + dir,
    '-w',
    'start',
  ])
  running = true
  process.env.DATABASE_URL = 'postgresql://postgres@localhost/postgres?host=' + encodeURIComponent(dir)
  process.env.SEED_DEMO = '1'
}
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
const sample = async () => {
  if (!postgres) return call('sampleVisit', {}, a)
  // External PostgreSQL disables the UI shortcut for inserting a sample visit.
  const { id } = await one(
    "insert into slots(doctor,day,hour) values(2,$1,'11:00') on conflict(doctor,day,hour) do update set enabled=true returning id",
    today(),
  )
  return one(
    "insert into appointments(slot,patient,booked_by,status,fee) values($1,1,3,'confirmed',200000) returning id",
    id,
  )
}
after(async () => {
  if (postgres) await db.end()
  else await db.close()
  mock.timers.reset()
})
test('Arrival passes are scoped, expire, rotate, and cannot be redeemed twice', async () => {
  const { id } = await sample()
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
  const original = await one('select slot from appointments where id=$1', id)
  await rows(
    "update appointments set slot=(select id from slots where day=$1 and doctor=2 and hour='10:30') where id=$2",
    today(),
    id,
  )
  await assert.rejects(preview(second.code), { status: 409 })
  await rows('update appointments set slot=$1 where id=$2', original.slot, id)
  const off = await one(
    "insert into time_off(doctor,starts,ends,first_hour,last_hour,state) values(2,$1,$1,'10:00','12:00','approved') returning id",
    today(),
  )
  await assert.rejects(preview(second.code), { status: 409 })
  await rows('delete from time_off where id=$1', off.id)
  assert.equal((await preview(second.code)).id, id)
  const now = Date.now()
  mock.timers.setTime(now + 86400000)
  await assert.rejects(issue(), { status: 409 })
  mock.timers.setTime(now)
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
  await assert.rejects(call('review', { ...rating, id: 1 }, p), { status: 409 })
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
test('Family visit scores belong to the booking patient', async () => {
  const family = await one(
    "insert into personal(owner,kind,content) values(1,'family',$1) returning id",
    JSON.stringify({ name: 'Người thân' }),
  )
  const slot = await one("insert into slots(doctor,day,hour) values(4,$1,'10:30') returning id", today(-3))
  const visit = await one(
    "insert into appointments(patient,family_id,booked_by,slot,status,fee) values(1,$1,1,$2,'completed',250000) returning id",
    family.id,
    slot.id,
  )
  const review = { id: visit.id, score: 5, tag: 'Đúng giờ' }
  await assert.rejects(call('review', review, other), { status: 403 })
  await call('review', review, p)
  assert.equal((await data(p)).doctors.find((x) => x.id === 4).rating, 5)
  assert.equal((await data(other)).reviews.length, 0)
})
test('Independent clinics enforce credentials, scope, lifecycle, schedules, balances and migration', async () => {
  const payload = {
    name: 'Phòng khám An Hải',
    code: 'AH',
    address: 'Số 2, An Hải',
    manager: 'Quản trị An Hải',
    email: 'admin@medicare.test',
    password: 'BranchTest2026!',
  }
  await assert.rejects(call('createSite', payload, desk), { status: 403 })
  await assert.rejects(call('createSite', payload, d), { status: 403 })
  await assert.rejects(call('createSite', { ...payload, code: 'invalid code' }, a), { status: 400 })
  const { id } = await call('createSite', payload, a)
  await assert.rejects(call('createSite', payload, a), { status: 409 })
  await assert.rejects(login('admin', 'AH'))
  const loginAH = async () =>
    (await call('login', { site: 'AH', email: payload.email, password: payload.password })).token
  const local = await loginAH()
  const arrival = await sample()
  const pass = await call('issuePass', arrival, p)
  await assert.rejects(call('previewPass', pass, local), { status: 409 })
  assert.equal((await call('previewPass', pass, a)).id, arrival.id)
  assert.equal((await data(local)).me.site.id, id)
  assert.equal((await data(local)).appointments.length, 0)
  assert.equal((await data(local)).ledger.entries.length, 0)
  assert.equal((await data(local)).localSamples, false)
  assert.equal((await data(local)).sites.length, 0)
  await assert.rejects(call('createSite', { ...payload, code: 'OTHER' }, local), { status: 403 })
  await assert.rejects(call('toggleSite', { id: 1, version: 1 }, a), { status: 403 })
  await assert.rejects(data(local.replace(/^site\d+\./, '')))
  await assert.rejects(data('site' + id + '.' + a))
  const doc = await call(
    'doctor',
    {
      name: 'Bác sĩ tại An Hải',
      email: 'doctor@medicare.test',
      specialty: 1,
      years: 1,
      fee: 125000,
      visible: true,
      password: 'Medicare2026!',
    },
    local,
  )
  const john = await call('register', {
    site: 'AH',
    name: 'Hồ sơ tại An Hải',
    email: 'patient@medicare.test',
    password: 'Medicare2026!',
  })
  const day = today(2),
    hour = '10:00'
  await call('slot', { id: doc.id, day, hour }, local)
  const { slots } = await data(john.token)
  assert.equal(slots.length, 1)
  assert.ok(slots[0].room_id)
  const visit = await call('hold', { id: slots[0].id, key: 'at-AH' }, john.token)
  await call('pay', { id: visit.id, method: 'bank' }, john.token)
  await call('confirm', { id: visit.id }, await login('doctor', 'AH'))
  const mainSlot = (await data(p)).slots.find((x) => x.doctor === 2 && x.day === day && x.hour === hour)
  assert.ok(mainSlot && !mainSlot.taken)
  const mainVisit = await call('hold', { id: mainSlot.id, key: 'at-DN' }, p)
  await call('pay', { id: mainVisit.id, method: 'counter' }, p)
  assert.equal((await data(local)).ledger.entries[0].amount, 125000)
  assert.equal(
    (await data(a)).ledger.entries.some((x) => x.amount === 125000),
    false,
  )
  assert.equal((await data(local)).appointments.length, 1)
  assert.ok(!(await data(a)).patients.some((x) => x.name === 'Hồ sơ tại An Hải'))
  assert.equal((await data(local)).doctors[0].reviewCount, 0)
  await setup()
  assert.equal((await data(local)).appointments[0].status, 'confirmed')
  assert.equal((await data(a)).sites.length, 2)
  const edit = { id, version: 1, address: 'Số 3', name: 'Phòng khám mới' }
  await call('editSite', edit, a)
  await assert.rejects(call('editSite', edit, a), { status: 409 })
  assert.equal((await data(local)).me.site.address, 'Số 3')
  await call('toggleSite', { id, version: 2 }, a)
  assert.equal((await call('siteDirectory')).sites.length, 1)
  await assert.rejects(data(local), { status: 401 })
  await assert.rejects(loginAH())
  await call('toggleSite', { id, version: 3 }, a)
  await assert.rejects(data(local), { status: 401 })
  assert.equal((await data(await loginAH())).appointments.length, 1)
})

test('V4.5 public registration validates identity and prevents self-assigned staff roles', async () => {
  const details = {
    name: 'Hồ sơ thử',
    email: '  Moi+01@Example.vn ',
    phone: '0912 311 421',
    password: 'Example45!',
  }
  for (const op of ['teamLogin', 'otp']) await assert.rejects(call(op, { role: 'patient' }), { status: 401 })
  for (const email of ['abc', 'a@b', 'a..b@mail.vn', 'a@@b.com', 'a b@mail.vn', 'a@.vn', 'a@-a.vn'])
    await assert.rejects(call('register', { ...details, email }), { status: 400 })
  for (const role of ['admin', 'doctor'])
    await assert.rejects(call('register', { ...details, role }), { status: 403 })
  for (const invalid of [{ phone: 'bad' }, { password: '1234' }, { name: ' ' }])
    await assert.rejects(call('register', { ...details, ...invalid }), { status: 400 })
  const created = await call('register', { ...details, info: { level: 'Super admin' } })
  assert.equal(created.role, 'patient')
  const mine = await data(created.token)
  assert.equal(mine.me.email, 'moi+01@example.vn')
  assert.ok(!mine.me.info.level && !mine.ledger && !mine.staff.length && !mine.patients.length)
  await assert.rejects(call('tables', { table: 'appointments' }, created.token), { status: 403 })
  await assert.rejects(call('register', { ...details, email: 'moi+01@example.vn', phone: '' }), {
    status: 409,
  })
  await assert.rejects(call('register', { ...details, email: 'other@example.vn', phone: '0912311421' }), {
    status: 409,
  })
  const byPhone = await call('login', { email: '0912311421', password: details.password, role: 'admin' })
  assert.equal((await data(byPhone.token)).me.id, mine.me.id)
  await call('logout', {}, byPhone.token)
  await assert.rejects(data(byPhone.token), { status: 401 })
  await call('register', { name: 'Không số', email: 'no-phone@example.vn', password: 'NoPhone45!' })
})
test('V4.5 password rotation and single-use recovery revoke sessions across all roles', async () => {
  for (const [name, role] of [
    ['mai', 'doctor'],
    ['hoa', 'patient'],
    ['desk', 'admin'],
  ]) {
    const email = name + '@medicare.test',
      old = 'Medicare2026!',
      password = 'Active-v45!',
      next = 'Recovered-v45!'
    const first = await login(name),
      second = await login(name)
    await assert.rejects(call('password', { old: 'wrong', password }, first), { status: 400 })
    await assert.rejects(call('makeRecovery', { old: 'wrong' }, first), { status: 400 })
    const outdated = await call('makeRecovery', { old }, first)
    await call('password', { old, password }, first)
    await assert.rejects(data(second), { status: 401 })
    assert.equal((await data(first)).me.role, role)
    await assert.rejects(login(name), { status: 400 })
    const session = await call('login', { email, password })
    await assert.rejects(call('reset', { email, password: next, ...outdated }), { status: 400 })
    const replaced = await call('makeRecovery', { old: password }, first)
    const current = await call('makeRecovery', { old: password }, first)
    await assert.rejects(call('reset', { email, password: next, ...replaced }), { status: 400 })
    await assert.rejects(call('reset', { email, password: next }), { status: 400 })
    await assert.rejects(call('reset', { email: 'admin@medicare.test', password: next, ...current }), {
      status: 400,
    })
    assert.ok(!JSON.stringify(await data(first)).includes('recovery_hash'))
    const results = await Promise.allSettled(
      [0, 1].map(() => call('reset', { email, password: next, ...current })),
    )
    assert.equal(results.filter((x) => x.status === 'fulfilled').length, 1)
    await assert.rejects(data(first), { status: 401 })
    await assert.rejects(data(session.token), { status: 401 })
    assert.equal((await call('login', { email, password: next })).role, role)
  }
})
test('Only the central super admin can initialize a shared demo patient once', async () => {
  const b = { old: 'Medicare2026!', password: 'FirstPatient45!' }
  await assert.rejects(call('initializeSample', b, d), { status: 403 })
  await assert.rejects(call('initializeSample', { ...b, old: 'wrong' }, a), { status: 400 })
  await call('initializeSample', b, a)
  await assert.rejects(data(p), { status: 401 })
  await assert.rejects(call('initializeSample', b, a), { status: 409 })
  assert.equal(
    (await call('login', { email: 'patient@medicare.test', password: b.password })).role,
    'patient',
  )
})
