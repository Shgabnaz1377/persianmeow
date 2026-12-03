import { reactive, ref, watch } from 'vue'
import type { Level, Unit } from '@/content/types.ts'
import { ALL_WORDS, LEVELS, lessonsOf, type WordRef } from '@/content/course.ts'
import { LETTER_GROUPS } from '@/content/alphabet.ts'
import { dayNumber, isDue, isLearned, review, type Card } from './srs.ts'

export type ScriptMode = 'both' | 'script' | 'latin'
/** Short-vowel marks on Persian: by level (A1 all, A2 single words, B1+ none), always, or never. */
export type VowelMarks = 'auto' | 'always' | 'never'
export type Theme = 'system' | 'light' | 'dark'
export type { Lang } from '@/i18n/index.ts'
import { detectLang, type Lang } from '@/i18n/index.ts'
import { APP } from '@/app.ts'
import { trackOf } from '@/content/tracks/index.ts'
import { MILESTONE_FISH, boostLeft, cleanCount, cleanReason, isMilestone, monthKey, type Reason } from './motivation.ts'
export type { Reason } from './motivation.ts'
import { cleanMistakes, type Mistakes } from './mistakes.ts'
import { cleanAboutMe, freshAboutMe, type AboutMe } from './aboutMe.ts'
import { cleanCanSelf, type CanSelf } from './canDo.ts'
import { cleanExamTried, cleanPassedExam, examOpen, retakeAt, type ExamPass } from './exam.ts'

export interface Settings {
  mode: ScriptMode
  sfx: boolean
  autoplay: boolean
  goal: number
  relaxed: boolean
  theme: Theme
  /** The learner's own language: meanings, explanations and buttons. */
  lang: Lang
  vowels: VowelMarks
  /** Who reads single words: the male narrator or the female voice (Persian only). */
  wordVoice: 'm' | 'f'
  /** Khorshid's and Pishi's pep lines and the celebrations (streak milestones, streak-up flame). On by default. */
  motivation: boolean
  /** Why the learner is learning, asked on the first visit ('' = not said). */
  reason: Reason
  /** "Can't listen now": no listening exercises until this time (ms; 0 = off). Kept per device. */
  noListenUntil: number
  /** "Can't speak now": no speaking exercises until this time (ms; 0 = off). Kept per device. */
  noSpeakUntil: number
}

export interface Progress {
  v: 1
  xp: number
  streak: number
  bestStreak: number
  /** Day number of the last day a lesson was finished. */
  lastDay: number
  hearts: number
  heartsDay: number
  /** XP earned per day number, for the activity calendar. */
  days: Record<number, number>
  /** Finished lessons, by lesson key ('a1-greetings/words-1', 'alphabet/0'). */
  done: Record<string, true>
  /** Level tests passed. */
  passed: Partial<Record<Level, true>>
  /** End-of-level exams passed: the best score and when (lib/exam.ts). Older saves get {}. */
  passedExam: Partial<Record<Level, ExamPass>>
  /** When each level's exam was last started (ms), for the wait before a retake. Older saves get {}. */
  examTried: Partial<Record<Level, number>>
  cards: Record<string, Card>
  /** "Did you know?" facts already read (each earns a heart once). Older saves lack it and get {}. */
  facts: Record<string, true>
  /** Idioms already learned (each earns a heart once). Older saves lack it and get {}. */
  idioms: Record<string, true>
  /** Streak freezes held (0 to MAX_FREEZES): one is earned every 7 streak days and covers one missed day. */
  freezes: number
  /** Day number on which a freeze last saved the streak (0 = never), so the app can say so. */
  frozeOn: number
  /** Today's daily-quest counters (see lib/quests.ts). Reset when the day changes; older saves get a blank one. */
  quest: QuestState
  /** The one-time bonus for saving progress to an account (email, Google…) was given. */
  saveBonus: boolean
  /** Fish 🐟 ever caught and ever spent (both only go up, so copies merge safely); the balance is the difference. */
  fishGot: number
  fishSpent: number
  /** Time (ms) a double-XP boost ends; 0 or past = no boost. */
  boostUntil: number
  /** A streak that broke (its length) and the last day it was alive, so it can be repaired for a while. 0 = none. */
  lostStreak: number
  lostDay: number
  /** Daily quests claimed per month ('YYYY-MM'), for the monthly challenge. */
  monthQuests: Record<string, number>
  /** Units replayed in hard mode (no Finglish, typed answers): their gold state. Older saves get {}. */
  gold: Record<string, true>
  /** Recent mistakes for the "Your mistakes" round (lib/mistakes.ts). Older saves get {}. */
  mistakes: Mistakes
  /** "Talk about yourself": the learner's own choices (lib/aboutMe.ts). Older saves get a blank one. */
  me: AboutMe
  /** Can-do statements the learner ticked ("I can do this") themselves (lib/canDo.ts). Older saves get {}. */
  canSelf: CanSelf
  settings: Settings
}

