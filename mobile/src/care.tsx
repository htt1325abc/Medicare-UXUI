import { ReviewLink } from './reviews'
import React, { useState } from 'react'
import { View, Linking, Platform } from 'react-native'
import {
  FileHeart,
  Pill as Drug,
  HeartPulse,
  Users,
  UserRound,
  Clock3,
  Trash2,
  Hospital,
  Navigation,
  CalendarDays,
  Plus,
  BookOpen,
  FileText,
  MapPin,
  ShieldAlert,
} from 'lucide-react-native'
import {
  Page,
  Hero,
  Card,
  Muted,
  Field,
  Avatar,
  Empty,
  IconBtn,
  T,
  Link,
  KV,
  Btn,
  Menu,
  Chips,
  Hit,
  Section,
  Pill,
  row,
  flex,
  c,
  byId,
  useApp,
  date,
} from './ui'
const linkedHospitals = [
  ['Bệnh viện Vinmec Đà Nẵng', '30/4, Hải Châu, Đà Nẵng'],
  ['Bệnh viện Hoàn Mỹ', '291 Nguyễn Văn Linh, Đà Nẵng'],
]
const articles = [
  [
    'Chuẩn bị cho buổi khám',
    'Trước khi đi',
    'Xem lại ngày hẹn, địa điểm và bác sĩ trên thẻ lịch hẹn. Kiểm tra các giấy tờ cơ sở khám yêu cầu.',
    'Ghi những điều bạn muốn hỏi và chuẩn bị các kết quả khám liên quan để trao đổi trực tiếp với bác sĩ.',
  ],
  [
    'Sắp xếp hồ sơ gia đình',
    'Quản lý hồ sơ',
    'Tạo từng hồ sơ riêng với họ tên và mối quan hệ. Kiểm tra đúng người trước khi lưu thông tin.',
    'Mục gia đình trong bản thử chỉ quản lý danh sách người thân. Thêm một tên không cấp quyền đọc bệnh án của người đó.',
  ],
  [
    'Theo dõi lịch tái khám',
    'Sau buổi khám',
    'Mở Hồ sơ, chọn Kết quả khám và đọc nội dung bác sĩ đã xác nhận.',
    'Nếu có hẹn tái khám, ghi lại ngày và đặt giờ với bác sĩ. Kiểm tra trạng thái xác nhận trong mục Lịch hẹn.',
  ],
]
import { Supplements } from './records'
import { FollowCard } from './aftercare'
export function Care() {
  const { data: d, screen: s, p, go, run, toast } = useApp()
  const hospitals = [[d.me.site.name, d.me.site.address], ...linkedHospitals]
  const [name, N] = useState(p.name || ''),
    [value, V] = useState(''),
    [time, H] = useState('08:00'),
    [filter, F] = useState(p.filter || 'Tất cả'),
    [metric, M] = useState('Cân nặng'),
    [mode, Mode] = useState('Ô tô')
  const a = byId(d.appointments, p.id),
    result = d.results.find((r) => r.appointment === p.id)
  const kind = s === 'family' ? 'family' : s === 'metrics' ? 'metric' : 'reminder'
  const list = d.personal.filter((x) => x.kind === kind && (kind !== 'metric' || x.content.name === metric))
  if (s === 'health')
    return (
      <Page root title="Hồ sơ sức khỏe">
        <Card style={row}>
          <Avatar name={d.me.name} size={60} />
          <View style={flex}>
            <T w={700} s={17}>
              {d.me.name}
            </T>
            <Muted>
              HS-{d.me.id} · {d.me.phone}
            </Muted>
          </View>
          <Link onPress={() => go('profile')}>Sửa</Link>
        </Card>
        <Card>
          <Menu
            title="Tiền sử bệnh"
            sub={d.me.info.history || 'Chưa cập nhật'}
            icon={FileHeart}
            onPress={() => go('profile')}
          />
          <Menu
            title="Dị ứng thuốc"
            sub={d.me.info.allergy || 'Chưa cập nhật'}
            icon={ShieldAlert}
            onPress={() => go('profile')}
          />
        </Card>
        <Card>
          <Menu title="Kết quả khám" icon={FileText} onPress={() => go('results')} />
          <Menu title="Đơn thuốc" icon={Drug} onPress={() => go('results', { filter: 'Đơn thuốc' })} />
          <Menu title="Chỉ số sức khỏe" icon={HeartPulse} onPress={() => go('metrics')} />
          <Menu title="Nhắc lịch uống thuốc" icon={Clock3} onPress={() => go('reminders')} />
          <Menu title="Hồ sơ gia đình" icon={Users} onPress={() => go('family')} />
        </Card>
      </Page>
    )
  if (s === 'results') {
    const items = d.results.filter(
      (r) => filter === 'Tất cả' || (filter === 'Đơn thuốc' ? r.drugs.length : r.lab),
    )
    return (
      <Page title="Kết quả khám">
        <Chips options={['Tất cả', 'Đơn thuốc', 'Xét nghiệm']} value={filter} set={F} />
        {items.map((r) => {
          const v = byId(d.appointments, r.appointment)
          return (
            v && (
              <Card key={r.id} onPress={() => go(filter === 'Đơn thuốc' ? 'rx' : 'result', { id: v.id })}>
                <Pill>{filter === 'Đơn thuốc' ? 'Đơn thuốc' : 'Đã có kết quả'}</Pill>
                <T w={700} s={17}>
                  {r.diagnosis}
                </T>
                <Muted>
                  {v.patient_name} · {date(v.day)} · BS. {v.doctor_name}
                </Muted>
                <Link onPress={() => go(filter === 'Đơn thuốc' ? 'rx' : 'result', { id: v.id })}>
                  Xem chi tiết →
                </Link>
              </Card>
            )
          )
        })}
        {!items.length && <Empty>Chưa có kết quả trong mục này.</Empty>}
      </Page>
    )
  }
  if (s === 'result' || s === 'rx')
    return (
      <Page title={s === 'rx' ? 'Đơn thuốc' : 'Chi tiết kết quả'}>
        {result && a ? (
          <>
            <Card>
              <T s={17} w={700}>
                BS. {a.doctor_name}
              </T>
              <Muted>
                {date(a.day)} · MC-{a.id} · {a.patient_name}
              </Muted>
            </Card>
            {s === 'result' ? (
              <>
                <Card>
                  <Muted>Chẩn đoán</Muted>
                  <T s={17} w={700}>
                    {result.diagnosis}
                  </T>
                  <Muted>Kết luận và hướng dẫn</Muted>
                  <T>{result.notes}</T>
                  {!!result.follow_up && <KV k="Tái khám" v={result.follow_up} />}
                </Card>
                <Supplements a={a} e={result} />
                {d.me.role === 'patient' && <ReviewLink a={a} />}
                {d.follows
                  .filter((f) => f.origin === a.id)
                  .map((f) => (
                    <FollowCard key={f.origin} f={f} />
                  ))}
                {!!result.lab && (
                  <Card>
                    <T w={700}>Kết quả xét nghiệm</T>
                    <T>{result.lab}</T>
                  </Card>
                )}
                {!!result.drugs.length && (
                  <Btn icon={Drug} onPress={() => go('rx', p)}>
                    Xem đơn thuốc
                  </Btn>
                )}
              </>
            ) : (
              result.drugs.map((x: any, i: number) => (
                <Card key={i}>
                  <T w={700} s={16}>
                    {x.name}
                  </T>
                  <T>{x.dose}</T>
                  {d.me.role === 'patient' && (
                    <Link onPress={() => go('reminderForm', { id: a.id, drug: i })}>Tạo lời nhắc</Link>
                  )}
                </Card>
              ))
            )}
          </>
        ) : (
          <Empty>Kết quả chưa được phát hành.</Empty>
        )}
      </Page>
    )
  if (s === 'articles')
    return (
      <Page title="Kiến thức sức khỏe">
        {articles.map(([t, label], id) => (
          <Card key={id} onPress={() => go('article', { id })}>
            <Pill>{label}</Pill>
            <T w={700} s={18}>
              {t}
            </T>
            <Muted>{articles[id][2]}</Muted>
          </Card>
        ))}
      </Page>
    )
  if (s === 'article')
    return (
      <Page title="Kiến thức sức khỏe">
        <Card>
          <BookOpen color={c.blue} size={32} />
          <T w={700} s={22}>
            {articles[p.id][0]}
          </T>
          {articles[p.id].slice(2).map((x) => (
            <T key={x} s={16}>
              {x}
            </T>
          ))}
        </Card>
      </Page>
    )
  if (s === 'hospitals')
    return (
      <Page title="Bệnh viện liên kết">
        {hospitals.map(([name, address], id) => (
          <Card key={id}>
            <Menu icon={Hospital} title={name} sub={address} onPress={() => go('hospital', { id })} />
          </Card>
        ))}
      </Page>
    )
  if (s === 'hospital' || s === 'map') {
    const [title, address] = hospitals[p.id || 0]
    const url =
      'https://www.google.com/maps/dir/?api=1&destination=' +
      encodeURIComponent(title + ', ' + address) +
      '&travelmode=' +
      ({ 'Ô tô': 'driving', 'Đi bộ': 'walking', 'Xe máy': 'two-wheeler', 'Xe buýt': 'transit' } as any)[mode]
    return (
      <Page title={s === 'map' ? 'Chỉ đường' : 'Thông tin bệnh viện'}>
        <Card>
          <Hospital size={36} color={c.blue} />
          <T w={700} s={21}>
            {title}
          </T>
          <Muted>{address}</Muted>
          <Pill>{p.id ? 'Cơ sở liên kết · Tham khảo' : 'Cơ sở đang chọn · ' + d.me.site.code}</Pill>
        </Card>
        {s === 'map' ? (
          <>
            <Card>
              <Menu title="Vị trí hiện tại" icon={Navigation} />
              <Menu title={address} icon={MapPin} />
            </Card>
            <Chips options={['Ô tô', 'Xe máy', 'Đi bộ', 'Xe buýt']} value={mode} set={Mode} />
            <Btn onPress={() => Linking.openURL(url).catch(() => toast('Chưa mở được bản đồ.'))}>
              Mở Google Maps
            </Btn>
          </>
        ) : (
          <>
            <Btn icon={Navigation} onPress={() => go('map', p)}>
              Chỉ đường đến bệnh viện
            </Btn>
            {!p.id && (
              <Btn kind="light" onPress={() => go('specialties')}>
                Đặt lịch tại đây
              </Btn>
            )}
          </>
        )}
      </Page>
    )
  }
  const metricPage = kind === 'metric',
    family = kind === 'family'
  const unit = metric === 'Cân nặng' ? 'kg' : metric === 'Huyết áp' ? 'mmHg' : 'mmol/L'
  const save = async () => {
    let reminder = ''
    if ((!metricPage && !name.trim()) || ((family || metricPage) && !value.trim()))
      return toast('Nhập đủ thông tin trước khi lưu.')
    if (metricPage && !(metric === 'Huyết áp' ? /^\d{2,3}\/\d{2,3}$/ : /^\d{1,3}([.,]\d+)?$/).test(value))
      return toast('Kiểm tra lại định dạng chỉ số.')
    if (kind === 'reminder') {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return toast('Nhập giờ theo định dạng HH:mm.')
      if (Platform.OS !== 'web') {
        try {
          const n = await import('expo-notifications')
          if (Platform.OS === 'android')
            await n.setNotificationChannelAsync('medication', {
              name: 'Lời nhắc',
              importance: n.AndroidImportance.HIGH,
            })
          if ((await n.requestPermissionsAsync()).granted) {
            const [hour, minute] = time.split(':').map(Number)
            reminder = await n.scheduleNotificationAsync({
              content: { title: 'MediCare+', body: 'Đến giờ xem lời nhắc của bạn.' },
              trigger: {
                type: n.SchedulableTriggerInputTypes.DAILY,
                hour,
                minute,
                channelId: 'medication',
              },
            })
          }
        } catch {
          reminder = ''
        }
      }
    }
    const r = await run(
      'personal',
      { kind, content: { name: metricPage ? metric : name, value, day: d.day, time, reminder } },
      kind === 'reminder' && !reminder ? 'Đã lưu trong app. Chưa bật nhắc trên thiết bị.' : 'Đã lưu',
    )
    if (r) {
      N('')
      V('')
    } else if (reminder) (await import('expo-notifications')).cancelScheduledNotificationAsync(reminder)
  }
  return (
    <Page title={metricPage ? 'Chỉ số sức khỏe' : family ? 'Hồ sơ gia đình' : 'Nhắc lịch uống thuốc'}>
      {metricPage && (
        <>
          <Chips options={['Cân nặng', 'Huyết áp', 'Đường huyết']} value={metric} set={M} />
          {!!list.length && (
            <Card>
              <Muted>
                {metric} · {unit}
              </Muted>
              <T s={30} color={c.blue} w={800}>
                {list[0].content.value}
              </T>
              <View style={[row, { alignItems: 'flex-end' }]}>
                {list
                  .slice(0, 7)
                  .reverse()
                  .map((v) => (
                    <View key={v.id} style={flex}>
                      <View
                        style={{
                          alignSelf: 'center',
                          height: Math.min(120, Number.parseFloat(v.content.value) || 3),
                          width: 18,
                          backgroundColor: c.aqua,
                          borderRadius: 9,
                        }}
                      />
                      <Muted center s={10}>
                        {date(v.content.day).slice(0, 5)}
                      </Muted>
                    </View>
                  ))}
              </View>
            </Card>
          )}
        </>
      )}
      {family && (
        <Card>
          <Menu icon={UserRound} title={d.me.name} sub="Chủ tài khoản" />
        </Card>
      )}
      {list.map((x) => (
        <Card key={x.id}>
          <Menu
            icon={family ? UserRound : metricPage ? HeartPulse : Clock3}
            title={metricPage ? x.content.value + ' ' + unit : x.content.name}
            sub={
              metricPage
                ? date(x.content.day)
                : family
                  ? x.content.value
                  : x.content.time + ' · ' + (x.content.reminder ? 'Hằng ngày' : 'Chỉ lưu trong app')
            }
            end={
              <IconBtn
                icon={Trash2}
                label="Xóa"
                onPress={async () => {
                  if (
                    (await run('personal', { id: x.id }, 'Đã xóa')) &&
                    x.content.reminder &&
                    Platform.OS !== 'web'
                  )
                    await (
                      await import('expo-notifications')
                    ).cancelScheduledNotificationAsync(x.content.reminder)
                }}
              />
            }
          />
          {family && (
            <Btn kind="light" onPress={() => go('specialties', { family: x.id })}>
              Đặt lịch cho {x.content.name}
            </Btn>
          )}
        </Card>
      ))}
      <Card>
        {!metricPage && (
          <Field label={family ? 'Họ tên người thân' : 'Tên thuốc'} value={name} onChange={N} />
        )}
        {kind === 'reminder' ? (
          <Field label="Giờ mỗi ngày (HH:mm)" value={time} onChange={H} />
        ) : (
          <Field
            label={family ? 'Mối quan hệ' : metric + ' (' + unit + ')'}
            value={value}
            onChange={V}
            placeholder={metric === 'Huyết áp' ? 'Ví dụ 120/80' : ''}
          />
        )}
        <Btn icon={Plus} onPress={save}>
          {metricPage ? 'Thêm chỉ số' : family ? 'Thêm người thân' : 'Lưu lời nhắc'}
        </Btn>
      </Card>
    </Page>
  )
}
