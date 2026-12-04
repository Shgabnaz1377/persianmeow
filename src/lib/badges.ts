import { ALL_WORDS, LEVELS } from '@/content/course.ts'
import { LETTER_GROUPS } from '@/content/alphabet.ts'
import { APP_FACTS } from '@/content/facts.ts'
import { APP_IDIOMS } from '@/content/idioms.ts'
import { t } from '@/i18n/index.ts'
import { isLearned } from './srs.ts'
import type { Progress } from './store.ts'

/**
 * Achievements. Each badge is worked out from the saved progress alone (nothing new is stored or
 * synced), so a badge earned on one device shows on every device once progress is merged.
 */
export interface Badge {
  id: string
  icon: string
  /** Name and how-to-earn hint, translated when read (t() is reactive to the language). */
  name: () => string
  hint: () => string
  earned: (s: BadgeStats) => boolean
}

/** The numbers badges are judged on, computed once per check. */
export interface BadgeStats {
  lessons: number
  alphabet: boolean
  bestStreak: number
  xp: number
  learned: number
  levels: number
  facts: number
  idioms: number
}

export function badgeStats(p: Progress): BadgeStats {
  return {
    lessons: Object.keys(p.done).length,
    alphabet: LETTER_GROUPS.every((_, i) => p.done[`alphabet/${i}`]),
    bestStreak: p.bestStreak,
    xp: p.xp,
    learned: ALL_WORDS.filter((w) => p.cards[w.key] && isLearned(p.cards[w.key])).length,
    levels: Object.keys(p.passed).length,
    facts: Object.keys(p.facts ?? {}).length,
    idioms: Object.keys(p.idioms ?? {}).length,
  }
}

const ALL: Badge[] = [
  { id: 'first-lesson', icon: 'check', name: () => t('First steps'), hint: () => t('Finish your first lesson.'), earned: (s) => s.lessons >= 1 },
  { id: 'lessons-10', icon: 'book', name: () => t('Getting going'), hint: () => t('Finish 10 lessons.'), earned: (s) => s.lessons >= 10 },
  { id: 'lessons-50', icon: 'book', name: () => t('Bookworm'), hint: () => t('Finish 50 lessons.'), earned: (s) => s.lessons >= 50 },
  { id: 'alphabet', icon: 'letter', name: () => t('Letter by letter'), hint: () => t('Finish every alphabet lesson.'), earned: (s) => s.alphabet },
  { id: 'streak-3', icon: 'flame', name: () => t('Warming up'), hint: () => t('Reach a 3-day streak.'), earned: (s) => s.bestStreak >= 3 },
  { id: 'streak-7', icon: 'flame', name: () => t('One full week'), hint: () => t('Reach a 7-day streak.'), earned: (s) => s.bestStreak >= 7 },
  { id: 'streak-30', icon: 'flame', name: () => t('On fire'), hint: () => t('Reach a 30-day streak.'), earned: (s) => s.bestStreak >= 30 },
  { id: 'xp-100', icon: 'star', name: () => t('Hundred club'), hint: () => t('Earn 100 XP.'), earned: (s) => s.xp >= 100 },
  { id: 'xp-1000', icon: 'star', name: () => t('XP collector'), hint: () => t('Earn 1000 XP.'), earned: (s) => s.xp >= 1000 },
  { id: 'words-25', icon: 'bolt', name: () => t('First words'), hint: () => t('Learn 25 words.'), earned: (s) => s.learned >= 25 },
  { id: 'words-100', icon: 'bolt', name: () => t('Word hoard'), hint: () => t('Learn 100 words.'), earned: (s) => s.learned >= 100 },
  { id: 'words-500', icon: 'bolt', name: () => t('Walking dictionary'), hint: () => t('Learn 500 words.'), earned: (s) => s.learned >= 500 },
  { id: 'level-1', icon: 'trophy', name: () => t('Level up'), hint: () => t('Pass a level test.'), earned: (s) => s.levels >= 1 },
  { id: 'level-all', icon: 'trophy', name: () => t('Top of the class'), hint: () => t('Pass every level test.'), earned: (s) => s.levels >= LEVELS.length },
  { id: 'facts-10', icon: 'chart', name: () => t('Curious cat'), hint: () => t('Read 10 “Did you know?” facts.'), earned: (s) => s.facts >= 10 },
  { id: 'idioms-10', icon: 'heart', name: () => t('Idiom lover'), hint: () => t('Learn 10 idioms.'), earned: (s) => s.idioms >= 10 },
]

/**
 * The badges this app offers: the facts and idioms ones where the app has enough of that content to earn them
 * (both apps do: Bego Ciao reads its own Italian facts and idioms, src/courses/begociao/).
 */
export const BADGES: Badge[] = ALL.filter((b) =>
  (!b.id.startsWith('facts') || APP_FACTS.length >= 10) && (!b.id.startsWith('idioms') || APP_IDIOMS.length >= 10))

/** Ids of the badges this progress has earned. */
export function earnedBadges(p: Progress): string[] {
  const s = badgeStats(p)
  return BADGES.filter((b) => b.earned(s)).map((b) => b.id)
}

/** Badges p has earned that were not in `before` (for the lesson-end message). */
export function newBadges(before: string[], p: Progress): Badge[] {
  const had = new Set(before)
  const s = badgeStats(p)
  return BADGES.filter((b) => !had.has(b.id) && b.earned(s))
}
