import { APP } from '@/app.ts'
import { FACTS } from '@/content/facts.ts'
import { t } from '@/i18n/index.ts'
import { mulberry32 } from './random.ts'
import { MAX_HEARTS, P, addXp, countMonthQuest, earnFish, gainHeart, questToday, today, xpToday, type Progress, type QuestState } from './store.ts'
import { FISH, startBoost } from './motivation.ts'

/**
 * Daily quests: three small goals a day, like Duolingo's. "Earn your daily XP" is always one of them;
 * the other two are picked from the pool by the day number, so every device shows the same three.
 * Progress comes from today's XP and the small per-day counters in P.quest.
 */
export interface Quest {
  id: string
  icon: string
  /** What to do, translated when read. */
  label: () => string
  target: (p: Progress) => number
  progress: (p: Progress, q: QuestState) => number
}

export const QUESTS_PER_DAY = 3
/** XP given for a claimed quest when hearts are already full (or in relaxed mode). */
export const QUEST_XP = 5

const XP: Quest = {
  id: 'xp', icon: '⚡',
  label: () => t('Earn {n} XP', { n: P.settings.goal }),
  target: (p) => p.settings.goal,
  progress: () => xpToday(),
}

/** The quests that can join the XP quest. Facts are PersianMeow only. */
export const QUEST_POOL: Quest[] = [
  { id: 'lessons', icon: '📘', label: () => t('Finish {n} lessons', { n: 2 }), target: () => 2, progress: (_, q) => q.lessons },
  { id: 'review', icon: '🔁', label: () => t('Review {n} words', { n: 10 }), target: () => 10, progress: (_, q) => q.reviewed },
  { id: 'speak', icon: '🎙️', label: () => t('Practise speaking'), target: () => 1, progress: (_, q) => q.spoke },
  ...(APP.id === 'persianmeow'
    ? [{ id: 'fact', icon: '💡', label: () => t('Read a new “Did you know?” fact'), target: () => 1, progress: (_: Progress, q: QuestState) => q.facts }]
    : []),
]

/** Today's three quests: the XP quest, then two from the pool chosen by the day number. */
export function questsFor(day: number, p: Progress = P): Quest[] {
  const pool = QUEST_POOL.filter((q) =>
    // A fact quest only while there is a new fact to read (or one was already read today).
    q.id !== 'fact' || Object.keys(p.facts).length < FACTS.length || (p.quest.day === day && p.quest.facts > 0))
  const r = mulberry32(day * 7919 + 17)
  const picked: Quest[] = []
  while (picked.length < QUESTS_PER_DAY - 1 && pool.length) picked.push(pool.splice(Math.floor(r() * pool.length), 1)[0])
  return [XP, ...picked]
}

export interface QuestRow {
  quest: Quest
  have: number
  need: number
  done: boolean
  claimed: boolean
}

/** Today's quests with their progress, for the Practice tab. */
export function questRows(): QuestRow[] {
  const day = today()
  const q = P.quest.day === day ? P.quest : { day, lessons: 0, reviewed: 0, spoke: 0, facts: 0, claimed: [] }
  return questsFor(day).map((quest) => {
    const need = Math.max(1, quest.target(P))
    const have = Math.min(need, quest.progress(P, q))
    return { quest, have, need, done: have >= need, claimed: q.claimed.includes(quest.id) }
  })
}

/** Marks today's all-quests bonus as taken, in the same claimed list (so it merges like a quest). */
export const BONUS_ID = 'all'
/** True once today's three quests were all claimed and the bonus (fish and a free double-XP boost) given. */
export const bonusTaken = () => P.quest.day === today() && P.quest.claimed.includes(BONUS_ID)

/**
 * Take a finished quest's reward: a heart (or QUEST_XP when hearts are full) and FISH.quest fish. It counts towards
 * the monthly challenge. Claiming the last of the day's quests also gives FISH.allQuests fish and a free
 * 15-minute double-XP boost. Null if not claimable.
 */
export function claimQuest(id: string, now = Date.now()): 'heart' | 'xp' | null {
  const row = questRows().find((r) => r.quest.id === id)
  if (!row || !row.done || row.claimed) return null
  const q = questToday()
  q.claimed.push(id)
  earnFish(FISH.quest)
  countMonthQuest(q.day)
  let got: 'heart' | 'xp'
  if (!P.settings.relaxed && P.hearts < MAX_HEARTS) { gainHeart(); got = 'heart' } else { addXp(QUEST_XP); got = 'xp' }
  if (!q.claimed.includes(BONUS_ID) && questRows().every((r) => r.claimed)) {
    q.claimed.push(BONUS_ID)
    earnFish(FISH.allQuests)
    startBoost(P, now)
  }
  return got
}
