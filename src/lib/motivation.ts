import type { Progress } from './store.ts'

/**
 * Fish 🐟: Pishi's favourite treat and the app's play currency. Fish are only ever earned by learning
 * (never bought) and spent in the shop on streak freezes, a heart refill, a streak repair or a double-XP boost.
 * Two counters that only ever go up (fish caught, fish spent) keep the balance safe to merge between devices.
 * Everything here is pure (works on a Progress object), so it is easy to test; store.ts and shop.ts use it.
 */

/** Fish earned for each kind of win. */
export const FISH = {
  lesson: 5,
  /** Extra for a lesson with no mistakes. */
  perfect: 5,
  review: 3,
  testPass: 10,
  /** Each daily quest claimed. */
  quest: 5,
  /** Extra when all of today's quests are claimed (with a free double-XP boost). */
  allQuests: 15,
} as const

/** Streak days worth a celebration, and the fish each one brings. */
export const MILESTONES = [7, 30, 50, 100, 365] as const
export const MILESTONE_FISH: Record<number, number> = { 7: 25, 30: 75, 50: 100, 100: 200, 365: 500 }
export const isMilestone = (n: number) => (MILESTONES as readonly number[]).includes(n)

export type ShopItem = 'freeze' | 'hearts' | 'repair' | 'boost'
export const PRICES: Record<ShopItem, number> = { freeze: 50, hearts: 30, repair: 100, boost: 40 }

/** How long a double-XP boost lasts. */
export const BOOST_MS = 15 * 60 * 1000
/** A lost streak can be repaired when at most this many days were missed. */
export const REPAIR_DAYS = 2

const count = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0)
export { count as cleanCount }

/** Fish the learner holds now. */
export const fishOf = (p: Pick<Progress, 'fishGot' | 'fishSpent'>) => Math.max(0, count(p.fishGot) - count(p.fishSpent))

/** Milliseconds of double XP left at time `now` (0 when no boost is running). */
export const boostLeft = (p: Pick<Progress, 'boostUntil'>, now: number) => Math.max(0, count(p.boostUntil) - now)

/** Start a boost, or add BOOST_MS to one already running. */
export function startBoost(p: Progress, now: number) {
  p.boostUntil = Math.max(count(p.boostUntil), now) + BOOST_MS
}

/** "14:59" for a number of milliseconds. */
export function clock(ms: number): string {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/**
 * True when a streak was lost recently enough to repair on day t: the last active day before the break
 * is at most REPAIR_DAYS + 1 days back (so at most REPAIR_DAYS days were missed).
 */
export function canRepair(p: Progress, t: number): boolean {
  return p.lostStreak > 0 && p.lostDay > 0 && t - p.lostDay >= 2 && t - p.lostDay <= REPAIR_DAYS + 1
}

/**
 * Bring a lost streak back on day t. If a lesson was already done today (a new streak of 1 started),
 * today's day is added on top; otherwise yesterday counts as kept, so a lesson today continues the streak.
 */
export function repairStreak(p: Progress, t: number): boolean {
  if (!canRepair(p, t)) return false
  if (p.lastDay === t) p.streak = p.lostStreak + p.streak
  else {
    p.streak = p.lostStreak
    p.lastDay = t - 1
  }
  p.bestStreak = Math.max(p.bestStreak, p.streak)
  p.lostStreak = 0
  p.lostDay = 0
  return true
}

/* ---------- Monthly challenge ---------- */

export type ChallengeKind = 'xp' | 'quests'
export interface Challenge {
  /** 'YYYY-MM' */
  month: string
  kind: ChallengeKind
  target: number
}

/** The month ('YYYY-MM') a day number belongs to (day numbers count local days, so UTC dates match them). */
export function monthKey(day: number): string {
  const d = new Date(day * 86400000)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

export const CHALLENGE_XP = 500
export const CHALLENGE_QUESTS = 40

/** Each month has one goal: earn XP in odd months (January, March…), finish daily quests in the others. */
export function challengeFor(month: string): Challenge {
  const m = Number(month.slice(5, 7))
  return m % 2 === 1 ? { month, kind: 'xp', target: CHALLENGE_XP } : { month, kind: 'quests', target: CHALLENGE_QUESTS }
}

/** How far the learner got in a month's challenge. */
export function challengeProgress(p: Progress, month: string): number {
  const c = challengeFor(month)
  if (c.kind === 'quests') return count(p.monthQuests?.[month])
  let xp = 0
  for (const [d, n] of Object.entries(p.days)) if (monthKey(Number(d)) === month) xp += n
  return xp
}

/** Months whose challenge was completed, oldest first (each one is a badge). */
export function completedMonths(p: Progress): string[] {
  const months = new Set<string>(Object.keys(p.monthQuests ?? {}))
  for (const d of Object.keys(p.days)) months.add(monthKey(Number(d)))
  return [...months].filter((m) => /^\d{4}-\d{2}$/.test(m) && challengeProgress(p, m) >= challengeFor(m).target).sort()
}

/** Why the learner is learning (asked on the first visit; Khorshid uses it). */
// 'study' is offered in Bego Ciao only (src/lib/welcome.ts): it opens the Learn page on the Study and live in Italy track.
export const REASONS = ['family', 'partner', 'travel', 'culture', 'heritage', 'study', 'other'] as const
export type Reason = (typeof REASONS)[number] | ''
export const cleanReason = (r: unknown): Reason => (REASONS as readonly unknown[]).includes(r) ? (r as Reason) : ''

/** A month's name ('December', or 'December 2026' with the year) in the learner's language, on the Western calendar. */
export function monthLabel(month: string, lang: string, withYear = false): string {
  const [y, m] = month.split('-').map(Number)
  const loc = lang === 'fa' ? 'fa-IR-u-ca-gregory' : lang
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString(loc, { timeZone: 'UTC', month: 'long', ...(withYear ? { year: 'numeric' as const } : {}) })
}
