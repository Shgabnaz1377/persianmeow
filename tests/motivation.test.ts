import { beforeEach, describe, expect, it } from 'vitest'
import {
  MAX_FREEZES, MAX_HEARTS, P, addXp, earnFish, freshProgress, freshQuest, milestone, parseProgress, rollStreak, today,
} from '@/lib/store.ts'
import { mergeMonthQuests, mergeProgress, sameLearning } from '@/lib/merge.ts'
import {
  BOOST_MS, CHALLENGE_QUESTS, CHALLENGE_XP, FISH, MILESTONE_FISH, PRICES, boostLeft, canRepair, challengeFor, challengeProgress, clock,
  completedMonths, fishOf, monthKey, monthLabel, repairStreak, startBoost,
} from '@/lib/motivation.ts'
import { blocked, buy } from '@/lib/shop.ts'
import { bonusTaken, claimQuest, questRows } from '@/lib/quests.ts'
import { shareText } from '@/lib/share.ts'
import { cardData, cardLines, shareCard, wordOfTheDay } from '@/lib/shareCard.ts'
import { APP } from '@/app.ts'

/** Put the shared progress object back to a fresh state between tests. */
function reset() {
  Object.assign(P, freshProgress())
  milestone.value = null
}

describe('fish: saved state', () => {
  it('old saves load with no fish, no boost, no lost streak and the new settings on their defaults', () => {
    const p = parseProgress(JSON.stringify({ v: 1, xp: 50, settings: { goal: 20 } }))
    expect([p.fishGot, p.fishSpent, p.boostUntil, p.lostStreak, p.lostDay]).toEqual([0, 0, 0, 0, 0])
    expect(p.monthQuests).toEqual({})
    expect(p.settings.motivation).toBe(true)
    expect(p.settings.reason).toBe('')
    expect(p.settings.goal).toBe(20)
  })
  it('cleans malformed values', () => {
    const p = parseProgress(JSON.stringify({
      v: 1, fishGot: 30.8, fishSpent: 99, boostUntil: 'soon', lostStreak: -3, lostDay: null,
      monthQuests: { '2026-12': 4, nope: 3, '2026-11': -1 }, settings: { motivation: 'yes', reason: 'money' },
    }))
    expect(p.fishGot).toBe(30)
    expect(p.fishSpent).toBe(30) // never more spent than caught
    expect([p.boostUntil, p.lostStreak, p.lostDay]).toEqual([0, 0, 0])
    expect(p.monthQuests).toEqual({ '2026-12': 4 })
    expect(p.settings.motivation).toBe(true)
    expect(p.settings.reason).toBe('')
    expect(parseProgress(JSON.stringify({ v: 1, settings: { motivation: false, reason: 'heritage' } })).settings).toMatchObject({ motivation: false, reason: 'heritage' })
  })
  it('the balance is fish caught minus fish spent', () => {
    expect(fishOf({ fishGot: 40, fishSpent: 15 })).toBe(25)
    expect(fishOf({ fishGot: 5, fishSpent: 15 })).toBe(0)
  })
})

