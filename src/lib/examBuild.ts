/**
 * Build an end-of-level exam (rules in exam.ts): four sections from that level only.
 *
 * - Vocabulary: words from the level's units and, in PersianMeow, its "More words" track: pick the meaning, pick
 *   the word, or write the meaning.
 * - Grammar: checks from both grammar points of the level's units, and build-the-sentence items.
 * - Reading: a text with its questions. B1 and B2 use the units' readings; A1 and A2 (which have none) use a unit
 *   conversation as the text, with "what does … say?" questions about it.
 * - Listening: recorded sentences and words, pick the meaning. Left out when nothing can be played.
 *
 * Nothing is asked twice, there are no tap-a-word hints, and from B1 there is no Finglish on the Persian.
 */
import type { DialogueLine, Level, Phrase, Sentence, Unit, Word } from '@/content/types.ts'
import { LEVELS } from '@/content/course.ts'
import { VOCAB_BY_LEVEL } from '@/content/vocab.ts'
import { sentenceSpeaker } from '@/content/sentenceSpeakers.ts'
import { APP } from '@/app.ts'
import { t } from '@/i18n/index.ts'
import {
  buildToEn, buildToFa, enToFa, faToEn, hardened, listenEx, listenSentenceEx, optionsFor, typeEx,
  type ChoiceEx, type Ex, type LessonOptions,
} from './exercises.ts'
import { vocabWord } from './vocabLesson.ts'
import { shuffle } from './random.ts'
import { EXAM_SIZE, type ExamSection } from './exam.ts'

export interface ExamItem {
  section: ExamSection
  ex: Ex
  /** The unit the item comes from (none for "More words"), for "review these units". */
  unit?: string
  /** The vocabulary-track word it asks (its review key), if any. */
  vocab?: string
  /** What is asked ('w:' word, 's:' sentence, 'g:' grammar check, 'r:' reading question): never twice in one exam. */
  key: string
}

/** Unit words in the vocabulary section, the rest coming from the "More words" track (PersianMeow only). */
export const EXAM_UNIT_WORDS = 8

/** Finglish is shown on the Persian at A1 and A2 only. */
export const examShowsTr = (level: Level) => level === 'A1' || level === 'A2'

/** No hints anywhere; from B1, no Finglish either. */
function examined(ex: Ex, level: Level): Ex {
  if (!examShowsTr(level)) return hardened(ex)
  if (ex.kind === 'choice' || ex.kind === 'type' || ex.kind === 'speak' || ex.kind === 'produce') return { ...ex, prompt: { ...ex.prompt, noHints: true } }
  return ex
}

const byVoice = (s: Phrase, unitId: string) => {
  const c = sentenceSpeaker(s, unitId)
  return c ? { speaker: c.name, voice: c.gender } : {}
}

/** Up to n items with distinct keys, taken in order. */
function takeDistinct<T>(items: readonly T[], n: number, keys: ((x: T) => string)[], used: Set<string>): T[] {
  const out: T[] = []
  for (const x of items) {
    if (out.length >= n) break
    const ks = keys.map((k) => k(x))
    if (ks.some((k) => used.has(k))) continue
    ks.forEach((k) => used.add(k))
    out.push(x)
  }
  return out
}

/** Items from different units first, then the rest (so a section covers the level, not one unit). */
function spread<T extends { u: Unit }>(items: readonly T[]): T[] {
  const firsts: T[] = []
  const rest: T[] = []
  const seen = new Set<string>()
  for (const x of shuffle(items)) {
    if (seen.has(x.u.id)) rest.push(x)
    else { seen.add(x.u.id); firsts.push(x) }
  }
  return [...firsts, ...rest]
}

function vocabSection(level: Level, units: readonly Unit[], used: Set<string>): ExamItem[] {
  const track = APP.id === 'persianmeow' ? VOCAB_BY_LEVEL[level] : []
  const unitCount = track.length >= 8 ? EXAM_UNIT_WORDS : EXAM_SIZE.vocab
  const words = takeDistinct(spread(units.flatMap((u) => u.words.map((w) => ({ w, u })))), unitCount, [(x) => `w:${x.w.fa}`, (x) => `en:${x.w.en.toLowerCase()}`], used)
  const out: ExamItem[] = words.map(({ w, u }, i) => ({
    section: 'vocab', unit: u.id, key: `w:${w.fa}`,
    ex: i % 4 === 3 ? typeEx(w) : i % 2 ? enToFa(w, u.words) : faToEn(w, u.words),
  }))
  if (track.length >= 8) {
    const picked = takeDistinct(shuffle(track), EXAM_SIZE.vocab - out.length, [(v) => `w:${v.word.fa}`, (v) => `en:${vocabWord(v).en.toLowerCase()}`], used)
    // Wrong options come from the same level's track.
    const pool: Word[] = [...picked, ...shuffle(track).slice(0, 40)].map(vocabWord)
    picked.forEach((v, i) => {
      const w = vocabWord(v)
      out.push({ section: 'vocab', vocab: v.key, key: `w:${v.word.fa}`, ex: i % 2 ? enToFa(w, pool) : faToEn(w, pool) })
    })
  }
  return out
}

