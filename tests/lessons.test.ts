import { beforeAll, describe, expect, it } from 'vitest'
import { ALL_UNITS, ALL_WORDS, lessonsOf } from '@/content/course.ts'
import {
  checkpointLesson, dictationEx, enToFa, fillGapEx, grade, hardLesson, mistakeItems, mistakesLesson, speakEx, trueFalseEx, unitLesson,
  type Ex, type LessonOptions,
} from '@/lib/exercises.ts'
import { gradeDictation, gradeSpoken, normFinglish } from '@/lib/grade.ts'
import { MAX_MISTAKES, cleanMistakes, clearMistake, mergeMistakes, mistakeKeys, noteMistake, sentenceKey, type Mistakes } from '@/lib/mistakes.ts'
import { P, PAUSE_MS, freshProgress, parseProgress, paused, setPaused } from '@/lib/store.ts'
import { mergeProgress, sameLearning } from '@/lib/merge.ts'
import { lookupWord, tokenize } from '@/lib/wordLookup.ts'
import { mulberry32, setRng } from '@/lib/random.ts'
import { APP } from '@/app.ts'
import { t } from '@/i18n/index.ts'

beforeAll(() => setRng(mulberry32(4242)))

/** The answer a perfect learner gives (speaking: saying the sentence exactly). */
function perfect(ex: Ex) {
  switch (ex.kind) {
    case 'choice': return ex.answer
    case 'type': return ex.accepted[0]
    case 'produce': return ex.forms[0]
    case 'speak': return ex.accepted[0]
    case 'build': {
      const used = new Set<number>()
      return ex.target.map((t) => {
        const i = ex.tiles.findIndex((x, j) => !used.has(j) && x.key === t)
        used.add(i)
        return i
      })
    }
    default: return 'done' as const
  }
}
const solvable = (exs: Ex[], where: string) => exs.forEach((e, i) => expect(grade(e, perfect(e) as never).ok, `${where}#${i} ${e.kind}: ${e.title}`).toBe(true))

/** Every text has a recording, and the browser can check speech. */
const everything: LessonOptions = { hasVoice: true, canHear: () => true, canSay: true }

describe.runIf(APP.target === 'fa')('listen and type (dictation)', () => {
  it('accepts Persian script with or without the ZWNJ, and Arabic letter variants', () => {
    expect(gradeDictation('می‌خواهم', 'می‌خواهم', 'mikhâham').ok).toBe(true)
    expect(gradeDictation('میخواهم', 'می‌خواهم', 'mikhâham').ok).toBe(true)
    expect(gradeDictation('مي خواهم', 'می‌خواهم', 'mikhâham').ok).toBe(true)
    expect(gradeDictation('سلام!', 'سلام', 'salâm').ok).toBe(true)
  })
  it('accepts Finglish without hats, hyphens or capitals, and x for kh', () => {
    expect(normFinglish('Ketâb-e man')).toBe('ketabeman')
    expect(gradeDictation('salam', 'سلام', 'salâm').ok).toBe(true)
    expect(gradeDictation('Salaam', 'سلام', 'salâm').ok).toBe(true)
    expect(gradeDictation('mixaham', 'می‌خواهم', 'mikhâham').ok).toBe(true)
  })
  it('forgives one typo with a spelling note, and fails a different word', () => {
    expect(gradeDictation('mikhahan', 'می‌خواهم', 'mikhâham')).toEqual({ ok: true, typo: 'mikhâham' })
    expect(gradeDictation('khodâhâfez', 'سلام', 'salâm').ok).toBe(false)
    expect(gradeDictation('', 'سلام', 'salâm').ok).toBe(false)
  })
  it('a dictation exercise plays a known word and grades script and Finglish', () => {
    const w = ALL_WORDS[0].word
    const ex = dictationEx(w)
    expect(ex.prompt).toMatchObject({ audio: w.fa, listen: true })
    expect(ex.prompt.fa).toBeUndefined()
    expect(grade(ex, w.fa).ok).toBe(true)
    expect(grade(ex, w.tr).ok).toBe(true)
    expect(grade(ex, 'zzzzzzzz').ok).toBe(false)
  })
})

describe.runIf(APP.target === 'fa')('graded speaking', () => {
  it('compares loosely: letter variants, diacritics, spaces', () => {
    expect(gradeSpoken('كتاب مي‌خواهم', ['کتاب می‌خواهم'])).toBe(true)
    expect(gradeSpoken('کِتاب میخواهم', ['کتاب می‌خواهم'])).toBe(true)
    expect(gradeSpoken('خداحافظ', ['سلام'])).toBe(false)
    expect(gradeSpoken('', ['سلام'])).toBe(false)
  })
  it('passes when any recognised alternative matches', () => {
    expect(gradeSpoken('خداحافظ\nسلام', ['سلام'])).toBe(true)
  })
  it('a speaking exercise passes when skipped and never needs a microphone to finish', () => {
    const w = ALL_WORDS[0].word
    const ex = speakEx(w)
    expect(grade(ex, 'done').ok).toBe(true)
    expect(grade(ex, w.fa).ok).toBe(true)
    expect(grade(ex, null).ok).toBe(false)
  })
})