/** What the daily quests count, for one day only. */
export interface QuestState {
  /** Day number these counters belong to. */
  day: number
  lessons: number
  /** Review answers given (one per word practised in a review round). */
  reviewed: number
  spoke: number
  facts: number
  /** Ids of the quests whose reward was already taken. */
  claimed: string[]
}
export type QuestCounter = 'lessons' | 'reviewed' | 'spoke' | 'facts'
export const freshQuest = (day = 0): QuestState => ({ day, lessons: 0, reviewed: 0, spoke: 0, facts: 0, claimed: [] })

const count = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0)
/** A saved quest object made safe: anything malformed becomes a blank day. */
export function cleanQuest(q: unknown): QuestState {
  if (!q || typeof q !== 'object') return freshQuest()
  const o = q as Record<string, unknown>
  return {
    day: count(o.day), lessons: count(o.lessons), reviewed: count(o.reviewed), spoke: count(o.spoke), facts: count(o.facts),
    claimed: Array.isArray(o.claimed) ? [...new Set(o.claimed.filter((c): c is string => typeof c === 'string'))] : [],
  }
}

export const MAX_HEARTS = 5
export const MAX_FREEZES = 2
/** A streak freeze is earned on every multiple of this many streak days. */
export const FREEZE_EVERY = 7
// One storage key per app (PersianMeow keeps its first name, so progress saved before the renames is not lost).
const STORE_KEY = `${APP.storage}:v1`

export function freshProgress(): Progress {
  return {
    v: 1, xp: 0, streak: 0, bestStreak: 0, lastDay: 0, hearts: MAX_HEARTS, heartsDay: 0,
    days: {}, done: {}, passed: {}, passedExam: {}, examTried: {}, cards: {}, facts: {}, idioms: {}, freezes: 0, frozeOn: 0, quest: freshQuest(), saveBonus: false,
    fishGot: 0, fishSpent: 0, boostUntil: 0, lostStreak: 0, lostDay: 0, monthQuests: {},
    gold: {}, mistakes: {}, me: freshAboutMe(), canSelf: {},
    settings: {
      mode: 'both', sfx: true, autoplay: true, goal: 30, relaxed: false, theme: 'system', lang: detectLang(), vowels: 'auto', wordVoice: 'm',
      noListenUntil: 0, noSpeakUntil: 0, motivation: true, reason: '',
    },
  }
}

export const clampFreezes = (n: unknown) =>
  typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(MAX_FREEZES, Math.floor(n))) : 0

/** A saved per-month counter made safe: only 'YYYY-MM' keys with whole positive numbers. */
export function cleanMonthQuests(m: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (!m || typeof m !== 'object') return out
  for (const [k, v] of Object.entries(m)) if (/^\d{4}-\d{2}$/.test(k) && cleanCount(v)) out[k] = cleanCount(v)
  return out
}
/** A saved { key: true } object made safe. */
export function cleanFlags(raw: unknown): Record<string, true> {
  const out: Record<string, true> = {}
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (v === true) out[k] = true
  }
  return out
}
const until = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0)

