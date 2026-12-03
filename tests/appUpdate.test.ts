import { describe, expect, it } from 'vitest'
import { apkUrl, isNewer, remoteBuild } from '@/lib/appUpdate.ts'

const BODY = 'Android, Windows, Mac and Linux apps.\n\nbuild: 140\nandroid-persianmeow: 140\nandroid-begociao: 131\n'

describe('Android update check', () => {
  it('reads this app’s own build line from the release body', () => {
    expect(remoteBuild(BODY, 'persianmeow')).toBe(140)
    expect(remoteBuild(BODY, 'begociao')).toBe(131)
  })
  it('falls back to the shared build line, and to 0 when there is none', () => {
    expect(remoteBuild('notes\nbuild: 77', 'begociao')).toBe(77)
    expect(remoteBuild('no numbers here', 'persianmeow')).toBe(0)
    expect(remoteBuild(null)).toBe(0)
  })
  it('asks to update only for a newer build, never in a local build', () => {
    expect(isNewer(141, 140)).toBe(true)
    expect(isNewer(140, 140)).toBe(false)
    expect(isNewer(139, 140)).toBe(false)
    expect(isNewer(500, 0)).toBe(false)
  })
  it('links each app to its own APK', () => {
    expect(apkUrl('persianmeow')).toMatch(/app-latest\/PersianMeow\.apk$/)
    expect(apkUrl('begociao')).toMatch(/app-latest\/BegoCiao\.apk$/)
  })
})
