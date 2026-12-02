import { describe, expect, it } from 'vitest'
import { ALL_UNITS, LEVELS, lessonsOf, wordsFor } from '@/content/course.ts'
import { PICTURE_COUNT, pictureFor } from '@/content/pictures.ts'
import { grade, namePictureEx, pickPictureEx, pictureExercises, pictureOf, unitLesson } from '@/lib/exercises.ts'
import { APP } from '@/app.ts'

const early = LEVELS.filter((l) => l.level === 'A1' || l.level === 'A2').flatMap((l) => l.units)

describe('picture map', () => {
  it('maps words of the course being learned, and every mapped word exists in A1–A2', () => {
    const words = new Set(early.flatMap((u) => u.words.map((w) => w.fa)))
    const mapped = [...words].filter((w) => pictureFor(w, APP.target))
    expect(mapped.length).toBe(PICTURE_COUNT[APP.target])
    expect(mapped.length).toBeGreaterThanOrEqual(APP.target === 'fa' ? 90 : 30)
  })
  it('gives no picture to a word with two concrete meanings, or outside A1–A2', () => {
    expect(pictureFor('شیر', 'fa')).toBeUndefined()
    const later = ALL_UNITS.find((u) => u.level === 'B2')!
    for (const w of later.words) expect(pictureOf(w, later.id)).toBeUndefined()
  })
})

describe('picture exercises', () => {
  const units = early.filter((u) => u.words.filter((w) => pictureOf(w, u.id)).length >= 3)

  it('show 3–4 different pictures, one of them right, and stay solvable', () => {
    expect(units.length).toBeGreaterThan(0)
    for (const u of units) {
      const pictured = u.words.filter((w) => pictureOf(w, u.id))
      for (const w of pictured) {
        const pick = pickPictureEx(w, pictured, u.id)!
        expect(pick.options.length).toBeGreaterThanOrEqual(3)
        expect(pick.options.length).toBeLessThanOrEqual(4)
        expect(new Set(pick.options.map((o) => o.emoji)).size).toBe(pick.options.length)
        expect(pick.options[pick.answer].emoji).toBe(pictureOf(w, u.id))
        expect(pick.prompt.fa).toBe(w.fa)
        expect(grade(pick, pick.answer).ok).toBe(true)
        expect(pick.glosses?.[pick.answer]?.fa).toBe(w.fa)

        const name = namePictureEx(w, pictured, u.id)!
        expect(name.prompt.emoji).toBe(pictureOf(w, u.id))
        expect(name.options[name.answer].fa).toBe(w.fa)
        expect(new Set(name.options.map((o) => o.fa)).size).toBe(name.options.length)
      }
    }
  })
  it('are added to words lessons with at least 3 pictured words, and only there', () => {
    for (const u of ALL_UNITS) for (const l of lessonsOf(u)) {
      if (l.kind !== 'words-1' && l.kind !== 'words-2') continue
      const n = wordsFor(u, l.kind).filter((w) => pictureOf(w, u.id)).length
      const ex = unitLesson(u, l.kind, { hasVoice: false })
      const pics = ex.filter((e) => e.kind === 'choice' && (e.prompt.emoji || e.options.some((o) => o.emoji)))
      expect(pics.length, l.key).toBe(n >= 3 ? 1 : 0)
      // Naming a picture is recall now: a pictured word is recalled from its picture (and meaning).
      for (const e of ex) {
        if (e.kind !== 'produce' || !e.word) continue
        const w = wordsFor(u, l.kind).find((x) => x.fa === e.reveal.fa)!
        expect(e.prompt.emoji, l.key).toBe(pictureOf(w, u.id))
      }
    }
  })
  it('need at least 3 pictured words', () => {
    const u = units[0]
    const two = u.words.filter((w) => pictureOf(w, u.id)).slice(0, 2)
    expect(pictureExercises(u, two)).toEqual([])
    expect(pickPictureEx(two[0], two, u.id)).toBeNull()
  })
})
