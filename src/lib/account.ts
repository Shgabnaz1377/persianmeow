import { reactive, watch } from 'vue'
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { MAX_HEARTS, P, addXp, freshProgress, parseProgress, type Progress } from './store.ts'
import { mergeProgress, sameLearning } from './merge.ts'
import { isDesktopApp, isNative } from './platform.ts'
import { App as NativeApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { APP } from '@/app.ts'
import { detectLang, t } from '@/i18n/index.ts'
import { LEGAL_UPDATED } from '@/content/legal.ts'

/** Where email links land when sent from inside the phone apps. */
const WEB_URL = APP.webUrl

/**
 * Accounts: sign up with name, email and password; progress syncs to Supabase
 * (table public.progress, one row per learner, protected by row level security; see supabase/schema.sql).
 * Each account has a profile (name, role, blocked, last seen). The owner (role 'admin') sees every learner
 * on the admin page. Guests may finish GUEST_LESSONS lessons, then need an account to go on (needsAccount).
 * Without VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY the app works exactly as before: offline-only, no gate.
 */
const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const OWNER_KEY = `${APP.storage}:owner`

/** Sign-in providers switched on in Supabase (Authentication → Sign In / Providers), e.g. "google,apple". */
export type Provider = 'google' | 'apple' | 'facebook'
export const PROVIDERS: Provider[] = String(import.meta.env.VITE_AUTH_PROVIDERS ?? '')
  .split(',').map((p) => p.trim()).filter((p): p is Provider => !isDesktopApp && (p === 'google' || p === 'apple' || p === 'facebook')) // the desktop app has no sign-in return link: email only
/** "Just your name": an anonymous Supabase account, saved later with an email or Google. Off with VITE_AUTH_GUEST=0. */
export const GUEST_SIGNIN = import.meta.env.VITE_AUTH_GUEST !== '0'
/** Where Google / Apple / Facebook send the phone app back (an intent filter / URL type opens the app). */
const NATIVE_CALLBACK = `${APP.appId}://auth`
/** Extra hearts (for the day) and XP for saving progress to a real account, once per learner. */
export const SAVE_BONUS_HEARTS = 3
export const SAVE_BONUS_XP = 20

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error'
export type Role = 'learner' | 'reviewer' | 'admin'
export interface Profile { name: string; role: Role; blocked: boolean }

export const account = reactive({
  enabled: !!(URL_ && KEY),
  ready: false,
  /** anon: started with just a name (an anonymous account on this device), not saved with an email or Google yet. */
  user: null as null | { id: string; email: string; anon: boolean },
  /** Set when the save-your-progress bonus was just given, so the page can celebrate it. */
  bonusJustGiven: false,
  profile: null as null | Profile,
  /** The learner came back from a "forgot password" email and must choose a new password. */
  recovering: false,
  status: 'idle' as SyncStatus,
  lastSync: 0,
  error: '',
})

let sb: SupabaseClient | null = null
let applying = false
let pushTimer: ReturnType<typeof setTimeout> | undefined
let lastPull = 0
let lastSeenAt = 0
const readyWaiters: (() => void)[] = []

function markReady() {
  account.ready = true
  readyWaiters.splice(0).forEach((r) => r())
}

/** Resolves once we know whether someone is signed in (at once when accounts are off). */
export function accountReady(): Promise<void> {
  if (account.ready || !account.enabled) return Promise.resolve()
  return new Promise((resolve) => readyWaiters.push(resolve))
}

export const isAdmin = () => account.profile?.role === 'admin' && !account.profile.blocked
/** Reviewers (native speakers) and the owner can review pronunciation. */
export const isReviewer = () => (account.profile?.role === 'reviewer' || account.profile?.role === 'admin') && !account.profile.blocked

/** The Supabase client, once accounts are on (for features built on top, like pronunciation feedback). */
export const supabase = () => sb

/** Lessons a guest may finish before signing up. */
export const GUEST_LESSONS = 1

/** A guest who has used up the free lesson(s) must sign up before the next one. */
export const needsAccount = () => account.enabled && !account.user && Object.keys(P.done).length >= GUEST_LESSONS

const readOwner = () => { try { return localStorage.getItem(OWNER_KEY) } catch { return null } }
const writeOwner = (id: string | null) => {
  try { if (id) localStorage.setItem(OWNER_KEY, id); else localStorage.removeItem(OWNER_KEY) } catch { /* storage blocked */ }
}

/** Replace the in-memory progress without triggering an upload of what we just downloaded. */
function apply(next: Progress) {
  applying = true
  Object.assign(P, next)
  queueMicrotask(() => { applying = false })
}

function snapshot(): Progress {
  return JSON.parse(JSON.stringify(P)) as Progress
}

async function pull() {
  if (!sb || !account.user) return
  const user = account.user
  account.status = 'syncing'
  const { data, error } = await sb.from('progress').select('data').eq('user_id', user.id).maybeSingle()
  if (error) return fail(error.message)
  lastPull = Date.now()

  // Progress on this device that belongs to someone else (or nobody) is handled differently:
  // anonymous progress joins the account; another learner's progress is never mixed in.
  const owner = readOwner()
  let local = snapshot()
  if (owner && owner !== user.id) local = { ...freshProgress(), settings: local.settings }

  const remote = data ? parseProgress(JSON.stringify(data.data)) : null
  const merged = remote ? mergeProgress(local, remote, detectLang()) : local
  apply(merged)
  writeOwner(user.id)
  // After apply() has settled, so the watcher uploads the bonus like any other change.
  setTimeout(giveSaveBonus, 0)
  if (!remote || !sameLearning(merged, remote) || merged.settings.lang !== remote.settings.lang) await push()
  else done()
}

/** Once per learner: a saved account (email, Google…, not a name-only guest) earns bonus hearts and XP. */
function giveSaveBonus() {
  if (!account.user || account.user.anon || P.saveBonus) return
  P.saveBonus = true
  addXp(SAVE_BONUS_XP)
  if (!P.settings.relaxed) P.hearts = Math.max(P.hearts, MAX_HEARTS) + SAVE_BONUS_HEARTS
  account.bonusJustGiven = true
}

async function push() {
  if (!sb || !account.user) return
  clearTimeout(pushTimer)
  account.status = 'syncing'
  const { error } = await sb.from('progress').upsert({ user_id: account.user.id, data: snapshot(), updated_at: new Date().toISOString() })
  if (error) return fail(error.message)
  done()
}

function done() {
  account.status = 'synced'
  account.lastSync = Date.now()
  account.error = ''
}
function fail(message: string) {
  account.status = navigator.onLine === false ? 'offline' : 'error'
  account.error = message
}

/** Read this learner's profile; a blocked learner is signed out. Returns false when blocked. */
async function loadProfile(): Promise<boolean> {
  if (!sb || !account.user) return false
  const { data } = await sb.from('profiles').select('name, role, blocked').eq('id', account.user.id).maybeSingle()
  account.profile = data ? { name: data.name ?? '', role: data.role === 'admin' || data.role === 'reviewer' ? data.role : 'learner', blocked: !!data.blocked } : null
  if (account.profile?.blocked) {
    await sb.auth.signOut()
    writeOwner(null)
    account.error = t('This account has been blocked. Contact the course owner if you think this is a mistake.')
    return false
  }
  void touch()
  return true
}

/** Record when the learner was last here (at most every 5 minutes), for the owner's activity view. */
async function touch() {
  if (!sb || !account.user || Date.now() - lastSeenAt < 5 * 60_000) return
  lastSeenAt = Date.now()
  await sb.from('profiles').update({ last_seen: new Date().toISOString() }).eq('id', account.user.id)
}

const loadAndPull = () => void loadProfile().then((ok) => { if (ok) void pull() })

function setSession(session: Session | null) {
  const u = session?.user
  account.user = u ? { id: u.id, email: u.email ?? '', anon: !!u.is_anonymous } : null
  if (!u) account.profile = null
  markReady()
  if (u) setTimeout(loadAndPull, 0)
  else account.status = 'idle'
}

export function initAccount() {
  if (!account.enabled || sb) { markReady(); return }
  sb = createClient(URL_!, KEY!, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: `${APP.storage}:auth` },
  })
  // Supabase may call back synchronously; defer work out of the callback.
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'TOKEN_REFRESHED') return
    // A guest who confirmed their email (or linked Google) is now a saved account.
    if (event === 'USER_UPDATED' && account.user?.anon && session?.user && !session.user.is_anonymous) setTimeout(loadAndPull, 0)
    if (event === 'PASSWORD_RECOVERY') account.recovering = true
    setTimeout(() => setSession(session), 0)
  })
  // After an email link (confirm sign-up, reset password) the URL carries ?code=…; drop it once the session is set.
  if (new URLSearchParams(location.search).has('code')) {
    void sb.auth.getSession().then(() => history.replaceState(null, '', location.pathname + location.hash))
  }

  // Phone apps: Google / Apple / Facebook come back to <appId>://auth?code=…; finish signing in here.
  if (isNative) {
    void NativeApp.addListener('appUrlOpen', ({ url }) => {
      if (!url.startsWith(NATIVE_CALLBACK)) return
      void Browser.close().catch(() => {})
      const q = new URL(url.replace(/#/, '?')).searchParams
      const code = q.get('code')
      if (code) void sb!.auth.exchangeCodeForSession(code).then(({ error }) => { if (error) account.error = friendly(error.message) })
      else if (q.get('error_description')) account.error = friendly(q.get('error_description')!)
    })
  }

  watch(P, () => {
    if (applying || !account.user) return
    clearTimeout(pushTimer)
    pushTimer = setTimeout(() => void push(), 1500)
  }, { deep: true })

  const refresh = () => { if (account.user && Date.now() - lastPull > 30_000) loadAndPull() }
  window.addEventListener('focus', refresh)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh() })
  window.addEventListener('online', refresh)
  window.addEventListener('pagehide', () => { if (account.user && pushTimer) void push() })
}

