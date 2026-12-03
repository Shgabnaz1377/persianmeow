-- Bale: one row of saved progress per learner.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.

create table if not exists public.progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

-- Row level security: each signed-in learner can read and write only their own row.
alter table public.progress enable row level security;
-- The API sees only tables it is granted (new projects no longer expose public tables automatically).
grant usage on schema public to anon, authenticated;
revoke all on public.progress from anon;
grant select, insert, update, delete on public.progress to authenticated;

drop policy if exists "read own progress" on public.progress;
create policy "read own progress" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "insert own progress" on public.progress;
create policy "insert own progress" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "update own progress" on public.progress;
create policy "update own progress" on public.progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "delete own progress" on public.progress;
create policy "delete own progress" on public.progress
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Keep a saved progress document to a sane size (about 1 MB).
alter table public.progress drop constraint if exists progress_size;
alter table public.progress add constraint progress_size check (pg_column_size(data) < 1000000);

-- ─────────────────────────────────────────────────────────────────────────────
-- Accounts v2: profiles, the owner's admin page, blocking.
-- Safe to run again. After you sign up in the app, make yourself the owner (admin) with:
--   update public.profiles set role = 'admin' where email = 'YOUR EMAIL';
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  name       text not null default '',
  role       text not null default 'learner' check (role in ('learner', 'admin')),
  blocked    boolean not null default false,
  created_at timestamptz not null default now(),
  last_seen  timestamptz
);
alter table public.profiles enable row level security;

-- A profile for every new sign-up (name comes from the sign-up form), and for anyone who signed up before.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'name', ''), 80))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
insert into public.profiles (id, email, created_at)
  select id, coalesce(email, ''), created_at from auth.users on conflict (id) do nothing;

-- Is the caller an (unblocked) admin? security definer so policies can use it without recursion.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin' and not blocked)
$$;
create or replace function public.is_blocked() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select blocked from public.profiles where id = (select auth.uid())), false)
$$;

-- Learners read their own profile and may change only their name and last_seen; admins read all.
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id or (select public.is_admin()));
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, last_seen) on public.profiles to authenticated;

-- Blocked learners can no longer save progress; admins can read everyone's progress.
drop policy if exists "insert own progress" on public.progress;
create policy "insert own progress" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id and not (select public.is_blocked()));
drop policy if exists "update own progress" on public.progress;
create policy "update own progress" on public.progress
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and not (select public.is_blocked()));
drop policy if exists "admin reads all progress" on public.progress;
create policy "admin reads all progress" on public.progress
  for select to authenticated using ((select public.is_admin()));

