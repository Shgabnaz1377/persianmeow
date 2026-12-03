/**
 * What the daily-reminder switch can do on this device (pure, unit tested in tests/webPush.test.ts).
 * - native: the Android / iPhone app schedules local notifications (src/lib/reminders.ts)
 * - desktop: the desktop app has no reminders
 * - off: web reminders are not set up for this site (no VAPID key, or no accounts)
 * - ios-install: iPhone / iPad in Safari: push works only from the Home Screen app (iOS 16.4+)
 * - unsupported: this browser has no Push API
 * - denied: notifications are blocked for the site
 * - signin: needs an account first (a name-only guest account is enough)
 * - ready: the switch works
 */
export type WebReminderState = 'native' | 'desktop' | 'off' | 'ios-install' | 'unsupported' | 'denied' | 'signin' | 'ready'

export interface WebReminderEnv {
  native: boolean
  desktop: boolean
  /** VITE_VAPID_PUBLIC_KEY is set. */
  hasKey: boolean
  /** Supabase accounts are configured. */
  accountsOn: boolean
  /** serviceWorker, PushManager and Notification all exist. */
  pushApi: boolean
  ios: boolean
  /** Running as an installed (home-screen) app. */
  standalone: boolean
  signedIn: boolean
  permission: NotificationPermission | 'unknown'
}

export function webReminderState(e: WebReminderEnv): WebReminderState {
  if (e.native) return 'native'
  if (e.desktop) return 'desktop'
  if (!e.hasKey || !e.accountsOn) return 'off'
  // Safari on iPhone only exposes push to home-screen apps; telling them how beats "not supported".
  if (e.ios && !e.standalone) return 'ios-install'
  if (!e.pushApi) return 'unsupported'
  if (e.permission === 'denied') return 'denied'
  if (!e.signedIn) return 'signin'
  return 'ready'
}

/** Base64url (the VAPID key format) → bytes, for PushManager.subscribe. */
export function urlBase64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

/** The app's day number (days since 1970, local time) → its local date 'YYYY-MM-DD', or null for never. */
export function dayToDate(day: number): string | null {
  return day > 0 ? new Date(day * 86400000).toISOString().slice(0, 10) : null
}
