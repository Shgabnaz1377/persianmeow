// TEMPORARY checker for writing-task drafts (deleted before the PR).
// Usage: LEVEL=a2 npx vitest run tests/writing-draft.test.ts
import { describe, expect, it } from 'vitest'
import { allSpeech } from '@/content/speech.ts'
import { HOMOGRAPHS } from '@/content/homographs.ts'
import { READING_PAIRS } from '@/content/readings.ts'
import { stripVowels, vocalize, wordReadings } from '@/lib/vocalize.ts'
import { checklist, countWords } from '@/lib/writing.ts'
import type { Unit, WritingTask } from '@/content/types.ts'
import { A2 } from '@/content/a2.ts'
import { B1 } from '@/content/b1.ts'
import { B2 } from '@/content/b2.ts'

const LEVEL = (process.env.LEVEL ?? 'a2').toLowerCase()
const UNITS: Record<string, Unit[]> = { a2: A2, b1: B1, b2: B2 }

type Draft = Record<string, { writing: WritingTask; it: { prompt: string; model: string } }>

describe(`writing drafts ${LEVEL}`, () => {
  it('are complete, line up and read like the course', async () => {
    const mod = await import(`@/content/writing-drafts/${LEVEL}.ts`)
    const draft: Draft = mod.DRAFT
    const units = UNITS[LEVEL]
    const errs: string[] = []

    const allowed = new Set<string>([...HOMOGRAPHS.map((h) => stripVowels(h.bare)), ...Object.keys(READING_PAIRS)])
    const forms = new Map<string, Map<string, string>>()
    for (const s of allSpeech()) {
      if (!s.tr || [...s.text].length === 1 || s.where.includes('writing')) continue
      const v = vocalize(s.text, s.tr)
      if (!v) continue
      for (const [bare, r] of wordReadings(s.text, v)) {
        if (!forms.has(bare)) forms.set(bare, new Map())
        if (!forms.get(bare)!.has(r)) forms.get(bare)!.set(r, s.tr)
      }
    }
    const SHADDA = 'ّ'
    const FATHA = 'َ'
    const PRONOUN_END = /[َِ]([تشم]|تان|شان|مان)$/
    const norm = (s: string) => s.replace(new RegExp(SHADDA + '$'), '').replace(PRONOUN_END, (_, end) => FATHA + end)
    const mine = new Map<string, Map<string, string>>()
    const look = (id: string, fa: string, tr: string) => {
      const v = vocalize(fa, tr)
      if (!v) { errs.push(`${id}: Finglish does not line up with the script:\n      ${fa}\n      ${tr}`); return }
      for (const [bare, r] of wordReadings(fa, v)) {
        if (allowed.has(bare)) continue
        const course = forms.get(bare)
        if (course && ![...course.keys()].some((k) => norm(k) === norm(r)))
          errs.push(`${id}: "${bare}" read ${r} here but the course reads it ${[...course.keys()].join(' / ')} (e.g. "${[...course.values()][0]}")`)
        if (!mine.has(bare)) mine.set(bare, new Map())
        mine.get(bare)!.set(r, tr)
        const rs = [...mine.get(bare)!.keys()]
        if (rs.some((x) => norm(x) !== norm(rs[0]))) errs.push(`${id}: "${bare}" read two ways in the drafts: ${rs.join(' / ')}`)
      }
    }

    for (const u of units) {
      const d = draft[u.id]
      if (!d) { errs.push(`${u.id}: no draft`); continue }
      const w = d.writing
      if (!w.prompt?.trim()) errs.push(`${u.id}: no prompt`)
      if (!d.it?.prompt?.trim() || !d.it?.model?.trim()) errs.push(`${u.id}: Italian prompt/model missing`)
      if (w.mustUse.length < 3 || w.mustUse.length > 5) errs.push(`${u.id}: mustUse needs 3–5 items`)
      if (!w.model.fa || !w.model.tr || !w.model.en) errs.push(`${u.id}: model incomplete`)
      const n = countWords(w.model.fa)
      if (n < w.minWords) errs.push(`${u.id}: model has ${n} words, minWords is ${w.minWords}`)
      const ticks = checklist(w, w.model.fa)
      w.mustUse.forEach((m, i) => { if (!ticks[i]) errs.push(`${u.id}: the model does not use "${m.fa}"`) })
      const trTicks = checklist(w, w.model.tr)
      w.mustUse.forEach((m, i) => { if (!trTicks[i]) errs.push(`${u.id}: the model's Finglish does not contain "${m.tr}" (check spelling)`) })
      look(`${u.id} model`, w.model.fa, w.model.tr)
      for (const m of w.mustUse) look(`${u.id} mustUse`, m.fa, m.tr)
    }
    for (const id of Object.keys(draft)) if (!units.some((u) => u.id === id)) errs.push(`${id}: not a ${LEVEL} unit`)
    if (errs.length) console.log(errs.join('\n'))
    expect(errs).toEqual([])
  })
})