const redirect = () => (isNative || isDesktopApp ? WEB_URL : location.origin + location.pathname)

/** Create an account. Returns an error message, 'confirm' when the email must be confirmed first, or null when signed in. */
export async function signUp(name: string, email: string, password: string): Promise<string | null> {
  if (!sb) return t('Accounts are not available right now.')
  account.error = ''
  const { data, error } = await sb.auth.signUp({
    email: email.trim(), password,
    // When they agreed to the privacy policy (GDPR: we can show when and to which version).
    options: { data: { name: name.trim().slice(0, 80), privacy_accepted: new Date().toISOString(), privacy_version: LEGAL_UPDATED }, emailRedirectTo: redirect() },
  })
  if (error) return friendly(error.message)
  return data.session ? null : 'confirm'
}

/** Sign in with email and password. Returns an error message, or null on success. */
export async function signIn(email: string, password: string): Promise<string | null> {
  if (!sb) return t('Accounts are not available right now.')
  account.error = ''
  const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
  return error ? friendly(error.message) : null
}

/** Start learning with just a name: an anonymous account that syncs, to be saved with an email or Google later. */
export async function signInAsGuest(name: string): Promise<string | null> {
  if (!sb) return t('Accounts are not available right now.')
  account.error = ''
  const { error } = await sb.auth.signInAnonymously({
    options: { data: { name: name.trim().slice(0, 80), privacy_accepted: new Date().toISOString(), privacy_version: LEGAL_UPDATED } },
  })
  return error ? friendly(error.message) : null
}

