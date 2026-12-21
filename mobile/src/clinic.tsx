import { Dates } from './aftercare'
import { canComplete } from './schedule'
import React, { useState, useRef, useEffect } from 'react'
import { View, ScrollView, Platform } from 'react-native'
import * as DocumentPicker from 'expo-document-picker'
import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import {
  Sparkles,
  Send,
  Video,
  Paperclip,
  MessageCircle,
  UserRound,
  Stethoscope,
  Plus,
  Trash2,
  Pill as Drug,
  FileText,
  CalendarDays,
} from 'lucide-react-native'
import {
  useApp,
  Row,
  Avatar,
  Visit,
  Section,
  Page,
  Muted,
  Btn,
  Card,
  Menu,
  Chips,
  Empty,
  Chip,
  SearchBox,
  Hit,
  Link,
  IconBtn,
  T,
  KV,
  Field,
  Hero,
  Pill,
  c,
  row,
  flex,
  date,
  match,
  byId,
} from './ui'
import { Call } from './video'
async function choose() {
  const r = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/jpeg', 'image/png'],
    copyToCacheDirectory: true,
  })
  if (r.canceled) return
  const a = r.assets[0]
  if (!a.size || a.size > 2000000) throw Error('Chỉ chọn tệp dưới 2 MB.')
  return {
    name: a.name,
    data:
      Platform.OS === 'web'
        ? await new Promise<string>((ok, fail) => {
            const reader = new FileReader()
            reader.onload = () => ok(String(reader.result).split(',')[1])
            reader.onerror = fail
            reader.readAsDataURL(a.file!)
          })
        : await new File(a.uri).base64(),
  }
}
export async function download(name: string, data: string, mime: string) {
  if (Platform.OS === 'web') {
    const a = document.createElement('a')
    a.href = 'data:' + mime + ';base64,' + data
    a.download = name
    a.click()
  } else {
    const file = new File(Paths.cache, name.replace(/[^\w.-]/g, '_'))
    file.write(data, { encoding: 'base64' })
    await Sharing.shareAsync(file.uri, { mimeType: mime })
  }
}
function Chat() {
  const { data: d, run, p, go, toast } = useApp()
  const [text, set] = useState(''),
    [file, F] = useState<Row>(),
    ref = useRef<ScrollView>(null)
  const doc = d.me.role === 'doctor'
  const other = byId(doc ? [...d.contacts, ...d.patients] : d.doctors, p.id)
  const messages = d.messages.filter((x) => x.sender === p.id || x.recipient === p.id)
  async function send() {
    if (await run('message', { id: p.id, content: text, file })) {
      set('')
      F(undefined)
    }
  }
  useEffect(() => {
    const timer = setTimeout(() => ref.current?.scrollToEnd({ animated: false }), 230)
    return () => clearTimeout(timer)
  }, [messages.length])
  return (
    <Page
      title={(doc ? '' : 'BS. ') + (other?.name || 'Tư vấn')}
      scrollRef={ref}
      action={
        <IconBtn
          label="Gọi video"
          icon={Video}
          onPress={() => (messages.length ? go('video', p) : toast('Gửi tin nhắn đầu tiên trước khi gọi.'))}
        />
      }
      footer={
        <>
          {file && <Link onPress={() => F(undefined)}>× {file.name}</Link>}
          <View style={row}>
            <IconBtn
              label="Đính kèm"
              icon={Paperclip}
              onPress={async () => {
                try {
                  F(await choose())
                } catch {
                  toast('Chọn ảnh hoặc PDF nhỏ hơn 2 MB.')
                }
              }}
            />
            <View style={flex}>
              <Field value={text} onChange={set} placeholder="Nhập tin nhắn…" />
            </View>
            <IconBtn
              label="Gửi"
              icon={Send}
              bg={c.blue}
              tone="white"
              onPress={() => {
                if (text.trim() || file) send()
              }}
            />
          </View>
        </>
      }
    >
      <Muted center s={12}>
        Hội thoại riêng · Dữ liệu thử nghiệm
      </Muted>
      {messages.map((x) => {
        const me = x.sender === d.me.id
        return (
          <View key={x.id} style={{ maxWidth: '86%', alignSelf: me ? 'flex-end' : 'flex-start', gap: 5 }}>
            <View
              style={{
                padding: 14,
                backgroundColor: me ? c.blue : 'white',
                borderRadius: 19,
                borderBottomRightRadius: me ? 4 : 19,
                borderBottomLeftRadius: me ? 19 : 4,
                gap: 6,
              }}
            >
              {!!x.filename && (
                <Link
                  color={me ? 'white' : c.blue}
                  onPress={async () => {
                    const f = await run('file', { id: x.id })
                    if (f)
                      try {
                        await download(f.name, f.data, 'application/octet-stream')
                      } catch {
                        toast('Không thể mở tệp.')
                      }
                  }}
                >
                  ↗ {x.filename}
                </Link>
              )}
              {!!x.content && <T color={me ? 'white' : c.ink}>{x.content}</T>}
            </View>
            <Muted s={11}>
              {new Date(x.created).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
            </Muted>
          </View>
        )
      })}
    </Page>
  )
}
export function Clinic() {
  const { data: d, screen: s, p, go, tab, back, run, toast } = useApp()
  const doc = d.me.role === 'doctor'
  const [q, Q] = useState(''),
    [filter, F] = useState('Tất cả'),
    [selected, S] = useState(p.id || 0),
    [summary, U] = useState<Row>()
  const [diagnosis, D] = useState(p.diagnosis || ''),
    [notes, N] = useState(p.notes || ''),
    [starts, setStart] = useState(p.starts || ''),
    [ends, setEnd] = useState(p.ends || ''),
    [follow, H] = useState(p.follow || ''),
    [drugs, G] = useState<Row[]>(p.drugs || []),
    [drug, A] = useState(''),
    [dose, B] = useState('')
  const [lab, Lab] = useState(p.lab || '')
  const exam = { starts, ends, lab, diagnosis, notes, follow, drugs, id: p.id }
  const visits = d.appointments.filter((x) => ['confirmed', 'completed'].includes(x.status))
  if (s === 'chat') return <Chat />
  if (s === 'video') return <Call />
  if (s === 'consult') {
    const list = doc ? [...d.contacts, ...d.patients.filter((x) => !byId(d.contacts, x.id))] : d.doctors
    return (
      <Page root title={doc ? 'Tư vấn sức khỏe' : 'Tư vấn trực tuyến'}>
        {doc ? (
          <Hit onPress={() => go('ai')}>
            <Hero style={{ borderRadius: 21, paddingTop: 20, paddingBottom: 20 }}>
              <View style={row}>
                <Sparkles color="#8FEBDD" />
                <T color="white" s={17} w={700}>
                  Trợ lý AI MediCare+
                </T>
              </View>
              <T color="#DCEDFA">Tóm tắt hồ sơ và soạn nháp từ ghi chú của bạn.</T>
            </Hero>
          </Hit>
        ) : (
          <Muted>Chọn bác sĩ để nhắn tin và gọi video.</Muted>
        )}
        <SearchBox value={q} set={Q} placeholder={doc ? 'Tìm bệnh nhân' : 'Tên bác sĩ, chuyên khoa'} />
        <Section>{doc ? 'Bệnh nhân cần tư vấn' : 'Bác sĩ tư vấn'}</Section>
        {list
          .filter((x) => match([x.name, x.specialty_name || ''], q))
          .map((x) => {
            const last = d.messages.filter((m) => m.sender === x.id || m.recipient === x.id).at(-1)
            return (
              <Card key={x.id} onPress={() => go('chat', { id: x.id })} style={row}>
                <Avatar name={x.name} photo={x.photo} />
                <View style={flex}>
                  <T w={700}>
                    {doc ? '' : 'BS. '}
                    {x.name}
                  </T>
                  <Muted lines={2}>
                    {last?.content || last?.filename || x.specialty_name || 'Mở cuộc trò chuyện'}
                  </Muted>
                </View>
                <MessageCircle color={c.blue} size={20} />
              </Card>
            )
          })}
      </Page>
    )
  }
  const dependents = [
    ...new Map(
      visits
        .filter((v) => v.family_id)
        .map((v) => [
          v.family_id,
          {
            family: v.family_id,
            id: v.patient,
            name: v.patient_name,
            phone: 'Người thân',
            active: true,
            info: {} as Row,
          },
        ]),
    ).values(),
  ]
  const profiles: Row[] = doc ? [...d.patients, ...dependents] : d.patients
  if (s === 'patients')
    return (
      <Page root title={doc ? 'Bệnh nhân của tôi' : 'Bệnh nhân'}>
        <SearchBox value={q} set={Q} placeholder="Tên, số điện thoại, mã hồ sơ" />
        <Chips
          options={doc ? ['Tất cả', 'Đang khám', 'Đã khám'] : ['Tất cả', 'Hoạt động', 'Bị khóa']}
          value={filter}
          set={F}
        />
        {profiles
          .filter(
            (x) =>
              match([x.name, x.phone, 'HS-' + x.id], q) &&
              (filter === 'Tất cả' ||
                (doc
                  ? visits.some(
                      (v) =>
                        v.patient === x.id &&
                        (v.family_id || 0) === (x.family || 0) &&
                        v.status === (filter === 'Đang khám' ? 'confirmed' : 'completed'),
                    )
                  : x.active === (filter === 'Hoạt động'))),
          )
          .map((x) => (
            <Card
              key={x.id + '-' + x.family}
              onPress={() => go('patient', { id: x.id, family: x.family })}
              style={row}
            >
              <Avatar name={x.name} />
              <View style={flex}>
                <T w={700}>{x.name}</T>
                <Muted>
                  {x.family ? 'GD-' + x.family : 'HS-' + x.id} · {x.phone}
                </Muted>
              </View>
              {!x.active && <Pill color={c.red}>Bị khóa</Pill>}
            </Card>
          ))}
        {!profiles.length && <Empty>Chưa có bệnh nhân.</Empty>}
      </Page>
    )
  if (s === 'patient') {
    const x = profiles.find((x) => x.id === p.id && (x.family || 0) === (p.family || 0))
    if (!x)
      return (
        <Page title="Hồ sơ">
          <Empty>Không thể mở hồ sơ.</Empty>
        </Page>
      )
    return (
      <Page title="Hồ sơ bệnh nhân">
        <Card style={row}>
          <Avatar name={x.name} size={62} />
          <View style={flex}>
            <T s={17} w={700}>
              {x.name}
            </T>
            <Muted>
              {x.family ? 'GD-' + x.family : 'HS-' + x.id} · {x.phone}
            </Muted>
          </View>
        </Card>
        {doc && x.family ? (
          <Muted>Hồ sơ người thân. Lịch sử bên dưới chỉ gồm các lần khám của {x.name}.</Muted>
        ) : doc ? (
          <>
            <Card>
              <KV k="Ngày sinh" v={x.info.dob} />
              <KV k="Tiền sử" v={x.info.history} />
              <KV k="Dị ứng" v={x.info.allergy} />
            </Card>
            <Btn kind="light" icon={MessageCircle} onPress={() => go('chat', { id: x.id })}>
              Nhắn tin
            </Btn>
          </>
        ) : (
          <>
            <Btn
              icon={CalendarDays}
              disabled={!x.active}
              onPress={() => go('specialties', { patient: x.id })}
            >
              Đặt lịch hẹn
            </Btn>
            {d.me.info.level !== 'Lễ tân' && (
              <Btn
                kind={x.active ? 'danger' : 'light'}
                onPress={() => run('lock', { id: x.id }, 'Đã cập nhật tài khoản')}
              >
                {x.active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
              </Btn>
            )}
          </>
        )}
        <Section>Lịch sử khám</Section>
        {d.appointments
          .filter(
            (a) =>
              a.patient === x.id &&
              (!doc || (a.family_id || 0) === (x.family || 0)) &&
              !['expired', 'held'].includes(a.status),
          )
          .map((a) => (
            <Visit key={a.id} a={a} />
          ))}
      </Page>
    )
  }
  if (s === 'ai') {
    const a = byId(visits, selected)
    return (
      <Page title="Trợ lý AI MediCare+">
        <Card>
          <View style={row}>
            <Sparkles size={27} color={c.teal} />
            <T s={17} w={700}>
              Tóm tắt trước khám
            </T>
          </View>
          <Muted>
            Trích câu quan trọng từ lý do khám và tối đa ba lần khám gần nhất do bạn phụ trách. Không gửi dữ
            liệu ra ngoài.
          </Muted>
        </Card>
        {p.id && a ? (
          <Card>
            <T w={600} s={17}>
              {a.patient_name}
            </T>
            <Muted>
              MC-{a.id} · {a.hour} · {date(a.day)}
            </Muted>
          </Card>
        ) : (
          <>
            <Section>Chọn lịch</Section>
            <SearchBox value={q} set={Q} placeholder="Tên người khám, mã lịch" />
            {visits
              .filter((v) => match([v.patient_name, 'MC-' + v.id], q))
              .map((v) => (
                <Hit
                  key={v.id}
                  onPress={() => {
                    S(v.id)
                    U(undefined)
                  }}
                  style={{
                    padding: 14,
                    gap: 4,
                    borderRadius: 14,
                    backgroundColor: v.id === selected ? c.light : 'white',
                  }}
                >
                  <T w={600}>
                    {v.patient_name}
                    {v.id === selected ? '  ✓' : ''}
                  </T>
                  <Muted>
                    {v.hour} · {date(v.day)} · MC-{v.id}
                  </Muted>
                </Hit>
              ))}
          </>
        )}
        <Btn disabled={!a} onPress={async () => U(await run('summary', { id: selected }))}>
          Tóm tắt hồ sơ
        </Btn>
        {summary && (
          <Card>
            <Pill>Bản nháp · TextRank</Pill>
            <T>{summary.summary}</T>
            <Muted>Nguồn · Lý do khám MC-{selected}</Muted>
            {summary.sources.map((id: number) => (
              <Link key={id} onPress={() => go('result', { id })}>
                Mở kết quả MC-{id}
              </Link>
            ))}
          </Card>
        )}
        {a && canComplete(a, d) && (
          <Btn kind="light" onPress={() => go('exam', { id: selected })}>
            Viết ghi chú sau khám
          </Btn>
        )}
      </Page>
    )
  }
  const a = byId(visits, p.id)
  if (!a || !canComplete(a, d))
    return (
      <Page title="Khám bệnh">
        <Empty>Lịch khám chưa đủ điều kiện.</Empty>
      </Page>
    )
  if (s === 'drugs')
    return (
      <Page
        title="Kê đơn thuốc"
        footer={
          <Btn disabled={!!(drug || dose)} onPress={() => go('exam', exam, true)}>
            Lưu đơn thuốc
          </Btn>
        }
      >
        <T w={700} s={17}>
          {a.patient_name}
        </T>
        {drugs.map((x, i) => (
          <Card key={i}>
            <Menu
              icon={Drug}
              title={x.name}
              sub={x.dose}
              end={
                <IconBtn icon={Trash2} label="Xóa thuốc" onPress={() => G(drugs.filter((_, k) => k !== i))} />
              }
            />
          </Card>
        ))}
        <Card>
          <Field label="Tên thuốc" value={drug} onChange={A} />
          <Field label="Cách dùng do bác sĩ chỉ định" value={dose} onChange={B} multi />
          <Btn
            kind="light"
            disabled={!drug.trim() || !dose.trim()}
            icon={Plus}
            onPress={() => {
              G([...drugs, { name: drug, dose }])
              A('')
              B('')
            }}
          >
            Thêm vào đơn
          </Btn>
        </Card>
      </Page>
    )
  return (
    <Page
      title="Hoàn tất khám"
      footer={
        <Btn
          disabled={!notes.trim() || !diagnosis.trim()}
          onPress={async () => {
            if (await run('complete', exam, 'Đã phát hành kết quả')) tab('visits', { filter: 'completed' })
          }}
        >
          Ký xác nhận và hoàn tất khám
        </Btn>
      }
    >
      <Card>
        <KV k="Bệnh nhân" v={a.patient_name} />
        <KV k="Lý do" v={a.symptoms} />
      </Card>
      <Field label="Chẩn đoán" value={diagnosis} onChange={D} />
      <Field label="Kết luận và hướng dẫn" value={notes} onChange={N} multi />
      <Btn
        kind="light"
        disabled={!notes.trim()}
        icon={Sparkles}
        onPress={async () => U(await run('summary', { id: p.id, mode: 'draft', notes }))}
      >
        Rút gọn lời dặn
      </Btn>
      {summary && (
        <Card>
          <Muted>Bản nháp, cần bác sĩ kiểm tra</Muted>
          <T>{summary.summary}</T>
          <Link
            onPress={() => {
              N(summary.summary)
              U(undefined)
            }}
          >
            Sử dụng bản nháp
          </Link>
        </Card>
      )}
      <Card>
        <Menu
          title="Đơn thuốc"
          icon={Drug}
          sub={drugs.length + ' loại thuốc'}
          onPress={() => go('drugs', exam, true)}
        />
      </Card>
      <Field label="Kết quả xét nghiệm (nếu có)" value={lab} onChange={Lab} multi />
      <Card>
        <Section>Hẹn tái khám · tùy chọn</Section>
        <Dates optional start={starts} end={ends} setStart={setStart} setEnd={setEnd} />
        <Field label="Ghi chú tái khám" value={follow} onChange={H} placeholder="Lời dặn thêm" />
      </Card>
    </Page>
  )
}
