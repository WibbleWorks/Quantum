-- =============================================================================
-- Quantum Computing Course - Supabase schema + RLS policies
-- =============================================================================
--
-- Run this in the Supabase SQL editor (Dashboard > SQL Editor > New query)
-- after creating your project. Idempotent-ish; safe to re-run after edits.
-- It creates:
--
--   1. `progress` table — one row per user, scoped by RLS so a learner can
--      only read/update/insert their own row. Stores the full progress blob
--      (completedLessons, scores, weakAreas, timeSpent, confidenceLevels)
--      plus per-lesson quiz history for cohort analytics.
--
--   2. `quiz_attempts` table — one row per quiz attempt (pass OR fail),
--      school-style audit trail. Lets an instructor answer "how many
--      learners passed L11 on first attempt?" without scraping the
--      progress blob JSONB.
--
--   3. RLS policies: authenticated users can CRUD only their own rows.
--      Anonymous browsers can't read anything.
--
--   4. `progress_admin_view` — a read-only view that exposes progress
--      rows WITHOUT the user_id (privacy-preserving) so an instructor
--      can ask aggregate questions. Gated to a `course_admin` claim
--      (see docs/SUPABASE_SETUP.md for how to grant that to your account).
--
--   5. A trigger that auto-creates a `progress` row on first sign-in,
--      so a learner never has to "initialise" their progress.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Extensions
-- -----------------------------------------------------------------------------
-- pgcrypto is needed for `gen_random_uuid()` and is enabled by default on
-- Supabase; run `create extension if not exists pgcrypto;` here is harmless.
create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. progress table — one row per learner, scoped by RLS
-- -----------------------------------------------------------------------------
create table if not exists public.progress (
    user_id             uuid primary key references auth.users (id) on delete cascade,
    created_at          timestamptz not null default now(),
    updated_at          timestamptz not null default now(),

    -- The exact localStorage blob the offline course already saves. Let the
    -- client treat it as opaque (the client is the source of truth for the
    -- shape) so schema changes to the blob don't require a SQL migration.
    completed_lessons   text[]  not null default '{}',
    scores              jsonb   not null default '{}'::jsonb,
    weak_areas          text[]  not null default '{}',
    time_spent_seconds  integer not null default 0,
    confidence_levels   jsonb   not null default '{}'::jsonb,

    -- Verbose version of the same blob, kept for forensics / migrations.
    blob                jsonb   not null default '{}'::jsonb
);

comment on table public.progress is
    'Per-learner progress for the Quantum Computing course. One row per user, '
    'enforced by RLS so a learner can only read/write their own row.';

-- Auto-update updated_at on every UPDATE.
create or replace function public.touch_progress_updated_at()
returns trigger language plpgsql as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists trg_progress_touch on public.progress;
create trigger trg_progress_touch
    before update on public.progress
    for each row execute function public.touch_progress_updated_at();

-- -----------------------------------------------------------------------------
-- 2. quiz_attempts table — one row per quiz attempt, school-style audit trail
-- -----------------------------------------------------------------------------
create table if not exists public.quiz_attempts (
    id              uuid primary key default gen_random_uuid(),
    user_id         uuid       not null references auth.users (id) on delete cascade,
    lesson_id       text       not null,
    attempt_number  integer    not null,          -- 1-based per user/lesson
    score_pct       integer    not null,          -- 0..100
    passed          boolean    not null,
    weak_concepts   text[]     not null default '{}',
    mastered_concepts text[]   not null default '{}',
    question_count  integer    not null,
    duration_seconds integer   not null default 0,
    created_at      timestamptz not null default now()
);

comment on table public.quiz_attempts is
    'Per-learner, per-quiz audit trail for cohort analytics. Each row is one '
    'quiz attempt (pass or fail). Lets instructors answer aggregate questions '
    '(pass rate by lesson, first-attempt-vs-retry, concept mastery) without '
    'scraping the JSONB progress blob.';

create index if not exists idx_quiz_attempts_user_lesson
    on public.quiz_attempts (user_id, lesson_id, created_at desc);