/**
 * Sign in with Google, Apple or Facebook (a name-only guest links it instead, keeping their progress).
 * The website goes to the provider and comes back; the phone apps open it in the system browser.
 */
export async function signInWith(provider: Provider): Promise<string | null> {
  if (!sb) return t('Accounts are not available right now.')
  account.error = ''
  const redirectTo = isNative ? NATIVE_CALLBACK : redirect()
  const options = { redirectTo, skipBrowserRedirect: isNative }
  const { data, error } = account.user?.anon
    ? await sb.auth.linkIdentity({ provider, options })
    : await sb.auth.signInWithOAuth({ provider, options })
  if (error) return friendly(error.message)
  if (isNative && data.url) await Browser.open({ url: data.url, presentationStyle: 'popover' })
  return null
}

/** Sign in without a password: email a one-time link (also creates the account if there is none yet). */
export async function sendSignInLink(email: string): Promise<string | null> {
  if (!sb) return t('Accounts are not available right now.')
  const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirect(), shouldCreateUser: true } })
  return error ? friendly(error.message) : null
}

/** A name-only guest saves their progress with an email: Supabase emails a link, and the account is theirs once they open it. */
export async function saveWithEmail(email: string): Promise<string | null> {
  if (!sb) return t('Accounts are not available right now.')
  const { error } = await sb.auth.updateUser({ email: email.trim() }, { emailRedirectTo: redirect() + '#/account' })
  return error ? friendly(error.message) : null
}

