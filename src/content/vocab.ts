/**
 * The vocabulary track: the dictionary's common words that the units do not teach, each given the CEFR level
 * at which a learner needs it (src/content/vocabLevels.ts, judged word by word like the standard learner word
 * lists). With the units' own words a learner knows about 600 words by the end of A1, 1,500 by A2, 2,700
 * by B1 and 4,300 by B2. Rare and literary words (C1) are left for later.
 *
 * Within a level, words come most common first: every dictionary topic file lists its words in that order,
 * so a word's place in its file (as a fraction of the file) says how common it is.
 *
 * Loaded lazily (LessonView, the home path counts), like the dictionary itself.
 *
 * Bego Ciao: the Italian dictionary (src/courses/begociao/dictionary/) is written one file per level, so a word's
 * level is its file's, and a word the units teach is matched without its article (la casa = casa).
 */
import type { Level, Word } from './types.ts'
import { DICTIONARY_FILES } from './dictionary/index.ts'
import { parseDictionary } from './dictionary/entry.ts'
import { dictKey } from './dictionary/rules.ts'
import { ALL_UNITS } from './course.ts'
import { VOCAB_IT } from './i18n/it/vocab.ts'
import { VOCAB_LEVELS } from './vocabLevels.ts'
import { APP_ID } from '../app.ts'
import { BEGO_DICTIONARY_FILES } from '../courses/begociao/dictionary/index.ts'

const BEGO = APP_ID === 'begociao'

/** Most new words a level's vocabulary track takes (the rest move to the next level). Bego's files are sized by hand. */
const LEVEL_MAX: Record<Level, number> = BEGO
  ? { A1: Infinity, A2: Infinity, B1: Infinity, B2: Infinity, C1: Infinity, C2: Infinity }
  : { A1: 340, A2: 630, B1: 960, B2: Infinity, C1: Infinity, C2: Infinity }

export interface VocabWord {
  /** Spaced-review key: 'v:' + Persian (no vowel marks) + '=' + English. */
  key: string
  level: Level
  word: Word
  /** Italian meaning, when written. */
  it?: string
}

const bare = BEGO
  ? (it: string) => it.toLowerCase().trim().replace(/^(?:il|lo|la|i|gli|le|un|uno|una)\s+|^(?:l|un)['’]\s*/, '').replace(/[\s’']/g, '')
  : (fa: string) => fa.replace(/[ً-ٰٟ‌ ]/g, '')

/** Persian words the units already teach (vowel marks and ZWNJ ignored). */
const taught = new Set(ALL_UNITS.flatMap((u) => u.words.map((w) => bare(w.fa))))

const ranked = Object.entries(BEGO ? BEGO_DICTIONARY_FILES : DICTIONARY_FILES).flatMap(([name, src]) => {
  const { entries } = parseDictionary(src, name)
  return entries.map((e, i) => ({ e, rank: i / entries.length, file: name, i }))
})
ranked.sort((a, b) => a.rank - b.rank || a.file.localeCompare(b.file) || a.i - b.i)

/** A word's level: judged word by word in PersianMeow, its file's level in Bego Ciao. */
const levelOf = (k: string, file: string): string | undefined => (BEGO ? file.toUpperCase() : VOCAB_LEVELS[k])

const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2']

/** The vocabulary track, by level, most common first, each Persian word once. */
export const VOCAB: VocabWord[] = (() => {
  const seenKey = new Set<string>()
  const seenFa = new Set<string>()
  const out: VocabWord[] = []
  for (const { e, file } of ranked) {
    const k = dictKey(e)
    const fa = bare(e.fa)
    const level = levelOf(k, file)
    // One meaning per Persian word: a second sense would be a confusing duplicate in a choice exercise.
    if (seenKey.has(k) || seenFa.has(fa) || taught.has(fa) || !LEVELS.includes(level as Level)) continue
    seenKey.add(k)
    seenFa.add(fa)
    out.push({ key: `v:${k}`, level: level as Level, word: { fa: e.fa, tr: e.tr, en: e.en, ...(e.alt?.length ? { alt: e.alt } : {}) }, it: VOCAB_IT[k] })
  }
  // A level holds at most LEVEL_MAX new words: its least common words move up a level, so the work is spread
  // evenly (judged A2 words alone would be over 1,000, B2 only about 400).
  out.sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level))
  for (let li = 0; li < LEVELS.length - 1; li++) {
    const here = out.filter((v) => v.level === LEVELS[li])
    here.slice(LEVEL_MAX[LEVELS[li]]).forEach((v) => { v.level = LEVELS[li + 1] })
    out.sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level))
  }
  return out
})()

export const VOCAB_BY_LEVEL: Record<Level, VocabWord[]> = Object.fromEntries(
  (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as Level[]).map((l) => [l, VOCAB.filter((v) => v.level === l)]),
) as Record<Level, VocabWord[]>
export const vocabByKey = new Map(VOCAB.map((v) => [v.key, v]))