describe('fish: merging devices', () => {
  const base = () => freshProgress()
  it('keeps the higher caught and spent counts, the later boost and the busier month', () => {
    const local = { ...base(), fishGot: 100, fishSpent: 50, boostUntil: 5000, monthQuests: { '2026-11': 9, '2026-12': 2 } }
    const remote = { ...base(), fishGot: 80, fishSpent: 70, boostUntil: 9000, monthQuests: { '2026-12': 5 } }
    const m = mergeProgress(local, remote)
    expect([m.fishGot, m.fishSpent, fishOf(m)]).toEqual([100, 70, 30])
    expect(m.boostUntil).toBe(9000)
    expect(m.monthQuests).toEqual({ '2026-11': 9, '2026-12': 5 })
    expect(sameLearning(m, local)).toBe(false)
  })
  it('copes with a cloud copy from before fish existed', () => {
    const local = { ...base(), fishGot: 12 }
    const remote = { ...base() } as Partial<ReturnType<typeof base>>
    delete remote.fishGot
    delete remote.fishSpent
    delete remote.monthQuests
    delete remote.lostStreak
    const m = mergeProgress(local, remote as ReturnType<typeof base>)
    expect(m.fishGot).toBe(12)
    expect(m.monthQuests).toEqual({})
    expect(m.lostStreak).toBe(0)
    expect(sameLearning(m, local)).toBe(true)
  })
  it('a repair on one device is not undone by the other, and a later break wins', () => {
    const broken = { ...base(), lostStreak: 12, lostDay: 100 }
    const repaired = { ...base(), lostStreak: 0, lostDay: 0, streak: 12, lastDay: 101 }
    // Different lostDay: the later break (100) wins over "none" (0)… unless the repair also cleared it on the same break.
    expect(mergeProgress(broken, { ...broken, lostStreak: 0 }).lostStreak).toBe(0)
    expect(mergeProgress({ ...base(), lostStreak: 4, lostDay: 90 }, broken)).toMatchObject({ lostStreak: 12, lostDay: 100 })
    expect(mergeProgress(repaired, broken).streak).toBe(12)
  })
  it('merges monthly quest counts month by month', () => {
    expect(mergeMonthQuests({ '2026-01': 3 }, { '2026-01': 1, '2026-02': 2, bad: 9 })).toEqual({ '2026-01': 3, '2026-02': 2 })
  })
  it('keeps the account reason when this device has none, and this device’s otherwise', () => {
    const local = base()
    const remote = { ...base(), settings: { ...base().settings, reason: 'travel' as const } }
    expect(mergeProgress(local, remote).settings.reason).toBe('travel')
    expect(mergeProgress({ ...local, settings: { ...local.settings, reason: 'family' } }, remote).settings.reason).toBe('family')
  })
})

describe('streak repair', () => {
  it('remembers a streak when it breaks', () => {
    const p = { ...freshProgress(), streak: 9, lastDay: 100 }
    rollStreak(p, 103)
    expect([p.streak, p.lostStreak, p.lostDay]).toEqual([0, 9, 100])
  })
  it('a freeze still covers one missed day, and nothing is lost', () => {
    const p = { ...freshProgress(), streak: 9, lastDay: 100, freezes: 1 }
    rollStreak(p, 102)
    expect([p.streak, p.lostStreak]).toEqual([9, 0])
  })
  it('is offered only when at most 2 days were missed', () => {
    const p = { ...freshProgress(), lostStreak: 9, lostDay: 100 }
    expect(canRepair(p, 101)).toBe(false) // nothing missed yet
    expect(canRepair(p, 102)).toBe(true) // 1 missed day
    expect(canRepair(p, 103)).toBe(true) // 2 missed days
    expect(canRepair(p, 104)).toBe(false)
    expect(canRepair(freshProgress(), 103)).toBe(false)
  })
  it('brings the streak back so a lesson today continues it', () => {
    const p = { ...freshProgress(), streak: 0, lastDay: 100, lostStreak: 9, lostDay: 100, bestStreak: 9 }
    expect(repairStreak(p, 103)).toBe(true)
    expect([p.streak, p.lastDay, p.lostStreak]).toEqual([9, 102, 0])
    expect(repairStreak(p, 103)).toBe(false)
  })
  it('adds today on top when a lesson was already done after the break', () => {
    const p = { ...freshProgress(), streak: 1, lastDay: 103, lostStreak: 9, lostDay: 100, bestStreak: 9 }
    repairStreak(p, 103)
    expect([p.streak, p.lastDay, p.bestStreak]).toEqual([10, 103, 10])
  })
})

describe('double XP', () => {
  beforeEach(reset)
  it('counts down and adds up', () => {
    const p = freshProgress()
    startBoost(p, 1000)
    expect(boostLeft(p, 1000)).toBe(BOOST_MS)
    startBoost(p, 2000)
    expect(boostLeft(p, 1000)).toBe(2 * BOOST_MS)
    expect(boostLeft(p, 1000 + 2 * BOOST_MS + 1)).toBe(0)
    expect(clock(BOOST_MS)).toBe('15:00')
    expect(clock(61_500)).toBe('1:02')
  })
  it('doubles XP while it runs, and only then', () => {
    addXp(10)
    expect(P.xp).toBe(10)
    P.boostUntil = Date.now() + 60_000
    addXp(10)
    expect(P.xp).toBe(30)
    expect(P.days[today()]).toBe(30)
    P.boostUntil = Date.now() - 1
    addXp(10)
    expect(P.xp).toBe(40)
  })
})

