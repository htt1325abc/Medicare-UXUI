import React, { useState } from 'react'
import { View, Platform } from 'react-native'
import { CalendarCheck2, ClipboardList, Pill as Drug } from 'lucide-react-native'
import {
  useApp,
  useScreenValue,
  Row,
  byId,
  Btn,
  Card,
  Chip,
  Chips,
  Empty,
  Field,
  Hero,
  Link,
  Menu,
  Muted,
  Page,
  Section,
  T,
  c,
  date,
  later,
  row,
  weekday,
  status,
} from './ui'

export function Dates({
  start,
  end,
  setStart,
  setEnd,
  preset,
  optional = false,
}: {
  start: string
  end: string
  setStart: (v: string) => void
  setEnd: (v: string) => void
  preset?: (starts: string, ends: string) => void
  optional?: boolean
}) {
  const { data: d } = useApp()
  return (
    <>
      <View style={[row, { flexWrap: 'wrap' }]}>
        {[7, 14, 30].map((n) => (
          <Chip
            key={n}
            on={optional ? start === later(d.day, n) : end === later(d.day, n - 1) && start === d.day}
            onPress={() => {
              if (preset) return preset(later(d.day, n), '')
              setStart(optional ? later(d.day, n) : d.day)
              setEnd(optional ? '' : later(d.day, n - 1))
            }}
          >
            {optional ? 'Sau ' : ''}
            {n} ngày
          </Chip>
        ))}
        {optional && !!(start || end) && (
          <Link
            onPress={() => {
              if (preset) return preset('', '')
              setStart('')
              setEnd('')
            }}
          >
            Xóa ngày
          </Link>
        )}
      </View>
      <Field label="Từ ngày" value={start} onChange={setStart} placeholder="YYYY-MM-DD" />
      <Field
        label={optional ? 'Đến ngày · bỏ trống nếu hẹn một ngày' : 'Đến ngày'}
        value={end}
        onChange={setEnd}
        placeholder="YYYY-MM-DD"
      />
    </>
  )
}

const range = (r: Row) => date(r.starts) + (r.starts === r.ends ? '' : ' – ' + date(r.ends))
export function FollowCard({ f }: { f: Row }) {
  const { data: d, go } = useApp()
  const a = byId(d.appointments, f.origin)!
  const next = byId(d.appointments, f.next_id)
  const patient = d.me.role === 'patient'
  const archived = a.family_id && !byId(d.personal, a.family_id)
  const free = d.slots.filter(
    (s) =>
      s.doctor === a.doctor &&
      s.enabled &&
      !s.taken &&
      s.day + s.hour > d.day + d.clock &&
      s.day >= f.starts &&
      s.day <= f.ends &&
      !d.appointments.some(
        (b) => ['held', 'confirmed', 'pending'].includes(b.status) && b.day === s.day && b.hour === s.hour,
      ),
  )
  const params = { id: a.doctor, family: a.family_id, followId: a.id, sym: 'Tái khám sau MC-' + a.id }
  return (
    <Card>
      <T color={c.teal} w={700}>
        Tái khám · {range(f)}
      </T>
      <T w={600}>
        {a.patient_name} · BS. {a.doctor_name}
      </T>
      <Muted>
        Lần trước MC-{a.id} · {date(a.day)}
      </Muted>
      {d.me.role === 'admin' && (
        <T>Liên hệ · {byId(d.patients, a.patient)?.phone || 'Chưa có số điện thoại'}</T>
      )}
      {next ? (
        <Menu
          title={'MC-' + next.id + ' · ' + status[next.status]}
          sub={next.hour + ' · ' + date(next.day)}
          icon={CalendarCheck2}
          onPress={() => go('detail', { id: next.id })}
        />
      ) : f.ends < d.day ? (
        <Muted>Đã qua thời gian hẹn lại.</Muted>
      ) : !patient ? (
        <Muted>Chưa đặt lịch</Muted>
      ) : archived ? (
        <Muted>Hồ sơ đã lưu trữ.</Muted>
      ) : !free.length || !byId(d.doctors, a.doctor) ? (
        <Muted>Chưa có giờ trống trong khoảng này. Vui lòng liên hệ quầy.</Muted>
      ) : (
        <>
          <Muted>Giờ trống gợi ý</Muted>
          <View style={[row, { flexWrap: 'wrap' }]}>
            {free.slice(0, 3).map((s) => (
              <Chip key={s.id} onPress={() => go('review', { ...params, day: s.day, slot: s.id })}>
                {s.hour} · {date(s.day).slice(0, 5)}
              </Chip>
            ))}
          </View>
          <Btn onPress={() => go('book', params)}>Đặt tái khám</Btn>
        </>
      )}
    </Card>
  )
}

