import { beforeAll, describe, expect, it } from 'vitest'
import { ALL_UNITS, LEVELS, lessonsOf } from '@/content/course.ts'
import { SPOKEN_SHOWN } from '@/content/spoken/index.ts'
import {
  TEST_LISTENING, TEST_MAIN, TEST_SPEAKING, defaultRole, grade, hardLesson, levelTest, roleplayLesson, rolesOf, translateEx,
  typedInSentences, unitLesson, type Ex, type LessonOptions, type ProduceEx,
} from '@/lib/exercises.ts'
import { diffWords, gradeProduced, normIt } from '@/lib/grade.ts'
import { canShadow } from '@/lib/shadow.ts'
import { mulberry32, setRng } from '@/lib/random.ts'
import { APP } from '@/app.ts'

beforeAll(() => setRng(mulberry32(2026)))

const everything: LessonOptions = { hasVoice: true, canHear: () => true, canSay: true }
const produced = (exs: Ex[]) => exs.filter((e): e is ProduceEx => e.kind === 'produce')
const withDialogue = ALL_UNITS.filter((u) => rolesOf(u).length >= 2)

describe.runIf(APP.target === 'fa')('grading a produced Persian sentence', () => {
  const forms = ['کتاب می‌خواهم.', 'کتاب می‌خوام.', 'ketâb mikhâham.']
  it('accepts the script with or without ZWNJ and spaces, and the everyday spoken form', () => {
    expect(gradeProduced('کتاب می‌خواهم', forms).ok).toBe(true)
    const r = gradeProduced('کتاب میخواهم', forms)
    expect(r.ok).toBe(true)
    expect(r.diff).toBeUndefined()
    expect(gradeProduced('كتاب مي خواهم', forms).ok).toBe(true)
    expect(gradeProduced('کتاب میخوام', forms).ok).toBe(true)
  })
  it('accepts Finglish without hats or capitals', () => {
    expect(gradeProduced('Ketab mikhaham', forms).ok).toBe(true)
    expect(gradeProduced('ketaab mixaham', forms).ok).toBe(true)
  })
  it('forgives a small typo but shows it, and fails a different sentence', () => {
    const r = gradeProduced('ketab mikhahan', forms)
    expect(r.ok).toBe(true)
    expect(r.diff?.map((w) => w.s)).toEqual(['ok', 'typo'])
    expect(gradeProduced('khodâhâfez', forms).ok).toBe(false)
    expect(gradeProduced('', forms).ok).toBe(false)
  })
  it('never compares script answers with Finglish forms (or the other way round)', () => {
    expect(gradeProduced('ketab mikhaham', ['کتاب می‌خواهم']).ok).toBe(false)
    expect(gradeProduced('کتاب می‌خواهم', ['ketâb mikhâham']).ok).toBe(false)
  })
  it('a missing word fails and is named in the diff', () => {
    const r = gradeProduced('من می‌خواهم', ['من یک کتاب بزرگ می‌خواهم'])
    expect(r.ok).toBe(false)
    expect(r.diff?.filter((w) => w.s === 'missing').map((w) => w.w)).toEqual(['یک', 'کتاب', 'بزرگ'])
  })
  it('speech recognition gets more slack than typing, and any alternative may pass', () => {
    const target = ['امروز هوا خیلی خوب است']
    const heard = 'امروز هوا خیلی خوبه'
    expect(gradeProduced(heard, target, { heard: true }).ok).toBe(true)
    expect(gradeProduced('سلام\nامروز هوا خیلی خوب است', target, { heard: true }).ok).toBe(true)
  })
})

describe('the word diff', () => {
  it('lines up missing and extra words in order', () => {
    expect(diffWords('I really want a book', 'I want a big book')).toEqual([
      { w: 'I', s: 'ok' }, { w: 'really', s: 'extra' }, { w: 'want', s: 'ok' }, { w: 'a', s: 'ok' }, { w: 'big', s: 'missing' }, { w: 'book', s: 'ok' },
    ])
  })
  it('counts two typed pieces of one model word as that word', () => {
    expect(diffWords('من می خواهم', 'من می‌خواهم').map((w) => w.s)).toEqual(['ok', 'ok'])
    expect(diffWords('ketab e man', 'ketâb-e man').map((w) => w.s)).toEqual(['ok', 'ok'])
  })
  it('ignores punctuation', () => {
    expect(diffWords('سلام، خوبی؟', 'سلام خوبی').every((w) => w.s === 'ok')).toBe(true)
  })
})

describe('Italian answers', () => {
  it('a one-word answer that looks like an article still counts ("uno" = one)', () => {
    expect(normIt('uno')).toBe('uno')
    expect(normIt('la mela')).toBe('mela')
  })
  it('a produced Italian sentence is graded on the Italian itself', () => {
    expect(gradeProduced('Che bello, quante camere ci sono', ['Che bello! Quante camere ci sono?']).ok).toBe(true)
    expect(gradeProduced('perche no', ['Perché no?']).ok).toBe(true)
  })
})

