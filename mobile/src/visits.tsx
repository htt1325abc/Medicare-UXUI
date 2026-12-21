import React, { useState, useEffect } from 'react'
import { View, ScrollView } from 'react-native'
import {
  CalendarDays,
  Stethoscope,
  ChevronLeft,
  ArrowRight,
  Check,
  CheckCircle2,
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
function Timer({ expires }: any) {
  const [tick, set] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, Math.floor((Date.parse(expires) - tick) / 1000))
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
  const slots = d.slots.filter(
    (x) => x.doctor === doc?.id && x.enabled && (x.day > d.day || x.hour > d.clock),
  )
  const free = slots.filter((x) => !x.taken)
  const [day, D] = useState(p.day || (['review', 'book'].includes(s) ? free[0]?.day : d.day) || d.day),
    [slot, S] = useState(p.slot || 0),
    [sym, Y] = useState(p.sym || ''),
    [filter, F] = useState(p.filter || 'all'),
    [calendar, C] = useState(!!(p.day || p.calendar)),
    [method, M] = useState('counter'),
    [reason, R] = useState(''),
    [code, K] = useState(''),
    [key] = useState(() => String(Date.now()) + Math.random())
  const [quote, Quote] = useState<Row>()
  const selection = byId(free, slot)
  const days = Array.from(new Set(slots.map((x) => x.day)))
  const target = byId(d.patients, p.patient)
  const profile = doc && (
    <Card style={row}>
      <Avatar photo={doc.photo} square size={65} />
      <View style={flex}>
        <T s={16} w={700}>
          BS. {doc.name}
        </T>
        <Muted>{doc.specialty_name}</Muted>
        <Muted s={12}>Bệnh viện Đà Nẵng</Muted>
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
              <Avatar photo={doc.photo} size={106} />
              <T color="white" s={21} w={700}>
                BS. {doc.name}
              </T>
              <T color="#CDEAF5">{doc.specialty_name} · Bệnh viện Đà Nẵng</T>
            </View>
          </Hero>
        }
        footer={btn}
      >
        <Card style={row}>
          {[
            [doc.years + ' năm', 'Kinh nghiệm'],
            [doc.rating + ' ★', 'Đánh giá'],
            [free.length, 'Giờ trống'],
          ].map(([v, k]) => (
            <View key={k} style={flex}>
              <T s={17} center w={700} color={c.blue}>
                {v}
              </T>
              <Muted s={11} center>
                {k}
              </Muted>
            </View>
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
              ' tại Bệnh viện Đà Nẵng.'}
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
          <Btn kind="light" icon={MessageCircle} onPress={() => go('chat', { id: doc.id })}>
            Nhắn tin với bác sĩ
          </Btn>
        )}
        {manage && (
          <Btn kind="light" onPress={() => go('reviews')}>
            Đánh giá từ bệnh nhân
          </Btn>
        )}
      </Page>
    )
  }
  if (s === 'book' && doc) {
    const next = async () => {
      if (!selection) return
      if (p.move) {
        if (await run('move', { id: p.move, slot }, 'Đã đổi giờ, chờ xác nhận')) tab('visits')
        return
      }
      go('review', { ...p, slot, day, sym })
    }
    return (
      <Page
        title={p.move ? 'Đổi lịch khám' : 'Chọn lịch khám'}
        footer={
          <Btn disabled={!selection} icon={ArrowRight} onPress={next}>
            {p.move ? 'Xác nhận đổi lịch' : 'Tiếp tục'}
            {selection ? ' · ' + selection.hour : ''}
          </Btn>
        }
      >
        {profile}
        <Section>Chọn ngày khám</Section>
        <DayStrip
          days={days}
          day={day}
          set={(v: string) => {
            D(v)
            S(0)
          }}
        />
        <Section>Khung giờ khả dụng</Section>
        {['Buổi sáng', 'Buổi chiều'].map((label, i) => {
          const group = slots.filter((x) => x.day === day && x.hour < '12:00' === (i === 0))
          return group.length ? (
            <View key={label} style={{ gap: 10 }}>
              <Muted>{label}</Muted>
              <View style={[row, { flexWrap: 'wrap', gap: 9 }]}>
                {group.map((x) => (
                  <Chip
                    key={x.id}
                    style={{
                      width: '30.7%',
                      borderRadius: 13,
                      paddingHorizontal: 2,
                      backgroundColor: x.taken ? '#DCE5EE' : slot === x.id ? c.blue : 'white',
                    }}
                    on={!x.taken && slot === x.id}
                    disabled={x.taken}
                    onPress={() => S(x.id)}
                  >
                    {x.taken ? 'Đã đặt' : x.hour}
                  </Chip>
                ))}
              </View>
            </View>
          ) : null
        })}
        {!free.some((x) => x.day === day) && <Empty>Ngày này đã hết giờ trống. Hãy chọn ngày khác.</Empty>}
        {!p.move && (
          <Field
            multi
            label="Lý do khám (tùy chọn)"
            value={sym}
            onChange={Y}
            placeholder="Mô tả ngắn để bác sĩ chuẩn bị"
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
            disabled={!selection}
            onPress={async () => {
              const r = await run('hold', { id: slot, key, patient: p.patient, symptoms: sym })
              if (r) go('pay', { id: r.id }, true)
            }}
          >
            Tiếp tục thanh toán
          </Btn>
        }
      >
        {profile}
        {selection ? (
          <>
            <Section>Thông tin buổi khám</Section>
            <Card>
              <KV k="Người khám" v={target?.name || d.me.name} />
              <KV k="Ngày khám" v={date(selection.day)} />
              <KV k="Thời gian" v={selection.hour + ' · 30 phút'} />
              <KV k="Địa điểm" v="Bệnh viện Đà Nẵng" />
              <KV k="Lý do" v={sym} />
            </Card>
            <Card>
              <KV k="Phí khám" v={cash(doc.fee)} />
            </Card>
            <Muted>Hệ thống sẽ giữ giờ trong 5 phút để bạn chọn phương thức thanh toán.</Muted>
          </>
        ) : (
          <Empty action="Chọn giờ khác" onPress={back}>
            Khung giờ vừa được đặt.
          </Empty>
        )}
      </Page>
    )
  if (s === 'pay' && a) {
    if (a.status !== 'held')
      return (
        <Page title="Thanh toán">
          <Empty action="Xem lịch" onPress={() => tab('visits')}>
            Phiên đặt lịch đã kết thúc.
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
        <Timer expires={a.expires} />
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
  if (s === 'paid' || s === 'confirmed')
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
          <View style={{ padding: 22, borderRadius: 80, backgroundColor: '#D3F6EB' }}>
            <CheckCircle2 size={57} color={c.teal} />
          </View>
          <T center w={800} s={23}>
            {s === 'confirmed'
              ? 'Đã xác nhận lịch hẹn!'
              : a?.payment === 'paid'
                ? 'Thanh toán thử thành công'
                : 'Đã gửi yêu cầu đặt lịch'}
          </T>
          <Muted center>
            {s === 'confirmed'
              ? 'Bệnh nhân đã nhận được thông báo.'
              : 'Bạn sẽ nhận thông báo khi lịch được duyệt.'}
          </Muted>
        </View>
        {a && (
          <Card>
            <KV k="Mã lịch" v={'MC-' + a.id} />
            <KV k="Bác sĩ" v={a.doctor_name} />
            <KV k="Ngày giờ" v={a.hour + ' · ' + date(a.day)} />
            <KV k="Trạng thái" v={status[a.status]} />
          </Card>
        )}
      </Page>
    )
  if (s === 'visits') {
    const list = d.appointments.filter(
      (x) =>
        !['expired'].includes(x.status) &&
        (!calendar || x.day === day) &&
        (filter === 'all' ||
          x.status === filter ||
          (filter === 'cancelled' && x.status === 'rejected') ||
          (filter === 'upcoming' && ['confirmed', 'pending', 'held'].includes(x.status))),
    )
    list.sort((a, b) => (a.day + a.hour).localeCompare(b.day + b.hour) * (filter === 'completed' ? -1 : 1))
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
            onPress={() => C(!calendar)}
          />
        }
      >
        <Chips
          value={filter}
          set={F}
          options={[
            { id: 'all', name: 'Tất cả' },
            ...(patient ? [{ id: 'upcoming', name: 'Sắp tới' }] : []),
            ...['pending', 'confirmed', 'completed', 'cancelled'].map((id) => ({ id, name: status[id] })),
          ]}
        />
        {calendar && (
          <DayStrip day={day} set={D} days={Array.from({ length: 15 }, (_, i) => later(d.day, i))} />
        )}
        {patient && (
          <Btn kind="light" icon={Plus} onPress={() => go('specialties')}>
            Đặt lịch mới
          </Btn>
        )}
        {list.map((x) => (
          <Visit key={x.id} a={x} />
        ))}
        {!list.length && <Empty>Chưa có lịch phù hợp.</Empty>}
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
                if (x.appointment) go('detail', { id: x.appointment })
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
    accepted = a.status === 'confirmed'
  return (
    <Page title="Chi tiết lịch hẹn">
      <View style={row}>
        <T w={700} style={flex}>
          MC-{a.id}
        </T>
        <Tag value={a.status} />
      </View>
      {profile}
      <Card>
        <KV k="Người khám" v={a.patient_name} />
        <KV k="Ngày" v={date(a.day)} />
        <KV k="Thời gian" v={a.hour + ' · 30 phút'} />
        <KV k="Địa điểm" v="BV Đà Nẵng" />
        {a.fee != null && <KV k="Phí khám" v={cash(a.fee)} />}
        {a.payment && <KV k="Thanh toán" v={payments[a.payment]} />}
        {a.symptoms && <KV k="Lý do khám" v={a.symptoms} />}
        {a.reason && <KV k="Lý do" v={a.reason} />}
      </Card>
      {a.status === 'held' && <Btn onPress={() => go('pay', { id: a.id })}>Tiếp tục thanh toán</Btn>}
      {!patient && pending && (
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
      {doctor && accepted && (
        <>
          <Btn icon={Stethoscope} onPress={() => go('exam', p)}>
            Bắt đầu khám
          </Btn>
          <Btn kind="light" onPress={() => go('patient', { id: a.patient })}>
            Xem hồ sơ bệnh nhân
          </Btn>
        </>
      )}
      {(patient || admin) && (accepted || pending) && (
        <Btn kind="light" icon={CalendarClock} onPress={() => go('book', { move: a.id, id: a.doctor })}>
          Thay đổi lịch
        </Btn>
      )}
      {(accepted || (patient && pending)) && (
        <Btn kind="danger" onPress={() => go('cancel', p)}>
          Hủy lịch hẹn
        </Btn>
      )}
      {a.status === 'completed' && !admin && <Btn onPress={() => go('result', p)}>Xem kết quả khám</Btn>}
      {patient && (
        <Btn kind="link" onPress={() => go('hospital')}>
          Xem địa chỉ và chỉ đường
        </Btn>
      )}
    </Page>
  )
}
