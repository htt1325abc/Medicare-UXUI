import { rows, one, today, clock } from './db.mjs'

const requireState = (ok, message = 'Trạng thái vừa thay đổi. Hãy kiểm tra lại.', status = 409) => {
  if (!ok) throw Object.assign(new Error(message), { status })
}
const permit = (ok) => requireState(ok, 'Bạn không có quyền thực hiện thao tác này.', 403)
const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
const number = (q) => q.room_code + '-' + String(q.queue_no).padStart(3, '0')
const busy = ['called', 'in_progress']

// Rank before applying role visibility. Only the count, never the people ahead, reaches the patient.
export async function readQueue(user, appointments) {
  const list = await rows(
    `with lineup as (
    select q.id,q.appointment,q.room,q.visit_day,q.queue_no,q.state,q.arrived,q.called,q.started,q.finished,
      q.version,q.doctor,s.hour,r.code as room_code,r.name as room_name,
      (count(*) filter (where q.state in ('called','in_progress','waiting')) over (
        partition by q.room,q.visit_day order by case when q.state in ('called','in_progress') then 0 else 1 end,
        s.hour,q.arrived,q.id rows between unbounded preceding and 1 preceding))::int as ahead
    from visit_queue q join rooms r on r.id=q.room join appointments a on a.id=q.appointment
    join slots s on s.id=a.slot where q.visit_day=$1 or q.state in ('in_progress','called'))
    select * from lineup where appointment=any($2::int[]) order by visit_day,hour,arrived,id`,
    today(),
    appointments.map((a) => a.id),
  )
  const visits = new Map(appointments.map((a) => [a.id, a]))
  for (const q of list) {
    const a = visits.get(q.appointment)
    q.patient_name = a.patient_name
    q.doctor_name = a.doctor_name
    if (user.role === 'doctor') q.symptoms = a.symptoms
    q.ticket = q.queue_no ? number(q) : ''
    if (q.state !== 'waiting') delete q.ahead
  }
  return list
}

const rules = {
  checkin: [['absent', 'withdrawn'], 'waiting', 'Đã nhận số khám'],
  no_show: [['absent', 'withdrawn', 'skipped'], 'no_show', 'Đã ghi nhận vắng'],
  restore: [['no_show'], 'waiting', 'Đã tiếp nhận lại'],
  withdraw: [['waiting'], 'withdrawn', 'Đã thu hồi tiếp nhận'],
  call: [['waiting'], 'called', 'Mời vào phòng khám'],
  repeat: [['called'], 'called', 'Mời vào phòng khám'],
  skip: [['called'], 'skipped', 'Tạm bỏ lượt'],
  requeue: [['skipped'], 'waiting', 'Đã trở lại hàng chờ'],
  start: [['called'], 'in_progress', 'Đang khám'],
}

