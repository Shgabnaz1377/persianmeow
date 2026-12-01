import { beforeAll, describe, expect, it, vi } from 'vitest'
import {
  COUNTRIES, MAX_MANY, SLOTS, buildLines, cleanAboutMe, freshAboutMe, gradeHeardLine, gradeTypedLine, lineOpen, mergeAboutMe, openLines, withAm, withIs,
  type AboutMe,
} from '@/lib/aboutMe.ts'
import { CAN_DOS, canDosFor, cleanCanSelf, mergeCanSelf } from '@/lib/canDo.ts'
import { freshProgress, parseProgress } from '@/lib/store.ts'
import { mergeProgress, sameLearning } from '@/lib/merge.ts'
import { safePath, rememberReturn, takeReturn } from '@/lib/returnTo.ts'
import { unitById, wordByKey } from '@/content/course.ts'
import { APP } from '@/app.ts'

const me = (over: Partial<AboutMe> = {}): AboutMe => ({ ...freshAboutMe(), at: 1, ...over })
const everything = me({
  name: 'Anna', nameFa: 'آنا',
  picks: {
    from: ['germany'], live: ['italy'], job: ['driver'], married: ['yes'], kids: ['2'], brothers: ['1'], sisters: ['0'],
    languages: ['english', 'italian'], hobbies: ['football', 'reading'], yesterday: ['film', 'grandma'], weekend: ['hike', 'family'],
    why: ['poetry'], opinion: ['food'], ifCond: ['time'], ifResult: ['talk'],
  },
})
const line = (m: AboutMe, id: string) => buildLines(m).find((l) => l.id === id)!

