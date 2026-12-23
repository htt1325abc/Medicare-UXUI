import { RatingStats, ReviewLink } from './reviews'
import { QueueTicket } from './queue'
import { periods, periodFor, canComplete, upcoming, visitOrder } from './schedule'
import { Week } from './home'
import React, { useState, useEffect } from 'react'
import { View, ScrollView, Platform } from 'react-native'
import {
  ChevronDown,
  ChevronUp,
  CalendarDays,
  Stethoscope,
  ChevronLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleX,
  Wallet,
  Hospital,
  CalendarClock,
  Plus,
  Bell,
  CreditCard,
  Landmark,
  MessageCircle,
  Clock3,
  Star,
  ClipboardCheck,
} from 'lucide-react-native'
import {
  useApp,
  useScreenValue,
  Row,
  Avatar,
  Hero,
  Visit,
  Section,
  c,
  Card,
  Page,
  Hit,
  T,
  Muted,
  Link,
  Chips,
  Chip,
  Btn,
  Empty,
  Menu,
  Tag,
  Field,
  KV,
  Pill,
  IconBtn,
  flex,
  row,
  byId,
  date,
  later,
  cash,
  weekday,
  status,
} from './ui'
import { Reassign, ShiftLink } from './shifts'
export function DayStrip({ days, day, set }: any) {
  return (
    <ScrollView
      horizontal
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ gap: 8 }}
      showsHorizontalScrollIndicator={false}
    >
      {days.map((x: string) => (
        <Hit
          key={x}
          onPress={() => set(x)}
          style={{
            width: 56,
            paddingVertical: 10,
            alignItems: 'center',
            gap: 3,
            backgroundColor: x === day ? c.blue : 'white',
            borderWidth: 1,
            borderColor: x === day ? c.blue : c.line,
            borderRadius: 17,
          }}
        >
          <T w={600} s={12} color={x === day ? '#CAEDFC' : c.muted}>
            {weekday(x)}
          </T>
          <T color={x === day ? 'white' : c.ink} w={700} s={18}>
            {x.slice(8)}
          </T>
          <T s={11} color={x === day ? 'white' : c.muted}>
            Thg {x.slice(5, 7)}
          </T>
        </Hit>
      ))}
    </ScrollView>
  )
}
function Steps({ step }: { step: number }) {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ backgroundColor: c.line, borderRadius: 3, height: 4 }}>
        <View
          style={{ backgroundColor: c.blue, height: 4, borderRadius: 3, width: `${(100 * step) / 3}%` }}
        />
      </View>
      <T color={c.blue} s={12} w={700} style={{ letterSpacing: 1 }}>
        BƯỚC {step} / 3
      </T>
    </View>
  )
}
function Timer({ expires }: any) {
  const { refresh } = useApp()
  const [tick, set] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, Math.floor((Date.parse(expires) - tick) / 1000))
  useEffect(() => {
    if (left === 0) refresh()
  }, [left])
  return (
    <Pill color={c.orange} bg="#FFF2DB">
      {left
        ? 'Giữ chỗ ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')
        : 'Đã hết thời gian giữ chỗ'}
    </Pill>
  )
}
export const payments: Row = {
  paid: 'Đã thanh toán',
  unpaid: 'Chưa thanh toán',
  refund_pending: 'Chờ hoàn tiền',
  refunded: 'Đã hoàn tiền',
}
export function Visits() {
  const { data: d, screen: s, p, go, tab, back, run, toast } = useApp()
  const patient = d.me.role === 'patient',
    admin = d.me.role === 'admin',
    doctor = d.me.role === 'doctor',
    manage = admin && d.me.info.level !== 'Lễ tân'
  const a = byId(d.appointments, p.id),
    doc = byId(d.doctors, ['doctor', 'book', 'review'].includes(s) ? p.id : a?.doctor)
  const follow = d.follows.find((f) => f.origin === (p.followId || byId(d.appointments, p.move)?.follow_id))
  const slots = d.slots.filter(
    (x) =>
      (!follow || (x.day >= follow.starts && x.day <= follow.ends)) &&
      x.doctor === doc?.id &&
      x.enabled &&
      x.day + x.hour > d.day + d.clock,
  )
  const free = slots.filter((x) => !x.taken)
  const [day, D] = useScreenValue(
      'day',
      p.day || (['review', 'book'].includes(s) ? free[0]?.day : d.day) || d.day,
    ),
    [slot, S] = useScreenValue('slot', p.slot || 0),
    [sym, Y] = useState(p.sym || ''),
    [filter, F] = useScreenValue('filter', p.filter || 'all'),
    [calendar, C] = useScreenValue('calendar', !!(p.day || p.calendar)),
    [method, M] = useState('counter'),
    [reason, R] = useState(''),
    [code, K] = useState(''),
    [key] = useState(() => String(Date.now()) + Math.random())
  const [quote, Quote] = useState<Row>()
  const selection = byId(free, slot)
  const [period, expand] = useState(() => periodFor((selection || free.find((x) => x.day === day))?.hour))
  const [family, setFamily] = useState<number>(p.family || 0)
  // Never persist symptoms, family details or payment state. Recheck the slot on reload.
  useEffect(() => {
    if (Platform.OS !== 'web' || s !== 'book') return
    if (!patient || !doc || p.move || p.followId || family) sessionStorage.removeItem('booking')
    else sessionStorage.setItem('booking', JSON.stringify({ id: doc.id, day, slot }))
  }, [s, patient, doc?.id, day, slot, family, p.move, p.followId])
  const members = d.personal.filter((x) => x.kind === 'family')
  const member = byId(members, family)
  const missingMember = !!family && !member

  const days = Array.from(new Set(slots.map((x) => x.day)))
  const target = byId(d.patients, p.patient)
  const profile = doc && (
    <Card style={row}>
      <Avatar name={doc.name} photo={doc.photo} square size={65} />
      <View style={flex}>
        <T s={16} w={700}>
          BS. {doc.name}
        </T>
        <Muted>{doc.specialty_name}</Muted>
        <Muted s={12}>{d.me.site.name}</Muted>
      </View>
    </Card>
  )
  if (s === 'doctor' && doc) {
    const btn =
      admin && !target ? (
        <Btn disabled={!manage} icon={CalendarDays} onPress={() => go('schedule', { id: doc.id })}>
          Lịch làm việc
        </Btn>
      ) : (
        <View style={row}>
          <View style={flex}>
            <Muted s={12}>Phí khám</Muted>
            <T w={700} s={17}>
              {cash(doc.fee)}
            </T>
          </View>
          <Btn disabled={!free.length} onPress={() => go('book', p)}>
            Đặt lịch khám
          </Btn>
        </View>
      )
    return (
      <Page
        hero={
          <Hero>
            <View style={row}>
              <IconBtn icon={ChevronLeft} label="Quay lại" onPress={back} />
              <T w={700} color="white" s={18} style={flex}>
                Hồ sơ bác sĩ
              </T>
              {manage && (
                <Link color="white" onPress={() => go('editDoctor', { id: doc.id })}>
                  Chỉnh sửa
                </Link>
              )}
            </View>
            <View style={{ alignItems: 'center', gap: 6 }}>
              <Avatar name={doc.name} photo={doc.photo} size={106} />
              <T color="white" s={21} w={700}>
                BS. {doc.name}
              </T>
              <T color="#CDEAF5">
                {doc.specialty_name} · {d.me.site.name}
              </T>
            </View>
          </Hero>
        }
        footer={btn}
      >
        <Card style={row}>
          {[
            [doc.years + ' năm', 'Kinh nghiệm'],
            [doc.reviewCount ? doc.rating + ' ★' : '—', doc.reviewCount + ' đánh giá'],
            [
              free[0]?.hour || '—',
              free.length
                ? 'Sớm nhất ' + (free[0].day === d.day ? 'hôm nay' : date(free[0].day).slice(0, 5))
                : 'Đã kín lịch',
            ],
          ].map(([v, k], index) => (
            <Hit
              key={k}
              style={[
                flex,
                {
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: index === 2 && free.length && patient ? c.light : 'transparent',
                },
              ]}
              label={'Chọn giờ ' + v + ' · ' + k}
              onPress={
                index === 2 && free.length && patient
                  ? () => go('book', { ...p, day: free[0].day, slot: free[0].id })
                  : undefined
              }
            >
              <T s={17} center w={700} color={c.blue}>
                {v}
              </T>
              <Muted s={12} center>
                {k}
              </Muted>
            </Hit>
          ))}
        </Card>
        <Section>Giới thiệu</Section>
        <Muted s={14}>
          {doc.bio ||
            'BS. ' +
              doc.name +
              ' có ' +
              doc.years +
              ' năm kinh nghiệm khám và tư vấn chuyên khoa ' +
              doc.specialty_name +
              ' tại ' +
              d.me.site.name +
              '.'}
        </Muted>
        <Section>Lịch khám gần nhất</Section>
        {free.length ? (
          <Card>
            <T w={600}>
              {weekday(free[0].day)}, {date(free[0].day)}
            </T>
            <View style={[row, { flexWrap: 'wrap' }]}>
              {free
                .filter((x) => x.day === free[0].day)
                .slice(0, 3)
                .map((x) => (
                  <Chip
                    key={x.id}
                    onPress={() =>
                      go(admin && !target ? 'schedule' : 'book', { ...p, slot: x.id, day: x.day })
                    }
                  >
                    {x.hour}
                  </Chip>
                ))}
            </View>
          </Card>
        ) : (
          <Empty>Hiện chưa có giờ trống.</Empty>
        )}
        {patient && (
          <Btn kind="light" onPress={() => go('shifts', { doctor: doc.id })}>
            Đợi giờ trống của bác sĩ
          </Btn>
        )}
        {patient && (
          <Btn kind="light" icon={MessageCircle} onPress={() => go('chat', { id: doc.id })}>
            Nhắn tin với bác sĩ
          </Btn>
        )}
        <RatingStats doc={doc} />
        {manage && (
          <Btn kind="light" onPress={() => go('reviews', { doctor: doc.id })}>
            Đánh giá từ bệnh nhân
          </Btn>
        )}
      </Page>
    )
  }
  if (s === 'book' && doc) {
    const next = async () => {
      if (!selection || missingMember) return
      if (p.move) {
        if (await run('move', { id: p.move, slot }, 'Đã đổi giờ, chờ xác nhận')) tab('visits')
        return
      }
      go('review', { ...p, slot, day, sym, family })
    }
    const chooseDay = (v: string) => {
      if (v === day) return
      D(v)
      S(0)
      expand(periodFor(free.find((x) => x.day === v)?.hour))
    }
    const alternate = free.find((x) => x.day > day) || free[0]
    return (
      <Page
        title={p.move ? 'Đổi lịch khám' : 'Chọn lịch khám'}
        footer={
          <>
            <View style={row}>
              <T w={600} style={flex}>
                {selection
                  ? selection.hour + ' · ' + weekday(day) + ', ' + date(day).slice(0, 5)
                  : 'Chưa chọn giờ'}
              </T>
              <T s={16} color={c.blue} w={700}>
                {cash(p.move ? byId(d.appointments, p.move)?.fee : doc.fee)}
              </T>
            </View>
            <Btn disabled={!selection || missingMember} icon={ArrowRight} onPress={next}>
              {p.move ? 'Xác nhận đổi lịch' : 'Xem lại lịch hẹn'}
            </Btn>
          </>
        }
      >
        {!p.move && <Steps step={1} />}
        {p.restored && (
          <Muted>
            {p.lost && !slot
              ? 'Khung giờ cũ không còn trống. Chọn giờ khác.'
              : 'Đã khôi phục lịch đang chọn.'}{' '}
            Vui lòng kiểm tra người khám và nhập lại ghi chú nếu có.
          </Muted>
        )}
        <View style={row}>
          <Avatar name={doc.name} photo={doc.photo} size={50} />
          <View style={flex}>
            <T s={16} w={600}>
              BS. {doc.name}
            </T>
            <Muted>
              {doc.specialty_name} · {d.me.site.name}
            </Muted>
          </View>
        </View>
        {follow && (
          <KV k={'Tái khám · MC-' + follow.origin} v={byId(d.appointments, follow.origin)?.patient_name} />
        )}
        {patient && !follow && !p.move && (members.length > 0 || missingMember) && (
          <>
            <T w={600}>Người khám</T>
            <View style={[row, { flexWrap: 'wrap' }]}>
              {[{ id: 0, name: 'Bản thân' }, ...members.map((m) => ({ id: m.id, name: m.content.name }))].map(
                (m) => (
                  <Chip key={m.id} on={family === m.id} onPress={() => setFamily(m.id)}>
                    {m.name}
                  </Chip>
                ),
              )}
            </View>
            {missingMember && <T color={c.red}>Hồ sơ này không còn khả dụng. Hãy chọn lại người khám.</T>}
          </>
        )}
        {p.move && <KV k="Người khám" v={byId(d.appointments, p.move)?.patient_name} />}
        <Week
          day={day}
          min={d.day}
          max={days.at(-1) || d.day}
          marked={new Set(free.map((x) => x.day))}
          set={chooseDay}
        />
        {!!slot && !selection && (
          <T color={c.orange}>Giờ vừa chọn không còn trống. Bạn hãy chọn giờ khác, ghi chú vẫn được giữ.</T>
        )}
        {periods.map((label, i) => {
          const group = slots.filter((x) => x.day === day && periodFor(x.hour) === i)
          if (!group.length) return null
          const available = group.filter((x) => !x.taken).length
          return (
            <View key={label} style={{ gap: 7 }}>
              <Hit
                onPress={() => expand(i === period ? -1 : i)}
                accessibilityState={{ expanded: period === i }}
                style={[row, { minHeight: 48 }]}
              >
                <T w={600} s={16} style={flex}>
                  {label}
                </T>
                <Muted>{available} khung giờ trống</Muted>
                {period === i ? (
                  <ChevronUp size={18} color={c.blue} />
                ) : (
                  <ChevronDown size={18} color={c.blue} />
                )}
              </Hit>
              {period === i && (
                <View style={[row, { flexWrap: 'wrap', gap: 9 }]}>
                  {group.map((x) => {
                    const on = slot === x.id && !x.taken
                    return (
                      <Hit
                        key={x.id}
                        onPress={() => S(x.id)}
                        disabled={x.taken}
                        label={x.hour + (x.taken ? ', đã kín' : '')}
                        accessibilityState={{ selected: on, disabled: x.taken }}
                        style={[
                          row,
                          {
                            width: '31%',
                            minHeight: 48,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: on ? c.blue : c.line,
                            justifyContent: 'center',
                            gap: 3,
                            backgroundColor: on ? c.blue : 'white',
                          },
                        ]}
                      >
                        <T
                          w={600}
                          s={16}
                          color={on ? 'white' : c.ink}
                          style={{ textDecorationLine: x.taken ? 'line-through' : 'none' }}
                        >
                          {x.hour}
                        </T>
                        {on && <Check size={15} color="white" />}
                      </Hit>
                    )
                  })}
                </View>
              )}
            </View>
          )
        })}
        {!free.some((x) => x.day === day) && (
          <Empty
            action={alternate ? 'Xem giờ trống ngày ' + date(alternate.day) : 'Tìm bác sĩ khác'}
            onPress={() =>
              alternate ? chooseDay(alternate.day) : go('search', { family, patient: p.patient })
            }
          >
            Ngày này chưa có giờ trống.
          </Empty>
        )}
        {patient && !p.move && !follow && (
          <Link onPress={() => go('shifts', { doctor: doc.id, day })}>
            Không có giờ phù hợp? Đăng ký đợi giờ
          </Link>
        )}
        {!p.move && (
          <Field
            compact
            multi
            label="Lý do khám (tùy chọn)"
            value={sym}
            onChange={Y}
            placeholder="Ghi chú ngắn cho bác sĩ"
          />
        )}
      </Page>
    )
  }
  if (s === 'review' && doc)
    return (
      <Page
        title="Xác nhận lịch hẹn"
        footer={
          <Btn
            disabled={!selection || missingMember}
            onPress={async () => {
              const r = await run('hold', {
                id: slot,
                key,
                patient: p.patient,
                symptoms: sym,
                family,
                followId: p.followId,
              })
              if (r) go('pay', { id: r.id }, true)
            }}
          >
            Tiếp tục thanh toán
          </Btn>
        }
      >
        <Steps step={2} />
        {profile}
        {selection && !missingMember ? (
          <>
            <Section>Thông tin buổi khám</Section>
            <Card>
              <KV k="Người khám" v={member?.content.name || target?.name || d.me.name} />
              <KV k="Ngày khám" v={date(selection.day)} />
              <KV k="Thời gian" v={selection.hour + ' · 30 phút'} />
              <KV k="Địa điểm" v={d.me.site.name} />
              <KV k="Lý do" v={sym} />
            </Card>
            <Card>
              <KV k="Phí khám" v={cash(doc.fee)} />
            </Card>
            <Muted>Hệ thống sẽ giữ giờ trong 5 phút để bạn chọn phương thức thanh toán.</Muted>
          </>
        ) : (
          <Empty action="Chọn giờ khác" onPress={back}>
            {missingMember ? 'Hồ sơ người khám đã thay đổi.' : 'Khung giờ vừa được đặt.'}
          </Empty>
        )}
      </Page>
    )
  if (s === 'pay' && a) {
    if (a.status !== 'held')
      return (
        <Page title="Thanh toán">
          <Empty
            action={a.status === 'expired' ? 'Chọn giờ khác' : 'Xem lịch'}
            onPress={() =>
              a.status === 'expired'
                ? go(
                    'book',
                    {
                      id: a.doctor,
                      sym: a.symptoms,
                      family: a.family_id,
                      followId: a.follow_id,
                      patient: a.patient,
                    },
                    true,
                  )
                : tab('visits')
            }
          >
            {a.status === 'expired'
              ? 'Đã hết thời gian giữ chỗ. Ghi chú của bạn vẫn được giữ.'
              : 'Phiên đặt lịch đã kết thúc.'}
          </Empty>
        </Page>
      )
    return (
      <Page
        title="Thanh toán"
        footer={
          <Btn
            onPress={async () => {
              if (code.trim() && !quote) return toast('Hãy áp dụng mã để xem tổng phí trước khi xác nhận.')
              if (await run('pay', { id: a.id, method, code: quote?.code || '' }))
                go('paid', { id: a.id }, true)
            }}
          >
            {method === 'counter' ? 'Xác nhận đặt lịch' : 'Thanh toán thử'}
          </Btn>
        }
      >
        <Steps step={3} />
        <Timer expires={a.expires} />
        <T s={16} w={600}>
          {a.patient_name} · {a.hour}, {date(a.day)}
        </T>
        <Section>Phương thức thanh toán</Section>
        {[
          [Hospital, 'Tại bệnh viện', 'counter'],
          [Wallet, 'Ví MoMo', 'momo'],
          [Landmark, 'Vietcombank', 'bank'],
          [CreditCard, 'Thẻ ngân hàng', 'card'],
        ].map(([I, n, v]: any) => (
          <Card key={v} onPress={() => M(v)} style={[row, { borderColor: method === v ? c.blue : c.line }]}>
            <I size={22} color={c.blue} />
            <T w={600} style={flex}>
              {n}
            </T>
            {method === v && <CheckCircle2 color={c.teal} size={21} />}
          </Card>
        ))}
        <Field
          label="Mã ưu đãi (nếu có)"
          value={code}
          onChange={(v: string) => {
            K(v)
            Quote(undefined)
          }}
          placeholder="Nhập mã giảm giá"
        />
        {!!code.trim() && (
          <Link onPress={async () => Quote(await run('quote', { id: a.id, code }))}>Áp dụng mã</Link>
        )}
        <KV k="Tổng phí" v={cash(quote?.fee ?? a.fee)} />
        <Muted>
          {method === 'counter'
            ? 'Thanh toán tại quầy khi đến khám.'
            : 'Giao dịch mô phỏng. Không thu tiền thật.'}
        </Muted>
      </Page>
    )
  }
  if (s === 'paid' || s === 'confirmed') {
    const closed = a && ['cancelled', 'rejected'].includes(a.status)
    const updated = a && a.status !== 'pending'
    return (
      <Page
        footer={
          <>
            <Btn onPress={() => tab('detail', { id: p.id })}>Xem chi tiết lịch hẹn</Btn>
            <Btn kind="light" onPress={() => tab('home')}>
              Về trang chủ
            </Btn>
          </>
        }
      >
        <View style={{ alignItems: 'center', paddingVertical: 24, gap: 15 }}>
          <View style={{ padding: 22, borderRadius: 80, backgroundColor: closed ? '#FFEEF0' : c.light }}>
            {closed ? <CircleX size={57} color={c.red} /> : <CheckCircle2 size={57} color={c.teal} />}
          </View>
          <T center w={800} s={23}>
            {updated
              ? a.status === 'confirmed'
                ? 'Đã xác nhận lịch hẹn'
                : status[a.status]
              : a?.payment === 'paid'
                ? 'Thanh toán thử thành công'
                : 'Đã gửi yêu cầu đặt lịch'}
          </T>
          <Muted center>
            {closed
              ? a.reason || 'Bạn có thể chọn giờ khám khác.'
              : a?.status === 'completed'
                ? 'Đã có kết quả khám.'
                : a?.status === 'confirmed'
                  ? patient
                    ? 'Lịch đã được duyệt. Bạn có thể xem thông tin buổi khám bên dưới.'
                    : 'Đã gửi thông báo cho bệnh nhân.'
                  : 'Bạn sẽ nhận thông báo khi lịch được duyệt.'}
          </Muted>
        </View>
        {a && (
          <Card>
            <KV k="Mã lịch" v={'MC-' + a.id} />
            <KV k="Người khám" v={a.patient_name} />
            {a.payment && <KV k="Thanh toán" v={payments[a.payment]} />}
            <KV k="Bác sĩ" v={a.doctor_name} />
            <KV k="Ngày giờ" v={a.hour + ' · ' + date(a.day)} />
            <KV k="Trạng thái" v={status[a.status]} />
          </Card>
        )}
      </Page>
    )
  }
  if (s === 'visits') {
    const list = d.appointments.filter(
      (x) =>
        !['expired'].includes(x.status) &&
        (!calendar || x.day === day) &&
        (filter === 'all' ||
          x.status === filter ||
          (filter === 'cancelled' && x.status === 'rejected') ||
          (filter === 'upcoming' && upcoming(x, d)) ||
          (filter === 'active' && ['confirmed', 'pending', 'completed'].includes(x.status))),
    )
    list.sort(visitOrder(d))
    return (
      <Page
        root
        title={patient ? 'Lịch hẹn của tôi' : 'Lịch hẹn khám'}
        action={
          <IconBtn
            label="Lịch theo ngày"
            icon={CalendarDays}
            bg={calendar ? c.blue : 'white'}
            tone={calendar ? 'white' : c.blue}
            onPress={() => {
              C(!calendar)
              if (calendar && filter === 'active') F('all')
            }}
          />
        }
      >
        <Chips
          value={filter}
          set={F}
          options={[
            { id: 'all', name: 'Tất cả' },
            ...(admin && calendar ? [{ id: 'active', name: 'Lịch trong ngày' }] : []),
            ...(patient ? [{ id: 'upcoming', name: 'Sắp tới' }] : []),
            ...['pending', 'confirmed', 'completed', 'cancelled'].map((id) => ({ id, name: status[id] })),
          ]}
        />
        {calendar && (
          <Week
            day={day}
            set={D}
            min={later(d.day, -90)}
            max={later(d.day, 90)}
            marked={
              new Set(d.appointments.filter((x) => !['expired', 'held'].includes(x.status)).map((x) => x.day))
            }
          />
        )}
        <Btn kind="light" icon={Clock3} onPress={() => go('queue')}>
          {patient ? 'Phiếu khám hôm nay' : admin ? 'Tiếp nhận hôm nay' : 'Hàng chờ hôm nay'}
        </Btn>
        {patient && (
          <Btn kind="light" icon={Plus} onPress={() => go('specialties')}>
            Đặt lịch mới
          </Btn>
        )}
        <T w={700} s={17}>
          {list.length} lịch hẹn{calendar ? ' · ' + date(day) : ''}
        </T>
        {list.map((x) => (
          <Visit key={x.id} a={x} />
        ))}
        {!list.length && <Empty>Chưa có lịch phù hợp.</Empty>}
        {patient && <ShiftLink />}
      </Page>
    )
  }
  if (s === 'notices')
    return (
      <Page title="Thông báo" action={<Link onPress={() => run('seen')}>Đọc tất cả</Link>}>
        <Chips
          value={filter}
          set={F}
          options={[
            { id: 'all', name: 'Tất cả' },
            { id: 'appt', name: 'Lịch hẹn' },
            { id: 'other', name: 'Khác' },
          ]}
        />
        {d.notices
          .filter((x) => filter === 'all' || !!x.appointment === (filter === 'appt'))
          .map((x) => (
            <Card
              key={x.id}
              onPress={async () => {
                await run('seen', { id: x.id })
                if (x.title === 'Phản hồi đánh giá')
                  go(x.appointment ? 'visitRating' : 'myReviews', { id: x.appointment })
                else if (x.appointment && x.title === 'Có kết quả bổ sung')
                  go('result', { id: x.appointment })
                else if (x.appointment) go('detail', { id: x.appointment })
                else if (x.title === 'Đã có giờ trống') go('shifts')
                else if (x.title === 'Tin nhắn mới') tab('consult')
              }}
              style={{ backgroundColor: x.seen ? 'white' : '#E1F4FF' }}
            >
              <Menu title={x.title} icon={Bell} sub={x.body} />
            </Card>
          ))}
        {!d.notices.length && <Empty>Bạn chưa có thông báo.</Empty>}
      </Page>
    )
  if (!a)
    return (
      <Page title="Lịch hẹn">
        <Empty>Không tìm thấy lịch.</Empty>
      </Page>
    )
  if (['cancel', 'reject'].includes(s)) {
    const label = s === 'reject' ? 'Từ chối lịch hẹn' : 'Hủy lịch hẹn'
    return (
      <Page
        title={label}
        footer={
          <Btn
            kind="danger"
            disabled={!reason.trim()}
            onPress={async () => {
              if (await run(s, { id: a.id, reason }, 'Đã cập nhật lịch')) tab('visits')
            }}
          >
            {label}
          </Btn>
        }
      >
        <Card>
          <KV k="Mã lịch" v={'MC-' + a.id} />
          <KV k="Thời gian" v={a.hour + ' · ' + date(a.day)} />
        </Card>
        <Muted>
          {doctor && s === 'cancel' ? 'Vui lòng hủy trước giờ khám ít nhất 2 giờ. ' : ''}Lý do sẽ được lưu
          trong thông tin lịch hẹn.
        </Muted>
        {(patient
          ? ['Bận việc cá nhân', 'Muốn đổi bác sĩ']
          : ['Trùng lịch làm việc', 'Bác sĩ có việc đột xuất', 'Ngoài chuyên môn']
        ).map((x) => (
          <Chip key={x} on={x === reason} onPress={() => R(x)}>
            {x}
          </Chip>
        ))}
        <Field label="Lý do" multi value={reason} onChange={R} />
        <Btn kind="light" onPress={back}>
          Giữ lịch hẹn
        </Btn>
      </Page>
    )
  }
  const pending = a.status === 'pending',
    accepted = a.status === 'confirmed',
    locked = !!a.queue_state && a.queue_state !== 'withdrawn'
  return (
    <Page title="Chi tiết lịch hẹn">
      <View style={row}>
        <T w={700} style={flex}>
          MC-{a.id}
        </T>
        <Tag value={a.affected ? 'affected' : (accepted && a.queue_state) || a.status} />
      </View>
      {a.affected && <Reassign a={a} />}
      {!a.affected && patient && accepted && (a.day === d.day || a.queue_state === 'in_progress') ? (
        <QueueTicket a={a} />
      ) : (
        profile
      )}
      {!a.affected &&
        !patient &&
        accepted &&
        (a.day === d.day || ['called', 'in_progress'].includes(a.queue_state)) && (
          <Btn onPress={() => go('queue', { id: a.id })}>
            {admin ? 'Mở quầy tiếp nhận' : 'Xem lượt tại phòng khám'}
          </Btn>
        )}
      <Card>
        <KV k="Người khám" v={a.patient_name} />
        <KV k="Ngày" v={date(a.day)} />
        <KV k="Thời gian" v={a.hour + ' · 30 phút'} />
        <KV k="Địa điểm" v={d.me.site.name} />
        {a.fee != null && <KV k="Phí khám" v={cash(a.fee)} />}
        {a.payment && <KV k="Thanh toán" v={payments[a.payment]} />}
        {a.symptoms && <KV k="Lý do khám" v={a.symptoms} />}
        {a.reason && <KV k="Lý do" v={a.reason} />}
      </Card>
      {!!a.follow_id && (
        <Link onPress={() => go('detail', { id: a.follow_id })}>Lần trước · MC-{a.follow_id}</Link>
      )}
      {d.follows
        .filter((f) => f.origin === a.id && f.next_id)
        .map((f) => (
          <Link key={f.origin} onPress={() => go('detail', { id: f.next_id })}>
            Lịch tái khám · MC-{f.next_id}
          </Link>
        ))}
      {a.status === 'held' && <Btn onPress={() => go('pay', { id: a.id })}>Tiếp tục thanh toán</Btn>}
      {!a.affected && !patient && pending && (
        <View style={row}>
          <Btn style={flex} kind="danger" onPress={() => go('reject', p)}>
            Từ chối
          </Btn>
          <Btn
            style={flex}
            onPress={async () => {
              if (await run('confirm', p)) go('confirmed', p)
            }}
          >
            Xác nhận
          </Btn>
        </View>
      )}
      {!a.affected && doctor && accepted && (
        <>
          {canComplete(a, d) ? (
            <Btn icon={Stethoscope} onPress={() => go('exam', p)}>
              Tiếp tục khám
            </Btn>
          ) : (
            <Muted>Chỉ khám khi bệnh nhân đã đến, được gọi và đến giờ hẹn.</Muted>
          )}
          <Btn kind="light" onPress={() => go('ai', { id: a.id })}>
            Tóm tắt trước khám
          </Btn>
          <Btn kind="light" onPress={() => go('patient', { id: a.patient, family: a.family_id })}>
            Xem hồ sơ bệnh nhân
          </Btn>
        </>
      )}
      {!locked && (patient || (admin && !a.affected)) && (accepted || pending) && (
        <Btn kind="light" icon={CalendarClock} onPress={() => go('book', { move: a.id, id: a.doctor })}>
          Thay đổi lịch
        </Btn>
      )}
      {!locked && (accepted || (patient && pending)) && (
        <Btn kind="danger" onPress={() => go('cancel', p)}>
          Hủy lịch hẹn
        </Btn>
      )}
      {patient && a.status === 'completed' && <ReviewLink a={a} />}
      {a.status === 'completed' && !admin && <Btn onPress={() => go('result', p)}>Xem kết quả khám</Btn>}
      {patient && (
        <Btn kind="link" onPress={() => go('hospital')}>
          Xem địa chỉ và chỉ đường
        </Btn>
      )}
    </Page>
  )
}