/** Merge saved JSON onto a fresh progress object, ignoring anything malformed. */
export function parseProgress(raw: string | null): Progress {
  const base = freshProgress()
  if (!raw) return base
  try {
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object' || data.v !== 1) return base
    const p: Progress = { ...base, ...data, settings: { ...base.settings, ...(data.settings ?? {}) } }
    p.freezes = clampFreezes(p.freezes)
    p.frozeOn = Number.isFinite(p.frozeOn) ? p.frozeOn : 0
    p.quest = cleanQuest(p.quest)
    p.saveBonus = p.saveBonus === true
    p.fishGot = cleanCount(p.fishGot)
    p.fishSpent = Math.min(cleanCount(p.fishSpent), p.fishGot)
    p.boostUntil = cleanCount(p.boostUntil)
    p.lostStreak = cleanCount(p.lostStreak)
    p.lostDay = cleanCount(p.lostDay)
    p.monthQuests = cleanMonthQuests(p.monthQuests)
    p.settings.motivation = p.settings.motivation !== false
    p.settings.reason = cleanReason(p.settings.reason)
    p.gold = cleanFlags(p.gold)
    p.mistakes = cleanMistakes(p.mistakes)
    p.me = cleanAboutMe(p.me)
    p.canSelf = cleanCanSelf(p.canSelf)
    p.passedExam = cleanPassedExam(p.passedExam)
    p.examTried = cleanExamTried(p.examTried)
    p.settings.noListenUntil = until(p.settings.noListenUntil)
    p.settings.noSpeakUntil = until(p.settings.noSpeakUntil)
    return p
  } catch {
    return base
  }
}

function load(): Progress {
  try {
    return parseProgress(localStorage.getItem(STORE_KEY))
  } catch {
    return freshProgress()
  }
}

export const P = reactive<Progress>(load())

watch(P, () => {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(P))
  } catch {
    /* private mode or storage full: progress lives for this visit only */
  }
}, { deep: true })

export const today = () => dayNumber()

/**
 * Check the streak on day t. Exactly one missed day is covered by a streak freeze when one is held:
 * the freeze is used up, the missed day counts as kept (no XP), and frozeOn records it for the UI.
 * More missed days, or none held, break the streak.
 */
export function rollStreak(p: Progress, t: number) {
  if (!p.lastDay || t - p.lastDay <= 1) return
  if (t - p.lastDay === 2 && p.streak > 0 && p.freezes > 0) {
    p.freezes -= 1
    p.lastDay = t - 1
    p.frozeOn = t
    return
  }
  // Remember the broken streak so it can be repaired for a couple of days (lib/motivation.ts).
  if (p.streak > 0) {
    p.lostStreak = p.streak
    p.lostDay = p.lastDay
  }
  p.streak = 0
}

/** Refill hearts on a new day, and keep or break the streak if a day was missed. */
export function rollDay() {
  const t = today()
  if (P.heartsDay !== t) {
    P.hearts = MAX_HEARTS
    P.heartsDay = t
  }
  rollStreak(P, t)
}

/** True on the day a streak freeze saved the streak. */
export const freezeSavedToday = () => P.frozeOn === today()

export const xpToday = () => P.days[today()] ?? 0
export const streakActiveToday = () => P.lastDay === today()

/** A streak milestone just reached (7, 30, 50, 100, 365 days), for the celebration sheet; null when none is waiting. */
export const milestone = ref<number | null>(null)

/** Add fish to the learner's catch. */
export function earnFish(n: number) {
  P.fishGot += Math.max(0, Math.floor(n))
}

/**
 * Add XP (doubled while a double-XP boost runs). The first XP of a day moves the streak on; a streak
 * milestone brings fish and queues its celebration. Returns true when the streak went up.
 */
