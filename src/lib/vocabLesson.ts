/**
 * "More words" lessons: the vocabulary track of a level (src/content/vocab.ts), a few new words at a time,
 * with the level's due words reviewed in the same round. Each word has its own spaced-review card ('v:…'),
 * so the learner sees how many of the level's words they really know.
 */
import type { Level, Word } from '@/content/types.ts'
import { VOCAB_BY_LEVEL, type VocabWord } from '@/content/vocab.ts'
import { lang } from '@/i18n/index.ts'
import { enToFa, faToEn, listenEx, matchEx, newWordCard, typeEx, wordAgainEx, type Ex, type LessonOptions } from './exercises.ts'
import { shuffle } from './random.ts'
import { isDue, isLearned, type Card } from './srs.ts'

/** New words per round, and due words reviewed alongside them. */
export const VOCAB_NEW = 5
export const VOCAB_DUE = 6
/** Unit id given to vocabulary words (no pictures, no unit pool). */
const VOCAB_UNIT = 'vocab'

/** The word as the learner sees it: its meaning in the learner's language. */
export function vocabWord(v: VocabWord): Word {
  if (lang() !== 'it' || !v.it) return v.word
  // "ombra (anche: ombreggiatura)": the extra meanings are accepted answers, not shown (as `alt` in English).
  const m = /^(.*?)\s*\(anche: ([^)]*)\)\s*$/.exec(v.it)
  return m ? { fa: v.word.fa, tr: v.word.tr, en: m[1], alt: m[2].split(/,\s*/) } : { fa: v.word.fa, tr: v.word.tr, en: v.it }
}

export interface VocabState {
  total: number
  /** Met at least once. */
  seen: number
  /** Answered right on two separate days (box 2+). */
  learned: number
  due: number
}

export function vocabState(level: Level, cards: Record<string, Card>, today: number): VocabState {
  const pool = VOCAB_BY_LEVEL[level]
  let seen = 0
  let learned = 0
  let due = 0
  for (const v of pool) {
    const c = cards[v.key]
    if (!c) continue
    seen++
    if (isLearned(c)) learned++
    if (isDue(c, today)) due++
  }
  return { total: pool.length, seen, learned, due }
}

/** One round: up to VOCAB_NEW new words (shown, then asked) and up to VOCAB_DUE due ones. */
export function vocabLesson(level: Level, cards: Record<string, Card>, today: number, o: LessonOptions): Ex[] {
  const pool = VOCAB_BY_LEVEL[level]
  const due = pool
    .filter((v) => cards[v.key] && isDue(cards[v.key], today))
    .sort((a, b) => cards[a.key].box - cards[b.key].box || cards[a.key].due - cards[b.key].due)
    .slice(0, VOCAB_DUE)
  const firstNew = pool.findIndex((v) => !cards[v.key])
  const fresh = firstNew < 0 ? [] : pool.slice(firstNew).filter((v) => !cards[v.key]).slice(0, VOCAB_NEW)
  if (!fresh.length && !due.length) return []

  const shown = new Map<string, Word>()
  const w = (v: VocabWord) => {
    let x = shown.get(v.key)
    if (!x) shown.set(v.key, (x = vocabWord(v)))
    return x
  }
  // Wrong options come from the words around these ones in the level (similar difficulty), never the whole list.
  const at = Math.max(0, firstNew < 0 ? 0 : firstNew - 20)
  const others = [...fresh, ...due, ...pool.slice(at, at + 40)].map(w)

  const ex: Ex[] = []
  // New words: met first, then asked once (that answer starts the word's review card).
  for (const v of fresh) {
    ex.push(newWordCard(w(v), VOCAB_UNIT))
    ex.push(faToEn(w(v), others, { srs: v.key }))
  }
  if (fresh.length >= 4) ex.push(matchEx(fresh.map(w)))
  // Due words, in different ways; the new words once more the other way round (no card update: one per day).
  const later: Ex[] = due.map((v, i) => {
    const x = w(v)
    if (cards[v.key].box >= 2 && i % 2 === 0) return wordAgainEx(x, VOCAB_UNIT, o, v.key)
    const k = i % 3
    if (k === 0) return enToFa(x, others, { srs: v.key })
    if (k === 1) return o.hasVoice ? listenEx(x, others, { srs: v.key }) : faToEn(x, others, { srs: v.key })
    return typeEx(x, { srs: v.key })
  })
  for (const v of fresh) later.push(enToFa(w(v), others))
  return [...ex, ...shuffle(later)]
}
