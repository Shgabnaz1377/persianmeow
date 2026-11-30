import { computed, reactive, watch } from 'vue'
import { account, supabase } from './account.ts'
import { P } from './store.ts'
import { dayNumber } from './srs.ts'
import { t } from '@/i18n/index.ts'

/**
 * The weekly league: an opt-in leaderboard of signed-in learners, by XP earned this week (Monday to Sunday).
 * Members choose a nickname; only the nickname and the weekly XP are shown to other members
 * (supabase/schema.sql: profiles.league / nickname / week_start / week_xp, and league_board()).
 * Until that SQL has been run, every call fails quietly and the page says the league opens soon.
 */

/** Day number (days since 1970, local) of the Monday that starts the week of `day`. Day 0 was a Thursday. */
export const weekStart = (day = dayNumber()) => day - ((day + 3) % 7)

/** XP earned in the week starting on `start` (seven days from Monday). */
export function weekXp(days: Record<number, number>, start = weekStart()): number {
  let sum = 0
  for (let d = start; d < start + 7; d++) sum += days[d] ?? 0
  return sum
}

/** Days left in the week of `day`, today included: 7 on Monday, 1 on Sunday. */
export const daysLeft = (day = dayNumber()) => weekStart(day) + 7 - day

export const NICK_MIN = 2
export const NICK_MAX = 20
/** A nickname as it will be saved: trimmed, inner spaces collapsed. */
export const cleanNickname = (s: string) => s.trim().replace(/\s+/g, ' ')
export const nicknameOk = (s: string) => { const n = cleanNickname(s).length; return n >= NICK_MIN && n <= NICK_MAX }

export interface BoardRow { nickname: string; week_xp: number; me: boolean }

export const league = reactive({
  /** We have read this learner's league settings (or found out the league is not there yet). */
  loaded: false,
  /** False until the league SQL has been run on the server. */
  available: true,
  joined: false,
  nickname: '',
  board: [] as BoardRow[],
  boardLoaded: false,
  error: '',
})

/** This week's XP on this device (it follows the synced progress). */
export const myWeekXp = computed(() => weekXp(P.days))

/** The server does not know the league columns or function yet (SQL not run). */
const missing = (e: { code?: string; message?: string }) =>
  e.code === '42703' || e.code === '42883' || /^PGRST(20[0-4]|116)$/.test(e.code ?? '') || /column|function|schema cache/i.test(e.message ?? '')

function failed(e: { code?: string; message?: string }) {
  if (missing(e)) league.available = false
  else league.error = e.message ?? ''
}

function reset() {
  Object.assign(league, { loaded: false, available: true, joined: false, nickname: '', board: [], boardLoaded: false, error: '' })
  lastPushed = ''
}

let pushTimer: ReturnType<typeof setTimeout> | undefined
let lastPushed = ''

/** Read whether this learner is in the league, and under which nickname. */
async function load() {
  const sb = supabase()
  if (!sb || !account.user) return
  const { data, error } = await sb.from('profiles').select('league, nickname').eq('id', account.user.id).maybeSingle()
  if (error) failed(error)
  else { league.joined = !!data?.league; league.nickname = data?.nickname ?? '' }
  league.loaded = true
  if (league.joined) await pushNow()
}

/** Save this week's XP to the learner's own profile (only when it changed). */
async function pushNow() {
  clearTimeout(pushTimer)
  const sb = supabase()
  if (!sb || !account.user || !league.joined || !league.available) return
  const row = { week_start: weekStart(), week_xp: myWeekXp.value }
  const key = `${account.user.id}:${row.week_start}:${row.week_xp}`
  if (key === lastPushed) return
  const { error } = await sb.from('profiles').update(row).eq('id', account.user.id)
  if (error) return failed(error)
  lastPushed = key
}

/** Fetch this week's board (members only see it once they have joined). */
export async function refreshBoard() {
  const sb = supabase()
  if (!sb || !account.user || !league.joined || !league.available) return
  await pushNow()
  const { data, error } = await sb.rpc('league_board', { week: weekStart() })
  if (error) return failed(error)
  league.board = (data ?? []) as BoardRow[]
  league.boardLoaded = true
  league.error = ''
}

/** Join the league under a nickname. Returns an error message, or null. */
export async function joinLeague(nickname: string): Promise<string | null> {
  const sb = supabase()
  if (!sb || !account.user) return t('You are not signed in.')
  const nick = cleanNickname(nickname)
  if (!nicknameOk(nick)) return t('Choose a nickname of 2 to 20 characters.')
  const { error } = await sb.from('profiles')
    .update({ league: true, nickname: nick, week_start: weekStart(), week_xp: myWeekXp.value })
    .eq('id', account.user.id)
  if (error?.code === '23514') return t('Choose a nickname of 2 to 20 characters.')
  if (error) { failed(error); return league.available ? error.message : null }
  league.joined = true
  league.nickname = nick
  lastPushed = ''
  await refreshBoard()
  return null
}

/** Leave the league: the nickname and weekly XP are cleared, so nothing is shown to anyone any more. */
export async function leaveLeague(): Promise<string | null> {
  const sb = supabase()
  if (!sb || !account.user) return t('You are not signed in.')
  const { error } = await sb.from('profiles')
    .update({ league: false, nickname: null, week_start: null, week_xp: 0 })
    .eq('id', account.user.id)
  if (error) { failed(error); return error.message }
  league.joined = false
  league.nickname = ''
  league.board = []
  league.boardLoaded = false
  return null
}

let started = false
/** Follow the signed-in learner: load their league settings, and keep their weekly XP up to date (debounced). */
export function initLeague() {
  if (started || !account.enabled) return
  started = true
  watch(() => account.user?.id, (id) => { reset(); if (id) void load() }, { immediate: true })
  // Lessons, reviews and syncs all end up in P.days; push a few seconds after the weekly total settles.
  watch([myWeekXp, () => account.lastSync], () => {
    if (!league.joined) return
    clearTimeout(pushTimer)
    pushTimer = setTimeout(() => void pushNow(), 3000)
  })
}
