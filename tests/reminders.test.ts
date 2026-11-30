import { describe, expect, it } from 'vitest'
import { DEFAULT_REMINDER_TIME, nextReminder, parseReminderPrefs, parseTime, reminderDates } from '@/lib/reminderTime.ts'

// Local times, like the phone's clock.
const at = (y: number, mo: number, d: number, h: number, mi = 0) => new Date(y, mo - 1, d, h, mi, 0, 0)

describe('next daily reminder', () => {
  it('fires later today when the time is still ahead and nothing was practised', () => {
    expect(nextReminder(at(2026, 11, 30, 9, 15), '19:00', false)).toEqual(at(2026, 11, 30, 19))
  })
  it('skips today once the learner has practised', () => {
    expect(nextReminder(at(2026, 11, 30, 9, 15), '19:00', true)).toEqual(at(2026, 12, 1, 19))
  })
  it('moves to tomorrow when today\'s time has passed (or is right now)', () => {
    expect(nextReminder(at(2026, 11, 30, 21), '19:00', false)).toEqual(at(2026, 12, 1, 19))
    expect(nextReminder(at(2026, 11, 30, 19), '19:00', false)).toEqual(at(2026, 12, 1, 19))
  })
  it('crosses month and year ends', () => {
    expect(nextReminder(at(2026, 12, 31, 20), '07:30', true)).toEqual(at(2027, 1, 1, 7, 30))
  })
  it('falls back to the default time for a broken one', () => {
    expect(nextReminder(at(2026, 11, 30, 8), 'soon', false)).toEqual(at(2026, 11, 30, 19))
  })
  it('lists one reminder per day at the same clock time', () => {
    const ds = reminderDates(at(2026, 11, 30, 20), '08:05', false, 3)
    expect(ds).toEqual([at(2026, 12, 1, 8, 5), at(2026, 12, 2, 8, 5), at(2026, 12, 3, 8, 5)])
  })
})

describe('reminder preferences', () => {
  it('parses times of day and rejects others', () => {
    expect(parseTime('07:05')).toEqual({ hour: 7, minute: 5 })
    expect(parseTime('23:59')).toEqual({ hour: 23, minute: 59 })
    expect(parseTime('24:00')).toBeNull()
    expect(parseTime('12:60')).toBeNull()
    expect(parseTime('')).toBeNull()
    expect(parseTime(undefined)).toBeNull()
  })
  it('defaults to off at 19:00 and survives malformed saves', () => {
    expect(parseReminderPrefs(null)).toEqual({ on: false, time: DEFAULT_REMINDER_TIME })
    expect(parseReminderPrefs('not json')).toEqual({ on: false, time: '19:00' })
    expect(parseReminderPrefs('{"on":true,"time":"8:30"}')).toEqual({ on: true, time: '08:30' })
    expect(parseReminderPrefs('{"on":"yes","time":"99:99"}')).toEqual({ on: false, time: '19:00' })
  })
})