-- The admin page: every learner with their numbers. Only admins get rows.
create or replace function public.admin_users()
returns table (id uuid, email text, name text, role text, blocked boolean, created_at timestamptz, last_seen timestamptz,
               xp int, streak int, lessons int, days jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return query
    select p.id, p.email, p.name, p.role, p.blocked, p.created_at, p.last_seen,
           coalesce((g.data ->> 'xp')::int, 0), coalesce((g.data ->> 'streak')::int, 0),
           coalesce((select count(*)::int from jsonb_object_keys(coalesce(g.data -> 'done', '{}'::jsonb))), 0),
           coalesce(g.data -> 'days', '{}'::jsonb)
    from public.profiles p left join public.progress g on g.user_id = p.id
    order by p.last_seen desc nulls last;
end $$;

create or replace function public.admin_set_blocked(target uuid, value boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  if target = (select auth.uid()) then raise exception 'you cannot block yourself'; end if;
  update public.profiles set blocked = value where id = target;
end $$;

create or replace function public.admin_set_role(target uuid, value text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  if target = (select auth.uid()) and value <> 'admin' then raise exception 'you cannot remove your own admin role'; end if;
  update public.profiles set role = value where id = target;
end $$;

create or replace function public.admin_delete_user(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  if target = (select auth.uid()) then raise exception 'you cannot delete yourself here'; end if;
  delete from auth.users where id = target;  -- cascades to profiles and progress
end $$;

-- Any learner can delete their own account (and with it their profile and progress).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users where id = (select auth.uid());
end $$;

revoke execute on function public.admin_users(), public.admin_set_blocked(uuid, boolean), public.admin_set_role(uuid, text),
  public.admin_delete_user(uuid), public.delete_my_account(), public.is_admin(), public.is_blocked(), public.handle_new_user() from public, anon;
grant execute on function public.admin_users(), public.admin_set_blocked(uuid, boolean), public.admin_set_role(uuid, text),
  public.admin_delete_user(uuid), public.delete_my_account(), public.is_admin(), public.is_blocked() to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Pronunciation feedback: learners flag a clip that sounds wrong; reviewers (native speakers)
-- go through clips with ✓ / ✗ / the right Finglish. Safe to run again.
-- Make someone a reviewer on the owner page, or:  update public.profiles set role = 'reviewer' where email = '…';
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('learner', 'reviewer', 'admin'));

create or replace function public.is_reviewer() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('reviewer', 'admin') and not blocked)
$$;

create table if not exists public.pron_feedback (
  id           bigint generated always as identity primary key,
  -- 'report': a learner says a clip sounds wrong; 'review': a reviewer's verdict on a clip.
  kind         text not null check (kind in ('report', 'review')),
  clip_key     text not null check (length(clip_key) between 1 and 200),
  fa           text not null check (length(fa) between 1 and 500),
  tr           text not null default '' check (length(tr) <= 500),
  voice        text not null default '' check (length(voice) <= 10),
  verdict      text not null check (verdict in ('ok', 'wrong')),
  suggested_tr text not null default '' check (length(suggested_tr) <= 500),
  comment      text not null default '' check (length(comment) <= 1000),
  user_id      uuid default auth.uid() references auth.users (id) on delete set null,
  status       text not null default 'open' check (status in ('open', 'done', 'dismissed')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (kind, clip_key, user_id)
);
alter table public.pron_feedback enable row level security;

drop policy if exists "read feedback" on public.pron_feedback;
create policy "read feedback" on public.pron_feedback
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_reviewer()));
drop policy if exists "add feedback" on public.pron_feedback;
create policy "add feedback" on public.pron_feedback
  for insert to authenticated with check (
    user_id = (select auth.uid()) and not (select public.is_blocked()) and status = 'open'
    and ((kind = 'report' and verdict = 'wrong') or (kind = 'review' and (select public.is_reviewer())))
  );
drop policy if exists "change feedback" on public.pron_feedback;
create policy "change feedback" on public.pron_feedback
  for update to authenticated
  using ((select public.is_reviewer()) or (user_id = (select auth.uid()) and kind = 'report' and status = 'open'))
  with check ((select public.is_reviewer()) or (user_id = (select auth.uid()) and kind = 'report' and verdict = 'wrong' and status = 'open'));
drop policy if exists "admin deletes feedback" on public.pron_feedback;
create policy "admin deletes feedback" on public.pron_feedback
  for delete to authenticated using ((select public.is_admin()));

revoke insert, update, delete on public.pron_feedback from anon, authenticated;
grant select, delete on public.pron_feedback to authenticated;
grant insert (kind, clip_key, fa, tr, voice, verdict, suggested_tr, comment, user_id, status) on public.pron_feedback to authenticated;
grant update (verdict, suggested_tr, comment, status, updated_at) on public.pron_feedback to authenticated;

-- No flooding: at most 100 reports a day per learner.
create or replace function public.limit_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.kind = 'report' and (select count(*) from public.pron_feedback
      where user_id = new.user_id and kind = 'report' and created_at > now() - interval '1 day') >= 100 then
    raise exception 'too many reports today';
  end if;
  return new;
end $$;
drop trigger if exists limit_reports on public.pron_feedback;
create trigger limit_reports before insert on public.pron_feedback for each row execute function public.limit_reports();

-- Who wrote what, for reviewers and the owner.
drop function if exists public.pron_feedback_list();
create or replace function public.pron_feedback_list()
returns table (id bigint, kind text, clip_key text, fa text, tr text, voice text, verdict text, suggested_tr text,
               comment text, status text, created_at timestamptz, updated_at timestamptz, who text, who_role text, mine boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_reviewer() then raise exception 'not allowed' using errcode = '42501'; end if;
  return query
    select f.id, f.kind, f.clip_key, f.fa, f.tr, f.voice, f.verdict, f.suggested_tr, f.comment, f.status, f.created_at, f.updated_at,
           coalesce(nullif(p.name, ''), p.email, ''), coalesce(p.role, ''), f.user_id = (select auth.uid())
    from public.pron_feedback f left join public.profiles p on p.id = f.user_id
    order by f.updated_at desc;
end $$;

revoke execute on function public.is_reviewer(), public.pron_feedback_list(), public.limit_reports() from public, anon;
grant execute on function public.is_reviewer(), public.pron_feedback_list() to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Weekly league (opt-in leaderboard). Safe to run again.
-- A learner who joins picks a nickname; the app keeps week_start (day number of this week's Monday,
-- days since 1970) and week_xp (XP earned since then) up to date on their own profile.
-- Other members see only nickname and week_xp, through league_board(); nothing else about anyone.
-- Leaving sets league = false and clears the nickname. Deleting the account deletes the profile, so these go too.
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.profiles add column if not exists league boolean not null default false;
alter table public.profiles add column if not exists nickname text;
alter table public.profiles add column if not exists week_start int;
alter table public.profiles add column if not exists week_xp int not null default 0;

alter table public.profiles drop constraint if exists profiles_nickname_check;
alter table public.profiles add constraint profiles_nickname_check
  check (nickname is null or (char_length(nickname) between 2 and 20 and nickname = btrim(nickname)));
alter table public.profiles drop constraint if exists profiles_league_nickname;
alter table public.profiles add constraint profiles_league_nickname check (not league or nickname is not null);
alter table public.profiles drop constraint if exists profiles_week_xp_check;
alter table public.profiles add constraint profiles_week_xp_check check (week_xp between 0 and 100000);

-- Learners may change these four on their own row (the "update own profile" policy limits them to it).
grant update (league, nickname, week_start, week_xp) on public.profiles to authenticated;

-- This week's board: the top 50 members by weekly XP. Only members (not blocked) get rows.
create or replace function public.league_board(week int)
returns table (nickname text, week_xp int, me boolean)
language sql stable security definer set search_path = '' as $$
  select p.nickname, p.week_xp, p.id = (select auth.uid())
  from public.profiles p
  where p.league and not p.blocked and p.nickname is not null and p.week_start = week
    and exists (select 1 from public.profiles m where m.id = (select auth.uid()) and m.league and not m.blocked)
  order by p.week_xp desc, p.nickname
  limit 50
$$;

revoke execute on function public.league_board(int) from public, anon;
grant execute on function public.league_board(int) to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- Easy sign-in: start with just a name (Supabase anonymous sign-ins), or continue with Google / Apple / Facebook.
-- Also switch on in the dashboard: Authentication → Sign In / Providers → "Allow anonymous sign-ins" and
-- "Allow manual linking", and add <appId>://auth to Authentication → URL Configuration → Redirect URLs.
-- Safe to run again.
-- ─────────────────────────────────────────────────────────────────────────────

-- New learners: Google and Facebook send the name as 'full_name' (or 'name'); name-only guests have no email yet.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, coalesce(new.email, ''),
          left(coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), new.raw_user_meta_data ->> 'full_name', ''), 80))
  on conflict (id) do nothing;
  return new;
