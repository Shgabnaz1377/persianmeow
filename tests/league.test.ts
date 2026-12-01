import { describe, expect, it } from 'vitest'
import {
  BOARD_SIZE, TOP_TIER, cleanNickname, daysLeft, nextTier, nicknameOk, readRoll, tierName, weekStart, weekXp, zoneOf, zoneSizes,
} from '@/lib/league.ts'
import { dayNumber } from '@/lib/srs.ts'
import { t } from '@/i18n/index.ts'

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

describe('league tiers', () => {
  it('moves the top 7 up and the bottom 5 down on a full board', () => {
    expect(zoneSizes(BOARD_SIZE)).toEqual({ up: 7, down: 5 })
    expect(zoneSizes(45)).toEqual({ up: 7, down: 5 })
    const zones = Array.from({ length: 30 }, (_, i) => zoneOf(i + 1, 30, 2))
    expect(zones.filter((z) => z === 'up')).toHaveLength(7)
    expect(zones.filter((z) => z === 'down')).toHaveLength(5)
    expect(zones.slice(0, 7).every((z) => z === 'up')).toBe(true)
    expect(zones.slice(25).every((z) => z === 'down')).toBe(true)
    expect(zoneOf(8, 30, 2)).toBe('stay')
    expect(zoneOf(25, 30, 2)).toBe('stay')
  })
  it('moves fewer on a smaller board, and never the same learner both ways', () => {
    expect(zoneSizes(0)).toEqual({ up: 0, down: 0 })
    expect(zoneSizes(1)).toEqual({ up: 0, down: 0 })
    expect(zoneSizes(2)).toEqual({ up: 1, down: 0 })
    expect(zoneSizes(3)).toEqual({ up: 1, down: 1 })
    expect(zoneSizes(15)).toEqual({ up: 4, down: 3 })
    for (let n = 0; n <= 60; n++) {
      const { up, down } = zoneSizes(n)
      expect(up + down).toBeLessThanOrEqual(n)
      expect(up).toBeLessThanOrEqual(7)
      expect(down).toBeLessThanOrEqual(5)
    }
  })
  it('keeps the first tier from going down and the top tier from going up', () => {
    expect(zoneOf(30, 30, 0)).toBe('stay')
    expect(zoneOf(1, 30, TOP_TIER)).toBe('stay')
    expect(zoneOf(30, 30, TOP_TIER)).toBe('down')
    expect(nextTier(0, 'down')).toBe(0)
    expect(nextTier(TOP_TIER, 'up')).toBe(TOP_TIER)
    expect(nextTier(2, 'up')).toBe(3)
    expect(nextTier(2, 'down')).toBe(1)
    expect(nextTier(2, 'stay')).toBe(2)
  })
  it('needs some XP to move up', () => {
    expect(zoneOf(1, 30, 1, 0)).toBe('stay')
    expect(zoneOf(1, 30, 1, 5)).toBe('up')
  })
  it('names the tiers from Bronze to Lapis', () => {
    const names = ['Bronze', 'Silver', 'Gold', 'Saffron', 'Turquoise', 'Lapis'].map((n) => t(n))
    expect([0, 1, 2, 3, 4, 5].map(tierName)).toEqual(names)
    expect(new Set(names).size).toBe(6)
    expect(tierName(-1)).toBe(names[0])
    expect(tierName(9)).toBe(names[5])
  })
  it('reads the weekly roll from the server', () => {
    expect(readRoll(undefined)).toEqual({ tier: 0, last: null })
    expect(readRoll({ tier: 3, last_week: null, last_tier: null, last_rank: null, last_size: null, last_result: null })).toEqual({ tier: 3, last: null })
    expect(readRoll({ tier: 3, last_week: 20416, last_tier: 2, last_rank: 4, last_size: 28, last_result: 'up' }))
      .toEqual({ tier: 3, last: { week: 20416, tier: 2, rank: 4, size: 28, result: 'up' } })
    const odd = readRoll({ tier: 9, last_week: 1, last_tier: 1, last_rank: 1, last_size: 1, last_result: 'nope' as never })
    expect(odd.tier).toBe(TOP_TIER)
    expect(odd.last).toBeNull()
  })
})
