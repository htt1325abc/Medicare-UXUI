import React, { useState } from 'react'
import { View } from 'react-native'
import { Star, MessageCircle, CheckCircle2 } from 'lucide-react-native'
import {
  useApp,
  useScreenValue,
  Btn,
  Card,
  Chip,
  Empty,
  Field,
  Hit,
  KV,
  Menu,
  Muted,
  Page,
  Pill,
  Row,
  Section,
  T,
  c,
  date,
  byId,
  flex,
  row,
} from './ui'

export function RatingStats({ doc }: { doc: Row }) {
  if (!doc?.reviewCount) return <Empty>Chưa có đánh giá từ lượt khám đã hoàn tất.</Empty>
  return (
    <Card>
      <Section>Trải nghiệm sau khám</Section>
      <View style={row}>
        <View style={{ minWidth: 82, alignItems: 'center' }}>
          <T w={800} s={34} color={c.navy}>
            {doc.rating}
          </T>
          <Muted>{doc.reviewCount} lượt</Muted>
        </View>
        <View style={[flex, { gap: 4 }]}>
          {doc.breakdown.map((n: number, i: number) => (
            <View style={[row, { gap: 5 }]} key={i}>
              <T s={13}>{5 - i}</T>
              <Star size={13} color="#AD6900" fill="#FDC555" />
              <View style={[flex, { height: 7, backgroundColor: c.bg, borderRadius: 5 }]}>
                <View
                  style={{
                    width: ((100 * n) / doc.reviewCount + '%') as any,
                    height: 7,
                    borderRadius: 5,
                    backgroundColor: c.blue,
                  }}
                />
              </View>
              <T s={13}>{n}</T>
            </View>
          ))}
        </View>
      </View>
      {doc.tags.map((x: Row) => (
        <KV key={x.tag} k={x.tag} v={x.count + ' lượt'} />
      ))}
    </Card>
  )
}
export function ReviewLink({ a }: { a: Row }) {
  const { data, go } = useApp()
  const existing = data.reviews.find((x) => x.appointment === a.id)
  return (
    <Menu
      icon={Star}
      title={existing ? 'Đánh giá của bạn · ' + existing.score + ' ★' : 'Đánh giá lượt khám'}
      sub={existing?.reply ? 'Đã có phản hồi từ phòng khám' : 'MC-' + a.id + ' · BS. ' + a.doctor_name}
      onPress={() => go('visitRating', { id: a.id })}
    />
  )
}
function Response({ review: r }: { review: Row }) {
  return (
    <Card>
      <T w={700} s={18}>
        {r.score} ★ · {r.appointment ? 'Đã gửi đánh giá' : 'Góp ý ứng dụng'}
      </T>
      {!!r.tag && <Pill>{r.tag}</Pill>}
      {!!r.content && <T>{r.content}</T>}
      {r.reply ? (
        <View style={{ gap: 5, backgroundColor: c.light, padding: 14, borderRadius: 14 }}>
          <T w={700} color={c.blue}>
            Phản hồi từ phòng khám
          </T>
          <T>{r.reply}</T>
        </View>
      ) : (
        <Muted>Chưa có phản hồi từ phòng khám.</Muted>
      )}
    </Card>
  )
}
export function Reviews() {
  const { data: d, screen, go, p, run } = useApp()
  const [score, S] = useState(0),
    [tag, K] = useState(''),
    [text, Tt] = useScreenValue('reviewText', '')
  if (screen === 'doctorRatings')
    return (
      <Page title="Đánh giá của bệnh nhân">
        <RatingStats doc={byId(d.doctors, d.me.id)!} />
        <Muted>Thống kê chỉ tính các lượt đã khám. Nhận xét riêng được chuyển đến quản lý.</Muted>
      </Page>
    )
  const visits = d.appointments
    .filter((a) => a.status === 'completed')
    .sort((a, b) => (b.day + b.hour).localeCompare(a.day + a.hour))
  if (screen === 'myReviews')
    return (
      <Page title="Đánh giá của tôi">
        <Section>Lượt đã khám</Section>
        {visits.map((a) => (
          <Card key={a.id}>
            <T w={600}>
              {a.patient_name} · {date(a.day)}
            </T>
            <ReviewLink a={a} />
          </Card>
        ))}
        {!visits.length && <Empty>Chưa có lượt khám hoàn tất.</Empty>}
        <Section>Góp ý ứng dụng</Section>
        {d.reviews
          .filter((x) => !x.appointment)
          .map((r) => (
            <Response key={r.id} review={r} />
          ))}
        <Btn kind="light" icon={MessageCircle} onPress={() => go('rating')}>
          Đánh giá ứng dụng
        </Btn>
      </Page>
    )
  const visit = byId(visits, p.id)
  const existing = d.reviews.find((x) => x.appointment === p.id)
  if (!visit)
    return (
      <Page title="Đánh giá">
        <Empty>Không tìm thấy lượt đã khám.</Empty>
      </Page>
    )
  return (
    <Page
      title="Đánh giá lượt khám"
      footer={
        !existing && (
          <Btn
            icon={CheckCircle2}
            disabled={!score}
            onPress={() => run('review', { id: p.id, score, tag, content: text }, 'Đã gửi đánh giá')}
          >
            Gửi đánh giá
          </Btn>
        )
      }
    >
      <View style={{ backgroundColor: c.navy, borderRadius: 18, padding: 18, gap: 5 }}>
        <T w={600} s={13} color="#A5F2D1">
          MC-{visit.id} · {date(visit.day)} · {visit.hour}
        </T>
        <T w={700} s={19} color="white">
          BS. {visit.doctor_name}
        </T>
        <T color="white">{visit.patient_name}</T>
      </View>
      {existing ? (
        <Response review={existing} />
      ) : (
        <>
          <Card>
            <T w={700} center s={17}>
              Trải nghiệm của bạn thế nào?
            </T>
            <View style={[row, { gap: 1, justifyContent: 'center' }]}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Hit
                  key={n}
                  label={n + ' sao'}
                  accessibilityState={{ selected: score === n }}
                  style={{ padding: 7 }}
                  onPress={() => S(n)}
                >
                  <Star
                    size={32}
                    color={n <= score ? '#B56800' : c.muted}
                    fill={n <= score ? '#FDC555' : 'transparent'}
                  />
                </Hit>
              ))}
            </View>
            <T center w={600} color={c.blue}>
              {
                [
                  'Chọn số sao',
                  'Rất chưa hài lòng',
                  'Chưa hài lòng',
                  'Bình thường',
                  'Hài lòng',
                  'Rất hài lòng',
                ][score]
              }
            </T>
          </Card>
          <T w={600}>Điều đáng chú ý · Tùy chọn</T>
          <View style={[row, { flexWrap: 'wrap', gap: 6 }]}>
            {d.reviewTags.map((t) => (
              <Chip key={t} on={t === tag} onPress={() => K(tag === t ? '' : t)}>
                {t}
              </Chip>
            ))}
          </View>
          <Field
            label="Nhận xét riêng cho quản lý"
            value={text}
            onChange={Tt}
            multi
            compact
            maxLength={800}
            placeholder="Không ghi thông tin bệnh án"
          />
          <Muted>
            Chỉ điểm và lựa chọn phía trên được tính vào thống kê ẩn danh. Mỗi lượt khám được gửi một lần.
          </Muted>
        </>
      )}
    </Page>
  )
}
