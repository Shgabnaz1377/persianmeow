import { describe, expect, it } from 'vitest'
import { APP } from '@/app.ts'
import { BEGO_DICTIONARY, BEGO_DICTIONARY_ALL, BEGO_DICTIONARY_ERRORS } from '@/courses/begociao/dictionary/index.ts'
import { BEGO_FACTS } from '@/courses/begociao/facts.ts'
import { BEGO_IDIOMS } from '@/courses/begociao/idioms.ts'
import { BEGO_PICKS, BEGO_SLOTS } from '@/courses/begociao/aboutMe.ts'
import { CULTURE_IT } from '@/courses/begociao/culture.ts'
import { STUDY_IT } from '@/courses/begociao/study.ts'
import { APP_FACTS } from '@/content/facts.ts'
import { APP_IDIOMS } from '@/content/idioms.ts'
import { TRACKS } from '@/content/tracks/index.ts'
import { legalText } from '@/content/legal.ts'
import { validateUnits } from '@/content/validate.ts'
import { ALL_UNITS, ALL_WORDS, wordByKey } from '@/content/course.ts'
import { genderOf } from '@/content/speakers.ts'
import { BADGES } from '@/lib/badges.ts'
import { QUEST_POOL } from '@/lib/quests.ts'
import { SLOTS, buildLines, freshAboutMe, gradeHeardLine, gradeTypedLine, type AboutMe } from '@/lib/aboutMe.ts'
import { gradeSpoken } from '@/lib/grade.ts'
import { buildIndex, searchRows } from '@/lib/wordSearch.ts'

/**
 * The PersianMeow features Bego Ciao now has with its own Italian content (src/courses/begociao/): the dictionary
 * and "More words", facts, idioms, Talk about yourself, the Culture and Study-in-Italy tracks, Persian legal text and Italian speech checks.
 */
const PERSIAN = /[؀-ۿ]/
const LATIN = /[A-Za-z]/
const persianOnly = (s: string) => PERSIAN.test(s) && !LATIN.test(s)
const italianOnly = (s: string) => LATIN.test(s) && !PERSIAN.test(s)

describe('Bego Ciao dictionary (Italian → Persian)', () => {
  it('reads every line', () => {
    expect(BEGO_DICTIONARY_ERRORS).toEqual([])
    expect(BEGO_DICTIONARY.length).toBeGreaterThan(1200)
  })
  it('has Italian words, Persian-letter pronunciation and Persian meanings', () => {
    const bad = BEGO_DICTIONARY_ALL.filter((e) => !italianOnly(e.fa) || !persianOnly(e.tr) || ![e.en, ...(e.alt ?? [])].every(persianOnly)
      || (e.ex && (!italianOnly(e.ex.fa) || !persianOnly(e.ex.tr) || !persianOnly(e.ex.en))) || /[يك]/.test(`${e.tr}${e.en}`))
    expect(bad.map((e) => e.fa)).toEqual([])
  })
  it('folds a dictionary noun into the course word it repeats, with or without its article', () => {
    const fake = { key: 'u:casa', word: { fa: 'casa', tr: 'کازا', en: 'خانه' }, unit: { level: 'A1' } } as unknown as (typeof ALL_WORDS)[number]
    const rows = buildIndex([fake], [{ fa: 'la casa', tr: 'لا کازا', en: 'خانه' }, { fa: 'la casa', tr: 'لا کازا', en: 'منزل' }])
    expect(rows.length).toBe(2)
    expect(searchRows(rows, 'خانه').map((r) => r.fa)).toEqual(['casa'])
  })
})

