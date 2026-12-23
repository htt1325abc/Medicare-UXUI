import React, { useState } from 'react'
import { View } from 'react-native'
import { Wallet, ReceiptText } from 'lucide-react-native'
import {
  Btn,
  Card,
  Chips,
  Empty,
  Field,
  Hit,
  KV,
  Link,
  Menu,
  Muted,
  Page,
  Row,
  Section,
  T,
  c,
  cash,
  date,
  flex,
  row,
  useApp,
  useScreenValue,
} from './ui'

const local = (value: string) => {
  const t = new Date(Date.parse(value) + 7 * 3600000).toISOString()
  return date(t) + ' · ' + t.slice(11, 16)
}
const methods: Record<string, string> = {
  counter: 'Tiền mặt',
  bank: 'Chuyển khoản',
  card: 'Thẻ',
  momo: 'MoMo',
}
export function Ledger() {
  const { data, go, run, p, back, toast } = useApp()
  React.useEffect(() => {
    toast('')
  }, [])
  const [day, D] = useScreenValue('ledgerDay', data.day)
  const [mode, M] = useScreenValue('mode', 'Giao dịch')
  const [method, K] = useScreenValue('channel', 'Tất cả')
  const [amount, A] = useState('')
  const [reason, R] = useState('')
  const [verify, V] = useState<Row>()
  const ledger = data.ledger
  if (!ledger)
    return (
      <Page title="Sổ thu hoàn">
        <Empty>Không có quyền xem sổ.</Empty>
      </Page>
    )
  const { entries, shifts } = ledger
  const active = shifts.find((x) => !x.closed_at)
  const current = p.shift && shifts.find((x) => x.id === p.shift)
  const expected = active ? Number(active.opening) + Number(active.net) : 0
  const delta = Number(amount) - expected
  const valid = /^\d{1,12}$/.test(amount)
  const days = Array.from(new Set([data.day, ...entries.map((x) => x.day)]))
    .sort()
    .reverse()
  const list = entries.filter(
    (x) =>
      (current ? x.shift === current.id : x.day === day) &&
      (current || method === 'Tất cả' || (method === 'Tiền mặt') === (x.method === 'counter')),
  )
  const sum = (kind: string) => list.filter((x) => x.kind === kind).reduce((n, x) => n + x.amount, 0)
  const income = sum('collect'),
    refund = sum('refund')
  const stale = verify && (verify.id !== active?.id || verify.entries !== active?.entries)
  async function save() {
    if (!verify || stale) return
    const r = await run(verify.id ? 'closeCash' : 'openCash', verify, verify.id ? 'Đã chốt ca' : 'Đã mở ca')
    V(undefined)
    if (r) {
      A('')
      R('')
      if (!verify.id) back()
      else M('Lịch sử ca')
    }
  }
  return (
    <Page
      title={current ? 'Chi tiết ca ' + current.id : 'Sổ thu hoàn'}
      action={<Link onPress={() => go('report')}>Báo cáo</Link>}
    >
      {!current && (
        <>
          <View style={{ backgroundColor: c.navy, padding: 18, borderRadius: 20, gap: 8 }}>
            <View style={row}>
              <Wallet color="#A5F2D1" size={21} />
              <T color="#A5F2D1" w={700}>
                {active ? 'TIỀN MẶT · CA ' + active.id : 'QUẦY CHƯA MỞ CA'}
              </T>
            </View>
            {active ? (
              <>
                <T w={800} color="white" s={28}>
                  {cash(expected)}
                </T>
                <T s={13} color="white">
                  {active.opener} · {local(active.opened_at)}
                </T>
              </>
            ) : (
              <T color="white">Mở ca trước khi thu hoặc hoàn tiền mặt.</T>
            )}
            <Btn
              kind="white"
              onPress={() => {
                V(undefined)
                M('Kiểm quầy')
              }}
            >
              {active ? 'Kiểm đếm và chốt ca' : 'Mở ca thu ngân'}
            </Btn>
          </View>
          <Chips
            options={['Giao dịch', 'Kiểm quầy', 'Lịch sử ca']}
            value={mode}
            set={(x: string) => {
              M(x)
              V(undefined)
            }}
          />
        </>
      )}
      {!current && mode === 'Kiểm quầy' ? (
        <Card>
          <Section>{active ? 'Kiểm đếm cuối ca' : 'Số dư đầu ca'}</Section>
          {active && (
            <>
              <KV k="Đầu ca" v={cash(active.opening)} />
              <KV k={active.entries + ' giao dịch'} v={cash(active.net)} />
              <KV k="Cần có" v={cash(expected)} />
            </>
          )}
          <Field
            label={active ? 'Tiền mặt kiểm đếm (đ)' : 'Tiền đầu ca (đ)'}
            value={amount}
            onChange={(x: string) => {
              A(x)
              V(undefined)
            }}
            keyboardType="number-pad"
            error={amount && !valid ? 'Nhập số nguyên từ 0, tối đa 12 chữ số.' : ''}
          />
          {active && valid && (
            <>
              <T w={700} color={delta ? c.orange : c.teal}>
                {delta === 0 ? 'Khớp sổ' : (delta > 0 ? 'Thừa ' : 'Thiếu ') + cash(Math.abs(delta))}
              </T>
              {delta !== 0 && (
                <Field
                  required
                  label="Lý do chênh lệch"
                  value={reason}
                  maxLength={300}
                  onChange={(s: string) => {
                    R(s)
                    V(undefined)
                  }}
                />
              )}
            </>
          )}
          {stale && <T color={c.red}>Ca hoặc số giao dịch đã thay đổi. Hãy đối chiếu lại.</T>}
          {verify && !stale ? (
            <>
              <T w={600}>
                {active ? 'Sau khi chốt, ca sẽ không thể sửa.' : 'Xác nhận số dư đầu ca'} ·{' '}
                {cash(Number(amount))}
              </T>
              <Btn onPress={save}>{active ? 'Xác nhận chốt ca' : 'Xác nhận mở ca'}</Btn>
              <Link onPress={() => V(undefined)}>Kiểm tra lại</Link>
            </>
          ) : (
            <Btn
              disabled={!valid || !!(active && delta !== 0 && !reason.trim())}
              onPress={() =>
                V({ amount, reason: delta ? reason : '', id: active?.id, entries: active?.entries })
              }
            >
              Đối chiếu số tiền
            </Btn>
          )}
        </Card>
      ) : !current && mode === 'Lịch sử ca' ? (
        <>
          {!shifts.length && <Empty>Chưa có ca thu ngân.</Empty>}
          {shifts.map((s) => (
            <Card key={s.id}>
              <Menu
                icon={ReceiptText}
                title={'Ca ' + s.id + ' · ' + (s.closed_at ? 'Đã chốt' : 'Đang mở')}
                sub={s.opener + ' · ' + local(s.opened_at)}
                onPress={() => go('ledger', { shift: s.id })}
              />
              {s.closed_at && <KV k="Chênh lệch" v={cash(s.counted - s.expected)} />}
            </Card>
          ))}
        </>
      ) : (
        <>
          {current ? (
            <Card>
              <KV k="Mở ca" v={current.opener + ' · ' + local(current.opened_at)} />
              <KV k="Đầu ca" v={cash(current.opening)} />
              {current.closed_at ? (
                <>
                  <KV k="Chốt ca" v={current.closer + ' · ' + local(current.closed_at)} />
                  <KV k="Cần có" v={cash(current.expected)} />
                  <KV k="Đã đếm" v={cash(current.counted)} />
                  <KV k="Chênh lệch" v={cash(current.counted - current.expected)} />
                  {!!current.reason && <T>{current.reason}</T>}
                </>
              ) : (
                <Muted>Ca đang mở</Muted>
              )}
            </Card>
          ) : (
            <>
              <Section>Ngày giao dịch</Section>
              <Chips
                options={days.map((x) => ({ id: x, name: (x === data.day ? 'Hôm nay · ' : '') + date(x) }))}
                value={day}
                set={D}
              />
              <Chips options={['Tất cả', 'Tiền mặt', 'Trực tuyến']} value={method} set={K} />
            </>
          )}
          <Card style={{ backgroundColor: c.light }}>
            <KV k="Thu" v={cash(income)} />
            <KV k="Hoàn" v={cash(refund)} />
            <View style={row}>
              <T w={700} style={flex}>
                Thực thu
              </T>
              <T color={c.blue} w={800} s={21}>
                {cash(income - refund)}
              </T>
            </View>
          </Card>
          <Muted>
            {list.length} giao dịch · Theo giờ Việt Nam. Khoản cũ trước V4.2 chỉ có trong báo cáo ngày khám.
          </Muted>
          {list.map((x) => (
            <Hit
              key={x.id}
              onPress={() => go('detail', { id: x.appointment })}
              style={{ gap: 6, paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line }}
            >
              <View style={[row, { flexWrap: 'wrap' }]}>
                <T w={600} style={flex}>
                  MC-{x.appointment} · {x.hour}
                </T>
                <T color={x.kind === 'refund' ? c.orange : c.teal} w={700}>
                  {x.kind === 'refund' ? '− ' : '+ '}
                  {cash(x.amount)}
                </T>
              </View>
              <Muted>
                GD-{x.id} · {methods[x.method]}
                {x.shift ? ' · Ca ' + x.shift : ''} · {x.operator}
              </Muted>
              {current && <Muted>{date(x.day)}</Muted>}
            </Hit>
          ))}
          {!list.length && <Empty>Chưa có giao dịch trong phạm vi này.</Empty>}
        </>
      )}
    </Page>
  )
}