export function addXp(n: number) {
  const t = today()
  if (boostLeft(P, Date.now()) > 0) n *= 2
  P.xp += n
  P.days[t] = (P.days[t] ?? 0) + n
  if (P.lastDay !== t) {
    P.streak = P.lastDay === t - 1 ? P.streak + 1 : 1
    P.lastDay = t
    P.bestStreak = Math.max(P.bestStreak, P.streak)
    if (P.streak % FREEZE_EVERY === 0) P.freezes = Math.min(MAX_FREEZES, P.freezes + 1)
    if (isMilestone(P.streak)) {
      earnFish(MILESTONE_FISH[P.streak])
      milestone.value = P.streak
    }
    return true
  }
  return false
}

/** Count a claimed daily quest towards this month's challenge. */
export function countMonthQuest(t = today()) {
  const m = monthKey(t)
  P.monthQuests[m] = (P.monthQuests[m] ?? 0) + 1
}


export function loseHeart() {
  if (!P.settings.relaxed) P.hearts = Math.max(0, P.hearts - 1)
}
export const outOfHearts = () => !P.settings.relaxed && P.hearts <= 0
// Bonus hearts (saving an account) may lift hearts above the maximum for the day; a reward never takes them away.
export const gainHeart = () => { if (P.hearts < MAX_HEARTS) P.hearts += 1 }

/**
 * Mark a "Did you know?" fact as read. The first time, it earns a heart (or 2 XP when hearts are full).
 * Returns what it earned.
 */
export function readFact(id: string): 'heart' | 'xp' | null {
  const got = rewardOnce(P.facts, id)
  if (got) bumpQuest('facts')
  return got
}

/** Mark an idiom as learned: the first time it earns a heart (or 2 XP), like a fact. */
export function learnIdiom(id: string): 'heart' | 'xp' | null {
  return rewardOnce(P.idioms, id)
}

function rewardOnce(seen: Record<string, true>, id: string): 'heart' | 'xp' | null {
  if (seen[id]) return null
  seen[id] = true
  if (!P.settings.relaxed && P.hearts < MAX_HEARTS) { gainHeart(); return 'heart' }
  addXp(2)
  return 'xp'
}

/** Today's quest counters, starting a blank day when the saved one is older. */
export function questToday(): QuestState {
  const t = today()
  if (P.quest.day !== t) P.quest = freshQuest(t)
  return P.quest
}
/** Count one more lesson, review answer, speaking round or fact towards today's quests. */
export function bumpQuest(what: QuestCounter, n = 1) {
  questToday()[what] += n
}

export function recordCard(key: string, correct: boolean) {
  P.cards[key] = review(P.cards[key], correct, today())
}
export const hasSeen = (key: string) => !!P.cards[key]

export function dueWords(limit = 12): WordRef[] {
  const t = today()
  return ALL_WORDS
    .filter((w) => P.cards[w.key] && isDue(P.cards[w.key], t))
    .sort((a, b) => P.cards[a.key].box - P.cards[b.key].box || P.cards[a.key].due - P.cards[b.key].due)
    .slice(0, limit)
}
export const dueCount = () => {
  const t = today()
  return ALL_WORDS.filter((w) => P.cards[w.key] && isDue(P.cards[w.key], t)).length
}
/** When nothing is due: the words missed most, then the least practised. */
export function weakWords(limit = 10): WordRef[] {
  return ALL_WORDS
    .filter((w) => P.cards[w.key])
    .sort((a, b) => (P.cards[b.key].missed - P.cards[a.key].missed) || (P.cards[a.key].box - P.cards[b.key].box))
    .slice(0, limit)
}
export const learnedCount = () => ALL_WORDS.filter((w) => P.cards[w.key] && isLearned(P.cards[w.key])).length
export const seenCount = () => Object.keys(P.cards).length

/* ---------- Can't listen / can't speak now ---------- */

