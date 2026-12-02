import { beforeAll, describe, expect, it } from 'vitest'
import { ALL_UNITS, ALL_WORDS, LEVELS, wordByKey, wordsFor } from '@/content/course.ts'
import {
  dictationEx, grade, hardLesson, listenSayEx, mistakesLesson, recallEx, reviewLesson, speakEx, unitLesson, withoutListening,
  withoutSpeaking, wordForms, wordsAgain, type Ex, type LessonOptions, type ProduceEx,
} from '@/lib/exercises.ts'
import { gradeWord } from '@/lib/grade.ts'
import { mulberry32, pick, setRng } from '@/lib/random.ts'
import { APP } from '@/app.ts'

beforeAll(() => setRng(mulberry32(1404)))

const fa = APP.target === 'fa'
/** Typed or said in the language being learned (not picked, not built from tiles, not the meaning typed). */
const productive = (e: Ex) => e.kind === 'produce' || e.kind === 'speak' || (e.kind === 'type' && (!!e.dictation || !!e.answers))
/** Share of productive items among the exercises (cards are not exercises). */
function share(lessons: Ex[][]) {
  const items = lessons.flat().filter((e) => e.kind !== 'card')
  return items.filter(productive).length / items.length
}
const fresh = { seen: () => false }
const speech: LessonOptions = { hasVoice: true, canHear: () => true, canSay: fa, ...fresh }
const noSpeech: LessonOptions = { hasVoice: true, canHear: () => true, canSay: false, ...fresh }
const noAudio: LessonOptions = { hasVoice: false, canHear: () => false, canSay: false, ...fresh }
/** Which word an exercise is about (its review key). */
const keyOf = (e: Ex) => ('srs' in e ? e.srs : undefined)

describe.runIf(fa)('grading a recalled Persian word', () => {
  const forms = (w: string) => wordForms(ALL_WORDS.find((r) => r.word.fa === w)!.word)
  it('takes script with or without ZWNJ, vowel marks or Arabic letter variants', () => {
    expect(gradeWord('میخواهم', ['می‌خواهم', 'mikhâham']).ok).toBe(true)
    expect(gradeWord('مي خواهم', ['می‌خواهم', 'mikhâham']).ok).toBe(true)
    expect(gradeWord('کِتاب', ['کتاب', 'ketâb'])).toEqual({ ok: true })
  })
  it('takes Finglish without hats, capitals or hyphens, with x for kh', () => {
    expect(gradeWord('Salaam', ['سلام', 'salâm'])).toEqual({ ok: true })
    expect(gradeWord('xodahafez', ['خداحافظ', 'khodâhâfez'])).toEqual({ ok: true })
  })
  it('forgives a missing ezâfe, in Finglish and in script', () => {
    expect(gradeWord('kif pul', ['کیف پول', 'kif-e pul'])).toEqual({ ok: true })
    expect(gradeWord('hafte pish', ['هفته‌ی پیش', 'hafte-ye pish'])).toEqual({ ok: true })
    expect(gradeWord('هفته پیش', ['هفته‌ی پیش', 'hafte-ye pish'])).toEqual({ ok: true })
  })
  it('forgives one typo in a word of 4+ letters (and says so), none in a short word', () => {
    expect(gradeWord('khodahafes', ['خداحافظ', 'khodâhâfez'])).toEqual({ ok: true, typo: 'khodâhâfez' })
    expect(gradeWord('salan', ['سلام', 'salâm'])).toEqual({ ok: true, typo: 'salâm' })
    expect(gradeWord('ne', ['نه', 'na']).ok).toBe(false)
    expect(gradeWord('mersi', ['سلام', 'salâm']).ok).toBe(false)
    expect(gradeWord('', ['سلام', 'salâm']).ok).toBe(false)
  })
  it('never compares script with Finglish', () => {
    expect(gradeWord('salam', ['سلام']).ok).toBe(false)
    expect(gradeWord('سلام', ['salâm']).ok).toBe(false)
  })
  it('gives speech recognition more slack, and any alternative may pass', () => {
    expect(gradeWord('خداحافض', ['خداحافظ'], { heard: true }).ok).toBe(true)
    expect(gradeWord('سلام\nخداحافظ', ['خداحافظ'], { heard: true }).ok).toBe(true)
  })
  it('accepts the object marker را on its own', () => {
    expect(gradeWord('را', forms('را')).ok).toBe(true)
    expect(gradeWord('ra', forms('را')).ok).toBe(true)
  })
  it('accepts another course word with exactly this meaning, not a near one', () => {
    expect(gradeWord('mersi', forms('ممنون')).ok).toBe(true)
    expect(gradeWord('shomâ', forms('تو')).ok).toBe(false)
  })
  it('does not take the spoken form for a word the course teaches as "written"', () => {
    expect(gradeWord('mikham', forms('می‌خواهم')).ok).toBe(false)
    expect(gradeWord('mikhaham', forms('می‌خواهم')).ok).toBe(true)
  })
  it('a recall exercise notes a forgiven typo when typed, not when heard', () => {
    const r = ALL_WORDS.find((x) => x.word.fa === 'خداحافظ')!
    const ex = recallEx(r.word, r.unit.id, { srs: r.key, speech: true })
    expect(grade(ex, 'khodahafes')).toMatchObject({ ok: true, note: expect.stringContaining('khodâhâfez') })
    expect(grade(ex, { heard: 'خداحافض' })).toEqual({ ok: true })
    expect(grade(ex, 'salam').ok).toBe(false)
  })
})