describe('streak milestones', () => {
  beforeEach(reset)
  it('reaching 7 days brings fish and queues the celebration, once', () => {
    P.streak = 6
    P.lastDay = today() - 1
    addXp(5)
    expect(P.streak).toBe(7)
    expect(milestone.value).toBe(7)
    expect(fishOf(P)).toBe(MILESTONE_FISH[7])
    milestone.value = null
    addXp(5) // same day: no second celebration
    expect(milestone.value).toBe(null)
    expect(fishOf(P)).toBe(MILESTONE_FISH[7])
  })
  it('other days bring nothing extra', () => {
    P.streak = 7
    P.lastDay = today() - 1
    addXp(5)
    expect(milestone.value).toBe(null)
    expect(fishOf(P)).toBe(0)
  })
})

describe('the fish shop', () => {
  beforeEach(reset)
  it('needs enough fish and takes the price', () => {
    expect(blocked('boost')).toBe('fish')
    expect(buy('boost', 1000)).toBe(false)
    earnFish(PRICES.boost)
    expect(buy('boost', 1000)).toBe(true)
    expect(fishOf(P)).toBe(0)
    expect(P.boostUntil).toBe(1000 + BOOST_MS)
  })
  it('sells freezes only up to the maximum', () => {
    earnFish(1000)
    P.freezes = MAX_FREEZES - 1
    expect(buy('freeze')).toBe(true)
    expect(P.freezes).toBe(MAX_FREEZES)
    expect(blocked('freeze')).toBe('full')
    expect(buy('freeze')).toBe(false)
    expect(fishOf(P)).toBe(1000 - PRICES.freeze)
  })
  it('refills hearts, but not when they are full or in relaxed mode', () => {
    P.settings.relaxed = false
    earnFish(1000)
    expect(blocked('hearts')).toBe('full')
    P.hearts = 1
    expect(buy('hearts')).toBe(true)
    expect(P.hearts).toBe(MAX_HEARTS)
    P.hearts = 0
    P.settings.relaxed = true
    expect(blocked('hearts')).toBe('relaxed')
  })
  it('repairs a recently lost streak', () => {
    earnFish(1000)
    expect(blocked('repair')).toBe('nothing')
    Object.assign(P, { streak: 0, lastDay: today() - 2, lostStreak: 15, lostDay: today() - 2 })
    expect(buy('repair')).toBe(true)
    expect([P.streak, P.lastDay, P.lostStreak]).toEqual([15, today() - 1, 0])
    expect(fishOf(P)).toBe(1000 - PRICES.repair)
  })
})

describe('daily quests pay fish', () => {
  beforeEach(reset)
  it('each claim brings fish and counts for the month; the last one brings the bonus and a free boost', () => {
    P.settings.goal = 10
    P.days = { [today()]: 12 }
    P.quest = { ...freshQuest(today()), lessons: 9, reviewed: 99, spoke: 9, facts: 9 }
    P.facts = {}
    const ids = questRows().map((r) => r.quest.id)
    expect(questRows().every((r) => r.done)).toBe(true)
    claimQuest(ids[0], 5000)
    expect(fishOf(P)).toBe(FISH.quest)
    expect(P.monthQuests[monthKey(today())]).toBe(1)
    expect(bonusTaken()).toBe(false)
    claimQuest(ids[1], 5000)
    claimQuest(ids[2], 5000)
    expect(bonusTaken()).toBe(true)
    expect(fishOf(P)).toBe(3 * FISH.quest + FISH.allQuests)
    expect(P.boostUntil).toBe(5000 + BOOST_MS)
    expect(P.monthQuests[monthKey(today())]).toBe(3)
    // The bonus marker is not a quest: rows still show three.
    expect(questRows()).toHaveLength(3)
  })
})

