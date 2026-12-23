import React, { useState, useEffect } from 'react'
import { View, Switch, ScrollView, Platform } from 'react-native'
import {
  Plus,
  CalendarDays,
  Users,
  FileText,
  Download,
  Send,
  Table2,
  Star,
  CheckCircle2,
  Stethoscope,
  SlidersHorizontal,
  ShieldCheck,
  Hospital,
  Wallet,
} from 'lucide-react-native'
import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import {
  useApp,
  useValidation,
  T,
  Page,
  Empty,
  Visit,
  Field,
  Card,
  Btn,
  Pill,
  Muted,
  Link,
  Menu,
  Hit,
  Chips,
  Section,
  Chip,
  KV,
  Tag,
  Row,
  c,
  row,
  flex,
  date,
  cash,
  byId,
  later,
  match,
} from './ui'
import { PaymentAction } from './ledger'
import { collectible } from './schedule'
import { Chart } from './home'
import { DoctorPortrait, type PortraitDraft } from './doctor-portrait'
import { DayStrip, payments } from './visits'
import { download } from './clinic'
function TableBrowser() {
  const { data: d, run, toast } = useApp()
  const [table, Tb] = useState('slots'),
    [id, I] = useState(d.doctors[0]?.id),
    [day, D] = useState(later(d.day, 1)),
    [hour, H] = useState('17:30'),
    [rows, R] = useState<Row[]>([]),
    [reload, K] = useState(0)
  useEffect(() => {
    let show = true
    run('tables', { table }).then((r) => {
      if (show) R(r?.rows || [])
    })
    return () => {
      show = false
    }
  }, [table, reload])
  const keys = Object.keys(rows[0] || {})
  return (
    <Page title="Cơ sở dữ liệu" action={<Link onPress={() => K(reload + 1)}>Tải lại</Link>}>
      <T w={700} s={17}>
        PostgreSQL
      </T>
      <Chips
        options={[
          'slots',
          'appointments',
          'visit_queue',
          'reviews',
          'ledger',
          'cash_shifts',
          'follow_ups',
          'time_off',
          'shift_templates',
          'waitlist_entries',
          'slot_offers',
          'rooms',
          'doctors',
          'specialties',
          'events',
        ]}
        value={table}
        set={Tb}
      />
      {table === 'slots' && (
        <Card>
          <T w={700}>Thêm giờ khám vào slots</T>
          <Chips options={d.doctors} value={id} set={I} />
          <View style={row}>
            <View style={{ flex: 1.7 }}>
              <Field label="Ngày" value={day} onChange={D} />
            </View>
            <View style={flex}>
              <Field value={hour} label="Giờ" onChange={H} />
            </View>
          </View>
          <Btn
            icon={Plus}
            onPress={async () => {
              if (await run('slot', { id, day, hour }, 'Đã lưu giờ khám trong PostgreSQL')) K(reload + 1)
            }}
          >
            Thêm hoặc mở lại giờ
          </Btn>
        </Card>
      )}
      <Muted>Tối đa 100 dòng mới nhất · Vuốt ngang để xem thêm</Muted>
      {!!rows.length ? (
        <ScrollView horizontal>
          <View>
            {[Object.fromEntries(keys.map((k) => [k, k])), ...rows].map((r, i) => (
              <View
                key={i}
                style={[
                  row,
                  {
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    backgroundColor: !i ? c.navy : i % 2 ? 'white' : c.light,
                  },
                ]}
              >
                {keys.map((k) => (
                  <T
                    key={k}
                    style={{ width: k === 'id' ? 44 : k === 'created' ? 204 : k === 'name' ? 145 : 93 }}
                    w={i ? 400 : 700}
                    color={i ? c.ink : 'white'}
                    s={13}
                  >
                    {String(r[k])}
                  </T>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        <Empty />
      )}
    </Page>
  )
}
export function Office() {
  const { screen: s, data: d, p, go, back, run, toast, memory } = useApp()
  const doc = byId(d.doctors, p.id)
  const [portrait, setPortrait] = useState<PortraitDraft>(undefined)
  const [picking, setPicking] = useState(false)
  const [name, N] = useState(doc?.name || ''),
    [sp, S] = useState(doc?.specialty || d.specialties[0]?.id),
    [email, E] = useState(''),
    [phone, P] = useState(''),
    [pass, PW] = useState('')
  const [fee, F] = useState(String(doc?.fee ?? 200000)),
    [years, Y] = useState(String(doc?.years ?? 5)),
    [bio, B] = useState(doc?.bio || ''),
    [visible, V] = useState(doc?.visible ?? true)
  const [day, D] = useState(later(d.day, 1)),
    [hour, H] = useState('17:00'),
    [filter, L] = useState(p.filter || 'Tất cả'),
    [choice, C] = useState('patient'),
    [days, A] = useState(7),
    [selected, I] = useState(0),
    [level, Z] = useState('Lễ tân')
  const slots = d.slots.filter((x) => x.doctor === p.id && x.day === day)
  const bills = d.appointments.filter((x) => !['held', 'expired'].includes(x.status))
  const allowed = d.me.info.level !== 'Lễ tân'
  const { field, valid } = useValidation({
    name: !name.trim() && 'Nhập họ và tên bác sĩ.',
    email: !doc && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && 'Nhập địa chỉ email hợp lệ.',
    pass: !doc && pass.trim().length < 8 && 'Mật khẩu cần ít nhất 8 ký tự.',
    years: !/^\d+$/.test(years) && 'Nhập số năm bằng số nguyên từ 0.',
    fee: !/^\d+$/.test(fee) && 'Nhập số tiền bằng chữ số, ví dụ 200000.',
  })
  const form = JSON.stringify([name, sp, email, phone, pass, fee, years, bio, visible])
  const initial = React.useRef(form)
  useEffect(() => {
    if (s !== 'editDoctor') return
    memory.dirty = portrait !== undefined || initial.current !== form
    return () => {
      memory.dirty = false
    }
  }, [form, portrait, s, memory])
  if (s === 'database') return <TableBrowser />
  if (s === 'editDoctor')
    return (
      <Page
        title={doc ? 'Chỉnh sửa bác sĩ' : 'Thêm bác sĩ'}
        footer={
          <Btn
            disabled={picking}
            onPress={async () => {
              if (!valid()) return
              const r = await run(
                'doctor',
                {
                  id: p.id,
                  name,
                  email,
                  phone,
                  password: pass,
                  specialty: sp,
                  fee,
                  years,
                  bio,
                  visible,
                  portrait: portrait === null ? null : portrait?.base64,
                },
                'Đã lưu bác sĩ',
              )
              if (r) {
                memory.dirty = false
                doc ? back() : go('schedule', { id: r.id }, true)
              }
            }}
          >
            Lưu bác sĩ
          </Btn>
        }
      >
        <DoctorPortrait
          name={name}
          photo={doc?.photo}
          draft={portrait}
          onChange={setPortrait}
          picking={picking}
          onPicking={setPicking}
        />
        <Card>
          <Field required {...field('name')} label="Họ và tên" value={name} onChange={N} />
          <T w={600}>Chuyên khoa</T>
          <Chips options={d.specialties} value={sp} set={S} />
          {!doc && (
            <>
              <Field label="Số điện thoại" value={phone} onChange={P} />
              <Field required {...field('email')} label="Email đăng nhập" value={email} onChange={E} />
              <Field required {...field('pass')} label="Mật khẩu ban đầu" value={pass} onChange={PW} secret />
            </>
          )}
          <Field
            required
            {...field('years')}
            label="Kinh nghiệm (năm)"
            value={years}
            onChange={Y}
            keyboardType="number-pad"
          />
          <Field
            required
            {...field('fee')}
            label="Phí khám (đ)"
            value={fee}
            onChange={F}
            keyboardType="number-pad"
          />
          <Field label="Giới thiệu" value={bio} onChange={B} multi />
          <View style={row}>
            <T style={flex}>Hiển thị trên app</T>
            <Switch value={visible} onValueChange={V} />
          </View>
        </Card>
      </Page>
    )
  if (s === 'schedule')
    return (
      <Page title="Lịch làm việc">
        <T w={700} s={17}>
          BS. {doc?.name || d.me.name}
        </T>
        {d.me.role === 'doctor' && (
          <Btn kind="light" onPress={() => go('shifts')}>
            Mẫu tuần và xin nghỉ
          </Btn>
        )}
        <Muted>Chọn ngày và giờ nhận khám. Mỗi lượt kéo dài 30 phút.</Muted>
        <DayStrip days={Array.from({ length: 21 }, (_, i) => later(d.day, i))} day={day} set={D} />
        <Card>
          <T w={700}>{date(day)}</T>
          {slots.map((x) => (
            <View key={x.id} style={row}>
              <T w={600} style={flex}>
                {x.hour}
              </T>
              {x.closed ? (
                <Pill>Đã duyệt nghỉ</Pill>
              ) : x.offered ? (
                <Pill>Giữ cho danh sách chờ</Pill>
              ) : x.taken ? (
                <Pill>Đã có lịch</Pill>
              ) : (
                <>
                  <Muted>{x.enabled ? 'Nhận lịch' : 'Tạm nghỉ'}</Muted>
                  <Switch value={x.enabled} onValueChange={() => run('toggleSlot', { id: x.id })} />
                </>
              )}
            </View>
          ))}
          <Btn
            kind="light"
            onPress={() => run('slot', { id: p.id, day, all: true }, 'Đã mở các giờ tiêu chuẩn')}
          >
            Mở ca sáng và chiều
          </Btn>
        </Card>
        <Card>
          <Field label="Thêm giờ (HH:00 hoặc HH:30)" value={hour} onChange={H} />
          <Btn icon={Plus} onPress={() => run('slot', { id: p.id, day, hour }, 'Đã lưu giờ khám')}>
            Thêm giờ khám
          </Btn>
        </Card>
      </Page>
    )
  if (s === 'manageSpecialties')
    return (
      <Page title="Chuyên khoa">
        <Card>
          {d.specialties.map((x) => (
            <Menu
              key={x.id}
              icon={Stethoscope}
              title={x.name}
              sub={
                d.doctors.filter((v) => v.specialty === x.id).length +
                ' bác sĩ · ' +
                (x.active ? 'Đang nhận lịch' : 'Tạm ngưng')
              }
              onPress={() => go('specialty', { id: x.id })}
            />
          ))}
        </Card>
        <Card>
          <Field label="Chuyên khoa mới" value={name} onChange={N} />
          <Btn
            onPress={async () => {
              if (await run('specialty', { name }, 'Đã thêm chuyên khoa')) N('')
            }}
          >
            Thêm chuyên khoa
          </Btn>
        </Card>
      </Page>
    )
  if (s === 'specialty') {
    const x = byId(d.specialties, p.id)
    return (
      <Page title={x?.name}>
        <Card>
          <View style={row}>
            <T w={700} style={flex}>
              Cho phép đặt lịch
            </T>
            <Switch value={!!x?.active} onValueChange={() => run('specialty', { id: p.id })} />
          </View>
        </Card>
        <Section>Bác sĩ và phí khám</Section>
        {d.doctors
          .filter((v) => v.specialty === p.id)
          .map((v) => (
            <Card key={v.id}>
              <Menu
                title={'BS. ' + v.name}
                sub={cash(v.fee)}
                onPress={() => go('editDoctor', { id: v.id })}
                icon={Stethoscope}
              />
            </Card>
          ))}
      </Page>
    )
  }
  if (s === 'payments')
    return (
      <Page title="Thanh toán" action={<Link onPress={() => go('report')}>Báo cáo</Link>}>
        <Btn icon={Wallet} onPress={() => go('ledger')}>
          Sổ thu hoàn và chốt ca
        </Btn>
        <Card>
          {['paid', 'unpaid', 'refund_pending'].map((k) => (
            <KV
              key={k}
              k={payments[k]}
              v={cash(
                bills
                  .filter(
                    (x) =>
                      x.payment === k && !(k === 'unpaid' && ['cancelled', 'rejected'].includes(x.status)),
                  )
                  .reduce((sum, x) => sum + x.fee, 0),
              )}
            />
          ))}
        </Card>
        <Chips options={['Tất cả', 'Cần thu', ...Object.values(payments)]} value={filter} set={L} />
        {filter === 'Cần thu' && !bills.some(collectible) && <Empty>Đã xử lý hết các khoản cần thu.</Empty>}
        {bills
          .filter((x) =>
            filter === 'Cần thu' ? collectible(x) : filter === 'Tất cả' || payments[x.payment] === filter,
          )
          .map((x) => (
            <Card key={x.id}>
              <Link onPress={() => go('detail', { id: x.id })}>
                MC-{x.id} · {x.patient_name}
              </Link>
              <Tag value={x.status} />
              <KV k={payments[x.payment]} v={cash(x.fee)} />
              {(collectible(x) || x.payment === 'refund_pending') && <PaymentAction bill={x} />}
            </Card>
          ))}
      </Page>
    )
  if (s === 'report') {
    const paid = bills.filter(
      (x) => x.day >= later(d.day, 1 - days) && x.day <= d.day && x.payment === 'paid',
    )
    const total = paid.reduce((sum, x) => sum + x.fee, 0)
    const start = later(d.day, 1 - days)
    const filledIds = new Set(d.waiting.filter((w) => w.appointment).map((w) => w.appointment))
    const periodBookings = d.appointments.filter(
      (a) => a.day >= start && a.day <= d.day && ['confirmed', 'completed', 'pending'].includes(a.status),
    )
    const filled = periodBookings.filter((a) => filledIds.has(a.id)).length
    const follow = d.follows.filter((f) => f.ends >= start && f.ends <= d.day)
    const summary = (d.queueStats || []).filter((x) => x.visit_day >= start)
    const count = summary.reduce((n, x) => n + x.started, 0)
    const absent = summary.reduce((n, x) => n + x.absent, 0)
    const due = d.appointments.filter(
      (a) =>
        ['completed', 'confirmed'].includes(a.status) && a.day >= start && a.day + a.hour <= d.day + d.clock,
    ).length
    const wait = summary.reduce((n, x) => n + x.seconds, 0)
    async function report(type: string) {
      try {
        if (type === 'xls') {
          const r = await run('xlsx', { days })
          if (r)
            await download(
              'Bao-cao.xlsx',
              r.content,
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            )
        } else {
          const html =
            '<html><head><meta charset="utf-8"></head><body style="font:16px sans-serif;padding:30px"><h1>MediCare+ · Báo cáo thu phí</h1><p>' +
            date(later(d.day, 1 - days)) +
            ' — ' +
            date(d.day) +
            '</p><h2>' +
            cash(total) +
            '</h2>' +
            paid.map((x) => '<p>MC-' + x.id + ' · ' + date(x.day) + ' · ' + cash(x.fee) + '</p>').join('') +
            '</body></html>'
          if (Platform.OS === 'web') await Print.printAsync({ html })
          else {
            const r = await Print.printToFileAsync({ html })
            await Sharing.shareAsync(r.uri, { mimeType: 'application/pdf' })
          }
        }
      } catch {
        toast('Không thể xuất báo cáo trên thiết bị này.')
      }
    }
    return (
      <Page title="Báo cáo">
        <Menu
          icon={Wallet}
          title="Sổ thu hoàn"
          sub="Theo ngày giao dịch · Có trong tệp Excel"
          onPress={() => go('ledger')}
        />
        <Chips
          options={[
            { id: 7, name: '7 ngày' },
            { id: 30, name: '30 ngày' },
            { id: 90, name: '90 ngày' },
          ]}
          value={days}
          set={A}
        />
        <Card>
          <Muted>Đã thu theo ngày khám · {days} ngày qua</Muted>
          <T w={800} s={27}>
            {cash(total)}
          </T>
          <Muted>{paid.length} giao dịch</Muted>
        </Card>
        <Chart days={days} paidOnly />
        <Section>Hiệu quả tiếp nhận</Section>
        <Card>
          <Muted>
            {date(start)} – {date(d.day)} · Đến {d.clock}
          </Muted>
          <KV
            k="Chờ trung bình"
            v={count ? Math.round(wait / 60 / count) + ' phút · ' + count + ' lượt' : 'Chưa có lượt khám'}
          />
          <KV
            k="Tỷ lệ vắng"
            v={
              due
                ? absent + ' / ' + due + ' · ' + Math.round((100 * absent) / due) + '%'
                : 'Chưa có lịch đến hạn'
            }
          />
          <Muted>
            Thời gian chờ tính từ khi đến quầy tới lúc bắt đầu khám. Tỷ lệ vắng tính trên lịch đã xác nhận đến
            hạn hoặc đã khám.
          </Muted>
        </Card>
        <Section>Hiệu quả đặt lịch</Section>
        <Card>
          <Muted>
            {date(start)} – {date(d.day)} · Theo ngày khám
          </Muted>
          <KV k="Lấp từ danh sách chờ" v={String(filled)} />
          <KV k="Lịch thông thường" v={String(periodBookings.length - filled)} />
          <KV
            k="Tái khám đã đặt"
            v={
              follow.length
                ? follow.filter((f) =>
                    ['pending', 'confirmed', 'completed'].includes(byId(d.appointments, f.next_id)?.status),
                  ).length +
                  ' / ' +
                  follow.length
                : 'Chưa có đề xuất đến hạn'
            }
          />
          <Muted>Tái khám tính theo hạn cuối của đề xuất trong kỳ.</Muted>
        </Card>
        <Section>Doanh thu theo chuyên khoa</Section>
        <Card>
          {d.specialties.map((x) => (
            <KV
              key={x.id}
              k={x.name}
              v={cash(
                paid
                  .filter((a) => byId(d.doctors, a.doctor)?.specialty === x.id)
                  .reduce((sum, a) => sum + a.fee, 0),
              )}
            />
          ))}
        </Card>
        <View style={row}>
          <Btn style={flex} small icon={Download} onPress={() => report('xls')}>
            Excel
          </Btn>
          <Btn small style={flex} kind="light" icon={FileText} onPress={() => report('pdf')}>
            PDF
          </Btn>
        </View>
      </Page>
    )
  }
  if (s === 'promos')
    return (
      <Page title="Khuyến mãi">
        {d.promos.map((x) => (
          <Card key={x.id}>
            <Menu
              title={x.code}
              icon={Wallet}
              sub={'Giảm ' + x.percent + '%'}
              end={<Switch value={x.active} onValueChange={() => run('promo', { id: x.id })} />}
            />
          </Card>
        ))}
        <Card>
          <Field label="Mã khuyến mãi" value={name} onChange={N} />
          <Field label="Mức giảm (%)" keyboardType="number-pad" value={phone} onChange={P} />
          <Btn
            onPress={async () => {
              if (await run('promo', { code: name, percent: phone }, 'Đã tạo mã')) {
                N('')
                P('')
              }
            }}
          >
            Thêm mã
          </Btn>
        </Card>
      </Page>
    )
  if (s === 'broadcast')
    return (
      <Page title="Thông báo">
        <Card>
          <T w={700}>Người nhận</T>
          <Chips
            options={[
              { id: 'patient', name: 'Bệnh nhân' },
              { id: 'doctor', name: 'Bác sĩ' },
              { id: 'all', name: 'Tất cả' },
            ]}
            value={choice}
            set={C}
          />
          <Field label="Tiêu đề" value={name} onChange={N} />
          <Field label="Nội dung" value={bio} onChange={B} multi />
          <Btn
            icon={Send}
            onPress={async () => {
              if (
                await run(
                  'broadcast',
                  { title: name, body: bio, role: choice },
                  'Đã gửi vào hộp thư trong app',
                )
              )
                back()
            }}
          >
            Gửi trong app
          </Btn>
        </Card>
      </Page>
    )
  if (s === 'staff')
    return (
      <Page title="Phân quyền nhân viên">
        <Card>
          {d.staff.map((x) => (
            <Menu
              title={x.name}
              icon={ShieldCheck}
              key={x.id}
              sub={x.info.level + (x.active ? '' : ' · Đang khóa')}
              onPress={
                x.id !== d.me.id
                  ? () => {
                      I(x.id)
                      Z(x.info.level)
                    }
                  : undefined
              }
            />
          ))}
        </Card>
        <Card>
          <T w={700}>{selected ? byId(d.staff, selected)?.name : 'Thêm nhân viên'}</T>
          {!selected && (
            <>
              <Field label="Họ và tên" value={name} onChange={N} />
              <Field label="Email" value={email} onChange={E} />
              <Field label="Mật khẩu ban đầu" value={pass} onChange={PW} secret />
            </>
          )}
          <Chips options={['Quản lý', 'Lễ tân']} value={level} set={Z} />
          <Muted>
            {level === 'Lễ tân'
              ? 'Quản lý lịch hẹn, tra cứu bệnh nhân. Không xem doanh thu.'
              : 'Quản lý lịch, danh mục, bác sĩ, thanh toán và báo cáo.'}
          </Muted>
          <Btn
            onPress={async () => {
              if (await run('staff', { id: selected, name, email, password: pass, level }, 'Đã lưu quyền')) {
                I(0)
                N('')
                E('')
                PW('')
              }
            }}
          >
            Lưu quyền
          </Btn>
          {!!selected && (
            <>
              <Btn kind="danger" onPress={() => run('lock', { id: selected })}>
                {byId(d.staff, selected)?.active ? 'Khóa tài khoản' : 'Mở khóa'}
              </Btn>
              <Link onPress={() => I(0)}>Thêm người mới</Link>
            </>
          )}
        </Card>
      </Page>
    )
  return (
    <Page title="Đánh giá và hỗ trợ">
      {p.doctor && <T w={700}>BS. {byId(d.doctors, p.doctor)?.name}</T>}
      {p.doctor && !d.reviews.some((x) => x.doctor === p.doctor) && (
        <Empty>Chưa có đánh giá cho bác sĩ này.</Empty>
      )}
      {p.unanswered && !d.reviews.some((x) => !x.reply) && <Empty>Đã trả lời tất cả đánh giá.</Empty>}
      {d.reviews
        .filter((x) => (!p.doctor || x.doctor === p.doctor) && (!p.unanswered || !x.reply))
        .map((x) => (
          <Card key={x.id}>
            <T w={700}>
              {x.name} · {x.score} ★
            </T>
            <Muted>
              {x.appointment
                ? 'MC-' + x.appointment + ' · BS. ' + (byId(d.doctors, x.doctor)?.name || 'Đã lưu trữ')
                : 'Góp ý ứng dụng'}
            </Muted>
            {!!x.tag && <Pill>{x.tag}</Pill>}
            {!!x.content && <T>{x.content}</T>}
            {x.reply ? (
              <Muted>{x.reply}</Muted>
            ) : selected === x.id ? (
              <>
                <Field label="Phản hồi" value={bio} onChange={B} />
                <Btn onPress={() => run('reply', { id: x.id, reply: bio }, 'Đã gửi phản hồi')}>Gửi</Btn>
              </>
            ) : (
              <Link
                onPress={() => {
                  B('')
                  I(x.id)
                }}
              >
                Phản hồi
              </Link>
            )}
          </Card>
        ))}
      {!p.doctor &&
        !p.unanswered &&
        d.reports.map((x) => (
          <Card key={x.id}>
            <T w={600}>
              {x.title} · HS-{x.owner}
            </T>
            <T>{x.content}</T>
          </Card>
        ))}
      {!p.doctor && !p.unanswered && !d.reviews.length && !d.reports.length && (
        <Empty>Chưa có phản hồi.</Empty>
      )}
    </Page>
  )
}