// All mutations take the appointment lock first, just like move, cancel and complete.
export async function changeQueue(user, a, input, notify) {
  const { action, version } = input
  requireState(Object.hasOwn(rules, action), 'Thao tác không hợp lệ.', 400)
  const desk = ['checkin', 'withdraw', 'no_show', 'restore'].includes(action)
  permit(desk ? user.role === 'admin' : user.role === 'doctor' && a.doctor === user.id)
  const q = await one('select * from visit_queue where appointment=$1 for update', a.id)
  const current = q?.state || 'absent'
  const key = String(input.key || '')
    .trim()
    .slice(0, 120)
  requireState(key && Number.isInteger(version), 'Cần mã thao tác và phiên bản.', 400)
  if (
    await one(
      'select id from events where actor=$1 and request_key=$2 and appointment=$3 and action=$4',
      user.id,
      key,
      a.id,
      'queue_' + action,
    )
  )
    return { id: a.id, replay: true }
  requireState(a.status === 'confirmed', 'Lịch không còn ở trạng thái đã xác nhận.')
  const day = today(),
    elapsed = minutes(clock()) - minutes(a.hour)
  const carry = a.day < day && current === 'called' && action === 'skip'
  requireState(a.day === day || carry, 'Chỉ xử lý lịch trong ngày khám.')
  requireState(a.room_id, 'Ca chưa có phòng khám.')
  const room = await one('select * from rooms where id=$1 and active for update', a.room_id)
  requireState(room, 'Phòng khám đã đóng.')
  const [from, to, title] = rules[action]
  if (action === 'checkin' && ['waiting', ...busy].includes(current)) return { id: a.id, replay: true }
  if ((q?.version || 0) !== version || !from.includes(current)) {
    const last = await one(
      "select a.name from events e join accounts a on a.id=e.actor where e.appointment=$1 and e.action like 'queue_%' order by e.id desc limit 1",
      a.id,
    )
    requireState(false, last ? last.name + ' vừa cập nhật lượt này. Hãy kiểm tra lại.' : undefined)
  }
  if (action === 'withdraw') requireState(!q.called, 'Không thu hồi lượt đã gọi.')
  const reason = String(input.reason || '')
    .trim()
    .slice(0, 240)
  if (['withdraw', 'restore', 'no_show'].includes(action))
    requireState(reason, 'Nhập lý do xử lý tại quầy.', 400)
  if (to === 'waiting') requireState(elapsed >= -30, 'Chỉ tiếp nhận từ 30 phút trước giờ hẹn.')
  if (to === 'no_show') requireState(elapsed >= 15, 'Chỉ ghi vắng khi quá giờ ít nhất 15 phút.')
  if (busy.includes(to)) {
    requireState(elapsed >= 0, 'Chưa đến giờ khám.')
    await rows('select id from doctors where id=$1 for update', a.doctor)
    requireState(
      !(await one(
        "select id from visit_queue where (room=$1 or doctor=$2) and state in ('called','in_progress') and appointment<>$3",
        room.id,
        a.doctor,
        a.id,
      )),
      'Phòng hoặc bác sĩ đang bận.',
    )
    if (action === 'call') {
      const first = await one(
        `select q.appointment from visit_queue q join appointments a on a.id=q.appointment join slots s on s.id=a.slot
        where q.room=$1 and q.visit_day=$2 and q.state='waiting' order by s.hour,q.arrived,q.id limit 1`,
        room.id,
        day,
      )
      requireState(first?.appointment === a.id, 'Vui lòng gọi theo thứ tự hàng chờ.')
    }
  }
  if (action === 'checkin' || action === 'restore' || (!q && action === 'no_show')) {
    const n =
      to === 'waiting'
        ? (
            await one(
              'select coalesce(max(queue_no),0)+1 as n from visit_queue where room=$1 and visit_day=$2',
              room.id,
              day,
            )
          ).n
        : null
    await rows(
      `insert into visit_queue(appointment,room,doctor,visit_day,queue_no,state,arrived,reason)
      values($1,$2,$3,$4,$5,$6,case when $5::int is null then null else now() end,$7)
      on conflict(appointment) do update set room=excluded.room,visit_day=excluded.visit_day,
      queue_no=excluded.queue_no,state=excluded.state,arrived=excluded.arrived,reason=excluded.reason,
      called=null,started=null,finished=null,version=visit_queue.version+1`,
      a.id,
      room.id,
      a.doctor,
      day,
      n,
      to,
      reason,
    )
  } else {
    await rows(
      `update visit_queue set state=$1,reason=$2,version=version+1,
      called=case when $1='called' then now() else called end,
      started=case when $1='in_progress' then now() else started end where appointment=$3`,
      to,
      reason,
      a.id,
    )
  }
  const result = await one('select queue_no,version from visit_queue where appointment=$1', a.id)
  const ticket = result.queue_no ? number({ ...result, room_code: room.code }) : ''
  await rows(
    'insert into events(appointment,actor,action,request_key,detail) values($1,$2,$3,$4,$5)',
    a.id,
    user.id,
    'queue_' + action,
    key,
    [ticket, reason].filter(Boolean).join(' · '),
  )
  await notify(a.patient, title, [room.name, ticket, 'MC-' + a.id].filter(Boolean).join(' · '), a.id)
  return { id: a.id, ticket, version: result.version }
}
