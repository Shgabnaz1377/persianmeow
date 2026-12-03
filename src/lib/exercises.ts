import type { DialogueLine, GrammarPoint, Level, Phrase, Sentence, Unit, Word, WritingTask } from '@/content/types.ts'
import { ALL_UNITS, ALL_WORDS, LEVELS, type LessonKind, type WordRef, unitById, wordByKey, wordsFor } from '@/content/course.ts'
import { LETTERS, LETTER_GROUPS, letterByFa, letterForms, type Letter } from '@/content/alphabet.ts'
import { stripPunct } from '@/content/validate.ts'
import { acceptedForms, diffWords, gradeDictation, gradeProduced, gradeSpoken, gradeTyped, gradeWord, type WordDiff } from './grade.ts'
import { sentenceKey } from './mistakes.ts'
import { SPOKEN_SHOWN } from '@/content/spoken/index.ts'
import { APP } from '@/app.ts'
import { chance, pick, pickOne, shuffle } from './random.ts'
import { t } from '@/i18n/index.ts'
import { dialogueVoices, type VoiceId } from '@/content/speakers.ts'
import { castMember } from '@/content/cast.ts'
import { sentenceSpeaker } from '@/content/sentenceSpeakers.ts'
import { pictureFor } from '@/content/pictures.ts'
import { callsLesson, gradeAnyPersian, transformExercises } from './drills.ts'

/** Something shown on screen: Persian with transliteration, English, or both. */
export interface Shown {
  fa?: string
  tr?: string
  en?: string
  /** Hide the transliteration (letters, where it would give the answer away). */
  hideTr?: boolean
  /** Sentences and dialogue lines: the speaker's voice (right gender). Words use the narrator. */
  voice?: VoiceId
  /** The cast member who says it (shown as a talking bust), if any. */
  speaker?: string
  /** A picture (emoji) of the thing: picture exercises show it as a card or as the prompt. */
  emoji?: string
}

/** Who says a lesson sentence, and in which voice (src/content/sentenceSpeakers.ts). */
function saidBy(p: Phrase, unitId?: string): { speaker?: string; voice?: VoiceId } {
  const c = unitId ? sentenceSpeaker(p, unitId) : undefined
  return c ? { speaker: c.name, voice: c.gender } : {}
}

export interface Prompt extends Shown {
  digit?: string
  /** Persian text to read aloud; a listening prompt shows only the play buttons. */
  audio?: string
  listen?: boolean
  who?: string
  passage?: Phrase[]
  /** No tap-a-word meanings (hard mode, or where they would give the answer away). */
  noHints?: boolean
}

export interface ChoiceEx {
  kind: 'choice'
  title: string
  prompt: Prompt
  options: Shown[]
  answer: number
  /** Options are Persian (laid out as cards). */
  faOptions: boolean
  /** Shown in the feedback bar after answering. */
  reveal?: Shown
  note?: string
  /** Spaced-review card this exercise updates. */
  srs?: string
  /** What each option means (a word's Persian and meaning), shown when that option was picked wrongly. */
  glosses?: (Shown | undefined)[]
  /** Show the reveal even after a right answer (true/false, fill the gap). */
  alwaysReveal?: boolean
  /** Key for "Your mistakes" when it is not a review card (a sentence: lib/mistakes.ts sentenceKey). */
  item?: string
}

export interface MatchEx {
  kind: 'match'
  title: string
  pairs: { fa: string; tr: string; en: string }[]
  hideTr?: boolean
}

export interface BuildTile {
  key: string
  fa?: string
  tr?: string
  en?: string
}

export interface BuildEx {
  kind: 'build'
  title: string
  to: 'en' | 'fa'
  sentence: Sentence
  tiles: BuildTile[]
  target: string[]
  note?: string
  /** The cast member who says the sentence, and their voice. */
  speaker?: string
  voice?: VoiceId
  /** Hard mode: no Finglish on the sentence or the tiles. */
  hideTr?: boolean
  item?: string
}

export interface TypeEx {
  kind: 'type'
  title: string
  prompt: Prompt
  accepted: string[]
  reveal: Shown
  note?: string
  srs?: string
  /** Listen and type: the answer is the Persian itself, typed in script or Finglish. */
  dictation?: { fa: string; tr: string }
  /** "Change it" and call and response: the answer is Persian (script or Finglish), any one of these. */
  answers?: { fa: string; tr: string }[]
  /** "Change it": the sentence as given, so typing it back unchanged never passes as a typo. */
  unchanged?: { fa: string; tr: string }
  item?: string
}

/** Say it: the learner reads the prompt aloud and speech recognition checks it (never blocks a lesson). */
export interface SpeakEx {
  kind: 'speak'
  title: string
  prompt: Prompt
  /** What may be heard: the written sentence and, where there is one, its everyday spoken form. */
  accepted: string[]
  reveal: Shown
  srs?: string
  item?: string
}

export interface CardEx {
  kind: 'card'
  title: string
  html?: string
  examples?: Phrase[]
  passage?: Phrase[]
  dialogue?: DialogueLine[]
  /** The unit the dialogue belongs to, so each speaker gets their own voice. */
  unitId?: string
  /** A new word met for the first time: shown big (with its picture, if any) and played. */
  word?: Shown
}

/** A line someone else says before the learner's turn in a role-play. */
export interface SaidLine extends Phrase {
  who: string
  voice?: VoiceId
  /** The cast member's face, when the speaker is one of the cast. */
  speaker?: string
}

/**
 * Produce it: the learner says (speech recognition) or types (script or Finglish) a whole sentence from its
 * meaning. Used for role-play turns, typed translation and the speaking part of level tests.
 */
export interface ProduceEx {
  kind: 'produce'
  title: string
  /** The cue: the meaning to put into the target language, and whose line it is in a role-play. */
  prompt: Prompt
  /** Role-play: the other speaker's lines just before this turn, played and shown first. */
  before?: SaidLine[]
  /** Every accepted form: the sentence, its everyday spoken form and its Finglish (Persian). */
  forms: string[]
  /** The model answer, shown and played after the turn (in the speaker's voice). */
  reveal: Shown
  /** The answer may be said into the microphone (speech recognition works here); typing always works. */
  speech: boolean
  /** Role-play turn: a miss costs no heart and is not repeated (it is practice, not a test). */
  soft?: boolean
  /** The learner's part in a role-play. */
  role?: string
  note?: string
  item?: string
  /** Word recall: a single word from its meaning (or picture), graded leniently (grade.ts gradeWord). */
  word?: boolean
  /** Spaced-review card this exercise updates (word recall). */
  srs?: string
}

/**
 * Free writing (the unit's "Write" lesson): the learner writes, watches the checklist tick, compares with the
 * model answer and rates themselves. Nothing is graded; the answer is the self-rating (lib/writing.ts).
 */
