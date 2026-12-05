import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { ALL_UNITS, LEVELS, lessonsOf, unitById } from '@/content/course.ts'
import { CAST_BY_NAME } from '@/content/cast.ts'
import { callLines, callVoices, dialogueVoices } from '@/content/speakers.ts'
import { allSpeech } from '@/content/speech.ts'
import { clipKey } from '@/content/voices.ts'
import { IT_A1 } from '@/content/i18n/it/a1.ts'
import { callsLesson, transformAnswers, transformEx, transformExercises } from '@/lib/drills.ts'
import { grade, levelTest, roleplayLesson, rolesOf, unitLesson, type ChoiceEx, type TypeEx } from '@/lib/exercises.ts'
import { P, nextLesson, unitDone, unitProgress, unitUnlocked } from '@/lib/store.ts'
import { stripPunct } from '@/content/validate.ts'
import { mulberry32, setRng } from '@/lib/random.ts'
import { APP } from '@/app.ts'

beforeAll(() => setRng(mulberry32(2026)))

const PERSIAN = /^[؀-ۿ‌\s،؟.!:«»؛\-]+$/
const A1 = LEVELS.find((l) => l.level === 'A1')!.units
const withTransforms = ALL_UNITS.filter((u) => u.grammar.transforms?.length)
const withCalls = ALL_UNITS.filter((u) => u.calls?.length)

describe.runIf(APP.id === 'persianmeow')('A1 conversations', () => {
  it('every A1 unit has a dialogue of 6–10 lines, spoken by the cast, in Persian script, with Finglish and a meaning', () => {
    expect(A1).toHaveLength(23)
    for (const u of A1) {
      const d = u.dialogue ?? []
      expect(d.length, u.id).toBeGreaterThanOrEqual(6)
      expect(d.length, u.id).toBeLessThanOrEqual(10)
      for (const l of d) {
        expect(CAST_BY_NAME.has(l.who), `${u.id}: ${l.who} is not in the cast`).toBe(true)
        expect(l.fa, u.id).toMatch(PERSIAN)
        expect(l.tr.trim() && l.en.trim(), `${u.id}: ${l.fa}`).toBeTruthy()
      }
      // At least two people talk.
      expect(new Set(d.map((l) => l.who)).size, u.id).toBeGreaterThanOrEqual(2)
    }
  })

  it('has an Italian meaning for every A1 line', () => {
    for (const u of A1) expect(IT_A1[u.id].dialogue?.map((l) => l.fa), u.id).toEqual(u.dialogue!.map((l) => l.fa))
  })

  it('records every A1 line in its speaker’s voice', () => {
    const keys = new Set(allSpeech().map((s) => s.key))
    for (const u of A1) {
      const voices = dialogueVoices(u)
      for (const l of u.dialogue!) expect(keys.has(clipKey(l.fa, voices.get(l.who))), `${u.id}: ${l.fa}`).toBe(true)
    }
  })
})

describe.runIf(APP.id === 'persianmeow')('A1 conversations feed role-play and the A1 test', () => {
  it('every A1 unit has a role-play for each speaker, and the A1 test speaks lines from A1 dialogues', () => {
    for (const u of A1) for (const role of rolesOf(u)) {
      const ex = roleplayLesson(u, { hasVoice: true, role })
      expect(ex.length, `${u.id} as ${role}`).toBeGreaterThan(1)
    }
    const lines = new Set(A1.flatMap((u) => u.dialogue!.map((l) => l.fa)))
    const speaking = levelTest('A1', { hasVoice: true }).filter((e) => e.kind === 'produce')
    expect(speaking.length).toBeGreaterThan(0)
    for (const e of speaking) expect(lines.has((e as { reveal: { fa: string } }).reveal.fa)).toBe(true)
  })
})

