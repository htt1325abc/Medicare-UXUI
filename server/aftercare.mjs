import { one, rows, today } from './db.mjs'

export function requireValue(ok, message = 'Không có quyền thực hiện.', status = 403) {
  if (!ok) throw Object.assign(new Error(message), { status })
}

export function dateRange(start, end, min = today(), max = today(90)) {
  const valid = (v) =>
    typeof v === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(v) &&
    Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString().slice(0, 10) === v
  requireValue(
    valid(start) && valid(end) && start >= min && end >= start && end <= max,
    'Kiểm tra ngày bắt đầu và kết thúc từ ' + min + ' đến ' + max + '.',
    400,
  )
}
export async function aftercare(u, visits) {
  const ids = visits.map((a) => a.id)
  const follows = await rows(
    `select f.*,n.id as next_id from follow_ups f left join appointments n on n.follow_id=f.origin and n.status in ('held','pending','confirmed','completed')
 where f.origin=any($1::int[]) order by f.ends`,
    ids,
  )
  if (u.role !== 'patient') return { follows, plans: [], logs: [] }
  const plans = await rows(
    'select * from reminder_plans where appointment=any($1::int[]) order by hour,id',
    ids,
  )
  const logs = await rows(
    'select * from reminder_logs where plan=any($1::int[]) order by day desc,changed desc',
    plans.map((p) => p.id),
  )
  return { follows, plans, logs }
}
export async function validateFollow(origin, patient, family, slot) {
  const f = await one(
    `select f.*,a.patient,a.family_id,s.doctor from follow_ups f join appointments a on f.origin=a.id join slots s on s.id=a.slot where origin=$1 for update of f`,
    origin,
  )
  requireValue(f && f.patient === patient && f.family_id === family && f.doctor === slot.doctor)
  requireValue(slot.day >= f.starts && slot.day <= f.ends, 'Giờ này nằm ngoài khoảng tái khám.', 409)
}

export async function reminders(op, b, u) {
  requireValue(u.role === 'patient')
  if (op === 'planReminder') {
    const e = await one(
      'select drugs from encounters e join appointments a on a.id=e.appointment where a.patient=$1 and a.id=$2 for update of e',
      u.id,
      b.id,
    )
    requireValue(e && Number.isSafeInteger(b.drug) && e.drugs[b.drug])
    dateRange(b.starts, b.ends, today(), today(365))
    requireValue(/^([01]\d|2[0-3]):[0-5]\d$/.test(b.hour), 'Nhập giờ dạng 08:30.', 400)
    requireValue(
      !(await one(
        'select id from reminder_plans where enabled and appointment=$1 and drug=$2 and hour=$3 and starts<=$4 and ends>=$5',
        b.id,
        b.drug,
        b.hour,
        b.ends,
        b.starts,
      )),
      'Đã có lời nhắc cho thuốc này vào cùng giờ.',
      409,
    )
    return one(
      'insert into reminder_plans(appointment,drug,hour,starts,ends) values($1,$2,$3,$4,$5) returning id',
      b.id,
      b.drug,
      b.hour,
      b.starts,
      b.ends,
    )
  }
  const r = await one(
    'select p.* from reminder_plans p join appointments a on a.id=p.appointment where a.patient=$1 and p.id=$2 for update of p',
    u.id,
    b.id,
  )
  requireValue(r)
  if (op === 'stopReminder') {
    await rows('update reminder_plans set enabled=false where id=$1', r.id)
    return {}
  }
  const day = today()
  requireValue(
    r.enabled && b.day === day && r.starts <= day && r.ends >= day,
    'Lời nhắc không còn áp dụng cho hôm nay.',
    409,
  )
  requireValue(['taken', 'skipped'].includes(b.state), 'Chọn trạng thái.', 400)
  await rows(
    'insert into reminder_logs(plan,day,state) values($1,$2,$3) on conflict(plan,day) do update set state=excluded.state,changed=now()',
    r.id,
    day,
    b.state,
  )
  return {}
}