/** Email a link to choose a new password. */
export async function sendPasswordReset(email: string): Promise<string | null> {
  if (!sb) return t('Accounts are not available right now.')
  const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirect() + '#/account' })
  return error ? friendly(error.message) : null
}

/** Set a new password (after the reset email, or from the account page). */
export async function setPassword(password: string): Promise<string | null> {
  if (!sb) return t('Accounts are not available right now.')
  const { error } = await sb.auth.updateUser({ password })
  if (error) return friendly(error.message)
  account.recovering = false
  return null
}

/** Change the name the course owner sees. */
export async function setName(name: string): Promise<string | null> {
  if (!sb || !account.user) return t('You are not signed in.')
  const clean = name.trim().slice(0, 80)
  const { error } = await sb.from('profiles').update({ name: clean }).eq('id', account.user.id)
  if (error) return friendly(error.message)
  if (account.profile) account.profile.name = clean
  return null
}

/** Work that must run while still signed in, just before signing out (e.g. forgetting this device's web reminder). */
const signOutHooks: (() => Promise<void>)[] = []
export const beforeSignOut = (fn: () => Promise<void>) => { signOutHooks.push(fn) }

export async function signOut() {
  if (!sb) return
  if (account.user) await push()
  await Promise.all(signOutHooks.map((fn) => fn().catch(() => {})))
  await sb.auth.signOut()
  writeOwner(null)
  // The next person on this device starts clean; this learner's progress is safe in the cloud.
  apply({ ...freshProgress(), settings: { ...P.settings } })
}

/** Delete this account, its profile and its saved progress, then start this device clean. */
export async function deleteMyAccount(): Promise<string | null> {
  if (!sb || !account.user) return t('You are not signed in.')
  // No upload may follow the deletion (it would fail, or bring the account's progress back).
  clearTimeout(pushTimer)
  pushTimer = undefined
  const user = account.user
  account.user = null
  const { error } = await sb.rpc('delete_my_account')
  if (error) { account.user = user; return friendly(error.message) }
  await sb.auth.signOut({ scope: 'local' }) // the account is gone; there is no server session left to end
  writeOwner(null)
  apply({ ...freshProgress(), settings: { ...P.settings } })
  return null
}

export const syncNow = () => pull()

/** Date of the privacy policy in force (src/views/PrivacyView.vue). */
export const PRIVACY_VERSION = '2026-11-28'

/**
 * Everything the course keeps about the signed-in learner, as one JSON document (GDPR: right of access
 * and data portability): account, profile (with the weekly league fields), saved progress and their pronunciation reports.
 */
