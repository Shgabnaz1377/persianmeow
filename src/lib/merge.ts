import type { Card } from './srs.ts'
import { cleanFlags, cleanQuest, type Progress, type QuestState } from './store.ts'
import { cleanMistakes, mergeMistakes } from './mistakes.ts'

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
 * Daily-quest counters are merged by mergeQuest. Gold units (hard mode) are united; recent mistakes are
 * merged by mergeMistakes (per item, the later "missed" or "put right" wins).
 * The "can't listen / speak now" pauses are settings, so they stay per device.
 * Settings and today's hearts stay as they are on this device, except the language: a device still
 * on the starting language takes the one saved with the account, so the learner's language follows
 * their login to every device.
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
  return {
    ...local,
    settings: { ...local.settings, lang },
    xp: Math.max(local.xp, remote.xp, Object.values(days).reduce((n, x) => n + x, 0)),
    streak: latest.streak,
    lastDay: latest.lastDay,
    bestStreak: Math.max(local.bestStreak, remote.bestStreak),
    freezes: Math.max(local.freezes ?? 0, remote.freezes ?? 0),
    frozeOn: Math.max(local.frozeOn ?? 0, remote.frozeOn ?? 0),
    quest: mergeQuest(local.quest, remote.quest),
    // Once given on any device, the save-your-progress bonus is never given again.
    saveBonus: !!(local.saveBonus || remote.saveBonus),
    gold: { ...cleanFlags(remote.gold), ...cleanFlags(local.gold) },
    mistakes: mergeMistakes(local.mistakes, remote.mistakes),
    days,
    done: { ...remote.done, ...local.done },
    passed: { ...remote.passed, ...local.passed },
    cards,
  }
}

const sorted = <T>(o: Record<string, T>) => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))

/** True when two progress documents hold the same learning state (settings and hearts aside). */
export function sameLearning(a: Progress, b: Progress): boolean {
  const pick = (p: Progress) => JSON.stringify([p.xp, p.streak, p.lastDay, p.bestStreak, p.freezes ?? 0, p.frozeOn ?? 0, !!p.saveBonus, cleanQuest(p.quest), p.days, p.done, p.passed, p.cards, sorted(cleanFlags(p.gold)), sorted(cleanMistakes(p.mistakes))])
  return pick(a) === pick(b)
}
