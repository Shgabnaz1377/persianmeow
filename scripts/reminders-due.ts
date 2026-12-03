/**
 * Who gets a web reminder now: the pure part of scripts/send-reminders.mjs (no network, no keys), unit tested
 * in tests/pushReminders.test.ts. Plain, erasable TypeScript so Node runs it as it is.
 *
 * A row of public.push_subs is one browser (or iPhone home-screen app) of one learner. It is due when, in the
 * learner's own time zone, today's reminder time has passed (at most WINDOW_MINUTES ago, so a late or skipped
 * GitHub cron run still sends it once, but nobody gets yesterday's reminder at 3 a.m.), they have not practised
 * today, and they were not already reminded today.
 */

export interface PushSub {
  user_id: string
  endpoint: string
  keys: { p256dh: string; auth: string }
  /** 'HH:MM', the learner's local reminder time. */
  time: string
  /** IANA time zone, e.g. 'Europe/Rome'. */
  tz: string
  lang?: string | null
  app?: string | null
  /** Local date 'YYYY-MM-DD' of the last finished lesson, or null. */
  last_practice_day: string | null
  /** Local date 'YYYY-MM-DD' of the last reminder sent, or null. */
  last_sent_day: string | null
  streak?: number | null
  /** Localized lines written by the app: { lines: [[title, body], ...], streak: [title, body with {n}] }. */
  msgs?: { lines?: unknown; streak?: unknown } | null
  updated_at?: string | null
}

export interface Due {
  sub: PushSub
  /** The learner's local date today, stored as last_sent_day once sent. */
  day: string
  title: string
  body: string
}

/** GitHub runs the cron every 15 minutes at best, often later: a reminder may go out up to 3 hours late. */
export const WINDOW_MINUTES = 180

/** Date ('YYYY-MM-DD') and minutes since midnight at `now` in time zone `tz`, or null for an unknown zone. */
export function localClock(now: Date, tz: string): { day: string; minutes: number } | null {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now)
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
    const hour = Number(get('hour')) % 24
    return { day: `${get('year')}-${get('month')}-${get('day')}`, minutes: hour * 60 + Number(get('minute')) }
  } catch {
    return null
  }
}

/** 'HH:MM' → minutes since midnight, or null. */
export function minutesOf(time: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(time ?? '').trim())
  if (!m) return null
  const h = Number(m[1])
  const mi = Number(m[2])
  return h < 24 && mi < 60 ? h * 60 + mi : null
}

/** Days since 1970-01-01 for a 'YYYY-MM-DD' date (the same day numbers the app uses). */
export function dayIndex(day: string): number {
  const [y, m, d] = day.split('-').map(Number)
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000)
}

const isPair = (x: unknown): x is [string, string] =>
  Array.isArray(x) && x.length === 2 && typeof x[0] === 'string' && typeof x[1] === 'string' && !!x[0].trim()

/** The day's text: the streak line while a streak can still be saved, otherwise one rotating line per day. */
export function messageFor(sub: PushSub, day: string): { title: string; body: string } {
  const msgs = sub.msgs ?? {}
  const lines = Array.isArray(msgs.lines) ? (msgs.lines as unknown[]).filter(isPair) : []
  const streakLine = isPair(msgs.streak) ? msgs.streak : null
  const n = Number(sub.streak ?? 0)
  const alive = !!sub.last_practice_day && dayIndex(day) - dayIndex(sub.last_practice_day) === 1
  if (streakLine && n > 0 && alive) {
    const fill = (s: string) => s.replace(/\{n\}/g, String(n))
    return { title: fill(streakLine[0]), body: fill(streakLine[1]) }
  }
  if (lines.length) {
    const [title, body] = lines[dayIndex(day) % lines.length]
    return { title, body }
  }
  return { title: sub.app === 'begociao' ? 'Bego Ciao' : 'PersianMeow', body: '⏰' }
}

/** Is this one subscription due at `now`? Returns its local day when it is. */
export function dueDay(sub: PushSub, now: Date): string | null {
  const at = minutesOf(sub.time)
  const clock = sub.tz ? localClock(now, sub.tz) : null
  if (at === null || !clock) return null
  const since = clock.minutes - at
  if (since < 0 || since >= WINDOW_MINUTES) return null
  if (sub.last_practice_day === clock.day) return null
  if (sub.last_sent_day === clock.day) return null
  return clock.day
}

/**
 * Everyone due now. One browser can hold rows for two accounts (someone signed out and another signed in):
 * only the most recently updated row per endpoint counts, so nobody gets two reminders.
 */
export function selectDue(subs: PushSub[], now: Date): Due[] {
  const latest = new Map<string, PushSub>()
  for (const s of subs) {
    const prev = latest.get(s.endpoint)
    if (!prev || String(s.updated_at ?? '') > String(prev.updated_at ?? '')) latest.set(s.endpoint, s)
  }
  const out: Due[] = []
  for (const sub of latest.values()) {
    const day = dueDay(sub, now)
    if (day) out.push({ sub, day, ...messageFor(sub, day) })
  }
  return out
}