export async function exportMyData(): Promise<{ data?: object; error?: string }> {
  if (!sb || !account.user) return { error: t('You are not signed in.') }
  const u = account.user
  const { data: auth } = await sb.auth.getUser()
  const [profile, progress, feedback] = await Promise.all([
    sb.from('profiles').select('*').eq('id', u.id).maybeSingle(),
    sb.from('progress').select('data, updated_at').eq('user_id', u.id).maybeSingle(),
    sb.from('pron_feedback').select('kind, clip_key, fa, tr, verdict, suggested_tr, comment, status, created_at').eq('user_id', u.id),
  ])
  // Devices with the daily web reminder on (only there once the web reminders SQL has run; otherwise left out).
  const reminders = await sb.from('push_subs').select('time, tz, lang, app, last_practice_day, last_sent_day, created_at, updated_at').eq('user_id', u.id)
  const err = profile.error ?? progress.error ?? feedback.error
  if (err) return { error: friendly(err.message) }
  // The people you follow (only there once the friends SQL has run; otherwise left out).
  const follows = await sb.from('follows').select('followee, created_at').eq('follower', u.id)
  return {
    data: {
      exported: new Date().toISOString(),
      account: { id: u.id, email: u.email, created_at: auth.user?.created_at, last_sign_in_at: auth.user?.last_sign_in_at, metadata: auth.user?.user_metadata },
      profile: profile.data,
      // The weekly league (columns on the profile): whether you joined, your nickname and this week's XP.
      league: profile.data
        ? { joined: profile.data.league ?? false, nickname: profile.data.nickname ?? null, week_start: profile.data.week_start ?? null, week_xp: profile.data.week_xp ?? 0 }
        : null,
      progress: progress.data,
      pronunciation_reports: feedback.data,
      following: follows.error ? null : follows.data,
      web_reminders: reminders.error ? null : reminders.data,
      this_device: JSON.parse(JSON.stringify(P)),
    },
  }
}

/** One learner as the owner sees them (supabase/schema.sql: admin_users). */
export interface AdminUser {
  id: string; email: string; name: string; role: Role; blocked: boolean
  created_at: string; last_seen: string | null; xp: number; streak: number; lessons: number
  /** XP per day number (days since 1970, local time of the learner). */
  days: Record<string, number>
}

export async function adminUsers(): Promise<{ users: AdminUser[]; error: string | null }> {
  if (!sb) return { users: [], error: t('Accounts are not available right now.') }
  const { data, error } = await sb.rpc('admin_users')
  return { users: (data ?? []) as AdminUser[], error: error ? friendly(error.message) : null }
}
async function adminCall(fn: string, args: Record<string, unknown>): Promise<string | null> {
  if (!sb) return t('Accounts are not available right now.')
  const { error } = await sb.rpc(fn, args)
  return error ? friendly(error.message) : null
}
export const adminSetBlocked = (id: string, value: boolean) => adminCall('admin_set_blocked', { target: id, value })
export const adminSetRole = (id: string, value: Role) => adminCall('admin_set_role', { target: id, value })
export const adminDeleteUser = (id: string) => adminCall('admin_delete_user', { target: id })

function friendly(msg: string) {
  if (/invalid login credentials/i.test(msg)) return t('Wrong email or password.')
  if (/email not confirmed/i.test(msg)) return t('Confirm your email first: open the link we sent you.')
  if (/already registered|already exists/i.test(msg)) return t('There is already an account with this email. Sign in instead.')
  if (/password/i.test(msg) && /least|short|characters|weak/i.test(msg)) return t('Choose a longer password: at least 8 characters.')
  if (/rate limit|too many/i.test(msg)) return t('Too many emails were sent. Wait a few minutes and try again.')
  if (/invalid.*email|email.*invalid/i.test(msg)) return t('That email address does not look right. Check it and try again.')
  if (/anonymous sign-ins are disabled/i.test(msg)) return t('Starting with just a name is not available right now. Use email instead.')
  if (/identity.*already|already linked/i.test(msg)) return t('That account already has progress. Sign out, then sign in with it.')
  if (/provider is not enabled|unsupported provider/i.test(msg)) return t('This sign-in option is not ready yet. Use email instead.')
  if (/fetch|network/i.test(msg)) return t('Could not reach the server. Check your connection and try again.')
  if (/not allowed/i.test(msg)) return t('Only the course owner can do this.')
  if (/too many reports/i.test(msg)) return t('That is a lot of reports for one day. Thank you! Try again tomorrow.')
  return msg
}
