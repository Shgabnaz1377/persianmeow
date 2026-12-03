import { describe, expect, it } from 'vitest'
import { VOCAB, VOCAB_BY_LEVEL } from '@/content/vocab.ts'
import { VOCAB_LEVELS } from '@/content/vocabLevels.ts'
import { VOCAB_IT } from '@/content/i18n/it/vocab.ts'
import { ALL_WORDS } from '@/content/course.ts'
import { vocabLesson, vocabState } from '@/lib/vocabLesson.ts'
import { review } from '@/lib/srs.ts'
import type { Card } from '@/lib/srs.ts'
import { APP } from '@/app.ts'

const bare = (fa: string) => fa.replace(/[ً-ٰٟ‌ ]/g, '')

// The vocabulary track is PersianMeow's (Persian words); Bego Ciao teaches Italian.
describe.runIf(APP.id === 'persianmeow')('vocabulary track', () => {
  it('reaches about 4,300 words by the end of B2, units included', () => {
    const total = ALL_WORDS.filter((w) => w.unit.level).length + VOCAB.length
    expect(total).toBeGreaterThanOrEqual(4000)
    for (const l of ['A1', 'A2', 'B1', 'B2'] as const) expect(VOCAB_BY_LEVEL[l].length).toBeGreaterThan(200)
  })
  it('never repeats a Persian word, nor one the units teach', () => {
    const fas = VOCAB.map((v) => bare(v.word.fa))
    expect(new Set(fas).size).toBe(fas.length)
    const taught = new Set(ALL_WORDS.map((w) => bare(w.word.fa)))
    expect(fas.filter((f) => taught.has(f))).toEqual([])
  })
  it('has a level and an Italian meaning for every word', () => {
    expect(VOCAB.filter((v) => !v.it?.trim()).map((v) => v.key)).toEqual([])
    expect(Object.keys(VOCAB_IT).sort()).toEqual(Object.keys(VOCAB_LEVELS).sort())
  })
  it('builds a round of new words, then reviews them when due', () => {
    const cards: Record<string, Card> = {}
    const opts = { hasVoice: false }
    const first = vocabLesson('A2', cards, 100, opts)
    const keys = first.flatMap((e) => ('srs' in e && e.srs ? [e.srs] : []))
    expect(new Set(keys).size).toBe(5)
    for (const k of keys) cards[k] = review(undefined, true, 100)
    expect(vocabState('A2', cards, 100)).toMatchObject({ seen: 5, learned: 0, due: 0 })
    const next = vocabLesson('A2', cards, 101, opts)
    const nextKeys = new Set(next.flatMap((e) => ('srs' in e && e.srs ? [e.srs] : [])))
    for (const k of keys) expect(nextKeys.has(k)).toBe(true)
    expect(vocabState('A2', cards, 101).due).toBe(5)
  })
})

describe.runIf(APP.id === 'persianmeow')('vocabulary in Italian', () => {
  it('shows the main meaning and accepts the extra ones', async () => {
    const { setLang } = await import('@/i18n/index.ts')
    const { vocabWord } = await import('@/lib/vocabLesson.ts')
    setLang('it')
    const withAlt = VOCAB.find((v) => v.it?.includes('(anche: '))!
    const w = vocabWord(withAlt)
    expect(w.en).not.toContain('anche')
    expect(w.alt?.length).toBeGreaterThan(0)
    setLang('en')
  })
})
