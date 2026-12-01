/**
 * Where to go back to after a sign-in that leaves the app: Google, Apple or Facebook on the website, or an
 * emailed sign-in link, come back to the start page with no ?next=. The Account page remembers the page that
 * sent the learner there (for example the Friends tab of the league) and the router opens it once signed in.
 * Kept for this browser tab only, and only for a while.
 */
const KEY = 'pm:return-to'
const TTL_MS = 30 * 60 * 1000

/** Only in-app paths: never another site. */
export const safePath = (p: unknown): string => (typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') ? p : '')

export function rememberReturn(path: string, now = Date.now()) {
  const p = safePath(path)
  if (!p) return
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ p, at: now }))
  } catch {
    /* private mode: the learner lands on the start page instead */
  }
}

/** The remembered page (once: it is forgotten as it is read), or '' when none is waiting or it is too old. */
export function takeReturn(now = Date.now()): string {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return ''
    sessionStorage.removeItem(KEY)
    const { p, at } = JSON.parse(raw) as { p?: unknown; at?: unknown }
    return typeof at === 'number' && now - at >= 0 && now - at < TTL_MS ? safePath(p) : ''
  } catch {
    return ''
  }
}
