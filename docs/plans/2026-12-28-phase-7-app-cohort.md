# Phase 7 — Roadmap §2: App & Cohort Features — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Deliver the second follow-up backlog (section 2): real offline quiz-attempt queue + honest `attempt_number`; an auth-gated instructor/cohort dashboard over the existing Supabase `progress_admin_view` / `cohort_pass_rate` objects (plus capstone-grading reference and certificate-code check); and a fuller Executive/math-depth toggle (hides lesson math + code examples).

**Worktree:** `../Quantum-phase7`, branch `remediation/2026-12-phase7` from `main` `b3bad34`.
**Spec:** post-Phase-6 backlog section 2; `docs/REVIEW_2026-12.md` §7.5 (cohort/admin UI, P2 queue/attempt_number), §7.3 (audience tracks/math depth); `supabase/schema.sql` (existing admin view/function).
**Tech:** vanilla JS, Supabase JS v2 (optional cloud), Node `node:test`, Playwright smoke.

**Scope note:** the existing schema has `progress` / `quiz_attempts` / `progress_admin_view` / `cohort_pass_rate` only — there are **no** assignments or capstone-submission tables. The admin dashboard therefore ships: cohort overview + pseudonymous leaderboard (progress_admin_view), per-lesson pass-rate lookup (cohort_pass_rate RPC), capstone rubric/grading reference, and an offline certificate-code checker. Assignments/capstone-submission tables are documented as a future schema extension, not silently faked.

---

## Task 7.1: Offline attempt queue + real attempt_number

**Files:** Create `quantum-course/attempt-queue.js`; modify `quantum-course/supabase.js` (`recordQuizAttempt` returns true/false; load cloud `attemptCounts`), `quantum-course/progress-merge.js` (merge `attemptCounts` max), `quantum-course/main.js` (attemptCounts state + progress plumbing + `recordQuizAttempt` / `flushQuizAttempts` + online/auth triggers + queue keys), `quantum-course/quiz-system.js` (call `course.recordQuizAttempt`), `quantum-course/index.html` (load attempt-queue.js before main.js), `tests/helpers/load-course.js` (if needed for runtime scripts no; tests use loadScripts), `tests/phase7-app.test.js` (new), `tests/phase4-quiz.test.js` (stub update if needed).

**Test first (`tests/phase7-app.test.js` + progress-merge):**
- `AttemptQueue.nextAttemptNumber(counts, lessonId)` returns `{attemptNumber: n+1, counts}` without mutating input; independent per lesson; missing/NaN counts treated as 0.
- `enqueue(queue, attempt)` appends immutable copy with `queuedAt`, preserves fields, caps at 200 dropping oldest.
- `drain(queue, sendFn)` sends sequentially in order; returns `{queue: [], sent: N, failed: false}`; when `sendFn` returns false/rejects, stops immediately, keeps unsent items (including failed one), reports sent count and failed true; empty queue no-op.
- `mergeProgress` takes max of `attemptCounts` per lesson and defaults missing to `{}`; reset clears `attemptCounts`.
- `supabase.recordQuizAttempt` returns true on insert success, false on `{error}` or thrown error or not signed in; sends `attempt_number` from payload.
- `supabase.loadProgressFromCloud` returns `attemptCounts` from blob (`{}` for old rows).
- `quizSystem.updateCourseStats` calls `window.course.recordQuizAttempt(payload)` with lessonId, scorePct, passed, weakConcepts, masteredConcepts, questionCount, durationSeconds (no direct quantumAuth call anymore); placement still does not record.

**Implementation:**
- `attempt-queue.js`: IIFE exposing `window.AttemptQueue = { MAX_QUEUE: 200, nextAttemptNumber, enqueue, drain }`. Pure, no DOM. Load before `main.js` in `index.html` (after progress-merge.js).
- `main.js`:
  - constructor `this.attemptCounts = {}`; `_readPendingAttempts`, `_writePendingAttempts` (localStorage key `quantumCoursePendingAttempts`, safe JSON parse), `_flushingAttempts` guard.
  - `recordQuizAttempt(attempt)`: `AttemptQueue.nextAttemptNumber(this.attemptCounts, attempt.lessonId)` → update counts → build payload → enqueue → write queue → `saveProgress()` → `flushQuizAttempts()` (fire-and-forget).
  - `flushQuizAttempts()`: if no AttemptQueue / no configured+signed-in `quantumAuth` → resolve `{sent:0, skipped:true}`; else drain queue calling `quantumAuth.recordQuizAttempt(item)`; write remaining queue; clear in-flight.
  - Progress plumbing for `attemptCounts`: load local, cloud merge blob, merged assign, saveProgress, _writeLocalStorage, exportProgress, importProgressJSON incoming/localBlob/merged, restart resets (onCleared/fallback), supabase cloud load returns from blob.
  - Triggers: in `init()` after loadProgress call `this.flushQuizAttempts()`; in auth onAuthChange signedIn branch call `this.flushQuizAttempts()`; in `setupEventListeners()` add `window.addEventListener('online', () => this.flushQuizAttempts())`.