end $$;

-- A guest who saves their progress with an email or Google (or anyone who changes their email):
-- keep the profile's email in step, and fill in a missing name.
create or replace function public.sync_profile_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles
     set email = coalesce(new.email, ''),
         name = case when coalesce(name, '') = ''
                     then left(coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), new.raw_user_meta_data ->> 'full_name', ''), 80)
                     else name end
   where id = new.id;
  return new;
end $$;
drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated after update of email, raw_user_meta_data on auth.users
  for each row when (old.email is distinct from new.email or old.raw_user_meta_data is distinct from new.raw_user_meta_data)
  execute function public.sync_profile_email();
revoke execute on function public.sync_profile_email() from public, anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- League tiers and friends. Safe to run again. Needs the "Weekly league" section above.
--
-- Tiers: 0 Bronze, 1 Silver, 2 Gold, 3 Saffron, 4 Turquoise, 5 Lapis (profiles.tier).
-- Each week, members are put on boards of about 30 learners of the same tier (league_boards) when they
-- open the league. Once a week is over, the first learner to open the league settles every board of that
-- week (league_roll): the top 7 move up a tier (if they earned some XP), the bottom 5 move down (never below
-- Bronze), and smaller boards move proportionally fewer (league_zone). src/lib/league.ts has the same maths.
-- Weeks are counted as in the app: week = day number (days since 1970) of the Monday that starts it.
-- Other members still see only nickname + weekly XP (league_board).
--
-- Friends: every learner can get a random friend code (profiles.friend_code) to share as an invite link.
-- Following someone needs their code; nobody can be found by email or name. A follow is one-way and private:
-- the person you follow is not told. friends_board() shows, for the people you follow, only their nickname,
-- weekly XP and streak, and only while they are in the league and have not hidden themselves from friends
-- (profiles.friends_visible, a switch on the Account page).
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.league_boards (
  id      bigint generated always as identity primary key,
  week    int not null,
  tier    smallint not null check (tier between 0 and 5),
  size    int not null default 0,
  settled boolean not null default false
);
create index if not exists league_boards_open on public.league_boards (week, tier) where not settled;
-- Only the functions below touch boards: no policies, no grants.
alter table public.league_boards enable row level security;
revoke all on public.league_boards from public, anon, authenticated;