describe('typed translation', () => {
  it('asks for a unit sentence from its meaning and accepts every form of it', () => {
    for (const u of ALL_UNITS) for (const s of u.sentences) {
      const ex = translateEx(s, u.id)
      expect(ex.prompt.en).toBe(s.en)
      expect(ex.prompt.fa).toBeUndefined()
      expect(grade(ex, s.fa).ok, s.fa).toBe(true)
      if (APP.target === 'fa') {
        expect(grade(ex, s.tr).ok, s.tr).toBe(true)
        const spoken = SPOKEN_SHOWN[s.fa]
        if (spoken) expect(grade(ex, spoken).ok, spoken).toBe(true)
      }
      expect(grade(ex, null).ok).toBe(false)
    }
  })
  it('replaces 1 tile build at A1 and about half from A2 on; more in hard mode', () => {
    for (const u of ALL_UNITS) {
      const ex = unitLesson(u, 'sentences', { hasVoice: false })
      const typed = produced(ex).length
      expect(typed, u.id).toBe(typedInSentences(u.level))
      expect(ex.filter((e) => e.kind === 'build').length + typed, u.id).toBe(8)
      // Hard mode: 3 typed sentences (word recall items are counted apart).
      expect(produced(hardLesson(u, { hasVoice: false })).filter((e) => !e.word).length, u.id).toBe(3)
    }
  })
})

describe('role-play', () => {
  it.runIf(withDialogue.length > 0)('every dialogue can be played in every part', () => {
    for (const u of withDialogue) for (const role of rolesOf(u)) {
      for (const canSay of [false, true]) {
        const ex = roleplayLesson(u, { hasVoice: true, canSay, role })
        const mine = u.dialogue!.filter((l) => l.who === role)
        const turns = produced(ex)
        expect(ex[0].kind).toBe('card')
        expect(ex[ex.length - 1]).toMatchObject({ kind: 'card', dialogue: u.dialogue })
        expect(turns.map((x) => x.reveal.fa)).toEqual(mine.map((l) => l.fa))
        for (const turn of turns) {
          expect(turn.soft).toBe(true)
          expect(turn.speech).toBe(canSay)
          expect(turn.role).toBe(role)
          expect(turn.before?.every((b) => b.who !== role)).toBe(true)
          expect(grade(turn, turn.forms[0]).ok).toBe(true)
          expect(grade(turn, { heard: turn.forms[0] }).ok).toBe(true)
        }
        // Every line of the dialogue is either said to the learner or produced by them, in order.
        const flat = ex.flatMap((e) => (e.kind === 'produce' ? [...(e.before ?? []).map((b) => b.fa), e.reveal.fa] : []))
        const lastMine = u.dialogue!.map((l) => l.who).lastIndexOf(role)
        expect(flat).toEqual(u.dialogue!.slice(0, lastMine + 1).map((l) => l.fa))
      }
    }
  })
  it.runIf(withDialogue.length > 0)('gives a part when none is picked (or the pick is unknown)', () => {
    const u = withDialogue[0]
    const turns = produced(roleplayLesson(u, { hasVoice: false, role: 'Nobody' }))
    expect(turns[0].role).toBe(defaultRole(u))
  })
  it('is optional practice: never one of the unit lessons, so finished units stay finished', () => {
    for (const u of ALL_UNITS) expect(lessonsOf(u).some((l) => l.kind === 'roleplay')).toBe(false)
  })
})

describe('level tests: listening and speaking parts', () => {
  for (const lv of LEVELS.filter((l) => l.units.length)) {
    it(`${lv.level}: a listening part and a speaking part at the end`, () => {
      const ex = levelTest(lv.level, everything)
      expect(ex).toHaveLength(TEST_MAIN + TEST_LISTENING + TEST_SPEAKING)
      const speaking = ex.slice(-TEST_SPEAKING)
      expect(speaking.every((e) => e.kind === 'produce' && e.speech)).toBe(true)
      const listening = ex.slice(-TEST_SPEAKING - TEST_LISTENING, -TEST_SPEAKING)
      const dictations = listening.filter((e) => e.kind === 'type' && e.dictation).length
      expect(dictations).toBe(APP.target === 'fa' ? 2 : 0)
      expect(listening.filter((e) => e.kind === 'choice' && e.prompt.listen).length).toBe(TEST_LISTENING - dictations)
      for (const e of ex) {
        const answer = e.kind === 'produce' ? e.forms[0] : e.kind === 'type' ? e.accepted[0] : e.kind === 'choice' ? e.answer : undefined
        if (answer !== undefined) expect(grade(e, answer).ok, e.title).toBe(true)
      }
    })
    it(`${lv.level}: without audio or a microphone, typed speaking and no listening`, () => {
      const ex = levelTest(lv.level, { hasVoice: false })
      expect(ex).toHaveLength(TEST_MAIN + TEST_LISTENING + TEST_SPEAKING)
      expect(ex.some((e) => (e.kind === 'choice' && e.prompt.listen) || (e.kind === 'type' && e.dictation))).toBe(false)
      expect(ex.slice(-TEST_SPEAKING).every((e) => e.kind === 'produce' && !e.speech)).toBe(true)
    })
  }
})

describe('shadowing', () => {
  it('is offered for B1 and up dialogues only', () => {
    for (const u of ALL_UNITS) expect(canShadow(u)).toBe(!!u.dialogue?.length && ['B1', 'B2', 'C1', 'C2'].includes(u.level))
  })
})
