import type { MustUse, WritingTask } from '@/content/types.ts'
import { normFa, normFinglish } from './grade.ts'

/**
 * Free writing (the unit's "Write" lesson): no grading, only a live word count and a checklist of the
 * words and structures to use, ticked as they appear. The learner then compares with the model answer
 * and rates themselves; what they wrote is kept in Progress.writing.
 */

const ARABIC_SCRIPT = /\p{Script=Arabic}/u
/** A run of letters or digits: one written word (ZWNJ keeps می‌خواهم one word). */
const WORD = /[\p{L}\p{N}\p{M}‌]+/gu

/** Words written so far: Persian or Finglish, punctuation ignored. */
export function countWords(text: string): number {
  return String(text ?? '').match(WORD)?.length ?? 0
}

/**
 * A text squashed for matching: words normalised (normFa for script, normFinglish for Latin) and joined
 * without spaces, with the offset where each word starts. Squashing lets می‌خواهم, می خواهم and میخواهم
 * meet; the word starts keep a form from matching in the middle of another word.
 */
interface Squashed { text: string; starts: Set<number> }

function squash(words: string[]): Squashed {
  let text = ''
  const starts = new Set<number>()
  for (const w of words) {
    if (!w) continue
    starts.add(text.length)
    text += w
  }
  return { text, starts }
}

const faWords = (s: string) => normFa(s).split(' ').filter(Boolean)
/** Finglish words: hyphens (ezâfe, mi-) split words too, so ketâb-e and mi-ram line up with ketâbe and miram. */
const latinWords = (s: string) => String(s ?? '').replace(/\p{Script=Arabic}+/gu, ' ').split(/[\s\-‐]+/).map(normFinglish).filter(Boolean)

/** The text, squashed once per script, to test every checklist item against. */
export interface Draft { fa: Squashed; latin: Squashed }

export function draftOf(text: string): Draft {
  return { fa: squash(faWords(text)), latin: squash(latinWords(text)) }
}

function has(s: Squashed, form: string): boolean {
  if (!form) return false
  for (const at of s.starts) if (s.text.startsWith(form, at)) return true
  return false
}

/** Whether the text uses an item: its script, its Finglish or one of its other forms, at the start of a word. */
export function uses(draft: Draft, item: MustUse): boolean {
  for (const form of [item.fa, item.tr, ...(item.also ?? [])]) {
    const script = ARABIC_SCRIPT.test(form)
    const want = script ? faWords(form).join('') : latinWords(form).join('')
    if (has(script ? draft.fa : draft.latin, want)) return true
  }
  return false
}

/** The checklist for a text: one flag per mustUse item, in order. */
export function checklist(task: WritingTask, text: string): boolean[] {
  const d = draftOf(text)
  return task.mustUse.map((m) => uses(d, m))
}

/** How the learner rated their own text after seeing the model. */
export type SelfRating = 'yes' | 'almost' | 'not-yet'
export const SELF_RATINGS: SelfRating[] = ['yes', 'almost', 'not-yet']

/** A text the learner wrote for a unit's task: kept so they can reread it on the unit page. */
export interface SavedWriting {
  text: string
  rating: SelfRating
  /** When it was saved (ms); the later copy wins a sync. */
  at: number
}
export type Writings = Record<string, SavedWriting>

/** Longest text kept (the box allows this much). */
export const MAX_WRITING = 4000

export function cleanWritings(raw: unknown): Writings {
  const out: Writings = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue
    const { text, rating, at } = v as Record<string, unknown>
    if (typeof text !== 'string' || !text.trim()) continue
    if (!SELF_RATINGS.includes(rating as SelfRating)) continue
    if (typeof at !== 'number' || !Number.isFinite(at) || at <= 0) continue
    out[id] = { text: text.slice(0, MAX_WRITING), rating: rating as SelfRating, at: Math.floor(at) }
  }
  return out
}

/** Two devices' texts: per unit, the one saved later wins. */
export function mergeWritings(a: unknown, b: unknown): Writings {
  const out = cleanWritings(b)
  for (const [id, v] of Object.entries(cleanWritings(a))) if (!out[id] || v.at >= out[id].at) out[id] = v
  return out
}
