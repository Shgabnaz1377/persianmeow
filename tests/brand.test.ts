import { describe, expect, it } from 'vitest'
import { APP, NAMES } from '@/app.ts'
import { ALL_UNITS } from '@/content/course.ts'
import { CAST, castMember, avatarUrl, faceUrl, waveUrl } from '@/content/cast.ts'
import { dialogueVoices, genderOf } from '@/content/speakers.ts'
import { BEGO_CAST, BEGO_FACES } from '@/courses/begociao/cast.ts'
import { PERSIAN_CAST } from '@/content/castPersian.ts'
import { MASCOT_LINES } from '@/content/speech.ts'

/** Each app has its own mascot, coach and cast: Pishi, Khorshid and the Persian cast in PersianMeow; Pizzi, Prof. Marta and the Ferraro family in Bego Ciao. */
const PM_WORDS = /pishi|پیشی|khorshid|خورشید|meow|میو/i
/** Bego Ciao's drawings (public-begociao/cast/<id>/<mood>.webp, scripts/make-bego-art.mjs). */
const BEGO_FILES = new Set(Object.keys(import.meta.glob('/public-begociao/cast/*/*.webp')))

describe.runIf(APP.id === 'persianmeow')('PersianMeow brand', () => {
  it('keeps Pishi, Khorshid and the Persian cast', () => {
    expect(APP.mascot.name).toBe('Pishi')
    expect(NAMES).toEqual({ mascot: 'Pishi', coach: 'Khorshid' })
    expect(APP.coach.speaker).toBe('Khorshid')
    expect(CAST).toBe(PERSIAN_CAST)
    expect(castMember('Artemis')?.id).toBe('artemis')
    expect(faceUrl('/', 'artemis', 'happy', true)).toBe('/characters/artemis_happy_talk.svg')
    expect(waveUrl('/', 'artemis')).toBe('/characters/artemis_happy_wave.svg')
    expect(avatarUrl('/', 'artemis')).toBe('/characters/artemis_avatar.png')
  })
})

describe.runIf(APP.id === 'begociao')('Bego Ciao brand', () => {
  it('has Pizzi as its mascot and Prof. Marta as its coach', () => {
    expect(APP.mascot.name).toBe('پیتزی')
    expect(APP.mascot.lines.hello.fa).toBe('Ciao! Sono Pizzi.')
    expect(APP.coach).toEqual({ name: 'استاد مارتا', speaker: 'Marta' })
    expect(castMember('Marta')?.id).toBe('teacher_f')
  })

  it('never says Pishi, Khorshid or meow', () => {
    const said = [...APP.name, APP.fullName, APP.brandFa, ...Object.values(APP.mascot.lines).flatMap((l) => [l.fa, l.tr]), APP.coach.name, ...MASCOT_LINES.map((l) => l.text)]
    expect(said.filter((s) => PM_WORDS.test(s))).toEqual([])
    const cast = BEGO_CAST.flatMap((c) => [c.name, c.fa, c.role, c.roleFa, c.about])
    expect(cast.filter((s) => PM_WORDS.test(s))).toEqual([])
  })

  it('uses its own 21-person cast, with their drawings on disk', () => {
    expect(CAST).toBe(BEGO_CAST)
    expect(CAST).toHaveLength(21)
    const pm = new Set(PERSIAN_CAST.map((c) => c.name))
    expect(CAST.filter((c) => pm.has(c.name)).map((c) => c.name)).toEqual(['Yasi', 'Aseman', 'Kian'].filter((n) => pm.has(n)))
    for (const c of CAST) {
      for (const url of [faceUrl('', c.id), faceUrl('', c.id, 'happy'), faceUrl('', c.id, 'sad'), faceUrl('', c.id, 'confused'), faceUrl('', c.id, 'idle', true), waveUrl('', c.id), avatarUrl('', c.id)]) {
        expect(url, c.name).toMatch(/^cast\/\w+\/\w+\.webp$/)
        expect(BEGO_FILES.has(`/public-begociao/${url}`), url).toBe(true)
      }
    }
  })

  it('gives every dialogue speaker a face of the same gender, never shared within a dialogue', () => {
    const ids = new Set(CAST.map((c) => c.id))
    for (const face of Object.values(BEGO_FACES)) for (const id of typeof face === 'string' ? [face] : [face.f, face.m]) expect(ids.has(id), id).toBe(true)
    for (const u of ALL_UNITS) {
      const voices = dialogueVoices(u)
      const seen = new Map<string, string>()
      for (const who of new Set((u.dialogue ?? []).map((d) => d.who))) {
        const c = castMember(who, voices.get(who))
        expect(c, `${u.id}: ${who} has no face`).toBeDefined()
        expect(c!.gender, `${u.id}: ${who}`).toBe(genderOf(who, u.id))
        expect(seen.get(c!.id) ?? who, `${u.id}: ${who} and ${seen.get(c!.id)} share ${c!.id}`).toBe(who)
        seen.set(c!.id, who)
      }
    }
  })
})

describe('the play currency', () => {
  it.runIf(APP.id === 'persianmeow')('is fish in PersianMeow (a cat\'s treat)', () => {
    expect(APP.coin).toBe('🐟')
  })
  it.runIf(APP.id === 'begociao')('is pizza slices in Bego Ciao, in the icon and in every Persian string that names it', async () => {
    expect(APP.coin).toBe('🍕')
    const { FA_BEGO } = await import('@/i18n/fa-bego.ts')
    const named = Object.entries(FA_BEGO).filter(([en]) => /fish/i.test(en))
    expect(named.length).toBeGreaterThan(10)
    for (const [en, fa] of named) {
      expect(fa, en).not.toMatch(/ماهی/)
      expect(fa, en).toMatch(/پیتزا|برش/)
    }
  })
})