describe.runIf(!fa)('grading a recalled Italian word', () => {
  const itOpts = { target: 'it' as const }
  it('takes the word with or without its article, accents or capitals, and one typo', () => {
    expect(gradeWord('conto', ['il conto'], itOpts)).toEqual({ ok: true })
    expect(gradeWord('Il Conto', ['il conto'], itOpts)).toEqual({ ok: true })
    expect(gradeWord('perche', ['perché'], itOpts)).toEqual({ ok: true })
    expect(gradeWord('finestar', ['la finestra'], itOpts)).toEqual({ ok: true, typo: 'la finestra' })
    expect(gradeWord('porta', ['la finestra'], itOpts).ok).toBe(false)
  })
  it('recall is typed only (no Finglish, no speech items)', () => {
    const r = ALL_WORDS[0]
    const forms = recallEx(r.word, r.unit.id).forms
    expect(forms[0]).toBe(r.word.fa)
    expect(forms.some((f) => /\p{Script=Arabic}/u.test(f))).toBe(false)
    const real: LessonOptions = { hasVoice: true, canHear: () => true, canSay: false, ...fresh }
    const ex = ALL_UNITS.flatMap((u) => unitLesson(u, 'words-1', real))
    expect(ex.some((e) => e.kind === 'speak' || (e.kind === 'type' && !!e.dictation))).toBe(false)
    expect(ex.filter((e): e is ProduceEx => e.kind === 'produce').every((e) => !e.speech)).toBe(true)
  })
})

describe('words lessons: meet, recognise, then recall', () => {
  it('every word is met on a card, recognised, then recalled, in that order; nothing productive comes first', () => {
    for (const u of ALL_UNITS) for (const kind of ['words-1', 'words-2'] as const) {
      const ex = unitLesson(u, kind, speech)
      for (const w of wordsFor(u, kind)) {
        const k = `${u.id}:${w.fa}`
        const card = ex.findIndex((e) => e.kind === 'card' && e.word?.fa === w.fa)
        const firstSeen = ex.findIndex((e) => e.kind === 'choice' && keyOf(e) === k)
        const firstMade = ex.findIndex((e) => productive(e) && keyOf(e) === k)
        expect(card, `${u.id} ${w.fa} card`).toBeGreaterThanOrEqual(0)
        expect(card, `${u.id} ${w.fa}`).toBeLessThan(firstSeen)
        expect(firstSeen, `${u.id} ${w.fa}`).toBeLessThan(firstMade)
        expect(ex[firstMade]).toMatchObject({ kind: 'produce', word: true, srs: k })
      }
    }
  })
  it('a word already seen gets no card, and recall still follows its recognition', () => {
    const u = ALL_UNITS[0]
    const ex = unitLesson(u, 'words-1', { ...speech, seen: () => true })
    expect(ex.some((e) => e.kind === 'card')).toBe(false)
    expect(ex[0].kind).toBe('choice')
  })
  it('recall shows the meaning, and the picture where the word has one; speech only where it works', () => {
    const u = ALL_UNITS[0]
    for (const o of [speech, noSpeech]) {
      const recalls = unitLesson(u, 'words-1', o).filter((e): e is ProduceEx => e.kind === 'produce' && !!e.word)
      expect(recalls.length).toBeGreaterThanOrEqual(wordsFor(u, 'words-1').length)
      for (const r of recalls) {
        expect(r.prompt.en).toBeTruthy()
        expect(r.prompt.fa).toBeUndefined()
        expect(r.speech).toBe(!!o.canSay)
        expect(grade(r, r.forms[0]).ok).toBe(true)
        expect(grade(r, r.reveal.tr ?? '').ok).toBe(fa)
      }
    }
  })
  it('the extra production is heard and said, else heard and typed, else recalled: never dropped', () => {
    const u = ALL_UNITS[0]
    const n = wordsFor(u, 'words-1').length
    const extra = (o: LessonOptions) => unitLesson(u, 'words-1', o).filter(productive).length - n
    expect(extra(speech)).toBe(wordsAgain(u.level, n))
    expect(extra(noSpeech)).toBe(wordsAgain(u.level, n))
    expect(extra(noAudio)).toBe(wordsAgain(u.level, n))
    expect(unitLesson(u, 'words-1', speech).some((e) => e.kind === 'speak' && e.prompt.listen)).toBe(fa)
    expect(unitLesson(u, 'words-1', noSpeech).some((e) => e.kind === 'type' && !!e.dictation)).toBe(fa)
  })
  it.each([['with speech', speech], ['without speech', noSpeech], ['without audio', noAudio]] as const)(
    'is at least 40%% productive at A1 and 50%% from A2, averaged over 20 lessons (%s)', (_, o) => {
      for (const lv of LEVELS.filter((l) => l.units.length)) {
        const lessons = Array.from({ length: 20 }, (_, i) => unitLesson(lv.units[i % lv.units.length], i % 2 ? 'words-2' : 'words-1', o))
        expect(share(lessons), lv.level).toBeGreaterThanOrEqual(lv.level === 'A1' ? 0.4 : 0.5)
      }
    })
})

