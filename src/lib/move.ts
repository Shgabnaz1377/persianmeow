import { APP } from '@/app.ts'

/**
 * Moving to the app's own address (APP.webUrl) from the old one (shgabnaz1377.github.io).
 *
 * Progress lives in the browser's storage, which belongs to one address: a learner who just opened the new
 * address would start from nothing. So the old address offers a "Move to the new address" button
 * (components/MoveBanner.vue) that opens the new address carrying the learner's saved data in the URL
 * fragment (#move=…). A fragment never leaves the browser: it is not sent to any server.
 *
 * On the new address, main.ts imports this module first: when it loads it takes the move link out of the address
 * bar (pendingMove), before the router can read it. main.ts then does not start the app: takeMove() checks the
 * link, imports it with a careful rule (applyMove: the copy with more progress is kept, the other one is saved
 * aside, nothing is thrown away), and the page reloads, so the store starts from the imported data. Nothing has
 * changed the saved progress in between: the app was never mounted.
 *
 * This module imports nothing that reads storage (only app.ts).
 */

/** The old address, where the banner shows. */
export const OLD_HOST = 'shgabnaz1377.github.io'
/**
 * Fragment prefix of a move link: #move=1.z.<data> (deflate-raw) or #move=1.j.<data> (plain JSON).
 * Also accepts #/move=…: a copy of the app cached before the move existed routes the link to that path,
 * and after it updates and reloads, the link is still in the address bar in that form.
 */
const FRAGMENT = /^#\/?move=1\.([zj])\.([A-Za-z0-9_-]+)$/

/**
 * What moves, as key names after the app's storage prefix (APP.storage). Every key the app writes, and why:
 * - v1: the progress (lessons, XP, streak, review cards, settings): moves.
 * - welcome-seen, instagram-welcome: so the welcome is not shown again: move.
 * - pron-flag: the "sounds wrong?" bar switch: moves.
 * - owner: which account this device's progress belongs to (lib/account.ts): moves with the progress.
 * - auth (and auth-code-verifier): the sign-in session, a secret: never put in a link; the learner signs in again
 *   on the new address and the cloud copy merges as on any new device.
 * - install-dismissed: the new address is a new app to install, so the install card should show there.
 * - update-dismissed, reminder: Android / native only, never on the web.
 * - moved-to, move-hidden, move-backup: this feature's own notes, per address.
 */
export const MOVE_KEYS = ['v1', 'welcome-seen', 'instagram-welcome', 'pron-flag', 'owner'] as const
export type MoveKey = (typeof MOVE_KEYS)[number]

/** What the link carries. */
export interface MovePayload {
  v: 1
  app: string
  /** When the link was made (ms). */
  at: number
  keys: Partial<Record<MoveKey, string>>
}

/** The bits of Storage the move uses (so tests can pass a Map-backed fake). */
export interface KV {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** A link is refused above this (decoded) size: progress is tens of KB, this is far above any real learner. */
const MAX_JSON = 4 * 1024 * 1024

// ---------- base64url ----------

function toB64url(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

async function pipe(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  const w = stream.writable.getWriter()
  // Both sides together, so a damaged input rejects once (no stray unhandled rejection from the other side).
  const [out] = await Promise.all([new Response(stream.readable).arrayBuffer(), w.write(bytes).then(() => w.close())])
  return new Uint8Array(out)
}

const canCompress = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'

// ---------- encode / decode ----------

/** The fragment for a payload: compressed when the browser can (deflate-raw), plain JSON otherwise. */
export async function encodeMove(payload: MovePayload, opts: { compress?: boolean } = {}): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(payload))
  if (opts.compress !== false && canCompress()) {
    try {
      return `#move=1.z.${toB64url(await pipe(json, new CompressionStream('deflate-raw')))}`
    } catch { /* fall back to plain */ }
  }
  return `#move=1.j.${toB64url(json)}`
}

/** True when the address carries a move link (checked before decoding). */
export const isMoveFragment = (hash: string) => FRAGMENT.test(hash)

