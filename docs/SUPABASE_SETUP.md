# Supabase Setup — enabling social login + cross-device progress sync

**Date:** 2026-07-26
**Scope:** turning the static course into a multi-user install with Google / GitHub / email-magic-link sign-in, server-side progress storage, and an admin cohort view. Reads `supabase/schema.sql`, wires `quantum-course/supabase.js` + `quantum-course/supabase-config.js`.

The course is offline-first: until you complete this setup, learners' progress is stored in browser `localStorage` (lost on browser-clear / device-switch / private mode). After setup, a learner who signs in sees their cross-device progress the next time they sign in from anywhere.

---

## 1. Create a Supabase project

1. Sign up at <https://supabase.com/dashboard> (free tier covers hundreds of users).
2. New project → pick a name, region, and a strong DB password (save it somewhere safe — though you won't need it for the browser client).
3. Wait ~1 minute for it to provision. Note the **Project URL** in *Project Settings → API*.

## 2. Run the schema

1. In the dashboard: **SQL Editor → New query**.
2. Paste the contents of **`supabase/schema.sql`** from this repo (commit `…`, file is ~5 KB).
3. **Run**. It is mostly idempotent (`drop policy if exists / create policy`) and safe to re-run after edits.
4. Verify:
   - `select * from public.progress limit 1;` — should succeed and return no rows (RLS blocks anonymous reads, but the SQL Editor runs as the postgres superuser so it sees the table empty).
   - `select * from public.progress_admin_view;` — empty rows until learners sync.

The schema creates:
- **`public.progress`** — one row per learner (UUID primary key = `auth.users.id`); RLS so a learner can only read/update/insert their row.
- **`public.quiz_attempts`** — one row per quiz attempt (pass OR fail); RLS read-only on your own rows, insert-only on attempts (auditable, can't rewrite history).
- **Trigger** `trg_ensure_progress_row` so a `progress` row is auto-created on first sign-in — saves the client having to do an insert-before-upsert dance.
- **View** `public.progress_admin_view` — aggregate rows *without* `user_id` (privacy-preserving:learner status visible only by their pseudonymised SHA-256 hash). Gated to learners carrying the `course_admin` claim (see §5).
- **Function** `public.cohort_pass_rate(target_lesson)` — pass-rate per lesson over the `quiz_attempts` audit table.

## 3. Enable the three auth providers

In **Authentication → Providers**:

- **Email** — already enabled by default. Confirm "Email auth" is toggled on. This is the magic-link path (`signInWithOtp({email})`) — passwordless, no extra setup.
- **Google** — click enable, follow the wizard. You'll create an OAuth consent screen + client in Google Cloud Console, paste the client id/secret back here, and add Supabase's callback URL (`https://<your-project>.supabase.co/auth/v1/callback`) to Google's authorised redirect URIs. ~10 minutes.
- **GitHub** — click enable. Create a GitHub OAuth App under <https://github.com/settings/developers> → "OAuth Apps" → New. Homepage URL = where you'll host the course (e.g. `https://yourname.github.io/quantum-course/` or your custom domain); Authorization callback URL = the Supabase callback above. Paste the GitHub client id/secret into Supabase's provider config. ~5 minutes.

For each provider, **Site URL** under *Authentication → URL configuration* must list the origin where the static site is hosted (e.g. `https://yourname.github.io`). The `supabase.js` client sets `redirectTo: window.location.origin + window.location.pathname` so the user bounces back to whatever page they were on after the OAuth handshake.

**Tip** — for local development you want both `http://localhost:8000` and your production origin in the **Redirect URLs** list. Supabase lets you have many.

## 4. Paste the project URL + anon key into the course

Edit **`quantum-course/supabase-config.js`**:

```js
window.QUANTUM_SUPABASE_CONFIG = {
    url:    'https://abcd1234.supabase.co',        // from Project Settings → API
    anonKey: 'sb_publishable_xxxxxxxxxxxxxxxx',    // from Project Settings → API → "anon public"
    providers: { google: true, github: true, email: true },
    oauthOptions: {} // optional per-provider scopes
};
```

That's it — the next time the page loads, `supabase.js` inits the supabase-js client, `#authBar` in the header paints the sign-in buttons, and signed-in users' progress syncs to `public.progress`.

**Security note:** the `anon public` key is *designed* to ship to browsers — row-level security in `schema.sql` restricts each signed-in learner to their own row. Never paste the `service_role` key into a browser file; that bypasses RLS.

## 5. (Optional) Grant yourself the `course_admin` claim

By default, *every* signed-in learner (including you) sees only their own row: the `progress_admin_view` and the `cohort_pass_rate()` function return nothing. To unlock the admin view, set a JWT claim on your own auth.users row:

1. Dashboard → **SQL Editor** → run:
   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
       || '{"role": {"course_admin": true}}'::jsonb
   where email = 'your-email@example.com';
   ```
   This surfaces in the JWT as `auth.jwt() -> 'app_metadata' -> 'role' ->> 'course_admin'`
   (Supabase exposes `raw_app_meta_data` under the `app_metadata` claim — NOT the
   top-level `role` claim, which is the database role).
2. Sign out + sign back in (so the JWT refreshes with the new claim).
3. Verify: sign in via the course UI and call the view/function **from that client
   session** (the request must carry the signed-in user's JWT — the bare anon key
   is not enough, and the Supabase SQL editor does not carry a user JWT, so
   `auth.jwt()` there is `{}` and the admin view correctly returns zero rows):
   ```sql
   select * from public.progress_admin_view;   -- visible only to the admin user; rows filtered by app_metadata.role.course_admin
   select * from public.cohort_pass_rate('quantum_mechanics_intro'); -- aggregates for admins, zero rows for non-admins
   ```
   To test the SQL directly without the browser, set request.jwt.claims in psql:
   `select set_config('request.jwt.claims', '{"sub":"<uuid>","role":"authenticated","app_metadata":{"role":{"course_admin":true}}}', true);`
   (with a matching `auth.jwt()` stub read by your Supabase project).

The claim persists across sessions. To revoke, set `course_admin` back to `'false'::jsonb` for that row.

## 6. Instructor dashboard (`quantum-course/admin.html`)

The repo ships an auth-gated **Instructor Cohort Dashboard** at `quantum-course/admin.html`:

- Uses the same sign-in controls (`quantumAuth.renderAuthBar`) as the course and the same `supabase-config.js` / CDN setup.
- Shows a clear message when cloud sync is not configured, when signed out, or when the signed-in account lacks the `course_admin` claim.
- For admins: cohort summary cards + pseudonymous leaderboard from `progress_admin_view` (max 500 rows), a per-lesson **pass-rate lookup** that calls the `cohort_pass_rate(target_lesson)` RPC, a **Capstone Tiers 1–3 grading reference** (rubric weights + link to `capstone.html`), and an offline **certificate code check** (recomputes the deterministic `QC-…` checksum).
- Security boundary: the page is UX-gated on `quantumAuth.isAdmin()`, but the real enforcement is server-side — `progress_admin_view` filters rows in its `WHERE` clause and `cohort_pass_rate` returns zero rows for non-admins (both read the JWT `app_metadata.role.course_admin` claim).
- Assignments and capstone-submission tables are **not** in the current schema; the dashboard explains this and does not fake those panels (add a migration first).

Example queries against the audit table (SQL Editor / psql):

```sql
-- Per-lesson pass-rate, ordered hardest-first
select * from public.cohort_pass_rate('quantum_mechanics_intro');
select * from public.cohort_pass_rate('multi_qubit_gates');

-- Aggregate: lessons where most learners fail on first attempt
select lesson_id,
       count(*) filter (where attempt_number = 1 and passed = false) as first_attempt_failures,
       count(*) as total_attempts
from public.quiz_attempts
group by lesson_id
order by first_attempt_failures desc;
```

## 7. Operating without Supabase (offline / dev / single-user mode)

If `supabase-config.js` has `url: ''` (the shipped default), `supabase.js` detects this and:

- `window.quantumAuth.isConfigured()` returns `false` for every method;
- all cloud writes / reads no-op silently;
- the `#authBar` slot shows a small **"Cloud sync off"** grey pill (hover-titled with how to enable it);
- `main.js saveProgress / loadProgress` use the offline localStorage path *only*.

This is the same shape the course had before Phase A; nothing regresses in offline mode.

If you *do* configure Supabase but the CDN `@supabase/supabase-js@2` script fails to load (offline deploy, ad-blocker), the same "cloud off" pill appears; the local-only path runs.

## 8. Costs (as of 2026-07)

Supabase's free tier covers:
- 500 MB DB storage (one progress row is < 5 KB ⇒ comfortably 100K learners)
- 1 GB egress / month
- 50,000 monthly active users on auth
- 2 GB storage

A course the size of this one (34 lessons, ~10 quiz attempts per learner × 1000 users = 10K attempts) stays well within free tier; the SQL is designed to keep every table indexable and small.

## 9. Troubleshooting

- **Sign-in bounces back to the home page but `#authBar` still says "Sign in"**: the JWT's `redirectTo` and the dashboard *Site URL* must agree. Make sure the origin you host the static site from is listed under Authentication → URL configuration → Site URL. Refreshing usually flips the bar within 2 seconds; if not, do a hard refresh (`Cmd/Ctrl+Shift+R`).
- **`loadProgressFromCloud` returns null even though you signed in elsewhere**: trigger `trg_ensure_progress_row` only fires on INSERT to `auth.users`, which OAuth new-users go through. If you manually inserted a user, run `insert into public.progress(user_id) values ('<your-uuid>') on conflict do nothing;`. Once a single upsert lands from the browser client the row exists.
- **Scores / progress sync slower than expected**: dedup happens at the browser write-through layer (`saveProgressToCloud` overlaps are chained to a single promise); on the server side you may see one row per click. Opt-in batch writes are out of scope for Phase A; this is good enough for a course.
- **Quiz attempts queue offline + real `attempt_number` (fixed Phase 7)**: every quiz attempt is appended to a local pending-attempt queue with a sequential per-lesson `attemptNumber` (tracked in the progress blob's `attemptCounts` and merged by max across devices). Queues are scoped per account (`quantumCoursePendingAttempts` for signed-out attempts, which are claimed on first sign-in; `quantumCoursePendingAttempts::user::<id>` for signed-in attempts), capped at 200 entries, and renumbered when a cloud merge reveals colliding attempt numbers. When signed in + online, queued attempts flush in order to `quiz_attempts`; failed sends stay queued for the next sign-in/online flush (concurrently recorded attempts are preserved and flushed in a follow-up pass). Note: there is no unique constraint on `(user_id, lesson_id, attempt_number)`, so truly simultaneous multi-device sessions can still interleave numbers — the column is an audit convenience, not a strict sequence.

## 10. Where what lives

| File | Purpose |
|------|---------|
| `supabase/schema.sql` | Postgres tables, RLS, trigger, admin view, cohort function |
| `quantum-course/supabase-config.js` | The ONE file to edit with your URL + anon key |
| `quantum-course/supabase.js` | Auth + sync layer (`window.quantumAuth`) |
| `quantum-course/main.js` | Wires `saveProgress` / `loadProgress` into `quantumAuth` (offline-first write-through) |
| `quantum-course/quiz-system.js` | Calls `recordQuizAttempt` on every quiz finish (audit trail) |
| `quantum-course/index.html` | Includes the CDN, the config, the auth slot in `<header>` |
| `quantum-course/admin.html` | Auth-gated instructor cohort dashboard (progress view, leaderboard, pass-rate lookup, certificate check) |
| `quantum-course/attempt-queue.js` | Pure offline quiz-attempt queue + attempt numbering (used by `main.js`) |
| `docs/SUPABASE_SETUP.md` | (this file) |

— end —