import { tokenSite, chooseSite, manageSite, listSites } from './sites.mjs'
import { feedbackData, reviewAction, tags } from './reviews.mjs'
import { ledgerData, shiftCash, recordPayment, exportLedger } from './ledger.mjs'
import { arrival } from './arrival.mjs'
import { team, invited, sessionHash as hash } from './hosting.mjs'
import { records, saveDraft, closeDraft, publish } from './records.mjs'
import { closed, offered, shiftData, advanceOffers, ensureFree, shiftAction } from './shifts.mjs'
import { aftercare, reminders, validateFollow, dateRange } from './aftercare.mjs'
import { changeQueue, readQueue } from './queue.mjs'
import { rows, one, digest, verify, today, clock, schedule, ensureRooms } from './db.mjs'
import { randomBytes, randomInt } from 'node:crypto'
import { saveDoctorPhoto } from './doctor-photo.mjs'
export const check = (ok, message = 'Bạn không có quyền thực hiện thao tác này.', code = 403) => {
  if (!ok) throw Object.assign(new Error(message), { status: code })
}
const str = (s, n = 240) =>
  String(s ?? '')
    .trim()
    .slice(0, n)
const need = (s, n) => {
  const v = str(s, n)
  check(v, 'Vui lòng nhập đủ thông tin.', 400)
  return v
}
const email = (s) => need(s).toLowerCase()
const demo = team || !process.env.DATABASE_URL || process.env.SEED_DEMO === '1'
const resets = new Map()
const level = (u) => u.info.level
const isSuper = (u) => u.role === 'admin' && level(u) === 'Super admin'
const notify = (owner, title, body, id = null) =>
  rows('insert into notifications(owner,title,body,appointment) values($1,$2,$3,$4)', owner, title, body, id)
const event = (id, u, action) =>
  rows('insert into events(appointment,actor,action) values($1,$2,$3)', id, u.id, action)
const appSQL = `select a.*,(${closed} and a.status in ('pending','confirmed')) as affected,s.doctor,s.hour,s.day,s.room_id,q.state as queue_state,q.version as queue_version,coalesce(f.content->>'name',p.name) as patient_name,d.name as doctor_name
 from appointments a join slots s on a.slot=s.id join accounts p on p.id=a.patient join accounts d on d.id=s.doctor left join personal f on f.id=a.family_id and f.owner=a.patient left join visit_queue q on q.appointment=a.id`
const appointment = (id) => one(appSQL + ' where a.id=$1 for update of a', id)
const allowPatient = async (u, id) =>
  u.role === 'doctor' &&
  (await one(
    "select a.id from appointments a join slots s on s.id=a.slot where a.patient=$1 and a.family_id is null and s.doctor=$2 and status in ('confirmed','completed')",
    id,
    u.id,
  ))
