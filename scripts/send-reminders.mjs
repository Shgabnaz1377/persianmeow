// Daily web reminders: run by .github/workflows/reminders.yml every 15 minutes.
//
// Reads public.push_subs with the Supabase service-role key (it bypasses row level security), picks who is due
// (scripts/reminders-due.ts: their local reminder time has just passed, they have not practised today and were
// not reminded today), sends each one a push with web-push, records last_sent_day, and deletes subscriptions
// the browser has dropped (404 / 410).
//
// Environment: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT
// (a mailto: address or https URL). With any of them missing, or before the SQL has been run, it does nothing
// and exits 0, so the workflow stays green until the owner sets it up. Secrets come from the environment only.
import { selectDue } from './reminders-due.ts'

const env = (k) => (process.env[k] ?? '').trim()
const need = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT']
const missing = need.filter((k) => !env(k))
if (missing.length) {
  console.log(`Web reminders are not set up yet (missing: ${missing.join(', ')}). Nothing to send.`)
  process.exit(0)
}

const base = `${env('SUPABASE_URL').replace(/\/$/, '')}/rest/v1/push_subs`
const key = env('SUPABASE_SERVICE_ROLE_KEY')
const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
const eq = (v) => `eq.${encodeURIComponent(v)}`
const where = (s) => `user_id=${eq(s.user_id)}&endpoint=${eq(s.endpoint)}`

async function readAll() {
  const rows = []
  const page = 1000
  for (let from = 0; ; from += page) {
    const res = await fetch(`${base}?select=*&order=endpoint`, { headers: { ...headers, Range: `${from}-${from + page - 1}` } })
    if (res.status === 404 || (res.status === 400 && /PGRST20[0-9]|does not exist|schema cache/i.test(await res.clone().text()))) {
      console.log('The push_subs table is not there yet (run supabase/migrations/2026-12-03-push.sql). Nothing to send.')
      return null
    }
    if (!res.ok) throw new Error(`Supabase said ${res.status}: ${await res.text()}`)
    const batch = await res.json()
    rows.push(...batch)
    if (batch.length < page) return rows
  }
}

const rows = await readAll()
if (!rows) process.exit(0)

const due = selectDue(rows, new Date())
console.log(`${rows.length} subscription(s), ${due.length} due now.`)
if (!due.length) process.exit(0)

const webpush = await import('web-push')
webpush.setVapidDetails(env('VAPID_SUBJECT'), env('VAPID_PUBLIC_KEY'), env('VAPID_PRIVATE_KEY'))

let sent = 0
let gone = 0
let failed = 0
async function one({ sub, day, title, body }) {
  try {
    // TTL: a reminder that cannot be delivered within 4 hours is no longer useful.
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify({ title, body }), { TTL: 4 * 3600, urgency: 'normal' })
    const res = await fetch(`${base}?${where(sub)}`, { method: 'PATCH', headers: { ...headers, Prefer: 'return=minimal' }, body: JSON.stringify({ last_sent_day: day }) })
    if (!res.ok) console.warn(`Sent, but could not record it (${res.status}).`)
    sent++
  } catch (e) {
    const status = e?.statusCode
    if (status === 404 || status === 410) {
      // The browser unsubscribed or the learner removed the app: forget this subscription (every account's row).
      await fetch(`${base}?endpoint=${eq(sub.endpoint)}`, { method: 'DELETE', headers: { ...headers, Prefer: 'return=minimal' } })
      gone++
    } else {
      failed++
      console.warn(`Push failed (${status ?? 'no status'}): ${String(e?.body ?? e?.message ?? e).slice(0, 200)}`)
    }
  }
}

// A few at a time, so a big list neither floods the push services nor takes forever.
for (let i = 0; i < due.length; i += 20) await Promise.all(due.slice(i, i + 20).map(one))
console.log(`Sent ${sent}, removed ${gone} expired, ${failed} failed.`)
