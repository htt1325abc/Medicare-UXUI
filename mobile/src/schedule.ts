// All scheduling boundaries use the day and clock returned by the clinic server.
type Time = { day: string; clock: string }
type Item = Record<string, any>
export const atOrAfter = (a: Item, t: Time) => a.day + a.hour >= t.day + t.clock
export const canComplete = (a: Item, t: Time) =>
  a.status === 'confirmed' && a.day + a.hour <= t.day + t.clock
export const byTime = (a: Item, b: Item) => (a.day + a.hour).localeCompare(b.day + b.hour)
export const upcoming = (a: Item, t: Time) =>
  ['confirmed', 'pending', 'held'].includes(a.status) && atOrAfter(a, t)
export const nextVisit = (items: Item[], t: Time) =>
  items.filter((a) => a.status === 'confirmed' && atOrAfter(a, t)).sort(byTime)[0]
export const collectible = (a: Item) =>
  a.payment === 'unpaid' && ['confirmed', 'completed'].includes(a.status)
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