async function scheduleLocal(id: number, hour: string, start: string, end: string) {
  if (Platform.OS === 'web') return false
  try {
    const n = await import('expo-notifications')
    if (Platform.OS === 'android')
      await n.setNotificationChannelAsync('medication', {
        name: 'Lời nhắc',
        importance: n.AndroidImportance.HIGH,
      })
    if (!(await n.requestPermissionsAsync()).granted) return false
    let count = 0
    for (let day = start; day <= end; day = later(day, 1)) {
      const at = new Date(day + 'T' + hour + ':00+07:00')
      if (at.getTime() <= Date.now()) continue
      await n.scheduleNotificationAsync({
        identifier: 'mc-plan-' + id + '-' + day,
        content: { title: 'MediCare+', body: 'Đến giờ xem lời nhắc của bạn.' },
        trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'medication' },
      })
      count++
    }
    return count > 0
  } catch {
    return false
  }
}
async function stopLocal(id: number) {
  if (Platform.OS === 'web') return
  const n = await import('expo-notifications')
  for (const x of await n.getAllScheduledNotificationsAsync())
    if (x.identifier.startsWith('mc-plan-' + id + '-')) await n.cancelScheduledNotificationAsync(x.identifier)
}

export function ReminderForm() {
  const { data: d, p, run, go, toast } = useApp()
  const [hour, H] = useState('08:00'),
    [start, S] = useState(d.day),
    [end, E] = useState(d.day),
    [saving, B] = useState(false)
  const a = byId(d.appointments, p.id)
  const drug = d.results.find((r) => r.appointment === p.id)?.drugs[p.drug]
  async function save() {
    B(true)
    const result = await run('planReminder', { id: p.id, drug: p.drug, hour, starts: start, ends: end })
    if (result) {
      const ok = await scheduleLocal(result.id, hour, start, end)
      toast(ok ? 'Đã lưu và đặt nhắc trên máy này' : 'Đã lưu trong app. Kiểm tra nhắc trên thiết bị.')
      go('aftercare', { family: a?.family_id }, true)
    }
    B(false)
  }
  return (
    <Page
      title="Nhắc theo đơn thuốc"
      footer={
        <Btn disabled={!drug || saving} onPress={save}>
          Lưu lời nhắc
        </Btn>
      }
    >
      <Card>
        <T w={700}>
          {a?.patient_name} · MC-{p.id}
        </T>
        <T>
          {drug?.name} · {drug?.dose}
        </T>
      </Card>
      <Field label="Giờ nhắc hằng ngày (giờ Việt Nam)" value={hour} onChange={H} placeholder="08:00" />
      <Dates start={start} end={end} setStart={S} setEnd={E} />
      <Muted>Chọn theo đơn của bạn. Nhật ký vẫn sử dụng được khi tắt thông báo.</Muted>
    </Page>
  )
}