function grammarSection(units: readonly Unit[], used: Set<string>): ExamItem[] {
  const checks = units.flatMap((u) => [...u.grammar.checks, ...(u.grammar2?.checks ?? [])].map((c) => ({ c, u })))
  const nBuild = 3
  const picked = takeDistinct(spread(checks), EXAM_SIZE.grammar - nBuild, [(x) => `g:${x.c.q}|${x.c.options[x.c.answer]}`], used)
  const out: ExamItem[] = picked.map(({ c, u }) => ({
    section: 'grammar', unit: u.id, key: `g:${c.q}|${c.options[c.answer]}`,
    ex: { kind: 'choice', title: c.q, prompt: {}, options: c.options.map((fa, i) => ({ fa, tr: c.optionsTr[i] })), answer: c.answer, faOptions: true, note: c.why },
  }))
  const sentences = takeDistinct(spread(units.flatMap((u) => u.sentences.map((s) => ({ s, u })))), EXAM_SIZE.grammar - out.length, [(x) => `s:${x.s.fa}`], used)
  sentences.forEach(({ s, u }, i) => out.push({
    section: 'grammar', unit: u.id, key: `s:${s.fa}`,
    ex: i % 2 ? buildToEn(s, u.sentences, u.id) : buildToFa(s, u.words, u.id),
  }))
  return out
}

/** A conversation laid out as a text: one paragraph per line, the speaker's name first. */
const asText = (d: readonly DialogueLine[]): Phrase[] => d.map((l) => ({ fa: `${l.who}: ${l.fa}`, tr: `${l.who}: ${l.tr}`, en: `${l.who}: ${l.en}` }))

function readingSection(units: readonly Unit[], used: Set<string>): ExamItem[] {
  const n = EXAM_SIZE.reading
  const out: ExamItem[] = []
  const withReading = shuffle(units.filter((u) => u.reading?.questions.length))
  if (withReading.length) {
    for (const u of withReading) {
      if (out.length >= n) break
      const r = u.reading!
      r.questions.slice(0, Math.min(3, n - out.length)).forEach((q, i) => {
        const key = `r:${u.id}:${i}`
        used.add(key)
        out.push({ section: 'reading', unit: u.id, key, ex: { kind: 'choice', title: q.q, prompt: { passage: r.paragraphs }, options: q.options.map((en) => ({ en })), answer: q.answer, faOptions: false } })
      })
    }
    return out
  }
  // No readings at this level: a conversation is the text. Its speakers' lines are the questions.
  const talks = shuffle(units.filter((u) => (u.dialogue?.length ?? 0) >= 4 && new Set(u.dialogue!.map((l) => l.who)).size >= 2))
  const texts = talks.slice(0, 2)
  if (!texts.length) return out
  const perText = Math.ceil(n / texts.length)
  const allLines = talks.flatMap((u) => u.dialogue!)
  for (const u of texts) {
    const d = u.dialogue!
    const passage = asText(d)
    const asked = takeDistinct(shuffle(d), Math.min(perText, n - out.length), [(l) => `r:${u.id}:${l.en}`], used)
    for (const line of asked) {
      // Wrong options: anything this speaker does not say in this text.
      const theirs = new Set(d.filter((l) => l.who === line.who).map((l) => l.en))
      const others = allLines.filter((l) => !theirs.has(l.en))
      const options = optionsFor<Phrase>(line, others, others)
      const ex: ChoiceEx = {
        kind: 'choice', title: t('In the text, which of these does {who} say?', { who: line.who }), prompt: { passage },
        options: options.map((o) => ({ en: o.en })), answer: options.indexOf(line), faOptions: false,
      }
      out.push({ section: 'reading', unit: u.id, key: `r:${u.id}:${line.en}`, ex })
    }
  }
  return out
}

function listeningSection(units: readonly Unit[], o: LessonOptions, used: Set<string>): ExamItem[] {
  if (!o.hasVoice) return []
  const n = EXAM_SIZE.listening
  const nSentences = Math.ceil(n / 2)
  const recorded = <T>(xs: T[], has: (x: T) => boolean) => [...xs.filter(has), ...xs.filter((x) => !has(x))]
  const sentences: { s: Sentence; u: Unit }[] = spread(units.flatMap((u) => u.sentences.map((s) => ({ s, u }))))
  const sPicked = takeDistinct(recorded(sentences, (x) => !!o.canHear?.(x.s.fa, byVoice(x.s, x.u.id).voice)), nSentences, [(x) => `s:${x.s.fa}`], used)
  const levelSentences = units.flatMap((u) => u.sentences)
  const out: ExamItem[] = sPicked.map(({ s, u }) => ({ section: 'listening', unit: u.id, key: `s:${s.fa}`, ex: listenSentenceEx(s, levelSentences, byVoice(s, u.id)) }))
  const words = spread(units.flatMap((u) => u.words.map((w) => ({ w, u }))))
  const wPicked = takeDistinct(recorded(words, (x) => !!o.canHear?.(x.w.fa)), n - out.length, [(x) => `w:${x.w.fa}`, (x) => `en:${x.w.en.toLowerCase()}`], used)
  wPicked.forEach(({ w, u }) => out.push({ section: 'listening', unit: u.id, key: `w:${w.fa}`, ex: listenEx(w, u.words) }))
  return out
}

/** The exam for a level, section by section (each section's items shuffled). Empty for a level with no units. */
export function buildExam(level: Level, o: LessonOptions = { hasVoice: false }): ExamItem[] {
  const units = LEVELS.find((l) => l.level === level)?.units ?? []
  if (!units.length) return []
  const used = new Set<string>()
  // Listening and reading first, so they get their pick of recorded sentences; the order shown is fixed below.
  const listening = listeningSection(units, o, used)
  const reading = readingSection(units, used)
  const vocab = vocabSection(level, units, used)
  const grammar = grammarSection(units, used)
  return [...shuffle(vocab), ...shuffle(grammar), ...reading, ...shuffle(listening)]
    .map((it) => ({ ...it, ex: examined(it.ex, level) }))
}
