import React, { useState } from 'react'
import { View, Image, ScrollView } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  MessageCircle,
  FolderHeart,
  FileCheck2,
  Stethoscope,
  Baby,
  HeartPulse,
  LayoutGrid,
  Search,
  SlidersHorizontal,
  ChevronRight,
  Hospital,
  Newspaper,
  Clock3,
  Users,
  Activity,
  Wallet,
  ChartNoAxesCombined,
  ClipboardList,
  CalendarCheck2,
  Sparkles,
} from 'lucide-react-native'
import {
  useApp,
  c,
  row,
  flex,
  Muted,
  Hit,
  T,
  Page,
  Hero,
  BellBtn,
  Avatar,
  Card,
  Btn,
  DoctorCard,
  Section,
  Visit,
  Empty,
  Menu,
  IconBtn,
  Link,
  SearchBox,
  Chips,
  Pill,
  cash,
  match,
  date,
  byId,
  shadow,
  photos,
} from './ui'
export const icons = [Stethoscope, Baby, Activity, HeartPulse, Hospital, Users, Activity, Stethoscope]
function Quick({ items, boxed = false }: any) {
  return (
    <View style={[row, { alignItems: 'stretch', gap: 8 }]}>
      {items.map(([label, I, onPress]: any, i: number) => (
        <Hit
          key={label}
          onPress={onPress}
          style={[
            { flex: 1, alignItems: 'center', gap: 8 },
            boxed && { borderRadius: 17, backgroundColor: 'white', paddingVertical: 12, ...shadow },
          ]}
        >
          <View
            style={{
              width: boxed ? 37 : 50,
              height: boxed ? 34 : 50,
              backgroundColor: boxed ? 'white' : [c.light, '#E0F7F2', '#EEEAFE', '#FFF0DC'][i],
              borderRadius: 17,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <I
              color={boxed ? c.blue : [c.blue, c.teal, '#7360C2', '#C7750D'][i]}
              size={boxed ? 24 : 25}
              strokeWidth={1.9}
            />
          </View>
          <T s={12} w={600} center>
            {label}
          </T>
        </Hit>
      ))}
    </View>
  )
}
export function Home() {
  const { data: d, go, tab } = useApp(),
    { me, appointments, day } = d
  const list = appointments
    .filter((a) => !['held', 'expired', 'cancelled', 'rejected', 'completed'].includes(a.status))
    .sort((a, b) => (a.day + a.hour).localeCompare(b.day + b.hour))
  const next = list.find((a) => a.day > day || (a.day === day && a.hour >= d.clock)),
    admin = me.role === 'admin',
    today = list.filter((a) => a.day === day),
    pending = list.filter((a) => a.status === 'pending')
  const pick = d.doctors.filter((x) => x.visible).sort((a, b) => Number(b.id === 4) - Number(a.id === 4))
  const greeting = (
    <View style={row}>
      <Hit onPress={() => tab('account')}>
        <Avatar
          photo={me.role === 'patient' ? 7 : admin ? null : byId(d.doctors, me.id)?.photo}
          name={me.name}
          size={43}
        />
      </Hit>
      <View style={flex}>
        <T w={700} s={16} color="white" lines={2}>
          {admin ? 'Xin chào, ' + me.name : me.role === 'doctor' ? 'BS. ' + me.name : 'Xin chào, ' + me.name}
        </T>
        <T s={12} color="#CFE7F6">
          {admin
            ? 'Tổng quan · ' + date(day)
            : me.role === 'doctor'
              ? 'Bệnh viện Đà Nẵng'
              : 'Hôm nay bạn thấy thế nào?'}
        </T>
      </View>
      <BellBtn />
    </View>
  )
  if (me.role === 'patient')
    return (
      <Page
        root
        hero={
          <View style={{ marginBottom: 16 }}>
            <Hero style={{ paddingBottom: 0, gap: 14 }}>
              {greeting}
              <View style={{ height: 151, justifyContent: 'flex-start' }}>
                <Image
                  source={photos[2]}
                  resizeMode="cover"
                  style={{
                    position: 'absolute',
                    right: -22,
                    top: 0,
                    width: '57%',
                    height: 165,
                    borderTopLeftRadius: 82,
                  }}
                />
                <LinearGradient
                  colors={['#09395800', '#093958', '#093958DD', '#09395800']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={{ position: 'absolute', top: 0, right: '20%', bottom: 0, width: '39%' }}
                />
                <View style={{ width: '65%', gap: 12, paddingTop: 4 }}>
                  <T s={22} color="white" w={800}>
                    Khám đúng khoa,{String.fromCharCode(10)}an tâm mỗi ngày
                  </T>
                  <Hit
                    onPress={() => go('specialties')}
                    style={[
                      row,
                      {
                        alignSelf: 'flex-start',
                        gap: 7,
                        borderRadius: 24,
                        paddingVertical: 8,
                        paddingHorizontal: 14,
                        backgroundColor: '#B3F3E5',
                      },
                    ]}
                  >
                    <T w={700} s={13} color={c.navy}>
                      Đặt lịch ngay
                    </T>
                    <ArrowRight size={16} color={c.navy} />
                  </Hit>
                </View>
              </View>
            </Hero>
            <Hit
              onPress={() => go('search')}
              style={[
                row,
                shadow,
                {
                  position: 'absolute',
                  bottom: -28,
                  marginHorizontal: 19,
                  left: 0,
                  right: 0,
                  paddingHorizontal: 16,
                  minHeight: 56,
                  borderRadius: 18,
                  backgroundColor: 'white',
                },
              ]}
            >
              <Search size={21} color={c.blue} />
              <Muted style={flex}>Tìm bác sĩ, chuyên khoa, bệnh viện</Muted>
              <SlidersHorizontal size={19} color={c.blue} />
            </Hit>
          </View>
        }
      >
        <Section>Dịch vụ nhanh</Section>
        <Quick
          items={[
            ['Đặt lịch', CalendarPlus, () => go('specialties')],
            ['Tư vấn', MessageCircle, () => tab('consult')],
            ['Hồ sơ', FolderHeart, () => tab('health')],
            ['Kết quả', FileCheck2, () => go('results')],
          ]}
        />
        {next && (
          <>
            <Section action="Tất cả" onPress={() => tab('visits')}>
              Lịch sắp tới
            </Section>
            <Hit onPress={() => go('detail', { id: next.id })}>
              <LinearGradient
                colors={['#0A5889', '#007F96']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[row, { borderRadius: 19, padding: 15, gap: 13 }]}
              >
                <View
                  style={{ width: 53, backgroundColor: '#FFFFFF22', borderRadius: 14, paddingVertical: 6 }}
                >
                  <T center w={700} color="white" s={21}>
                    {next.day.slice(8)}
                  </T>
                  <T center color="white" s={11}>
                    Thg {next.day.slice(5, 7)}
                  </T>
                </View>
                <View style={[flex, { gap: 4 }]}>
                  <T w={700} color="white">
                    BS. {next.doctor_name}
                  </T>
                  <T s={12} color="#D8F7FC">
                    {next.hour} · {next.status === 'pending' ? 'Chờ xác nhận' : 'Đã xác nhận'}
                  </T>
                </View>
                <ChevronRight size={21} color="white" />
              </LinearGradient>
            </Hit>
          </>
        )}
        <Section action="Xem thêm" onPress={() => go('specialties')}>
          Chuyên khoa phổ biến
        </Section>
        <Quick
          boxed
          items={[
            ...d.specialties
              .slice(0, 3)
              .map((x) => [x.name, icons[x.id - 1] || Stethoscope, () => go('search', { specialty: x.id })]),
            ['Tất cả', LayoutGrid, () => go('specialties')],
          ]}
        />
        <Section action="Xem tất cả" onPress={() => go('search')}>
          Bác sĩ nổi bật
        </Section>
        {pick.slice(0, 3).map((x) => (
          <DoctorCard key={x.id} d={x} />
        ))}
        <Card>
          <Menu icon={Hospital} title="Bệnh viện liên kết" onPress={() => go('hospitals')} />
          <Menu icon={Newspaper} title="Kiến thức sức khỏe" onPress={() => go('articles')} />
        </Card>
      </Page>
    )
  const stats = [
    [today.length, 'Lịch hôm nay', () => tab('visits', { day })],
    [pending.length, 'Chờ duyệt', () => tab('visits', { filter: 'pending' })],
    admin
      ? [d.doctors.filter((x) => x.visible).length, 'Bác sĩ', () => tab('doctors')]
      : [d.messages.filter((x) => x.recipient === me.id).length, 'Tin nhận', () => tab('consult')],
  ]
  const permitted = me.info.level !== 'Lễ tân'
  return (
    <Page
      root
      hero={
        <Hero>
          {greeting}
          <View
            style={[row, { backgroundColor: '#FFFFFF16', borderRadius: 20, paddingVertical: 18, gap: 0 }]}
          >
            {stats.map(([n, l, f], i) => (
              <Hit
                key={i}
                style={{ flex: 1, borderLeftWidth: i ? 1 : 0, borderColor: '#FFFFFF33', gap: 4 }}
                onPress={f}
              >
                <T center s={25} w={800} color={i === 1 ? '#FFD28F' : 'white'}>
                  {n}
                </T>
                <T s={12} center color="white">
                  {l}
                </T>
              </Hit>
            ))}
          </View>
        </Hero>
      }
    >
      {admin && permitted ? (
        <>
          <Section action="Báo cáo" onPress={() => go('report')}>
            Hoạt động trong tuần
          </Section>
          <Chart />
        </>
      ) : !admin ? (
        <>
          <Section>Lịch khám tiếp theo</Section>
          {next ? <Visit a={next} /> : <Empty>Chưa có lịch khám sắp tới</Empty>}
        </>
      ) : null}
      <Quick
        items={
          admin
            ? [
                ['Bác sĩ', Users, () => tab('doctors')],
                ['Lịch hẹn', CalendarDays, () => tab('visits')],
                ['Bệnh nhân', FolderHeart, () => tab('patients')],
                permitted
                  ? ['Thu phí', Wallet, () => go('payments')]
                  : ['Cài đặt', LayoutGrid, () => tab('account')],
              ]
            : [
                ['Lịch khám', CalendarDays, () => tab('visits', { calendar: true })],
                ['Ca làm', CalendarCheck2, () => go('schedule', { id: me.id })],
                ['Hồ sơ', ClipboardList, () => tab('patients')],
                ['Trợ lý AI', Sparkles, () => go('ai')],
              ]
        }
      />
      <Section action="Xem tất cả" onPress={() => tab('visits', { filter: 'pending' })}>
        Chờ xác nhận
      </Section>
      {pending.slice(0, 4).map((x) => (
        <Visit a={x} key={x.id} />
      ))}
      {!pending.length && <Empty>Đã xử lý hết yêu cầu.</Empty>}
      <Section action="Xem lịch" onPress={() => tab('visits', { day })}>
        Hôm nay · {date(day)}
      </Section>
      {today.map((x) => (
        <Visit a={x} key={x.id} actions={false} />
      ))}
      {!today.length && <Empty>Hôm nay chưa có lịch.</Empty>}
    </Page>
  )
}
export function Chart({ days = 7 }: any) {
  const { data: d } = useApp()
  const dates = Array.from({ length: Math.min(days, 7) }, (_, i) =>
    new Date(Date.parse(d.day) - (6 - i) * 86400000).toISOString().slice(0, 10),
  )
  const nums = dates.map(
    (day) => d.appointments.filter((a) => a.day === day && !['expired', 'held'].includes(a.status)).length,
  )
  return (
    <Card>
      <View style={row}>
        <View style={flex}>
          <Muted>Đã thu · 7 ngày qua</Muted>
          <T w={800} s={22}>
            {cash(
              d.appointments
                .filter((a) => dates.includes(a.day) && a.payment === 'paid')
                .reduce((s, a) => s + a.fee, 0),
            )}
          </T>
        </View>
        <ChartNoAxesCombined color={c.blue} size={28} />
      </View>
      <View style={[row, { alignItems: 'flex-end' }]}>
        {nums.map((n, i) => (
          <View key={i} style={{ flex: 1, gap: 6, alignItems: 'center' }}>
            <T w={600} s={12}>
              {n}
            </T>
            <View
              style={{
                width: '72%',
                height: 6 + (58 * n) / Math.max(1, ...nums),
                borderRadius: 7,
                backgroundColor: i === 6 ? c.blue : '#BDE3F4',
              }}
            />
            <Muted s={11}>{date(dates[i]).slice(0, 5)}</Muted>
          </View>
        ))}
      </View>
      <Muted s={12}>Số lịch hẹn theo ngày</Muted>
    </Card>
  )
}
export function Directory() {
  const { data: d, screen, p, go } = useApp()
  const [q, Q] = useState(''),
    [sp, SP] = useState<number>(p.specialty || 0),
    [sort, S] = useState('Tất cả')
  const list = d.doctors.filter(
    (x) => (!sp || x.specialty === sp) && match([x.name, x.specialty_name, 'Bệnh viện Đà Nẵng'], q),
  )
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
                sub={d.doctors.filter((a) => a.specialty === x.id).length + ' bác sĩ'}
                onPress={() => go('search', { specialty: x.id, patient: p.patient })}
              />
            ))}
        </Card>
        <Btn kind="light" onPress={() => go('search', { patient: p.patient })}>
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
      <SearchBox value={q} set={Q} placeholder="Tên bác sĩ, chuyên khoa, bệnh viện" />
      <Chips options={[{ id: 0, name: 'Tất cả' }, ...d.specialties]} value={sp} set={SP} />
      {!admin && <Chips options={['Tất cả', 'Đánh giá cao', 'Phí thấp']} value={sort} set={S} />}
      <Muted>{list.length} bác sĩ phù hợp</Muted>
      {list.map((x) => (
        <DoctorCard key={x.id} d={x} onPress={() => go('doctor', { id: x.id, patient: p.patient })} />
      ))}
      {!list.length && (
        <Empty
          action="Bỏ bộ lọc"
          onPress={() => {
            Q('')
            SP(0)
          }}
        >
          Chưa có bác sĩ phù hợp.
        </Empty>
      )}
      {!admin && match('Bệnh viện Đà Nẵng', q) && (
        <Card>
          <Menu
            title="Bệnh viện Đà Nẵng"
            icon={Hospital}
            sub="124 Hải Phòng, Đà Nẵng"
            onPress={() => go('hospital')}
          />
        </Card>
      )}
    </Page>
  )
}
