import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { Level } from '@/content/types.ts'
import { LEVELS } from '@/content/course.ts'
import { VOCAB_BY_LEVEL } from '@/content/vocab.ts'
import {
  EXAM_RETAKE_MS, EXAM_SECTIONS, EXAM_SIZE, betterPass, cleanPassedExam, clock, examOpen, mergeExamTried, mergePassedExam, retakeAt, scoreExam,
  type ExamAnswer, type ExamSection,
} from '@/lib/exam.ts'
import { buildExam, examShowsTr, type ExamItem } from '@/lib/examBuild.ts'
import { freshProgress, parseProgress } from '@/lib/store.ts'
import { mergeProgress, sameLearning } from '@/lib/merge.ts'
import { mulberry32, setRng } from '@/lib/random.ts'
import type { Ex } from '@/lib/exercises.ts'
import { APP } from '@/app.ts'

const LV: Level[] = ['A1', 'A2', 'B1', 'B2']
const levels = LV.filter((l) => LEVELS.find((x) => x.level === l)?.units.length)
const voice = { hasVoice: true, canHear: () => true }
const count = (items: ExamItem[], s: ExamSection) => items.filter((i) => i.section === s).length

/** The target-language text an exercise asks about (wrong options may come from anywhere). */
function texts(ex: Ex): string[] {
  switch (ex.kind) {
    case 'choice': return [ex.prompt.fa, ex.prompt.audio].filter((x): x is string => !!x)
    case 'type': return [ex.prompt.fa].filter((x): x is string => !!x)
    case 'build': return [ex.sentence.fa]
    default: return []
  }
}

describe('building an exam', () => {
  beforeEach(() => setRng(mulberry32(11)))
  afterEach(() => setRng(Math.random))

  for (const level of levels) {
    describe(level, () => {
      it('has four sections of the planned size, 30–40 items in all', () => {
        const items = buildExam(level, voice)
        for (const s of EXAM_SECTIONS) {
          expect(count(items, s), s).toBeGreaterThan(0)
          expect(count(items, s), s).toBeLessThanOrEqual(EXAM_SIZE[s])
        }
        expect(count(items, 'vocab')).toBe(EXAM_SIZE.vocab)
        expect(count(items, 'grammar')).toBe(EXAM_SIZE.grammar)
        expect(items.length).toBeGreaterThanOrEqual(30)
        expect(items.length).toBeLessThanOrEqual(40)
        // Sections come in order: vocabulary, grammar, reading, listening.
        const order = items.map((i) => EXAM_SECTIONS.indexOf(i.section))
        expect(order).toEqual([...order].sort((a, b) => a - b))
      })

      it('never asks the same thing twice', () => {
        for (let seed = 1; seed <= 5; seed++) {
          setRng(mulberry32(seed))
          const keys = buildExam(level, voice).map((i) => i.key)
          expect(new Set(keys).size).toBe(keys.length)
        }
      })

      it('only uses that level’s content', () => {
        const units = LEVELS.find((l) => l.level === level)!.units
        const ids = new Set(units.map((u) => u.id))
        const own = new Set<string>()
        for (const u of units) {
          for (const w of u.words) own.add(w.fa)
          for (const s of u.sentences) own.add(s.fa)
          for (const c of [...u.grammar.checks, ...(u.grammar2?.checks ?? [])]) c.options.forEach((o) => own.add(o))
        }
        const track = new Set((APP.id === 'persianmeow' ? VOCAB_BY_LEVEL[level] : []).map((v) => v.key))
        for (const it of buildExam(level, voice)) {
          if (it.unit) expect(ids.has(it.unit), it.key).toBe(true)
          if (it.vocab) expect(track.has(it.vocab), it.key).toBe(true)
          expect(!!it.unit || !!it.vocab, it.key).toBe(true)
          // The thing asked about is from this level.
          if (it.section !== 'reading' && it.unit) expect(texts(it.ex).every((x) => own.has(x)), it.key).toBe(true)
        }
      })

      it('uses the "More words" track in the vocabulary section (PersianMeow)', () => {
        const vocab = buildExam(level, voice).filter((i) => i.section === 'vocab')
        if (APP.id === 'persianmeow') {
          expect(vocab.some((i) => i.vocab)).toBe(true)
          expect(vocab.some((i) => i.unit)).toBe(true)
        } else expect(vocab.every((i) => i.unit)).toBe(true)
      })

      it('leaves listening out when there is no voice', () => {
        const items = buildExam(level, { hasVoice: false })
        expect(count(items, 'listening')).toBe(0)
        expect(count(items, 'vocab')).toBe(EXAM_SIZE.vocab)
      })

      it('gives no hints, and no Finglish from B1', () => {
        for (const { ex } of buildExam(level, voice)) {
          if (ex.kind === 'choice' || ex.kind === 'type') expect(ex.prompt.noHints).toBe(true)
          if (examShowsTr(level)) continue
          if (ex.kind === 'choice') {
            expect(ex.prompt.hideTr).toBe(true)
            expect(ex.options.every((o) => !o.fa || o.hideTr)).toBe(true)
          }
          if (ex.kind === 'type') expect(ex.prompt.hideTr).toBe(true)
          if (ex.kind === 'build') {
            expect(ex.hideTr).toBe(true)
            expect(ex.tiles.every((x) => !x.tr)).toBe(true)
          }
        }
      })
    })
  }

  it('is empty for an unknown level', () => {
    expect(buildExam('C1' as Level, voice)).toEqual([])
  })
})

