-- Web reminders (daily push notifications on the website and the iPhone home-screen app), 2026-12-03.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run. Needs supabase/schema.sql (public.is_blocked).

-- ─────────────────────────────────────────────────────────────────────────────
-- Web reminders: one row per browser (or iPhone home-screen app) that turned on the daily reminder.
-- Written by the app (src/lib/webPush.ts); read and sent by scripts/send-reminders.mjs with the service-role key,
-- which bypasses row level security. Safe to run more than once.
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.push_subs (
  user_id           uuid not null references auth.users (id) on delete cascade,
  endpoint          text not null check (endpoint like 'https://%' and length(endpoint) <= 1000),
  keys              jsonb not null check (pg_column_size(keys) < 1000),
  time              text not null check ("time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  tz                text not null check (length(tz) between 1 and 64),
  lang              text check (length(lang) <= 10),
  app               text check (app in ('persianmeow', 'begociao')),
  last_practice_day date,
  last_sent_day     date,
  streak            int not null default 0 check (streak >= 0),
  -- The reminder lines in the learner's language, written by the app: { lines: [[title, body], ...], streak: [title, body] }.
  msgs              jsonb not null default '{}'::jsonb check (pg_column_size(msgs) < 8000),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  primary key (user_id, endpoint)
);
create index if not exists push_subs_endpoint on public.push_subs (endpoint);

alter table public.push_subs enable row level security;
-- Nothing is granted automatically in this project: learners get their own rows, nobody else gets anything.
revoke all on public.push_subs from anon, authenticated;
grant select, delete on public.push_subs to authenticated;
-- last_sent_day is the sender's to write, not the app's.
grant insert (user_id, endpoint, keys, time, tz, lang, app, last_practice_day, streak, msgs, updated_at) on public.push_subs to authenticated;
-- An upsert sets every column it sends, user_id and endpoint included; the policies keep user_id the learner's own.
grant update (user_id, endpoint, keys, time, tz, lang, app, last_practice_day, streak, msgs, updated_at) on public.push_subs to authenticated;
-- The sender (scripts/send-reminders.mjs) uses the service role: it bypasses row level security but still needs the grant.
grant select, update, delete on public.push_subs to service_role;

drop policy if exists "read own push subs" on public.push_subs;
create policy "read own push subs" on public.push_subs
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "insert own push subs" on public.push_subs;
create policy "insert own push subs" on public.push_subs
  for insert to authenticated with check ((select auth.uid()) = user_id and not (select public.is_blocked()));

drop policy if exists "update own push subs" on public.push_subs;
create policy "update own push subs" on public.push_subs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id and not (select public.is_blocked()));

drop policy if exists "delete own push subs" on public.push_subs;
create policy "delete own push subs" on public.push_subs
  for delete to authenticated using ((select auth.uid()) = user_id);
