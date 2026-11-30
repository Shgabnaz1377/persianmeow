/**
 * Pure date logic for the daily reminder (no Capacitor, no storage), so it can be unit tested.
 * Reminder preferences are per device: they live in their own storage key, never in the synced progress.
 */

export interface ReminderPrefs {
  on: boolean
  /** Local time of day, 'HH:MM' (24-hour), as an <input type="time"> gives it. */
  time: string
}

export const DEFAULT_REMINDER_TIME = '19:00'
export const defaultReminderPrefs = (): ReminderPrefs => ({ on: false, time: DEFAULT_REMINDER_TIME })

/** 'HH:MM' → hour and minute, or null when it is not a real time of day. */
export function parseTime(s: unknown): { hour: number; minute: number } | null {
  const m = typeof s === 'string' ? /^(\d{1,2}):(\d{2})$/.exec(s.trim()) : null
  if (!m) return null
  const hour = Number(m[1])
  const minute = Number(m[2])
  return hour < 24 && minute < 60 ? { hour, minute } : null
}

/** Saved JSON → preferences, falling back to the defaults for anything missing or malformed. */
export function parseReminderPrefs(raw: string | null): ReminderPrefs {
  const base = defaultReminderPrefs()
  if (!raw) return base
  try {
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return base
    const t = parseTime(data.time)
    const pad = (n: number) => String(n).padStart(2, '0')
    return { on: data.on === true, time: t ? `${pad(t.hour)}:${pad(t.minute)}` : base.time }
  } catch {
    return base
  }
}

/**
 * When the next reminder should fire: today at the chosen time if that is still ahead and the
 * learner has not practised yet today, otherwise tomorrow at that time.
 */
export function nextReminder(now: Date, time: string, doneToday: boolean): Date {
  const { hour, minute } = parseTime(time) ?? parseTime(DEFAULT_REMINDER_TIME)!
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0)
  if (doneToday || at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1)
  return at
}

/**
 * The next `count` reminders, one per day at the chosen local time (calendar days, so a
 * daylight-saving change keeps the clock time). Starts from nextReminder().
 */
export function reminderDates(now: Date, time: string, doneToday: boolean, count: number): Date[] {
  const first = nextReminder(now, time, doneToday)
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(first)
    d.setDate(first.getDate() + i)
    return d
  })
}
