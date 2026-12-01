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

/**
 * League tiers, lowest first. Each week members race on a board of about BOARD_SIZE learners of their tier;
 * when the week is over the top PROMOTE move up a tier and the bottom DEMOTE move down (none below the first).
 * The server settles the weeks (league_roll() in supabase/schema.sql, which mirrors zoneSizes/zoneOf below).
 */
export const TIER_COUNT = 6
export const TOP_TIER = TIER_COUNT - 1
export const BOARD_SIZE = 30
export const PROMOTE = 7
export const DEMOTE = 5
/** The tier names, in the learner's language (Bronze … Lapis). */
export const tierNames = () => [t('Bronze'), t('Silver'), t('Gold'), t('Saffron'), t('Turquoise'), t('Lapis')]
export const tierName = (tier: number) => tierNames()[Math.min(TOP_TIER, Math.max(0, tier))]
/** A colour for each tier (badges and the board header). */
export const TIER_COLORS = ['#b0703c', '#8e9aa6', '#d4a514', '#e58a00', '#1fa59c', '#2a5ca8']

/** How many places move up and down on a board of n learners: 7 and 5 on a full board, fewer on a smaller one. */
export function zoneSizes(n: number): { up: number; down: number } {
  if (n <= 0) return { up: 0, down: 0 }
  let up = Math.min(PROMOTE, Math.round((n * PROMOTE) / BOARD_SIZE))
  if (n >= 2 && up === 0) up = 1
  const down = Math.max(0, Math.min(DEMOTE, Math.round((n * DEMOTE) / BOARD_SIZE), n - up))
  return { up, down }
}

export type Zone = 'up' | 'down' | 'stay'
/**
 * Where place `rank` (1 = most XP) on a board of n learners in `tier` ends the week. Moving up needs some XP
 * that week (pass xp = 1 to show the zone before the week is over); nobody leaves the top or bottom tier.
 */
export function zoneOf(rank: number, n: number, tier: number, xp = 1): Zone {
  const { up, down } = zoneSizes(n)
  if (rank <= up && tier < TOP_TIER && xp > 0) return 'up'
  if (rank > n - down && tier > 0) return 'down'
  return 'stay'
}

/** The tier after a week that ended in `zone`. */
export const nextTier = (tier: number, zone: Zone) => Math.min(TOP_TIER, Math.max(0, tier + (zone === 'up' ? 1 : zone === 'down' ? -1 : 0)))

/** Last finished week, as league_roll() reports it. */
export interface LastWeek { week: number; tier: number; rank: number; size: number; result: Zone }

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
  /** False when the server has no tiers yet (the tiers SQL not run): the league works as before, without tiers. */
  tiers: false,
  tier: 0,
  last: null as LastWeek | null,
})

/** This week's XP on this device (it follows the synced progress). */
export const myWeekXp = computed(() => weekXp(P.days))

/** The server does not know these columns or functions yet (SQL not run). */
export const missing = (e: { code?: string; message?: string }) =>
  e.code === '42703' || e.code === '42883' || /^PGRST(20[0-4]|116)$/.test(e.code ?? '') || /column|function|schema cache/i.test(e.message ?? '')

function failed(e: { code?: string; message?: string }) {
  if (missing(e)) league.available = false
  else league.error = e.message ?? ''
}

function reset() {
  Object.assign(league, { loaded: false, available: true, joined: false, nickname: '', board: [], boardLoaded: false, error: '', tiers: false, tier: 0, last: null })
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
  await roll()
  const { data, error } = await sb.rpc('league_board', { week: weekStart() })
  if (error) return failed(error)
  league.board = (data ?? []) as BoardRow[]
  league.boardLoaded = true
  league.error = ''
}

interface RollRow { tier: number; last_week: number | null; last_tier: number | null; last_rank: number | null; last_size: number | null; last_result: Zone | null }

/** Turn league_roll()'s row into the learner's tier and last week's result. */
export function readRoll(row: RollRow | undefined): { tier: number; last: LastWeek | null } {
  const tier = Math.min(TOP_TIER, Math.max(0, row?.tier ?? 0))
  const r = row?.last_result
  const last = row && row.last_week != null && row.last_rank && row.last_size && (r === 'up' || r === 'down' || r === 'stay')
    ? { week: row.last_week, tier: row.last_tier ?? tier, rank: row.last_rank, size: row.last_size, result: r }
    : null
  return { tier, last }
}

/**
 * Settle finished weeks and take this learner's place on a board of their tier (league_roll on the server).
 * Without the tiers SQL this fails quietly and the board stays the plain weekly league.
 */
async function roll() {
  const sb = supabase()
  if (!sb || !account.user || !league.joined) return
  const { data, error } = await sb.rpc('league_roll', { week: weekStart() })
  if (error) { league.tiers = false; return }
  const r = readRoll((data as RollRow[] | null)?.[0])
  league.tiers = true
  league.tier = r.tier
  league.last = r.last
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