- `quiz-system.js`: replace direct `quantumAuth.recordQuizAttempt` block in `updateCourseStats` with `window.course.recordQuizAttempt({...})` guarded; keep `lessonId` guard; remove hardcoded attemptNum = 1.
- `supabase.js`: recordQuizAttempt returns boolean; uses `attempt.attemptNumber || 1`; `loadProgressFromCloud` adds `attemptCounts: (blob.attemptCounts && typeof blob.attemptCounts === 'object') ? blob.attemptCounts : {}`.
- `progress-merge.js`: merge `attemptCounts` per-key max; reset cleared includes `attemptCounts: {}`.

**Verify:** `npm test` (all new tests), `npm run validate`.

**Commit** `feat(attempts): offline quiz-attempt queue with real attempt_number and cloud flush`.

---

## Task 7.2: Instructor / cohort dashboard (`admin.html`) + Supabase admin helpers

**Files:** Create `quantum-course/admin.html`; modify `quantum-course/supabase.js` (admin methods), `docs/SUPABASE_SETUP.md` (admin dashboard section + claim instructions), `quantum-course/README.md` (structure + link/feature), `docs/FRESHNESS.md` not needed; `tests/phase7-app.test.js`.

**Test first:**
- `supabase.isAdmin()` true only when current session user `app_metadata.role.course_admin === true`; false when signed out or role absent/false.
- `listCohortProgress()` not-signed-in → `{rows: [], error: 'not signed in'}`; signed-in admin fake client: calls `from('progress_admin_view').select('*').order('completed_count', {ascending:false}).limit(500)` and returns rows/error.
- `getCohortPassRate(lessonId)` calls `rpc('cohort_pass_rate', { target_lesson: lessonId })`; returns rows/error; refuses when signed out.
- `admin.html` static checks: title/dashboard heading; loads `supabase-config.js`, Supabase CDN, `supabase.js`, data files + `study-tools.js`; renders auth bar via `quantumAuth.renderAuthBar`; gates on `quantumAuth.isConfigured()`, `isSignedIn()`, `isAdmin()`; non-admin message mentions `app_metadata` / `course_admin`; has cohort summary, leaderboard table body, lesson select (`adminLessonSelect`) populated from `COURSE_DATA`, pass-rate lookup button/result (`adminPassRateBtn`/`passRateResult`), capstone grading reference (rubric weights + capstone.html link), certificate check inputs/button/result (`certCheckBtn`/`certCheckResult`) using `StudyTools.verifyCertificate`; uses `textContent` for dynamic row data (no raw `innerHTML` with row values); docs link from SUPABASE_SETUP/README.
- Browser smoke (Task 7.4) will check admin.html renders offline "Cloud sync not configured" state without page errors.

**Implementation:**
- `supabase.js` add `isAdmin()`, `async listCohortProgress()`, `async getCohortPassRate(lessonId)` (requires client & signed in; catches errors returning `{rows: [], error}`). Note the view/function enforce admin claim server-side; UI gates on `isAdmin()` for UX and displays a clear explanation if signed in non-admin.
- `admin.html`: standalone page (styles.css + minimal inline styles), header back link; sections:
  1. Auth/status hero + `#adminAuthBar` (`quantumAuth.renderAuthBar`).
  2. `#adminStatus` message; `#adminDashboard` hidden until admin.
  3. Summary cards (`#adminSummary`) — learners, avg completed, avg scored lessons, avg time.
  4. Cohort table (`#cohortTableBody`): pseudonym truncated, completed_count, scored_lessons_count, weak_count, time, updated_at; sorted by completed_count desc (view query order).
  5. Lesson pass-rate: `<select id="adminLessonSelect">` populated from COURSE_DATA sorted by number; `#adminPassRateBtn`; `#passRateResult` table (attempts, distinct learners, passed, pass rate); handles empty results (no attempts).
  6. Capstone grading reference card: rubric weights (simulator 25 / Qiskit 25 / noise 20 / explanation 20 / reproducibility 10), link to capstone.html; note submissions graded via repo/cohort channel until a submissions table exists.
  7. Certificate check card: inputs for name, level, date, count, code + button → `StudyTools.verifyCertificate` → VALID/INVALID text; note offline checksum + cloud cohort check.
  8. Note panel: assignments/capstone-submission tables are not in the current schema (future migration); dashboard uses `progress_admin_view` + `cohort_pass_rate`.