export interface WriteEx {
  kind: 'write'
  title: string
  task: WritingTask
  unitId: string
}

export type Ex = ChoiceEx | MatchEx | BuildEx | TypeEx | CardEx | SpeakEx | ProduceEx | WriteEx
/** What speech recognition heard (alternatives one per line), as opposed to a typed answer. */
export interface Heard { heard: string }
export type Answer = number | number[] | string | Heard | 'done' | null

export interface Grade {
  ok: boolean
  note?: string
  /** Typed or said sentences: the answer lined up word by word against the model (what was missing or extra). */
  diff?: WordDiff[]
}

export function grade(ex: Ex, answer: Answer): Grade {
  switch (ex.kind) {
    case 'choice':
      return { ok: answer === ex.answer }
    case 'match':
    case 'card':
    case 'write':
      return { ok: true }
    case 'speak':
      // 'done' = skipped (no microphone, "can't speak now"): it never counts against the learner.
      return { ok: answer === 'done' || (typeof answer === 'string' && gradeSpoken(answer, ex.accepted)) }
    case 'type': {
      const typed = typeof answer === 'string' ? answer : ''
      const r = ex.dictation ? gradeDictation(typed, ex.dictation.fa, ex.dictation.tr)
        : ex.answers ? gradeAnyPersian(typed, ex.answers, ex.unchanged) : gradeTyped(typed, ex.accepted)
      // A missed dictation of a phrase shows which words differed.
      const diff = ex.dictation && !r.ok && typed.trim() && /\s/.test(ex.dictation.fa)
        ? diffWords(typed, /\p{Script=Arabic}/u.test(typed) ? ex.dictation.fa : ex.dictation.tr) : undefined
      return r.typo ? { ok: true, note: t('Watch the spelling: “{w}”.', { w: r.typo }) } : { ok: r.ok, diff }
    }
    case 'produce': {
      const heard = typeof answer === 'object' && answer !== null && !Array.isArray(answer) ? answer.heard : undefined
      const typed = heard ?? (typeof answer === 'string' && answer !== 'done' ? answer : '')
      if (ex.word) {
        const w = gradeWord(typed, ex.forms, { heard: heard !== undefined, target: APP.target })
        return w.typo && heard === undefined ? { ok: true, note: t('Watch the spelling: “{w}”.', { w: w.typo }) } : { ok: w.ok }
      }
      const r = gradeProduced(typed, ex.forms, { heard: heard !== undefined })
      return { ok: r.ok, diff: r.diff }
    }
    case 'build': {
      const picked = Array.isArray(answer) ? answer.map((i) => ex.tiles[i]?.key ?? '') : []
      const norm = (xs: string[]) => xs.join(' ').toLowerCase()
      return { ok: norm(picked) === norm(ex.target) }
    }
  }
}

/* ---------- Option helpers ---------- */

