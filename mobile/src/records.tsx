import React, { useState, useEffect, useRef } from 'react'
import { View, TextInput } from 'react-native'
import {
  CalendarDays,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  Pill as Drug,
  Sparkles,
  Trash2,
} from 'lucide-react-native'
import {
  useApp,
  Row,
  byId,
  Btn,
  Card,
  Empty,
  Field,
  IconBtn,
  KV,
  Link,
  Menu,
  Muted,
  Page,
  Pill,
  Section,
  T,
  c,
  date,
  later,
  useScreenValue,
} from './ui'
import { Dates } from './aftercare'
import { canComplete } from './schedule'

const time = (t: string) => new Date(Date.parse(t) + 7 * 3600000).toISOString().slice(11, 19)
const fields: Record<string, string> = {
  diagnosis: 'Chẩn đoán',
  symptoms: 'Lý do khám',
  notes: 'Kết luận và hướng dẫn',
  draft: 'Bản đang soạn',
}
export function Quotes({ summary, insert }: { summary: Row; insert?: (sentence: string) => void }) {
  const { data: d, go } = useApp()
  const [open, O] = useState(-1)
  return (
    <>
      <Pill>TextRank · bác sĩ duyệt từng câu</Pill>
      {!summary.quotes.length && <Muted>Chưa có nguồn phù hợp. Bạn vẫn có thể soạn tay.</Muted>}
      {summary.quotes.map((q: Row, i: number) => {
        const a = byId(d.appointments, q.id)
        const e = d.results.find((r) => r.appointment === q.id)
        return (
          <Card key={i}>
            <T>{q.sentence}</T>
            <Link onPress={() => O(open === i ? -1 : i)}>
              MC-{q.id} · {fields[q.field]}
            </Link>
            {open === i && (
              <>
                <Muted>
                  {a?.patient_name} · {date(a?.day)} · Đoạn gốc
                </Muted>
                <T>{q.field === 'symptoms' ? a?.symptoms : e?.[q.field]}</T>
                {!insert && (
                  <Link onPress={() => go(q.field === 'symptoms' ? 'detail' : 'result', { id: q.id })}>
                    Mở lần khám MC-{q.id}
                  </Link>
                )}
              </>
            )}
            {insert && (
              <Btn kind="light" small onPress={() => insert(q.sentence)}>
                Thêm câu vào nháp
              </Btn>
            )}
          </Card>
        )
      })}
    </>
  )
}