describe('new exercise kinds', () => {
  const u = ALL_UNITS[0]
  it('true/false: Yes is right exactly when the meaning shown is the word’s', () => {
    for (let i = 0; i < 20; i++) {
      const w = u.words[i % u.words.length]
      const ex = trueFalseEx(w, u.words)
      const shownTrue = ex.title === t('Does it mean “{w}”?', { w: w.en })
      expect(ex.answer).toBe(shownTrue ? 0 : 1)
      expect(ex.alwaysReveal).toBe(true)
    }
  })
  it('fill the gap: one word blanked, the right option is that word, the rest are not in the sentence', () => {
    for (const unit of ALL_UNITS) for (const s of unit.sentences) {
      const ex = fillGapEx(s, unit.words, unit.id)
      if (!ex) continue
      const right = ex.options[ex.answer].fa!
      expect(s.tiles).toContain(right)
      expect(ex.prompt.fa).toContain('_____')
      expect(ex.prompt.fa!.split(' ')).toHaveLength(s.tiles.length)
      for (const [i, o] of ex.options.entries()) if (i !== ex.answer) expect(s.tiles).not.toContain(o.fa)
      expect(new Set(ex.options.map((o) => o.fa)).size).toBe(ex.options.length)
      expect(ex.item).toBe(sentenceKey(unit.id, s.fa))
    }
  })
  it('wrong word options carry their meaning, for "explain the wrong pick"', () => {
    const ex = enToFa(u.words[0], u.words)
    expect(ex.glosses).toHaveLength(ex.options.length)
    ex.glosses!.forEach((g, i) => expect(g?.fa).toBe(ex.options[i].fa))
    // The meaning picked in a words lesson carries its word too.
    const meaning = unitLesson(u, 'words-1', { hasVoice: false }).find((e) => e.kind === 'choice' && !!e.glosses && !e.faOptions)
    if (!meaning || meaning.kind !== 'choice') throw new Error('expected a meaning choice')
    meaning.glosses!.forEach((g, i) => { expect(g?.en).toBe(meaning.options[i].en); expect(g?.fa).toBeTruthy() })
  })
  it('lessons add dictation and speaking only with audio (and speech checking)', () => {
    const kinds = (o: LessonOptions) => ALL_UNITS.slice(0, 6).flatMap((x) => [...unitLesson(x, 'words-1', o), ...unitLesson(x, 'sentences', o)])
    const none = kinds({ hasVoice: true })
    expect(none.some((e) => e.kind === 'speak' || (e.kind === 'type' && e.dictation))).toBe(false)
    const all = kinds(everything)
    expect(all.some((e) => e.kind === 'speak')).toBe(true)
    expect(all.some((e) => e.kind === 'type' && !!e.dictation)).toBe(APP.target === 'fa')
    // "Can't listen now": no listening at all, even with recordings.
    const quiet = kinds({ hasVoice: false, canHear: () => true, canSay: false })
    expect(quiet.some((e) => e.kind === 'speak' || (e.kind === 'type' && e.dictation) || (e.kind === 'choice' && e.prompt.listen))).toBe(false)
  })
  it('every lesson stays solvable with all the new kinds in', () => {
    for (const unit of ALL_UNITS) for (const l of lessonsOf(unit)) solvable(unitLesson(unit, l.kind, everything), l.key)
  })
})

describe('hard mode and checkpoints', () => {
  it('hard mode hides every Finglish hint and stays solvable', () => {
    for (const unit of ALL_UNITS.slice(0, 8)) {
      const ex = hardLesson(unit, everything)
      expect(ex.length).toBeGreaterThan(8)
      solvable(ex, `${unit.id} hard`)
      for (const e of ex) {
        if (e.kind === 'choice' || e.kind === 'type' || e.kind === 'speak') expect(e.prompt.hideTr).toBe(true)
        if (e.kind === 'choice') e.options.filter((o) => o.fa).forEach((o) => expect(o.hideTr).toBe(true))
        if (e.kind === 'build') {
          expect(e.hideTr).toBe(true)
          expect(e.tiles.every((x) => !x.tr)).toBe(true)
        }
        if (e.kind === 'match') expect(e.hideTr).toBe(true)
      }
      // Typed answers are preferred over picking.
      expect(ex.filter((e) => e.kind === 'type').length).toBeGreaterThanOrEqual(4)
    }
  })
  it('a checkpoint reviews the unit’s own words', () => {
    const unit = ALL_UNITS[2]
    const ex = checkpointLesson(unit, { hasVoice: true })
    solvable(ex, 'checkpoint')
    const keys = ex.flatMap((e) => ('srs' in e && e.srs ? [e.srs] : []))
    expect(keys.length).toBeGreaterThan(4)
    expect(keys.every((k) => k.startsWith(unit.id + ':'))).toBe(true)
  })
})

