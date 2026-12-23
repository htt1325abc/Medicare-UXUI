import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  visitOrder,
  chartSeries,
  periodFor,
  shiftDay,
  canComplete,
  nextVisit,
  upcoming,
  collectible,
  opening,
} from './src/schedule.ts'

const now = { day: '2026-12-31', clock: '09:05' }
const visit = (hour, status = 'confirmed', day = now.day) => ({ day, hour, status, payment: 'unpaid' })
test('live visits precede future bookings and newest history', () => {
  const waiting = { ...visit('08:00'), queue_state: 'waiting' }
  const active = { ...visit('08:30'), queue_state: 'in_progress' }
  const old = visit('10:00', 'completed', '2026-12-12')
  const recent = visit('08:45', 'completed')
  const next = visit('09:30', 'pending')
  const later = visit('11:00')
  assert.deepEqual([old, later, waiting, recent, next, active].sort(visitOrder(now)), [
    active,
    waiting,
    next,
    later,
    recent,
    old,
  ])
})
test('next appointment ignores requests, past times, cancelled visits and holds', () => {
  const later = visit('09:30'),
    tomorrow = visit('08:00', 'confirmed', '2027-01-01')
  const pending = visit('09:10', 'pending')
  const rest = [
    visit('09:00'),
    visit('09:15', 'cancelled'),
    visit('09:16', 'held'),
    pending,
    visit('09:18', 'completed'),
  ]
  assert.equal(nextVisit([...rest, tomorrow, later], now), later)
  assert.equal(nextVisit([...rest, tomorrow], now), tomorrow)
  assert.equal(nextVisit(rest, now), undefined)
  assert.ok(upcoming(pending, now))
  assert.ok(!upcoming(visit('09:00'), now))
  assert.ok(!collectible(pending) && collectible(later))
})
test('doctor cannot finish early and current minute cannot be booked', () => {
  assert.ok(!canComplete(visit('09:06'), now))
  assert.ok(!canComplete(visit('08:00', 'confirmed', '2027-01-01'), now))
  assert.ok(!canComplete(visit('08:00', 'pending'), now))
  assert.ok(!canComplete(visit('09:05'), now))
  assert.ok(canComplete({ ...visit('09:05'), queue_state: 'in_progress' }, now))
  assert.ok(!opening({ ...visit('09:05'), enabled: true }, now))
  assert.ok(opening({ ...visit('09:30'), enabled: true }, now))
})
for (const days of [7, 30, 90])
  test('report periods cover exactly ' + days + ' days, without overlap', () => {
    const items = Array.from({ length: 94 }, (_, i) => ({
      ...visit('08:00', 'completed', shiftDay(now.day, 1 - i)),
      payment: 'paid',
    }))
    items.push(visit('08:30'), visit('08:45', 'held'))
    const series = chartSeries(items, now.day, days, true)
    assert.equal(series[0].first, shiftDay(now.day, 1 - days))
    assert.equal(series.at(-1).last, now.day)
    assert.equal(series.length, days === 7 ? 7 : 6)
    series.forEach((s, i) => {
      if (i) assert.equal(s.first, shiftDay(series[i - 1].last, 1))
      assert.equal(s.count, days / series.length)
    })
    assert.equal(
      chartSeries(items, now.day, days).reduce((n, x) => n + x.count, 0),
      days + 1,
    )
  })

test('booking and doctor filters agree on noon and evening cutoffs', () => {
  assert.deepEqual(
    ['08:00', '11:30', '12:00', '17:30', '18:00', '21:30'].map((t) => periodFor(t)),
    [0, 0, 1, 1, 2, 2],
  )
})
import { currentTicket, arrivalDelta } from './src/schedule.ts'
test('checked-in patient keeps ticket after appointment hour, ahead of future bookings', () => {
  const waiting = { ...visit('08:30'), queue_state: 'waiting' }
  const called = { ...visit('08:00'), queue_state: 'called' }
  const future = visit('10:00')
  assert.equal(currentTicket([future, waiting], now), waiting)
  assert.equal(currentTicket([future, waiting, called], now), called)
  assert.equal(currentTicket([{ ...waiting, day: '2026-12-30' }], now), undefined)
  assert.equal(arrivalDelta(visit('09:35'), now), -30)
  assert.equal(currentTicket([visit('09:36')], now), undefined)
  assert.equal(nextVisit([waiting, called, future], now), future)
  assert.ok(!canComplete(called, now))
})
test('closed shifts never appear as the next visit, ticket or collectible', () => {
  const affected = { ...visit('09:30'), affected: true }
  const open = visit('11:00')
  assert.equal(nextVisit([affected, open], now), open)
  assert.equal(currentTicket([affected], now), undefined)
  assert.ok(!collectible(affected))
  assert.ok(!upcoming(affected, now))
})
