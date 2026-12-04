import { describe, expect, it } from 'vitest'
import { APP } from '@/app.ts'
import { LEVELS } from '@/content/course.ts'
import { allSpeech } from '@/content/speech.ts'
import { unitClipUrls } from '@/lib/offlineAudio.ts'
import { parseProgress } from '@/lib/store.ts'
import { GUEST_LESSONS } from '@/lib/account.ts'

describe('quick fixes', () => {
  it('hearts are off by default, and older saves are switched to relaxed once', () => {
    expect(parseProgress(null).settings.relaxed).toBe(true)
    const old = parseProgress(JSON.stringify({ v: 1, settings: { relaxed: false } }))
    expect(old.settings.relaxed).toBe(true)
    const chosen = parseProgress(JSON.stringify({ v: 1, settings: { relaxed: false, relaxedV2: true } }))
    expect(chosen.settings.relaxed).toBe(false)
  })

  it('guests get several lessons before an account is asked for', () => {
    expect(GUEST_LESSONS).toBeGreaterThanOrEqual(3)
  })

  it.runIf(APP.id === 'persianmeow')('a unit saved for offline asks only for recorded clips, and most of them', () => {
    const recorded = new Set(allSpeech().map((s) => s.key))
    const u = LEVELS[0].units[0]
    const urls = unitClipUrls(u)
    expect(urls.length).toBeGreaterThan(u.words.length)
    for (const url of urls) expect(recorded.has(decodeURIComponent(url.split('/audio/')[1].replace(/\.mp3$/, '')))).toBe(true)
  })
})
