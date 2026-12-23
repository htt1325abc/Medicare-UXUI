import { rows, one } from './db.mjs'

export const tags = ['Giải thích rõ', 'Lắng nghe', 'Đúng giờ', 'Chờ lâu', 'Cần hướng dẫn thêm']
const joined =
  ' from reviews r left join appointments ap on ap.id=r.appointment left join slots s on s.id=ap.slot'
export async function feedbackData(u, manager, doctors) {
  // Only aggregate predefined reasons. Free text and replies stay with the owner and managers.
  const grouped = await rows(
    'select s.doctor,r.score,r.tag,count(*)::int as n' +
      joined +
      " where ap.status='completed' group by s.doctor,r.score,r.tag",
  )
  for (const doc of doctors) {
    const stats = grouped.filter((x) => x.doctor === doc.id)
    const count = stats.reduce((n, x) => n + x.n, 0)
    doc.reviewCount = count
    doc.rating = count ? Number((stats.reduce((n, x) => n + x.score * x.n, 0) / count).toFixed(1)) : null
    doc.breakdown = [5, 4, 3, 2, 1].map((score) =>
      stats.filter((x) => x.score === score).reduce((n, x) => n + x.n, 0),
    )
    doc.tags = tags
      .map((tag) => ({ tag, count: stats.filter((x) => x.tag === tag).reduce((n, x) => n + x.n, 0) }))
      .filter((x) => x.count)
  }
  if (manager)
    return rows('select r.*,s.doctor,a.name' + joined + ' join accounts a on r.owner=a.id order by r.id desc')
  if (u.role === 'patient') return rows('select * from reviews where owner=$1 order by id desc', u.id)
  return []
}
export async function reviewAction(op, b, u, { appointment, check, notify, manager }) {
  if (op === 'reply') {
    check(manager)
    const reply = String(b.reply || '').trim()
    check(reply && reply.length <= 800, 'Nhập phản hồi từ 1 đến 800 ký tự.', 400)
    const r = await one(
      "update reviews set reply=$1 where id=$2 and reply='' returning owner,appointment",
      reply,
      b.id,
    )
    check(r, 'Đánh giá không tồn tại hoặc đã được phản hồi.', 409)
    await notify(r.owner, 'Phản hồi đánh giá', 'Bạn có phản hồi mới từ phòng khám.', r.appointment)
    return {}
  }
  check(u.role === 'patient')
  check(Number.isInteger(b.score) && b.score >= 1 && b.score <= 5, 'Chọn từ 1 đến 5 sao.', 400)
  const content = String(b.content || '').trim()
  check(content.length <= 800, 'Nhận xét tối đa 800 ký tự.', 400)
  let id = null
  const tag = b.tag || ''
  if (op === 'review') {
    check(Number.isInteger(b.id), 'Chọn lượt khám cần đánh giá.', 400)
    const a = await appointment(b.id)
    check(a && a.patient === u.id)
    check(a.status === 'completed', 'Chỉ đánh giá lượt đã khám.', 409)
    check(!tag || tags.includes(tag), 'Lựa chọn không hợp lệ.', 400)
    id = a.id
  } else check(!tag && !b.id, 'Góp ý ứng dụng không gắn với lượt khám.', 400)
  const saved = await one(
    `insert into reviews(owner,score,content,appointment,tag) values($1,$2,$3,$4,$5)
 on conflict do nothing returning id`,
    u.id,
    b.score,
    content,
    id,
    tag,
  )
  check(saved, 'Lượt khám này đã được đánh giá.', 409)
  return saved
}