const ans = (section: ExamSection, right: number, total: number, unit = 'u1'): ExamAnswer[] =>
  Array.from({ length: total }, (_, i) => ({ section, ok: i < right, unit }))

describe('scoring an exam', () => {
  it('scores each section and the whole', () => {
    const s = scoreExam([...ans('vocab', 9, 12), ...ans('grammar', 8, 10), ...ans('reading', 5, 6), ...ans('listening', 4, 6)])
    expect(s.sections.vocab).toEqual({ right: 9, total: 12, pct: 75 })
    expect(s.sections.listening).toEqual({ right: 4, total: 6, pct: 67 })
    expect(s.pct).toBe(Math.round((26 / 34) * 100))
    expect(s.passed).toBe(true)
  })

  it('needs 70% overall', () => {
    // 23/34 = 67.6%, every section at least half.
    const s = scoreExam([...ans('vocab', 8, 12), ...ans('grammar', 7, 10), ...ans('reading', 4, 6), ...ans('listening', 4, 6)])
    expect(s.passed).toBe(false)
    expect(scoreExam([...ans('vocab', 7, 10)]).passed).toBe(true)
    expect(scoreExam([...ans('vocab', 6, 10)]).passed).toBe(false)
  })

  it('needs at least 50% in every section', () => {
    // 29/34 overall, but listening 2/6.
    const s = scoreExam([...ans('vocab', 12, 12), ...ans('grammar', 10, 10), ...ans('reading', 5, 6), ...ans('listening', 2, 6)])
    expect(s.pct).toBeGreaterThanOrEqual(70)
    expect(s.passed).toBe(false)
    expect(scoreExam([...ans('vocab', 12, 12), ...ans('reading', 3, 6)]).passed).toBe(true)
  })

  it('passes without a listening section, and fails with nothing answered', () => {
    const s = scoreExam([...ans('vocab', 10, 12), ...ans('grammar', 8, 10), ...ans('reading', 5, 6)])
    expect(s.sections.listening).toBeUndefined()
    expect(s.passed).toBe(true)
    expect(scoreExam([]).passed).toBe(false)
  })

  it('lists the units to review for weak sections, most missed first', () => {
    const answers: ExamAnswer[] = [
      ...ans('vocab', 12, 12),
      { section: 'grammar', ok: false, unit: 'a' }, { section: 'grammar', ok: false, unit: 'b' }, { section: 'grammar', ok: false, unit: 'b' },
      { section: 'grammar', ok: true, unit: 'c' },
      { section: 'reading', ok: false }, { section: 'reading', ok: true },
    ]
    const s = scoreExam(answers)
    expect(s.weak.map((w) => w.section)).toEqual(['grammar', 'reading'])
    expect(s.weak[0].units).toEqual(['b', 'a'])
    expect(s.weak[1]).toMatchObject({ units: [], vocab: true })
  })
})

