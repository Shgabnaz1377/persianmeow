import { describe, expect, it } from 'vitest'
import { cleanNickname, daysLeft, nicknameOk, weekStart, weekXp } from '@/lib/league.ts'
import { dayNumber } from '@/lib/srs.ts'

/** Day number of a local calendar date (month 1–12). */
const day = (y: number, m: number, d: number) => dayNumber(new Date(y, m - 1, d, 12))

describe('league week', () => {
  it('starts on Monday', () => {
    // Monday 30 November 2026 to Sunday 6 December 2026.
    const mon = day(2026, 11, 30)
    expect(new Date(mon * 86400000).getUTCDay()).toBe(1)
    for (let d = mon; d < mon + 7; d++) expect(weekStart(d)).toBe(mon)
    expect(weekStart(mon - 1)).toBe(mon - 7) // Sunday belongs to the week before
    expect(weekStart(mon + 7)).toBe(mon + 7)
    expect(weekStart(4)).toBe(4) // 5 January 1970 was a Monday
    expect(weekStart(0)).toBe(-3) // 1 January 1970 was a Thursday
  })
  it('counts the days left, today included', () => {
    const mon = day(2026, 11, 30)
    expect(daysLeft(mon)).toBe(7)
    expect(daysLeft(mon + 3)).toBe(4)
    expect(daysLeft(mon + 6)).toBe(1)
  })
  it('adds up only this week’s XP', () => {
    const mon = day(2026, 11, 30)
    const days = { [mon - 1]: 100, [mon]: 10, [mon + 2]: 5, [mon + 6]: 7, [mon + 7]: 50 }
    expect(weekXp(days, mon)).toBe(22)
    expect(weekXp(days, mon - 7)).toBe(100)
    expect(weekXp({}, mon)).toBe(0)
  })
})

describe('league nickname', () => {
  it('is trimmed and 2 to 20 characters', () => {
    expect(cleanNickname('  Pishi   the  cat ')).toBe('Pishi the cat')
    expect(nicknameOk('P')).toBe(false)
    expect(nicknameOk(' Pi ')).toBe(true)
    expect(nicknameOk('x'.repeat(20))).toBe(true)
    expect(nicknameOk('x'.repeat(21))).toBe(false)
  })
})
