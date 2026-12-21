import React, { useState, useEffect } from 'react'
import { View } from 'react-native'
import { CalendarClock, CalendarRange, Clock3 } from 'lucide-react-native'
import {
  useApp,
  byId,
  Row,
  Btn,
  Card,
  Chip,
  Chips,
  Empty,
  Field,
  KV,
  Link,
  Menu,
  Muted,
  Page,
  Section,
  T,
  Visit,
  c,
  cash,
  date,
  later,
  row,
} from './ui'
import { opening, periodFor, periods } from './schedule'

const names = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const toggle = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((v) => v !== x) : [...xs, x])
const stamp = (s: Row) => s.hour + ' · ' + date(s.day)
const periodsDB = ['am', 'pm', 'evening']
function Invite({ entry: w }: { entry: Row }) {
  const { data: d, run, go } = useApp()
  const [remaining, set] = useState(w.remaining)
  useEffect(() => {
    set(w.remaining)
    if (!w.remaining) return
    const start = Date.now()
    const timer = setInterval(
      () => set(Math.max(0, w.remaining - Math.floor((Date.now() - start) / 1000))),
      1000,
    )
    return () => clearInterval(timer)
  }, [w.remaining])
  const slot = byId(d.slots, w.slot)
  return (
    <Card style={w.offer ? { borderColor: c.teal, borderWidth: 1.5 } : {}}>
      <T w={700}>BS. {byId(d.doctors, w.doctor)?.name}</T>
      {w.offer && slot ? (
        <>
          <T w={700} color={c.teal} s={19}>
            {stamp(slot)}
          </T>
          <Muted>
            Giữ riêng cho bạn · còn {Math.floor(remaining / 60)} phút {remaining % 60} giây
          </Muted>
          <Btn
            disabled={!remaining}
            onPress={async () => {
              const a = await run('takeOffer', { id: w.offer })
              if (a) go('pay', { id: a.id })
            }}
          >
            Nhận giờ và xem phí
          </Btn>
        </>
      ) : (
        <Muted>
          {periods[periodsDB.indexOf(w.period)]} · {date(w.starts)} – {date(w.ends)}
        </Muted>
      )}
      <Link onPress={() => run('leaveWait', { id: w.id, state: w.state }, 'Đã rời danh sách chờ')}>
        {w.offer ? 'Bỏ qua lời mời' : 'Rời danh sách chờ'}
      </Link>
    </Card>
  )
}
export function ShiftLink() {
  const { data: d, go } = useApp()
  const patient = d.me.role === 'patient'
  const doctor = d.me.role === 'doctor'
  const issue = d.appointments.filter((a) => a.affected).length
  const offers = d.waiting.filter((w) => w.state === 'offered').length
  const pending = d.leave.filter((t) => t.state === 'pending').length
  const text = patient
    ? offers
      ? 'Có giờ đang giữ cho bạn'
      : 'Đăng ký khi hết giờ phù hợp'
    : doctor
      ? 'Mẫu lịch tuần và xin nghỉ'
      : pending +
        ' yêu cầu nghỉ · ' +
        d.waiting.filter((w) => w.state === 'waiting').length +
        ' người đợi giờ'
  return (
    <Menu
      title={patient ? 'Đợi giờ trống' : doctor ? 'Ca làm và nghỉ phép' : 'Điều phối lịch'}
      sub={issue ? issue + ' lịch cần xếp lại · ' + text : text}
      icon={CalendarRange}
      onPress={() => go('shifts')}
    />
  )
}
export function Shifts() {
  const { data: d, go, run, p, toast } = useApp()
  const patient = d.me.role === 'patient',
    doctor = d.me.role === 'doctor',
    manager = d.me.role === 'admin' && d.me.info.level !== 'Lễ tân'
  const [mode, M] = useState(p.mode || 'Tổng quan')
  const [starts, S] = useState(p.day || later(d.day, 1)),
    [ends, E] = useState(p.day || later(d.day, 1))
  const [first, F] = useState('00:00'),
    [last, L] = useState('23:30')
  const [days, D] = useState<number[]>([1, 3, 5]),
    [hours, H] = useState<string[]>(['08:00', '08:30'])
  const [doc, I] = useState(p.doctor || d.doctors[0]?.id),
    [period, P] = useState('am')
  const affected = d.appointments.filter((a) => a.affected)
  const mine = d.waiting.filter((w) => ['waiting', 'offered'].includes(w.state))
  const free = d.slots.find(
    (s) =>
      s.doctor === doc &&
      s.day >= starts &&
      s.day <= ends &&
      periodsDB[periodFor(s.hour)] === period &&
      opening(s, d),
  )
  const range = (
    <>
      <Field label="Từ ngày" value={starts} onChange={S} placeholder="YYYY-MM-DD" />
      <Field label="Đến hết ngày" value={ends} onChange={E} placeholder="YYYY-MM-DD" />
      <View style={[row, { flexWrap: 'wrap' }]}>
        {[1, 7, 28].map((n) => (
          <Chip
            key={n}
            onPress={() => {
              S(later(d.day, 1))
              E(later(d.day, n))
            }}
          >
            {n === 1 ? 'Ngày mai' : n + ' ngày tới'}
          </Chip>
        ))}
      </View>
    </>
  )
  return (
    <Page title={patient ? 'Đợi giờ trống' : doctor ? 'Ca làm và nghỉ phép' : 'Điều phối lịch'}>
      {doctor && (
        <Chips
          options={['Tổng quan', 'Mẫu tuần', 'Xin nghỉ']}
          value={mode}
          set={(v: string) => {
            M(v)
            E(later(d.day, v === 'Mẫu tuần' ? 28 : 1))
            S(later(d.day, 1))
          }}
        />
      )}
      {mode === 'Tổng quan' && affected.length > 0 && (
        <>
          <Section>Cần xếp lại · {affected.length}</Section>
          {affected.map((a) => (
            <Visit key={a.id} a={a} actions={false} />
          ))}
        </>
      )}
      {patient && (
        <>
          {mine.map((w) => (
            <Invite key={w.id} entry={w} />
          ))}
          <Section>Đăng ký cho bản thân</Section>
          <Muted>
            Khi có người hủy, phòng khám mời lần lượt theo thời điểm đăng ký. Bạn có 5 phút để nhận giờ.
          </Muted>
          <Chips options={d.doctors} value={doc} set={I} />
          <Card>
            <T w={700}>BS. {byId(d.doctors, doc)?.name}</T>
            {range}
            <View style={[row, { flexWrap: 'wrap', gap: 6 }]}>
              {periods.map((name, i) => (
                <Chip key={name} on={period === periodsDB[i]} onPress={() => P(periodsDB[i])}>
                  {name}
                </Chip>
              ))}
            </View>
            {mine.some((x) => x.doctor === doc) ? (
              <Muted>Bạn đang đợi giờ của bác sĩ này.</Muted>
            ) : free ? (
              <Btn kind="light" onPress={() => go('book', { id: doc, day: free.day, slot: free.id })}>
                Còn giờ · {stamp(free)}
              </Btn>
            ) : (
              <Btn
                disabled={!doc}
                onPress={() =>
                  run('waitForSlot', { doctor: doc, starts, ends, period }, 'Đã đăng ký đợi giờ')
                }
              >
                Đăng ký đợi giờ
              </Btn>
            )}
          </Card>
        </>
      )}
      {doctor && mode === 'Mẫu tuần' && (
        <>
          <Card>
            {range}
            <T w={600}>Lặp vào</T>
            <View style={[row, { flexWrap: 'wrap' }]}>
              {[1, 2, 3, 4, 5, 6, 0].map((i) => (
                <Chip key={i} on={days.includes(i)} onPress={() => D(toggle(days, i))}>
                  {names[i]}
                </Chip>
              ))}
            </View>
            <T w={600}>Giờ bắt đầu mỗi lượt</T>
            <View style={[row, { flexWrap: 'wrap' }]}>
              {Array.from(
                { length: 25 },
                (_, i) => String(7 + Math.floor(i / 2)).padStart(2, '0') + (i % 2 ? ':30' : ':00'),
              ).map((h) => (
                <Chip key={h} on={hours.includes(h)} onPress={() => H(toggle(hours, h))}>
                  {h}
                </Chip>
              ))}
            </View>
            <Muted>Thêm giờ mới trong 90 ngày tới. Giữ nguyên giờ đã khóa và ca nghỉ đã duyệt.</Muted>
            <Btn
              disabled={!days.length || !hours.length}
              onPress={async () => {
                const r = await run('weekTemplate', { starts, ends, weekdays: days, hours })
                if (r) {
                  toast('Đã thêm ' + r.count + ' giờ mới')
                  M('Tổng quan')
                }
              }}
            >
              Áp dụng lịch tuần
            </Btn>
          </Card>
        </>
      )}
      {doctor && mode === 'Xin nghỉ' && (
        <Card>
          {range}
          <Muted>
            Nhập giờ bắt đầu của lượt đầu và lượt cuối muốn nghỉ trong mỗi ngày. Giữ mặc định để nghỉ cả ngày.
          </Muted>
          <Field label="Lượt đầu" value={first} onChange={F} />
          <Field label="Lượt cuối" value={last} onChange={L} />
          <Btn
            onPress={async () => {
              if (await run('timeOff', { starts, ends, first, last }, 'Đã gửi yêu cầu nghỉ')) M('Tổng quan')
            }}
          >
            Gửi yêu cầu nghỉ
          </Btn>
        </Card>
      )}
      {!patient && mode === 'Tổng quan' && (
        <>
          {doctor && (
            <Card>
              <Menu
                title="Chỉnh từng ngày"
                icon={CalendarClock}
                onPress={() => go('schedule', { id: d.me.id })}
              />
            </Card>
          )}
          <Section>Yêu cầu nghỉ</Section>
          {!d.leave.length && <Empty>Chưa có yêu cầu nghỉ.</Empty>}
          {d.leave.map((t) => {
            const inside = (s: Row) =>
              s.doctor === t.doctor &&
              s.day >= t.starts &&
              s.day <= t.ends &&
              s.hour >= t.first_hour &&
              s.hour <= t.last_hour
            const list = d.appointments.filter(
              (a) => inside(a) && ['pending', 'confirmed'].includes(a.status),
            )
            const paid = list.filter((a) => a.payment === 'paid')
            const preview = list
              .map((a) => a.id + '-' + a.payment)
              .sort()
              .join()
            const review = (approve: boolean) =>
              run('reviewLeave', { id: t.id, preview, approve }, 'Đã xử lý yêu cầu')
            return (
              <Card key={t.id}>
                <T w={700}>
                  BS. {byId(d.doctors, t.doctor)?.name} ·{' '}
                  {t.state === 'pending' ? 'Chờ duyệt' : t.state === 'approved' ? 'Đã duyệt' : 'Đã từ chối'}
                </T>
                <Muted>
                  {date(t.starts)} – {date(t.ends)} · {t.first_hour} – {t.last_hour}
                </Muted>
                {t.state === 'pending' && (
                  <>
                    <KV k="Giờ còn trống" v={d.slots.filter((s) => inside(s) && opening(s, d)).length} />
                    <KV k="Lịch đã đặt" v={list.length} />
                    {manager && (
                      <KV
                        k="Đã thu"
                        v={paid.length + ' lịch · ' + cash(paid.reduce((n, a) => n + a.fee, 0))}
                      />
                    )}
                    {list.map((a) => (
                      <Link key={a.id} onPress={() => go('detail', { id: a.id })}>
                        MC-{a.id} · {stamp(a)}
                      </Link>
                    ))}
                    {manager && (
                      <>
                        <Btn onPress={() => review(true)}>Duyệt nghỉ và đóng ca</Btn>
                        <Link onPress={() => review(false)}>Từ chối nghỉ</Link>
                      </>
                    )}
                  </>
                )}
              </Card>
            )
          })}
          {doctor ? (
            <>
              <Section>Mẫu đã dùng</Section>
              {d.templates.map((t) => (
                <Menu
                  key={t.id}
                  title={t.weekdays.map((i: number) => names[i]).join(' · ')}
                  sub={t.hours.join(', ') + ' · ' + date(t.starts) + ' – ' + date(t.ends)}
                  icon={CalendarRange}
                  onPress={() => {
                    D(t.weekdays)
                    H(t.hours)
                    S(later(d.day, 1))
                    E(later(d.day, 28))
                    M('Mẫu tuần')
                  }}
                />
              ))}
              {!d.templates.length && <Muted>Chọn Mẫu tuần để thêm lịch lặp.</Muted>}
            </>
          ) : (
            <>
              <Section>Đợi giờ trống · {mine.length}</Section>
              {mine.map((w) => (
                <Menu
                  key={w.id}
                  title={byId(d.patients, w.patient)?.name + ' · ' + (w.offer ? 'Đang giữ giờ' : 'Đang đợi')}
                  sub={
                    'BS. ' + byId(d.doctors, w.doctor)?.name + ' · ' + date(w.starts) + ' – ' + date(w.ends)
                  }
                  icon={Clock3}
                />
              ))}
            </>
          )}
        </>
      )}
    </Page>
  )
}
export function Reassign({ a }: { a: Row }) {
  const { data: d, run } = useApp()
  const [selected, S] = useState<number[]>([]),
    [limit, L] = useState(9)
  const change = d.changes.find((x) => x.appointment === a.id)
  const f = d.follows.find((x) => x.origin === a.follow_id)
  const free = d.slots.filter(
    (s) =>
      s.doctor === a.doctor &&
      opening(s, d) &&
      (!f || (s.day >= f.starts && s.day <= f.ends)) &&
      !d.appointments.some(
        (b) =>
          b.patient === a.patient &&
          b.hour === s.hour &&
          b.day === s.day &&
          ['pending', 'confirmed', 'held'].includes(b.status),
      ),
  )
  const reply = (state: string) =>
    run('respondChange', { id: a.id, state, version: change?.version }, 'Đã gửi phản hồi cho quầy')
  return (
    <Card style={{ backgroundColor: '#FFF6E9' }}>
      <T color={c.orange} w={700} s={17}>
        Đang chờ xếp lại
      </T>
      <Muted>
        Ca gốc đã đóng do bác sĩ nghỉ. Lịch và khoản đã thu được giữ nguyên đến khi đổi thành công.
      </Muted>
      {change && (
        <T w={600}>
          {change.state === 'contact'
            ? 'Đã yêu cầu gọi lại'
            : change.state === 'declined'
              ? 'Đã từ chối đề xuất'
              : 'Đã gửi đề xuất giờ mới'}
        </T>
      )}
      {d.me.role === 'admin' && (
        <>
          <T>Liên hệ · {byId(d.patients, a.patient)?.phone || 'Chưa có số'}</T>
          <T w={600}>Chọn tối đa ba giờ thay thế</T>
          <View style={[row, { flexWrap: 'wrap' }]}>
            {free.slice(0, limit).map((s) => (
              <Chip
                key={s.id}
                on={selected.includes(s.id)}
                disabled={selected.length >= 3 && !selected.includes(s.id)}
                onPress={() => S(toggle(selected, s.id))}
              >
                {stamp(s)}
              </Chip>
            ))}
          </View>
          {free.length > limit && <Link onPress={() => L(limit + 12)}>Xem thêm giờ</Link>}
          {!free.length ? (
            <Muted>Chưa có giờ trống phù hợp.</Muted>
          ) : (
            <Btn
              disabled={!selected.length || selected.some((i) => !byId(free, i))}
              onPress={async () => {
                if (await run('propose', { id: a.id, slots: selected }, 'Đã gửi đề xuất')) S([])
              }}
            >
              Gửi giờ thay thế
            </Btn>
          )}
        </>
      )}
      {d.me.role === 'patient' && (
        <>
          {change?.state === 'sent' && (
            <>
              <Muted>Chọn để đổi lịch và gửi lại yêu cầu duyệt. Giờ đề xuất chưa được giữ riêng.</Muted>
              {change.alternatives.map((id: number) => {
                const s = byId(free, id)
                return s ? (
                  <Btn
                    key={id}
                    onPress={() =>
                      run(
                        'move',
                        { id: a.id, slot: id, version: change.version },
                        'Đã đổi lịch, chờ xác nhận',
                      )
                    }
                  >
                    Đổi sang {stamp(s)}
                  </Btn>
                ) : (
                  <Muted key={id}>Giờ này không còn trống.</Muted>
                )
              })}
              <Link onPress={() => reply('declined')}>Từ chối đề xuất</Link>
            </>
          )}
          {change?.state !== 'contact' && <Link onPress={() => reply('contact')}>Yêu cầu quầy gọi lại</Link>}
        </>
      )}
    </Card>
  )
}