export function Aftercare() {
  const { data: d, p, go, run, toast } = useApp()
  const [family, setFamily] = useScreenValue('family', p.family || 0)
  const [mode, setMode] = useScreenValue('mode', 'Hôm nay')
  const waiting = d.follows.filter((f) => !f.next_id && f.ends >= d.day)
  if (d.me.role !== 'patient')
    return (
      <Page title="Tái khám chưa đặt">
        <Section>{waiting.length} đề xuất còn hạn</Section>
        {waiting.map((f) => (
          <FollowCard key={f.origin} f={f} />
        ))}
        {!waiting.length && <Empty>Chưa có lịch cần liên hệ.</Empty>}
      </Page>
    )
  const visits = d.appointments.filter((a) => a.status === 'completed')
  const people = [
    { id: 0, name: 'Bản thân' },
    ...Array.from(
      new Map(
        visits
          .filter((a) => a.family_id)
          .map((a) => [a.family_id, { id: a.family_id, name: a.patient_name }]),
      ).values(),
    ),
  ]
  const mine = visits.filter((a) => (a.family_id || 0) === family)
  const plans = d.plans.filter((r) => byId(mine, r.appointment))
  const drug = (r: Row) => d.results.find((e) => e.appointment === r.appointment)?.drugs[r.drug]
  const logs = d.logs.filter((l) => byId(plans, l.plan))
  const due = plans.filter((r) => r.enabled && r.starts <= d.day && r.ends >= d.day)
  const done = due.filter((r) => logs.some((l) => l.plan === r.id && l.day === d.day))
  const follows = d.follows.filter((f) => byId(mine, f.origin))
  const list = mode === 'Hôm nay' ? due : plans.filter((r) => r.enabled && r.ends >= d.day)
  return (
    <Page title="Việc hôm nay">
      {people.length > 1 && <Chips options={people} value={family} set={setFamily} />}
      <Hero style={{ gap: 6, borderRadius: 22 }}>
        <T color="#B1EADD" w={600}>
          {weekday(d.day)} · {date(d.day)} · {family ? mine[0]?.patient_name : d.me.name}
        </T>
        <T color="white" s={22} w={700}>
          {due.length ? done.length + ' / ' + due.length + ' lời nhắc đã ghi' : 'Hôm nay chưa có lời nhắc'}
        </T>
        {due.length > 0 && (
          <View style={{ backgroundColor: '#ffffff33', height: 6, borderRadius: 6 }}>
            <View
              style={{
                width: `${(100 * done.length) / due.length}%`,
                height: 6,
                borderRadius: 6,
                backgroundColor: '#87EAC5',
              }}
            />
          </View>
        )}
      </Hero>
      <Chips options={['Hôm nay', 'Lịch nhắc', 'Nhật ký']} value={mode} set={setMode} />
      {mode === 'Nhật ký' ? (
        <>
          {logs.map((l) => (
            <Card key={l.plan + l.day}>
              <T w={600}>
                {drug(byId(plans, l.plan)!)?.name} · {l.state === 'taken' ? 'Đã thực hiện' : 'Bỏ qua'}
              </T>
              <Muted>
                {byId(plans, l.plan)?.hour} · {date(l.day)}
              </Muted>
            </Card>
          ))}
          {!logs.length && <Empty>Chưa có ghi nhận.</Empty>}
        </>
      ) : (
        <>
          {list.map((r) => {
            const log = logs.find((l) => l.day === d.day && l.plan === r.id)
            return (
              <Card key={r.id}>
                <T w={700} s={17}>
                  {r.hour} · {drug(r)?.name}
                </T>
                <Muted>
                  {drug(r)?.dose} · MC-{r.appointment}
                </Muted>
                {mode === 'Hôm nay' ? (
                  <View style={[row, { flexWrap: 'wrap' }]}>
                    {['taken', 'skipped'].map((state) => (
                      <Chip
                        key={state}
                        on={log?.state === state}
                        onPress={() =>
                          run('logReminder', { id: r.id, state, day: d.day }, 'Đã cập nhật nhật ký')
                        }
                      >
                        {state === 'taken' ? 'Đã thực hiện' : 'Bỏ qua'}
                      </Chip>
                    ))}
                  </View>
                ) : (
                  <>
                    <Muted>{range(r)}</Muted>
                    <Link
                      color={c.red}
                      onPress={async () => {
                        if (await run('stopReminder', { id: r.id }, 'Đã dừng trong app'))
                          stopLocal(r.id).catch(() => toast('Kiểm tra lại thông báo trên thiết bị.'))
                      }}
                    >
                      Dừng lời nhắc
                    </Link>
                  </>
                )}
              </Card>
            )
          })}
          {mode === 'Lịch nhắc' && !list.length && <Muted>Chọn đơn thuốc bên dưới để thêm lời nhắc.</Muted>}
          {mode === 'Hôm nay' &&
            follows.filter((f) => f.ends >= d.day).map((f) => <FollowCard key={f.origin} f={f} />)}
          <Section>Lời dặn và đơn thuốc</Section>
          {mine.map((a) => {
            const e = d.results.find((r) => r.appointment === a.id)
            return (
              e && (
                <Card key={a.id}>
                  <Menu
                    title={'BS. ' + a.doctor_name}
                    sub={date(a.day) + ' · MC-' + a.id}
                    icon={ClipboardList}
                    onPress={() => go('result', { id: a.id })}
                  />
                  <T lines={3}>{e.notes}</T>
                  {!!e.follow_up && <Muted>{e.follow_up}</Muted>}
                  {!!e.drugs.length && (
                    <Btn icon={Drug} kind="light" onPress={() => go('rx', { id: a.id })}>
                      Nhắc theo đơn
                    </Btn>
                  )}
                </Card>
              )
            )
          })}
          {!mine.length && <Empty>Kết quả sẽ hiện sau khi bác sĩ hoàn tất khám.</Empty>}
        </>
      )}
    </Page>
  )
}