alter table public.profiles add column if not exists tier smallint not null default 0;
alter table public.profiles add column if not exists board_id bigint references public.league_boards (id) on delete set null;
alter table public.profiles add column if not exists last_week int;
alter table public.profiles add column if not exists last_tier smallint;
alter table public.profiles add column if not exists last_rank int;
alter table public.profiles add column if not exists last_size int;
alter table public.profiles add column if not exists last_result text;
alter table public.profiles add column if not exists friend_code text;
alter table public.profiles add column if not exists friends_visible boolean not null default true;
-- Last week's XP, kept when the app starts saving a new week, so a week can be settled after people moved on.
alter table public.profiles add column if not exists prev_week_start int;
alter table public.profiles add column if not exists prev_week_xp int not null default 0;

alter table public.profiles drop constraint if exists profiles_tier_check;
alter table public.profiles add constraint profiles_tier_check check (tier between 0 and 5);
alter table public.profiles drop constraint if exists profiles_last_result_check;
alter table public.profiles add constraint profiles_last_result_check check (last_result is null or last_result in ('up', 'down', 'stay'));
create unique index if not exists profiles_friend_code on public.profiles (friend_code);
create index if not exists profiles_board on public.profiles (board_id);

-- Learners may hide themselves from friends. Tier, board, results and the friend code are set only by the functions below.
grant update (friends_visible) on public.profiles to authenticated;

create or replace function public.keep_prev_week() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.week_start is not null and new.week_start is distinct from old.week_start then
    new.prev_week_start := old.week_start;
    new.prev_week_xp := old.week_xp;
  end if;
  return new;
end $$;
drop trigger if exists keep_prev_week on public.profiles;
create trigger keep_prev_week before update of week_start on public.profiles
  for each row execute function public.keep_prev_week();
revoke execute on function public.keep_prev_week() from public, anon, authenticated;

create table if not exists public.follows (
  id         bigint generated always as identity unique,
  follower   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  followee   uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);
create index if not exists follows_followee on public.follows (followee);
alter table public.follows enable row level security;

-- Learners see and remove only their own follows. New follows go through follow_by_code() (it needs the code).
drop policy if exists "read own follows" on public.follows;
create policy "read own follows" on public.follows
  for select to authenticated using ((select auth.uid()) = follower);
drop policy if exists "delete own follows" on public.follows;
create policy "delete own follows" on public.follows
  for delete to authenticated using ((select auth.uid()) = follower);
revoke all on public.follows from anon, authenticated;
grant select, delete on public.follows to authenticated;

-- Where a place on a board of n learners ends up: 'up', 'down' or 'stay' (rank 1 = most XP).
-- Full boards (30): top 7 up, bottom 5 down; smaller boards proportionally (at least one up from 2 learners).
-- Moving up needs some XP that week; nobody moves above Lapis (5) or below Bronze (0).
create or replace function public.league_zone(rank int, n int, tier int, xp int) returns text
language plpgsql immutable set search_path = '' as $$
declare
  up int := least(7, round(n * 7 / 30.0)::int);
  down int := least(5, round(n * 5 / 30.0)::int);
begin
  if n >= 2 and up = 0 then up := 1; end if;
  down := greatest(0, least(down, n - up));
  if rank <= up and tier < 5 and xp > 0 then return 'up'; end if;
  if rank > n - down and tier > 0 then return 'down'; end if;
  return 'stay';
end $$;

-- Monday (as a day number) of the week the server is in. Supabase runs on UTC.
create or replace function public.league_this_week() returns int
language sql stable set search_path = '' as $$
  select d - ((d + 3) % 7) from (select (current_date - date '1970-01-01') as d) x
