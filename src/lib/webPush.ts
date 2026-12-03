import { computed, ref, watch } from 'vue'
import { account, accountReady, beforeSignOut, supabase } from './account.ts'
import { isDesktopApp, isNative } from './platform.ts'
import { installed, isIOS } from './install.ts'
import { P } from './store.ts'
import { reminder, reminderLines, reminderNote, streakLine } from './reminders.ts'
import { dayToDate, urlBase64ToBytes, webReminderState } from './webPushState.ts'
import { t } from '@/i18n/index.ts'
import { APP } from '@/app.ts'

/**
 * Daily reminder on the website and the iPhone home-screen app (Web Push). Turning it on asks for notification
 * permission, subscribes this browser with the site's public VAPID key and saves the subscription, the reminder
 * time, time zone, language, the reminder lines (already translated) and the last day practised in Supabase
 * (public.push_subs, the learner's own rows only). scripts/send-reminders.mjs, run by a GitHub Actions cron,
 * sends it. Turning it off unsubscribes and deletes the row. The native apps keep their local notifications.
 */
const VAPID = (import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '').trim()
const TABLE = 'push_subs'

const pushApi = () =>
  typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof window !== 'undefined' && 'PushManager' in window && 'Notification' in window
const permissionNow = (): NotificationPermission | 'unknown' => (typeof Notification === 'undefined' ? 'unknown' : Notification.permission)

/** Bumped when permission may have changed (the browser does not tell us). */
const permission = ref(permissionNow())
export const webReminderBusy = ref(false)

/** What the settings screen can offer here. */
export const webReminder = computed(() => webReminderState({
  native: isNative,
  desktop: isDesktopApp,
  hasKey: !!VAPID,
  accountsOn: account.enabled,
  pushApi: pushApi(),
  ios: isIOS,
  standalone: installed.value,
  signedIn: !!account.user,
  permission: permission.value,
}))

/** The service worker, or null when there is none within a few seconds (development, or blocked). */
async function worker(): Promise<ServiceWorkerRegistration | null> {
  if (!pushApi()) return null
  const timeout = new Promise<null>((r) => setTimeout(() => r(null), 10_000))
  return Promise.race([navigator.serviceWorker.ready, timeout])
}

async function currentSubscription(create: boolean): Promise<PushSubscription | null> {
  const reg = await worker()
  if (!reg) return null
  const sub = await reg.pushManager.getSubscription()
  if (sub || !create) return sub
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToBytes(VAPID) })
}

/** The row for this browser and learner, with the reminder lines in the learner's language. */
function row(sub: PushSubscription, userId: string) {
  const json = sub.toJSON()
  let tz = 'UTC'
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } catch { /* very old browser */ }
  return {
    user_id: userId,
    endpoint: sub.endpoint,
    keys: { p256dh: json.keys?.p256dh ?? '', auth: json.keys?.auth ?? '' },
    time: reminder.time,
    tz,
    lang: P.settings.lang,
    app: APP.id,
    last_practice_day: dayToDate(P.lastDay),
    streak: P.streak,
    msgs: { lines: reminderLines(), streak: streakLine('{n}') },
    updated_at: new Date().toISOString(),
  }
}

async function save(sub: PushSubscription): Promise<boolean> {
  const sb = supabase()
  if (!sb || !account.user) return false
  const { error } = await sb.from(TABLE).upsert(row(sub, account.user.id), { onConflict: 'user_id,endpoint' })
  return !error
}

async function forget(sub: PushSubscription | null) {
  const sb = supabase()
  if (sub && sb && account.user) await sb.from(TABLE).delete().eq('user_id', account.user.id).eq('endpoint', sub.endpoint)
  await sub?.unsubscribe().catch(() => false)
}

/** Turn the web reminder on or off (from the settings switch). */
export async function setWebReminder(on: boolean): Promise<void> {
  reminderNote.value = ''
  webReminderBusy.value = true
  try {
    if (!on) {
      reminder.on = false
      await forget(await currentSubscription(false).catch(() => null))
      return
    }
    if (webReminder.value !== 'ready') return
    const asked = await Notification.requestPermission()
    permission.value = asked
    if (asked !== 'granted') return // 'denied' shows its own hint on the settings screen
    const sub = await currentSubscription(true)
    if (!sub || !(await save(sub))) {
      reminderNote.value = t('Could not turn on reminders. Check your connection, reload the page and try again.')
      return
    }
    reminder.on = true
  } catch {
    reminderNote.value = t('Could not turn on reminders. Check your connection, reload the page and try again.')
  } finally {
    webReminderBusy.value = false
  }
}

let timer: ReturnType<typeof setTimeout> | undefined
/** Re-save this browser's row (new time, language, practice day…), at most once every few seconds. */
function resave(delay = 3000) {
  clearTimeout(timer)
  timer = setTimeout(async () => {
    if (!reminder.on || !account.user) return
    try {
      permission.value = permissionNow()
      if (permission.value !== 'granted') {
        reminder.on = false // blocked in the browser settings since: show it off
        return
      }
      const sub = await currentSubscription(true) // the browser may have dropped it: subscribe again quietly
      if (sub) await save(sub)
    } catch {
      /* offline: the next change or start tries again */
    }
  }, delay)
}

let started = false
/** Web only: keep this browser's reminder up to date. Called once at start (main.ts). */
export function startWebReminders() {
  if (started || isNative || isDesktopApp || !VAPID || !account.enabled || !pushApi()) return
  started = true
  // Signing out must not leave the next person on this device with the last one's reminders.
  beforeSignOut(async () => {
    if (!reminder.on) return
    reminder.on = false
    await forget(await currentSubscription(false).catch(() => null))
  })
  // A finished lesson (lastDay, streak), a new time or language, or another account: save again.
  watch(() => [reminder.time, P.settings.lang, P.lastDay, P.streak, account.user?.id], () => resave())
  void accountReady().then(() => resave(5000))
}
