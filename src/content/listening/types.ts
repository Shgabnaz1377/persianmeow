import type { DialogueLine, Level, Phrase } from '../types.ts'

/**
 * Real-speed listening (PersianMeow, A2–B2): everyday conversations and monologues in spoken Tehrani Persian,
 * recorded faster than the course's clear, slow voice (src/content/voices.ts, LISTENING_RATE), one clip per line
 * in each speaker's voice. The learner hears the whole piece without text first, answers the questions, then
 * reads the transcript (src/views/ListeningView.vue). Checked by validateListening (./validate.ts).
 */
export interface ListeningPiece {
  /** kebab-case, unique, prefixed with the level: 'a2-taxi'. Used in the URL: #/listening/a2-taxi. */
  id: string
  level: Exclude<Level, 'A1'>
  /** English title, e.g. 'A taxi to the station'. */
  title: string
  /** Persian title (colloquial is fine) and its Finglish. */
  fa: string
  tr: string
  /** One sentence, shown before listening: who is talking, where, and why. Says nothing the questions ask. */
  setting: string
  /**
   * 8–16 lines, 2–3 speakers from the cast (at most two of one gender, so each gets a voice of their own).
   * `fa` is written the way people say it (می‌رم، نمی‌دونم، خونه، کجاست، کتابو), as the course writes spoken
   * forms (src/content/spoken/); `tr` is its Finglish, which must line up with the script (npm run check:vowels)
   * and read every word the way the rest of the course does (npm run check:readings).
   */
  lines: DialogueLine[]
  /** 3–4 comprehension questions in English, answered from the audio alone. */
  questions: ListeningQuestion[]
  /** 3–5 phrases from the piece worth noticing, each exactly as it appears in a line. */
  phrases: KeyPhrase[]
}

export interface ListeningQuestion {
  q: string
  /** 3–4 options in English. */
  options: string[]
  /** Index into options of the right one. */
  answer: number
}

export interface KeyPhrase extends Phrase {
  /** What to notice: one short sentence (the written form, when it is used, what it really means). */
  note: string
}

/** The Italian side of a piece (src/content/i18n/it/listening.ts): same order and lengths as the piece. */
export interface ListeningTr {
  title: string
  setting: string
  /** Meanings of the lines, in order. */
  lines: string[]
  /** Questions and their options, in order (the answer index is unchanged). */
  questions: { q: string; options: string[] }[]
  /** `fa` must match the piece's phrase exactly. */
  phrases: { fa: string; it: string; note: string }[]
}
