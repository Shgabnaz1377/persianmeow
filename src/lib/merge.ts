import type { Card } from './srs.ts'
import { cleanFlags, cleanMonthQuests, cleanQuest, type Progress, type QuestState } from './store.ts'
import { cleanCount, cleanReason } from './motivation.ts'
import { cleanMistakes, mergeMistakes } from './mistakes.ts'
import { cleanAboutMe, mergeAboutMe } from './aboutMe.ts'
import { cleanCanSelf, mergeCanSelf } from './canDo.ts'
import { cleanExamTried, cleanPassedExam, mergeExamTried, mergePassedExam } from './exam.ts'

/**
 * Today's quest counters from two copies: on the same day each counter keeps the higher figure and
 * claimed rewards are united (so one is never claimed twice); otherwise the later day wins.
 */
export function mergeQuest(a: QuestState | undefined, b: QuestState | undefined): QuestState {
  const x = cleanQuest(a)
  const y = cleanQuest(b)
  if (x.day !== y.day) return x.day > y.day ? x : y
  return {
    day: x.day,
    lessons: Math.max(x.lessons, y.lessons),
    reviewed: Math.max(x.reviewed, y.reviewed),
    spoke: Math.max(x.spoke, y.spoke),
    facts: Math.max(x.facts, y.facts),
    claimed: [...new Set([...x.claimed, ...y.claimed])],
  }
}

/** Monthly quest counts from two copies: each month keeps the higher figure. */
export function mergeMonthQuests(a: unknown, b: unknown): Record<string, number> {
  const x = cleanMonthQuests(a)
  const out = cleanMonthQuests(b)
  for (const [m, n] of Object.entries(x)) out[m] = Math.max(n, out[m] ?? 0)
  return out
}

/**
 * The broken streak still to repair: the copy with the later break wins; on the same break, a copy where it
 * was already repaired (0) wins, so a repair on one device is never undone by another.
 */
function mergeLost(a: Progress, b: Progress): Pick<Progress, 'lostStreak' | 'lostDay'> {
  const x = { lostStreak: cleanCount(a.lostStreak), lostDay: cleanCount(a.lostDay) }
  const y = { lostStreak: cleanCount(b.lostStreak), lostDay: cleanCount(b.lostDay) }
  if (x.lostDay !== y.lostDay) return x.lostDay > y.lostDay ? x : y
  return x.lostStreak <= y.lostStreak ? x : y
}

/** The card that has seen more practice; on a tie, the one due later (the more advanced). */
function newerCard(a: Card | undefined, b: Card | undefined): Card | undefined {
  if (!a) return b
  if (!b) return a
  if (a.seen !== b.seen) return a.seen > b.seen ? a : b
  return a.due >= b.due ? a : b
}

/**
 * Combine two copies of a learner's progress (this device and the cloud) without losing work:
 * finished lessons and passed tests are united, each review card keeps its most-practised copy,
 * daily XP keeps the higher figure per day, and the streak comes from whichever copy was active last.
 * Streak freezes keep the higher count, and the latest day a freeze saved the streak.
 * Daily-quest counters are merged by mergeQuest, monthly quest counts by mergeMonthQuests.
 * Fish caught and fish spent each keep the higher count (they only go up, so nothing is spent twice
 * or created from nothing), the double-XP boost keeps the later end time, and a lost streak waiting
 * for repair is merged by mergeLost.
 * Daily-quest counters are merged by mergeQuest. Gold units (hard mode) are united; recent mistakes are
 * merged by mergeMistakes (per item, the later "missed" or "put right" wins).
 * "Talk about yourself" choices come from the copy changed last (mergeAboutMe); the learner's own can-do
 * ticks are merged per statement, the later change winning (mergeCanSelf).
 * Passed end-of-level exams keep the better pass per level, and the last exam try the later time (so the
 * wait before a retake holds on every device).
 * The "can't listen / speak now" pauses are settings, so they stay per device.
 * Settings and today's hearts stay as they are on this device, except the language: a device still
 * on the starting language takes the one saved with the account, so the learner's language follows
 * their login to every device. Why they learn is kept from the account when this device has none.
 */