$$;

-- Settle the finished boards, then place the caller (a league member) on a board of their tier for this week.
-- `week` is the app's week; it may differ from the server's by one around Sunday midnight.
-- Returns the caller's tier and their last settled week's result. Safe to call as often as you like.
drop function if exists public.league_roll(int);
create or replace function public.league_roll(week int)
returns table (tier int, last_week int, last_tier int, last_rank int, last_size int, last_result text)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  cur int := public.league_this_week();
  w int;
  b record;
  m record;
  bid bigint;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  w := case when league_roll.week in (cur - 7, cur, cur + 7) then league_roll.week else cur end;
  -- One roll at a time, so each board is settled once and filled to about 30.
  perform pg_advisory_xact_lock(hashtext('public.league_roll'));

  for b in select lb.id, lb.week, lb.tier from public.league_boards lb where lb.week < w and not lb.settled order by lb.id loop
    with ranked as (
      select p.id,
             (row_number() over (order by case when p.week_start = b.week then p.week_xp when p.prev_week_start = b.week then p.prev_week_xp else 0 end desc, p.nickname, p.id))::int as r,
             (count(*) over ())::int as n,
             case when p.week_start = b.week then p.week_xp when p.prev_week_start = b.week then p.prev_week_xp else 0 end as xp
      from public.profiles p
      where p.board_id = b.id and p.league and p.nickname is not null
    ), res as (
      select k.id, k.r, k.n, public.league_zone(k.r, k.n, b.tier, k.xp) as z from ranked k
    )
    update public.profiles p
       set last_week = b.week, last_tier = b.tier, last_rank = res.r, last_size = res.n, last_result = res.z,
           tier = least(5, greatest(0, b.tier + case res.z when 'up' then 1 when 'down' then -1 else 0 end)),
           board_id = null
      from res where p.id = res.id;
    update public.profiles p set board_id = null where p.board_id = b.id;  -- members who left the league that week
    update public.league_boards lb set settled = true where lb.id = b.id;
  end loop;

  select p.tier as t, p.board_id as bid, p.league as joined, p.blocked as blocked, p.nickname as nick, bb.week as bweek
    into m
    from public.profiles p left join public.league_boards bb on bb.id = p.board_id
   where p.id = me;

  if m.joined and not m.blocked and m.nick is not null and (m.bid is null or m.bweek <> w)
     and not exists (select 1 from public.league_boards lb where lb.week = w and lb.settled) then
    select lb.id into bid from public.league_boards lb
     where lb.week = w and lb.tier = m.t and not lb.settled and lb.size < 30
     order by lb.id limit 1;
    if bid is null then
      insert into public.league_boards as lb (week, tier) values (w, m.t) returning lb.id into bid;
    end if;
    update public.league_boards lb set size = lb.size + 1 where lb.id = bid;
    update public.profiles p set board_id = bid where p.id = me;
  end if;

  return query select p.tier::int, p.last_week, p.last_tier::int, p.last_rank, p.last_size, p.last_result
    from public.profiles p where p.id = me;
end $$;

-- This week's board: once the caller has a board for this week (league_roll), only the learners on it;
-- before that (or without the tiers), every member, as before. Still only nickname and weekly XP.
create or replace function public.league_board(week int)
returns table (nickname text, week_xp int, me boolean)
language sql stable security definer set search_path = '' as $$
  select p.nickname, case when p.week_start = league_board.week then p.week_xp else 0 end, p.id = (select auth.uid())
  from public.profiles p, public.profiles m
  left join public.league_boards mb on mb.id = m.board_id
  where m.id = (select auth.uid()) and m.league and not m.blocked
    and p.league and not p.blocked and p.nickname is not null
    and case when mb.week = league_board.week then p.board_id = m.board_id else p.week_start = league_board.week end
  order by 2 desc, p.nickname
  limit 50
$$;

-- A new random friend code: 8 characters without look-alikes (no 0/O, 1/I/L).
create or replace function public.new_friend_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  b bytea;
  c text;
  i int;
begin
  loop
    b := uuid_send(gen_random_uuid());
    c := '';
    foreach i in array array[0, 1, 2, 3, 4, 5, 10, 11] loop  -- the fully random bytes of a v4 uuid
      c := c || substr(abc, 1 + get_byte(b, i) % 31, 1);
    end loop;
    exit when not exists (select 1 from public.profiles p where p.friend_code = c);
  end loop;
  return c;
