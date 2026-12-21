import { rows, one, clock, today } from './db.mjs'
import { dateRange, requireValue as check } from './aftercare.mjs'
const conflict = (ok, msg = 'Thông tin đã thay đổi. Hãy tải lại.') => check(ok, msg, 409)
export const closed = `exists(select 1 from time_off t where t.doctor=s.doctor and t.state='approved' and s.day between t.starts and t.ends and s.hour between t.first_hour and t.last_hour)`
export const offered = "exists(select 1 from slot_offers o where o.slot=s.id and o.state='offered')"
const booked =
  "exists(select 1 from appointments a where a.slot=s.id and a.status in ('held','pending','confirmed','completed'))"
const period = "case when s.hour<'12:00' then 'am' when s.hour<'18:00' then 'pm' else 'evening' end"
const free = `s.enabled and not ${closed} and not ${offered} and not ${booked}`
const visible =
  'join doctors d on d.id=s.doctor and d.visible join accounts ac on ac.id=d.id and ac.active join specialties sp on sp.id=d.specialty and sp.active'
const slotTime = /^([01]\d|2[0-3]):(00|30)$/
const active = "('waiting','offered')"

export async function shiftData(u, visits) {
  const doctor = u.role === 'doctor',
    patient = u.role === 'patient'
  const filter = doctor ? ' where doctor=$1' : ''
  const arg = doctor ? [u.id] : []
  return {
    templates: patient
      ? []
      : await rows('select * from shift_templates' + filter + ' order by id desc', ...arg),
    leave: patient ? [] : await rows('select * from time_off' + filter + ' order by id desc', ...arg),
    changes: await rows(
      "select * from change_requests where appointment=any($1::int[]) and state<>'moved'",
      visits.map((x) => x.id),
    ),
    waiting: doctor
      ? []
      : await rows(
          `select w.*,o.slot,o.id as offer,o.appointment,ceil(extract(epoch from o.expires-now()))::int as remaining from waitlist_entries w left join slot_offers o on o.entry=w.id where ${patient ? 'w.patient=$1' : 'true'} and (w.state in ${active} or w.ends>=$${patient ? 2 : 1}) order by w.id desc`,
          ...(patient ? [u.id] : []),
          today(-90),
        ),
  }
}

// Called within the same transaction as availability checks. The periodic sweep also
// advances invitations when all clients disconnect, including after a restart.
export async function advanceOffers() {
  const held = await rows(
    "update appointments set status='expired' where status='held' and expires<=now() returning id",
  )
  if (!(await one(`select 1 from waitlist_entries where state in ${active} limit 1`))) return held.length > 0
  const day = today(),
    time = clock()
  const expired = await rows(
    `update slot_offers o set state='expired' from slots s where o.slot=s.id and o.state='offered' and
 (o.expires<=now() or s.day||s.hour<=$1 or not s.enabled or ${closed}) returning o.entry`,
    day + time,
  )
  const ended = await rows(
    `update waitlist_entries set state='expired' where (state='waiting' and ends<$1) or id=any($2::int[]) returning id`,
    day,
    expired.map((x) => x.entry),
  )
  let changed = !!(held.length || ended.length)
  const queue = await rows(
    "select w.* from waitlist_entries w join accounts a on a.id=w.patient and a.active where w.state='waiting' order by w.created,w.id for update of w",
  )
  for (const w of queue) {
    const s = await one(
      `select s.id from slots s ${visible} where s.doctor=$1 and s.day between $2 and $3 and ${period}=$4 and s.day||s.hour>$5 and ${free}
 and not exists(select 1 from appointments a join slots x on a.slot=x.id where a.patient=$6 and x.day=s.day and x.hour=s.hour and a.status in ('held','pending','confirmed'))
 order by s.day,s.hour limit 1 for update of s`,
      w.doctor,
      w.starts,
      w.ends,
      w.period,
      day + time,
      w.patient,
    )
    if (!s) continue
    await rows('insert into slot_offers(entry,slot) values($1,$2)', w.id, s.id)
    await rows("update waitlist_entries set state='offered' where id=$1", w.id)
    await rows(
      "insert into notifications(owner,title,body) values($1,'Đã có giờ trống','Mở mục Đợi giờ trống để trả lời trong 5 phút.')",
      w.patient,
    )
    changed = true
  }
  return changed
}

