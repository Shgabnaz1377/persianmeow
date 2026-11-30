import { describe, expect, it } from 'vitest'
import { MAX_HEARTS, P, bumpQuest, freshProgress, freshQuest, parseProgress, readFact, today } from '@/lib/store.ts'
import { mergeProgress, mergeQuest, sameLearning } from '@/lib/merge.ts'
import { QUESTS_PER_DAY, QUEST_POOL, QUEST_XP, claimQuest, questRows, questsFor } from '@/lib/quests.ts'
import { APP } from '@/app.ts'

describe('daily quests: picking', () => {
  it('gives three different quests a day, the XP quest first', () => {
    for (let day = 20000; day < 20060; day++) {
      const qs = questsFor(day, freshProgress())
      expect(qs).toHaveLength(QUESTS_PER_DAY)
      expect(qs[0].id).toBe('xp')
      expect(new Set(qs.map((q) => q.id)).size).toBe(QUESTS_PER_DAY)
    }
  })
  it('picks the same quests for the same day, and varies across days', () => {
    const ids = (d: number) => questsFor(d, freshProgress()).map((q) => q.id).join()
    expect(ids(20400)).toBe(ids(20400))
    const seen = new Set(Array.from({ length: 30 }, (_, i) => ids(20400 + i)))
    expect(seen.size).toBeGreaterThan(1)
  })
  it('offers the fact quest only in PersianMeow', () => {
    expect(QUEST_POOL.some((q) => q.id === 'fact')).toBe(APP.id === 'persianmeow')
  })
  it('scales the XP quest with the daily goal', () => {
    const p = freshProgress()
    p.settings.goal = 50
    expect(questsFor(20000, p)[0].target(p)).toBe(50)
  })
})

describe('daily quests: saved state', () => {
  it('old saves load with a blank quest day', () => {
    expect(parseProgress(JSON.stringify({ v: 1, xp: 5 })).quest).toEqual(freshQuest())
  })
  it('malformed quest data is cleaned', () => {
    const q = parseProgress(JSON.stringify({ v: 1, quest: { day: 'x', lessons: -2, reviewed: 3.7, claimed: ['xp', 4, 'xp'] } })).quest
    expect(q).toEqual({ day: 0, lessons: 0, reviewed: 3, spoke: 0, facts: 0, claimed: ['xp'] })
    expect(parseProgress(JSON.stringify({ v: 1, quest: 'nope' })).quest).toEqual(freshQuest())
  })
  it('counters reset when the day changes', () => {
    P.quest = { ...freshQuest(today() - 1), lessons: 4, claimed: ['xp'] }
    bumpQuest('lessons')
    expect(P.quest).toEqual({ ...freshQuest(today()), lessons: 1 })
  })
  it('reading a new fact counts once', () => {
    P.quest = freshQuest(today())
    P.facts = {}
    readFact('no-gender')
    readFact('no-gender')
    expect(P.quest.facts).toBe(1)
  })
})

describe('daily quests: claiming', () => {
  it('claims a finished quest once, for a heart or XP', () => {
    P.settings.relaxed = false
    P.settings.goal = 10
    P.days = { [today()]: 12 }
    P.quest = freshQuest(today())
    P.hearts = 3
    const xp = questRows().find((r) => r.quest.id === 'xp')!
    expect(xp.done).toBe(true)
    expect(claimQuest('xp')).toBe('heart')
    expect(P.hearts).toBe(4)
    expect(claimQuest('xp')).toBe(null)
    expect(questRows()[0].claimed).toBe(true)
  })
  it('gives XP when hearts are full, and nothing for an unfinished quest', () => {
    P.days = { [today()]: 12 }
    P.settings.goal = 10
    P.quest = freshQuest(today())
    P.hearts = MAX_HEARTS
    expect(claimQuest('xp')).toBe('xp')
    expect(P.days[today()]).toBe(12 + QUEST_XP)
    const other = questRows()[1]
    expect(other.done).toBe(false)
    expect(claimQuest(other.quest.id)).toBe(null)
  })
})

describe('daily quests: merging devices', () => {
  it('on the same day keeps the higher counters and unites claims', () => {
    const a = { ...freshQuest(100), lessons: 2, reviewed: 3, claimed: ['xp'] }
    const b = { ...freshQuest(100), lessons: 1, reviewed: 7, spoke: 1, claimed: ['speak', 'xp'] }
    expect(mergeQuest(a, b)).toEqual({ day: 100, lessons: 2, reviewed: 7, spoke: 1, facts: 0, claimed: ['xp', 'speak'] })
  })
  it('on different days takes the later day', () => {
    const old = { ...freshQuest(99), lessons: 5, claimed: ['xp'] }
    const now = { ...freshQuest(100), spoke: 1 }
    expect(mergeQuest(old, now)).toEqual(now)
    expect(mergeQuest(now, old)).toEqual(now)
  })
  it('copes with a cloud copy from before quests existed', () => {
    const local = { ...freshProgress(), quest: { ...freshQuest(100), lessons: 1 } }
    const remote = { ...freshProgress() } as Partial<ReturnType<typeof freshProgress>>
    delete remote.quest
    const m = mergeProgress(local, remote as ReturnType<typeof freshProgress>)
    expect(m.quest.lessons).toBe(1)
    expect(sameLearning(m, local)).toBe(true)
    expect(sameLearning(m, freshProgress())).toBe(false)
  })
})
