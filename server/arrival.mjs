import { randomInt } from 'node:crypto'
import { sessionHash } from './hosting.mjs'
import { today, clock, one, rows } from './db.mjs'
import { changeQueue } from './queue.mjs'

const minutes = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
export async function arrival(op, b, u, { check, appointment, notify }) {
  const issue = op === 'issuePass'
  check(issue ? u.role === 'patient' : u.role === 'admin')
  const invalid = 'Mã không còn hiệu lực. Hãy yêu cầu bệnh nhân tạo mã mới.'
  const code = issue
    ? String(randomInt(1000000000, 10000000000))
    : String(b.code || '')
        .trim()
        .replace(/^MCQR-/, '')
        .replace(/\s/g, '')
  check(/^\d{10}$/.test(code), 'Nhập đủ 10 chữ số trên phiếu.', 400)
  const fingerprint = sessionHash('arrival:' + code)
  const id = issue
    ? Number(b.id)
    : (await one('select appointment from arrival_passes where fingerprint=$1', fingerprint))?.appointment
  check(id, invalid, 409)
  // Match the lock order of manual check-in and appointment changes.
  const a = await appointment(id)
  check(a && (!issue || a.patient === u.id))
  check(
    a.status === 'confirmed' &&
      a.day === today() &&
      !a.affected &&
      a.room_id &&
      (!a.queue_state || a.queue_state === 'withdrawn') &&
      minutes(clock()) >= minutes(a.hour) - 30,
    'Chỉ tiếp nhận lịch đã xác nhận trong ngày, từ 30 phút trước giờ khám và chưa nhận số.',
    409,
  )
  if (issue) {
    const expires = new Date(Date.now() + 300000).toISOString()
    await rows(
      `insert into arrival_passes(appointment,slot,fingerprint,expires,version) values($1,$2,$3,$4,$5)
     on conflict(appointment) do update set slot=excluded.slot,fingerprint=excluded.fingerprint,expires=excluded.expires,version=excluded.version,consumed=null`,
      id,
      a.slot,
      fingerprint,
      expires,
      a.queue_version || 0,
    )
    return { code, expires, seconds: 300 }
  }
  const pass = await one(
    'select * from arrival_passes where appointment=$1 and fingerprint=$2 and consumed is null for update',
    id,
    fingerprint,
  )
  check(
    pass &&
      pass.slot === a.slot &&
      pass.version === (a.queue_version || 0) &&
      Date.parse(pass.expires) > Date.now(),
    invalid,
    409,
  )
  if (op === 'previewPass') return { id, patient: a.patient_name, doctor: a.doctor_name, hour: a.hour }
  check(Number(b.id) === id, invalid, 409)
  const result = await changeQueue(
    u,
    a,
    { action: 'checkin', version: pass.version, key: 'arrival-' + id + '-' + pass.version },
    notify,
  )
  await rows('update arrival_passes set consumed=now() where appointment=$1', id)
  return result
}