- Use DOM APIs with `textContent` for dynamic data; safe formatting; `renderAuthBar` drives sign-in buttons/signed-in pill and `onAuthChange` refreshes dashboard.

**Verify:** `npm test`, node --check, browser check.

**Commit** `feat(admin): add auth-gated instructor cohort dashboard and Supabase admin helpers`.

---

## Task 7.3: Fuller Executive / math-depth toggle

**Files:** `quantum-course/styles.css`, `quantum-course/index.html` (label + help text), `quantum-course/study-tools.js` (track description), `tests/phase7-app.test.js` + update `tests/phase4-ui.test.js` if it asserts label/track description? (check), `scripts/browser-smoke.mjs` (smoke).

**Test first:**
- CSS `body.hide-math .math-display` rule still exists AND also hides `.lesson-content pre` (lesson code examples) while NOT hiding inline `.quiz-code` quiz snippets (scope selector under `.lesson-content`).
- HTML checkbox label text updated to "Show math & code examples" (id `mathDepthToggle` unchanged).
- `StudyTools.TRACKS.executive.description` mentions math and code; `resolveTrackSettings` unchanged behavior.
- Phase 4 tests still pass (update any exact label assumptions if necessary).

**Implementation:** CSS selector `body.hide-math .math-display, body.hide-math .lesson-content pre { display: none !important; }`; update checkbox label in index.html and study-tools executive description; maybe track description default text generated by StudyTools so automatic. Add note in AUTHORING_GUIDE/README? optional small mention.

**Verify:** `npm test`, browser check (Executive track hides math + lesson pre, toggle restores; quiz code-reading snippet still visible).

**Commit** `feat(tracks): extend Executive math-depth toggle to lesson code examples`.

---

## Task 7.4: Smoke extensions + docs + final verification

**Files:** `scripts/browser-smoke.mjs` (11→~14 checks), `quantum-course/README.md` (features/structure: attempt-queue.js, admin.html; offline queue; admin dashboard; math/code toggle), `docs/SUPABASE_SETUP.md` (admin dashboard + admin claim), `tests/phase7-app.test.js` static smoke markers, maybe `docs/LIGHTHOUSE` unchanged.

**Smoke additions:**
- **Offline attempt queue**: call `course.recordQuizAttempt({lessonId:'quantum_mechanics_intro', scorePct:80, passed:true, weakConcepts:[], masteredConcepts:[], questionCount:10, durationSeconds:12})` twice offline → localStorage `quantumCoursePendingAttempts` length 2 with attemptNumber 1 then 2 and progress `attemptCounts.quantum_mechanics_intro === 2`; then mock `window.quantumAuth` configured/signedIn/recordQuizAttempt collecting payloads returning true → `await course.flushQuizAttempts()` → queue empty and payloads attemptNumber [1,2] sent in order; restore auth stub / freshIndex.
- **Admin page offline**: navigate `admin.html` (supabase config blank in repo → `Cloud sync off`), assert title/dashboard present, `#adminStatus` explains not configured/config message, `#adminDashboard` hidden, no page errors.
- **Executive toggle hides lesson code**: `showLesson('practical_qiskit')`, select executive + toggle off → `.lesson-content pre` computed display none; toggle on → visible; math-display also hidden when off.
- Keep existing 11.

**Docs:** update README + SUPABASE_SETUP, ledger; final gates: `npm test`, `npm run validate`, `npm run check:readme`, `npm run test:smoke`, `node --check`, `git diff --check`.

---

## Acceptance checklist
- Offline quiz attempts queue locally (cap 200), get sequential `attempt_number` per lesson, survive offline/failed send, flush in order when signed in/online; `attemptCounts` merged/exported/imported/cloud-synced.
- `admin.html` auth-gated: sign-in via existing auth bar; non-admin/signed-out/unconfigured states explained; admin sees pseudonymous cohort summary + leaderboard, lesson pass-rate lookup via `cohort_pass_rate`, capstone rubric reference, certificate-code checker; all dynamic data via textContent; docs updated; server-side view/function remain the security boundary.
- Executive/math toggle hides both `.math-display` and `.lesson-content pre` (not quiz code snippets) with updated labels/description.
- Smoke suite ~14 checks green locally; unit tests green; validator 0/0; README sync; review + council approved; PR #7 opened with WibbleWorks credential (check `gh auth status` first).

*Plan authored 2026-12-28 for Phase 7.*
