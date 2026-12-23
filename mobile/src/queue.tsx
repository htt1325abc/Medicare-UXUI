import React, { useState } from 'react'
import { View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, { Path } from 'react-native-svg'
import {
  ArrowRight,
  Clock3,
  DoorOpen,
  Megaphone,
  QrCode,
  UserCheck,
  Stethoscope,
  CheckCircle2,
} from 'lucide-react-native'
import {
  useApp,
  useScreenValue,
  Row,
  Card,
  Page,
  T,
  Muted,
  Btn,
  Section,
  Empty,
  Pill,
  c,
  row,
  flex,
  byId,
  date,
  Chips,
  SearchBox,
  match,
  Hit,
  Field,
  Link,
} from './ui'
import { arrivalDelta } from './schedule'

const mint = '#A5F2D1'
const labels: Record<string, string> = {
  waiting: 'Chờ khám',
  called: 'Đã gọi',
  skipped: 'Tạm bỏ lượt',
  in_progress: 'Đang khám',
  done: 'Đã khám',
  no_show: 'Đã ghi vắng',
  withdrawn: 'Đã thu hồi',
}
const reasons: Record<string, string> = {
  withdraw: 'Thu hồi tiếp nhận',
  no_show: 'Xác nhận vắng',
  restore: 'Tiếp nhận lại',
}
const time = (iso: string) => new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(11, 16)

export function QueueTicket({ a, compact = false }: { a: Row; compact?: boolean }) {
  const { data: d, go, screen } = useApp()
  const q = d.queue.find((x) => x.appointment === a.id)
  const room = byId(d.rooms, a.room_id)
  const called = q?.state === 'called'
  const ticket = q?.ticket && !['withdrawn', 'no_show'].includes(q.state)
  const title =
    a.status === 'completed'
      ? 'Đã có kết quả khám'
      : called
        ? 'Mời vào phòng ' + q.room_code
        : q?.state === 'waiting'
          ? q.ahead
            ? 'Còn ' + q.ahead + ' lượt trước bạn'
            : 'Bạn đang đầu hàng chờ'
          : q?.state === 'done'
            ? 'Đã có kết quả khám'
            : q
              ? labels[q.state]
              : 'Đưa mã lịch tại quầy'
  const hint: Record<string, string> = {
    waiting: 'Vui lòng chờ gần phòng khám. Phiếu tự cập nhật khi bác sĩ gọi.',
    called: 'Đưa phiếu này cho nhân viên tại cửa phòng.',
    skipped: 'Liên hệ nhân viên để trở lại hàng chờ.',
    in_progress: 'Kết quả sẽ có trong Hồ sơ sau khi bác sĩ hoàn tất.',
    done: 'Mở kết quả để xem lời dặn của bác sĩ.',
    no_show: 'Nếu đã đến nơi, hãy liên hệ quầy để kiểm tra lại.',
    withdrawn: 'Hãy đối chiếu lại mã lịch với nhân viên tiếp nhận.',
  }
  return (
    <LinearGradient
      colors={called ? ['#00655C', '#00766D'] : ['#0D3344', '#064F52']}
      style={{ borderRadius: 23, overflow: 'hidden' }}
    >
      <View pointerEvents="none" style={{ position: 'absolute', right: -30, top: -32 }}>
        <Svg width={174} height={165} viewBox="0 0 174 165">
          {Array.from({ length: 24 }, (_, i) => (
            <Path
              key={i}
              d={'M' + i * 7 + ' 0 C 50 90 145 ' + i * 4 + ' 176 ' + (i * 6 + 40)}
              fill="none"
              stroke={mint}
              opacity={0.19}
              strokeWidth={0.85}
            />
          ))}
        </Svg>
      </View>
      <View style={{ padding: 20, gap: 6 }}>
        <T w={700} s={12} color={mint} style={{ letterSpacing: 1.2 }}>
          {ticket ? 'SỐ THỨ TỰ' : 'MÃ LỊCH HẸN'} · {a.hour}
        </T>
        <T s={ticket ? 46 : 36} w={800} color="white">
          {ticket ? q.ticket : 'MC-' + a.id}
        </T>
        <T accessibilityLiveRegion="polite" w={700} color={mint} s={20}>
          {title}
        </T>
        <T color="#E0F4EF" s={14}>
          {hint[a.status === 'completed' ? 'done' : q?.state] ||
            'Nhân viên xác nhận bạn đã đến từ 30 phút trước giờ hẹn.'}
        </T>
      </View>
      <View
        style={{ borderTopColor: '#89B9B7', borderTopWidth: 1, borderStyle: 'dashed', marginHorizontal: 18 }}
      />
      <View style={{ paddingHorizontal: 20, paddingVertical: 15, gap: 4 }}>
        <T color="white" w={600}>
          {a.patient_name}
          {ticket ? ' · MC-' + a.id : ''}
        </T>
        <T color="#D0F6F1" s={13}>
          {room?.name} · BS. {a.doctor_name}
        </T>
        {d.me.role === 'patient' &&
          a.status === 'confirmed' &&
          a.day === d.day &&
          arrivalDelta(a, d) >= -30 &&
          (!q || q.state === 'withdrawn') && (
            <Btn small kind="white" icon={QrCode} onPress={() => go('arrival', { id: a.id })}>
              Mã tiếp nhận QR
            </Btn>
          )}
        {compact && (
          <Hit
            style={[row, { minHeight: 46 }]}
            onPress={() =>
              screen === 'home'
                ? go('queue')
                : go(a.status === 'completed' ? 'result' : 'detail', { id: a.id })
            }
          >
            <T color={mint} w={700} style={flex}>
              {screen === 'home'
                ? 'Xem phiếu khám'
                : a.status === 'completed'
                  ? 'Xem kết quả'
                  : 'Xem chi tiết lịch'}
            </T>
            <ArrowRight size={18} color={mint} />
          </Hit>
        )}
      </View>
    </LinearGradient>
  )
}

function StaffVisit({ a, busyRoom }: { a: Row; busyRoom: boolean }) {
  const { data: d, run, go } = useApp()
  const q = d.queue.find((x) => x.appointment === a.id)
  const [confirm, setConfirm] = useState(''),
    [reason, setReason] = useState('')
  const admin = d.me.role === 'admin'
  const room = byId(d.rooms, a.room_id)
  const elapsed = arrivalDelta(a, d)
  const state = a.status === 'completed' ? 'done' : q?.state || 'absent'
  const absent = ['absent', 'withdrawn'].includes(state)
  const canCall = !admin && state === 'waiting' && elapsed >= 0 && !busyRoom && !q?.ahead
  const issue = async (action: string) => {
    const result = await run('queueAction', {
      id: a.id,
      action,
      version: a.queue_version || 0,
      key: [a.id, a.queue_version || 0, action].join('-'),
      reason,
    })
    if (!result) return
    setConfirm('')
    setReason('')
    if (action === 'start') go('exam', { id: a.id })
  }
  const prompt = (action: string) => {
    setConfirm(action)
    setReason('')
  }
  const highlight = canCall || ['called', 'in_progress'].includes(state)
  return (
    <Card style={{ gap: 10, borderColor: highlight ? '#75C5B9' : c.line }}>
      <View style={[row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
        <T s={15} w={700} color={c.blue}>
          {q?.ticket && state !== 'withdrawn' ? q.ticket + '  ·  ' : ''}
          {a.hour}
        </T>
        <Pill
          color={absent || state === 'skipped' ? c.orange : c.teal}
          bg={absent || state === 'skipped' ? '#FFF2DB' : c.light}
        >
          {absent ? (elapsed >= 15 ? 'Quá giờ · Chưa đến' : 'Chưa đến') : labels[state]}
        </Pill>
      </View>
      <Hit onPress={() => go('detail', { id: a.id })} style={{ gap: 4 }}>
        <View style={row}>
          <T w={700} s={18} style={flex}>
            {a.patient_name}
          </T>
          <ArrowRight size={17} color={c.teal} />
        </View>
        <Muted>
          MC-{a.id} · {room?.name}
          {admin ? ' · BS. ' + a.doctor_name : ''}
        </Muted>
        {q?.arrived && state !== 'withdrawn' && (
          <Muted>
            Đến {time(q.arrived)}
            {q.called ? '   ·   Gọi ' + time(q.called) : ''}
            {q.started ? '   ·   Khám ' + time(q.started) : ''}
          </Muted>
        )}
        {!admin && a.symptoms && (
          <T s={14} lines={2}>
            {a.symptoms}
          </T>
        )}
      </Hit>
      {admin ? (
        <>
          {absent &&
            (elapsed >= -30 ? (
              <Btn small icon={UserCheck} onPress={() => issue('checkin')}>
                Xác nhận đã đến
              </Btn>
            ) : (
              <Muted>Tiếp nhận từ 30 phút trước giờ hẹn.</Muted>
            ))}
          {state === 'waiting' && !q?.called && (
            <Link onPress={() => prompt('withdraw')}>Thu hồi tiếp nhận</Link>
          )}
          {(absent || state === 'skipped') && elapsed >= 15 && (
            <Link color={c.red} onPress={() => prompt('no_show')}>
              Ghi vắng
            </Link>
          )}
          {state === 'no_show' && (
            <Btn small kind="light" onPress={() => prompt('restore')}>
              Tiếp nhận lại
            </Btn>
          )}
          {confirm && (
            <View style={{ gap: 10 }}>
              <Field label={'Lý do · ' + reasons[confirm]} value={reason} onChange={setReason} />
              <Btn
                small
                kind={confirm === 'restore' ? 'primary' : 'danger'}
                disabled={!reason.trim()}
                onPress={() => issue(confirm)}
              >
                {reasons[confirm]}
              </Btn>
              <Link onPress={() => setConfirm('')}>Đóng</Link>
            </View>
          )}
        </>
      ) : (
        <>
          {canCall && (
            <Btn icon={Megaphone} onPress={() => issue('call')}>
              Gọi {q?.ticket}
            </Btn>
          )}
          {state === 'waiting' && !canCall && (
            <Muted>
              {elapsed < 0
                ? 'Có thể gọi từ ' + a.hour
                : busyRoom
                  ? 'Chờ kết thúc lượt hiện tại'
                  : 'Còn ' + q?.ahead + ' lượt trước'}
            </Muted>
          )}
          {state === 'called' && a.day !== d.day && (
            <Btn onPress={() => issue('skip')}>Đóng lượt gọi hôm trước</Btn>
          )}
          {state === 'called' && a.day === d.day && (
            <>
              <Btn icon={Stethoscope} onPress={() => issue('start')}>
                Bắt đầu khám
              </Btn>
              <View style={row}>
                <Btn small style={flex} kind="light" onPress={() => issue('repeat')}>
                  Gọi lại
                </Btn>
                <Btn small style={flex} kind="light" onPress={() => issue('skip')}>
                  Tạm bỏ lượt
                </Btn>
              </View>
            </>
          )}
          {state === 'skipped' && a.day === d.day && (
            <Btn kind="light" onPress={() => issue('requeue')}>
              Đưa lại vào hàng
            </Btn>
          )}
          {state === 'in_progress' && (
            <Btn icon={Stethoscope} onPress={() => go('exam', { id: a.id })}>
              Tiếp tục khám
            </Btn>
          )}
          {state === 'done' && (
            <Btn kind="light" icon={CheckCircle2} onPress={() => go('result', { id: a.id })}>
              Xem kết quả
            </Btn>
          )}
        </>
      )}
    </Card>
  )
}
const priority = ['in_progress', 'called', 'waiting', 'skipped', 'absent', 'withdrawn', 'no_show', 'done']
export function Queue() {
  const { data: d, p, go, run } = useApp()
  const admin = d.me.role === 'admin'
  const [room, selectRoom] = useScreenValue('room', 0)
  const [search, setSearch] = useScreenValue('search', p.id ? 'MC-' + p.id : '')
  const [group, select] = useScreenValue('group', (admin && !p.arrived) || p.id ? 'Tất cả' : 'Đã đến')
  const today = d.appointments.filter(
    (a) =>
      !a.affected &&
      (a.day === d.day || ['called', 'in_progress'].includes(a.queue_state)) &&
      ['confirmed', 'completed'].includes(a.status),
  )
  if (d.me.role === 'patient')
    return (
      <Page title="Phiếu khám hôm nay">
        {today.length ? (
          today.map((a) => <QueueTicket key={a.id} a={a} compact />)
        ) : (
          <Empty action="Lịch hẹn của tôi" onPress={() => go('visits')}>
            Hôm nay chưa có lịch được xác nhận.
          </Empty>
        )}
      </Page>
    )
  const rooms = d.rooms.filter((r) => admin || r.doctor === d.me.id)
  const visits = today.filter((a) => !room || a.room_id === room)
  const rows = d.queue.filter((q) => !room || q.room === room)
  const occupied = d.queue.filter((q) => ['in_progress', 'called'].includes(q.state))
  const started = rows.filter((q) => q.started && q.arrived)
  const avg = started.length
    ? Math.round(
        started.reduce((sum, q) => sum + Date.parse(q.started) - Date.parse(q.arrived), 0) /
          60000 /
          started.length,
      )
    : null
  const state = (a: Row) => (a.status === 'completed' ? 'done' : a.queue_state || 'absent')
  const groupOf = (a: Row) =>
    ['absent', 'withdrawn'].includes(state(a))
      ? 'Chưa đến'
      : state(a) === 'done'
        ? 'Đã khám'
        : state(a) === 'no_show'
          ? 'Vắng'
          : 'Đã đến'
  const list = visits
    .filter(
      (a) =>
        (group === 'Tất cả' || groupOf(a) === group) &&
        (/^mc-\d+$/i.test(search.trim())
          ? 'MC-' + a.id === search.trim().toUpperCase()
          : match(['MC-' + a.id, a.patient_name, a.doctor_name], search)),
    )
    .sort((a, b) => priority.indexOf(state(a)) - priority.indexOf(state(b)) || a.hour.localeCompare(b.hour))
  return (
    <Page title={admin ? 'Tiếp nhận hôm nay' : 'Hàng chờ hôm nay'}>
      <View style={{ borderRadius: 20, backgroundColor: c.navy, padding: 18, gap: 14 }}>
        <View style={row}>
          <DoorOpen size={20} color={mint} />
          <T color={mint} w={600} style={flex}>
            {byId(rooms, room)?.name || (admin ? 'Tất cả phòng' : rooms[0]?.name)}
          </T>
          <T color="white" s={13}>
            {d.clock} · {date(d.day).slice(0, 5)}
          </T>
        </View>
        <View style={row}>
          {['waiting', 'called', 'in_progress'].map((s) => (
            <View key={s} style={flex}>
              <T color="white" s={27} w={700}>
                {rows.filter((q) => q.state === s).length}
              </T>
              <Muted color="#D0F6F1">{labels[s]}</Muted>
            </View>
          ))}
        </View>
        {avg !== null && (
          <View style={row}>
            <Clock3 size={15} color={mint} />
            <Muted style={flex} color="#D0F6F1">
              Chờ trung bình {avg} phút · {started.length} lượt
            </Muted>
          </View>
        )}
      </View>
      {admin && (
        <Btn icon={QrCode} onPress={() => go('scan')}>
          Quét hoặc nhập mã
        </Btn>
      )}
      {admin && (
        <Chips
          value={room}
          set={selectRoom}
          options={[
            { id: 0, name: 'Tất cả phòng' },
            ...rooms.map((r) => ({
              id: r.id,
              name: r.code + (occupied.some((q) => q.room === r.id) ? ' · Bận' : ' · Trống'),
            })),
          ]}
        />
      )}
      <SearchBox
        value={search}
        set={setSearch}
        placeholder={admin ? 'Mã MC, tên bệnh nhân, bác sĩ' : 'Mã lịch hoặc tên bệnh nhân'}
      />
      <Chips value={group} set={select} options={['Tất cả', 'Đã đến', 'Chưa đến', 'Vắng', 'Đã khám']} />
      <Section
        action={search || room || group !== 'Tất cả' ? 'Bỏ lọc' : ''}
        onPress={() => {
          setSearch('')
          selectRoom(0)
          select('Tất cả')
        }}
      >
        {list.length} {group === 'Đã đến' ? 'lượt đã đến' : 'lịch khám'}
      </Section>
      {!list.length &&
        (group === 'Đã đến' && !search ? (
          <Empty action="Xem tất cả lịch hôm nay" onPress={() => select('Tất cả')}>
            Chưa có bệnh nhân nào đang chờ hoặc đang khám.
          </Empty>
        ) : (
          <Empty>Chưa có lịch phù hợp trong ngày.</Empty>
        ))}
      {list.map((a) => (
        <StaffVisit
          key={a.id + '-' + state(a)}
          a={a}
          busyRoom={occupied.some((q) => q.room === a.room_id || q.doctor === a.doctor)}
        />
      ))}
      {d.localSamples && (
        <Card>
          <Muted>
            Dữ liệu thử · Dùng tài khoản bệnh nhân mẫu và BS. Nguyễn Văn Minh. Lịch được lưu vào{' '}
            {d.team ? 'dữ liệu chung của nhóm' : 'cơ sở dữ liệu cục bộ'}.
          </Muted>
          <Btn
            kind="light"
            small
            onPress={async () => {
              const a = await run('sampleVisit', {})
              if (a) {
                selectRoom(0)
                select('Tất cả')
                setSearch('MC-' + a.id)
              }
            }}
          >
            Tạo hoặc mở lịch mẫu giờ này
          </Btn>
        </Card>
      )}
    </Page>
  )
}