describe('review and mistakes rounds', () => {
  const refs = () => pick(ALL_WORDS, 12)
  it('well-known words (box 2+) are produced, never picked', () => {
    const ex = reviewLesson(refs(), { ...speech, box: () => 3 })
    expect(ex.filter((e) => e.kind !== 'match').every(productive)).toBe(true)
  })
  it('are at least half productive, even when every word is weak', () => {
    for (const o of [speech, noSpeech, noAudio]) {
      const weak = Array.from({ length: 20 }, () => reviewLesson(refs(), { ...o, box: () => 1 }))
      expect(share(weak)).toBeGreaterThanOrEqual(0.5)
      const mixed = Array.from({ length: 20 }, () => reviewLesson(refs(), { ...o, box: (k) => 1 + (k.length % 4) }))
      expect(share(mixed)).toBeGreaterThanOrEqual(0.5)
      const mistakes = Array.from({ length: 20 }, () => mistakesLesson(refs().map((r) => r.key), o))
      expect(share(mistakes)).toBeGreaterThanOrEqual(0.5)
    }
  })
  it('every item in a review round can be answered', () => {
    for (const o of [speech, noAudio]) {
      for (const e of reviewLesson(refs(), { ...o, box: (k) => k.length % 4 })) {
        if (e.kind === 'produce') expect(grade(e, e.forms[0]).ok).toBe(true)
        if (e.kind === 'speak') expect(grade(e, e.accepted[0]).ok).toBe(true)
      }
    }
  })
})

describe('"can\'t speak now" and "can\'t listen now" switch to typing', () => {
  const r = ALL_WORDS[0]
  const recall = recallEx(r.word, r.unit.id, { srs: r.key, speech: true })
  it('a word to say becomes a dictation (or typed recall); a recall is typed; a sentence to say goes', () => {
    const say = listenSayEx(r.word, { srs: r.key })
    expect(withoutSpeaking(say, { ...noSpeech })).toMatchObject(fa ? { kind: 'type', srs: r.key } : { kind: 'produce', speech: false, srs: r.key })
    expect(withoutSpeaking(say, noAudio)).toMatchObject({ kind: 'produce', speech: false, srs: r.key })
    expect(withoutSpeaking(recall, noSpeech)).toMatchObject({ kind: 'produce', speech: false, word: true })
    expect(withoutSpeaking(speakEx(r.unit.sentences[0], { item: 's:x' }), noSpeech)).toBeNull()
  })
  it('a heard word becomes recall; picking by ear goes; other items stay', () => {
    expect(withoutListening(dictationEx(r.word, { srs: r.key }), noAudio)).toMatchObject({ kind: 'produce', word: true, srs: r.key, speech: false })
    expect(withoutListening(listenSayEx(r.word, { srs: r.key }), { ...noAudio, canSay: true })).toMatchObject({ kind: 'produce', speech: true })
    expect(withoutListening(dictationEx(r.unit.sentences[0], { item: 's:x' }), noAudio)).toBeNull()
    expect(withoutListening(recall, noAudio)).toBe(recall)
    expect(wordByKey.get(r.key)?.word).toBe(r.word)
  })
})

describe('hard mode', () => {
  it('recalls words with no Finglish hints and stays solvable', () => {
    for (const u of ALL_UNITS.slice(0, 6)) {
      const recalls = hardLesson(u, speech).filter((e): e is ProduceEx => e.kind === 'produce' && !!e.word)
      expect(recalls.length).toBeGreaterThanOrEqual(2)
      for (const e of recalls) {
        expect(e.prompt.hideTr).toBe(true)
        expect(grade(e, e.forms[0]).ok).toBe(true)
      }
    }
  })
})
