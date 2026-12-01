/**
 * Talking drills, built from the course data:
 * - "Change it": a sentence the learner knows, to be changed one way (past, negative, question, spoken,
 *   written, polite, plural, passive) and typed in Persian script or Finglish (grammar lessons, GrammarPoint.transforms).
 * - Ta'ârof call and response: someone says something, the learner picks or types the polite answer
 *   (the "Call and response" lesson of a unit with Unit.calls).
 */
import type { CallResponse, DialogueLine, Phrase, Transform, TransformKind, Unit } from '@/content/types.ts'
import type { ChoiceEx, Ex, Shown, TypeEx } from './exercises.ts'
import { gradeDictation, type TypedResult } from './grade.ts'
import { callLines, callVoices } from '@/content/speakers.ts'
import { castMember } from '@/content/cast.ts'
import { pick, shuffle } from './random.ts'
import { t } from '@/i18n/index.ts'

/** A right answer in Persian: the script and its Finglish. */
export interface FaAnswer {
  fa: string
  tr: string
}

/**
 * Grade typed Persian (script or Finglish) against every right answer; a near miss passes with a spelling note.
 * `unchanged` is the sentence as given in a "Change it" drill: a near miss that is just as near to it is the
 * sentence typed back unchanged (khubi for khubid), so it fails.
 */
export function gradeAnyPersian(answer: string, answers: readonly FaAnswer[], unchanged?: FaAnswer): TypedResult {
  let near: TypedResult | undefined
  for (const a of answers) {
    const r = gradeDictation(answer, a.fa, a.tr)
    if (r.ok && !r.typo) return r
    if (r.ok && !near) near = r
  }
  if (near && unchanged && gradeDictation(answer, unchanged.fa, unchanged.tr).ok) return { ok: false }
  return near ?? { ok: false }
}

/* ---------- Change it ---------- */

/** The instruction for each kind of change. */
export function changeTitle(kind: TransformKind): string {
  switch (kind) {
    case 'past': return t('Change it: put it in the past')
    case 'negative': return t('Change it: make it negative')
    case 'question': return t('Change it: ask the question this answers')
    case 'spoken': return t('Change it: say it the everyday spoken way')
    case 'written': return t('Change it: write it the written way')
    case 'polite': return t('Change it: say it politely')
    case 'plural': return t('Change it: make it plural')
    case 'passive': return t('Change it: make it passive')
  }
}

/** Every right answer of a drill: the model answer first, then its alternatives. */
export const transformAnswers = (x: Transform): FaAnswer[] => [{ fa: x.to.fa, tr: x.to.tr }, ...(x.alt ?? [])]

/** One "Change it" drill: the given sentence (with its meaning and recording), typed back changed. */
export function transformEx(x: Transform): TypeEx {
  const answers = transformAnswers(x)
  return {
    kind: 'type', title: changeTitle(x.kind),
    prompt: { fa: x.from.fa, tr: x.from.tr, en: x.from.en, audio: x.from.fa },
    accepted: answers.flatMap((a) => [a.fa, a.tr]), answers, unchanged: { fa: x.from.fa, tr: x.from.tr },
    reveal: { fa: x.to.fa, tr: x.to.tr, en: x.to.en },
  }
}

/** Two "Change it" drills for a grammar lesson; none when the grammar point has no transforms. */
export const transformExercises = (u: Unit, n = 2): TypeEx[] => pick(u.grammar.transforms ?? [], n).map(transformEx)

/* ---------- Ta'ârof call and response ---------- */

/** Replies short enough to type (in words). */
const TYPEABLE_WORDS = 4

/**
 * The calls for one lesson, in the course's order: always the offer and the insistence (the first two),
 * then four more. Keeping the order gives every speaker the voice their clips were recorded in.
 */
function chooseCalls(calls: readonly CallResponse[]): CallResponse[] {
  const rest = new Set(pick(calls.slice(2), 4))
  return calls.filter((c, i) => i < 2 || rest.has(c))
}

export function callsLesson(u: Unit): Ex[] {
  const calls = u.calls ?? []
  if (!calls.length) return []
  const voices = callVoices(u)
  const face = (l: DialogueLine) => (castMember(l.who) ? l.who : undefined)
  const said = (l: DialogueLine): Shown & { who: string; audio: string } => ({
    fa: l.fa, tr: l.tr, en: l.en, who: l.who, audio: l.fa, voice: voices.get(l.who), speaker: face(l),
  })
  const chosen = chooseCalls(calls)
  const shownLines = callLines({ ...u, calls: chosen })

  const picks: ChoiceEx[] = chosen.map((c) => {
    const options: Phrase[] = shuffle([c.reply, ...c.wrong])
    const voice = voices.get(c.reply.who)
    return {
      kind: 'choice', title: t('What does {who} answer?', { who: c.reply.who }), prompt: said(c.call),
      options: options.map((p) => ({ fa: p.fa, tr: p.tr, voice })), answer: options.indexOf(c.reply), faOptions: true,
      reveal: { fa: c.reply.fa, tr: c.reply.tr, en: c.reply.en, voice }, note: c.note,
      glosses: options.map((p) => ({ fa: p.fa, tr: p.tr, en: p.en })),
    }
  })
  const short = chosen.filter((c) => c.reply.tr.split(/\s+/).length <= TYPEABLE_WORDS)
  const typed: TypeEx[] = pick(short, 2).map((c) => {
    const answers = [{ fa: c.reply.fa, tr: c.reply.tr }]
    return {
      kind: 'type', title: t('Type what {who} answers', { who: c.reply.who }), prompt: said(c.call),
      accepted: [c.reply.fa, c.reply.tr], answers,
      reveal: { fa: c.reply.fa, tr: c.reply.tr, en: c.reply.en, voice: voices.get(c.reply.who) }, note: c.note,
    }
  })
  return [
    { kind: 'card', title: t('Ta’ârof: every polite phrase has its answer'), html: t('Listen to each offer, thank-you or compliment and the answer it gets. Then it is your turn to answer.'), dialogue: shownLines, unitId: u.id },
    ...shuffle<Ex>([...picks, ...typed]),
  ]
}
