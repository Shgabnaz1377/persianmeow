import { describe, expect, it } from 'vitest'
import { dayToDate, urlBase64ToBytes, webReminderState, type WebReminderEnv } from '@/lib/webPushState.ts'
import { dayNumber } from '@/lib/srs.ts'

const web = (over: Partial<WebReminderEnv> = {}): WebReminderEnv => ({
  native: false, desktop: false, hasKey: true, accountsOn: true, pushApi: true,
  ios: false, standalone: false, signedIn: true, permission: 'default', ...over,
})

describe('web reminder switch state', () => {
  it('is ready on a signed-in browser with push', () => {
    expect(webReminderState(web())).toBe('ready')
    expect(webReminderState(web({ permission: 'granted' }))).toBe('ready')
  })
  it('leaves the phone apps to local notifications, and the desktop app explains', () => {
    expect(webReminderState(web({ native: true, hasKey: false }))).toBe('native')
    expect(webReminderState(web({ desktop: true }))).toBe('desktop')
  })
  it('is off without a VAPID key or without accounts', () => {
    expect(webReminderState(web({ hasKey: false }))).toBe('off')
    expect(webReminderState(web({ accountsOn: false }))).toBe('off')
  })
  it('asks iPhone users to add the app to the Home Screen first', () => {
    expect(webReminderState(web({ ios: true, pushApi: false }))).toBe('ios-install')
    expect(webReminderState(web({ ios: true, standalone: true }))).toBe('ready')
    expect(webReminderState(web({ ios: true, standalone: true, pushApi: false }))).toBe('unsupported')
  })
  it('says so when push is unsupported or blocked', () => {
    expect(webReminderState(web({ pushApi: false }))).toBe('unsupported')
    expect(webReminderState(web({ permission: 'denied' }))).toBe('denied')
  })
  it('needs an account (a guest one is enough) before subscribing', () => {
    expect(webReminderState(web({ signedIn: false }))).toBe('signin')
  })
})

describe('web reminder helpers', () => {
  it('decodes a base64url VAPID key', () => {
    expect([...urlBase64ToBytes('AQID_-8')]).toEqual([1, 2, 3, 255, 239])
  })
  it('turns the app’s day number into its local date', () => {
    expect(dayToDate(0)).toBeNull()
    expect(dayToDate(dayNumber(new Date(2026, 11, 3, 23, 30)))).toBe('2026-12-03')
    expect(dayToDate(dayNumber(new Date(2026, 11, 4, 0, 30)))).toBe('2026-12-04')
  })
})