describe('monthly challenge', () => {
  it('knows which month a day belongs to', () => {
    const day = Math.floor(Date.UTC(2026, 11, 31) / 86400000)
    expect(monthKey(day)).toBe('2026-12')
    expect(monthKey(day + 1)).toBe('2027-01')
  })
  it('alternates XP months and quest months', () => {
    expect(challengeFor('2027-01')).toEqual({ month: '2027-01', kind: 'xp', target: CHALLENGE_XP })
    expect(challengeFor('2026-12')).toEqual({ month: '2026-12', kind: 'quests', target: CHALLENGE_QUESTS })
  })
  it('measures progress and lists completed months as badges', () => {
    const jan = Math.floor(Date.UTC(2027, 0, 10) / 86400000)
    const p = { ...freshProgress(), days: { [jan]: CHALLENGE_XP - 10, [jan + 30]: 50 }, monthQuests: { '2026-12': CHALLENGE_QUESTS, '2026-10': 3 } }
    expect(challengeProgress(p, '2027-01')).toBe(CHALLENGE_XP - 10)
    expect(challengeProgress(p, '2027-02')).toBe(0) // a quest month: XP does not count
    expect(completedMonths(p)).toEqual(['2026-12'])
    p.days[jan + 1] = 10
    expect(completedMonths(p)).toEqual(['2026-12', '2027-01'])
  })
  it('names months in the learner’s language on the Western calendar', () => {
    expect(monthLabel('2026-12', 'en')).toBe('December')
    expect(monthLabel('2026-12', 'it', true)).toMatch(/dicembre 2026/)
    expect(monthLabel('2026-12', 'fa')).not.toMatch(/[a-z]/i)
  })
})

describe('sharing', () => {
  it('uses the share sheet with the app link when there is one', async () => {
    const sent: unknown[] = []
    expect(await shareText('Hi', { share: async (d) => { sent.push(d) } })).toBe('shared')
    expect(sent).toEqual([{ title: APP.fullName, text: 'Hi', url: APP.webUrl }])
  })
  it('falls back to the clipboard, and says when neither works', async () => {
    let copied = ''
    const clipboard = { writeText: async (s: string) => { copied = s } }
    expect(await shareText('Hi', { clipboard })).toBe('copied')
    expect(copied).toBe(`Hi ${APP.webUrl}`)
    expect(await shareText('Hi', { share: async () => { throw new Error('not allowed') }, clipboard })).toBe('copied')
    expect(await shareText('Hi', { share: async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }) }, clipboard })).toBe('cancelled')
    expect(await shareText('Hi', {})).toBe('failed')
  })
  it('links to the app', () => {
    expect(APP.webUrl).toBe(APP.id === 'persianmeow' ? 'https://persianmeow.shabnazghaffari.com/' : 'https://begociao.shabnazghaffari.com/')
  })
})

describe('share card', () => {
  const png = async () => new Blob(['png'], { type: 'image/png' })

  it('shows the app, streak, XP and the word of the day (the same all day)', () => {
    const d = cardData(12, 340, 20000)
    expect(d.word.fa).toBe(wordOfTheDay(20000).word.fa)
    expect(cardData(1, 1, 20000).word).toEqual(d.word)
    const l = cardLines(d)
    expect(l.title).toBe(APP.fullName)
    expect(l.stats.map(([, v]) => v)).toEqual(['🔥 12', '⚡ 340'])
    expect(l.footer).not.toMatch(/^https?:/)
  })
  it('shares the picture with the text and link where files can be shared', async () => {
    const sent: { files?: File[]; text?: string }[] = []
    const nav = { share: async (d: { files?: File[]; text?: string }) => { sent.push(d) }, canShare: () => true }
    expect(await shareCard('Hi', png, nav)).toBe('shared')
    expect(sent[0].files?.[0].type).toBe('image/png')
    expect(sent[0].text).toBe(`Hi ${APP.webUrl}`)
  })
  it('falls back to the text share without file sharing or without a picture', async () => {
    const sent: unknown[] = []
    const share = async (d: unknown) => { sent.push(d) }
    expect(await shareCard('Hi', png, { share, canShare: () => false })).toBe('shared')
    expect(await shareCard('Hi', async () => null, { share, canShare: () => true })).toBe('shared')
    expect(await shareCard('Hi', png, { share })).toBe('shared')
    expect(sent).toEqual([0, 1, 2].map(() => ({ title: APP.fullName, text: 'Hi', url: APP.webUrl })))
    const abort = async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }) }
    expect(await shareCard('Hi', png, { share: abort, canShare: () => true })).toBe('cancelled')
  })
})