export function PaymentAction({ bill }: { bill: Row }) {
  const { data, run, go } = useApp()
  const [pending, confirm] = useState<Row>()
  const shift = data.ledger?.shifts.find((x) => !x.closed_at)
  const refund = bill.payment === 'refund_pending'
  const title = refund ? 'Hoàn tiền' : 'Thu tiền mặt'
  if (bill.method === 'counter' && !shift)
    return (
      <Btn kind="light" onPress={() => go('ledger')}>
        Mở ca để {refund ? 'hoàn' : 'thu'} tiền
      </Btn>
    )
  if (!pending || pending.fee !== bill.fee || pending.shift !== shift?.id || pending.refund !== refund)
    return (
      <Btn small onPress={() => confirm({ id: bill.id, shift: shift?.id, fee: bill.fee, refund })}>
        {title}
      </Btn>
    )
  return (
    <>
      <T w={600}>
        {title} · {cash(bill.fee)} · {methods[bill.method]}
      </T>
      <Btn
        onPress={async () => {
          await run(
            refund ? 'refund' : 'collect',
            pending,
            refund ? 'Đã ghi hoàn tiền' : 'Đã ghi nhận thu tiền',
          )
          confirm(undefined)
        }}
      >
        Xác nhận giao dịch
      </Btn>
      <Link onPress={() => confirm(undefined)}>Quay lại</Link>
    </>
  )
}
