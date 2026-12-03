-- ─────────────────────────────────────────────────────────────────────────────
-- Classes: teachers, join codes, homework and a class progress page. Safe to run again.
-- Needs the earlier sections of supabase/schema.sql (profiles, progress, is_blocked(), json_int()).
-- Run in the Supabase dashboard: SQL Editor → New query → paste → Run.
--
-- Nothing is granted to anon. Every table has row level security; the policies are:
--   classes
--     "teacher reads own classes"         select: only rows where teacher = you.
--     "teacher changes own classes"       update (only name, archived are granted): only your own classes.
--     (no insert/delete policy)           new classes only through create_class(); a teacher's classes go when
--                                         their account is deleted (on delete cascade).
--   class_members
--     "read own or taught memberships"    select: your own memberships, or the members of a class you teach.
--     "leave or remove"                   delete: a student leaves (own row) or a teacher removes one of their students.
--     (no insert/update policy)           joining only through join_class(), which needs the code.
--   homework
--     "teacher or student reads homework" select: the class's teacher and its students.
--     "teacher adds homework"             insert: the class's teacher, not blocked, class not archived.
--     "teacher changes homework"          update (only items, due are granted): the class's teacher.
--     "teacher deletes homework"          delete: the class's teacher.
--
-- Students never read the classes table or anyone's progress: they get class and teacher display names from
-- security definer functions (class_preview, student_classes, student_homework) that only return their own classes.
-- Teachers see students' learning only through class_progress() (security definer): it checks the caller teaches
-- that class and returns display name, last active, streak, weekly XP, finished lessons, passed level tests, words
-- learned and the 8 most-missed words. Never an email, never the raw progress document, never another class.
-- Creating a class and joining one need a saved account (not a name-only anonymous guest) and an unblocked profile.
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.classes (
  id         uuid primary key default gen_random_uuid(),
  teacher    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 60 and name = btrim(name)),
  -- 6 characters without look-alikes (no 0/O, 1/I/L), like friend codes.
  code       text not null unique check (code ~ '^[A-HJKMNP-Z2-9]{6}$'),
  -- PersianMeow and Bego Ciao share this project; a class belongs to the app it was made in.
  app        text not null default 'persianmeow' check (app in ('persianmeow', 'begociao')),
  archived   boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists classes_teacher on public.classes (teacher);

create table if not exists public.class_members (
  class_id  uuid not null references public.classes (id) on delete cascade,
  user_id   uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);
create index if not exists class_members_user on public.class_members (user_id);

