import { lang } from '@/i18n/index.ts'

/**
 * Normalise a typed Italian answer: case, accents, punctuation and articles (il, lo, la, l', un, una…).
 * An answer that is only an article-like word ("uno" = one) keeps it, or it would normalise to nothing.
 */
export function normIt(s: string): string {
  const base = String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘`]/g, "'")
    .replace(/\(.*?\)/g, ' ')
  const bare = base
    .replace(/\b(l|un|dell|all|dall|nell|sull)'/g, ' ')
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\b(il|lo|la|i|gli|le|un|uno|una)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return bare || base.replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Normalise a typed Persian answer: Arabic letter variants, diacritics, ZWNJ, tatweel, punctuation and را. */
export function normFa(s: string): string {
  return String(s ?? '')
    .replace(/ي/g, 'ی').replace(/ى/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه').replace(/[أإ]/g, 'ا')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[\u200C\u200D]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/(^|\s)را(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Normalise a typed answer in the learner's language. */
export const normAnswer = (s: string) => (lang() === 'it' ? normIt(s) : lang() === 'fa' ? normFa(s) : normEn(s))

/** Normalise a typed English answer: case, accents, punctuation, articles and contractions. */
export function normEn(s: string): string {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘`]/g, "'")
    .replace(/\(.*?\)/g, ' ')
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\byou're\b/g, 'you are')
    .replace(/\bhe's\b/g, 'he is')
    .replace(/\bshe's\b/g, 'she is')
    .replace(/\bit's\b/g, 'it is')
    .replace(/\bwe're\b/g, 'we are')
    .replace(/\bthey're\b/g, 'they are')
    .replace(/\bwhat's\b/g, 'what is')
    .replace(/\bdon't\b/g, 'do not')
    .replace(/\bdoesn't\b/g, 'does not')
    .replace(/\bdidn't\b/g, 'did not')
    .replace(/\bcan't\b/g, 'cannot')
    .replace(/\bisn't\b/g, 'is not')
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\b(the|a|an|to)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Edit distance where swapping two neighbouring letters counts as one typo (optimal string alignment). */
export function lev(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (!m) return n
  if (!n) return m
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => [i, ...Array<number>(n).fill(0)])
  for (let j = 1; j <= n; j++) d[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[m][n]
}

export interface TypedResult {
  ok: boolean
  /** Set when the answer was accepted with a typo. */
  typo?: string
}

/** Grade a typed English answer against every accepted form. */
export function gradeTyped(answer: string, accepted: string[]): TypedResult {
  const a = normAnswer(answer)
  if (!a) return { ok: false }
  const forms = accepted.map(normAnswer).filter(Boolean)
  if (forms.includes(a)) return { ok: true }
  const allowed = (s: string) => (s.length >= 12 ? 2 : s.length >= 4 ? 1 : 0)
  const close = forms.find((f) => lev(f, a) <= allowed(f))
  if (close !== undefined) return { ok: true, typo: accepted[forms.indexOf(close)] }
  return { ok: false }
}

/** Accepted English answers for a word or sentence: its meaning, alternatives, and slash/parenthesis variants. */
export function acceptedForms(en: string, alt: string[] = []): string[] {
  const out = new Set<string>([en, ...alt])
  for (const f of [en, ...alt]) {
    if (f.includes('/')) f.split('/').forEach((p) => out.add(p.trim()))
    const noParens = f.replace(/\(.*?\)/g, '').trim()
    if (noParens) out.add(noParens)
  }
  return [...out]
}

/** Finglish typed loosely: case, long-vowel hats, hyphens, apostrophes and spaces ignored; x = kh, q = gh, aa = â. */
export function normFinglish(s: string): string {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/x/g, 'kh')
    .replace(/q/g, 'gh')
    .replace(/[^a-z0-9]+/g, '')
    .replace(/aa/g, 'a')
}

/** Persian script compared without spaces or ZWNJ (learners type می‌خواهم as میخواهم or می خواهم). */
const squashFa = (s: string) => normFa(s).replace(/\s+/g, '')
const ARABIC_SCRIPT = /\p{Script=Arabic}/u
/** A word in script, compared like squashFa; a lone را (the object marker, which normFa drops) keeps its letters. */
const squashWord = (s: string) => squashFa(s) || normFa(s.replace(/را/g, 'ر ا')).replace(/\s+/g, '')

/** Latin-script text (Italian) compared without case, accents, spaces or punctuation. */
export const squashLatin = (s: string) =>
  String(s ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]/gu, '')

/** Typos forgiven in a typed or heard answer of this length. */
const slack = (n: number) => (n >= 12 ? Math.max(2, Math.floor(n / 10)) : n >= 4 ? 1 : 0)

/**
 * Grade a dictation (listen and type): Persian script or Finglish are both accepted.
 * A small typo still passes, and comes back as the form to show ("Watch the spelling").
 */
export function gradeDictation(answer: string, fa: string, tr: string): TypedResult {
  if (!String(answer ?? '').trim()) return { ok: false }
  const script = ARABIC_SCRIPT.test(answer)
  // Bego Ciao: `fa` is Italian (Latin letters) and `tr` its pronunciation in Persian letters, so the
  // answer is compared with whichever of the two is written in the same script as the answer.
  if (fa && !ARABIC_SCRIPT.test(fa)) {
    const a = script ? squashFa(answer) : squashLatin(answer)
    const want = script ? squashFa(tr) : squashLatin(fa)
    if (!a || !want) return { ok: false }
    if (a === want) return { ok: true }
    if (lev(a, want) <= slack(want.length)) return { ok: true, typo: script ? tr : fa }
    return { ok: false }
  }
  const a = script ? squashFa(answer) : normFinglish(answer)
  const want = script ? squashFa(fa) : normFinglish(tr)
  if (!a || !want) return { ok: false }
  if (a === want) return { ok: true }
  if (lev(a, want) <= slack(want.length)) return { ok: true, typo: script ? fa : tr }
  return { ok: false }
}

/**
 * Grade what speech recognition heard against the sentence to say. Loose on purpose: letter variants
 * (ي/ی, ك/ک), diacritics, spaces and punctuation are ignored, and about one letter in four may differ.
 * `heard` may hold several alternatives, one per line; any of them passing is enough.
 */
export function gradeSpoken(heard: string, targets: string[]): boolean {
  // Italian targets (Bego Ciao): case, accents, apostrophes and punctuation do not count either.
  const squash = targets.some((x) => /\p{Script=Latin}/u.test(x) && !ARABIC_SCRIPT.test(x)) ? squashLatin : squashWord
  const wants = targets.map(squash).filter(Boolean)
  return String(heard ?? '').split('\n').map(squash).filter(Boolean)
    .some((h) => wants.some((w) => h === w || lev(h, w) <= Math.max(1, Math.floor(w.length / 4))))
}

/* ---------- Recalled words: a word said or typed from its meaning ---------- */

/** A form with its ezâfe dropped: Finglish ketâb-e / hafte-ye → ketâb / hafte, script هفته‌ی → هفته. */
const noEzafe = (form: string) => (ARABIC_SCRIPT.test(form)
  ? form.replace(/\u200Cی(?=\s|$)/g, '')
  : form.replace(/-y?e(?=\s|$)/g, ''))

/**
 * Grade a word recalled from its meaning. Persian: script or Finglish (hats, ezâfe, hyphens, spaces and
 * vowel marks ignored); Italian: the word itself, with or without its article (normIt). One typo is forgiven in
 * a word of 4+ letters (two from 12), more when speech recognition heard it; `answer` may hold several
 * recognition alternatives, one per line. A forgiven typo comes back as the form to show.
 */
export function gradeWord(answer: string, forms: string[], opts: { heard?: boolean; target?: 'fa' | 'it' } = {}): TypedResult {
  const italian = opts.target === 'it'
  const tries = String(answer ?? '').split('\n').map((x) => x.trim()).filter(Boolean)
  let best: { form: string; d: number; n: number } | null = null
  for (const alt of tries) {
    const script = ARABIC_SCRIPT.test(alt)
    const a = italian ? normIt(alt) : script ? squashWord(alt) : normFinglish(alt)
    if (!a) continue
    for (const form of forms) {
      if (!form || (!italian && ARABIC_SCRIPT.test(form) !== script)) continue
      for (const variant of italian ? [form] : [form, noEzafe(form)]) {
        const f = italian ? normIt(variant) : script ? squashWord(variant) : normFinglish(variant)
        if (!f) continue
        const d = a === f ? 0 : lev(a, f)
        if (!best || d < best.d) best = { form, d, n: f.length }
      }
    }
  }
  if (!best) return { ok: false }
  if (best.d === 0) return { ok: true }
  const allowed = opts.heard ? Math.max(1, Math.floor(best.n / 4)) : slack(best.n)
  return best.d <= allowed ? { ok: true, typo: best.form } : { ok: false }
}

/* ---------- Produced answers: said or typed sentences (role-play, typed translation) ---------- */

/** One word of a produced answer lined up against the model: right, a small typo, missing, or extra. */
export interface WordDiff {
  /** The word as written in the model (ok, typo, missing) or in the answer (extra). */
  w: string
  s: 'ok' | 'typo' | 'missing' | 'extra'
}

export interface ProducedResult extends TypedResult {
  /** The accepted form the answer came closest to (in the answer's script). */
  form?: string
  /** The answer lined up word by word against that form; set when it was not an exact match. */
  diff?: WordDiff[]
}

const isScript = (s: string) => ARABIC_SCRIPT.test(s)
/** Comparable text for a form or an answer: Persian script without spaces, or romanised text loosely. */
const squash = (s: string) => (isScript(s) ? squashFa(s) : normFinglish(s))

/**
 * Words of a text for the diff, each with its comparable form. Persian words keep a ZWNJ-joined word whole;
 * Finglish words lose their hats and the ezâfe hyphen (ketâb-e → ketabe).
 */
function words(s: string): { raw: string; n: string }[] {
  const comparable = isScript(s) ? squashFa : normFinglish
  return String(s ?? '').split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\p{M}\p{N}‌'’-]+/gu, '').replace(/^[‌'’-]+|[‌'’-]+$/g, ''))
    .filter(Boolean).map((raw) => ({ raw, n: comparable(raw) })).filter((w) => w.n)
}

/** A typed word matches a model word exactly, or with one slip in a word of 4+ letters. */
const near = (a: string, b: string) => a === b || (b.length >= 4 && lev(a, b) <= 1)

/**
 * Line the answer's words up against the model's (longest common subsequence, typos allowed). Two typed words
 * that make one model word together (می خواهم for میخواهم, ketab e for ketâb-e) count as that word.
 */
export function diffWords(answer: string, model: string): WordDiff[] {
  const m = words(model)
  const modelSet = new Set(m.map((x) => x.n))
  const a: { raw: string; n: string }[] = []
  for (const w of words(answer)) {
    const prev = a[a.length - 1]
    if (prev && !modelSet.has(prev.n) && modelSet.has(prev.n + w.n)) a[a.length - 1] = { raw: `${prev.raw} ${w.raw}`, n: prev.n + w.n }
    else a.push(w)
  }
  const L: number[][] = Array.from({ length: a.length + 1 }, () => Array<number>(m.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = m.length - 1; j >= 0; j--) {
      L[i][j] = near(a[i].n, m[j].n) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
    }
  }
  const out: WordDiff[] = []
  let i = 0
  let j = 0
  while (i < a.length && j < m.length) {
    if (near(a[i].n, m[j].n) && L[i][j] === L[i + 1][j + 1] + 1) {
      out.push({ w: m[j].raw, s: a[i].n === m[j].n ? 'ok' : 'typo' })
      i++
      j++
    } else if (L[i + 1][j] >= L[i][j + 1]) out.push({ w: a[i++].raw, s: 'extra' })
    else out.push({ w: m[j++].raw, s: 'missing' })
  }
  while (i < a.length) out.push({ w: a[i++].raw, s: 'extra' })
  while (j < m.length) out.push({ w: m[j++].raw, s: 'missing' })
  return out
}

/** Letters a produced sentence may differ by: lenient when typed, more so when heard by speech recognition. */
const producedSlack = (n: number, heard: boolean) => (heard ? Math.max(1, Math.floor(n / 4)) : Math.max(slack(n), Math.floor(n / 7)))

/**
 * Grade a sentence the learner produced (typed, or heard by speech recognition) against every accepted form:
 * the written sentence, its everyday spoken form and its Finglish (Persian), or the sentence itself (Italian).
 * Script answers are compared with script forms, romanised answers with romanised forms. `answer` may hold
 * several recognition alternatives, one per line; the closest one counts. Anything short of an exact match
 * comes back with a word-by-word diff against the closest form.
 */
export function gradeProduced(answer: string, forms: string[], opts: { heard?: boolean } = {}): ProducedResult {
  const tries = String(answer ?? '').split('\n').map((x) => x.trim()).filter(Boolean)
  let best: { alt: string; form: string; d: number; n: number } | null = null
  for (const alt of tries) {
    const a = squash(alt)
    if (!a) continue
    for (const form of forms) {
      if (!form || isScript(form) !== isScript(alt)) continue
      const f = squash(form)
      if (!f) continue
      const d = a === f ? 0 : lev(a, f)
      if (!best || d < best.d) best = { alt, form, d, n: f.length }
    }
  }
  if (!best) return { ok: false }
  if (best.d === 0) return { ok: true, form: best.form }
  const ok = best.d <= producedSlack(best.n, !!opts.heard)
  return { ok, typo: ok ? best.form : undefined, form: best.form, diff: diffWords(best.alt, best.form) }
}