export function mergeProgress(local: Progress, remote: Progress, startLang?: Progress['settings']['lang']): Progress {
  const days: Progress['days'] = { ...remote.days }
  for (const [d, xp] of Object.entries(local.days)) days[Number(d)] = Math.max(xp, days[Number(d)] ?? 0)

  const cards: Progress['cards'] = {}
  for (const key of new Set([...Object.keys(local.cards), ...Object.keys(remote.cards)])) {
    const c = newerCard(local.cards[key], remote.cards[key])
    if (c) cards[key] = c
  }

  const latest = local.lastDay >= remote.lastDay ? local : remote
  const lang = local.settings.lang === startLang && remote.settings?.lang ? remote.settings.lang : local.settings.lang
  const reason = cleanReason(local.settings.reason) || cleanReason(remote.settings?.reason)
  const fishGot = Math.max(cleanCount(local.fishGot), cleanCount(remote.fishGot))
  return {
    ...local,
    settings: { ...local.settings, lang, reason },
    xp: Math.max(local.xp, remote.xp, Object.values(days).reduce((n, x) => n + x, 0)),
    streak: latest.streak,
    lastDay: latest.lastDay,
    bestStreak: Math.max(local.bestStreak, remote.bestStreak),
    freezes: Math.max(local.freezes ?? 0, remote.freezes ?? 0),
    frozeOn: Math.max(local.frozeOn ?? 0, remote.frozeOn ?? 0),
    quest: mergeQuest(local.quest, remote.quest),
    // Once given on any device, the save-your-progress bonus is never given again.
    saveBonus: !!(local.saveBonus || remote.saveBonus),
    fishGot,
    fishSpent: Math.min(fishGot, Math.max(cleanCount(local.fishSpent), cleanCount(remote.fishSpent))),
    boostUntil: Math.max(cleanCount(local.boostUntil), cleanCount(remote.boostUntil)),
    ...mergeLost(local, remote),
    monthQuests: mergeMonthQuests(local.monthQuests, remote.monthQuests),
    gold: { ...cleanFlags(remote.gold), ...cleanFlags(local.gold) },
    mistakes: mergeMistakes(local.mistakes, remote.mistakes),
    me: mergeAboutMe(local.me, remote.me),
    canSelf: mergeCanSelf(local.canSelf, remote.canSelf),
    days,
    done: { ...remote.done, ...local.done },
    passed: { ...remote.passed, ...local.passed },
    passedExam: mergePassedExam(local.passedExam, remote.passedExam),
    examTried: mergeExamTried(local.examTried, remote.examTried),
    cards,
  }
}

const sorted = <T>(o: Record<string, T>) => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))

/** True when two progress documents hold the same learning state (settings and hearts aside). */
export function sameLearning(a: Progress, b: Progress): boolean {
  const pick = (p: Progress) => JSON.stringify([
    p.xp, p.streak, p.lastDay, p.bestStreak, p.freezes ?? 0, p.frozeOn ?? 0, !!p.saveBonus, cleanQuest(p.quest), p.days, p.done, p.passed, p.cards,
    sorted(cleanFlags(p.gold)), sorted(cleanMistakes(p.mistakes)),
    cleanCount(p.fishGot), cleanCount(p.fishSpent), cleanCount(p.boostUntil), cleanCount(p.lostStreak), cleanCount(p.lostDay),
    sorted(cleanMonthQuests(p.monthQuests)), cleanReason(p.settings?.reason),
    cleanAboutMe(p.me), sorted(cleanCanSelf(p.canSelf)),
    sorted(cleanPassedExam(p.passedExam)), sorted(cleanExamTried(p.examTried)),
  ])
  return pick(a) === pick(b)
}