-- A homework list: 1 to 40 strings, each a unit id ('a1-greetings') or a lesson key ('a1-greetings/words-1').
create or replace function public.homework_items_ok(j jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(j) = 'array' and jsonb_array_length(j) between 1 and 40
     and not exists (select 1 from jsonb_array_elements(j) e
                      where jsonb_typeof(e) <> 'string' or char_length(e #>> '{}') not between 1 and 80)
$$;

create table if not exists public.homework (
  id         bigint generated always as identity primary key,
  class_id   uuid not null references public.classes (id) on delete cascade,
  items      jsonb not null check (public.homework_items_ok(items)),
  due        date,
  created_at timestamptz not null default now()
);
create index if not exists homework_class on public.homework (class_id);

-- Helpers for the policies (security definer, so policies on one table can look at another without recursion).
create or replace function public.teaches_class(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.classes c where c.id = cid and c.teacher = (select auth.uid()))
$$;
create or replace function public.in_class(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.class_members m where m.class_id = cid and m.user_id = (select auth.uid()))
$$;
-- Signed in with an email / Google… (a name-only guest is an anonymous account).
create or replace function public.is_saved_account() returns boolean
language sql stable set search_path = '' as $$
  select (select auth.uid()) is not null and not coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false)
$$;
-- A JSON object from saved progress, or {} when it is missing or not an object.
create or replace function public.json_obj(j jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(j) = 'object' then j else '{}'::jsonb end
$$;

alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.homework enable row level security;

-- classes: the teacher reads and renames / archives their own classes. No direct insert or delete.
drop policy if exists "teacher reads own classes" on public.classes;
create policy "teacher reads own classes" on public.classes
  for select to authenticated using (teacher = (select auth.uid()));
drop policy if exists "teacher changes own classes" on public.classes;
create policy "teacher changes own classes" on public.classes
  for update to authenticated using (teacher = (select auth.uid())) with check (teacher = (select auth.uid()));

-- class_members: own memberships (student), or the members of a class you teach (teacher). Delete = leave / remove.
drop policy if exists "read own or taught memberships" on public.class_members;
create policy "read own or taught memberships" on public.class_members
  for select to authenticated using (user_id = (select auth.uid()) or public.teaches_class(class_id));
drop policy if exists "leave or remove" on public.class_members;
create policy "leave or remove" on public.class_members
  for delete to authenticated using (user_id = (select auth.uid()) or public.teaches_class(class_id));

-- homework: the class's teacher writes it (not in an archived class, not when blocked); its students read it.
drop policy if exists "teacher or student reads homework" on public.homework;
create policy "teacher or student reads homework" on public.homework
  for select to authenticated using (public.teaches_class(class_id) or public.in_class(class_id));
drop policy if exists "teacher adds homework" on public.homework;
create policy "teacher adds homework" on public.homework
  for insert to authenticated with check (
    public.teaches_class(class_id) and not (select public.is_blocked())
    and not exists (select 1 from public.classes c where c.id = homework.class_id and c.archived)
  );
drop policy if exists "teacher changes homework" on public.homework;
create policy "teacher changes homework" on public.homework
  for update to authenticated using (public.teaches_class(class_id)) with check (public.teaches_class(class_id));
drop policy if exists "teacher deletes homework" on public.homework;
create policy "teacher deletes homework" on public.homework
  for delete to authenticated using (public.teaches_class(class_id));

revoke all on public.classes, public.class_members, public.homework from anon, authenticated;
grant select on public.classes to authenticated;
grant update (name, archived) on public.classes to authenticated;
grant select, delete on public.class_members to authenticated;
grant select, delete on public.homework to authenticated;
grant insert (class_id, items, due) on public.homework to authenticated;
grant update (items, due) on public.homework to authenticated;

-- A new random class code: 6 characters without look-alikes.
create or replace function public.new_class_code() returns text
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
    foreach i in array array[0, 1, 2, 3, 4, 5] loop  -- fully random bytes of a v4 uuid
      c := c || substr(abc, 1 + get_byte(b, i) % 31, 1);
    end loop;
    exit when not exists (select 1 from public.classes k where k.code = c);
  end loop;
  return c;
end $$;

-- Start a class. Anyone with a saved account (not blocked) can teach; at most 30 open classes each.
create or replace function public.create_class(name text, app text default 'persianmeow')
returns table (id uuid, code text)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  clean text := btrim(coalesce(create_class.name, ''));
  new_id uuid;
  new_code text;
begin
  if not public.is_saved_account() then raise exception 'saved account needed' using errcode = '42501'; end if;
  if public.is_blocked() then raise exception 'not allowed' using errcode = '42501'; end if;
  if char_length(clean) not between 1 and 60 then raise exception 'class name must be 1 to 60 characters' using errcode = '22023'; end if;
  if (select count(*) from public.classes c where c.teacher = me and not c.archived) >= 30 then
    raise exception 'too many classes' using errcode = '54000';
  end if;
  perform pg_advisory_xact_lock(hashtext('public.new_class_code'));  -- two classes never get the same code
  insert into public.classes as c (teacher, name, code, app)
  values (me, clean, public.new_class_code(), case when create_class.app = 'begociao' then 'begociao' else 'persianmeow' end)
  returning c.id, c.code into new_id, new_code;
  return query select new_id, new_code;
end $$;

-- The caller's classes as a teacher, with how many students each has.
create or replace function public.teacher_classes()
returns table (id uuid, name text, code text, app text, archived boolean, created_at timestamptz, students int)
language sql stable security definer set search_path = '' as $$
  select c.id, c.name, c.code, c.app, c.archived, c.created_at,
         (select count(*)::int from public.class_members m where m.class_id = c.id)
  from public.classes c
  where c.teacher = (select auth.uid())
  order by c.archived, c.created_at desc
$$;

-- What a join code opens (class name and teacher's display name), for the join page. Nothing for archived classes.
create or replace function public.class_preview(code text, app text default 'persianmeow')
returns table (class_name text, teacher_name text, member boolean, mine boolean)
language sql stable security definer set search_path = '' as $$
  select c.name, coalesce(nullif(btrim(p.name), ''), p.nickname, ''),
         exists (select 1 from public.class_members m where m.class_id = c.id and m.user_id = (select auth.uid())),
         c.teacher = (select auth.uid())
  from public.classes c left join public.profiles p on p.id = c.teacher
  where (select auth.uid()) is not null and c.code = upper(class_preview.code) and not c.archived
    and c.app = class_preview.app
$$;

-- Join a class with its code. Needs a saved account; at most 200 students a class and 20 classes a student.
create or replace function public.join_class(code text, app text default 'persianmeow')
returns table (class_id uuid, class_name text, teacher_name text)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  k record;
begin
  if not public.is_saved_account() then raise exception 'saved account needed' using errcode = '42501'; end if;
  if public.is_blocked() then raise exception 'not allowed' using errcode = '42501'; end if;
  select c.id, c.name, c.teacher, coalesce(nullif(btrim(p.name), ''), p.nickname, '') as tname into k
    from public.classes c left join public.profiles p on p.id = c.teacher
   where c.code = upper(join_class.code) and not c.archived and c.app = join_class.app;
  if not found then raise exception 'no class with this code' using errcode = 'P0002'; end if;
  if k.teacher = me then raise exception 'this is your own class' using errcode = '22023'; end if;
  if not exists (select 1 from public.class_members m where m.class_id = k.id and m.user_id = me) then
    if (select count(*) from public.class_members m where m.class_id = k.id) >= 200 then
      raise exception 'class is full' using errcode = '54000';
    end if;
    if (select count(*) from public.class_members m where m.user_id = me) >= 20 then
      raise exception 'too many classes' using errcode = '54000';
    end if;
    insert into public.class_members (class_id, user_id) values (k.id, me) on conflict do nothing;
  end if;
  return query select k.id, k.name, k.tname;
end $$;

-- The caller's classes as a student (open ones of this app), with the teacher's display name.
create or replace function public.student_classes(app text default 'persianmeow')
returns table (class_id uuid, class_name text, teacher_name text, joined_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id, c.name, coalesce(nullif(btrim(p.name), ''), p.nickname, ''), m.joined_at
  from public.class_members m
  join public.classes c on c.id = m.class_id
  left join public.profiles p on p.id = c.teacher
  where m.user_id = (select auth.uid()) and not c.archived and c.app = student_classes.app
  order by m.joined_at
$$;

-- The caller's homework as a student: open classes of this app, not more than two weeks past due, newest first.
create or replace function public.student_homework(app text default 'persianmeow')
returns table (id bigint, class_id uuid, class_name text, teacher_name text, items jsonb, due date, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select h.id, c.id, c.name, coalesce(nullif(btrim(p.name), ''), p.nickname, ''), h.items, h.due, h.created_at
  from public.class_members m
  join public.classes c on c.id = m.class_id
  join public.homework h on h.class_id = c.id
  left join public.profiles p on p.id = c.teacher
  where m.user_id = (select auth.uid()) and not c.archived and c.app = student_homework.app
    and (h.due is null or h.due >= current_date - 14)
  order by h.created_at desc
  limit 20
$$;

-- The class page: one row per student of a class the caller teaches. `week` is the app's Monday (day number),
-- `today` the app's day number (for the streak, as on the friends board). Display name only: never the email.
create or replace function public.class_progress(cid uuid, week int, today int)
returns table (user_id uuid, name text, joined_at timestamptz, last_seen timestamptz, last_day int, streak int,
               week_xp int, xp int, done jsonb, passed jsonb, learned int, weak jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare
  t int;
  s int := current_date - date '1970-01-01';
begin
  if not public.teaches_class(cid) or public.is_blocked() then raise exception 'not allowed' using errcode = '42501'; end if;
  t := case when class_progress.today between s - 1 and s + 1 then class_progress.today else s end;
  return query
    select m.user_id,
           coalesce(nullif(btrim(p.name), ''), p.nickname, ''),
           m.joined_at, p.last_seen,
           public.json_int(g.data, 'lastDay'),
           case when public.json_int(g.data, 'lastDay') >= t - 1
                  or (public.json_int(g.data, 'lastDay') = t - 2 and public.json_int(g.data, 'freezes') > 0)
                then public.json_int(g.data, 'streak') else 0 end,
           (select coalesce(sum(least(100000, greatest(0, floor((d.value #>> '{}')::numeric)))), 0)::int
              from jsonb_each(public.json_obj(g.data -> 'days')) d
             where (case when d.key ~ '^[0-9]{1,7}$' then d.key::int else -1 end) between class_progress.week and class_progress.week + 6
               and jsonb_typeof(d.value) = 'number'),
           public.json_int(g.data, 'xp'),
           public.json_obj(g.data -> 'done'),
           public.json_obj(g.data -> 'passed'),
           (select count(*)::int from jsonb_each(public.json_obj(g.data -> 'cards')) c
             where public.json_int(c.value, 'box') >= 2),
           coalesce((select jsonb_agg(jsonb_build_object('key', w.key, 'missed', w.missed) order by w.missed desc, w.key)
                       from (select c.key, public.json_int(c.value, 'missed') as missed
                               from jsonb_each(public.json_obj(g.data -> 'cards')) c
                              where public.json_int(c.value, 'missed') > 0
                              order by 2 desc, 1 limit 8) w), '[]'::jsonb)
    from public.class_members m
    left join public.profiles p on p.id = m.user_id
    left join public.progress g on g.user_id = m.user_id
    where m.class_id = cid
    order by 2, m.joined_at;
end $$;

revoke execute on function public.homework_items_ok(jsonb), public.teaches_class(uuid), public.in_class(uuid),
  public.is_saved_account(), public.json_obj(jsonb), public.new_class_code(), public.create_class(text, text),
  public.teacher_classes(), public.class_preview(text, text), public.join_class(text, text),
  public.student_classes(text), public.student_homework(text), public.class_progress(uuid, int, int) from public, anon;
revoke execute on function public.new_class_code(), public.json_obj(jsonb) from authenticated;
grant execute on function public.homework_items_ok(jsonb), public.teaches_class(uuid), public.in_class(uuid),
  public.is_saved_account(), public.create_class(text, text), public.teacher_classes(), public.class_preview(text, text),
  public.join_class(text, text), public.student_classes(text), public.student_homework(text),
  public.class_progress(uuid, int, int) to authenticated;