describe('when the exam can be taken', () => {
  it('opens at 80% of the level’s units', () => {
    expect(examOpen(7, 10)).toBe(false)
    expect(examOpen(8, 10)).toBe(true)
    expect(examOpen(4, 5)).toBe(true)
    expect(examOpen(0, 0)).toBe(false)
  })

  it('waits 24 hours after a try', () => {
    const at = 1_000_000_000_000
    expect(retakeAt(undefined, at)).toBe(0)
    expect(retakeAt(at, at)).toBe(at + EXAM_RETAKE_MS)
    expect(retakeAt(at, at + EXAM_RETAKE_MS - 1)).toBe(at + EXAM_RETAKE_MS)
    expect(retakeAt(at, at + EXAM_RETAKE_MS)).toBe(0)
    expect(EXAM_RETAKE_MS).toBe(24 * 60 * 60 * 1000)
  })

  it('shows the time as m:ss', () => {
    expect(clock(0)).toBe('0:00')
    expect(clock(125)).toBe('2:05')
    expect(clock(3725)).toBe('1:02:05')
  })
})

describe('saving and syncing passed exams', () => {
  it('starts empty and reads older saves safely', () => {
    expect(freshProgress().passedExam).toEqual({})
    expect(parseProgress(JSON.stringify({ v: 1, xp: 3 })).passedExam).toEqual({})
    const p = parseProgress(JSON.stringify({
      v: 1,
      passedExam: { A1: { score: 84, date: 5 }, A2: { score: 'x', date: 5 }, B1: null, C1: { score: 90, date: 5 }, B2: { score: 140, date: 9 } },
      examTried: { A1: 7, A2: -1, B1: 'x' },
    }))
    expect(p.passedExam).toEqual({ A1: { score: 84, date: 5 }, B2: { score: 100, date: 9 } })
    expect(p.examTried).toEqual({ A1: 7 })
    expect(cleanPassedExam([1, 2])).toEqual({})
  })

  it('keeps the better pass per level, and the later try', () => {
    expect(betterPass({ score: 80, date: 9 }, { score: 90, date: 20 })).toEqual({ score: 90, date: 20 })
    expect(betterPass({ score: 80, date: 9 }, { score: 80, date: 3 })).toEqual({ score: 80, date: 3 })
    expect(mergePassedExam({ A1: { score: 75, date: 1 } }, { A2: { score: 88, date: 2 } })).toEqual({ A1: { score: 75, date: 1 }, A2: { score: 88, date: 2 } })
    expect(mergeExamTried({ A1: 5 }, { A1: 9, B1: 2 })).toEqual({ A1: 9, B1: 2 })
  })

  it('goes through the account sync', () => {
    const local = { ...freshProgress(), passedExam: { A2: { score: 84, date: 100 } }, examTried: { A2: 100 } }
    const remote = { ...freshProgress(), passedExam: { A1: { score: 77, date: 50 } }, examTried: { B1: 70 } }
    const m = mergeProgress(local, remote)
    expect(m.passedExam).toEqual({ A1: { score: 77, date: 50 }, A2: { score: 84, date: 100 } })
    expect(m.examTried).toEqual({ A2: 100, B1: 70 })
    // A pass on this device makes the copies differ, so it is pushed.
    expect(sameLearning(local, remote)).toBe(false)
    expect(sameLearning(m, JSON.parse(JSON.stringify(m)))).toBe(true)
    // A save from before exams merges cleanly.
    const old = JSON.parse(JSON.stringify(freshProgress()))
    delete old.passedExam
    delete old.examTried
    expect(mergeProgress(local, old).passedExam).toEqual(local.passedExam)
  })
})