describe('Bego Ciao facts and idioms', () => {
  it('facts: unique ids, Persian text, an Italian word', () => {
    expect(BEGO_FACTS.length).toBeGreaterThanOrEqual(10)
    expect(new Set(BEGO_FACTS.map((f) => f.id)).size).toBe(BEGO_FACTS.length)
    for (const f of BEGO_FACTS) {
      for (const s of [f.en.title, f.en.text, f.word.tr, f.word.en]) expect(persianOnly(s), `${f.id}: ${s}`).toBe(true)
      expect(italianOnly(f.word.fa), f.id).toBe(true)
    }
  })
  it('idioms: unique ids, Italian saying and example, Persian meanings', () => {
    expect(BEGO_IDIOMS.length).toBeGreaterThanOrEqual(10)
    expect(new Set(BEGO_IDIOMS.map((d) => d.id)).size).toBe(BEGO_IDIOMS.length)
    for (const d of BEGO_IDIOMS) {
      for (const s of [d.fa, d.example.fa]) expect(italianOnly(s), `${d.id}: ${s}`).toBe(true)
      for (const s of [d.tr, d.literal.en, d.meaning.en, d.example.tr, d.example.en, d.like?.en ?? 'ـ', d.note?.en ?? 'ـ']) expect(persianOnly(s), `${d.id}: ${s}`).toBe(true)
      expect(d.rude).toBeFalsy()
    }
  })
  it('each app shows its own, and earns the facts and idioms badges and the fact quest with them', () => {
    expect(APP_FACTS).toBe(APP.id === 'begociao' ? BEGO_FACTS : APP_FACTS)
    expect(APP_IDIOMS).toBe(APP.id === 'begociao' ? BEGO_IDIOMS : APP_IDIOMS)
    expect(BADGES.some((b) => b.id === 'facts-10')).toBe(true)
    expect(BADGES.some((b) => b.id === 'idioms-10')).toBe(true)
    expect(QUEST_POOL.some((q) => q.id === 'fact')).toBe(true)
  })
})

describe('Bego Ciao Culture track', () => {
  it('follows the course rules', () => {
    expect(CULTURE_IT.flatMap((u) => validateUnits([u], u.level, 'it'))).toEqual([])
  })
  it.runIf(APP.id === 'begociao')('is the track Bego Ciao shows', () => {
    expect(TRACKS.map((t) => t.id)).toEqual(['culture', 'study'])
    expect(TRACKS[0].units).toBe(CULTURE_IT)
  })
})

describe('Bego Ciao "Study and live in Italy" track', () => {
  it('follows the course rules', () => {
    expect(STUDY_IT.length).toBeGreaterThanOrEqual(6)
    expect(STUDY_IT.flatMap((u) => validateUnits([u], u.level, 'it'))).toEqual([])
  })
  it('has Italian where Italian goes and Persian where Persian goes', () => {
    for (const u of STUDY_IT) {
      for (const s of [u.title, u.can, u.tr]) expect(persianOnly(s), `${u.id}: ${s}`).toBe(true)
      expect(italianOnly(u.fa), u.id).toBe(true)
      for (const w of u.words) {
        expect(italianOnly(w.fa), `${u.id}: ${w.fa}`).toBe(true)
        expect(persianOnly(w.tr) && persianOnly(w.en), `${u.id}: ${w.fa}`).toBe(true)
      }
      for (const p of [...u.sentences, ...u.grammar.examples, ...(u.dialogue ?? [])]) {
        expect(italianOnly(p.fa), `${u.id}: ${p.fa}`).toBe(true)
        expect(persianOnly(p.tr), `${u.id}: ${p.tr}`).toBe(true)
      }
      for (const d of u.dialogue ?? []) expect(genderOf(d.who, u.id), `${u.id}: ${d.who}`).toBeDefined()
    }
  })
  it('names no prices: procedures stay general (fees change, so they are left to official sources)', () => {
    const text = JSON.stringify(STUDY_IT)
    expect(text).not.toMatch(/€|euro|یورو/i)
  })
  it.runIf(APP.id === 'begociao')('is shown in Bego Ciao, after Culture, with its units in the course', () => {
    const t = TRACKS.find((x) => x.id === 'study')
    expect(t?.units).toBe(STUDY_IT)
    for (const u of STUDY_IT) expect(ALL_UNITS.filter((x) => x.id === u.id)).toEqual([u])
  })
  it.runIf(APP.id === 'persianmeow')('is not in PersianMeow', () => {
    expect(TRACKS.map((x) => x.id)).not.toContain('study')
    expect(ALL_UNITS.some((u) => u.id.startsWith('study-'))).toBe(false)
  })
})

describe('privacy and terms in Persian', () => {
  it('has both documents in Persian, and English and Italian unchanged by it', () => {
    for (const doc of ['privacy', 'terms'] as const) {
      const fa = legalText(doc, 'fa', 'Bego Ciao')
      expect(PERSIAN.test(fa.title + fa.intro)).toBe(true)
      expect(fa.sections.length).toBe(legalText(doc, 'en', 'Bego Ciao').sections.length)
      expect(legalText(doc, 'en', 'X').title).not.toBe(fa.title)
      expect(legalText(doc, 'it', 'X').title).not.toBe(fa.title)
    }
  })
})