async function issue(u, site) {
  // Old shared staff sessions were issued without a password. Keep patient sessions valid.
  const token =
    (team && u.role !== 'patient' ? 'staff.' : '') +
    (site.id === 1 ? '' : 'site' + site.id + '.') +
    randomBytes(32).toString('hex')
  await rows('insert into sessions(token,owner) values($1,$2)', hash(token), u.id)
  return { token, role: u.role }
}
const userFields = 'id,role,name,email,phone,info,active'
export async function identify(token) {
  const site = await chooseSite(tokenSite(token), check, true)
  const u = await one(
    'select ' +
      userFields +
      ' from accounts where active and id=(select owner from sessions where token=$1 and expires>now())',
    hash(token),
  )
  check(
    u && (!team || u.role === 'patient' || token.startsWith('staff.')),
    'Phiên đăng nhập đã hết. Hãy đăng nhập lại.',
    401,
  )
  return { ...u, site }
}
const price = (u) => u.role !== 'admin' || level(u) !== 'Lễ tân'
async function snapshot(u) {
  const patient = u.role === 'patient',
    doctor = u.role === 'doctor',
    admin = u.role === 'admin'
  const visible = admin ? 'true' : doctor ? 's.doctor=$1' : 'a.patient=$1'
  const args = admin ? [] : [u.id]
  const appointments = await rows(
    appSQL +
      ' where ' +
      visible +
      " and (a.status<>'held' or a.booked_by=" +
      Number(u.id) +
      ') order by a.id desc',
    ...args,
  )
  if (admin)
    for (const a of appointments) {
      delete a.symptoms
      if (!price(u)) {
        delete a.payment
        delete a.fee
        delete a.method
      }
    }
  const doctors = await rows(
    `select d.*,a.name,sp.name as specialty_name,p.version as portrait
     from doctors d join accounts a on a.id=d.id join specialties sp on sp.id=d.specialty
     left join doctor_photos p on p.doctor=d.id
     where a.active and ($1 or (d.visible and sp.active) or d.id=$2) order by d.id`,
    admin,
    u.id,
  )
  // Send only a revision with the directory, never image bytes on each refresh.
  for (const d of doctors) {
    if (d.portrait) d.photo = d.portrait
    delete d.portrait
  }
  const patients = patient
    ? []
    : await rows(
        `select id,name,active,phone${doctor ? ',info' : ''} from accounts where role='patient' ${doctor ? "and id in (select patient from appointments a join slots s on a.slot=s.id where s.doctor=$1 and a.family_id is null and a.status in ('confirmed','completed'))" : ''} order by id`,
        ...args,
      )
  const slots = await rows(
    `select s.*,${closed} as closed,${offered} as offered,${offered} or exists(select 1 from appointments a where a.slot=s.id and status in ('held','confirmed','pending','completed')) as taken from slots s where day >= $1 ${doctor ? 'and s.doctor=$2' : ''} order by s.day,s.hour`,
    today(),
    ...(doctor ? [u.id] : []),
  )
  for (const s of slots) if (s.closed) s.enabled = false
  const queue = await readQueue(u, appointments)
  const messages = admin
    ? []
    : await rows(
        "select id,sender,recipient,content,attachment->>'name' as filename,created from messages where sender=$1 or recipient=$1 order by id",
        u.id,
      )
  const contacts = doctor
    ? await rows(
        "select id,name from accounts where id in (select sender from messages where recipient=$1) and role='patient'",
        u.id,
      )
    : []
  return {
    ...(await records(u, appointments)),
    ...(await shiftData(u, appointments)),
    ...(await aftercare(u, appointments)),
    ledger: admin && price(u) ? await ledgerData() : null,
    me: u,
    sites: isSuper(u) && u.site.id === 1 ? await listSites(true) : [],
    day: today(),
    clock: clock(),
    demo,
    team,
    localSamples: u.site.id === 1 && isSuper(u) && demo && (team || !process.env.DATABASE_URL),
    doctors,
    slots,
    rooms: await rows('select * from rooms where active order by id'),
    queue,
    queueStats:
      admin && price(u)
        ? await rows(
            `select visit_day, count(*) filter(where state='no_show')::int as absent,
      count(started)::int as started,coalesce(sum(extract(epoch from started-arrived)) filter(where started is not null),0)::int as seconds
      from visit_queue where visit_day between $1 and $2 group by visit_day`,
            today(-89),
            today(),
          )
        : [],
    appointments,
    patients,
    contacts,
    messages,
    specialties: await rows('select * from specialties ' + (admin ? '' : 'where active') + ' order by id'),
    results: admin
      ? []
      : await rows(
          'select * from encounters where appointment=any($1::int[]) order by id desc',
          appointments.map((a) => a.id),
        ),
    notices: await rows('select * from notifications where owner=$1 order by id desc limit 100', u.id),
    personal: await rows('select * from personal where owner=$1 and not archived order by id desc', u.id),
    reviews: await feedbackData(u, admin && price(u), doctors),
    reviewTags: tags,
    promos: admin ? await rows('select * from promos order by id desc') : [],
    reports: admin && price(u) ? await rows('select * from reports order by id desc') : [],
    staff: isSuper(u)
      ? await rows('select ' + userFields + " from accounts where role='admin' order by id")
      : [],
  }
}
async function inform(a, title, body) {
  await notify(a.patient, title, body, a.id)
  await notify(a.doctor, title, body, a.id)
  await rows(
    "insert into notifications(owner,title,body,appointment) select id,$1,$2,$3 from accounts where role='admin' and active",
    title,
    body,
    a.id,
  )
}
async function available(slot, offer = 0) {
  const s = await one(
    `select s.*,d.fee from slots s join doctors d on d.id=s.doctor join specialties sp on sp.id=d.specialty join accounts ac on ac.id=d.id
 where s.id=$1 and s.enabled and d.visible and sp.active and ac.active for update of s`,
    slot,
  )
  check(
    s && (s.day > today() || (s.day === today() && s.hour > clock())),
    'Giờ khám không còn khả dụng.',
    409,
  )
  await ensureFree(s, offer)
  return s
}
async function validatePatient(p, s, ignore = 0) {
  check(await one("select id from accounts where active and id=$1 and role='patient' for update", p))
  check(
    !(await one(
      "select a.id from appointments a join slots s on a.slot=s.id where a.patient=$1 and s.day=$2 and s.hour=$3 and a.status in ('held','confirmed','pending') and a.id<>$4",
      p,
      s.day,
      s.hour,
      ignore,
    )),
    'Bạn đã có lịch vào giờ này.',
    409,
  )
}
function extract(blocks) {
  // Retain provenance at the sentence level, including repeated text across different encounters.
  const lines = blocks.flatMap(({ id, field, text }) =>
    (text || '')
      .split(/(?<=[.!?])\s+|\n/)
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 48)
      .map((sentence) => ({ id, field, sentence })),
  )
  const words = lines.map((l) => new Set(l.sentence.toLocaleLowerCase('vi').match(/[\p{L}\d]+/gu)))
  const weights = words.map((w, i) =>
    words.map((v, j) =>
      i === j ? 0 : [...w].filter((x) => v.has(x)).length / Math.sqrt(w.size * v.size || 1),
    ),
  )
  const sums = weights.map((row) => row.reduce((s, n) => s + n, 0))
  let scores = words.map(() => 1)
  for (let k = 0; k < 12; k++)
    scores = words.map(
      (_, i) => 0.15 + 0.85 * weights.reduce((n, row, j) => n + (scores[j] * row[i]) / (sums[j] || 1), 0),
    )
  return scores
    .map((score, i) => ({ score, i }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .sort((a, b) => a.i - b.i)
    .map(({ i }) => lines[i])
}
export async function service(op, b = {}, token = '') {
  const auth = ['teamLogin', 'login', 'register', 'otp', 'reset']
  if (team && ['teamLogin', 'login', 'register', 'siteDirectory'].includes(op))
    check(invited(b.invite), 'Mã mời nhóm chưa đúng.', 403)
  if (op === 'siteDirectory') return { sites: await listSites() }
  const site = auth.includes(op) ? await chooseSite(b.site, check) : null
  if (team) {
    if (['otp', 'reset'].includes(op))
      check(false, 'Khôi phục mật khẩu thử nghiệm đã tắt trên bản nhóm.', 403)
    if (op === 'teamLogin') {
      check(site.id === 1)
      check(b.role === 'patient', 'Nhân viên cần đăng nhập bằng tài khoản riêng.', 403)
      const u = await one(
        'select id,role from accounts where email=$1 and role=$2 and active',
        b.role + '@medicare.test',
        b.role,
      )
      check(u, 'Tài khoản mẫu không khả dụng.', 409)
      return issue(u, site)
    }
  }
  if (op === 'login') {
    const u = await one(
      "select * from accounts where (email=$1 or (phone<>'' and phone=$1)) and active",
      email(b.email),
    )
    check(
      u && verify(str(b.password), u.password),
      'Thông tin đăng nhập không đúng hoặc tài khoản bị khóa.',
      400,
    )
    return issue(u, site)
  }
  if (op === 'register') {
    check(demo, 'Chỉ cho phép đăng ký trên máy chủ thử nghiệm.', 403)
    check(
      /^.+@.+\..+$/.test(email(b.email)) && str(b.password).length >= 8,
      'Kiểm tra email và mật khẩu từ 8 ký tự.',
      400,
    )
    const u = await one(
      "insert into accounts(name,email,phone,role,password) values($1,$2,$3,'patient',$4) returning id,role",
      need(b.name, 80),
      email(b.email),
      str(b.phone, 16),
      digest(str(b.password)),
    )
    return issue(u, site)
  }
  if (op === 'otp') {
    check(demo, 'Máy chủ chưa cấu hình dịch vụ gửi mã.', 503)
    const u = await one(
      "select id from accounts where (email=$1 or (phone<>'' and phone=$1)) and role='patient' and active",
      email(b.email),
    )
    check(u, 'Chỉ hỗ trợ khôi phục tài khoản bệnh nhân thử nghiệm.', 400)
    const code = String(randomInt(100000, 1000000))
    resets.set(site.id + '-' + site.version + '-' + email(b.email), {
      id: u.id,
      code,
      end: Date.now() + 300000,
    })
    return { code }
  }
  if (op === 'reset') {
    const v = resets.get(site.id + '-' + site.version + '-' + email(b.email))
    resets.delete(site.id + '-' + site.version + '-' + email(b.email))
    check(
      v && v.end > Date.now() && v.code === b.code && str(b.password).length >= 8,
      'Mã không hợp lệ. Hãy yêu cầu mã mới.',
      400,
    )
    await rows('update accounts set password=$1 where id=$2', digest(str(b.password)), v.id)
    await rows('delete from sessions where owner=$1', v.id)
    return {}
  }
  const u = await identify(token)
  if (['createSite', 'editSite', 'toggleSite'].includes(op)) return manageSite(op, b, u, check)
  await advanceOffers()
  const admin = u.role === 'admin',
    doctor = u.role === 'doctor',
    patient = u.role === 'patient',
    manager = admin && price(u)
  const id = Number(b.id) || 0
  if (['openCash', 'closeCash'].includes(op)) {
    check(manager)
    return shiftCash(op, b, u, check)
  }
  if (op === 'data') return snapshot(u)
  if (op === 'doctorPhoto') {
    const photo = await one(
      `select p.jpeg from doctor_photos p join doctors d on p.doctor=d.id
       join accounts a on a.id=d.id join specialties sp on sp.id=d.specialty
       where p.version=$1 and a.active and ($2 or (d.visible and sp.active) or d.id=$3)`,
      need(b.version),
      admin,
      u.id,
    )
    check(photo, 'Ảnh bác sĩ không còn khả dụng.', 404)
    return { uri: 'data:image/jpeg;base64,' + Buffer.from(photo.jpeg).toString('base64') }
  }
  if (['planReminder', 'stopReminder', 'logReminder'].includes(op)) return reminders(op, b, u)
  if (
    [
      'weekTemplate',
      'timeOff',
      'reviewLeave',
      'propose',
      'respondChange',
      'takeOffer',
      'waitForSlot',
      'leaveWait',
    ].includes(op)
  )
    return shiftAction(op, u, b, { manager, appointment, available, validatePatient, event, notify })
  if (op === 'sampleVisit') {
    check(u.site.id === 1 && isSuper(u) && demo && (team || !process.env.DATABASE_URL))
    const current = clock()
    const hour = current.slice(0, 3) + (current.slice(3) >= '30' ? '30' : '00')
    const patientAccount = await one(
      "select id from accounts where role='patient' and active and email='patient@medicare.test'",
    )
    const doc = await one(
      "select d.id,d.fee from doctors d join accounts a on a.id=d.id where a.active and a.email='doctor@medicare.test'",
    )
    check(patientAccount && doc, 'Không tìm thấy tài khoản mẫu.', 409)
    const slot = await one(
      `insert into slots(doctor,day,hour) values($1,$2,$3)
       on conflict(doctor,day,hour) do update set enabled=slots.enabled returning *`,
      doc.id,
      today(),
      hour,
    )
    await ensureFree(slot)
    check(slot.enabled, 'Giờ này đã khóa.', 409)
    const existing = await one(
      "select id,patient,status from appointments where slot=$1 and status in ('pending','confirmed','held','completed')",
      slot.id,
    )
    if (existing) {
      check(
        existing.patient === patientAccount.id && existing.status === 'confirmed',
        'Giờ mẫu đã được sử dụng. Thử lại ở nửa giờ sau.',
        409,
      )
      return { id: existing.id }
    }
    await validatePatient(patientAccount.id, slot)
    const a = await one(
      "insert into appointments(slot,patient,booked_by,status,fee,symptoms) values($1,$2,$3,'confirmed',$4,'Lượt thử tại phòng khám') returning id",
      slot.id,
      patientAccount.id,
      u.id,
      doc.fee,
    )
    await event(a.id, u, 'sampleVisit')
    return a
  }
  if (['issuePass', 'previewPass', 'acceptPass'].includes(op))
    return arrival(op, b, u, { check, appointment, notify })
  if (op === 'checkin' || op === 'queueAction') {
    const a = await appointment(id)
    check(a)
    check(!a.affected, 'Ca đã đóng. Cần xếp lại lịch.', 409)
    return changeQueue(u, a, op === 'checkin' ? { ...b, action: 'checkin' } : b, notify)
  }
  if (op === 'logout') {
    await rows('delete from sessions where token=$1', hash(token))
    return {}
  }
  if (op === 'password') {
    check(
      !team || u.site.id !== 1 || !u.email.endsWith('@medicare.test'),
      'Tài khoản mẫu dùng mã mời nhóm.',
      403,
    )
    const old = await one('select password from accounts where id=$1', u.id)
    check(
      verify(str(b.old), old.password) && str(b.password).length >= 8,
      'Sai mật khẩu cũ hoặc mật khẩu mới quá ngắn.',
      400,
    )
    await rows('update accounts set password=$1 where id=$2', digest(str(b.password)), u.id)
    await rows('delete from sessions where owner=$1 and token<>$2', u.id, hash(token))
    return {}
  }
  if (op === 'profile') {
    await rows(
      'update accounts set name=$1,phone=$2,info=info||$3::jsonb where id=$4',
      need(b.name, 80),
      str(b.phone, 16),
      JSON.stringify({
        dob: str(b.dob),
        gender: str(b.gender),
        history: str(b.history),
        allergy: str(b.allergy),
      }),
      u.id,
    )
    return {}
  }
  if (op === 'quote') {
    const a = await appointment(id)
    check(a && a.booked_by === u.id && a.status === 'held')
    const promo = await one('select percent from promos where active and code=$1', need(b.code).toUpperCase())
    check(promo, 'Mã không hợp lệ.', 400)
    return { fee: Math.round((a.fee * (100 - promo.percent)) / 100), code: str(b.code).toUpperCase() }
  }
  if (op === 'hold') {
    check(patient || admin)
    const request = u.id + '-' + need(b.key, 60)
    const prev = await one('select id,status from appointments where request_id=$1', request)
    if (prev) return prev
    const p = patient ? u.id : Number(b.patient)
    const family = b.family || null
    if (family !== null) {
      check(patient && Number.isSafeInteger(family))
      const member = await one(
        "select id from personal where id=$1 and owner=$2 and kind='family' and not archived for update",
        family,
        u.id,
      )
      check(member, 'Hồ sơ người thân không còn khả dụng. Hãy chọn lại người khám.', 403)
    }
    const s = await available(id)
    await validatePatient(p, s)
    if (b.followId) {
      check(patient)
      await validateFollow(b.followId, p, family, s)
    }
    const a = await one(
      "insert into appointments(slot,patient,booked_by,status,symptoms,fee,expires,request_id,family_id,follow_id) values($1,$2,$3,'held',$4,$5,now()+interval '5 minutes',$6,$7,$8) returning id,status",
      id,
      p,
      u.id,
      str(b.symptoms, 800),
      s.fee,
      request,
      family,
      b.followId || null,
    )
    await event(a.id, u, 'held')
    return a
  }
  if (
    [
      'pay',
      'release',
      'move',
      'confirm',
      'reject',
      'cancel',
      'complete',
      'collect',
      'refund',
      'summary',
      'saveDraft',
      'publishResult',
    ].includes(op)
  ) {
    const a = await appointment(id)
    check(a)
    const mine = patient && a.patient === u.id,
      assigned = doctor && a.doctor === u.id
    const conflict = () => check(false, 'Lịch đã thay đổi hoặc hết hạn. Hãy kiểm tra lại.', 409)
    if (['move', 'cancel'].includes(op) && a.queue_state && a.queue_state !== 'withdrawn')
      check(false, 'Lịch đã được tiếp nhận hoặc ghi vắng. Hãy liên hệ quầy.', 409)
    if (a.affected && ['confirm', 'collect', 'complete'].includes(op)) conflict()
    if (op === 'saveDraft' || op === 'publishResult') {
      check(assigned)
      return op === 'saveDraft' ? saveDraft(a, b) : publish(a, b, u, notify, event)
    }
    if (op === 'summary') {
      check(assigned && ['confirmed', 'completed'].includes(a.status))
      const history = await rows(
        'select a.id,e.notes,e.diagnosis from encounters e join appointments a on e.appointment=a.id join slots s on s.id=a.slot where a.patient=$1 and s.doctor=$2 and a.family_id is not distinct from $3::int and (s.day,s.hour,a.id)<($4,$5,$6) order by s.day desc,s.hour desc limit 3',
        a.patient,
        u.id,
        a.family_id,
        a.day,
        a.hour,
        a.id,
      )
      const draft = b.mode === 'draft'
      const quotes = extract(
        draft
          ? [{ id, field: 'draft', text: need(b.notes, 2000) }]
          : [
              { id, field: 'symptoms', text: a.symptoms },
              ...history.flatMap((r) =>
                ['diagnosis', 'notes'].map((field) => ({ id: r.id, field, text: r[field] })),
              ),
            ],
      )
      return {
        summary: quotes.map((q) => q.sentence).join('\n') || 'Chưa có thông tin để tóm tắt.',
        quotes,
        sources: draft ? [] : history.map((r) => r.id),
      }
    }
    if (op === 'release' || op === 'pay') {
      check(a.booked_by === u.id)
      if (op === 'pay' && ['confirmed', 'pending'].includes(a.status)) return { id }
      if (a.status !== 'held' || new Date(a.expires) <= new Date()) conflict()
      if (op === 'release') {
        await rows("update appointments set status='expired' where id=$1", id)
        await event(id, u, 'released')
        return {}
      }
      await available(a.slot)
      check(
        ['counter', 'momo', 'bank', 'card'].includes(b.method) && (b.method === 'counter' || demo),
        'Cổng thanh toán chưa được cấu hình.',
        400,
      )
      const promo =
        b.code && (await one('select * from promos where code=$1 and active', str(b.code).toUpperCase()))
      check(!b.code || promo, 'Mã khuyến mãi không hợp lệ.', 400)
      await rows(
        "update appointments set status='pending',fee=$1,method=$2,payment=$3 where id=$4",
        Math.round((a.fee * (100 - (promo?.percent || 0))) / 100),
        b.method,
        b.method === 'counter' ? 'unpaid' : 'paid',
        id,
      )
      if (b.method !== 'counter') await recordPayment(u, await appointment(id), 'collect', b, check)
    } else if (op === 'move') {
      check(mine || admin)
      if (!['confirmed', 'pending'].includes(a.status)) conflict()
      if (b.version != null && !a.affected) conflict()
      if (a.affected) {
        check(mine, 'Chờ người bệnh chọn giờ mới.', 409)
        if (b.version != null)
          check(
            await one(
              "select appointment from change_requests where appointment=$1 and version=$2 and state='sent' and $3=any(alternatives) for update",
              a.id,
              b.version,
              b.slot,
            ),
            'Đề xuất đã thay đổi.',
            409,
          )
      }
      const s = await available(b.slot)
      check(s.doctor === a.doctor && s.id !== a.slot, 'Chọn giờ khác của cùng bác sĩ.', 400)
      if (a.follow_id) await validateFollow(a.follow_id, a.patient, a.family_id, s)
      await validatePatient(a.patient, s, id)
      await rows("update change_requests set state='moved',version=version+1 where appointment=$1", a.id)
      await rows(
        "insert into events(appointment,actor,action,detail) values($1,$2,'move_history',$3)",
        a.id,
        u.id,
        a.day + ' ' + a.hour + ' → ' + s.day + ' ' + s.hour,
      )
      await rows("update appointments set slot=$1,status='pending' where id=$2", s.id, id)
    } else if (op === 'collect' || op === 'refund') {
      check(manager)
      if (
        op === 'collect'
          ? a.queue_state === 'no_show' ||
            a.payment !== 'unpaid' ||
            !['confirmed', 'completed'].includes(a.status)
          : a.payment !== 'refund_pending'
      )
        conflict()
      await recordPayment(u, a, op, b, check)
      await rows('update appointments set payment=$1 where id=$2', op === 'collect' ? 'paid' : 'refunded', id)
    } else if (op === 'complete') {
      check(assigned)
      if (a.status === 'completed' && a.queue_state === 'done') return { id }
      if (a.status !== 'confirmed') conflict()
      check(
        a.day < today() || (a.day === today() && a.hour <= clock()),
        'Chưa đến giờ khám. Bạn chỉ có thể hoàn tất từ giờ hẹn.',
        409,
      )
      check(a.queue_state === 'in_progress', 'Cần tiếp nhận, gọi lượt và bắt đầu khám trước.', 409)
      await rows(
        'insert into encounters(appointment,diagnosis,notes,drugs,follow_up,lab) values($1,$2,$3,$4,$5,$6)',
        id,
        need(b.diagnosis),
        need(b.notes, 2000),
        JSON.stringify((b.drugs || []).slice(0, 30).map((d) => ({ name: need(d.name), dose: need(d.dose) }))),
        str(b.follow),
        str(b.lab, 2000),
      )
      await closeDraft(a, b)
      if (b.starts || b.ends) {
        dateRange(b.starts, b.ends || b.starts, today(1), today(365))
        await rows(
          'insert into follow_ups(origin,starts,ends) values($1,$2,$3)',
          id,
          b.starts,
          b.ends || b.starts,
        )
      }
      await rows("update appointments set status='completed' where id=$1", id)
      await rows(
        "update visit_queue set state='done',finished=coalesce(finished,now()),version=version+1 where appointment=$1 and state='in_progress'",
        id,
      )
    } else {
      check(assigned || admin || (mine && op === 'cancel'))
      if (op === 'cancel' ? !['confirmed', 'pending'].includes(a.status) : a.status !== 'pending') conflict()
      const next = { confirm: 'confirmed', reject: 'rejected', cancel: 'cancelled' }[op]
      await rows(
        "update appointments set status=$1,reason=$2,payment=case when $1<>'confirmed' and payment='paid' then 'refund_pending' else payment end where id=$3",
        next,
        op === 'confirm' ? '' : need(b.reason),
        id,
      )
    }
    await event(id, u, op)
    const after = await appointment(id)
    await inform(
      after,
      {
        pay: 'Yêu cầu đặt lịch',
        move: 'Đã đổi giờ khám',
        collect: 'Đã thu phí',
        refund: 'Đã hoàn tiền',
        confirm: 'Lịch đã xác nhận',
        cancel: 'Đã hủy lịch',
        reject: 'Lịch bị từ chối',
        complete: 'Đã hoàn tất khám',
      }[op],
      after.hour + ' · ' + after.day + ' · MC-' + id,
    )
    return { id }
  }
  if (op === 'slot' || op === 'toggleSlot') {
    if (op === 'slot') {
      check(manager || (doctor && id === u.id))
      check(
        b.day >= today() && b.day <= today(90) && !isNaN(Date.parse(b.day)),
        'Chọn ngày hợp lệ trong 90 ngày tới.',
        400,
      )
      const times = b.all ? schedule : [need(b.hour)]
      for (const h of times) {
        check(
          !(await one(
            "select id from time_off where doctor=$1 and state='approved' and $2 between starts and ends and $3 between first_hour and last_hour",
            id,
            b.day,
            h,
          )),
          'Ca đã duyệt nghỉ.',
          409,
        )
        await rows(
          'insert into slots(doctor,day,hour) values($1,$2,$3) on conflict(doctor,day,hour) do update set enabled=true',
          id,
          b.day,
          h,
        )
      }
    } else {
      const s = await one('select * from slots where id=$1 for update', id)
      check(s && (manager || (doctor && s.doctor === u.id)))
      check(
        !(await one(
          "select id from appointments where slot=$1 and status in ('held','pending','confirmed','completed')",
          id,
        )),
        'Giờ này đã có người đặt.',
        409,
      )
      await ensureFree(s)
      await rows('update slots set enabled=not enabled where id=$1', id)
    }
    return {}
  }
  if (op === 'doctor') {
    check(manager)
    const fee = Number(b.fee),
      years = Number(b.years)
    check(
      Number.isInteger(fee) && fee >= 0 && Number.isInteger(years) && years >= 0,
      'Kiểm tra phí và số năm kinh nghiệm.',
      400,
    )
    if (!id) check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email(b.email)), 'Email đăng nhập chưa đúng.', 400)
    if (id) {
      const updated = await one(
        "update accounts set name=$1 where id=$2 and role='doctor' returning id",
        need(b.name),
        id,
      )
      check(updated, 'Không tìm thấy bác sĩ.', 404)
      await rows(
        'update doctors set specialty=$1,fee=$2,years=$3,bio=$4,visible=$5 where id=$6',
        b.specialty,
        fee,
        years,
        str(b.bio),
        !!b.visible,
        id,
      )
      await saveDoctorPhoto(id, b.portrait)
      return { id }
    }
    check(str(b.password).length >= 8, 'Mật khẩu cần ít nhất 8 ký tự.', 400)
    const a = await one(
      "insert into accounts(role,email,phone,name,password) values('doctor',$1,$2,$3,$4) returning id",
      email(b.email),
      str(b.phone),
      need(b.name),
      digest(str(b.password)),
    )
    await rows(
      'insert into doctors(id,specialty,fee,years,bio,visible,photo) values($1,$2,$3,$4,$5,$6,null)',
      a.id,
      b.specialty,
      fee,
      years,
      str(b.bio),
      !!b.visible,
    )
    await saveDoctorPhoto(a.id, b.portrait)
    await ensureRooms()
    return a
  }
  if (op === 'specialty') {
    check(manager)
    if (id) await rows('update specialties set active=not active where id=$1', id)
    else await rows('insert into specialties(name) values($1)', need(b.name))
    return {}
  }
  if (op === 'staff') {
    check(isSuper(u) && ['Quản lý', 'Lễ tân'].includes(b.level) && u.id !== id)
    const info = JSON.stringify({ level: b.level })
    if (id)
      await rows(
        "update accounts set info=$1 where id=$2 and role='admin' and info->>'level'<>'Super admin'",
        info,
        id,
      )
    else {
      check(str(b.password).length >= 8, 'Mật khẩu cần ít nhất 8 ký tự.', 400)
      await rows(
        "insert into accounts(name,email,password,role,info) values($1,$2,$3,'admin',$4)",
        need(b.name),
        email(b.email),
        digest(str(b.password)),
        info,
      )
    }
    return {}
  }
  if (op === 'lock') {
    check(manager && id !== u.id)
    const a = await one('select * from accounts where id=$1', id)
    check(
      !team || !['patient@medicare.test', 'doctor@medicare.test', 'admin@medicare.test'].includes(a?.email),
      'Giữ tài khoản mẫu cho cả nhóm.',
      403,
    )
    check(a && (a.role === 'patient' || (isSuper(u) && a.info.level !== 'Super admin')))
    await rows('update accounts set active=not active where id=$1', id)
    await rows('delete from sessions where owner=$1', id)
    return {}
  }
  if (op === 'personal') {
    if (id) {
      // Retire a family choice without changing historical encounter identities.
      const record = await one('select kind from personal where id=$1 and owner=$2 for update', id, u.id)
      check(record)
      if (record.kind === 'family') {
        check(
          !(await one(
            "select id from appointments where family_id=$1 and status in ('held','confirmed','pending')",
            id,
          )),
          'Hồ sơ này đang có lịch hẹn. Hãy xử lý lịch trước khi xóa.',
          409,
        )
        await rows('update personal set archived=true where id=$1', id)
      } else await rows('delete from personal where id=$1 and owner=$2', id, u.id)
    } else {
      check(
        ['metric', 'family', 'reminder', 'preferences'].includes(b.kind) &&
          JSON.stringify(b.content).length < 2500,
      )
      if (b.kind === 'family') {
        check(patient && typeof b.content?.name === 'string' && typeof b.content?.value === 'string')
        b.content = { name: need(b.content.name, 80), value: need(b.content.value, 60) }
      }
      await rows(
        'insert into personal(owner,kind,content) values($1,$2,$3)',
        u.id,
        b.kind,
        JSON.stringify(b.content),
      )
    }
    return {}
  }
  if (op === 'seen') {
    await rows('update notifications set seen=true where owner=$1 and ($2=0 or id=$2)', u.id, id)
    return {}
  }
  if (op === 'broadcast') {
    check(manager && ['doctor', 'patient', 'all'].includes(b.role))
    await rows(
      "insert into notifications(owner,title,body) select id,$1,$2 from accounts where active and role<>'admin' and ($3='all' or role=$3)",
      need(b.title),
      need(b.body, 800),
      b.role,
    )
    return {}
  }
  if (['review', 'appReview', 'reply'].includes(op))
    return reviewAction(op, b, u, { appointment, check, notify, manager })
  if (op === 'feedback') {
    await rows(
      'insert into reports(owner,title,content) values($1,$2,$3)',
      u.id,
      'Hỗ trợ',
      need(b.content, 800),
    )
    return {}
  }
  if (op === 'promo') {
    check(manager)
    if (id) await rows('update promos set active=not active where id=$1', id)
    else
      await rows(
        'insert into promos(code,percent) values($1,$2)',
        need(b.code, 32).toUpperCase(),
        Number(b.percent),
      )
    return {}
  }
  if (op === 'message') {
    const other = await one('select role from accounts where active and id=$1', id)
    check(
      (patient && other?.role === 'doctor') ||
        (doctor &&
          other?.role === 'patient' &&
          ((await allowPatient(u, id)) ||
            (await one('select id from messages where sender=$1 and recipient=$2', id, u.id)))),
    )
    const file = b.file
    if (file)
      check(
        file.data?.length < 2900000 &&
          typeof file.data === 'string' &&
          /^[a-zA-Z0-9+/=]+$/.test(file.data) &&
          typeof file.name === 'string' &&
          /\.(pdf|jpe?g|png)$/i.test(file.name),
        'Chỉ nhận PDF, JPG, PNG dưới 2 MB.',
        400,
      )
    await rows(
      'insert into messages(sender,recipient,content,attachment) values($1,$2,$3,$4)',
      u.id,
      id,
      file ? str(b.content) : need(b.content, 1500),
      file ? JSON.stringify({ name: str(file.name, 120), data: file.data }) : null,
    )
    await notify(id, 'Tin nhắn mới', u.name + ' vừa gửi tin nhắn.')
    return {}
  }
  if (op === 'file') {
    const f = await one(
      'select attachment from messages where id=$1 and (sender=$2 or recipient=$2)',
      id,
      u.id,
    )
    check(f?.attachment)
    return f.attachment
  }
  if (op === 'xlsx') {
    check(manager && [7, 30, 90].includes(b.days))
    const ExcelJS = (await import('exceljs')).default
    const workbook = new ExcelJS.Workbook()
    const sheet = workbook.addWorksheet('Doanh thu')
    sheet.columns = [
      { header: 'Mã lịch', key: 'id', width: 16 },
      { header: 'Ngày khám', key: 'day', width: 18 },
      { header: 'Bác sĩ', key: 'doctor_name', width: 28 },
      { header: 'Đã thu (VND)', key: 'fee', width: 23 },
    ]
    const paid = await rows(
      appSQL + " where a.payment='paid' and s.day >= $1 and s.day <= $2 order by s.day",
      today(1 - b.days),
      today(),
    )
    sheet.addRows(paid.map((x) => ({ ...x, id: 'MC-' + x.id })))
    sheet.addRow({ id: 'Tổng', fee: paid.reduce((t, x) => t + x.fee, 0) })
    sheet.getColumn(4).numFmt = '#,##0'
    sheet.getRow(1).font = { bold: true }
    await exportLedger(workbook, today(1 - b.days), today())
    return { content: Buffer.from(await workbook.xlsx.writeBuffer()).toString('base64') }
  }
  if (op === 'tables') {
    check(isSuper(u))
    const queries = {
      reviews: 'select id,appointment,score,tag,created from reviews order by id desc',
      ledger: 'select * from ledger order by id desc',
      cash_shifts: 'select * from cash_shifts order by id desc',
      appointments:
        'select id,slot,patient,family_id,follow_id,status,fee,payment,method from appointments order by id desc',
      slots: 'select id,doctor,room_id,day,hour,enabled from slots order by id desc',
      doctors: 'select id,specialty,fee,years,visible from doctors order by id desc',
      specialties: 'select * from specialties order by id desc',
      events: 'select id,appointment,actor,action,created,detail from events order by id desc',
      time_off: 'select * from time_off order by id desc',
      shift_templates: 'select * from shift_templates order by id desc',
      waitlist_entries: 'select * from waitlist_entries order by id desc',
      slot_offers: 'select * from slot_offers order by id desc',
      follow_ups: 'select * from follow_ups order by origin desc',
      rooms: 'select id,code,name,doctor,active from rooms order by id desc',
      visit_queue:
        'select id,appointment,room,visit_day,queue_no,state,arrived,called,started,finished,version from visit_queue order by id desc',
    }
    check(Object.hasOwn(queries, b.table))
    return { rows: await rows(queries[b.table] + ' limit 100') }
  }
  check(false, 'Thao tác chưa hỗ trợ.', 404)
}
