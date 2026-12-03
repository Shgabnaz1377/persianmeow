import { reactive, watch } from 'vue'
import { account, supabase } from './account.ts'
import { missing, weekStart } from './league.ts'
import { today } from './store.ts'
import { dayNumber } from './srs.ts'
import { CODE_ALPHABET } from './friends.ts'
import { LEVELS, lessonsOf, unitById, wordByKey } from '@/content/course.ts'
import type { Level } from '@/content/types.ts'
import { APP } from '@/app.ts'
import { t } from '@/i18n/index.ts'

/**
 * Classes: anyone with a saved account can teach. A teacher starts a class and shares its join code / link
 * (#/join/<code>); students with a saved account join it. The teacher sees each student's progress on the class
 * page and sets homework (units or single lessons, with an optional due date); students see it on their home page.
 * Server side: supabase/schema.sql (classes, class_members, homework, create_class(), join_class(),
 * class_progress()…). Until that SQL has run every call fails quietly and nothing about classes is shown.
 */

/** Class codes: 6 characters without look-alikes (the friend code alphabet). */
export const CLASS_CODE_LEN = 6

/** A class code from whatever was typed or pasted: the code (any case, spaces, a dash) or a whole join link. */
export function parseClassCode(input: string): string | null {
  let s = (input ?? '').trim()
  const link = s.match(/join\/([^/?#\s]+)/i)
  if (link) {
    try { s = decodeURIComponent(link[1]) } catch { return null }
  }
  s = s.toUpperCase().replace(/[\s-]/g, '')
  if (s.length !== CLASS_CODE_LEN) return null
  return [...s].every((c) => CODE_ALPHABET.includes(c)) ? s : null
}

/** The join link for a class code. */
export const joinLink = (code: string, base = APP.webUrl) => `${base.replace(/[#/]+$/, '')}/#/join/${code}`

/* ---------- Homework items ---------- */

/** A homework item is a unit id ('a1-greetings': every lesson it needs) or one lesson key ('a1-greetings/words-1'). */
export interface HomeworkItem { item: string; label: string; unitId: string; done: boolean }

/** The items this app knows, with a label and whether `done` (a learner's finished lessons) covers them. */
export function homeworkItems(items: unknown, done: Record<string, unknown>): HomeworkItem[] {
  if (!Array.isArray(items)) return []
  const out: HomeworkItem[] = []
  for (const item of items) {
    if (typeof item !== 'string') continue
    const [unitId, kind] = item.split('/')
    const unit = unitById.get(unitId)
    if (!unit) continue // another app's unit, or one that no longer exists
    if (kind === undefined) {
      out.push({ item, unitId, label: unit.title, done: lessonsOf(unit).every((l) => l.extra || !!done[l.key]) })
    } else {
      const lesson = lessonsOf(unit).find((l) => l.key === item)
      if (!lesson) continue
      out.push({ item, unitId, label: `${unit.title} · ${lesson.name}`, done: !!done[item] })
    }
  }
  return out
}

/** How much of a homework list is finished. */
export function homeworkProgress(items: unknown, done: Record<string, unknown>) {
  const list = homeworkItems(items, done)
  const finished = list.filter((i) => i.done).length
  return { list, done: finished, total: list.length, complete: list.length > 0 && finished === list.length }
}

/* ---------- Class page numbers ---------- */

export interface LevelSummary { level: Level; units: number; unitsDone: number; lessons: number; lessonsDone: number }

/** Units and lessons finished per level, from a learner's finished lessons. */
export function levelSummary(done: Record<string, unknown>): LevelSummary[] {
  return LEVELS.map((lv) => {
    let lessons = 0
    let lessonsDone = 0
    let unitsDone = 0
    for (const u of lv.units) {
      const ls = lessonsOf(u)
      lessons += ls.filter((l) => !l.extra).length
      lessonsDone += ls.filter((l) => !!done[l.key]).length
      if (ls.every((l) => l.extra || !!done[l.key])) unitsDone++
    }
    return { level: lv.level, units: lv.units.length, unitsDone, lessons, lessonsDone }
  })
}

/** Most-missed words as the teacher reads them: the word and its meaning, not the review key. */
export function weakWords(weak: unknown): { fa: string; en: string; missed: number }[] {
  if (!Array.isArray(weak)) return []
  return weak.flatMap((w) => {
    const ref = w && typeof w.key === 'string' ? wordByKey.get(w.key) : undefined
    return ref ? [{ fa: ref.word.fa, en: ref.word.en, missed: Number(w.missed) || 0 }] : []
  })
}

/* ---------- Server ---------- */

export interface TeacherClass { id: string; name: string; code: string; app: string; archived: boolean; created_at: string; students: number }
export interface StudentClass { class_id: string; class_name: string; teacher_name: string; joined_at: string }
export interface Homework { id: number; class_id: string; class_name?: string; teacher_name?: string; items: unknown; due: string | null; created_at: string }
export interface StudentRow {
  user_id: string; name: string; joined_at: string; last_seen: string | null; last_day: number; streak: number
  week_xp: number; xp: number; done: Record<string, unknown>; passed: Record<string, unknown>; learned: number; weak: unknown
}
export interface ClassPreview { class_name: string; teacher_name: string; member: boolean; mine: boolean }

export const classes = reactive({
  /** null until we know; false when the server has no classes yet (SQL not run): everything about classes stays hidden. */
  available: null as boolean | null,
  /** The signed-in learner's classes and homework as a student. */
  mine: [] as StudentClass[],
  homework: [] as Homework[],
  loaded: false,
})

type SbError = { code?: string; message?: string }
const notSignedIn = () => t('You are not signed in.')
/** A short message for a failed call (and remembers when the server has no classes). */
function failed(e: SbError): string {
  if (missing(e)) { classes.available = false; return t('Classes are not open yet.') }
  if (e.code === '42501' && /saved account/i.test(e.message ?? '')) return t('Save your progress with an email or Google first.')
  if (e.code === '42501') return t('You cannot do this.')
  if (e.code === '54000' && /full/i.test(e.message ?? '')) return t('This class is full.')
  if (e.code === '54000') return t('You have too many classes. Archive or leave one first.')
  if (e.code === '22023' && /own class/i.test(e.message ?? '')) return t('This is your own class.')
  if (e.code === '22023') return t('Give the class a name of up to 60 characters.')
  if (e.code === 'P0002') return t('No class has this code. Ask your teacher for the link again.')
  return t('Classes could not be loaded. Try again later.')
}

/** The signed-in learner's classes and homework (as a student). */
export async function loadMyClasses(): Promise<void> {
  const sb = supabase()
  if (!sb || !account.user || account.user.anon || classes.available === false) return
  const [c, h] = await Promise.all([sb.rpc('student_classes', { app: APP.id }), sb.rpc('student_homework', { app: APP.id })])
  const err = c.error ?? h.error
  if (err) { failed(err); return }
  classes.available = true
  classes.mine = (c.data ?? []) as StudentClass[]
  classes.homework = (h.data ?? []) as Homework[]
  classes.loaded = true
}

/** Homework worth showing on the home page: open (not finished) lists, and finished ones until their due date. */
export function homeworkToShow(list: Homework[], done: Record<string, unknown>, day = new Date().toISOString().slice(0, 10)) {
  return list
    .map((h) => ({ h, p: homeworkProgress(h.items, done) }))
    .filter(({ h, p }) => p.total > 0 && (!p.complete || (h.due !== null && h.due >= day)))
}

export async function teacherClasses(): Promise<{ list: TeacherClass[]; error?: string }> {
  const sb = supabase()
  if (!sb || !account.user) return { list: [], error: notSignedIn() }
  const { data, error } = await sb.rpc('teacher_classes')
  if (error) return { list: [], error: failed(error) }
  classes.available = true
  return { list: (data ?? []) as TeacherClass[] }
}

export async function createClass(name: string): Promise<{ id?: string; code?: string; error?: string }> {
  const sb = supabase()
  if (!sb || !account.user) return { error: notSignedIn() }
  const clean = name.trim()
  if (!clean || clean.length > 60) return { error: t('Give the class a name of up to 60 characters.') }
  const { data, error } = await sb.rpc('create_class', { name: clean, app: APP.id })
  if (error) return { error: failed(error) }
  const row = (data as { id: string; code: string }[] | null)?.[0]
  return row ? { id: row.id, code: row.code } : { error: t('Classes could not be loaded. Try again later.') }
}

/** Archive (or bring back) a class: archived classes take no new students and their homework leaves students' home pages. */
export async function setArchived(id: string, archived: boolean): Promise<string | null> {
  const sb = supabase()
  if (!sb || !account.user) return notSignedIn()
  const { error } = await sb.from('classes').update({ archived }).eq('id', id)
  return error ? failed(error) : null
}

export async function classProgress(id: string): Promise<{ rows: StudentRow[]; error?: string }> {
  const sb = supabase()
  if (!sb || !account.user) return { rows: [], error: notSignedIn() }
  const { data, error } = await sb.rpc('class_progress', { cid: id, week: weekStart(), today: today() })
  if (error) return { rows: [], error: failed(error) }
  return { rows: (data ?? []) as StudentRow[] }
}

export async function classHomework(id: string): Promise<{ list: Homework[]; error?: string }> {
  const sb = supabase()
  if (!sb || !account.user) return { list: [], error: notSignedIn() }
  const { data, error } = await sb.from('homework').select('id, class_id, items, due, created_at').eq('class_id', id).order('created_at', { ascending: false })
  if (error) return { list: [], error: failed(error) }
  return { list: (data ?? []) as Homework[] }
}

export async function addHomework(classId: string, items: string[], due: string | null): Promise<string | null> {
  const sb = supabase()
  if (!sb || !account.user) return notSignedIn()
  if (!items.length) return t('Pick at least one unit or lesson.')
  if (items.length > 40) return t('Pick at most 40 units or lessons.')
  const { error } = await sb.from('homework').insert({ class_id: classId, items, due: due || null })
  return error ? failed(error) : null
}

export async function deleteHomework(id: number): Promise<string | null> {
  const sb = supabase()
  if (!sb || !account.user) return notSignedIn()
  const { error } = await sb.from('homework').delete().eq('id', id)
  return error ? failed(error) : null
}

/** The teacher takes a student out of a class (or a student leaves: userId = their own id). */
export async function removeMember(classId: string, userId: string): Promise<string | null> {
  const sb = supabase()
  if (!sb || !account.user) return notSignedIn()
  const { error } = await sb.from('class_members').delete().eq('class_id', classId).eq('user_id', userId)
  if (error) return failed(error)
  if (userId === account.user.id) {
    classes.mine = classes.mine.filter((c) => c.class_id !== classId)
    classes.homework = classes.homework.filter((h) => h.class_id !== classId)
  }
  return null
}
export const leaveClass = (classId: string) => (account.user ? removeMember(classId, account.user.id) : Promise.resolve(notSignedIn()))

/* ---------- Joining ---------- */

/** What the join page shows. */
export type JoinState =
  | 'off' | 'bad-code' | 'checking' | 'signed-out' | 'guest' | 'ready' | 'member' | 'own' | 'none' | 'unavailable' | 'error' | 'joined'
/** What looking up a code gave: a preview, null (no open class has it), or why it could not be looked up. */
export type Lookup = ClassPreview | null | 'checking' | 'unavailable' | 'error'

/** The join page's state from what we know so far, in order: accounts, the code, the sign-in, then the class. */
export function joinState(
  a: { enabled: boolean; ready: boolean; user: { anon: boolean } | null },
  code: string | null, look: Lookup, joined: boolean,
): JoinState {
  if (!a.enabled) return 'off'
  if (!code) return 'bad-code'
  if (!a.ready) return 'checking'
  if (!a.user) return 'signed-out'
  if (a.user.anon) return 'guest'
  if (joined) return 'joined'
  if (look === 'checking' || look === 'unavailable' || look === 'error') return look
  if (!look) return 'none'
  if (look.mine) return 'own'
  return look.member ? 'member' : 'ready'
}

export async function previewClass(code: string): Promise<Lookup> {
  const sb = supabase()
  if (!sb || !account.user) return 'error'
  const { data, error } = await sb.rpc('class_preview', { code, app: APP.id })
  if (error) return missing(error) ? 'unavailable' : 'error'
  const row = (data as ClassPreview[] | null)?.[0]
  return row ? { class_name: row.class_name, teacher_name: row.teacher_name ?? '', member: !!row.member, mine: !!row.mine } : null
}

export async function joinClass(code: string): Promise<{ error?: string }> {
  const sb = supabase()
  if (!sb || !account.user) return { error: notSignedIn() }
  const { error } = await sb.rpc('join_class', { code, app: APP.id })
  if (error) return { error: failed(error) }
  void loadMyClasses()
  return {}
}

/** A teacher's or student's display name, or a stand-in when they gave none. */
export const teacherName = (name: string | null | undefined) => (name ?? '').trim() || t('your teacher')

let started = false
/** Load the learner's classes when they sign in; forget them when they sign out or another learner signs in. */
export function initClasses() {
  if (started || !account.enabled) return
  started = true
  watch(() => [account.user?.id, account.user?.anon] as const, ([id, anon]) => {
    Object.assign(classes, { available: null, mine: [], homework: [], loaded: false })
    if (id && !anon) void loadMyClasses()
  }, { immediate: true })
}

/** How many days ago a student was last active (a lesson finished, or the app opened while signed in); null = never. */
export function daysSinceActive(row: { last_day: number; last_seen: string | null }, todayN: number): number | null {
  const seen = row.last_seen ? Date.parse(row.last_seen) : NaN
  const seenDay = Number.isFinite(seen) ? dayNumber(new Date(seen)) : 0
  const last = Math.max(row.last_day || 0, seenDay)
  return last > 0 ? Math.max(0, todayN - last) : null
}

/** "today", "yesterday", "3 days ago", "never". */
export function activeLabel(days: number | null): string {
  if (days === null) return t('never')
  if (days === 0) return t('today')
  if (days === 1) return t('yesterday')
  return t('{n} days ago', { n: days })
}
