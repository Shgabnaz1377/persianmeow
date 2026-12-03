/**
 * Translations of the Persian course's English side into another learner language (first: Italian).
 * The Persian, Finglish and audio never change; only meanings, explanations and questions do.
 * One file per level (it/a1.ts …), exporting Record<unit id, UnitTr>. Checked by validateTranslation().
 */

/** One Persian phrase and its meaning in the learner's language. `fa` must match the course exactly. */
export interface PhraseTr {
  fa: string
  /** The meaning, e.g. 'ciao' or 'Mi chiamo Sara'. Lowercase for single words (except names). */
  it: string
  /** Other accepted typed answers. */
  alt?: string[]
  /** The course's note, translated (only when the course has one). */
  note?: string
}

export interface UnitTr {
  title: string
  /** Can-do statement: 'Sai salutare le persone…' */
  can: string
  /** Same HTML allowance and Finglish rule as the course tip. */
  tip: string
  /** Same order as the unit's words. */
  words: PhraseTr[]
  /** Same order as the unit's sentences. */
  sentences: PhraseTr[]
  grammar: GrammarTr
  /** The second grammar point (Unit.grammar2), when the unit has one. */
  grammar2?: GrammarTr
  /** Same order as the unit's dialogue lines (speaker names stay). */
  dialogue?: PhraseTr[]
  /** Same order as the unit's ta'ârof calls: meanings of the call, the reply and the wrong replies, and the note. */
  calls?: { call: string; reply: string; wrong: string[]; note: string }[]
  reading?: ReadingTr
  /** The second reading (Unit.reading2), when the unit has one. */
  reading2?: ReadingTr
}

export type CourseTr = Record<string, UnitTr>

/** A reading passage, translated. */
export interface ReadingTr {
  title: string
  /** Same order as the reading's paragraphs. */
  paragraphs: { it: string }[]
  /** Same order as the reading's questions; options in the same order (the answer index is unchanged). */
  questions: { q: string; options: string[] }[]
}

/** A grammar point, translated. */
export interface GrammarTr {
  title: string
  body: string
  /** Same order as grammar.examples. */
  examples: PhraseTr[]
  /** Same order as grammar.checks: question and explanation only (options are Persian and stay). */
  checks: { q: string; why: string }[]
  /** Same order as grammar.transforms: the meaning of the given and of the changed sentence. */
  transforms?: { from: string; to: string }[]
}
