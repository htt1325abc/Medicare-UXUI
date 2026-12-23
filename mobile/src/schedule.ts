// All scheduling boundaries use the day and clock returned by the clinic server.
type Time = { day: string; clock: string }
type Item = Record<string, any>
export const atOrAfter = (a: Item, t: Time) => a.day + a.hour >= t.day + t.clock
export const canComplete = (a: Item, t: Time) =>
  a.queue_state === 'in_progress' && a.status === 'confirmed' && a.day + a.hour <= t.day + t.clock
export const byTime = (a: Item, b: Item) => (a.day + a.hour).localeCompare(b.day + b.hour)
export const upcoming = (a: Item, t: Time) =>
  !a.affected &&
  !queueActive(a) &&
  a.queue_state !== 'no_show' &&
  ['confirmed', 'pending', 'held'].includes(a.status) &&
  atOrAfter(a, t)
// Keep the live queue ahead of future appointments, then show recent history first.
export function visitOrder(t: Time) {
  const rank = (a: Item) =>
    a.status === 'confirmed' &&
    !a.affected &&
    queueActive(a) &&
    (a.day === t.day || ['called', 'in_progress'].includes(a.queue_state))
      ? ticketPriority(a)
      : upcoming(a, t)
        ? 10
        : 20
  return (a: Item, b: Item) => rank(a) - rank(b) || byTime(a, b) * (rank(a) === 20 ? -1 : 1)
}
export const nextVisit = (items: Item[], t: Time) =>
  items.filter((a) => a.status === 'confirmed' && upcoming(a, t)).sort(byTime)[0]
export const collectible = (a: Item) =>
  !a.affected &&
  a.queue_state !== 'no_show' &&
  a.payment === 'unpaid' &&
  ['confirmed', 'completed'].includes(a.status)
export const opening = (s: Item, t: Time) => s.enabled && !s.taken && s.day + s.hour > t.day + t.clock
export const shiftDay = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10)
export function chartSeries(items: Item[], today: string, days: number, paidOnly = false) {
  const start = shiftDay(today, 1 - days),
    group = days === 7 ? 1 : days === 30 ? 5 : 15
  return Array.from({ length: Math.ceil(days / group) }, (_, i) => {
    const first = shiftDay(start, i * group),
      last = shiftDay(first, group - 1)
    const count = items.filter(
      (a) =>
        a.day >= first &&
        a.day <= last &&
        !['expired', 'held'].includes(a.status) &&
        (!paidOnly || a.payment === 'paid'),
    ).length
    return { first, last, count }
  })
}

export const periods = ['Buổi sáng', 'Buổi chiều', 'Buổi tối']
export function periodFor(hour = '00:00') {
  return hour < '12:00' ? 0 : hour < '18:00' ? 1 : 2
}

const minute = (v: string) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3))
export const arrivalDelta = (a: Item, t: Time) => minute(t.clock) - minute(a.hour)
export const queueActive = (a: Item) =>
  ['waiting', 'called', 'in_progress', 'skipped'].includes(a.queue_state)
export const currentTicket = (visits: Item[], t: Time) =>
  visits
    .filter(
      (a) =>
        !a.affected &&
        a.status === 'confirmed' &&
        (['called', 'in_progress'].includes(a.queue_state) ||
          (a.day === t.day && (queueActive(a) || arrivalDelta(a, t) >= -30))),
    )
    .sort((a, b) => ticketPriority(a) - ticketPriority(b) || byTime(a, b))[0]
function ticketPriority(a: Item) {
  const rank = ['called', 'in_progress', 'waiting', 'skipped'].indexOf(a.queue_state)
  return rank >= 0 ? rank : a.queue_state === 'no_show' ? 6 : 5
}