describe('mistakes', () => {
  it('keeps the newest first and drops the oldest beyond the limit', () => {
    const m: Mistakes = {}
    for (let i = 1; i <= MAX_MISTAKES + 5; i++) noteMistake(m, `k${i}`, i * 1000)
    const keys = mistakeKeys(m)
    expect(keys).toHaveLength(MAX_MISTAKES)
    expect(keys[0]).toBe(`k${MAX_MISTAKES + 5}`)
    expect(keys).not.toContain('k1')
  })
  it('a put-right mistake leaves the list, and a later miss brings it back', () => {
    const m: Mistakes = {}
    noteMistake(m, 'a', 1000)
    clearMistake(m, 'a', 2000)
    expect(mistakeKeys(m)).toEqual([])
    noteMistake(m, 'a', 3000)
    expect(mistakeKeys(m)).toEqual(['a'])
  })
  it('merging two devices: the later event wins per item', () => {
    const phone: Mistakes = { a: 1000, b: -5000 }
    const laptop: Mistakes = { a: -2000, b: 4000, c: 3000 }
    expect(mistakeKeys(mergeMistakes(phone, laptop))).toEqual(['c'])
    expect(cleanMistakes({ a: 'x', b: 0, c: 5, d: NaN })).toEqual({ c: 5 })
    expect(cleanMistakes([1, 2])).toEqual({})
  })
  it('turns keys back into words and sentences, skipping unknown ones', () => {
    const unit = ALL_UNITS[1]
    const s = unit.sentences[0]
    const keys = [ALL_WORDS[3].key, sentenceKey(unit.id, s.fa), 's:nope:x', 'nope']
    const { words, sentences } = mistakeItems(keys)
    expect(words.map((w) => w.key)).toEqual([ALL_WORDS[3].key])
    expect(sentences).toEqual([{ unit, sentence: s }])
    const ex = mistakesLesson(keys, { hasVoice: false })
    expect(ex.some((e) => e.kind === 'build' && e.item === sentenceKey(unit.id, s.fa))).toBe(true)
    solvable(ex, 'mistakes')
  })
})

describe('saving the new progress', () => {
  it('old saves get no gold, no mistakes and no pauses', () => {
    const p = parseProgress(JSON.stringify({ v: 1, xp: 5, settings: { mode: 'latin' } }))
    expect(p.gold).toEqual({})
    expect(p.mistakes).toEqual({})
    expect(p.settings.noListenUntil).toBe(0)
    expect(p.settings.noSpeakUntil).toBe(0)
  })
  it('malformed values are cleaned', () => {
    const p = parseProgress(JSON.stringify({ v: 1, gold: { u1: true, u2: 'yes' }, mistakes: { a: 5, b: 'x' }, settings: { noListenUntil: 'soon', noSpeakUntil: 99 } }))
    expect(p.gold).toEqual({ u1: true })
    expect(p.mistakes).toEqual({ a: 5 })
    expect(p.settings.noListenUntil).toBe(0)
    expect(p.settings.noSpeakUntil).toBe(99)
  })
  it('merging keeps gold from both devices and the latest mistakes, and notices the difference', () => {
    const a = { ...freshProgress(), gold: { u1: true as const }, mistakes: { x: 1000 } }
    const b = { ...freshProgress(), gold: { u2: true as const }, mistakes: { x: -2000, y: 1500 } }
    const m = mergeProgress(a, b)
    expect(m.gold).toEqual({ u1: true, u2: true })
    expect(mistakeKeys(m.mistakes)).toEqual(['y'])
    expect(sameLearning(m, b)).toBe(false)
    expect(sameLearning(m, mergeProgress(b, a))).toBe(true)
  })
  it('"can\'t listen now" lasts an hour', () => {
    setPaused('listen', true, 1_000)
    expect(paused('listen', 1_000 + PAUSE_MS - 1)).toBe(true)
    expect(paused('listen', 1_000 + PAUSE_MS)).toBe(false)
    expect(paused('speak', 2_000)).toBe(false)
    setPaused('listen', false)
    expect(P.settings.noListenUntil).toBe(0)
  })
})

describe('tap a word for its meaning', () => {
  it('finds course words in a sentence', () => {
    const unit = ALL_UNITS.find((x) => x.sentences.some((s) => s.tiles.some((t) => x.words.some((w) => w.fa === t))))!
    const s = unit.sentences.find((x) => x.tiles.some((t) => unit.words.some((w) => w.fa === t)))!
    const toks = tokenize(s.tiles.join(' '))
    expect(toks).toHaveLength(s.tiles.length)
    expect(toks.some((x) => x.word)).toBe(true)
    expect(lookupWord('zzzz-not-a-word')).toBeUndefined()
  })
})