describe('speech checks in Italian', () => {
  it('ignore case, accents and punctuation, and forgive a slip', () => {
    expect(gradeSpoken('ciao come stai', ['Ciao, come stai?'])).toBe(true)
    expect(gradeSpoken('perche no\nPerché no', ['Perché no?'])).toBe(true)
    expect(gradeSpoken('buonasera', ['Ciao, come stai?'])).toBe(false)
  })
})

describe.runIf(APP.id === 'begociao')('Bego Ciao: Talk about yourself in Italian', () => {
  const me = (over: Partial<AboutMe> = {}): AboutMe => ({ ...freshAboutMe(), at: 1, ...over })
  const all = me({
    name: 'Sara', nameFa: 'سارا',
    picks: {
      gender: ['f'], from: ['iran'], live: ['italy'], job: ['nurse'], married: ['yes'], kids: ['2'], brothers: ['1'], sisters: ['2'],
      languages: ['persian', 'english'], hobbies: ['reading', 'music'], yesterday: ['film', 'grandma'], weekend: ['trip', 'family'],
      why: ['study'], opinion: ['food'], ifCond: ['time'], ifResult: ['talk'],
    },
  })

  it('uses its own slots', () => {
    expect(SLOTS).toBe(BEGO_SLOTS)
    for (const list of Object.values(BEGO_PICKS)) {
      for (const x of list) {
        expect(italianOnly(x.m.it) && persianOnly(x.m.tr) && persianOnly(x.fa) && persianOnly(x.label), x.id).toBe(true)
        if (x.f) expect(italianOnly(x.f.it) && persianOnly(x.f.tr), x.id).toBe(true)
      }
    }
  })

  it('builds every sentence in Italian, Persian letters and Persian', () => {
    const lines = buildLines(all)
    expect(lines.map((l) => l.id)).toEqual(['name', 'from', 'live', 'job', 'married', 'kids', 'siblings', 'languages', 'italian', 'hobbies', 'yesterday', 'weekend', 'why', 'opinion', 'if'])
    for (const l of lines) {
      expect(italianOnly(l.fa), l.fa).toBe(true)
      expect(persianOnly(l.tr), l.tr).toBe(true)
      expect(persianOnly(l.en), l.en).toBe(true)
      expect(l.sfa).toBe(l.fa)
      expect(l.fa).not.toMatch(/undefined|\{/)
    }
    const text = lines.map((l) => l.fa).join(' ')
    expect(text).toContain('Ciao! Mi chiamo Sara.')
    expect(text).toContain('Vengo dall\'Iran.')
    expect(text).toContain('Sono infermiera.')
    expect(text).toContain('Sono sposata.')
    expect(text).toContain('Ho un fratello e due sorelle.')
    expect(text).toContain('Mi piace leggere e la musica.')
    expect(text).toContain('Ieri ho visto un film e sono andata dalla nonna.')
    expect(text).toContain('Se avessi più tempo, parlerei italiano ogni giorno.')
  })

  it('shows both endings until the learner picks, and accepts either', () => {
    const l = buildLines(me({ picks: { married: ['yes'] } })).find((x) => x.id === 'married')!
    expect(l.fa).toBe('Sono sposato/a.')
    expect(gradeTypedLine('sono sposata', l)).toBe(true)
    expect(gradeTypedLine('Sono sposato.', l)).toBe(true)
    expect(gradeTypedLine('sono stanco', l)).toBe(false)
  })

  it('grades typed and heard Italian, around the learner\'s name', () => {
    const lines = buildLines(all)
    const name = lines.find((l) => l.id === 'name')!
    expect(gradeTypedLine('ciao mi chiamo Sarah', name)).toBe(true)
    expect(gradeHeardLine('Ciao mi chiamo Sara', name)).toBe(true)
    const from = lines.find((l) => l.id === 'from')!
    expect(gradeHeardLine('vengo dall iran', from)).toBe(true)
    expect(gradeTypedLine('vivo in Italia', from)).toBe(false)
  })

  it('names only real course words to play', () => {
    const missing = buildLines(all).flatMap((l) => l.keys).filter((k) => !wordByKey.has(k))
    for (const list of Object.values(BEGO_PICKS)) for (const x of list) for (const k of x.keys ?? []) if (!wordByKey.has(k)) missing.push(k)
    expect(missing).toEqual([])
  })
})
