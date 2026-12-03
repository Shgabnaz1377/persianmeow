import { reactive, ref, watch } from 'vue'
import { LocalNotifications } from '@capacitor/local-notifications'
import { isNative } from './platform.ts'
import { P, streakActiveToday } from './store.ts'
import { dayNumber } from './srs.ts'
import { parseReminderPrefs, reminderDates } from './reminderTime.ts'
import { t } from '@/i18n/index.ts'
import { APP } from '@/app.ts'

/**
 * Daily reminder, scheduled on the device only (local notifications: no server, no push, nothing leaves the phone).
 * Instead of one repeating notification, the next DAYS days are scheduled one by one: that lets today's reminder
 * be skipped once the learner has practised, and lets Pishi say something different each day. Every app start,
 * resume and finished lesson reschedules them, so they keep rolling forward; after DAYS days without opening the
 * app they stop on their own instead of nagging forever.
 */
const KEY = `${APP.storage}:reminder`
const DAYS = 14
const FIRST_ID = 7100
const IDS = Array.from({ length: DAYS }, (_, i) => FIRST_ID + i)

function load() {
  try {
    return parseReminderPrefs(localStorage.getItem(KEY))
  } catch {
    return parseReminderPrefs(null)
  }
}

/** This device's reminder preferences (kept out of the synced progress: each phone has its own). */
export const reminder = reactive(load())
/** A message for the settings screen, e.g. when notifications are blocked. */
export const reminderNote = ref('')

watch(reminder, () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(reminder))
  } catch {
    /* private mode or storage full: the preference lasts for this visit */
  }
}, { deep: true })

/**
 * The rotating lines: [title, body]. The day number picks one, so a reschedule keeps the same line for a day.
 * In PersianMeow the reminder comes from Khorshid, the cast's coach; Bego Ciao keeps Pishi.
 */
export const reminderLines = (): [string, string][] => APP.id === 'persianmeow' ? [
  [t('Khorshid: time for Persian'), t('I watch your progress every single day. Five minutes today?')],
  [t('Khorshid: your daily check-in'), t('A few words today, and they stay with you tomorrow.')],
  [t('Khorshid: ready?'), t('Your review words are waiting. One short lesson, and you are done.')],
  [t('Khorshid misses you'), t('Come back for a quick lesson. Pishi says hi too.')],
  [t('Khorshid: âfarin so far!'), t('Keep going: a small lesson every day beats a long one once a week.')],
] : [
  [t('Time for a lesson'), t('Pishi is waiting with a short lesson. Five minutes is enough.')],
  [t('Meow?'), t('Pishi has sat by your phone all day. One lesson, then a nap.')],
  [t('Your daily practice'), t('A few words today, and they stay with you tomorrow.')],
  [t('Pishi misses you'), t('Come back for a quick lesson. Pishi promises not to sit on the keyboard.')],
  [t('Ready for some words?'), t('Your review words are waiting. Pishi already warmed them up.')],
]

/** The line for a reminder that can still save an n-day streak (n may be the '{n}' placeholder, for web reminders). */
export const streakLine = (n: number | string): [string, string] =>
  [t('Keep your {n}-day streak', { n }), APP.id === 'persianmeow' ? t('Khorshid is watching: one short lesson keeps it going.') : t('Pishi is waiting: one short lesson keeps it going.')]

/** The notifications to schedule from now on. Only the first mentions the streak: it is the one that can still save it. */
export function reminderNotifications(now = new Date()) {
  const all = reminderLines()
  return reminderDates(now, reminder.time, streakActiveToday(), DAYS).map((at, i) => {
    const [title, body] = i === 0 && P.streak > 0
      ? streakLine(P.streak)
      : all[dayNumber(at) % all.length]
    return { id: IDS[i], title, body, schedule: { at, allowWhileIdle: true }, isExactNotification: false }
  })
}

async function reschedule() {
  try {
    await LocalNotifications.cancel({ notifications: IDS.map((id) => ({ id })) })
    if (!reminder.on) return
    if ((await LocalNotifications.checkPermissions()).display !== 'granted') return
    await LocalNotifications.schedule({ notifications: reminderNotifications() })
  } catch {
    /* notifications blocked or unavailable: nothing to do until the next sync */
  }
}

let running: Promise<void> | null = null
let again = false
/** Cancel and reschedule this device's reminders. Calls made while one runs fold into one more pass. */
export function syncReminder(): Promise<void> {
  if (!isNative) return Promise.resolve()
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    do {
      again = false
      await reschedule()
    } while (again)
  })().finally(() => { running = null })
  return running
}

/** Turn the reminder on or off. Turning it on asks for notification permission first. */
export async function setReminder(on: boolean) {
  reminderNote.value = ''
  if (on && isNative) {
    try {
      let perm = await LocalNotifications.checkPermissions()
      if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions()
      if (perm.display !== 'granted') {
        reminder.on = false
        reminderNote.value = t('Notifications are off for {app}. Allow them in your phone settings, then try again.', { app: APP.fullName })
        return
      }
    } catch {
      reminder.on = false
      return
    }
  }
  reminder.on = on && isNative
}

if (isNative) {
  // Time, language (the text), today's practice (skip today) and the streak all change what is scheduled.
  watch(() => [reminder.on, reminder.time, P.settings.lang, P.lastDay, P.streak], () => void syncReminder())
}