/** A payload checked field by field; null for anything that is not a move link for this app. */
export function validPayload(data: unknown, app = APP.id): MovePayload | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const o = data as Record<string, unknown>
  if (o.v !== 1 || o.app !== app || typeof o.at !== 'number' || !Number.isFinite(o.at)) return null
  if (!o.keys || typeof o.keys !== 'object' || Array.isArray(o.keys)) return null
  const keys: MovePayload['keys'] = {}
  for (const [k, v] of Object.entries(o.keys as Record<string, unknown>)) {
    // Unknown keys are ignored (never written), wrong types make the whole link invalid.
    if (!(MOVE_KEYS as readonly string[]).includes(k)) continue
    if (typeof v !== 'string') return null
    keys[k as MoveKey] = v
  }
  if (keys.v1 !== undefined && !parseProgressJson(keys.v1)) return null
  return { v: 1, app, at: o.at, keys }
}

/** Read a move fragment back; null when it is damaged, too big, for the other app, or cannot be read here. */
export async function decodeMove(hash: string, app = APP.id): Promise<MovePayload | null> {
  const m = hash.match(FRAGMENT)
  if (!m) return null
  try {
    let bytes = fromB64url(m[2])
    if (m[1] === 'z') {
      if (!canCompress()) return null
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'))
    }
    if (bytes.length > MAX_JSON) return null
    return validPayload(JSON.parse(new TextDecoder().decode(bytes)), app)
  } catch {
    return null
  }
}

// ---------- the merge rule ----------

type ProgressLike = { v: 1; xp?: unknown; done?: unknown; passed?: unknown; cards?: unknown }

function parseProgressJson(raw: string | null | undefined): ProgressLike | null {
  if (!raw) return null
  try {
    const p = JSON.parse(raw)
    return p && typeof p === 'object' && !Array.isArray(p) && p.v === 1 ? (p as ProgressLike) : null
  } catch {
    return null
  }
}
const size = (o: unknown) => (o && typeof o === 'object' ? Object.keys(o).length : 0)
const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0)

/** How much a saved progress holds: lessons done (and level tests passed), then XP, then review cards. */
export function progressScore(raw: string | null | undefined): [number, number, number] {
  const p = parseProgressJson(raw)
  if (!p) return [0, 0, 0]
  return [size(p.done) + size(p.passed), num(p.xp), size(p.cards)]
}
export const hasProgress = (raw: string | null | undefined) => progressScore(raw).some((n) => n > 0)

/** True when a holds more progress than b (lessons first, then XP, then cards); a tie is not more. */
export function moreProgress(a: string | null | undefined, b: string | null | undefined): boolean {
  const x = progressScore(a)
  const y = progressScore(b)
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i]
  return false
}

export type MoveOutcome = 'moved' | 'kept' | 'failed'

/**
 * Import a payload into this address's storage. The rule, careful on purpose:
 * - no progress here yet: the moved progress is taken;
 * - progress on both: the copy with more progress (lessons, then XP, then cards) is kept; a tie keeps this one;
 * - the copy not kept is saved under `<prefix>:move-backup` (nothing is ever thrown away);
 * - the other keys (welcome seen, …) are only added where this address has none; the account owner follows the
 *   progress that is kept.
 * 'moved' when the moved progress was taken, 'kept' when this address already had more.
 */
export function applyMove(kv: KV, payload: MovePayload, prefix = APP.storage, now = Date.now()): MoveOutcome {
  const key = (k: string) => `${prefix}:${k}`
  const incoming = payload.keys.v1
  const local = kv.getItem(key('v1'))
  const backup = (kept: 'local' | 'incoming', data: string) =>
    kv.setItem(key('move-backup'), JSON.stringify({ at: now, kept, data }))

  let outcome: MoveOutcome = 'moved'
  if (incoming !== undefined && hasProgress(incoming)) {
    if (!hasProgress(local) || moreProgress(incoming, local)) {
      if (local) backup('incoming', local)
      kv.setItem(key('v1'), incoming)
      // The owner follows the progress: the moved one's, or none (anonymous progress joins whoever signs in).
      if (payload.keys.owner) kv.setItem(key('owner'), payload.keys.owner)
      else kv.removeItem(key('owner'))
    } else {
      backup('local', incoming)
      outcome = 'kept'
    }
  }
  for (const k of MOVE_KEYS) {
    if (k === 'v1' || k === 'owner') continue
    const v = payload.keys[k]
    if (v !== undefined && kv.getItem(key(k)) === null) kv.setItem(key(k), v)
  }
  return outcome
}

