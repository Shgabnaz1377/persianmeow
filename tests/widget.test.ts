import { describe, expect, it } from 'vitest'
import { widgetSnapshot } from '@/lib/widget.ts'
import { wordOfTheDay } from '@/lib/shareCard.ts'
import { dayNumber } from '@/lib/srs.ts'

const now = new Date(2026, 11, 1, 18, 30)
const day = dayNumber(now)
const progress = (o: { streak?: number; lastDay?: number; days?: Record<number, number>; goal?: number } = {}) => ({
  streak: o.streak ?? 0,
  lastDay: o.lastDay ?? 0,
  days: o.days ?? {},
  settings: { goal: o.goal ?? 20 },
})

describe('home-screen widget snapshot', () => {
  it('carries the streak, today\'s XP and the daily goal', () => {
    const s = widgetSnapshot(progress({ streak: 12, lastDay: day, days: { [day]: 35, [day - 1]: 50 }, goal: 50 }), now)
    expect(s).toMatchObject({ streak: 12, xpToday: 35, goal: 50, updated: now.getTime() })
  })
  it('shows 0 XP before the first lesson of the day', () => {
    expect(widgetSnapshot(progress({ streak: 3, lastDay: day - 1, days: { [day - 1]: 40 } }), now).xpToday).toBe(0)
  })
  it('keeps a streak practised yesterday, drops one that is already broken', () => {
    expect(widgetSnapshot(progress({ streak: 5, lastDay: day - 1 }), now).streak).toBe(5)
    expect(widgetSnapshot(progress({ streak: 5, lastDay: day - 3 }), now).streak).toBe(0)
    expect(widgetSnapshot(progress(), now).streak).toBe(0)
  })
  it('has the same word of the day as Practice', () => {
    const w = wordOfTheDay(day).word
    const s = widgetSnapshot(progress(), now)
    expect([s.word, s.finglish, s.meaning]).toEqual([w.fa, w.tr, w.en])
    expect(s.word).not.toBe('')
  })
  it('changes the word the next day', () => {
    const tomorrow = new Date(2026, 11, 2, 9)
    expect(widgetSnapshot(progress(), tomorrow).word).toBe(wordOfTheDay(day + 1).word.fa)
  })
  it('has captions and is plain JSON', () => {
    const s = widgetSnapshot(progress({ streak: 2, lastDay: day, days: { [day]: 10 } }), now)
    expect(s.labels.streak).toBeTruthy()
    expect(s.labels.xp).toBeTruthy()
    expect(s.labels.word).toBeTruthy()
    expect(JSON.parse(JSON.stringify(s))).toEqual(s)
  })
})