end $$;

-- The caller's friend code (made on first use; renew = a new code, so old invite links stop working)
-- and whether friends can see them.
create or replace function public.my_friend_code(renew boolean default false)
returns table (code text, visible boolean)
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid());
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  update public.profiles p set friend_code = public.new_friend_code()
   where p.id = me and (p.friend_code is null or my_friend_code.renew);
  return query select p.friend_code, p.friends_visible from public.profiles p where p.id = me;
end $$;

-- Who an invite code belongs to (nickname only), if they can be followed; and whether the caller already follows them.
create or replace function public.friend_preview(code text)
returns table (nickname text, following boolean, mine boolean)
language sql stable security definer set search_path = '' as $$
  select p.nickname,
         exists (select 1 from public.follows f where f.follower = (select auth.uid()) and f.followee = p.id),
         p.id = (select auth.uid())
  from public.profiles p
  where (select auth.uid()) is not null and p.friend_code = upper(friend_preview.code)
    and (p.id = (select auth.uid()) or (p.league and p.friends_visible and not p.blocked and p.nickname is not null))
$$;

-- Follow the learner with this friend code. Returns their nickname.
create or replace function public.follow_by_code(code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  who uuid;
  nick text;
begin
  if me is null or public.is_blocked() then raise exception 'not allowed' using errcode = '42501'; end if;
  select p.id, p.nickname into who, nick from public.profiles p
   where p.friend_code = upper(follow_by_code.code) and p.id <> me
     and p.league and p.friends_visible and not p.blocked and p.nickname is not null;
  if who is null then raise exception 'no learner with this code' using errcode = 'P0002'; end if;
  if (select count(*) from public.follows f where f.follower = me) >= 200 then
    raise exception 'you follow too many learners' using errcode = '54000';
  end if;
  insert into public.follows (follower, followee) values (me, who) on conflict do nothing;
  return nick;
end $$;

create or replace function public.unfollow(fid bigint) returns void
language sql security definer set search_path = '' as $$
  delete from public.follows f where f.id = unfollow.fid and f.follower = (select auth.uid())
$$;

-- A whole number from saved progress (0 when missing or not a number).
create or replace function public.json_int(j jsonb, k text) returns int
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(j -> k) = 'number' then least(2147483647, greatest(0, floor((j ->> k)::numeric)))::int else 0 end
$$;

-- The people the caller follows (in the league and visible) and the caller, with weekly XP and the streak as it
-- stands on `today` (the app's day number; one missed day is still alive while a streak freeze is held).
create or replace function public.friends_board(week int, today int)
returns table (fid bigint, nickname text, week_xp int, streak int, me boolean)
language sql stable security definer set search_path = '' as $$
  with d as (
    select case when friends_board.today between x.s - 1 and x.s + 1 then friends_board.today else x.s end as t
    from (select (current_date - date '1970-01-01') as s) x
  ), people as (
    select f.id as fid, p.id as pid, false as mine
      from public.follows f join public.profiles p on p.id = f.followee
     where f.follower = (select auth.uid()) and p.league and p.friends_visible and not p.blocked and p.nickname is not null
    union all
    select null::bigint, p.id, true from public.profiles p where p.id = (select auth.uid()) and p.league and p.nickname is not null
  )
  select x.fid, p.nickname, case when p.week_start = friends_board.week then p.week_xp else 0 end,
         case when public.json_int(g.data, 'lastDay') >= d.t - 1
                or (public.json_int(g.data, 'lastDay') = d.t - 2 and public.json_int(g.data, 'freezes') > 0)
              then public.json_int(g.data, 'streak') else 0 end,
         x.mine
  from people x join public.profiles p on p.id = x.pid left join public.progress g on g.user_id = p.id cross join d
  where not public.is_blocked()
  order by 3 desc, 2
  limit 201
$$;

revoke execute on function public.league_zone(int, int, int, int), public.league_this_week(), public.league_roll(int),
  public.new_friend_code(), public.my_friend_code(boolean), public.friend_preview(text), public.follow_by_code(text),
  public.unfollow(bigint), public.json_int(jsonb, text), public.friends_board(int, int) from public, anon;
grant execute on function public.league_roll(int), public.my_friend_code(boolean), public.friend_preview(text),
  public.follow_by_code(text), public.unfollow(bigint), public.friends_board(int, int) to authenticated;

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
