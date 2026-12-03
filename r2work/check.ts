// Temporary helper (not committed): checks reading2 JSON drafts against the course.
//   node r2work/check.ts r2work/json/b1-travel.json [...more]      check drafts
//   node r2work/check.ts --word کتاب خواندن ...                       how the course writes these words
import { readFileSync } from 'node:fs'
import { allSpeech } from '../src/content/speech.ts'
import { HOMOGRAPHS } from '../src/content/homographs.ts'
import { READING_PAIRS } from '../src/content/readings.ts'
import { stripVowels, vocalize, wordReadings } from '../src/lib/vocalize.ts'

const allowed = new Set<string>([...HOMOGRAPHS.map((h) => stripVowels(h.bare)), ...Object.keys(READING_PAIRS)])
const forms = new Map<string, Map<string, Set<string>>>()
for (const it of allSpeech()) {
  if (!it.tr || [...it.text].length === 1) continue
  const v = vocalize(it.text, it.tr)
  if (!v) continue
  for (const [bare, reading] of wordReadings(it.text, v)) {
    if (!forms.has(bare)) forms.set(bare, new Map())
    const m = forms.get(bare)!
    if (!m.has(reading)) m.set(reading, new Set())
    m.get(reading)!.add(it.tr)
  }
}
const SHADDA = '\u0651', FATHA = '\u064E'
const PRONOUN_END = /[\u064E\u0650]([تشم]|تان|شان|مان)$/
const norm = (s: string) => s.replace(new RegExp(SHADDA + '$'), '').replace(PRONOUN_END, (_, end) => FATHA + end)

const args = process.argv.slice(2)
if (args[0] === '--word') {
  for (const w of args.slice(1)) {
    const m = forms.get(stripVowels(w))
    if (!m) { console.log(`${w}: not in the course yet`); continue }
    for (const [r, ex] of m) console.log(`${w}: ${r}  e.g. ${[...ex].slice(0, 2).join(' / ')}`)
  }
  process.exit(0)
}
let problems = 0
const local = new Map<string, Map<string, string>>()
for (const f of args) {
  const d = JSON.parse(readFileSync(f, 'utf8'))
  const r = d.reading2
  const where = f.replace(/.*[\/]/, '')
  if (!r?.title || !Array.isArray(r.paragraphs) || r.paragraphs.length < 2) { console.log(`✗ ${where}: reading2 needs title and 2+ paragraphs`); problems++ }
  if (!Array.isArray(r?.questions) || r.questions.length < 3) { console.log(`✗ ${where}: reading2 needs 3+ questions`); problems++ }
  for (const q of r?.questions ?? []) if (!(q.answer >= 0 && q.answer < q.options.length)) { console.log(`✗ ${where}: answer out of range: ${q.q}`); problems++ }
  const it = d.it
  if (!it?.title || it.paragraphs?.length !== r.paragraphs.length || it.questions?.length !== r.questions.length ||
    it.questions.some((q: { options: string[] }, i: number) => q.options.length !== r.questions[i].options.length)) { console.log(`✗ ${where}: Italian shape does not match`); problems++ }
  let words = 0
  for (const [pi, p] of (r?.paragraphs ?? []).entries()) {
    words += p.fa.split(/\s+/).length
    if (!p.fa || !p.tr || !p.en) { console.log(`✗ ${where} ¶${pi + 1}: missing fa/tr/en`); problems++; continue }
    const v = vocalize(p.fa, p.tr)
    if (!v) { console.log(`✗ ${where} ¶${pi + 1}: Finglish does not line up with the Persian (check each word, ZWNJ, ezâfe, missing words)`); problems++; continue }
    for (const [bare, reading] of wordReadings(p.fa, v)) {
      if (allowed.has(bare)) continue
      const m = forms.get(bare)
      if (m && ![...m.keys()].some((x) => norm(x) === norm(reading))) {
        problems++
        console.log(`✗ ${where} ¶${pi + 1}: ${bare} read as ${reading}, the course reads it ${[...m].map(([x, ex]) => `${x} (e.g. ${[...ex][0]})`).join(' or ')}`)
      }
      // consistency across the drafts being checked together
      if (!local.has(bare)) local.set(bare, new Map())
      const lm = local.get(bare)!
      const other = [...lm.keys()].find((x) => norm(x) !== norm(reading))
      if (!m && other) { problems++; console.log(`✗ ${where} ¶${pi + 1}: ${bare} read as ${reading} here but ${other} in ${lm.get(other)}`) }
      if (!lm.has(reading)) lm.set(reading, `${where} ¶${pi + 1}`)
    }
  }
  console.log(`${where}: ${r.paragraphs.length} paragraphs, ~${words} words`)
}
console.log(problems ? `${problems} problem(s)` : 'OK')
process.exit(problems ? 1 : 0)