export async function ensureFree(s, offer = 0) {
  const v = await one(
    `select ${closed} as closed,(select id from slot_offers where slot=s.id and state='offered') as offer from slots s where s.id=$1`,
    s.id,
  )
  conflict(!v.closed, 'Bác sĩ nghỉ trong ca này.')
  conflict((v.offer || 0) === offer, 'Giờ đang được giữ hoặc lời mời đã hết hạn.')
}
export async function takeOffer(b, u, available, validatePatient, event) {
  check(u.role === 'patient')
  const o = await one(
    `select o.*,o.expires>now() as valid from slot_offers o join waitlist_entries w on w.id=o.entry where o.id=$1 and w.patient=$2 for update of o`,
    b.id,
    u.id,
  )
  check(o)
  if (o.state === 'accepted') return { id: o.appointment }
  conflict(o.valid && o.state === 'offered', 'Lời mời không còn hiệu lực.')
  const s = await available(o.slot, o.id)
  await validatePatient(u.id, s)
  const a = await one(
    "insert into appointments(slot,patient,booked_by,status,fee,expires) values($1,$2,$2,'held',$3,now()+interval '5 minutes') returning id",
    s.id,
    u.id,
    s.fee,
  )
  await rows("update slot_offers set state='accepted',appointment=$1 where id=$2", a.id, o.id)
  await rows("update waitlist_entries set state='accepted' where id=$1", o.entry)
  await event(a.id, u, 'accepted_offer')
  return a
}
export async function shiftAction(op, u, b, ctx) {
  const { manager, appointment, available, notify, validatePatient, event } = ctx
  const doctor = u.role === 'doctor',
    patient = u.role === 'patient',
    admin = u.role === 'admin'
  if (op === 'takeOffer') return takeOffer(b, u, available, validatePatient, event)
  if (op === 'waitForSlot') {
    check(
      await one(
        'select d.id from doctors d join accounts a on a.id=d.id join specialties sp on sp.id=d.specialty where d.visible and a.active and sp.active and d.id=$1',
        b.doctor,
      ),
    )
    check(patient)
    dateRange(b.starts, b.ends)
    check(['am', 'pm', 'evening'].includes(b.period), 'Chọn buổi khám.', 400)
    const slots = await rows(
      `select s.id,(${free}) as free from slots s ${visible} where s.doctor=$1 and s.day between $2 and $3 and ${period}=$4 and s.day||s.hour>$5 and s.enabled and not ${closed}`,
      b.doctor,
      b.starts,
      b.ends,
      b.period,
      today() + clock(),
    )
    conflict(!slots.some((s) => s.free), 'Vẫn còn giờ trống. Hãy chọn giờ để đặt trực tiếp.')
    return one(
      'insert into waitlist_entries(patient,doctor,starts,ends,period) values($1,$2,$3,$4,$5) returning id',
      u.id,
      b.doctor,
      b.starts,
      b.ends,
      b.period,
    )
  }
  if (op === 'leaveWait') {
    check(patient)
    const w = await one('select * from waitlist_entries where id=$1 and patient=$2 for update', b.id, u.id)
    check(w)
    conflict(w.state === b.state && ['waiting', 'offered'].includes(w.state))
    if (w.state === 'offered') await rows("update slot_offers set state='declined' where entry=$1", w.id)
    await rows(
      'update waitlist_entries set state=$1 where id=$2',
      w.state === 'waiting' ? 'cancelled' : 'declined',
      w.id,
    )
    return {}
  }
  if (op === 'weekTemplate') {
    check(doctor)
    dateRange(b.starts, b.ends)
    check(
      Array.isArray(b.weekdays) &&
        b.weekdays.length > 0 &&
        b.weekdays.length <= 7 &&
        b.weekdays.every((n) => Number.isInteger(n) && n >= 0 && n <= 6) &&
        Array.isArray(b.hours) &&
        b.hours.length > 0 &&
        b.hours.length <= 48 &&
        b.hours.every((h) => slotTime.test(h)),
      'Chọn thứ và khung giờ.',
      400,
    )
    const days = []
    for (let n = 0; today(n) <= b.ends; n++) {
      if (today(n) >= b.starts && b.weekdays.includes(new Date(today(n)).getUTCDay())) days.push(today(n))
    }
    check(days.length, 'Khoảng ngày không có thứ đã chọn.', 400)
    const created = await rows(
      `insert into slots(doctor,day,hour) select s.doctor,s.day,s.hour from (select $1::int as doctor,day,hour from unnest($2::text[]) day cross join unnest($3::text[]) hour) s where not ${closed} and s.day||s.hour>$4 on conflict do nothing returning id`,
      u.id,
      days,
      b.hours,
      today() + clock(),
    )
    await rows(
      'insert into shift_templates(doctor,starts,ends,weekdays,hours) values($1,$2,$3,$4,$5)',
      u.id,
      b.starts,
      b.ends,
      b.weekdays,
      b.hours,
    )
    return { count: created.length }
  }
  if (op === 'timeOff') {
    check(doctor)
    dateRange(b.starts, b.ends)
    check(
      slotTime.test(b.first) &&
        slotTime.test(b.last) &&
        b.first <= b.last &&
        b.ends + b.last >= today() + clock(),
      'Kiểm tra giờ đầu và giờ cuối của ca.',
      400,
    )
    conflict(
      !(await one(
        "select id from time_off where doctor=$1 and state<>'rejected' and starts<=$2 and ends>=$3 and first_hour<=$4 and last_hour>=$5",
        u.id,
        b.ends,
        b.starts,
        b.last,
        b.first,
      )),
      'Đã có yêu cầu nghỉ trùng giờ.',
    )
    return one(
      'insert into time_off(doctor,starts,ends,first_hour,last_hour) values($1,$2,$3,$4,$5) returning id',
      u.id,
      b.starts,
      b.ends,
      b.first,
      b.last,
    )
  }
  if (op === 'reviewLeave') {
    check(manager && typeof b.approve === 'boolean')
    const t = await one("select * from time_off where id=$1 and state='pending' for update", b.id)
    conflict(t)
    if (b.approve) {
      conflict(t.ends + t.last_hour >= today() + clock(), 'Ca đã qua.')
      const slots = await rows(
        `select s.id,${offered} as offered from slots s where s.doctor=$1 and s.day between $2 and $3 and s.hour between $4 and $5 for update of s`,
        t.doctor,
        t.starts,
        t.ends,
        t.first_hour,
        t.last_hour,
      )
      const affected = await rows(
        `select a.id,a.patient,a.status,a.payment,q.state from appointments a left join visit_queue q on q.appointment=a.id where a.slot=any($1::int[]) and a.status in ('held','pending','confirmed') for update of a`,
        slots.map((s) => s.id),
      )
      conflict(
        !slots.some((s) => s.offered) &&
          !affected.some((a) => a.status === 'held' || (a.state && a.state !== 'withdrawn')),
        'Có lượt đã tiếp nhận, ghi vắng hoặc giờ đang giữ. Kiểm tra lại trước khi duyệt.',
      )
      conflict(
        affected
          .map((a) => a.id + '-' + a.payment)
          .sort()
          .join() === b.preview,
        'Lịch hoặc phí đã thay đổi. Xem lại trước khi duyệt.',
      )
      for (const a of affected)
        await notify(
          a.patient,
          'Cần xếp lại lịch',
          'Bác sĩ nghỉ trong ca này. Vui lòng kiểm tra lịch hẹn.',
          a.id,
        )
    }
    await rows(
      'update time_off set state=$1,reviewer=$2 where id=$3',
      b.approve ? 'approved' : 'rejected',
      u.id,
      t.id,
    )
    await notify(t.doctor, b.approve ? 'Đã duyệt nghỉ' : 'Đã từ chối nghỉ', t.starts + ' – ' + t.ends)
    return {}
  }
  const a = await appointment(b.id)
  check(a && a.affected && ['pending', 'confirmed'].includes(a.status))
  if (op === 'propose') {
    check(
      admin &&
        Array.isArray(b.slots) &&
        b.slots.length > 0 &&
        b.slots.length <= 3 &&
        new Set(b.slots).size === b.slots.length,
    )
    for (const id of b.slots) {
      const s = await available(id)
      check(s.doctor === a.doctor)
      conflict(!(await one(`select 1 from slots s where id=$1 and ${booked}`, id)))
      await validatePatient(a.patient, s, a.id)
      if (a.follow_id)
        conflict(
          await one(
            'select origin from follow_ups where origin=$1 and $2 between starts and ends',
            a.follow_id,
            s.day,
          ),
          'Ngoài hạn tái khám.',
        )
    }
    await rows(
      "insert into change_requests(appointment,alternatives,state) values($1,$2,'sent') on conflict(appointment) do update set alternatives=excluded.alternatives,state='sent',version=change_requests.version+1",
      a.id,
      b.slots,
    )
    await notify(a.patient, 'Có giờ thay thế', 'Chọn giờ mới trong chi tiết lịch hẹn.', a.id)
  } else {
    check(patient && u.id === a.patient && ['declined', 'contact'].includes(b.state))
    const changed = await one(
      `insert into change_requests(appointment,alternatives,state) values($1,'{}',$2) on conflict(appointment) do update set state=excluded.state,version=change_requests.version+1 where change_requests.version=$3 returning version`,
      a.id,
      b.state,
      b.version || 0,
    )
    conflict(changed)
    await rows(
      "insert into notifications(owner,title,body,appointment) select id,'Phản hồi đổi lịch',$1,$2 from accounts where active and role='admin'",
      b.state === 'contact' ? 'Vui lòng gọi lại' : 'Đã từ chối đề xuất',
      a.id,
    )
  }
  await event(a.id, u, op)
  return {}
}
