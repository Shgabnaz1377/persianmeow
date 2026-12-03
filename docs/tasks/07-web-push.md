# Web reminders: daily push on the website and iPhone home-screen app
Branch: `feat/web-push`. No real secrets.

Client:
- The Settings "Daily reminder" works on the web: notification permission, then a PushManager subscription with `VITE_VAPID_PUBLIC_KEY`. If push isn't available, hide the feature and say why.
- Upsert `push_subs` {endpoint, keys, time, tz, lang, app, last_practice_day}; update last_practice_day (debounced) when a lesson is finished.
- iPhone: only after Add to Home Screen, on iOS 16.4+. Say so in the UI.

Service worker:
- Add push and notificationclick handlers. Keep ALL existing caching identical; verify the built service worker.

Sender (`.github/workflows/reminders.yml`):
- Cron every 15 minutes, running `scripts/send-reminders.mjs`, with `web-push` pinned.
- Sends to people whose time has come, who haven't practised today and weren't sent one today.
- Deletes subscriptions that return 404/410.
- Exits 0 if the secrets are missing.

Also:
- SQL with RLS and GRANTs, in schema.sql and in `supabase/migrations/2026-12-03-push.sql`.
- pages.yml passes `VITE_VAPID_PUBLIC_KEY` from a repo variable.
- The PR body includes a SETUP section for the owner.