const blank = {
  diagnosis: '',
  notes: '',
  lab: '',
  follow: '',
  starts: '',
  ends: '',
  due: '',
  drugs: [] as Row[],
  drug: '',
  dose: '',
}
export function Exam() {
  const { data: d, p, run, tab, writeDraft, refresh } = useApp()
  const a = byId(d.appointments, p.id)
  const draft = d.drafts.find((x) => x.appointment === p.id)
  const [form, F] = useScreenValue<Row>('form', draft?.content || blank)
  const [saved, S] = useScreenValue<Row>('saved', draft || { version: 0, content: blank })
  const [saving, B] = useState(false),
    [error, E] = useState(''),
    [conflict, C] = useState<Row>()
  const [labOpen, showLab] = useState(!!(form.lab || form.due))
  const [followOpen, showFollow] = useState(!!(form.starts || form.ends || form.follow))
  const diagnosis = useRef<TextInput>(null)
  const notes = useRef<TextInput>(null)
  const [editing, G] = useState(!!(form.drug || form.dose))
  const [summary, U] = useState<Row>(),
    [short, R] = useState<Row>()
  const patch = (v: Row) => {
    E('')
    F({ ...form, ...v })
  }
  const dirty = form !== saved.content
  const active = a && canComplete(a, d)
  const remote = conflict || (!saving && draft && draft.version > saved.version ? draft : undefined)
  async function save(version = saved.version) {
    B(true)
    E('')
    try {
      const r = await writeDraft({ id: p.id, content: form, version })
      if (r.conflict) C(r.draft)
      else {
        S({ ...r, content: form })
        C(undefined)
      }
      refresh()
    } catch (e: any) {
      E(e.message || 'Chưa lưu được.')
    } finally {
      B(false)
    }
  }
  useEffect(() => {
    if (!dirty || !active || saving || remote || error) return
    const timeout = setTimeout(() => save(), 550)
    return () => clearTimeout(timeout)
  }, [form, active, saving, remote, error, dirty])
  // Flush a pending debounce on navigation without overwriting another editor.
  const flush = useRef<(() => void) | null>(null)
  flush.current =
    dirty && active && !saving && !remote && !error
      ? () => {
          void save()
        }
      : null
  useEffect(
    () => () => {
      flush.current?.()
    },
    [],
  )
  if (!a || d.me.role !== 'doctor')
    return (
      <Page title="Khám bệnh">
        <Empty>Không tìm thấy lượt khám.</Empty>
      </Page>
    )
  const problem = !active || !!remote || !!error
  const status = !active
    ? 'Lượt khám đã đóng'
    : remote
      ? 'Có bản mới từ phiên khác'
      : error
        ? 'Chưa lưu được'
        : saving
          ? 'Đang lưu…'
          : dirty
            ? 'Đang chờ lưu…'
            : saved.updated
              ? 'Đã lưu nháp lúc ' + time(saved.updated)
              : 'Tự lưu sau khi nhập'
  const missing = Number(!form.diagnosis.trim()) + Number(!form.notes.trim())
  const unfinished = !!(form.drug || form.dose)
  const canSign =
    form.notes.length <= 2000 &&
    !problem &&
    !saving &&
    !dirty &&
    !!form.diagnosis.trim() &&
    !!form.notes.trim() &&
    !form.drug &&
    !form.dose
  const footer = (
    <View style={{ gap: 8 }}>
      <T accessibilityLiveRegion="polite" center color={problem ? c.red : c.teal} s={13} w={600}>
        {status}
      </T>
      {editing && unfinished && <Muted center>Thêm dòng thuốc vào đơn hoặc xóa dòng đang nhập để lưu.</Muted>}
      {!editing && !problem && missing > 0 && (
        <T center w={600} s={14}>
          Còn {missing} mục bắt buộc trước khi ký
        </T>
      )}
      {!editing && canSign && (
        <T center w={600} s={14}>
          {a.patient_name} · MC-{a.id}
        </T>
      )}
      {editing ? (
        <Btn disabled={!!(form.drug || form.dose)} onPress={() => G(false)}>
          Lưu đơn thuốc
        </Btn>
      ) : !problem && missing > 0 ? (
        <Btn onPress={() => (!form.diagnosis.trim() ? diagnosis : notes).current?.focus()}>
          {!form.diagnosis.trim() ? 'Nhập chẩn đoán' : 'Nhập kết luận và hướng dẫn'}
        </Btn>
      ) : !problem && unfinished ? (
        <Btn onPress={() => G(true)}>Hoàn thiện dòng thuốc đang nhập</Btn>
      ) : (
        <Btn
          disabled={!canSign}
          onPress={async () => {
            if (await run('complete', { ...form, id: a.id, version: saved.version }, 'Đã phát hành kết quả'))
              tab('visits', { filter: 'completed' })
          }}
        >
          Ký xác nhận và hoàn tất khám
        </Btn>
      )}
    </View>
  )
  const issue = remote ? (
    <Card style={{ backgroundColor: '#FFF4E9' }}>
      <T w={700}>Bản của bạn vẫn được giữ trên màn hình</T>
      <Muted>Phiên khác đã lưu lúc {time(remote.updated)}. Hãy đối chiếu trước khi chọn.</Muted>
      {Object.keys(blank)
        .filter((k) => JSON.stringify(remote.content[k]) !== JSON.stringify(form[k]))
        .map((k) => (
          <KV
            key={k}
            k={
              fields[k] ||
              (
                {
                  drug: 'Tên thuốc',
                  dose: 'Cách dùng',
                  drugs: 'Đơn thuốc',
                  starts: 'Từ ngày',
                  ends: 'Đến ngày',
                  follow: 'Ghi chú',
                  lab: 'Xét nghiệm',
                  due: 'Hẹn trả',
                } as Row
              )[k]
            }
            v={
              k === 'drugs'
                ? remote.content.drugs.map((x: Row) => x.name + ' · ' + x.dose).join(', ')
                : remote.content[k] || 'Trống'
            }
          />
        ))}
      <Btn
        kind="light"
        onPress={() => {
          S(remote)
          F(remote.content)
          C(undefined)
          E('')
          G(!!(remote.content.drug || remote.content.dose))
        }}
      >
        Dùng bản từ phiên khác
      </Btn>
      <Link onPress={() => save(remote.version)}>Lưu bản đang nhập thay cho bản đó</Link>
    </Card>
  ) : error ? (
    <Card>
      <T color={c.red}>{error}</T>
      <Btn onPress={() => save()}>Thử lưu lại</Btn>
    </Card>
  ) : null
  if (editing)
    return (
      <Page title="Kê đơn thuốc" footer={footer}>
        {issue}
        <T s={17} w={700}>
          {a.patient_name} · MC-{a.id}
        </T>
        {form.drugs.map((x: Row, i: number) => (
          <Card key={i}>
            <Menu
              icon={Drug}
              title={x.name}
              sub={x.dose}
              end={
                <IconBtn
                  icon={Trash2}
                  label="Xóa thuốc"
                  onPress={() => patch({ drugs: form.drugs.filter((_: Row, k: number) => k !== i) })}
                />
              }
            />
          </Card>
        ))}
        <Card>
          <Field
            maxLength={240}
            label="Tên thuốc"
            value={form.drug}
            onChange={(drug: string) => patch({ drug })}
          />
          <Field
            maxLength={240}
            label="Cách dùng do bác sĩ chỉ định"
            value={form.dose}
            onChange={(dose: string) => patch({ dose })}
            multi
          />
          <Btn
            kind="light"
            disabled={!form.drug.trim() || !form.dose.trim() || form.drugs.length >= 30}
            onPress={() =>
              patch({ drugs: [...form.drugs, { name: form.drug, dose: form.dose }], drug: '', dose: '' })
            }
          >
            Thêm vào đơn
          </Btn>
          {!!(form.drug || form.dose) && (
            <Link onPress={() => patch({ drug: '', dose: '' })}>Xóa dòng đang nhập</Link>
          )}
        </Card>
      </Page>
    )
  return (
    <Page title="Hoàn tất khám" footer={footer}>
      {issue}
      <View style={{ backgroundColor: c.navy, borderRadius: 17, padding: 16, gap: 4 }}>
        <T color="#A5F2D1" s={13} w={600}>
          MC-{a.id} · {a.hour} · {date(a.day)}
        </T>
        <T color="white" w={700} s={19}>
          {a.patient_name}
        </T>
        {!!a.symptoms && (
          <T s={14} color="#D0F6F1">
            {a.symptoms}
          </T>
        )}
      </View>
      <Field
        maxLength={240}
        required
        inputRef={diagnosis}
        label="Chẩn đoán"
        value={form.diagnosis}
        onChange={(diagnosis: string) => patch({ diagnosis })}
      />
      <Field
        maxLength={2000}
        required
        inputRef={notes}
        label="Kết luận và hướng dẫn"
        value={form.notes}
        onChange={(notes: string) => {
          patch({ notes })
          R(undefined)
        }}
        multi
      />
      {form.notes.length > 2000 && (
        <T color={c.red}>Lời dặn vượt quá 2.000 ký tự. Hãy rút gọn trước khi ký.</T>
      )}
      <Btn
        icon={Sparkles}
        kind="light"
        onPress={async () => U(summary ? undefined : await run('summary', { id: a.id }))}
      >
        {summary ? 'Ẩn nguồn trích' : 'Trích từ hồ sơ trước'}
      </Btn>
      {summary && (
        <Quotes
          summary={summary}
          insert={(line) => {
            patch({ notes: [form.notes, line].filter(Boolean).join('\n') })
            R(undefined)
          }}
        />
      )}
      {!!form.notes.trim() && (
        <Link onPress={async () => R(await run('summary', { id: a.id, mode: 'draft', notes: form.notes }))}>
          Rút gọn lời dặn
        </Link>
      )}
      {(short?.quotes.length || 0) > 0 && (
        <Card>
          <Muted>Đọc lại trước khi thay lời dặn</Muted>
          <Muted>Trích từ lời dặn đang soạn · MC-{a.id}</Muted>
          <T>{short?.summary}</T>
          <Link
            onPress={() => {
              patch({ notes: short?.summary })
              R(undefined)
            }}
          >
            Dùng bản rút gọn
          </Link>
        </Card>
      )}
      <Section>Tùy chọn</Section>
      <Card>
        <Menu title="Đơn thuốc" sub={form.drugs.length + ' loại thuốc'} icon={Drug} onPress={() => G(true)} />
        <View style={{ height: 1, backgroundColor: c.line }} />
        <Menu
          title="Xét nghiệm"
          icon={FlaskConical}
          onPress={() => showLab(!labOpen)}
          sub={
            form.due ? 'Hẹn trả · ' + form.due : form.lab ? 'Đã nhập kết quả' : 'Thêm kết quả hoặc hẹn trả'
          }
          end={labOpen ? <ChevronUp color={c.blue} size={19} /> : <ChevronDown color={c.blue} size={19} />}
        />
        {labOpen && (
          <>
            <Field
              maxLength={2000}
              label="Kết quả xét nghiệm (nếu có)"
              value={form.lab}
              onChange={(lab: string) => patch({ lab })}
              multi
            />
            <Field
              label="Hẹn trả kết quả bổ sung"
              value={form.due}
              onChange={(due: string) => patch({ due })}
              placeholder="YYYY-MM-DD · tùy chọn"
            />
            <Link onPress={() => patch({ due: form.due ? '' : later(d.day, 1) })}>
              {form.due ? 'Xóa hẹn trả' : 'Hẹn trả ngày mai'}
            </Link>
          </>
        )}
        <View style={{ height: 1, backgroundColor: c.line }} />
        <Menu
          title="Hẹn tái khám"
          icon={CalendarDays}
          onPress={() => showFollow(!followOpen)}
          sub={
            form.starts
              ? form.starts + (form.ends ? ' → ' + form.ends : '')
              : form.follow || 'Chọn ngày và ghi chú'
          }
          end={followOpen ? <ChevronUp color={c.blue} size={19} /> : <ChevronDown color={c.blue} size={19} />}
        />
        {followOpen && (
          <>
            <Dates
              optional
              preset={(starts, ends) => patch({ starts, ends })}
              start={form.starts}
              end={form.ends}
              setStart={(starts) => F({ ...form, starts })}
              setEnd={(ends) => F({ ...form, ends })}
            />
            <Field
              maxLength={240}
              label="Ghi chú tái khám"
              value={form.follow}
              onChange={(follow: string) => patch({ follow })}
            />
          </>
        )}
      </Card>
    </Page>
  )
}
export function Supplements({ a, e }: { a: Row; e: Row }) {
  const { data: d, run } = useApp()
  const versions = d.versions.filter((x) => x.appointment === a.id)
  const latest = versions[0]?.version || 0
  const [text, V] = useScreenValue('update', ''),
    [review, R] = useState<number | null>(null),
    [history, H] = useState(false)
  const doctor = d.me.role === 'doctor'
  if (!versions.length && !e.due && !doctor) return null
  return (
    <Card>
      <T w={700} s={17}>
        Kết quả bổ sung
      </T>
      {!latest && e.due && <T color={c.orange}>Dự kiến trả ngày {date(e.due)}</T>}
      {versions.slice(0, history ? undefined : 1).map((v) => (
        <View key={v.version} style={{ gap: 6 }}>
          <Muted>
            Bản {v.version} · {date(new Date(Date.parse(v.published) + 7 * 3600000).toISOString())} ·{' '}
            {time(v.published)}
          </Muted>
          <T>{v.content}</T>
        </View>
      ))}
      {versions.length > 1 && (
        <Link onPress={() => H(!history)}>{history ? 'Ẩn lịch sử' : 'Lịch sử phiên bản'}</Link>
      )}
      {doctor &&
        (review === null ? (
          <>
            <Field maxLength={4000} label="Nội dung bổ sung" value={text} onChange={V} multi />
            <Btn
              kind="light"
              disabled={!text.trim() || text.trim() === versions[0]?.content}
              onPress={() => R(latest)}
            >
              Xem trước khi phát hành
            </Btn>
          </>
        ) : (
          <>
            <T w={600}>
              Bản {review + 1} · {a.patient_name} · MC-{a.id}
            </T>
            <T>{text}</T>
            {review !== latest && <T color={c.red}>Có phiên bản mới. Hãy kiểm tra lại.</T>}
            <Btn
              disabled={review !== latest}
              onPress={async () => {
                if (
                  await run(
                    'publishResult',
                    { id: a.id, content: text, version: review, reviewed: true },
                    'Đã phát hành kết quả bổ sung',
                  )
                ) {
                  V('')
                  R(null)
                }
              }}
            >
              Duyệt và phát hành
            </Btn>
            <Link onPress={() => R(null)}>Tiếp tục sửa</Link>
          </>
        ))}
    </Card>
  )
}
export function PendingResults() {
  const { data: d, go } = useApp()
  const pending = d.results
    .filter((e) => e.due && !d.versions.some((v) => v.appointment === e.appointment))
    .sort((a, b) => a.due.localeCompare(b.due))
  if (d.counts)
    return (
      <Menu
        icon={FileCheck2}
        title="Kết quả chờ trả"
        sub={d.counts.pending + ' phiếu · ' + d.counts.late + ' quá hạn'}
      />
    )
  if (!pending.length) return null
  return (
    <Card>
      <Section>Chờ trả kết quả · {pending.length}</Section>
      {pending.map((e) => (
        <Menu
          key={e.appointment}
          title={byId(d.appointments, e.appointment)?.patient_name}
          sub={'MC-' + e.appointment + ' · ' + date(e.due)}
          icon={FileCheck2}
          onPress={() => go('result', { id: e.appointment })}
        />
      ))}
    </Card>
  )
}
