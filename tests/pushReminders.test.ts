import { describe, expect, it } from 'vitest'
import { WINDOW_MINUTES, dueDay, localClock, messageFor, selectDue, type PushSub } from '../scripts/reminders-due.ts'

const sub = (over: Partial<PushSub> = {}): PushSub => ({
  user_id: 'u1',
  endpoint: 'https://push.example/1',
  keys: { p256dh: 'p', auth: 'a' },
  time: '19:00',
  tz: 'Europe/Rome',
  lang: 'it',
  app: 'persianmeow',
  last_practice_day: null,
  last_sent_day: null,
  streak: 0,
  msgs: { lines: [['Khorshid: ready?', 'One short lesson.'], ['Khorshid: check-in', 'Five minutes?']], streak: ['Keep your {n}-day streak', 'Khorshid is watching.'] },
  updated_at: '2026-12-01T10:00:00Z',
  ...over,
})
// 2026-12-03 18:05 UTC = 19:05 in Rome (CET, UTC+1) = 13:05 in New York = 03:05 (Dec 4) in Tokyo.
const now = new Date('2026-12-03T18:05:00Z')

describe('who is due for a web reminder', () => {
  it('reads the clock in the learner’s own time zone', () => {
    expect(localClock(now, 'Europe/Rome')).toEqual({ day: '2026-12-03', minutes: 19 * 60 + 5 })
    expect(localClock(now, 'Asia/Tokyo')).toEqual({ day: '2026-12-04', minutes: 3 * 60 + 5 })
    expect(localClock(now, 'Not/AZone')).toBeNull()
  })
  it('is due just after the reminder time, in their time zone', () => {
    expect(dueDay(sub(), now)).toBe('2026-12-03')
    // 13:05 in New York: 19:00 there has not come yet.
    expect(dueDay(sub({ tz: 'America/New_York' }), now)).toBeNull()
    // 13:00 in New York has just passed.
    expect(dueDay(sub({ tz: 'America/New_York', time: '13:00' }), now)).toBe('2026-12-03')
    // Tehran is UTC+3:30: 21:35 there, a 21:30 reminder is due.
    expect(dueDay(sub({ tz: 'Asia/Tehran', time: '21:30' }), now)).toBe('2026-12-03')
  })
  it('is not due before the time, nor long after it', () => {
    expect(dueDay(sub({ time: '19:10' }), now)).toBeNull()
    const late = new Date(now.getTime() + WINDOW_MINUTES * 60000)
    expect(dueDay(sub(), late)).toBeNull()
  })
  it('skips learners who already practised today', () => {
    expect(dueDay(sub({ last_practice_day: '2026-12-03' }), now)).toBeNull()
    expect(dueDay(sub({ last_practice_day: '2026-12-02' }), now)).toBe('2026-12-03')
  })
  it('skips learners already reminded today, but reminds them again tomorrow', () => {
    expect(dueDay(sub({ last_sent_day: '2026-12-03' }), now)).toBeNull()
    const tomorrow = new Date(now.getTime() + 86400000)
    expect(dueDay(sub({ last_sent_day: '2026-12-03' }), tomorrow)).toBe('2026-12-04')
  })
  it('uses the local date, not the UTC one, for "today"', () => {
    // 03:05 on Dec 4 in Tokyo: practised on Dec 3 (Tokyo) is not today there.
    expect(dueDay(sub({ tz: 'Asia/Tokyo', time: '03:00', last_practice_day: '2026-12-03' }), now)).toBe('2026-12-04')
    expect(dueDay(sub({ tz: 'Asia/Tokyo', time: '03:00', last_practice_day: '2026-12-04' }), now)).toBeNull()
  })
  it('ignores broken times and zones', () => {
    expect(dueDay(sub({ time: 'soon' }), now)).toBeNull()
    expect(dueDay(sub({ tz: 'Nowhere/Land' }), now)).toBeNull()
  })
  it('sends one reminder per browser, for the account that used it last', () => {
    const old = sub({ user_id: 'u-old', updated_at: '2026-11-01T00:00:00Z' })
    const cur = sub({ user_id: 'u-new', updated_at: '2026-12-02T00:00:00Z' })
    const due = selectDue([cur, old, sub({ endpoint: 'https://push.example/2', last_sent_day: '2026-12-03' })], now)
    expect(due.map((d) => d.sub.user_id)).toEqual(['u-new'])
  })
})

describe('reminder text', () => {
  it('uses the streak line when yesterday’s streak can still be saved', () => {
    expect(messageFor(sub({ streak: 6, last_practice_day: '2026-12-02' }), '2026-12-03')).toEqual({ title: 'Keep your 6-day streak', body: 'Khorshid is watching.' })
  })
  it('otherwise rotates the learner’s own lines by day', () => {
    const a = messageFor(sub({ streak: 6, last_practice_day: '2026-11-20' }), '2026-12-03')
    const b = messageFor(sub(), '2026-12-04')
    expect([a.title, b.title].sort()).toEqual(['Khorshid: check-in', 'Khorshid: ready?'])
  })
  it('falls back to the app name when no lines were saved', () => {
    expect(messageFor(sub({ app: 'begociao', msgs: null }), '2026-12-03').title).toBe('Bego Ciao')
  })
})