const uniqBy = <T>(items: T[], key: (t: T) => string) => {
  const seen = new Set<string>()
  return items.filter((t) => {
    const k = key(t)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

/** Four options with distinct Persian and English: the item plus three from the pool (topped up from the whole course). */
export function optionsFor<T extends Phrase>(item: T, pool: readonly T[], fallback: readonly Phrase[] = ALL_WORDS.map((w) => w.word)): Phrase[] {
  const out: Phrase[] = [item]
  for (const cand of [...shuffle(pool), ...shuffle(fallback)]) {
    if (out.length >= 4) break
    if (!out.some((o) => o.en === cand.en || o.fa === cand.fa)) out.push(cand)
  }
  return shuffle(out)
}

const show = (p: Phrase): Shown => ({ fa: p.fa, tr: p.tr, en: p.en })
const srsKey = (u: Unit, w: Word) => `${u.id}:${w.fa}`

/* ---------- Word exercises ---------- */

export function faToEn(w: Word, pool: readonly Word[], opts: { srs?: string } = {}): ChoiceEx {
  const options = optionsFor(w, pool)
  return {
    kind: 'choice', title: t('What does this mean?'), prompt: { fa: w.fa, tr: w.tr, audio: w.fa },
    options: options.map((o) => ({ en: o.en })), answer: options.indexOf(w), faOptions: false,
    reveal: show(w), note: w.note, glosses: options.map(show), ...opts,
  }
}

export function enToFa(w: Word, pool: readonly Word[], opts: { srs?: string } = {}): ChoiceEx {
  const options = optionsFor(w, pool)
  return {
    kind: 'choice', title: t('Which one means “{w}”?', { w: w.en }), prompt: {},
    options: options.map((o) => ({ fa: o.fa, tr: o.tr })), answer: options.indexOf(w), faOptions: true,
    reveal: show(w), note: w.note, glosses: options.map(show), ...opts,
  }
}

export function listenEx(w: Word, pool: readonly Word[], opts: { srs?: string } = {}): ChoiceEx {
  const options = optionsFor(w, pool)
  return {
    kind: 'choice', title: t('Listen, then pick the meaning'), prompt: { audio: w.fa, listen: true },
    options: options.map((o) => ({ en: o.en })), answer: options.indexOf(w), faOptions: false,
    reveal: show(w), glosses: options.map(show), ...opts,
  }
}

export function digitEx(w: Word, pool: readonly Word[]): ChoiceEx {
  const numbers = pool.filter((p) => p.digit)
  const options = optionsFor(w, numbers.length >= 4 ? numbers : pool)
  return {
    kind: 'choice', title: t('Which number is this?'), prompt: { digit: w.digit },
    options: options.map((o) => ({ en: o.en })), answer: options.indexOf(w), faOptions: false, reveal: show(w),
  }
}

export function typeEx(w: Word, opts: { srs?: string } = {}): TypeEx {
  return {
    kind: 'type', title: t('Write this in English'), prompt: { fa: w.fa, tr: w.tr, audio: w.fa },
    accepted: acceptedForms(w.en, w.alt), reveal: show(w), note: w.note, ...opts,
  }
}

export function matchEx(items: readonly Phrase[], opts: { hideTr?: boolean } = {}): MatchEx {
  const pairs = uniqBy(uniqBy(shuffle(items), (p) => p.fa), (p) => p.en).slice(0, 5)
  return { kind: 'match', title: t('Tap the matching pairs'), pairs: pairs.map(show) as MatchEx['pairs'], ...opts }
}

/* ---------- Picture exercises (src/content/pictures.ts) ---------- */

/** Units whose words may be pictured: A1–A2 of the course (in tracks and later levels a mapped word can mean
 * something abstract, like چشم "certainly"). */
const PICTURE_UNITS = new Set(LEVELS.filter((l) => l.level === 'A1' || l.level === 'A2').flatMap((l) => l.units.map((u) => u.id)))

/** The picture of a word in a unit, if the unit is pictured and the word has one. */
export const pictureOf = (w: Word, unitId: string) => (PICTURE_UNITS.has(unitId) ? pictureFor(w.fa, APP.target) : undefined)

/** The word and up to 3 other pictured words with different pictures and meanings, shuffled; null under 3. */
function pictureOptions(w: Word, pool: readonly Word[], unitId: string): { word: Word; emoji: string }[] | null {
  const own = pictureOf(w, unitId)
  if (!own) return null
  const out = [{ word: w, emoji: own }]
  for (const c of shuffle(pool)) {
    if (out.length >= 4) break
    const e = pictureOf(c, unitId)
    if (e && !out.some((o) => o.emoji === e || o.word.fa === c.fa || o.word.en === c.en)) out.push({ word: c, emoji: e })
  }
  return out.length >= 3 ? shuffle(out) : null
}

/** "Which one is …?": the word (read aloud), and 3–4 pictures to pick from. */
export function pickPictureEx(w: Word, pool: readonly Word[], unitId: string, opts: { srs?: string } = {}): ChoiceEx | null {
  const options = pictureOptions(w, pool, unitId)
  if (!options) return null
  return {
    kind: 'choice', title: t('Which one is it?'), prompt: { fa: w.fa, tr: w.tr, audio: w.fa },
    options: options.map((o) => ({ emoji: o.emoji })), answer: options.findIndex((o) => o.word === w), faOptions: true,
    reveal: { ...show(w), emoji: options.find((o) => o.word === w)!.emoji }, glosses: options.map((o) => ({ ...show(o.word), emoji: o.emoji })), ...opts,
  }
}

/** "What is this?": a picture, and 3–4 words to pick from. */
export function namePictureEx(w: Word, pool: readonly Word[], unitId: string, opts: { srs?: string } = {}): ChoiceEx | null {
  const options = pictureOptions(w, pool, unitId)
  if (!options) return null
  const emoji = options.find((o) => o.word === w)!.emoji
  return {
    kind: 'choice', title: t('What is this?'), prompt: { emoji },
    options: options.map((o) => ({ fa: o.word.fa, tr: o.word.tr })), answer: options.findIndex((o) => o.word === w), faOptions: true,
    reveal: { ...show(w), emoji }, glosses: options.map((o) => show(o.word)), ...opts,
  }
}

/** Picture exercises for a words lesson with at least 3 pictured words: one of each kind, on different words. */
export function pictureExercises(u: Unit, words: readonly Word[]): ChoiceEx[] {
  const pictured = shuffle(words.filter((w) => pictureOf(w, u.id)))
  if (pictured.length < 3) return []
  const [a, b] = pictured
  return [pickPictureEx(a, pictured, u.id, { srs: srsKey(u, a) }), namePictureEx(b, pictured, u.id, { srs: srsKey(u, b) })]
    .filter((e): e is ChoiceEx => !!e)
}

/* ---------- Word recall: say or type the word ---------- */

/** A new word, met before anything asks for it: big, with its picture where it has one, and played. */
export function newWordCard(w: Word, unitId: string): CardEx {
  return { kind: 'card', title: t('New word'), word: { ...show(w), emoji: pictureOf(w, unitId) } }
}

const meaningKey = (s: string) => s.trim().toLowerCase()

/**
 * Every form a recalled word counts in: the word, its everyday spoken form and its Finglish (Persian), and any
 * other course word given exactly this meaning (مرسی and ممنون both answer "thank you"). The word comes first.
 */
export function wordForms(w: Word): string[] {
  const words = ALL_WORDS.map((r) => r.word)
  const want = meaningKey(w.en)
  const same = words.filter((x) => x.fa !== w.fa && [x.en, ...(x.alt ?? [])].some((m) => meaningKey(m) === want))
  // An everyday spoken form that the course teaches as its own word, with another meaning ("I want (spoken)"
  // next to "I want (written)"), is not this word.
  const own = (x: Word) => producedForms(x).filter((f) => f === x.fa || f === x.tr || !words.some((y) => y.fa === f && meaningKey(y.en) !== meaningKey(x.en)))
  return [...new Set([...own(w), ...same.flatMap(own)])]
}

/**
 * Recall: the meaning (and the picture, where the word has one) is shown, and the learner says the word (speech
 * recognition, where it works) or types it (script or Finglish; Italian in Bego Ciao). The word is shown and
 * played afterwards (LessonView, as for every produced answer).
 */
export function recallEx(w: Word, unitId: string, opts: { srs?: string; speech?: boolean } = {}): ProduceEx {
  const speech = !!opts.speech
  return {
    kind: 'produce', title: speech ? t('Say it in Persian, or type it') : t('Type this in Persian'),
    prompt: { en: w.en, emoji: pictureOf(w, unitId) }, forms: wordForms(w), reveal: show(w), speech, word: true,
    note: w.note, srs: opts.srs,
  }
}

/** Listen and say: the word's recording plays, and the learner repeats it (speech recognition). */
export function listenSayEx(w: Word, opts: { srs?: string } = {}): SpeakEx {
  return { ...speakEx(w, opts), title: t('Listen, then say it'), prompt: { audio: w.fa, listen: true } }
}

/**
 * A word produced once more: heard and repeated where speech recognition works, else heard and typed
 * (dictation), else recalled from its meaning again. It is never left out for want of a microphone or audio.
 */
export function wordAgainEx(w: Word, unitId: string, o: LessonOptions, srs?: string): Ex {
  if (canSayIt(o, w.fa)) return listenSayEx(w, { srs })
  if (canDictate(o, w.fa)) return dictationEx(w, { srs })
  return recallEx(w, unitId, { srs, speech: !!o.canSay })
}

/** Recall of the word behind a review key, if it is a course word. */
const recallOf = (srs: string, o: LessonOptions) => {
  const r = wordByKey.get(srs)
  return r ? recallEx(r.word, r.unit.id, { srs, speech: !!o.canSay }) : null
}

/** "Can't listen now": a heard word becomes recall from its meaning; other listening items are left out (null). */
export function withoutListening(ex: Ex, o: LessonOptions): Ex | null {
  const listens = (ex.kind === 'choice' && !!ex.prompt.listen) || (ex.kind === 'type' && !!ex.dictation) || (ex.kind === 'speak' && !!ex.prompt.listen)
  if (!listens) return ex
  return ex.kind !== 'choice' && ex.srs ? recallOf(ex.srs, o) : null
}

/** "Can't speak now": a word to say becomes a dictation (or typed recall); a recall is typed; sentences to say are left out. */
export function withoutSpeaking(ex: Ex, o: LessonOptions): Ex | null {
  if (ex.kind === 'produce' && ex.word && ex.speech) return { ...ex, speech: false, title: t('Type this in Persian') }
  if (ex.kind !== 'speak') return ex
  const r = ex.srs ? wordByKey.get(ex.srs) : undefined
  if (!r) return null
  return canDictate(o, r.word.fa) ? dictationEx(r.word, { srs: ex.srs }) : recallEx(r.word, r.unit.id, { srs: ex.srs })
}

/* ---------- Sentence exercises ---------- */

// Words of a meaning sentence (English, Italian or Persian; ZWNJ keeps Persian words like می‌خواهم whole).
const enWords = (en: string) => en.replace(/[^\p{L}\p{M}\p{N}‌'’ -]/gu, ' ').split(/\s+/).filter(Boolean)

export function buildToEn(s: Sentence, pool: readonly Phrase[], unitId?: string): BuildEx {
  const target = enWords(s.en)
  const inTarget = new Set(target.map((w) => w.toLowerCase()))
  const extras = uniqBy(
    shuffle(pool.flatMap((p) => enWords(p.en))).filter((w) => !inTarget.has(w.toLowerCase()) && /^[\p{L}\p{M}‌'’]+$/u.test(w)),
    (w) => w.toLowerCase(),
  ).slice(0, Math.min(4, Math.max(2, Math.ceil(target.length / 2))))
  return {
    kind: 'build', title: t('Translate this sentence'), to: 'en', sentence: s,
    tiles: shuffle([...target, ...extras].map((w) => ({ key: w, en: w }))), target, note: s.note, ...saidBy(s, unitId),
    item: unitId ? sentenceKey(unitId, s.fa) : undefined,
  }
}

export function buildToFa(s: Sentence, pool: readonly Word[], unitId?: string): BuildEx {
  const real = s.tiles.map((fa, i) => ({ key: fa, fa, tr: s.trTiles[i] }))
  const extras = shuffle(pool.filter((w) => !s.tiles.includes(w.fa) && !w.fa.includes(' ')))
    .slice(0, Math.min(3, Math.max(2, Math.ceil(s.tiles.length / 2))))
    .map((w) => ({ key: w.fa, fa: w.fa, tr: w.tr }))
  return {
    kind: 'build', title: t('Write this in Persian'), to: 'fa', sentence: s,
    tiles: shuffle([...real, ...extras]), target: s.tiles, note: s.note, ...saidBy(s, unitId),
    item: unitId ? sentenceKey(unitId, s.fa) : undefined,
  }
}

export function sentenceMeaning(s: Phrase, pool: readonly Phrase[], title = t('What does this mean?'), unitId?: string): ChoiceEx {
  const options = optionsFor(s, pool, pool)
  const by = saidBy(s, unitId)
  return {
    kind: 'choice', title, prompt: { fa: s.fa, tr: s.tr, audio: s.fa, ...by },
    options: options.map((o) => ({ en: o.en })), answer: options.indexOf(s), faOptions: false, reveal: { ...show(s), voice: by.voice },
    glosses: options.map(show),
  }
}

/* ---------- Newer exercise kinds ---------- */

/** "Does it mean …?": a word and a meaning that is right half the time. */
export function trueFalseEx(w: Word, pool: readonly Word[], opts: { srs?: string } = {}): ChoiceEx {
  const wrong = optionsFor(w, pool).find((o) => o.en !== w.en && o.fa !== w.fa)
  const meant = chance(0.5) || !wrong ? w : wrong
  return {
    kind: 'choice', title: t('Does it mean “{w}”?', { w: meant.en }), prompt: { fa: w.fa, tr: w.tr, audio: w.fa },
    options: [{ en: t('Yes') }, { en: t('No') }], answer: meant === w ? 0 : 1, faOptions: false,
    reveal: show(w), alwaysReveal: true, note: w.note, ...opts,
  }
}

/** A tile's Finglish without the linking ezâfe, so the right option does not stand out. */
const bareTr = (tr: string) => tr.replace(/-y?e$/, '')

/** Fill the gap: a known sentence with one word missing, and 4 words to choose from. */
export function fillGapEx(s: Sentence, pool: readonly Word[], unitId?: string): ChoiceEx | null {
  const known = new Set(pool.map((w) => w.fa))
  const slots = s.tiles.map((_, i) => i).filter((i) => !s.tiles[i].includes(' ') && s.tiles[i].length >= 2)
  if (s.tiles.length < 2 || !slots.length) return null
  const preferred = slots.filter((i) => known.has(s.tiles[i]))
  const gap = pickOne(preferred.length ? preferred : slots)
  const inSentence = new Set(s.tiles)
  const others = uniqBy(
    [...shuffle(pool), ...shuffle(ALL_WORDS.map((r) => r.word))].filter((w) => !w.fa.includes(' ') && !inSentence.has(w.fa)),
    (w) => w.fa,
  ).slice(0, 3)
  const right: Shown = { fa: s.tiles[gap], tr: bareTr(s.trTiles[gap] ?? '') }
  const options: Shown[] = shuffle([right, ...others.map((w) => ({ fa: w.fa, tr: w.tr }))])
  const meaning = (fa: string) => pool.find((w) => w.fa === fa) ?? ALL_WORDS.find((r) => r.word.fa === fa)?.word
  const by = saidBy(s, unitId)
  const blank = '_____'
  return {
    kind: 'choice', title: t('Fill in the gap'),
    prompt: { fa: s.tiles.map((x, i) => (i === gap ? blank : x)).join(' '), tr: s.trTiles.map((x, i) => (i === gap ? blank : x)).join(' '), en: s.en },
    options, answer: options.indexOf(right), faOptions: true, reveal: { ...show(s), voice: by.voice }, alwaysReveal: true,
    glosses: options.map((o) => { const w = o.fa ? meaning(o.fa) : undefined; return w ? show(w) : undefined }),
    note: s.note, item: unitId ? sentenceKey(unitId, s.fa) : undefined,
  }
}

/** Listen and type: a known word or short sentence, played from its recording, typed in Persian or Finglish. */
export function dictationEx(p: Phrase & { note?: string }, opts: { srs?: string; item?: string; voice?: VoiceId; speaker?: string } = {}): TypeEx {
  const { voice, speaker, ...keys } = opts
  return {
    kind: 'type', title: t('Type what you hear'), prompt: { audio: p.fa, listen: true, voice, speaker },
    accepted: [p.fa, p.tr], dictation: { fa: p.fa, tr: p.tr }, reveal: { ...show(p), voice }, note: p.note, ...keys,
  }
}

/** Say it out loud: graded by speech recognition where the browser has it (LessonOptions.canSay). */
export function speakEx(p: Phrase, opts: { srs?: string; item?: string; voice?: VoiceId; speaker?: string } = {}): SpeakEx {
  const { voice, speaker, ...keys } = opts
  const spoken = SPOKEN_SHOWN[p.fa]
  return {
    kind: 'speak', title: t('Say this out loud'), prompt: { fa: p.fa, tr: p.tr, audio: p.fa, voice, speaker },
    accepted: spoken ? [p.fa, spoken] : [p.fa], reveal: { ...show(p), voice }, ...keys,
  }
}

/** The forms a produced sentence is accepted in: written, its everyday spoken form, and Finglish (Persian only). */
export function producedForms(p: Phrase): string[] {
  if (APP.target !== 'fa') return [p.fa]
  const spoken = SPOKEN_SHOWN[p.fa]
  return spoken ? [p.fa, spoken, p.tr] : [p.fa, p.tr]
}

/** Typed translation: a sentence's meaning, to type in the target language (script, Finglish or the spoken form). */
export function translateEx(s: Sentence, unitId?: string): ProduceEx {
  const by = saidBy(s, unitId)
  return {
    kind: 'produce', title: t('Type this in Persian'), prompt: { en: s.en },
    forms: producedForms(s), reveal: { ...show(s), voice: by.voice }, speech: false, note: s.note,
    item: unitId ? sentenceKey(unitId, s.fa) : undefined,
  }
}

/** Listen to a sentence (its recording) and pick what it means. */
export function listenSentenceEx(s: Phrase, pool: readonly Phrase[], by: { speaker?: string; voice?: VoiceId } = {}): ChoiceEx {
  const options = optionsFor(s, pool, ALL_UNITS.flatMap((x) => x.sentences))
  return {
    kind: 'choice', title: t('Listen, then pick the meaning'), prompt: { audio: s.fa, listen: true, ...by },
    options: options.map((x) => ({ en: x.en })), answer: options.indexOf(s), faOptions: false, reveal: { ...show(s), voice: by.voice },
  }
}

/* ---------- Role-play ---------- */

/** The speakers of a unit's dialogue, in order of their first line. */
export const rolesOf = (u: Unit): string[] => [...new Set((u.dialogue ?? []).map((l) => l.who))]

/** The part given when the learner has not picked one: whoever has the most lines (the later speaker on a tie). */
export function defaultRole(u: Unit): string | undefined {
  const count = (who: string) => (u.dialogue ?? []).filter((l) => l.who === who).length
  return rolesOf(u).reduce<string | undefined>((best, r) => (best === undefined || count(r) >= count(best) ? r : best), undefined)
}

/** One role-play turn: the lines said before it, the meaning of the learner's line, and the line as the model. */
export function roleTurnEx(u: Unit, line: DialogueLine, before: readonly DialogueLine[], opts: { speech: boolean; soft?: boolean; title?: string }): ProduceEx {
  const voices = dialogueVoices(u)
  const face = (who: string) => (castMember(who) ? who : undefined)
  return {
    kind: 'produce',
    title: opts.title ?? (opts.speech ? t('Your turn: say it or type it') : t('Your turn: type it')),
    prompt: { en: line.en, who: line.who },
    before: before.map((b) => ({ fa: b.fa, tr: b.tr, en: b.en, who: b.who, voice: voices.get(b.who), speaker: face(b.who) })),
    forms: producedForms(line), reveal: { ...show(line), voice: voices.get(line.who) },
    speech: opts.speech, soft: opts.soft, role: line.who,
  }
}

/**
 * Role-play a unit's dialogue: the learner takes one part. The other speakers' lines play and show; on each of
 * the learner's lines they see its meaning and say it (or type it), then see and hear the model line.
 * Ends with the whole conversation to listen to again.
 */
export function roleplayLesson(u: Unit, o: LessonOptions): Ex[] {
  const d = u.dialogue ?? []
  const roles = rolesOf(u)
  if (roles.length < 2) return []
  const me = o.role && roles.includes(o.role) ? o.role : defaultRole(u)!
  const others = roles.filter((r) => r !== me).join(', ')
  const speech = !!o.canSay
  const ex: Ex[] = [{
    kind: 'card', title: t('Role-play: you are {who}', { who: me }),
    html: speech
      ? t('You talk with {others}. On your turn you see what to say in English: say it out loud, or type it in Persian script or Finglish. Then you hear how it is said.', { others })
      : t('You talk with {others}. On your turn you see what to say in English: type it in Persian script or Finglish. Then you hear how it is said.', { others }),
  }]
  let before: DialogueLine[] = []
  for (const line of d) {
    if (line.who !== me) { before.push(line); continue }
    ex.push(roleTurnEx(u, line, before, { speech, soft: true }))
    before = []
  }
  ex.push({ kind: 'card', title: t('The whole conversation'), dialogue: d, unitId: u.id })
  return ex
}

/** Dictation needs Persian (script or Finglish answers) and a recording of the exact text. */
const canDictate = (o: LessonOptions, text: string, voice?: VoiceId) => APP.target === 'fa' && o.hasVoice && !!o.canHear?.(text, voice)
/** Speaking needs speech recognition (and the learner willing to speak) and a recording to imitate. */
const canSayIt = (o: LessonOptions, text: string, voice?: VoiceId) => !!o.canSay && !!o.canHear?.(text, voice)

/** One dictation and one speaking item from a unit's short sentences, when audio and the browser allow. */
function sentenceExtras(u: Unit, o: LessonOptions): Ex[] {
  const out: Ex[] = []
  const short = shuffle(u.sentences.filter((s) => s.tiles.length <= 4))
  const d = short.find((s) => canDictate(o, s.fa, saidBy(s, u.id).voice))
  if (d) out.push(dictationEx(d, { ...saidBy(d, u.id), item: sentenceKey(u.id, d.fa) }))
  const sp = short.find((s) => s !== d && canSayIt(o, s.fa, saidBy(s, u.id).voice))
  if (sp) out.push(speakEx(sp, { ...saidBy(sp, u.id), item: sentenceKey(u.id, sp.fa) }))
  return out
}

/* ---------- Lessons ---------- */

export interface LessonOptions {
  /** Listening exercises can be included (audio exists and the learner has not said "can't listen now"). */
  hasVoice: boolean
  /** Does this exact text have a recording (in this voice)? Dictation and speaking items need one. */
  canHear?: (text: string, voice?: VoiceId) => boolean
  /** Speaking items can be included: speech recognition works here and the learner can speak now. */
  canSay?: boolean
  /** Spaced-review keys already seen, to flag new words. */
  seen?: (key: string) => boolean
  /** Role-play: the part the learner picked (else one is given). */
  role?: string
  /** A word's spaced-review box (srs.ts), if it has a card: well-known words are recalled in review rounds. */
  box?: (key: string) => number | undefined
}

export function unitLesson(u: Unit, kind: LessonKind, o: LessonOptions): Ex[] {
  switch (kind) {
    case 'words-1':
    case 'words-2':
      return wordsLesson(u, kind, o)
    case 'grammar':
      return grammarLesson(u, u.grammar)
    case 'grammar-2':
      return u.grammar2 ? grammarLesson(u, u.grammar2) : []
    case 'sentences':
      return sentencesLesson(u, o)
    case 'dialogue':
      return dialogueLesson(u, o)
    case 'reading':
      return readingLesson(u)
    case 'calls':
      return callsLesson(u)
    case 'roleplay':
      return roleplayLesson(u, o)
    case 'writing':
      return u.writing ? [{ kind: 'write', title: t('Write in Persian'), task: u.writing, unitId: u.id }] : []
  }
}

/** How many of a lesson's words are produced once more (heard and said, heard and typed, or recalled again). */
export const wordsAgain = (level: Level, n: number) => Math.min(n, level === 'A1' ? Math.max(2, Math.ceil(n / 3)) : Math.max(4, Math.ceil((n * 2) / 3)))

/**
 * A words lesson. Each word is met (a card with its picture and recording, if it is new), recognised once
 * (pick its meaning), then recalled: its meaning or picture is shown and the learner says or types it. After
 * that, practice in any order: matching pairs, the meaning typed in English, a picture, a number, listening
 * (A1), and some words produced once more. From A2 most of the lesson is produced, not picked.
 */
function wordsLesson(u: Unit, kind: LessonKind, o: LessonOptions): Ex[] {
  const words = wordsFor(u, kind)
  const pool = u.words
  const a1 = u.level === 'A1'
  const speech = !!o.canSay
  const key = (w: Word) => srsKey(u, w)
  const recall = (w: Word) => recallEx(w, u.id, { srs: key(w), speech })
  // Meet, recognise, recall: each word is recalled one word later, so its card is never just above it.
  const first: Ex[] = []
  words.forEach((w, i) => {
    if (o.seen && !o.seen(key(w))) first.push(newWordCard(w, u.id))
    first.push(faToEn(w, pool, { srs: key(w) }))
    if (i > 0) first.push(recall(words[i - 1]))
  })
  if (words.length) first.push(recall(words[words.length - 1]))
  const rest: Ex[] = [matchEx(words.length >= 4 ? words : pool), typeEx(pickOne(words), {})]
  if (a1 && o.hasVoice) {
    const lw = pickOne(words)
    rest.push(listenEx(lw, pool, { srs: key(lw) }))
  }
  const digits = words.filter((w) => w.digit)
  if (digits.length) rest.push(digitEx(pickOne(digits), pool))
  // One picture to pick; naming a picture is part of recall (its prompt shows the picture).
  rest.push(...pictureExercises(u, words).slice(0, 1))
  for (const w of pick(words, wordsAgain(u.level, words.length))) rest.push(wordAgainEx(w, u.id, o, key(w)))
  return [...first, ...shuffle(rest)]
}

function grammarLesson(u: Unit, g: GrammarPoint): Ex[] {
  const checks: ChoiceEx[] = g.checks.map((c) => ({
    kind: 'choice', title: c.q, prompt: {}, options: c.options.map((fa, i) => ({ fa, tr: c.optionsTr[i] })),
    answer: c.answer, faOptions: true, note: c.why,
  }))
  const pool: Phrase[] = [...g.examples, ...u.sentences]
  const examples = g.examples.map((e) => sentenceMeaning(e, pool, undefined, u.id))
  // "Change it" drills belong to the unit's first grammar point.
  const drills = g === u.grammar ? transformExercises(u) : []
  return [{ kind: 'card', title: g.title, html: g.body, examples: g.examples, unitId: u.id }, ...shuffle<Ex>([...checks, ...examples, ...drills])]
}

/** Typed translations among a sentences lesson's 8 tile builds: 1 at A1, about half from A2 on. */
export const typedInSentences = (level: Level) => (level === 'A1' ? 1 : 4)

function sentencesLesson(u: Unit, o: LessonOptions): Ex[] {
  const builds: { s: Sentence; toFa: boolean }[] = []
  u.sentences.forEach((s, i) => builds.push({ s, toFa: i % 2 === 1 }))
  pick(u.sentences, 3).forEach((s) => builds.push({ s, toFa: chance(0.5) }))
  // Some builds become typed translations, Persian ones first: the learner writes the sentence, no tiles.
  const order = shuffle(builds.map((_, i) => i)).sort((a, b) => Number(builds[b].toFa) - Number(builds[a].toFa))
  const typed = new Set(order.slice(0, typedInSentences(u.level)))
  const ex: Ex[] = builds.map(({ s, toFa }, i) =>
    typed.has(i) ? translateEx(s, u.id) : toFa ? buildToFa(s, u.words, u.id) : buildToEn(s, u.sentences, u.id))
  ex.push(matchEx(u.words))
  const gap = fillGapEx(pickOne(u.sentences), u.words, u.id)
  if (gap) ex.push(gap)
  ex.push(...sentenceExtras(u, o))
  if (o.hasVoice) {
    const s = pickOne(u.sentences)
    ex.push(listenSentenceEx(s, u.sentences, saidBy(s, u.id)))
  }
  return shuffle(ex)
}

function dialogueLesson(u: Unit, o: LessonOptions): Ex[] {
  const d = u.dialogue ?? []
  const voices = dialogueVoices(u)
  const voiceOf = (line: DialogueLine) => voices.get(line.who)
  const faceOf = (line: DialogueLine) => (castMember(line.who) ? line.who : undefined)
  const ex: Ex[] = [{ kind: 'card', title: t('Read the conversation'), dialogue: d, unitId: u.id }]
  const lines: Phrase[] = d
  pick(d, Math.min(4, d.length)).forEach((line) => {
    const e = sentenceMeaning(line, lines, t('What does {who} say?', { who: line.who }))
    e.prompt.who = line.who
    e.prompt.voice = voiceOf(line)
    e.prompt.speaker = faceOf(line)
    if (e.reveal) e.reveal.voice = voiceOf(line)
    ex.push(e)
  })
  const replies = d.slice(0, -1).map((line, i) => ({ line, next: d[i + 1] }))
  pick(replies, Math.min(3, replies.length)).forEach(({ line, next }) => {
    const options = optionsFor(next, lines, lines)
    ex.push({
      kind: 'choice', title: t('What does {who} answer?', { who: next.who }), prompt: { fa: line.fa, tr: line.tr, en: line.en, who: line.who, audio: line.fa, voice: voiceOf(line), speaker: faceOf(line) },
      // Every option is read in the voice of the person who would answer.
      options: options.map((x) => ({ fa: x.fa, tr: x.tr, voice: voiceOf(next) })), answer: options.indexOf(next), faOptions: true, reveal: { ...show(next), voice: voiceOf(next) },
    })
  })
  if (o.hasVoice && d.length) {
    const line = pickOne(d)
    const options = optionsFor(line, lines, lines)
    ex.push({
      kind: 'choice', title: t('Listen, then pick the meaning'), prompt: { audio: line.fa, listen: true, voice: voiceOf(line), speaker: faceOf(line) },
      options: options.map((x) => ({ en: x.en })), answer: options.indexOf(line), faOptions: false, reveal: { ...show(line), voice: voiceOf(line) },
    })
  }
  return ex
}

function readingLesson(u: Unit): Ex[] {
  const r = u.reading
  if (!r) return []
  const ex: Ex[] = [{ kind: 'card', title: r.title, passage: r.paragraphs }]
  r.questions.forEach((q) => ex.push({
    kind: 'choice', title: q.q, prompt: { passage: r.paragraphs }, options: q.options.map((en) => ({ en })),
    answer: q.answer, faOptions: false,
  }))
  ex.push(matchEx(u.words))
  return ex
}

/* ---------- Review, practice and level tests ---------- */

/**
 * A review round over the given words (due cards first, chosen by the caller). Well-known words (box 2+) are
 * produced: recalled from their meaning, or heard and said. Weaker words take turns: one in three is picked
 * (meaning, word or by ear), the others recalled or produced once more.
 */
export function reviewLesson(refs: WordRef[], o: LessonOptions): Ex[] {
  if (!refs.length) return []
  const pool = refs.map((r) => r.word)
  const speech = !!o.canSay
  let weak = 0
  const ex: Ex[] = refs.map((r, i) => {
    const w = r.word
    const recall = () => recallEx(w, r.unit.id, { srs: r.key, speech })
    if ((o.box?.(r.key) ?? 0) >= 2) return i % 3 === 2 ? wordAgainEx(w, r.unit.id, o, r.key) : recall()
    const n = weak++
    if (n % 3 === 1) return recall()
    if (n % 3 === 2) return wordAgainEx(w, r.unit.id, o, r.key)
    const others = r.unit.words.length >= 4 ? r.unit.words : pool
    const pickKind = Math.floor(n / 3) % 3
    if (pickKind === 0) return faToEn(w, others, { srs: r.key })
    if (pickKind === 1) return enToFa(w, others, { srs: r.key })
    return o.hasVoice ? listenEx(w, others, { srs: r.key }) : typeEx(w, { srs: r.key })
  })
  if (refs.length >= 4) ex.push(matchEx(pool))
  return shuffle(ex)
}

/** Items in a level test: the main part, the listening part and the speaking part. */
export const TEST_MAIN = 17
export const TEST_LISTENING = 4
export const TEST_SPEAKING = 3

/**
 * A level test, no retries: words, grammar and sentences from every unit of the level, then a listening part
 * (2 dictations and 2 listen-and-pick, where recordings play) and a speaking part (3 role-play turns, said where
 * speech recognition works, else typed).
 */
export function levelTest(level: Level, o: LessonOptions = { hasVoice: false }): Ex[] {
  const info = LEVELS.find((l) => l.level === level)
  if (!info?.units.length) return []
  const main: Ex[] = []
  for (const u of info.units) {
    const w1 = pick(u.words, 2)
    main.push(faToEn(w1[0], u.words), enToFa(w1[1], u.words))
    const c = pickOne([...u.grammar.checks, ...(u.grammar2?.checks ?? [])])
    main.push({ kind: 'choice', title: c.q, prompt: {}, options: c.options.map((fa, i) => ({ fa, tr: c.optionsTr[i] })), answer: c.answer, faOptions: true, note: c.why })
    const s = pickOne(u.sentences)
    main.push(chance(0.5) ? buildToEn(s, u.sentences, u.id) : buildToFa(s, u.words, u.id))
  }
  const listening = o.hasVoice ? testListening(info.units, o) : []
  const speaking = testSpeaking(info.units, o)
  // Without the listening part (no audio, or "can't listen now"), the main part makes up the difference.
  const mainCount = TEST_MAIN + TEST_LISTENING - listening.length + TEST_SPEAKING - speaking.length
  return [...shuffle(main).slice(0, mainCount), ...listening, ...speaking]
}

/** Listening part: 2 dictations (Persian, recorded short sentences), then listen-and-pick up to 4. */
function testListening(units: readonly Unit[], o: LessonOptions): Ex[] {
  const sentences = shuffle(units.flatMap((u) => u.sentences.map((s) => ({ s, u }))))
  const out: Ex[] = []
  const used = new Set<string>()
  for (const { s, u } of sentences) {
    if (out.length >= 2) break
    const by = saidBy(s, u.id)
    if (s.tiles.length > 6 || !canDictate(o, s.fa, by.voice)) continue
    out.push(dictationEx(s, { ...by, item: sentenceKey(u.id, s.fa) }))
    used.add(s.fa)
  }
  for (const { s, u } of sentences) {
    if (out.length >= TEST_LISTENING) break
    if (used.has(s.fa)) continue
    out.push(listenSentenceEx(s, u.sentences, saidBy(s, u.id)))
    used.add(s.fa)
  }
  return out
}

/**
 * Speaking part: 3 turns from the level's dialogues (the line before plays first), from different units where
 * possible; a level without dialogues uses unit sentences. Said where speech recognition works, else typed.
 */
function testSpeaking(units: readonly Unit[], o: LessonOptions): Ex[] {
  const speech = !!o.canSay
  const title = speech ? t('Speaking: say it or type it') : t('Speaking: type it')
  const withDialogue = shuffle(units.filter((u) => (u.dialogue?.length ?? 0) >= 2))
  if (withDialogue.length) {
    const out: ProduceEx[] = []
    for (let i = 0; out.length < TEST_SPEAKING && i < TEST_SPEAKING * 4; i++) {
      const u = withDialogue[i % withDialogue.length]
      const d = u.dialogue!
      const at = pickOne(d.map((_, k) => k).slice(1))
      const line = d[at]
      if (out.some((e) => e.reveal.fa === line.fa)) continue
      const prev = d[at - 1]
      out.push(roleTurnEx(u, line, prev.who !== line.who ? [prev] : [], { speech, title }))
    }
    return out
  }
  return pick(units.flatMap((u) => u.sentences.map((s) => ({ s, u }))), TEST_SPEAKING)
    .map(({ s, u }) => ({ ...translateEx(s, u.id), title, speech }))
}

export const TEST_PASS = 0.8

/** Hard mode: no Finglish anywhere, and no tap-a-word meanings. */
export function hardened(ex: Ex): Ex {
  switch (ex.kind) {
    case 'choice':
      return { ...ex, prompt: { ...ex.prompt, hideTr: true, noHints: true }, options: ex.options.map((o) => (o.fa ? { ...o, hideTr: true } : o)) }
    case 'type':
    case 'speak':
    case 'produce':
      return { ...ex, prompt: { ...ex.prompt, hideTr: true, noHints: true } }
    case 'build':
      return { ...ex, hideTr: true, tiles: ex.tiles.map((tile) => ({ key: tile.key, fa: tile.fa, en: tile.en })) }
    case 'match':
      return { ...ex, hideTr: true }
    default:
      return ex
  }
}

/**
 * Hard mode, for a finished unit: mostly typed or said answers (words recalled, meanings, dictation) and sentence building,
 * with no Finglish hints. Finishing it turns the unit gold (LessonView).
 */
export function hardLesson(u: Unit, o: LessonOptions): Ex[] {
  const ex: Ex[] = pick(u.words, 8).map((w, i) => {
    const srs = srsKey(u, w)
    if (i % 3 === 2 && canDictate(o, w.fa)) return dictationEx(w, { srs })
    if (i % 2 === 0) return recallEx(w, u.id, { srs, speech: !!o.canSay })
    return typeEx(w, { srs })
  })
  // More typed translation than a normal lesson: 3 of the 5 sentences are typed, the other 2 built into English.
  u.sentences.forEach((s, i) => ex.push(i % 2 ? buildToEn(s, u.sentences, u.id) : translateEx(s, u.id)))
  const gap = fillGapEx(pickOne(u.sentences), u.words, u.id)
  if (gap) ex.push(gap)
  ex.push(...sentenceExtras(u, o).filter((e) => e.kind === 'speak'))
  ex.push(matchEx(u.words))
  return shuffle(ex).map(hardened)
}

/** Extra XP for finishing a unit in hard mode. */
export const HARD_XP = 30
/** Finish hard mode with at most this many mistakes to turn the unit gold. */
export const GOLD_MAX_MISTAKES = 3

/** A checkpoint after a unit: a short review of its words, a gap to fill and a true/false item. */
export function checkpointLesson(u: Unit, o: LessonOptions): Ex[] {
  const refs = pick(ALL_WORDS.filter((r) => r.unit === u), 8)
  const ex = reviewLesson(refs, o)
  const tf = pickOne(u.words)
  ex.push(trueFalseEx(tf, u.words, { srs: srsKey(u, tf) }))
  for (const s of pick(u.sentences, 2)) {
    const gap = fillGapEx(s, u.words, u.id)
    if (gap) ex.push(gap)
  }
  return shuffle(ex)
}

/** The words and sentences behind "Your mistakes" keys (unknown keys are skipped). */
export function mistakeItems(keys: readonly string[]) {
  const words: WordRef[] = []
  const sentences: { unit: Unit; sentence: Sentence }[] = []
  for (const k of keys) {
    const w = wordByKey.get(k)
    if (w) { words.push(w); continue }
    const m = /^s:([^:]+):(.+)$/.exec(k)
    if (!m) continue
    const unit = unitById.get(m[1])
    const sentence = unit?.sentences.find((s) => s.fa === m[2])
    if (unit && sentence) sentences.push({ unit, sentence })
  }
  return { words, sentences }
}

/** A round over the learner's recent mistakes: up to 10 words and 5 sentences, most recent first. */
export function mistakesLesson(keys: readonly string[], o: LessonOptions): Ex[] {
  const { words, sentences } = mistakeItems(keys)
  const ex = reviewLesson(words.slice(0, 10), o)
  sentences.slice(0, 5).forEach(({ unit, sentence }, i) =>
    ex.push(i % 2 ? buildToFa(sentence, unit.words, unit.id) : buildToEn(sentence, unit.sentences, unit.id)))
  return shuffle(ex)
}

/* ---------- Alphabet ---------- */

const letterShown = (l: Letter): Shown => ({ fa: l.fa, tr: l.name, en: l.sound })

export function alphabetLesson(groupIndex: number): Ex[] {
  const group = LETTER_GROUPS[groupIndex]
  if (!group) return []
  const letters = group.letters.map((f) => letterByFa.get(f)!)
  const soundPool = uniqBy(shuffle(LETTERS), (l) => l.sound)
  const soundOptions = (l: Letter) => {
    const out = [l, ...shuffle(letters), ...soundPool].filter((x, i, a) => a.findIndex((y) => y.sound === x.sound) === i).slice(0, 4)
    return shuffle(out)
  }
  const ex: Ex[] = [{
    kind: 'card', title: t('Letters {letters}', { letters: group.title }),
    html: t('Tap a letter to hear its example word. Each letter changes shape depending on where it sits in a word. Persian is read from right to left.'),
    examples: letters.map((l) => ({ fa: `${l.fa}  ·  ${l.example.fa}`, tr: `${l.name} (${l.sound}) · ${l.example.tr}`, en: l.example.en })),
  }]
  letters.forEach((l) => {
    const opts = soundOptions(l)
    ex.push({
      kind: 'choice', title: t('What sound does this letter make?'), prompt: { fa: l.fa, hideTr: true },
      options: opts.map((o) => ({ en: o.sound })), answer: opts.indexOf(l), faOptions: false, reveal: letterShown(l),
      note: sameSoundNote(l),
    })
  })
  pick(letters, 3).forEach((l) => {
    const opts = soundOptions(l)
    ex.push({
      kind: 'choice', title: t('Which letter makes the sound “{s}”?', { s: l.sound }), prompt: {},
      options: opts.map((o) => ({ fa: o.fa, hideTr: true })), answer: opts.indexOf(l), faOptions: true, reveal: letterShown(l),
    })
  })
  pick(letters.filter((l) => !l.nonJoining), 2).forEach((l) => {
    const form = pickOne(letterForms(l).slice(1))
    const opts = shuffle([l, ...pick(LETTERS.filter((x) => x.fa !== l.fa), 3)])
    ex.push({
      kind: 'choice', title: t('This is a letter in its “{shape}” shape. Which letter is it?', { shape: t(form.label) }), prompt: { fa: form.text, hideTr: true },
      options: opts.map((o) => ({ fa: o.fa, hideTr: true })), answer: opts.indexOf(l), faOptions: true, reveal: letterShown(l),
    })
  })
  const words = letters.map((l) => l.example)
  words.slice(0, 3).forEach((w) => {
    const opts = optionsFor(w, words, LETTERS.map((l) => l.example))
    ex.push({
      kind: 'choice', title: t('How do you read this word?'), prompt: { fa: w.fa, hideTr: true, audio: w.fa },
      options: opts.map((o) => ({ en: `${o.tr} (${o.en})` })), answer: opts.indexOf(w), faOptions: false, reveal: show(w),
    })
  })
  ex.push(matchEx(letters.map((l) => ({ fa: l.fa, tr: l.name, en: l.sound })), { hideTr: true }))
  const [card, ...restEx] = ex
  return [card, ...shuffle(restEx)]
}

function sameSoundNote(l: Letter): string | undefined {
  const same = LETTERS.filter((x) => x.sound === l.sound && x.fa !== l.fa)
  if (!same.length) return undefined
  return t('{letters} all sound “{s}”. You learn which one a word uses by reading it.', { letters: [l, ...same].map((x) => x.fa).join(' '), s: l.sound })
}

/* ---------- Misc ---------- */

/** The Persian sentence without punctuation, as the tiles spell it. */
export const tilesText = (s: Sentence) => stripPunct(s.fa)
