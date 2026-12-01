import type { InjectionKey } from 'vue'
import type { Word } from '@/content/types.ts'
import { ALL_WORDS } from '@/content/course.ts'
import { APP } from '@/app.ts'
import { normFa } from './grade.ts'

/** One word of a sentence, normalised for lookup (letter variants, marks, punctuation; case for Italian). */
export const normToken = (s: string) =>
  APP.target === 'fa' ? normFa(s) : String(s ?? '').toLowerCase().replace(/[^\p{L}\p{N}'’]+/gu, ' ').trim()

let index: Map<string, Word> | null = null

/** The course word written as this token (single words only; the first unit that teaches it wins). */
export function lookupWord(token: string): Word | undefined {
  if (!index) {
    index = new Map()
    for (const { word } of ALL_WORDS) {
      const k = normToken(word.fa)
      if (k && !k.includes(' ') && !index.has(k)) index.set(k, word)
    }
  }
  const k = normToken(token)
  return k ? index.get(k) : undefined
}

export interface Token {
  text: string
  word?: Word
}

/** A sentence split at spaces, each piece with the course word it is, if any. */
export function tokenize(text: string): Token[] {
  return text.split(/\s+/).filter(Boolean).map((piece) => ({ text: piece, word: lookupWord(piece) }))
}

/** Provided as true by the lesson player in hard mode and level tests: no tap-a-word meanings there. */
export const HINTS_OFF: InjectionKey<boolean> = Symbol('hints-off')