/** How long "Can't listen now" and "Can't speak now" last. */
export const PAUSE_MS = 60 * 60 * 1000
export type Pause = 'listen' | 'speak'
const pauseField = (what: Pause): 'noListenUntil' | 'noSpeakUntil' => (what === 'listen' ? 'noListenUntil' : 'noSpeakUntil')
/** Is listening (or speaking) switched off right now? */
export const paused = (what: Pause, now = Date.now()) => P.settings[pauseField(what)] > now
/** Switch listening (or speaking) off for the next hour, or back on. */
export function setPaused(what: Pause, on: boolean, now = Date.now()) {
  P.settings[pauseField(what)] = on ? now + PAUSE_MS : 0
}

/* ---------- Unlocking ---------- */

// Extra lessons (added after a unit was published) are not needed to finish it: saved progress stays valid.
export const unitDone = (u: Unit) => lessonsOf(u).every((l) => l.extra || P.done[l.key])
export const unitProgress = (u: Unit) => {
  const ls = lessonsOf(u).filter((l) => !l.extra || P.done[l.key])
  return ls.filter((l) => P.done[l.key]).length / ls.length
}

export function levelUnlocked(level: Level): boolean {
  const i = LEVELS.findIndex((l) => l.level === level)
  if (i <= 0) return true
  const prev = LEVELS[i - 1]
  return !!P.passed[prev.level] || prev.units.every(unitDone)
}

export function unitUnlocked(u: Unit): boolean {
  // Culture and For-couples units are always open.
  if (trackOf(u)) return true
  if (!levelUnlocked(u.level)) return false
  if (P.passed[u.level]) return true
  const units = LEVELS.find((l) => l.level === u.level)!.units
  const i = units.indexOf(u)
  return i === 0 || unitDone(units[i - 1])
}

export function lessonUnlocked(u: Unit, key: string): boolean {
  if (!unitUnlocked(u)) return false
  const ls = lessonsOf(u)
  const i = ls.findIndex((l) => l.key === key)
  return i <= 0 || !!P.done[ls[i - 1].key]
}

/** The next lesson to do: first unlocked, unfinished lesson in course order. */
export function nextLesson(): { unit: Unit; key: string; name: string } | null {
  const path = LEVELS.flatMap((lv) => lv.units)
  for (const [i, u] of path.entries()) {
    if (!unitUnlocked(u)) continue
    // An extra lesson is suggested only to someone who has not yet moved on past its unit.
    const movedOn = () => path.slice(i + 1).some((x) => lessonsOf(x).some((l) => P.done[l.key]))
    for (const l of lessonsOf(u)) {
      if (!P.done[l.key] && lessonUnlocked(u, l.key) && !(l.extra && movedOn())) return { unit: u, key: l.key, name: l.name }
    }
  }
  return null
}

/* ---------- End-of-level exams ---------- */

/** Where a level's exam stands: locked (too few units done), cooling down after a try, open, and passed or not. */
export function examState(level: Level, now = Date.now()) {
  const units = LEVELS.find((l) => l.level === level)?.units ?? []
  const done = units.filter(unitDone).length
  return {
    open: examOpen(done, units.length),
    done,
    total: units.length,
    retakeAt: retakeAt(P.examTried[level], now),
    passed: P.passedExam[level],
  }
}

export const alphabetDone = () => LETTER_GROUPS.every((_, i) => P.done[`alphabet/${i}`])
export const alphabetUnlocked = (i: number) => i === 0 || !!P.done[`alphabet/${i - 1}`]

/* ---------- Backup ---------- */

export const exportProgress = () => JSON.stringify(P)
export function importProgress(json: string): boolean {
  try {
    const data = JSON.parse(json)
    if (!data || data.v !== 1) return false
  } catch {
    return false
  }
  Object.assign(P, parseProgress(json))
  return true
}
export function resetProgress() {
  const keep = { ...P.settings }
  Object.assign(P, freshProgress(), { settings: keep })
}
