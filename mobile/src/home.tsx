import { PendingResults } from './records'
import { ShiftLink } from './shifts'
import { QueueTicket } from './queue'
import { currentTicket } from './schedule'
import { periods, periodFor } from './schedule'
import React, { useState } from 'react'
import { View, useWindowDimensions, ScrollView } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Path } from 'react-native-svg'
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  MessageCircle,
  FileCheck2,
  Stethoscope,
  Baby,
  HeartPulse,
  Search,
  ChevronRight,
  Hospital,
  Newspaper,
  Clock3,
  Users,
  Activity,
  Wallet,
  CalendarCheck2,
  Sparkles,
  MapPin,
  CircleCheck,
  Pill as Medicine,
  Flower2,
  ChevronLeft,
  ChevronDown,
  UserCheck,
} from 'lucide-react-native'
import {
  useApp,
  useScreenValue,
  c,
  row,
  flex,
  Muted,
  Hit,
  T,
  Page,
  BellBtn,
  Avatar,
  Card,
  Btn,
  DoctorCard,
  Section,
  Empty,
  Menu,
  IconBtn,
  Link,
  SearchBox,
  Chips,
  cash,
  match,
  date,
  byId,
  later,
  weekday,
  Brand,
  Row,
  State,
  status,
} from './ui'
import { atOrAfter, byTime, chartSeries, collectible, nextVisit, opening } from './schedule'
export const icons = [Stethoscope, Baby, Flower2, HeartPulse, Hospital, Users, Activity, Stethoscope]
const mint = '#A5F2D1',
  gold = '#FFF2D5'
const rule = { height: 1, backgroundColor: c.line }
const fullDay = (d: string) =>
  ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][new Date(d).getUTCDay()]
