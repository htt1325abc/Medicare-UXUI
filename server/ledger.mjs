import { rows, one } from './db.mjs'

const timestamp = () => new Date(Date.now()).toISOString()
const cashTotal = async (id) =>
  one(
    `select count(*)::int as entries,
 coalesce(sum(case when kind='collect' then amount else -amount end),0)::bigint as net
 from ledger where shift=$1`,
    id,
  )
const locked = () => one('select * from cash_shifts where closed_at is null for update')
const shiftSQL = `select s.*,a.name as opener,b.name as closer from cash_shifts s
 join accounts a on s.opened_by=a.id left join accounts b on s.closed_by=b.id`
export async function ledgerData() {
  const shifts = await rows(shiftSQL + ' order by s.id desc')
  const active = shifts.find((s) => !s.closed_at)
  if (active) Object.assign(active, await cashTotal(active.id))
  const entries = await rows(`select l.*,a.name as operator,
 to_char(l.recorded at time zone 'Asia/Ho_Chi_Minh','YYYY-MM-DD') as day,
 to_char(l.recorded at time zone 'Asia/Ho_Chi_Minh','HH24:MI') as hour
 from ledger l join accounts a on l.actor=a.id order by l.id desc`)
  return { shifts, entries }
}

export async function shiftCash(op, b, user, check) {
  const value = b.amount
  check(
    /^\d{1,12}$/.test(String(value)) && Number.isSafeInteger(Number(value)),
    'Nhập số tiền nguyên không âm, tối đa 12 chữ số.',
    400,
  )
  const shift = await locked()
  if (op === 'openCash') {
    check(!shift, 'Quầy đã mở ca. Hãy tải lại.', 409)
    return one(
      'insert into cash_shifts(opening,opened_by,opened_at) values($1,$2,$3) returning id',
      value,
      user.id,
      timestamp(),
    )
  }
  check(shift && shift.id === b.id, 'Ca đã thay đổi. Hãy kiểm tra lại.', 409)
  const total = await cashTotal(shift.id)
  check(b.entries === total.entries, 'Phát sinh giao dịch mới. Hãy kiểm đếm lại.', 409)
  const expected = Number(shift.opening) + Number(total.net)
  const reason = String(b.reason || '')
    .trim()
    .slice(0, 300)
  check(Number(value) === expected || reason, 'Nhập lý do chênh lệch trước khi chốt.', 400)
  await rows(
    'update cash_shifts set closed_at=$1,closed_by=$2,counted=$3,expected=$4,reason=$5 where id=$6',
    timestamp(),
    user.id,
    value,
    expected,
    reason,
    shift.id,
  )
  return { id: shift.id, expected, delta: Number(value) - expected }
}

// Called in the same transaction and under the same appointment lock as the payment change.
export async function recordPayment(user, a, kind, b, check) {
  const cash = a.method === 'counter'
  const shift = cash ? await locked() : null
  if (cash)
    check(shift && shift.id === b.shift, 'Mở ca hoặc chọn lại ca hiện tại trước khi ghi tiền mặt.', 409)
  if (kind === 'refund') {
    const original = await one("select * from ledger where appointment=$1 and kind='collect'", a.id)
    check(
      !original || (original.method === a.method && original.amount === a.fee),
      'Khoản hoàn không khớp giao dịch gốc.',
      409,
    )
  }
  await rows(
    'insert into ledger(appointment,actor,kind,amount,method,shift,recorded) values($1,$2,$3,$4,$5,$6,$7)',
    a.id,
    user.id,
    kind,
    a.fee,
    a.method,
    shift?.id || null,
    timestamp(),
  )
}

export async function exportLedger(workbook, first, last) {
  const sheet = workbook.addWorksheet('Sổ thu hoàn')
  sheet.addRow([
    'Giao dịch',
    'Ngày ghi',
    'Giờ',
    'Mã lịch',
    'Ca',
    'Kênh',
    'Người ghi',
    'Thu',
    'Hoàn',
    'Thực thu',
  ])
  let gross = 0,
    back = 0
  for (const e of (await ledgerData()).entries) {
    if (e.day < first || e.day > last) continue
    const income = e.kind === 'collect' ? e.amount : 0,
      refund = e.kind === 'refund' ? e.amount : 0
    gross += income
    back += refund
    sheet.addRow([
      e.id,
      e.day,
      e.hour,
      'MC-' + e.appointment,
      e.shift || '',
      e.method,
      e.operator,
      income,
      refund,
      income - refund,
    ])
  }
  sheet.addRow(['Tổng', '', '', '', '', '', '', gross, back, gross - back])
  sheet.columns.forEach((col, i) => {
    col.width = i === 6 ? 30 : 16
    if (i >= 7) col.numFmt = '#,##0'
  })
  sheet.getRow(1).font = { bold: true }
}