describe('saved progress stays valid', () => {
  const saved = { ...P.done }
  afterEach(() => { P.done = { ...saved } })

  it.runIf(APP.id === 'persianmeow')('the new A1 dialogue lessons are extra: a unit finished before them stays finished', () => {
    P.done = {}
    for (const u of A1) for (const l of lessonsOf(u)) if (l.kind !== 'dialogue') P.done[l.key] = true
    for (const u of A1) {
      expect(lessonsOf(u).find((l) => l.kind === 'dialogue')?.extra, u.id).toBe(true)
      expect(unitDone(u), u.id).toBe(true)
      expect(unitProgress(u), u.id).toBe(1)
    }
    // Nothing locks again, and the next lesson is the real frontier (A2), not 23 old dialogues.
    const a2 = LEVELS.find((l) => l.level === 'A2')!.units
    expect(unitUnlocked(a2[0])).toBe(true)
    P.done['a1-games-hobbies/dialogue'] = true
    expect(nextLesson()?.unit.id).toBe(a2[0].id)
  })

  it.runIf(APP.id === 'persianmeow')('a new learner is led through the dialogue before the next unit', () => {
    P.done = {}
    const u = A1[0]
    for (const l of lessonsOf(u)) if (l.kind !== 'dialogue') P.done[l.key] = true
    expect(nextLesson()?.key).toBe(`${u.id}/dialogue`)
    P.done[`${u.id}/dialogue`] = true
    expect(nextLesson()?.unit.id).toBe(A1[1].id)
  })

  it.runIf(APP.id === 'begociao')('the new dialogues of the first five units are extra: a learner who finished them before keeps the next unit open', () => {
    const late = ['a1-greetings', 'a1-me-and-you', 'a1-numbers', 'a1-family', 'a1-daily-life']
    for (const id of late) {
      P.done = {}
      const i = A1.findIndex((u) => u.id === id)
      const u = A1[i]
      expect(u, id).toBeDefined()
      expect(u.dialogue?.length, id).toBeGreaterThanOrEqual(5)
      expect(u.dialogue?.length, id).toBeLessThanOrEqual(8)
      expect(lessonsOf(u).find((l) => l.kind === 'dialogue')?.extra, id).toBe(true)
      for (const v of A1.slice(0, i + 1)) for (const l of lessonsOf(v)) if (l.kind !== 'dialogue') P.done[l.key] = true
      expect(unitDone(u), id).toBe(true)
      expect(unitUnlocked(A1[i + 1]), id).toBe(true)
    }
    // Every other Bego Ciao A1 dialogue stays a required lesson, as it was.
    for (const v of A1.filter((u) => !late.includes(u.id))) expect(lessonsOf(v).filter((l) => l.extra && l.kind === 'dialogue'), v.id).toEqual([])
  })

  it('every other level keeps its lessons as they were (only the optional "More grammar" was added)', () => {
    for (const lv of LEVELS.filter((l) => l.level !== 'A1')) for (const u of lv.units) {
      expect(lessonsOf(u).filter((l) => l.extra && l.kind !== 'grammar-2'), u.id).toEqual([])
    }
  })
})

describe.runIf(APP.target === 'fa')('change it: transformation drills', () => {
  it('cover tenses, negation, questions, spoken and written, politeness, plurals and the passive', () => {
    const kinds = new Set(withTransforms.flatMap((u) => u.grammar.transforms!.map((x) => x.kind)))
    expect([...kinds].sort()).toEqual(['negative', 'passive', 'past', 'plural', 'polite', 'question', 'spoken', 'written'])
    expect(withTransforms.map((u) => u.level)).toEqual(expect.arrayContaining(['A1', 'A2', 'B1', 'B2']))
  })

  it('every drill is Persian, really changes the sentence, and its model answer is unique', () => {
    for (const u of withTransforms) {
      const items = u.grammar.transforms!
      expect(items.length, u.id).toBeGreaterThanOrEqual(6)
      for (const x of items) {
        const at = `${u.id}: ${x.from.fa}`
        for (const p of [x.from, x.to, ...(x.alt ?? [])]) {
          expect(p.fa, at).toMatch(PERSIAN)
          expect(p.tr.trim(), at).toBeTruthy()
        }
        expect(x.from.en.trim() && x.to.en.trim(), at).toBeTruthy()
        expect(stripPunct(x.to.fa), at).not.toBe(stripPunct(x.from.fa))
        // Typing the sentence back unchanged is never accepted.
        const ex = transformEx(x)
        expect(grade(ex, x.from.fa).ok, at).toBe(false)
        expect(grade(ex, x.from.tr).ok, at).toBe(false)
      }
    }
  })

  it('accepts the model answer and every alternative, in script (with or without the half-space) or loose Finglish', () => {
    for (const u of withTransforms) for (const x of u.grammar.transforms!) {
      const ex = transformEx(x)
      for (const a of transformAnswers(x)) {
        expect(grade(ex, a.fa).ok, a.fa).toBe(true)
        expect(grade(ex, a.fa.replace(/‌/g, '')).ok, a.fa).toBe(true)
        expect(grade(ex, a.tr.replace(/â/g, 'a').replace(/-/g, ' ').toUpperCase()).ok, a.tr).toBe(true)
      }
    }
  })

  it('a wrong change fails', () => {
    const x = unitById.get('a1-food')!.grammar.transforms![0]
    const ex = transformEx(x)
    expect(grade(ex, 'man ghahve nemikhâm').ok).toBe(false)
    expect(grade(ex, 'man chây mikhâm').ok).toBe(false)
    expect(grade(ex, 'man chây nemikhâm').ok).toBe(true)
  })

  it('a grammar lesson with drills gets two "Change it" exercises; one without gets none', () => {
    for (const u of withTransforms) {
      const ex = unitLesson(u, 'grammar', { hasVoice: true })
      const drills = ex.filter((e): e is TypeEx => e.kind === 'type' && !!e.answers)
      expect(drills, u.id).toHaveLength(2)
      for (const d of drills) expect(d.prompt.audio, u.id).toBe(d.prompt.fa)
    }
    expect(transformExercises(unitById.get('a1-greetings')!)).toEqual([])
  })

  it('records the given sentence and the model answer of every drill', () => {
    const keys = new Set(allSpeech().map((s) => s.key))
    for (const u of withTransforms) for (const x of u.grammar.transforms!) {
      expect(keys.has(clipKey(x.from.fa)), x.from.fa).toBe(true)
      expect(keys.has(clipKey(x.to.fa)), x.to.fa).toBe(true)
    }
  })
})

