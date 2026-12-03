/**
 * End-of-level exams (A1–B2): the rules, without the content. The exam itself is built in examBuild.ts (it needs
 * the vocabulary track, which is big), so the home page and the progress page can import this file cheaply.
 *
 * An exam has four sections that are scored on their own: Vocabulary, Grammar, Reading and Listening (left out
 * when there is no voice, or the learner says they can't listen now). It is passed with EXAM_PASS overall and at
 * least SECTION_MIN in every section that was taken. It opens when EXAM_UNLOCK of the level's units are done, and
 * can be taken again EXAM_RETAKE_MS after the last try was started.
 */
import type { Level } from '@/content/types.ts'

export type ExamSection = 'vocab' | 'grammar' | 'reading' | 'listening'
export const EXAM_SECTIONS: ExamSection[] = ['vocab', 'grammar', 'reading', 'listening']
/** Items per section (34 in all; 28 without listening). */
export const EXAM_SIZE: Record<ExamSection, number> = { vocab: 12, grammar: 10, reading: 6, listening: 6 }
/** Overall pass mark, and the least every section must score. */
export const EXAM_PASS = 0.7
export const SECTION_MIN = 0.5
/** Share of the level's units to finish before the exam opens. */
export const EXAM_UNLOCK = 0.8
/** Time between two tries. */
export const EXAM_RETAKE_MS = 24 * 60 * 60 * 1000
/** Suggested time per item (the timer is shown, never enforced). */
export const EXAM_SECONDS_PER_ITEM = 60

/** A passed exam: the score (percent) and when it was passed (ms). */
export interface ExamPass { score: number; date: number }

/** One graded answer: its section, whether it was right, and the unit it came from (none for "More words"). */
export interface ExamAnswer { section: ExamSection; ok: boolean; unit?: string }

export interface SectionScore { right: number; total: number; pct: number }

export interface ExamScore {
  /** Sections that were taken (a skipped section is missing). */
  sections: Partial<Record<ExamSection, SectionScore>>
  /** Overall percent, over every answered item. */
  pct: number
  passed: boolean
  /** Sections under the pass mark, each with the units whose items were missed (most missed first). */
  weak: { section: ExamSection; units: string[]; vocab: boolean }[]
}

const percent = (right: number, total: number) => (total ? Math.round((right / total) * 100) : 0)

/** Score an exam: per section, overall, pass or fail, and what to review. */
export function scoreExam(answers: readonly ExamAnswer[]): ExamScore {
  const sections: ExamScore['sections'] = {}
  for (const s of EXAM_SECTIONS) {
    const mine = answers.filter((a) => a.section === s)
    if (!mine.length) continue
    const right = mine.filter((a) => a.ok).length
    sections[s] = { right, total: mine.length, pct: percent(right, mine.length) }
  }
  const right = answers.filter((a) => a.ok).length
  const pct = percent(right, answers.length)
  const taken = Object.values(sections)
  const passed = taken.length > 0 && right / answers.length >= EXAM_PASS && taken.every((s) => s.right / s.total >= SECTION_MIN)
  const weak: ExamScore['weak'] = []
  for (const s of EXAM_SECTIONS) {
    const sc = sections[s]
    if (!sc || sc.right / sc.total >= EXAM_PASS) continue
    const missed = new Map<string, number>()
    let vocab = false
    for (const a of answers) {
      if (a.section !== s || a.ok) continue
      if (a.unit) missed.set(a.unit, (missed.get(a.unit) ?? 0) + 1)
      else vocab = true
    }
    weak.push({ section: s, units: [...missed.entries()].sort((x, y) => y[1] - x[1]).map(([u]) => u).slice(0, 4), vocab })
  }
  return { sections, pct, passed, weak }
}

/** Is the exam open: at least EXAM_UNLOCK of the level's units done? */
export const examOpen = (done: number, total: number) => total > 0 && done / total >= EXAM_UNLOCK - 1e-9

/** When the exam can be taken again (ms), or 0 when it can be taken now. */
export function retakeAt(lastTry: number | undefined, now = Date.now()): number {
  if (!lastTry) return 0
  const at = lastTry + EXAM_RETAKE_MS
  return at > now ? at : 0
}

/** The suggested time for an exam of n items, in seconds. */
export const examSeconds = (n: number) => n * EXAM_SECONDS_PER_ITEM

/** m:ss (or h:mm:ss) for a number of seconds. */
export function clock(secs: number): string {
  const s = Math.max(0, Math.floor(secs))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}

/** A saved passedExam object made safe: only known levels with a 0–100 score and a date. */
export function cleanPassedExam(raw: unknown): Partial<Record<Level, ExamPass>> {
  const out: Partial<Record<Level, ExamPass>> = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const l of ['A1', 'A2', 'B1', 'B2'] as Level[]) {
    const v = (raw as Record<string, unknown>)[l] as { score?: unknown; date?: unknown } | undefined
    if (!v || typeof v !== 'object') continue
    const { score, date } = v
    if (typeof score === 'number' && Number.isFinite(score) && typeof date === 'number' && Number.isFinite(date) && date > 0) {
      out[l] = { score: Math.max(0, Math.min(100, Math.round(score))), date }
    }
  }
  return out
}

/** A saved examTried object made safe: last try per level (ms). */
export function cleanExamTried(raw: unknown): Partial<Record<Level, number>> {
  const out: Partial<Record<Level, number>> = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const l of ['A1', 'A2', 'B1', 'B2'] as Level[]) {
    const v = (raw as Record<string, unknown>)[l]
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) out[l] = v
  }
  return out
}

/** The better of two passes: the higher score; on a tie, the earlier date (when it was first reached). */
export function betterPass(a: ExamPass | undefined, b: ExamPass | undefined): ExamPass | undefined {
  if (!a) return b
  if (!b) return a
  if (a.score !== b.score) return a.score > b.score ? a : b
  return a.date <= b.date ? a : b
}

/** Passed exams from two copies of progress: per level, the better pass. */
export function mergePassedExam(a: unknown, b: unknown): Partial<Record<Level, ExamPass>> {
  const x = cleanPassedExam(a)
  const y = cleanPassedExam(b)
  const out: Partial<Record<Level, ExamPass>> = {}
  for (const l of ['A1', 'A2', 'B1', 'B2'] as Level[]) {
    const p = betterPass(x[l], y[l])
    if (p) out[l] = p
  }
  return out
}

/** Last tries from two copies: per level, the later one (so a cooldown started on one device holds on all). */
export function mergeExamTried(a: unknown, b: unknown): Partial<Record<Level, number>> {
  const x = cleanExamTried(a)
  const out = cleanExamTried(b)
  for (const [l, v] of Object.entries(x) as [Level, number][]) out[l] = Math.max(v, out[l] ?? 0)
  return out
}

/** The locale dates are written in, by interface language. */
export const dateLocale = (lang: string) => (lang === 'it' ? 'it-IT' : lang === 'fa' ? 'fa-IR' : 'en-GB')

/** A date as on the certificate: "3 Dec 2026". */
export const certDate = (ms: number, lang: string) =>
  new Date(ms).toLocaleDateString(dateLocale(lang), { day: 'numeric', month: 'short', year: 'numeric' })
