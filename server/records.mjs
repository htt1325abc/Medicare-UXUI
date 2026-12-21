import { one, rows, today } from './db.mjs'
import { requireValue as check, dateRange } from './aftercare.mjs'
export async function records(u, visits) {
  const ids = visits.map((a) => a.id)
  const admin = u.role === 'admin'
  const counts =
    admin && u.info.level !== 'Lễ tân'
      ? await one(
          `select count(*)::int as pending,count(*) filter(where due<$1)::int as late from encounters e where due is not null and not exists(select 1 from result_versions v where v.appointment=e.appointment)`,
          today(),
        )
      : null
  const drafts =
    u.role === 'doctor'
      ? await rows('select * from encounter_drafts where appointment=any($1::int[])', ids)
      : []
  const versions = admin
    ? []
    : await rows(
        'select * from result_versions where appointment=any($1::int[]) order by published desc,version desc',
        ids,
      )
  return { counts, drafts, versions }
}
export async function saveDraft(a, b) {
  check(a.status === 'confirmed' && a.queue_state === 'in_progress', 'Lượt khám đã đóng.', 409)
  const v = b.content
  check(
    v &&
      typeof v === 'object' &&
      Array.isArray(v.drugs) &&
      v.drugs.length <= 30 &&
      JSON.stringify(v).length <= 30000,
    'Kiểm tra độ dài bản nháp.',
    400,
  )
  const content = {}
  for (const field of ['diagnosis', 'notes', 'lab', 'follow', 'starts', 'ends', 'due', 'drug', 'dose']) {
    check(typeof (v[field] ?? '') === 'string', 'Dữ liệu không hợp lệ.', 400)
    content[field] = v[field] || ''
  }
  content.drugs = v.drugs.map((d) => {
    check(typeof d.name === 'string' && typeof d.dose === 'string')
    return { name: d.name, dose: d.dose }
  })
  const before = await one('select * from encounter_drafts where appointment=$1 for update', a.id)
  if ((before?.version || 0) !== b.version) return { conflict: true, draft: before }
  return one(
    `insert into encounter_drafts(appointment,content,version) values($1,$2,1)
 on conflict(appointment) do update set content=excluded.content,version=encounter_drafts.version+1,updated=now() returning version,updated`,
    a.id,
    JSON.stringify(content),
  )
}
export async function closeDraft(a, b) {
  const draft = await one('select version from encounter_drafts where appointment=$1 for update', a.id)
  check((draft?.version || 0) === (b.version ?? 0), 'Bản nháp đã thay đổi. Kiểm tra trước khi ký.', 409)
  if (b.due) {
    dateRange(b.due, b.due, today(), today(365))
    await rows('update encounters set due=$2 where appointment=$1', a.id, b.due)
  }
  await rows('delete from encounter_drafts where appointment=$1', a.id)
}
export async function publish(a, b, u, notify, event) {
  check(
    a.status === 'completed' &&
      b.reviewed === true &&
      typeof b.content === 'string' &&
      b.content.trim() &&
      b.content.length <= 4000 &&
      Number.isInteger(b.version) &&
      b.version >= 0,
    'Hãy xem lại và duyệt nội dung trước khi phát hành.',
    400,
  )
  const text = b.content.trim()
  const last = await one(
    'select * from result_versions where appointment=$1 order by version desc limit 1 for update',
    a.id,
  )
  if (last && last.content === text) return { version: last.version }
  check((last?.version || 0) === b.version, 'Đã có bản mới. Đọc lại trước khi phát hành.', 409)
  const result = await one(
    'insert into result_versions(appointment,version,content,author)values($1,$2,$3,$4) returning version',
    a.id,
    b.version + 1,
    text,
    u.id,
  )
  await event(a.id, u, 'result_published')
  await notify(a.patient, 'Có kết quả bổ sung', 'Mở kết quả MC-' + a.id + ' để xem cập nhật.', a.id)
  return result
}
