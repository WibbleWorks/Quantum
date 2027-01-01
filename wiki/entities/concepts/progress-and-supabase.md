# Progress and Supabase

The course is offline-first: `localStorage` is the primary store the client reads and writes on every quiz pass, and everything keeps working with no backend. Export/import JSON is available in the UI.

## Cloud sync (optional)

Cloud sync is configured in `quantum-course/supabase-config.js` (blank by default — the header shows a "Cloud sync off" pill when unconfigured). `quantum-course/supabase.js` exposes `window.quantumAuth`: `isConfigured`, `isSignedIn`, `signInGoogle`/`signInGithub`/`signInEmail` (magic link), `signOut`, `loadProgressFromCloud`/`saveProgressToCloud`, `recordQuizAttempt`, `isAdmin`, `listCohortProgress`, `getCohortPassRate`, `onAuthChange`, and `renderAuthBar`. Missing config or a failed CDN load degrades gracefully to localStorage-only. Setup steps live in `docs/SUPABASE_SETUP.md`; the schema is `supabase/schema.sql`.

The schema creates:

- `public.progress` — one JSONB row per learner keyed by `auth.users.id`, with RLS allowing users to read/update only their own row and a trigger auto-creating a row at sign-up.
- `public.quiz_attempts` — one row per quiz attempt (pass or fail) as an immutable audit trail, read-only on own rows and insert-only from the client.
- `public.progress_admin_view` — pseudonymised aggregate view (no `user_id`, SHA-256 hash) gated to the `app_metadata.role.course_admin` JWT claim.
- `public.cohort_pass_rate(target_lesson)` — per-lesson pass-rate aggregate, returning zero rows for non-admins.

Admin access is granted by setting `raw_app_meta_data.role.course_admin = true` (see `docs/SUPABASE_SETUP.md`) and signing in again. `admin.html` is the instructor dashboard (cohort summary, leaderboard, pass-rate lookup, capstone rubric reference, offline certificate checker); assignments/capstone-submission tables do not exist in the schema yet.

## Merge and attempt queue

Two DOM-free helper modules make sync deterministic and testable. `progress-merge.js` merges local and cloud blobs by unioning completed lessons and weak areas, taking per-key maximums for scores/confidence/time, and never letting an empty signup row clobber local progress (fixing the original P0 data-loss bug). `attempt-queue.js` maintains an offline queue capped at 200 entries, assigns sequential per-lesson `attempt_number`s, scopes queues per account, claims anonymous attempts on sign-in, renumbers after cloud merges, and flushes when signed in and online.

See [Question Types and Assessment](question-types-and-assessment.md) and [Freshness and Quality](freshness-and-quality.md).

Last updated: 2027-01-01 | Sources: quantum-course/supabase.js, quantum-course/supabase-config.js, quantum-course/progress-merge.js, quantum-course/attempt-queue.js, docs/SUPABASE_SETUP.md, supabase/schema.sql, quantum-course/README.md
