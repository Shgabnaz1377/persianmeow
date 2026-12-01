import { reactive, watch } from 'vue'
import { account, supabase } from './account.ts'
import { missing, weekStart } from './league.ts'
import { today } from './store.ts'
import { APP } from '@/app.ts'
import { t } from '@/i18n/index.ts'

/**
 * Friends: follow other learners by their friend code (an invite link), never by searching names or emails.
 * Following is one-way and private. The friends board shows, for people you follow who are in the league and
 * have not hidden themselves, only their nickname, weekly XP and streak (supabase/schema.sql: follows,
 * my_friend_code(), friend_preview(), follow_by_code(), unfollow(), friends_board()).
 * Until that SQL has been run every call fails quietly and nothing about friends is shown.
 */

/** Friend codes: 8 characters without look-alikes (no 0/O, 1/I/L), shown as ABCD-EFGH. */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const CODE_LEN = 8

/**
 * A friend code from whatever the learner pasted: the code (any case, with spaces or a dash) or a whole
 * invite link (…/#/friend/<code>). Null when it cannot be a code.
 */
export function parseFriendCode(input: string): string | null {
  let s = (input ?? '').trim()
  const link = s.match(/friend\/([^/?#\s]+)/i)
  if (link) {
    try { s = decodeURIComponent(link[1]) } catch { return null }
  }
  s = s.toUpperCase().replace(/[\s-]/g, '')
  if (s.length !== CODE_LEN) return null
  return [...s].every((c) => CODE_ALPHABET.includes(c)) ? s : null
}

/** ABCDEFGH → ABCD-EFGH, easier to read out. */
export const formatCode = (code: string) => (code.length === CODE_LEN ? `${code.slice(0, 4)}-${code.slice(4)}` : code)

/** The invite link for a code: opens the app on the follow page. */
export const inviteLink = (code: string, base = APP.webUrl) => `${base.replace(/[#/]+$/, '')}/#/friend/${code}`

export interface FriendRow { fid: number | null; nickname: string; week_xp: number; streak: number; me: boolean }
export interface Preview { nickname: string | null; following: boolean; mine: boolean }

export const friends = reactive({
  /** null until we know; false when the server has no friends yet (SQL not run): everything about friends stays hidden. */
  available: null as boolean | null,
  code: '',
  /** False when the learner hid themselves from friends (Account page). */
  visible: true,
  list: [] as FriendRow[],
  listLoaded: false,
  error: '',
})

type SbError = { code?: string; message?: string }
function failed(e: SbError): string {
  if (missing(e)) { friends.available = false; return '' }
  friends.error = t('Friends could not be loaded. Try again later.')
  return friends.error
}

function reset() {
  Object.assign(friends, { available: null, code: '', visible: true, list: [], listLoaded: false, error: '' })
}

/** Read (or make) this learner's friend code and their visibility. renew = a new code: old invite links stop working. */
export async function loadMyCode(renew = false): Promise<void> {
  const sb = supabase()
  if (!sb || !account.user) return
  const { data, error } = await sb.rpc('my_friend_code', { renew })
  if (error) { failed(error); return }
  const row = (data as { code: string | null; visible: boolean }[] | null)?.[0]
  friends.available = true
  friends.code = row?.code ?? ''
  friends.visible = row?.visible ?? true
}

/** The people this learner follows, with themselves, by weekly XP. */
export async function refreshFriends(): Promise<void> {
  const sb = supabase()
  if (!sb || !account.user || friends.available === false) return
  const { data, error } = await sb.rpc('friends_board', { week: weekStart(), today: today() })
  if (error) { failed(error); return }
  friends.available = true
  friends.list = (data ?? []) as FriendRow[]
  friends.listLoaded = true
  friends.error = ''
}

/** Who a code belongs to (their nickname), or null when no one can be followed with it. 'unavailable' without the SQL. */
export async function previewCode(code: string): Promise<Preview | null | 'unavailable' | 'error'> {
  const sb = supabase()
  if (!sb || !account.user) return 'error'
  const { data, error } = await sb.rpc('friend_preview', { code })
  if (error) return missing(error) ? 'unavailable' : 'error'
  const row = (data as Preview[] | null)?.[0]
  return row ? { nickname: row.nickname, following: !!row.following, mine: !!row.mine } : null
}

/** Follow the learner with this code: their nickname, or an error message. */
export async function follow(code: string): Promise<{ nickname?: string; error?: string }> {
  const sb = supabase()
  if (!sb || !account.user) return { error: t('You are not signed in.') }
  const { data, error } = await sb.rpc('follow_by_code', { code })
  if (!error) { friends.listLoaded = false; return { nickname: typeof data === 'string' ? data : '' } }
  if (error.code === 'P0002') return { error: t('No one can be followed with this code. Ask your friend for a new link.') }
  if (error.code === '54000') return { error: t('You follow too many learners. Unfollow someone first.') }
  return { error: failed(error) || t('Friends are not open yet.') }
}

/** Stop following someone on the friends board. */
export async function unfollow(fid: number): Promise<string | null> {
  const sb = supabase()
  if (!sb || !account.user) return t('You are not signed in.')
  const { error } = await sb.rpc('unfollow', { fid })
  if (error) return failed(error) || t('Friends are not open yet.')
  friends.list = friends.list.filter((f) => f.fid !== fid)
  return null
}

/** Show or hide this learner on their friends' boards. */
export async function setVisible(visible: boolean): Promise<string | null> {
  const sb = supabase()
  if (!sb || !account.user) return t('You are not signed in.')
  const { error } = await sb.from('profiles').update({ friends_visible: visible }).eq('id', account.user.id)
  if (error) return failed(error) || t('Friends are not open yet.')
  friends.visible = visible
  return null
}

let started = false
/** Forget everything about friends when the learner signs out or another one signs in. */
export function initFriends() {
  if (started || !account.enabled) return
  started = true
  watch(() => account.user?.id, reset)
}