/** Everything that moves, read from this address's storage. */
export function collectMove(kv: KV, prefix = APP.storage, app = APP.id, now = Date.now()): MovePayload {
  const keys: MovePayload['keys'] = {}
  for (const k of MOVE_KEYS) {
    const v = kv.getItem(`${prefix}:${k}`)
    if (v !== null) keys[k] = v
  }
  return { v: 1, app, at: now, keys }
}

// ---------- in the browser ----------

/**
 * Test hook (Playwright, e2e/move.spec.ts): window.__moveTest = { oldHost: true, target: 'http://localhost:4191/' }
 * makes any host behave as the old address and sends the move to `target`. Nothing in the app sets it.
 */
interface MoveTestHook { oldHost?: boolean; target?: string }
const hook = (): MoveTestHook => (typeof window !== 'undefined' ? (window as unknown as { __moveTest?: MoveTestHook }).__moveTest : undefined) ?? {}

/** True on the old address, on the web (the native and desktop apps never show the banner: see MoveBanner.vue). */
export const onOldAddress = () => hook().oldHost ?? (typeof location !== 'undefined' && location.hostname === OLD_HOST)
/** Where the move goes: the app's own address. */
export const newAddress = () => hook().target ?? APP.webUrl

const storage = (): KV | null => {
  try {
    return localStorage
  } catch {
    return null
  }
}

/** Old address: the move was made once (the banner then says so). */
export const MOVED_KEY = `${APP.storage}:moved-to`
/** Old address: the banner was closed (it comes back after a week). */
export const HIDDEN_KEY = `${APP.storage}:move-hidden`
export const HIDE_FOR = 7 * 24 * 60 * 60 * 1000

/** The link that opens the new address with this learner's data. */
export async function moveLink(): Promise<string> {
  const kv = storage()
  const fragment = kv ? await encodeMove(collectMove(kv)) : ''
  return newAddress().replace(/#.*$/, '') + fragment
}

/** Where takeMove() leaves its outcome across the reload, for the note on the new address (MoveBanner.vue). */
export const RESULT_KEY = `${APP.storage}:move-result`

/**
 * Take a move link out of the address bar (history.replaceState), returning it; null when there is none.
 * Runs once when this module loads (pendingMove), before the router reads the address.
 */
export function captureMove(): string | null {
  if (typeof location === 'undefined' || !isMoveFragment(location.hash)) return null
  const hash = location.hash
  try {
    history.replaceState(history.state, '', location.pathname + location.search + '#/')
  } catch {
    location.hash = '#/'
  }
  return hash
}
export const pendingMove = captureMove()

/**
 * New address: import a move link taken by captureMove(). The old address never imports (its data is already
 * there). The outcome is kept in sessionStorage for the note shown after the reload.
 */
export async function takeMove(hash: string): Promise<MoveOutcome | null> {
  if (onOldAddress()) return null
  const payload = await decodeMove(hash)
  const kv = storage()
  let outcome: MoveOutcome = 'failed'
  if (payload && kv) {
    try {
      outcome = applyMove(kv, payload)
    } catch {
      outcome = 'failed'
    }
  }
  try {
    sessionStorage.setItem(RESULT_KEY, outcome)
  } catch { /* storage blocked: no note */ }
  return outcome
}

/** The outcome of a move just imported (read once, for the note). */
export function takeMoveResult(): MoveOutcome | null {
  try {
    const r = sessionStorage.getItem(RESULT_KEY)
    sessionStorage.removeItem(RESULT_KEY)
    return r === 'moved' || r === 'kept' || r === 'failed' ? r : null
  } catch {
    return null
  }
}