create index if not exists idx_quiz_attempts_lesson
    on public.quiz_attempts (lesson_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 3. Row-Level Security
-- -----------------------------------------------------------------------------
-- IMPORTANT: by default, Supabase tables are created with RLS OFF and
-- `service_role` can read them. We turn RLS ON and write per-user policies so
-- the `anon`/`authenticated` keys (the ones the browser client uses) can
-- only touch their own row. The `service_role` key (never shipped to the
-- browser) bypasses RLS.

alter table public.progress          enable row level security;
alter table public.quiz_attempts     enable row level security;

--progress: SELECT, INSERT, UPDATE, DELETE only your own row.
drop policy if exists "progress_select_own"  on public.progress;
create policy "progress_select_own"
    on public.progress for select
    to authenticated
    using ( (select auth.uid()) = user_id );

drop policy if exists "progress_insert_own"  on public.progress;
create policy "progress_insert_own"
    on public.progress for insert
    to authenticated
    with check ( (select auth.uid()) = user_id );

drop policy if exists "progress_update_own"  on public.progress;
create policy "progress_update_own"
    on public.progress for update
    to authenticated
    using      ( (select auth.uid()) = user_id )
    with check ( (select auth.uid()) = user_id );

drop policy if exists "progress_delete_own"  on public.progress;
create policy "progress_delete_own"
    on public.progress for delete
    to authenticated
    using ( (select auth.uid()) = user_id );

-- quiz_attempts: SELECT own rows only; INSERT own rows only.
-- (UPDATE / DELETE attempts blocked — keep the audit trail immutable.)
drop policy if exists "quiz_attempts_select_own" on public.quiz_attempts;
create policy "quiz_attempts_select_own"
    on public.quiz_attempts for select
    to authenticated
    using ( (select auth.uid()) = user_id );

drop policy if exists "quiz_attempts_insert_own" on public.quiz_attempts;
create policy "quiz_attempts_insert_own"
    on public.quiz_attempts for insert
    to authenticated
    with check ( (select auth.uid()) = user_id );

-- -----------------------------------------------------------------------------
-- 4. Auto-create a `progress` row on first sign-in (trigger)
-- -----------------------------------------------------------------------------
-- Lets the browser simple-upsert on every saveProgress without checking
-- existence first.

create or replace function public.ensure_progress_row()
returns trigger language plpgsql security definer set search_path = public as $$
begin
    insert into public.progress (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
    return new;
end;
$$;

drop trigger if exists trg_ensure_progress_row on auth.users;
create trigger trg_ensure_progress_row
    after insert on auth.users
    for each row execute function public.ensure_progress_row();

-- -----------------------------------------------------------------------------
-- 5. progress_admin_view — read-only aggregate view for instructors.
-- -----------------------------------------------------------------------------
-- Exposes progress rows WITHOUT the user_id, so privacy is preserved if an
-- instructor only has the `course_admin` claim. The view is readable only by
-- users carrying `role.course_admin = true` in their JWT (see
-- docs/SUPABASE_SETUP.md for how to grant that claim to your account).
--
-- This view OBFUSCATES user_id by replacing it with a stable hash so the same
-- learner appears as the same pseudonymous id across rows but cannot be
-- joined back to auth.users.email via the client. Instructors CAN be given
-- the `service_role` key (out-of-band) for lookups by real email if needed.

-- Helper to count keys in a jsonb object. MUST be defined before the view
-- that uses it: PostgreSQL resolves function names at view-creation time
-- (Dec 2026 review fix — the old ordering aborted the script mid-deploy).
create or replace function jsonb_object_keys_count(j jsonb)
returns integer language sql immutable as $$
    select count(*)::integer from jsonb_object_keys(j);
$$;

-- Drop + recreate (not create-or-replace): the old view had a `blob` column
-- and CREATE OR REPLACE VIEW cannot remove columns on an existing view.
drop view if exists public.progress_admin_view;

-- Dec 2026 review fix (2nd pass): PostgreSQL row-level policies cannot be
-- created on a VIEW ("... is not a table") — doing so aborted this script
-- before cohort_pass_rate was defined. Filter the rows inside the view using
-- the caller's JWT claim instead, and make grants explicit so anon has no
-- access at all.
create view public.progress_admin_view as
select
    encode(digest(user_id::text, 'sha256'), 'hex') as learner_pseudonym,
    created_at,
    updated_at,
    cardinality(completed_lessons) as completed_count,
    cardinality(weak_areas)       as weak_count,
    time_spent_seconds,
    jsonb_object_keys_count(scores) as scored_lessons_count
from public.progress
where coalesce((select auth.jwt() -> 'app_metadata' -> 'role' ->> 'course_admin')::boolean, false) = true;
-- Dec 2026 review fix: `blob` removed from the view. It carried the verbatim
-- per-learner scores/confidence JSON, undercutting the pseudonymization.
--
-- Supabase surfaces raw_app_meta_data under the JWT's `app_metadata` claim;
-- the top-level `role` claim is the DB role ("authenticated"). The view runs
-- with the owner's rights, so the WHERE clause (not a table policy) is what
-- restricts which rows a caller can see.

alter view public.progress_admin_view owner to postgres;
revoke all on public.progress_admin_view from anon, authenticated;
grant select on public.progress_admin_view to authenticated;

-- -----------------------------------------------------------------------------
-- 6. Optional: stored function for cohort pass-rate.
-- Dec 2026 review fix: the claim check now actually lives INSIDE the function
-- (the old comment promised it; the body had none, so anon callers got real
-- aggregates). Non-admins get zero rows.
-- -----------------------------------------------------------------------------
create or replace function public.cohort_pass_rate(target_lesson text)
returns table (lesson_id text, attempts integer, distinct_learners integer,
                passed integer, pass_rate numeric)
language sql security definer set search_path = public as $$
    with caller as (
        select coalesce(
            (select auth.jwt() -> 'app_metadata' -> 'role' ->> 'course_admin')::boolean,
            false
        ) as is_admin
    )
    select
        q.lesson_id,
        count(*)::integer as attempts,
        count(distinct q.user_id)::integer as distinct_learners,
        count(*) filter (where q.passed)::integer as passed,
        case when count(*) > 0
             then round(100.0 * count(*) filter (where q.passed) / count(*), 1)
             else 0 end as pass_rate
    from public.quiz_attempts q cross join caller
    where q.lesson_id = target_lesson
      and caller.is_admin
    group by q.lesson_id;
$$;

-- RLS on SECURITY DEFINER functions is bypassed, so we add an explicit
-- claim check inside the function: anyone calling it must carry the admin
-- claim or the result is empty. (We allow it to *run* but it returns no rows
-- for non-admins -- safer than REVOKE which throws a permission error.)
-- For a true block, use:
-- revoke execute on function public.cohort_pass_rate(text) from anon, authenticated;
-- grant  execute on function public.cohort_pass_rate(text) to authenticated;
-- (Supabase grants execute to anon+authenticated by default; we leave that
-- since the function returns no rows for non-admins anyway.)

-- Done. To verify:
--   select * from public.progress limit 1;          -- should fail without a user context
--   select * from public.progress_admin_view;       -- should fail unless you set the admin claim
--   select * from public.cohort_pass_rate('quantum_mechanics_intro');
-- =============================================================================