describe.runIf(APP.id === 'persianmeow')('ta’ârof call and response', () => {
  it('lives in the always-open Culture track, with offer → refusal → insistence → acceptance first', () => {
    expect(withCalls.map((u) => u.id)).toEqual(['culture-taarof'])
    const u = withCalls[0]
    expect(u.calls!.length).toBeGreaterThanOrEqual(10)
    expect(lessonsOf(u).at(-1)).toMatchObject({ kind: 'calls', extra: true })
    expect(u.calls![0].call.fa).toBe('بفرمایید چای.')
    expect(u.calls![1].reply.fa).toBe('چشم، دستتون درد نکنه.')
  })

  it('every call has one right reply and two different wrong ones, all Persian, with a note', () => {
    for (const c of withCalls[0].calls!) {
      const all = [c.call, c.reply, ...c.wrong]
      for (const p of all) {
        expect(p.fa).toMatch(PERSIAN)
        expect(p.tr.trim() && p.en.trim(), p.fa).toBeTruthy()
      }
      expect(c.wrong).toHaveLength(2)
      expect(new Set([c.reply.fa, ...c.wrong.map((w) => w.fa)]).size).toBe(3)
      expect(c.note.trim()).toBeTruthy()
      for (const l of [c.call, c.reply]) expect(CAST_BY_NAME.has(l.who), l.who).toBe(true)
    }
  })

  it('a lesson: a card with the calls in order, picks with the right reply, and short typed replies', () => {
    const u = withCalls[0]
    for (let run = 0; run < 5; run++) {
      const ex = callsLesson(u)
      expect(ex[0].kind).toBe('card')
      const card = ex[0] as { dialogue?: { fa: string }[] }
      expect(card.dialogue!.slice(0, 4).map((l) => l.fa)).toEqual(callLines(u).slice(0, 4).map((l) => l.fa))
      const picks = ex.filter((e): e is ChoiceEx => e.kind === 'choice')
      expect(picks).toHaveLength(6)
      for (const p of picks) {
        const call = u.calls!.find((c) => c.call.fa === p.prompt.fa)!
        expect(p.options[p.answer].fa).toBe(call.reply.fa)
        expect(grade(p, p.answer).ok).toBe(true)
        expect(grade(p, (p.answer + 1) % p.options.length).ok).toBe(false)
      }
      const typed = ex.filter((e): e is TypeEx => e.kind === 'type')
      expect(typed.length).toBeGreaterThanOrEqual(1)
      for (const t of typed) {
        expect(grade(t, t.answers![0].tr).ok).toBe(true)
        expect(grade(t, t.answers![0].fa).ok).toBe(true)
        expect(grade(t, 'khodâhâfez').ok).toBe(false)
      }
    }
  })

  it('every speaker keeps one voice of their gender, and every line is recorded in it', () => {
    const u = withCalls[0]
    const voices = callVoices(u)
    expect(voices.get('Leila')?.[0]).toBe('f')
    expect(voices.get('Aria')?.[0]).toBe('m')
    expect(voices.get('Sasan')?.[0]).toBe('m')
    expect(voices.get('Aria')).not.toBe(voices.get('Sasan'))
    const keys = new Set(allSpeech().map((s) => s.key))
    for (const c of u.calls!) {
      for (const l of [c.call, c.reply]) expect(keys.has(clipKey(l.fa, voices.get(l.who))), l.fa).toBe(true)
      for (const w of c.wrong) expect(keys.has(clipKey(w.fa, voices.get(c.reply.who))), w.fa).toBe(true)
    }
  })
})

describe('a unit without a conversation', () => {
  it('has no dialogue or role-play lesson to open (never an empty "Read the conversation" card)', () => {
    const u = { ...ALL_UNITS[0], dialogue: undefined }
    expect(lessonsOf(u).map((l) => l.kind)).not.toContain('dialogue')
    expect(unitLesson(u, 'dialogue', { hasVoice: true })).toEqual([])
    expect(roleplayLesson(u, { hasVoice: true })).toEqual([])
  })
})