const shortName = (name: string) => name.trim().split(/\s+/).slice(-2).join(' ')
const titleStyle = { letterSpacing: -0.8 }
function Label({ children, color = c.blue }: any) {
  return (
    <T s={12} w={700} color={color} style={{ letterSpacing: 1 }}>
      {children}
    </T>
  )
}
function Quick({ items }: { items: [string, any, () => void][] }) {
  return (
    <View style={[row, { gap: 4, alignItems: 'flex-start' }]}>
      {items.map(([title, I, fn]) => (
        <Hit key={title} onPress={fn} style={[flex, { alignItems: 'center', gap: 9 }]}>
          <View
            style={{
              width: 54,
              height: 54,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: c.light,
              borderRadius: 17,
            }}
          >
            <I size={25} color={c.blue} strokeWidth={1.8} />
          </View>
          <T s={13} center w={500}>
            {title}
          </T>
        </Hit>
      ))}
    </View>
  )
}
function Ticket({ visit: a }: { visit: Row }) {
  const { data: d, go } = useApp()
  const doc = byId(d.doctors, a.doctor),
    ok = a.status === 'confirmed'
  const open = () => go('detail', { id: a.id })
  const when = a.day === d.day ? 'Hôm nay' : a.day === later(d.day, 1) ? 'Ngày mai' : fullDay(a.day)
  return (
    <LinearGradient
      colors={['#0D3344', '#005D5D']}
      start={{ x: 0, y: 1 }}
      end={{ x: 1, y: 0 }}
      style={{ borderRadius: 23, overflow: 'hidden' }}
    >
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, right: 0 }}>
        <Svg width={175} height={191} viewBox="0 0 175 191">
          {Array.from({ length: 23 }, (_, i) => (
            <Path
              key={i}
              d={`M${i * 6} -26 Q${149 - i * 4} 29 ${111 + i * 3} 70 T222 ${159 + i * 4}`}
              stroke={mint}
              strokeWidth={0.85}
              fill="none"
              opacity={0.18}
            />
          ))}
        </Svg>
      </View>
      <Hit onPress={open} style={{ padding: 20, paddingTop: 16, gap: 9 }}>
        <View style={[row, { justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }]}>
          <Label color="#D0F6F1">{ok ? 'LỊCH KHÁM SẮP TỚI' : 'YÊU CẦU ĐẶT LỊCH'}</Label>
          <View
            style={[
              row,
              {
                gap: 5,
                backgroundColor: ok ? mint : gold,
                borderRadius: 18,
                paddingHorizontal: 10,
                paddingVertical: 5,
              },
            ]}
          >
            {ok ? <CircleCheck size={16} color={c.ink} /> : <Clock3 size={16} color={c.orange} />}
            <T s={12} w={600} color={ok ? c.ink : c.orange}>
              {status[a.status]}
            </T>
          </View>
        </View>
        <View style={[row, { gap: 16, flexWrap: 'wrap' }]}>
          <T s={40} w={700} color="white" style={{ letterSpacing: -1.5 }}>
            {a.hour}
          </T>
          <View style={{ paddingLeft: 15, borderLeftWidth: 1, borderLeftColor: '#82BDB9' }}>
            <T color="white" s={16} w={700}>
              {when}
            </T>
            <T color="#D0F6F1" s={14}>
              {weekday(a.day)} · {date(a.day)}
            </T>
          </View>
        </View>
        <View style={{ gap: 3 }}>
          <T s={17} color="white" w={600}>
            BS. {a.doctor_name}
          </T>
          <T s={14} color="#D0F6F1">
            {doc?.specialty_name || 'Khám trực tiếp'} · {d.me.site.name}
          </T>
          {!!a.family_id && (
            <T s={14} color={mint} w={600}>
              Người khám · {a.patient_name}
            </T>
          )}
        </View>
      </Hit>
      <View
        style={{ marginHorizontal: 15, borderColor: '#7DB1B1', borderTopWidth: 1, borderStyle: 'dashed' }}
      />
      {(['left', 'right'] as const).map((side) => (
        <View
          key={side}
          style={{
            position: 'absolute',
            bottom: 45,
            [side]: -8,
            width: 16,
            height: 16,
            borderRadius: 8,
            backgroundColor: 'white',
          }}
        />
      ))}
      <View
        style={[
          row,
          { paddingHorizontal: 20, justifyContent: 'space-between', minHeight: 53, flexWrap: 'wrap' },
        ]}
      >
        <Hit style={[row, { minHeight: 48, gap: 6 }]} onPress={() => go('map', { id: 0 })}>
          <MapPin color={mint} size={18} />
          <T w={600} s={14} color="white">
            Chỉ đường
          </T>
        </Hit>
        <Hit style={[row, { minHeight: 48 }]} onPress={open}>
          <T color="white" s={14} w={600}>
            {ok ? 'Xem lịch' : 'Xem yêu cầu'}
          </T>
          <ArrowRight color={mint} size={18} />
        </Hit>
      </View>
    </LinearGradient>
  )
}
function options(d: State) {
  const map = new Map<number, Row[]>()
  for (const s of d.slots)
    if (opening(s, d)) {
      const group = map.get(s.doctor) || []
      if (group.length < 3 && (!group.length || s.day === group[0].day)) group.push(s)
      map.set(s.doctor, group)
    }
  return map
}
function PatientHome() {
  const { data: d, go, tab } = useApp()
  const confirmed = nextVisit(d.appointments, d)
  const pending = d.appointments
    .filter((a) => !a.affected && a.status === 'pending' && atOrAfter(a, d))
    .sort(byTime)
  const ticket = currentTicket(d.appointments, d)
  const visit = ticket || confirmed || pending[0],
    free = options(d)
  const doctors = d.doctors
    .filter((x) => free.has(x.id))
    .sort((a, b) => byTime(free.get(a.id)![0], free.get(b.id)![0]) || a.fee - b.fee)
  const specialties = d.specialties.filter((x) => doctors.some((y) => y.specialty === x.id)).slice(0, 4)
  const latest = d.results[0],
    last = latest && byId(d.appointments, latest.appointment)
  const shortcuts = (
    <>
      <Section>Tiện ích</Section>
      <Quick
        items={[
          ['Kết quả', FileCheck2, () => go('results')],
          ['Nhắc thuốc', Medicine, () => go('reminders')],
          ['Gia đình', Users, () => go('family')],
          ['Bệnh viện', Hospital, () => go('hospitals')],
        ]}
      />
    </>
  )
  return (
    <Page root>
      <View style={[row, { justifyContent: 'space-between' }]}>
        <View style={flex}>
          <Brand />
          {d.me.site.id !== 1 && <Muted>{d.me.site.name}</Muted>}
        </View>
        <BellBtn />
      </View>
      <View style={[row, { marginBottom: 6 }]}>
        <View style={flex}>
          <T s={28} w={700} style={titleStyle}>
            Chào {shortName(d.me.name)}
          </T>
          <Muted s={15}>
            {visit
              ? fullDay(d.day) + ', ' + Number(d.day.slice(8)) + ' tháng ' + Number(d.day.slice(5, 7))
              : 'Bạn muốn khám ở khoa nào?'}
          </Muted>
        </View>
        <Hit label="Tài khoản cá nhân" onPress={() => tab('account')}>
          <Avatar name={d.me.name} size={48} />
        </Hit>
      </View>
      {d.appointments
        .filter((a) => a.affected)
        .map((a) => (
          <Card key={a.id}>
            <Menu
              title={'Chờ xếp lại · MC-' + a.id}
              sub={'Ca đã đóng · ' + date(a.day) + ' · Xem giờ thay thế'}
              icon={CalendarCheck2}
              onPress={() => go('detail', { id: a.id })}
            />
          </Card>
        ))}
      {d.waiting.some((w) => w.state === 'offered') && (
        <Card>
          <ShiftLink />
        </Card>
      )}
      {visit && (
        <>
          {ticket ? <QueueTicket compact a={ticket} /> : <Ticket visit={visit} />}
          {confirmed && pending.length > 0 && (
            <Link onPress={() => tab('visits', { filter: 'pending' })}>
              {pending.length} yêu cầu chờ xác nhận →
            </Link>
          )}
          <View style={[row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
            <Link onPress={() => tab('visits')}>Tất cả lịch hẹn</Link>
            <Link onPress={() => go('specialties')}>＋ Đặt lịch khác</Link>
          </View>
        </>
      )}
      {visit && (
        <>
          {last && last.day === d.day && (
            <Menu
              icon={FileCheck2}
              title={'Kết quả · ' + last.patient_name}
              sub={date(last.day) + ' · BS. ' + last.doctor_name}
              onPress={() => go('result', { id: last.id })}
            />
          )}
          {shortcuts}
        </>
      )}
      <Hit
        onPress={() => go('search')}
        style={[
          row,
          {
            minHeight: 52,
            paddingHorizontal: 16,
            borderRadius: 15,
            borderWidth: 1,
            borderColor: c.line,
            backgroundColor: c.bg,
          },
        ]}
      >
        <Search color={c.muted} size={20} />
        <Muted s={15} style={flex}>
          Tìm bác sĩ, chuyên khoa
        </Muted>
      </Hit>
      {!visit && (
        <Btn icon={CalendarPlus} onPress={() => go('specialties')}>
          Đặt lịch khám
        </Btn>
      )}
      {visit && (
        <>
          <Menu
            icon={CalendarCheck2}
            title="Việc hôm nay"
            sub="Nhắc thuốc, lời dặn và đặt tái khám"
            onPress={() => go('aftercare')}
          />
          {!d.waiting.some((w) => w.state === 'offered') && <ShiftLink />}
        </>
      )}
      <Section action="Xem tất cả" onPress={() => go('search')}>
        Lịch trống gần nhất
      </Section>
      {doctors.slice(0, visit ? 1 : 2).map((x) => {
        const hours = free.get(x.id)!
        return (
          <View key={x.id} style={{ gap: 13, backgroundColor: c.bg, borderRadius: 18, padding: 14 }}>
            <Hit onPress={() => go('doctor', { id: x.id })} style={row}>
              <Avatar name={x.name} square size={56} photo={x.photo} />
              <View style={flex}>
                <T w={600} s={16}>
                  BS. {x.name}
                </T>
                <Muted s={14}>
                  {x.specialty_name} · {cash(x.fee)}
                </Muted>
              </View>
              <ChevronRight size={19} color={c.muted} />
            </Hit>
            <View style={[row, { gap: 6 }]}>
              <Muted s={13} style={{ flexShrink: 1 }}>
                {hours[0].day === d.day ? 'Hôm nay' : date(hours[0].day).slice(0, 5)}
              </Muted>
              {hours.map((h) => (
                <Btn
                  key={h.id}
                  kind="light"
                  small
                  style={[
                    flex,
                    { backgroundColor: 'white', paddingHorizontal: 4, borderWidth: 1, borderColor: c.line },
                  ]}
                  onPress={() => go('book', { id: x.id, day: h.day, slot: h.id })}
                >
                  {h.hour}
                </Btn>
              ))}
            </View>
          </View>
        )
      })}
      {!doctors.length && (
        <Empty action="Xem bác sĩ" onPress={() => go('search')}>
          Hiện chưa có giờ trống.
        </Empty>
      )}
      <Section action="Xem tất cả" onPress={() => go('specialties')}>
        Chuyên khoa
      </Section>
      {specialties.length ? (
        <Quick
          items={specialties.map((x) => [
            x.name,
            icons[x.id - 1] || Stethoscope,
            () => go('search', { specialty: x.id }),
          ])}
        />
      ) : (
        <Btn kind="light" onPress={() => go('specialties')}>
          Tìm chuyên khoa
        </Btn>
      )}
      {!visit && (
        <>
          {shortcuts}
          {last && (
            <Menu
              icon={FileCheck2}
              title={'Kết quả · ' + last.patient_name}
              sub={date(last.day) + ' · BS. ' + last.doctor_name}
              onPress={() => go('result', { id: last.id })}
            />
          )}
          <Menu
            icon={CalendarCheck2}
            title="Việc hôm nay"
            sub="Nhắc thuốc, lời dặn và đặt tái khám"
            onPress={() => go('aftercare')}
          />
          {!d.waiting.some((w) => w.state === 'offered') && <ShiftLink />}
        </>
      )}
      <Menu title="Kiến thức sức khỏe" icon={Newspaper} onPress={() => go('articles')} />
    </Page>
  )
}
function StaffHeader({ admin = false, day = '' }) {
  const { data: d, tab } = useApp()
  return (
    <View style={row}>
      <Hit onPress={() => tab('account')} style={[flex, { gap: 5 }]}>
        <Label>
          {admin ? d.me.site.name.toLocaleUpperCase('vi') : ('BS. ' + d.me.name).toLocaleUpperCase('vi')}
        </Label>
        {!admin && d.me.site.id !== 1 && <Muted>{d.me.site.name}</Muted>}
        <T s={25} w={700} style={titleStyle}>
          {admin ? 'Tổng quan' : day === d.day ? 'Lịch khám hôm nay' : 'Lịch khám ' + date(day).slice(0, 5)}
        </T>
      </Hit>
      <BellBtn />
    </View>
  )
}
// Keep all seven weekdays visible at normal scale. Allow horizontal scrolling with large text.
export function Week({
  day,
  set,
  min,
  max,
  marked,
  count,
}: {
  day: string
  set: (v: string) => void
  min: string
  max: string
  marked: Set<string>
  count?: string
}) {
  const start = later(day, -((new Date(day).getUTCDay() + 6) % 7))
  const { width, fontScale } = useWindowDimensions()
  const wide = fontScale > 1.2 || width < 320
  const dates = Array.from({ length: 7 }, (_, i) => later(start, i))
  const content = dates.map((x) => {
    const on = day === x,
      off = x < min || x > max
    return (
      <Hit
        key={x}
        disabled={off}
        label={weekday(x) + ' ' + date(x) + (marked.has(x) ? ', có lịch' : '')}
        accessibilityState={{ selected: on, disabled: off }}
        onPress={() => set(x)}
        style={{
          ...(wide ? { width: 54 } : flex),
          backgroundColor: on ? c.blue : 'white',
          borderRadius: 15,
          paddingVertical: 8,
          alignItems: 'center',
          gap: 3,
        }}
      >
        <T s={12} w={500} color={on ? 'white' : c.muted}>
          {weekday(x)}
        </T>
        <T s={17} w={700} color={on ? 'white' : c.ink}>
          {x.slice(8)}
        </T>
        <View
          style={{
            height: 5,
            width: 5,
            borderRadius: 3,
            backgroundColor: marked.has(x) ? (on ? mint : c.blue) : 'transparent',
          }}
        />
      </Hit>
    )
  })
  return (
    <View style={{ gap: 5 }}>
      <View style={[row, { gap: 3 }]}>
        <View style={flex}>
          <T w={600}>
            Tháng {Number(day.slice(5, 7))}, {day.slice(0, 4)}
          </T>
          {count && <Muted>{count}</Muted>}
        </View>
        <IconBtn
          icon={ChevronLeft}
          label="Tuần trước"
          disabled={start <= min}
          onPress={() => set(later(start, -1))}
        />
        <IconBtn
          icon={ChevronRight}
          label="Tuần sau"
          disabled={later(start, 7) > max}
          onPress={() => set(later(start, 7))}
        />
      </View>
      {wide && <Muted s={13}>Vuốt ngang để xem đủ 7 ngày</Muted>}
      {wide ? (
        <ScrollView
          key={start}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: Math.max(0, dates.indexOf(day) - 3) * 56, y: 0 }}
          contentContainerStyle={{ gap: 2 }}
        >
          {content}
        </ScrollView>
      ) : (
        <View style={[row, { gap: 1 }]}>{content}</View>
      )}
    </View>
  )
}
function DoctorHome() {
  const { data: d, go, tab } = useApp()
  const [selected, set] = useScreenValue('selectedDay', '')
  const day = selected || d.day
  const pending = d.appointments.filter((a) => a.status === 'pending')
  const agenda = d.appointments.filter((a) => ['confirmed', 'completed'].includes(a.status)).sort(byTime)
  const list = agenda.filter((a) => a.day === day)
  const queueToday = d.queue.filter((x) => ['waiting', 'called', 'in_progress', 'skipped'].includes(x.state))
  const next = nextVisit(agenda, d)
  const current = ['in_progress', 'called', 'waiting', 'skipped']
    .map((state) => queueToday.find((q) => q.state === state))
    .find(Boolean)
  const active = current && byId(d.appointments, current.appointment)
  const focus = active || next
  const waiting = queueToday.filter((q) => q.state === 'waiting').length
  return (
    <Page root>
      <StaffHeader day={day} />
      {day === d.day ? (
        <LinearGradient
          colors={[c.navy, '#075558']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ padding: 18, borderRadius: 22, gap: 12 }}
        >
          <View style={[row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
            <Label color={mint}>{current ? status[current.state] || 'Đã đến' : 'CA TIẾP THEO'}</Label>
            <T color="white" s={13}>
              {current?.room_name || (next ? (next.day === day ? 'Hôm nay' : date(next.day)) : date(day))}
            </T>
          </View>
          {focus ? (
            <Hit
              onPress={() => (current ? go('queue') : go('detail', { id: focus.id }))}
              style={[row, { flexWrap: 'wrap', minHeight: 48 }]}
            >
              <T w={800} s={28} color="white">
                {current?.ticket || focus.hour}
              </T>
              <View
                style={[flex, { minWidth: 130, borderLeftWidth: 1, borderColor: '#76AEAF', paddingLeft: 12 }]}
              >
                <T w={700} color="white" s={16}>
                  {focus.patient_name}
                </T>
                <T color="#D0F6F1" s={13}>
                  {current ? focus.hour + ' · ' : ''}MC-{focus.id}
                </T>
              </View>
              <ChevronRight color={mint} size={18} />
            </Hit>
          ) : (
            <T color="white" s={19} w={600}>
              Chưa có ca tiếp theo
            </T>
          )}
          <View style={{ borderTopWidth: 1, borderStyle: 'dashed', borderColor: '#79ABAD' }} />
          <Hit onPress={() => go('queue')} style={[row, { minHeight: 44 }]}>
            <UserCheck color={mint} size={21} />
            <View style={flex}>
              <T w={700} color="white">
                Hàng chờ hôm nay
              </T>
              <T color="#D0F6F1" s={13}>
                {waiting ? waiting + ' người chờ khám' : 'Không có người chờ'}
              </T>
            </View>
            <View style={{ padding: 10, backgroundColor: mint, borderRadius: 20 }}>
              <ArrowRight color={c.navy} size={20} />
            </View>
          </Hit>
        </LinearGradient>
      ) : (
        <Btn kind="light" icon={CalendarDays} onPress={() => set('')}>
          Về hôm nay
        </Btn>
      )}
      <Week
        day={day}
        set={set}
        min={later(d.day, -90)}
        max={later(d.day, 90)}
        marked={new Set(agenda.map((a) => a.day))}
        count={(day === d.day ? 'Hôm nay' : date(day).slice(0, 5)) + ' · ' + list.length + ' lịch khám'}
      />
      <Hit
        onPress={() => tab('visits', { filter: 'pending' })}
        style={[
          row,
          { padding: 16, minHeight: 56, backgroundColor: pending.length ? gold : c.bg, borderRadius: 14 },
        ]}
      >
        <Clock3 color={pending.length ? c.orange : c.muted} size={20} />
        <T s={14} w={600} color={pending.length ? c.orange : c.muted} style={flex}>
          {pending.length ? pending.length + ' chờ duyệt · Tất cả các ngày' : 'Không có yêu cầu chờ duyệt'}
        </T>
        <ChevronRight color={c.orange} size={18} />
      </Hit>
      {!list.length && (
        <Empty
          action={day === d.day ? 'Xem lịch làm việc' : 'Về hôm nay'}
          onPress={() => (day === d.day ? go('schedule', { id: d.me.id }) : set(''))}
        >
          Chưa có ca được xác nhận trong ngày này.
        </Empty>
      )}
      {periods.map((name, i) => {
        const group = list.filter((a) => periodFor(a.hour) === i)
        if (!group.length) return null
        return (
          <View key={name} style={{ gap: 12 }}>
            <Section action="Xem cả ngày" onPress={() => tab('visits', { day })}>
              {name}
            </Section>
            {group.map((a) => {
              const highlight = !active && next?.id === a.id
              const open = () => go('detail', { id: a.id })
              return (
                <View key={a.id} style={[row, { gap: 8, alignItems: 'flex-start' }]}>
                  <T s={14} w={600} color={highlight ? c.blue : c.muted} style={{ marginTop: 13 }}>
                    {a.hour}
                  </T>
                  <View style={{ alignItems: 'center', alignSelf: 'stretch' }}>
                    <View style={{ width: 1, backgroundColor: c.line, height: 18 }} />
                    <View
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: highlight ? c.blue : '#AABFC0',
                      }}
                    />
                    <View style={[flex, { width: 1, backgroundColor: c.line }]} />
                  </View>
                  {highlight ? (
                    <View style={[flex, { backgroundColor: c.light, borderRadius: 18, padding: 15, gap: 6 }]}>
                      <Label>TIẾP THEO</Label>
                      <T w={700} s={17}>
                        {a.patient_name}
                      </T>
                      <Muted>{a.symptoms || 'Khám trực tiếp'}</Muted>
                      <Btn onPress={open}>Mở hồ sơ khám</Btn>
                    </View>
                  ) : (
                    <Hit style={[row, flex, { paddingVertical: 10, paddingLeft: 6 }]} onPress={open}>
                      <View style={flex}>
                        <T w={600}>{a.patient_name}</T>
                        <Muted lines={2}>
                          {a.queue_state && a.status === 'confirmed'
                            ? status[a.queue_state]
                            : a.status === 'confirmed' && !atOrAfter(a, d)
                              ? 'Đã qua giờ · Cần xử lý'
                              : status[a.status]}
                          {a.symptoms ? ' · ' + a.symptoms : ''}
                        </Muted>
                      </View>
                      <ChevronRight color={c.muted} size={18} />
                    </Hit>
                  )}
                </View>
              )
            })}
          </View>
        )
      })}
      <View style={rule} />
      <PendingResults />
      <ShiftLink />
      <Menu title="Lịch làm việc" icon={CalendarCheck2} onPress={() => go('schedule', { id: d.me.id })} />
      <Menu title="Trợ lý AI" icon={Sparkles} onPress={() => go('ai', next ? { id: next.id } : {})} />
    </Page>
  )
}
function AdminHome() {
  const { data: d, tab, go } = useApp()
  const [show, setShow] = useState(false),
    [selected, set] = useScreenValue('selectedDay', '')
  const day = selected || d.day,
    permitted = d.me.info.level !== 'Lễ tân'
  const bookings = d.appointments.filter(
    (a) => a.day === day && !['cancelled', 'rejected', 'held', 'expired'].includes(a.status),
  )
  const active = new Set(
    d.slots.filter((s) => s.day === day && s.enabled && byId(d.doctors, s.doctor)).map((s) => s.doctor),
  )
  const pending = d.appointments.filter((a) => a.status === 'pending')
  const queueToday = d.queue.filter((x) => ['waiting', 'called', 'in_progress', 'skipped'].includes(x.state))
  const showPending = () => tab('visits', { filter: 'pending' })
  const count = bookings.filter((a) => a.status === 'pending').length
  const openDay = () => tab('visits', { day, filter: 'active' })
  const openPendingDay = () => tab('visits', { day, filter: 'pending' })
  const stats: [number, string, () => void][] = [
    [bookings.length, 'Lịch hẹn', openDay],
    [active.size, 'Bác sĩ có ca', () => tab('doctors', { day })],
    [count, 'Chờ duyệt', openPendingDay],
  ]
  const queue: [string, any, number, () => void][] = [
    ['Duyệt lịch hẹn', CalendarCheck2, pending.length, showPending],
  ]
  if (permitted)
    queue.push(
      [
        'Thu phí tại quầy',
        Wallet,
        d.appointments.filter(collectible).length,
        () => go('payments', { filter: 'Cần thu' }),
      ],
      [
        'Đánh giá chưa trả lời',
        MessageCircle,
        d.reviews.filter((x) => !x.reply).length,
        () => go('reviews', { unanswered: true }),
      ],
    )
  else queue.push(['Tra cứu bệnh nhân', Users, d.patients.length, () => tab('patients')])
  return (
    <Page root>
      <StaffHeader admin />
      <View style={{ gap: 14, padding: 16, borderRadius: 22, backgroundColor: c.navy }}>
        <Hit
          onPress={() => setShow(!show)}
          accessibilityState={{ expanded: show }}
          style={[row, { minHeight: 44, gap: 8 }]}
        >
          <CalendarDays color={mint} size={20} />
          <T color="white" w={600} style={flex}>
            {day === d.day ? 'Hôm nay, ' : weekday(day) + ', '}
            {date(day)}
          </T>
          <T color={mint} s={13} w={600}>
            {show ? 'Thu gọn' : 'Đổi ngày'}
          </T>
          <ChevronDown size={18} color={mint} />
        </Hit>
        {show && (
          <View style={{ backgroundColor: 'white', padding: 6, borderRadius: 16 }}>
            <Week
              min={d.day}
              max={later(d.day, 90)}
              marked={new Set(d.slots.filter((x) => x.enabled).map((x) => x.day))}
              day={day}
              set={(x) => {
                set(x)
                setShow(false)
              }}
            />
          </View>
        )}
        <View style={[row, { gap: 0, alignItems: 'stretch', paddingVertical: 7 }]}>
          {stats.map(([n, t, fn], i) => (
            <Hit
              key={t}
              onPress={fn}
              style={[flex, { borderLeftWidth: i ? 1 : 0, borderColor: '#537481', paddingLeft: i ? 10 : 0 }]}
            >
              <T s={34} w={700} color={i === 2 ? mint : 'white'}>
                {n}
              </T>
              <T s={13} color="#D0F6F1">
                {t}
              </T>
            </Hit>
          ))}
        </View>
        <Btn kind="white" icon={CalendarCheck2} onPress={count ? openPendingDay : openDay}>
          {count
            ? 'Duyệt ' + count + ' lịch ngày ' + date(day).slice(0, 5)
            : 'Xem lịch ngày ' + date(day).slice(0, 5)}
        </Btn>
      </View>
      <View
        style={{ backgroundColor: c.light, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 }}
      >
        <Menu
          title="Tiếp nhận hôm nay"
          icon={UserCheck}
          sub={'Quầy ngày ' + date(d.day).slice(0, 5) + ' · ' + queueToday.length + ' lượt đã đến'}
          onPress={() => go('queue', { arrived: true })}
        />
      </View>
      <Section>Tất cả các ngày</Section>
      <View>
        {queue.map(([t, I, n, fn], i) => (
          <Hit key={t} onPress={fn} style={[row, { minHeight: 59 }]}>
            <View
              style={{
                padding: 10,
                borderRadius: 12,
                backgroundColor: i === 0 ? gold : i === 1 ? c.light : c.bg,
              }}
            >
              <I size={20} color={i === 0 ? c.orange : i === 1 ? c.blue : c.ink} />
            </View>
            <View
              style={[
                row,
                flex,
                { minHeight: 59, borderColor: c.line, borderBottomWidth: i === queue.length - 1 ? 0 : 1 },
              ]}
            >
              <T style={flex} w={500}>
                {t}
              </T>
              <T w={700} color={i === 0 ? c.orange : c.blue}>
                {n}
              </T>
              <ChevronRight size={18} color={c.muted} />
            </View>
          </Hit>
        ))}
      </View>
      <Chart home={permitted} />
      <Menu
        icon={CalendarCheck2}
        title="Tái khám chưa đặt"
        sub={d.follows.filter((f) => !f.next_id && f.ends >= d.day).length + ' đề xuất còn hạn'}
        onPress={() => go('aftercare')}
      />
      <PendingResults />
      <ShiftLink />
      <Menu title="Quản lý bác sĩ" icon={Stethoscope} onPress={() => tab('doctors')} />
    </Page>
  )
}
export function Home() {
  const { data: d } = useApp()
  return d.me.role === 'patient' ? <PatientHome /> : d.me.role === 'doctor' ? <DoctorHome /> : <AdminHome />
}
export function Chart({
  days = 7,
  home = false,
  paidOnly = false,
}: {
  days?: number
  home?: boolean
  paidOnly?: boolean
}) {
  const { data: d, go } = useApp()
  const series = chartSeries(d.appointments, d.day, days, paidOnly)
  const max = Math.max(1, ...series.map((x) => x.count))
  return (
    <View style={{ gap: 10, borderRadius: 19, backgroundColor: paidOnly ? 'white' : c.bg, padding: 16 }}>
      <View style={row}>
        <T s={17} w={700} style={flex}>
          {paidOnly ? 'Lượt đã thu' : 'Lịch hẹn'}
        </T>
        <Muted>
          {days} ngày đến {date(d.day).slice(0, 5)}
        </Muted>
      </View>
      <View style={row}>
        <T s={26} w={700}>
          {series.reduce((v, x) => v + x.count, 0)}
        </T>
        <Muted style={flex}>lượt</Muted>
        {home && <Link onPress={() => go('report')}>Xem báo cáo →</Link>}
      </View>
      <View style={[row, { alignItems: 'flex-end', gap: 2 }]}>
        {series.map(({ first, last, count }, i) => (
          <View
            key={first}
            accessible
            accessibilityLabel={date(first) + ' đến ' + date(last) + ', ' + count + ' lượt'}
            style={[flex, { alignItems: 'center', gap: 5 }]}
          >
            <T s={12} w={600} color={i === series.length - 1 ? c.blue : c.muted}>
              {count}
            </T>
            <View
              style={{
                height: Math.max(2, (60 * count) / max),
                width: '61%',
                backgroundColor: i === series.length - 1 ? c.blue : '#A5DCD2',
                borderRadius: 5,
              }}
            />
            <Muted s={12} center>
              {days === 7 ? weekday(first) : date(first).slice(0, 5)}
            </Muted>
          </View>
        ))}
      </View>
      {days > 7 && (
        <Muted s={12}>
          Mỗi cột tính {days / 6} ngày từ ngày ghi bên dưới · đến {date(d.day)}
        </Muted>
      )}
    </View>
  )
}
export function Directory() {
  const { data: d, screen, p, go } = useApp()
  const [q, Q] = useScreenValue('q', ''),
    [sp, SP] = useScreenValue<number>('specialty', p.specialty || 0),
    [sort, S] = useScreenValue('sort', 'Sớm nhất')
  const [shift, showShift] = useScreenValue('shift', !!p.day)
  const free = options(d)
  const list = d.doctors.filter(
    (x) =>
      (!shift || d.slots.some((s) => s.doctor === x.id && s.day === p.day && s.enabled)) &&
      (!sp || x.specialty === sp) &&
      match([x.name, x.specialty_name], q),
  )
  if (screen === 'search')
    list.sort((a, b) => {
      const x = free.get(a.id)?.[0],
        y = free.get(b.id)?.[0]
      return x && y ? byTime(x, y) || a.fee - b.fee : x ? -1 : y ? 1 : 0
    })
  if (sort === 'Đánh giá cao') list.sort((a, b) => b.rating - a.rating)
  if (sort === 'Phí thấp') list.sort((a, b) => a.fee - b.fee)
  if (screen === 'specialties')
    return (
      <Page title="Tìm chuyên khoa">
        <SearchBox value={q} set={Q} placeholder="Tìm theo tên chuyên khoa" />
        <Card>
          {d.specialties
            .filter((x) => match(x.name, q))
            .map((x) => (
              <Menu
                key={x.id}
                icon={icons[x.id - 1] || Stethoscope}
                title={x.name}
                sub={
                  d.doctors.some((a) => a.specialty === x.id)
                    ? d.doctors.filter((a) => a.specialty === x.id).length + ' bác sĩ'
                    : 'Chưa có bác sĩ nhận lịch'
                }
                onPress={() => go('search', { specialty: x.id, patient: p.patient, family: p.family })}
              />
            ))}
        </Card>
        <Btn kind="light" onPress={() => go('search', { patient: p.patient, family: p.family })}>
          Xem tất cả bác sĩ
        </Btn>
      </Page>
    )
  const admin = screen === 'doctors'
  return (
    <Page
      title={admin ? 'Bác sĩ' : byId(d.specialties, sp)?.name || 'Tìm bác sĩ'}
      root={admin}
      action={
        admin && d.me.info.level !== 'Lễ tân' ? (
          <Btn small onPress={() => go('editDoctor')}>
            ＋ Thêm
          </Btn>
        ) : null
      }
    >
      <SearchBox value={q} set={Q} placeholder="Tên bác sĩ, chuyên khoa" />
      <Chips options={[{ id: 0, name: 'Tất cả' }, ...d.specialties]} value={sp} set={SP} />
      {!admin && <Chips options={['Sớm nhất', 'Đánh giá cao', 'Phí thấp']} value={sort} set={S} />}
      {shift && <Link onPress={() => showShift(false)}>Có ca ngày {date(p.day)} · Bỏ lọc</Link>}
      <Muted>{list.length} bác sĩ phù hợp</Muted>
      {list.map((x) => (
        <DoctorCard
          key={x.id}
          d={x}
          edit={admin && d.me.info.level !== 'Lễ tân' ? () => go('editDoctor', { id: x.id }) : undefined}
          onPress={() => go('doctor', { id: x.id, patient: p.patient, family: p.family })}
        />
      ))}
      {!list.length && (
        <Empty
          action="Bỏ bộ lọc"
          onPress={() => {
            Q('')
            SP(0)
            showShift(false)
            S('Sớm nhất')
          }}
        >
          Chưa có bác sĩ phù hợp.
        </Empty>
      )}
      {!admin && !q && !sp && (
        <Card>
          <Menu
            title={d.me.site.name}
            icon={Hospital}
            sub={d.me.site.address}
            onPress={() => go('hospital')}
          />
        </Card>
      )}
    </Page>
  )
}
