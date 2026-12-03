import type { ListeningPiece, ListeningTr } from './types.ts'
import { genderOf } from '../speakers.ts'
import { vocalize } from '../../lib/vocalize.ts'

const filled = (s: unknown) => typeof s === 'string' && s.trim().length > 0
/** Persian without punctuation, for "this phrase is in that line". */
const bare = (s: string) => s.replace(/[.،؟!«»:؛…]/g, '').replace(/\s+/g, ' ').trim()

/** The rules of src/content/listening/types.ts. Returns one message per problem. */
export function validateListening(pieces: ListeningPiece[]): string[] {
  const errs: string[] = []
  const ids = new Set<string>()
  for (const p of pieces) {
    const at = `listening ${p.id}`
    if (ids.has(p.id)) errs.push(`${at}: duplicate id`)
    ids.add(p.id)
    if (!/^(a2|b1|b2)-[a-z0-9-]+$/.test(p.id) || !p.id.startsWith(p.level.toLowerCase() + '-')) errs.push(`${at}: id must be kebab-case and start with its level (${p.level.toLowerCase()}-)`)
    for (const k of ['title', 'fa', 'tr', 'setting'] as const) if (!filled(p[k])) errs.push(`${at}: ${k} is empty`)
    if (p.lines.length < 8 || p.lines.length > 16) errs.push(`${at}: ${p.lines.length} lines (8–16)`)
    const speakers = [...new Set(p.lines.map((l) => l.who))]
    if (speakers.length < 2 || speakers.length > 3) errs.push(`${at}: ${speakers.length} speakers (2–3)`)
    const byGender: Record<string, number> = {}
    for (const s of speakers) {
      const g = genderOf(s)
      if (!g) errs.push(`${at}: speaker "${s}" has no gender (use the cast, src/content/cast.ts)`)
      else byGender[g] = (byGender[g] ?? 0) + 1
    }
    if (Object.values(byGender).some((n) => n > 2)) errs.push(`${at}: more than two speakers of one gender (they would share a voice)`)
    p.lines.forEach((l, i) => {
      for (const k of ['who', 'fa', 'tr', 'en'] as const) if (!filled(l[k])) errs.push(`${at} line ${i + 1}: ${k} is empty`)
      if (filled(l.fa) && filled(l.tr) && vocalize(l.fa, l.tr) === null) errs.push(`${at} line ${i + 1}: the Finglish does not line up with the script: ${l.tr}`)
    })
    if (p.questions.length < 3 || p.questions.length > 4) errs.push(`${at}: ${p.questions.length} questions (3–4)`)
    p.questions.forEach((q, i) => {
      if (!filled(q.q)) errs.push(`${at} question ${i + 1}: empty`)
      if (q.options.length < 3 || q.options.length > 4) errs.push(`${at} question ${i + 1}: ${q.options.length} options (3–4)`)
      if (new Set(q.options).size !== q.options.length || !q.options.every(filled)) errs.push(`${at} question ${i + 1}: options must be filled and different`)
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) errs.push(`${at} question ${i + 1}: answer out of range`)
    })
    if (p.phrases.length < 3 || p.phrases.length > 5) errs.push(`${at}: ${p.phrases.length} key phrases (3–5)`)
    for (const ph of p.phrases) {
      for (const k of ['fa', 'tr', 'en', 'note'] as const) if (!filled(ph[k])) errs.push(`${at} phrase ${ph.fa}: ${k} is empty`)
      if (!p.lines.some((l) => bare(l.fa).includes(bare(ph.fa)))) errs.push(`${at}: key phrase "${ph.fa}" is not in any line`)
      if (filled(ph.fa) && filled(ph.tr) && vocalize(ph.fa, ph.tr) === null) errs.push(`${at} phrase ${ph.fa}: the Finglish does not line up with the script: ${ph.tr}`)
    }
  }
  return errs
}

/** The Italian side: one entry per piece, same order and lengths, phrases matching. */
export function validateListeningTr(pieces: ListeningPiece[], tr: Record<string, ListeningTr>): string[] {
  const errs: string[] = []
  for (const p of pieces) {
    const x = tr[p.id]
    const at = `listening ${p.id} (it)`
    if (!x) { errs.push(`${at}: missing`); continue }
    if (!filled(x.title) || !filled(x.setting)) errs.push(`${at}: title or setting is empty`)
    if (x.lines.length !== p.lines.length || !x.lines.every(filled)) errs.push(`${at}: ${x.lines.length} lines, the piece has ${p.lines.length}`)
    if (x.questions.length !== p.questions.length) errs.push(`${at}: ${x.questions.length} questions, the piece has ${p.questions.length}`)
    x.questions.forEach((q, i) => {
      const o = p.questions[i]
      if (!o) return
      if (!filled(q.q) || q.options.length !== o.options.length || !q.options.every(filled)) errs.push(`${at} question ${i + 1}: question or options do not match`)
    })
    if (x.phrases.length !== p.phrases.length) errs.push(`${at}: ${x.phrases.length} phrases, the piece has ${p.phrases.length}`)
    x.phrases.forEach((ph, i) => {
      if (ph.fa !== p.phrases[i]?.fa) errs.push(`${at} phrase ${i + 1}: "${ph.fa}" is not the piece's "${p.phrases[i]?.fa}"`)
      if (!filled(ph.it) || !filled(ph.note)) errs.push(`${at} phrase ${i + 1}: meaning or note is empty`)
    })
  }
  for (const id of Object.keys(tr)) if (!pieces.some((p) => p.id === id)) errs.push(`listening (it): ${id} is not a piece`)
  return errs
}
