# Classes: teachers, join codes, homework and a class progress page
Branch: `feat/classes`. Supabase. There is no DB access here: write SQL and the owner runs it.

Features:
- Any non-anonymous user can create a class and gets a join code and link (#/join/CODE). Students join with an account; guests keep their progress.
- Class page: display name, last active, streak, weekly XP, lessons done per level, words learned, most-missed words, exam results.
- Homework: the teacher assigns units or lessons with an optional due date. Students see it on home; the teacher sees who finished.
- Students can leave; teachers can remove students and archive a class.
- Everything is hidden when accounts are disabled.

SQL:
- In `supabase/schema.sql` (idempotent) and in `supabase/migrations/2026-12-03-classes.sql`.
- RLS on every table.
- Teachers read progress only through a SECURITY DEFINER function that returns display names and the needed fields, never emails.
- Joining by code goes through a SECURITY DEFINER rpc.
- Explicit GRANTs. Put a comment on each policy.

The PR body must say that the migration has to run in Supabase BEFORE merging.