describe.runIf(APP.id === 'persianmeow')('Talk about yourself: the paragraph', () => {
  it('only uses words the course teaches', () => {
    const missing: string[] = []
    for (const s of SLOTS) for (const op of s.options) for (const k of op.keys) if (!wordByKey.has(k)) missing.push(`${s.id}/${op.id}: ${k}`)
    for (const c of COUNTRIES) if (!wordByKey.has(c.key)) missing.push(c.key)
    for (const l of buildLines(everything)) for (const k of l.keys) if (!wordByKey.has(k)) missing.push(`${l.id}: ${k}`)
    expect(missing).toEqual([])
  })

  it('builds every sentence in written and spoken Persian, Finglish, English and Italian', () => {
    const lines = buildLines(everything)
    expect(lines.map((l) => l.id)).toEqual(['name', 'from', 'live', 'job', 'married', 'kids', 'siblings', 'languages', 'persian', 'hobbies', 'yesterday', 'weekend', 'why', 'opinion', 'if'])
    for (const l of lines) {
      for (const f of [l.fa, l.tr, l.en, l.it, l.sfa, l.str]) expect(f.trim(), l.id).not.toBe('')
      expect(l.fa).not.toMatch(/\{|undefined/)
      expect(l.en).not.toMatch(/\{|undefined/)
      // The present-tense prefix is always joined with a ZWNJ (می‌کنم), never a space.
      expect(l.fa + l.sfa).not.toMatch(/(^|\s)ن?می\s/)
    }
    expect(line(everything, 'from')).toMatchObject({ fa: 'من اهل آلمان هستم.', sfa: 'من اهل آلمانم.', str: 'man ahl-e Âlmânam.', en: 'I\'m from Germany.', it: 'Vengo dalla Germania.' })
    expect(line(everything, 'live')).toMatchObject({ fa: 'من در ایتالیا زندگی می‌کنم.', sfa: 'من تو ایتالیا زندگی می‌کنم.', en: 'I live in Italy.' })
    expect(line(everything, 'job')).toMatchObject({ fa: 'من راننده هستم.', sfa: 'من راننده‌ام.', en: 'I\'m a driver.' })
    expect(line(everything, 'kids')).toMatchObject({ fa: 'من دو بچه دارم.', sfa: 'دو تا بچه دارم.', en: 'I have two children.' })
    expect(line(everything, 'siblings')).toMatchObject({ fa: 'من یک برادر دارم.', sfa: 'یه برادر دارم.', en: 'I have one brother.', it: 'Ho un fratello.' })
    expect(line(everything, 'languages')).toMatchObject({ fa: 'من انگلیسی و ایتالیایی حرف می‌زنم.', en: 'I speak English and Italian.' })
    expect(line(everything, 'hobbies')).toMatchObject({ fa: 'من فوتبال و کتاب خواندن را دوست دارم.', sfa: 'من فوتبال و کتاب خوندن رو دوست دارم.', it: 'Mi piace il calcio e leggere.' })
    expect(line(everything, 'yesterday')).toMatchObject({ fa: 'دیروز یک فیلم دیدم و به خانه‌ی مادربزرگم رفتم.', sfa: 'دیروز یه فیلم دیدم و رفتم خونه‌ی مادربزرگم.' })
    expect(line(everything, 'why').fa).toBe('فارسی یاد می‌گیرم چون شعر فارسی را دوست دارم.')
    expect(line(everything, 'opinion').sfa).toBe('به نظرم غذای ایرانی خیلی خوشمزه‌ست.')
    expect(line(everything, 'if')).toMatchObject({ fa: 'اگر وقت بیشتری داشتم، هر روز با ایرانی‌ها فارسی حرف می‌زدم.', en: 'If I had more time, I would speak Persian with Iranians every day.' })
  })

  it('says the name in the spoken form only when it is written in Persian letters', () => {
    expect(line(everything, 'name')).toMatchObject({ fa: 'سلام! اسم من آنا است.', sfa: 'سلام! اسمم آناست.', str: 'salâm! esmam Anna-st.' })
    expect(line(me({ name: 'Mark' }), 'name')).toMatchObject({ fa: 'سلام! اسم من Mark است.', sfa: 'سلام! من Mark هستم.' })
    expect(withIs('مریم', 'Maryam')).toEqual(['مریمه', 'Maryam-e'])
    expect(withIs('علی', 'Ali')).toEqual(['علیه', 'Ali-ye'])
    expect(withIs('فاطمه', 'Fateme')).toEqual(['فاطمه‌ست', 'Fateme-st'])
  })

  it('adds the spoken "I am" ending the way Persian writes it', () => {
    expect(withAm('ایتالیا', 'Itâliyâ')).toEqual(['ایتالیام', 'Itâliyâm'])
    expect(withAm('دانشجو', 'dâneshju')).toEqual(['دانشجوام', 'dâneshju-am'])
    expect(withAm('فرانسه', 'Farânse')).toEqual(['فرانسه‌ام', 'Farânse-am'])
    expect(withAm('معلم', 'mo\'allem')).toEqual(['معلمم', 'mo\'allemam'])
  })

  it('handles no brothers and sisters, and no children', () => {
    const m = me({ picks: { kids: ['0'], brothers: ['0'], sisters: ['0'] } })
    expect(line(m, 'kids').fa).toBe('من بچه ندارم.')
    expect(line(m, 'siblings').fa).toBe('من خواهر و برادر ندارم.')
    expect(line(me({ picks: { brothers: ['2'], sisters: ['3'] } }), 'siblings')).toMatchObject({ fa: 'من دو برادر و سه خواهر دارم.', sfa: 'دو تا برادر و سه تا خواهر دارم.', it: 'Ho due fratelli e tre sorelle.' })
  })

  it('needs both halves of the agar sentence', () => {
    expect(buildLines(me({ picks: { ifCond: ['money'] } })).some((l) => l.id === 'if')).toBe(false)
  })

  it('opens later sentences with the level reached', () => {
    const ids = (lv: 'A1' | 'A2' | 'B1' | 'B2') => openLines(everything, lv).map((l) => l.id)
    expect(ids('A1')).not.toContain('yesterday')
    expect(ids('A2')).toContain('weekend')
    expect(ids('A2')).not.toContain('why')
    expect(ids('B1')).toEqual(expect.arrayContaining(['why', 'opinion']))
    expect(ids('B1')).not.toContain('if')
    expect(ids('B2')).toContain('if')
    expect(lineOpen('B2', 'A1')).toBe(false)
    expect(buildLines(freshAboutMe())).toEqual([])
  })

  it('grades a sentence said or typed in written or spoken form, in script or Finglish', () => {
    const from = line(everything, 'from')
    expect(gradeTypedLine('من اهل آلمان هستم', from)).toBe(true)
    expect(gradeTypedLine('man ahle almanam', from)).toBe(true)
    expect(gradeTypedLine('man ahl-e alman hastam', from)).toBe(true)
    expect(gradeTypedLine('من اهل ایران هستم', from)).toBe(false)
    expect(gradeTypedLine('', from)).toBe(false)
    expect(gradeHeardLine('من اهل آلمانم', from)).toBe(true)
    expect(gradeHeardLine('سلام\nمن اهل آلمانم', from)).toBe(true)
    expect(gradeHeardLine('من اهل فرانسه هستم', from)).toBe(false)
  })

  it('accepts any spelling of the learner’s own name', () => {
    const l = line(me({ name: 'Mark' }), 'name')
    expect(gradeHeardLine('سلام اسم من مارک است', l)).toBe(true)
    expect(gradeTypedLine('salam esme man Mark ast', l)).toBe(true)
    expect(gradeTypedLine('سلام! اسم من مارک است.', l)).toBe(true)
    expect(gradeTypedLine('سلام! من مارک هستم', l)).toBe(true)
    expect(gradeTypedLine('خداحافظ', l)).toBe(false)
  })
})

describe('Talk about yourself: saving and syncing', () => {
  it('cleans saved choices', () => {
    const c = cleanAboutMe({ at: 5, name: '  Anna   Maria ', picks: { from: ['germany', 'mars'], hobbies: ['football', 'music', 'films', 'x'], nope: ['a'], job: 'teacher' } })
    expect(c).toEqual({ at: 5, name: 'Anna Maria', nameFa: '', picks: { from: ['germany'], hobbies: ['football', 'music'] } })
    expect(c.picks.hobbies.length).toBeLessThanOrEqual(MAX_MANY)
    expect(cleanAboutMe('oops')).toEqual(freshAboutMe())
    expect(cleanAboutMe({ name: 'x'.repeat(99) }).name.length).toBe(30)
  })

  it('keeps the copy changed last', () => {
    const phone = me({ at: 10, picks: { from: ['iran'] } })
    const laptop = me({ at: 20, picks: { from: ['italy'] } })
    expect(mergeAboutMe(phone, laptop).picks.from).toEqual(['italy'])
    expect(mergeAboutMe(laptop, phone).picks.from).toEqual(['italy'])
    expect(mergeAboutMe(phone, undefined)).toEqual(phone)
  })

  it('is saved in progress: old saves get blank choices, and merging keeps the newer choices and every tick', () => {
    const old = parseProgress(JSON.stringify({ v: 1, xp: 3 }))
    expect(old.me).toEqual(freshAboutMe())
    expect(old.canSelf).toEqual({})
    const p = parseProgress(JSON.stringify({ v: 1, me: { at: 3, picks: { job: ['cook'] } }, canSelf: { 'a1-greet': { on: true, at: 4 }, bad: { on: 'yes', at: 1 } } }))
    expect(p.me.picks.job).toEqual(['cook'])
    expect(p.canSelf).toEqual({ 'a1-greet': { on: true, at: 4 } })

    const local = { ...freshProgress(), me: me({ at: 30, picks: { job: ['nurse'] } }), canSelf: { 'a1-greet': { on: false, at: 50 }, 'a2-past': { on: true, at: 5 } } }
    const remote = { ...freshProgress(), me: me({ at: 40, picks: { job: ['cook'] } }), canSelf: { 'a1-greet': { on: true, at: 40 }, 'b1-travel': { on: true, at: 7 } } }
    const m = mergeProgress(local, remote)
    expect(m.me.picks.job).toEqual(['cook'])
    expect(m.canSelf).toEqual({ 'a1-greet': { on: false, at: 50 }, 'a2-past': { on: true, at: 5 }, 'b1-travel': { on: true, at: 7 } })
    expect(sameLearning(m, mergeProgress(remote, local))).toBe(true)
    // A changed choice is something to sync.
    expect(sameLearning(local, { ...local, me: me({ at: 31, picks: { job: ['cook'] } }) })).toBe(false)
  })

  it('merges can-do ticks so the later change wins, un-ticking included', () => {
    expect(mergeCanSelf({ a: { on: true, at: 1 } }, { a: { on: false, at: 2 } })).toEqual({ a: { on: false, at: 2 } })
    expect(cleanCanSelf([1, 2])).toEqual({})
  })
})

describe('can-do checklist', () => {
  it('every statement points at real units of this app, and every level has some', () => {
    const list = canDosFor()
    expect(list.flatMap((c) => c.unitIds).filter((id) => !unitById.has(id))).toEqual([])
    for (const lv of ['A1', 'A2', 'B1', 'B2']) expect(list.filter((c) => c.level === lv).length).toBeGreaterThanOrEqual(3)
    expect(new Set(CAN_DOS.map((c) => c.id)).size).toBe(CAN_DOS.length)
  })
  it.runIf(APP.id === 'persianmeow')('links introducing yourself to Talk about yourself', () => {
    expect(canDosFor().find((c) => c.id === 'a1-introduce')?.extraRoute).toBe('me')
  })
})

describe('back to the page after a sign-in away from the app', () => {
  beforeAll(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('sessionStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) })
  })
  it('remembers an in-app path for a while, once', () => {
    rememberReturn('/league?tab=friends', 1000)
    expect(takeReturn(2000)).toBe('/league?tab=friends')
    expect(takeReturn(2000)).toBe('')
    rememberReturn('/league', 1000)
    expect(takeReturn(1000 + 31 * 60 * 1000)).toBe('')
  })
  it('never leaves the app', () => {
    expect(safePath('https://evil.example')).toBe('')
    expect(safePath('//evil.example')).toBe('')
    rememberReturn('//evil.example', 1)
    expect(takeReturn(2)).toBe('')
  })
})
