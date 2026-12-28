# Phase 6 — Roadmap §3: Repo Hygiene & CI Polish — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Clear the "repo hygiene / CI polish" backlog from the post-Phase-5 review: archive/update stale top-level docs, prune merged remote branches, add pinned `verify-samples.py` execution to CI, run a fresh Lighthouse pass on the post-Phase-4/5 UI (fix regressions), and extend the Playwright smoke suite beyond the 8 core checks.

**Worktree:** `../Quantum-phase6`, branch `remediation/2026-12-phase6` from `main` `77020bc`.
**Spec:** `docs/REVIEW_2026-12.md` §7.5 / roadmap §5; post-Phase-5 backlog list.
**Tech:** Node `node:test`, GitHub Actions, Playwright (`browser-smoke.mjs`), Python venv (`/tmp/qcourse-venv`, Python 3.15.3 with pinned frameworks), Lighthouse 13.9.1 via npx + Playwright Chromium.

---

## Task 6.1: Stale documentation sweep + archive markers

**Files:** `QUANTUM_COURSE_SUMMARY.md`, `FINAL_DELIVERY.md`, `FINAL_IMPLEMENTATION_GUIDE.md`, `docs/CURRICULUM_QUALITY_REMEDIATION_PLAN.md`, `docs/SUPABASE_SETUP.md`, optionally `docs/CONTENT_IMPROVEMENT_ROADMAP.md` / `docs/CRITICAL_REVIEW.md` (historical headers), `tests/phase6-ops.test.js` (new).

**Test first:** phase6-ops tests assert:
- top-level legacy docs carry a clear "historical / superseded" banner pointing to `quantum-course/README.md` and `docs/FRESHNESS.md`;
- current counts (`33 lessons`, `333 quiz questions`) appear in the current-state caveat of `QUANTUM_COURSE_SUMMARY.md`, `FINAL_DELIVERY.md`, `FINAL_IMPLEMENTATION_GUIDE.md`, and `docs/SUPABASE_SETUP.md` capacity estimate uses 33 lessons;
- `docs/CURRICULUM_QUALITY_REMEDIATION_PLAN.md` has a historical snapshot banner (dated 2026-09-19 scope) and no longer presents "26 lessons / ~147 Qs" as current without the archive notice;
- `docs/FRESHNESS.md` / `quantum-course/README.md` links still resolve.

**Implementation:** add a concise banner to each historical doc (`> **📦 Historical snapshot (pre-Dec-2026 remediation)** ... Current state: 33 lessons / 333 questions — see [quantum-course/README.md](...) and [docs/FRESHNESS.md](...).`), update the existing "shipped reality" caveat bullets to current numbers/load order (course-registry, phase5-modules, study-tools), update SUPABASE_SETUP capacity math.

**Verify:** `npm test`.

**Commit** `docs: refresh legacy summaries with current state + historical archive notices`.

---

## Task 6.2: Prune merged remote branches

**Action (no PR diff):** verify `origin/remediation/2026-12` and `origin/remediation/2026-12-phase2` are merged into `main` (`git branch -r --merged origin/main`), then delete them on origin (`git push origin --delete ...`). Record in ledger + PR body. Do not delete `main`/`gh-pages`.

---

## Task 6.3: CI runs `scripts/verify-samples.py` with pinned Python frameworks

**Files:** `requirements-verify.txt` (new, pinned direct versions from `/tmp/qcourse-venv`: qiskit==2.6.3, qiskit-aer==0.18.4, cirq-core==1.8.0, pennylane==0.45.1, amazon-braket-sdk==1.129.0, numpy==2.5.5, scipy==1.18.1 — exact pins matching the verified env), `.github/workflows/ci.yml` (add `actions/setup-python@v5` with `python-version: '3.15'` + `pip install -r requirements-verify.txt` + `python scripts/verify-samples.py`), `tests/phase6-ops.test.js` (static checks: CI runs verify-samples, requirements pins the five frameworks, script exists), maybe README/plan note.

**Verify locally:** `/tmp/qcourse-venv/bin/python scripts/verify-samples.py` passes; test whether a fresh venv can install pinned requirements if network allows (best effort; record result). CI step ordering: after Node/Playwright? independent; run before or after smoke; logical order after unit/validate/readme before smoke.

**Commit** `ci: run pinned Python sample verification in CI`.

---

## Task 6.4: Fresh Lighthouse audit + regression fixes

**Files:** `docs/LIGHTHOUSE_2026-12.md` (new, recorded scores/categories/a11y notes and any fixes), fixes in `styles.css` / `index.html` / `main.js` if audit finds new regressions (contrast, labels, heading order, touch targets, meta). `tests/phase6-ops.test.js` asserts audit doc exists and records scores for Performance / Accessibility / Best Practices / SEO, and any fixed rule remains.

**Action:** start local static server (python3 http.server), run Lighthouse (desktop + mobile) against `index.html` using Playwright Chromium (`CHROME_PATH` to cached chromium-1260 binary) and `npx lighthouse` with `--output=json --chrome-flags="--headless=new --no-sandbox"`; parse category scores + failing audits; fix legitimate a11y/performance regressions in code (re-run); document final scores and remaining issues (if any) honestly. If Lighthouse cannot run headlessly in this environment, document the attempt + use axe/Playwright checks instead — but attempt first.

**Verify:** `npm test`, document scores; re-run Lighthouse after any fix.

**Commit** `docs(quality): record fresh Lighthouse audit + fix regressions`.

---

## Task 6.5: Extend Playwright smoke suite

**Files:** `scripts/browser-smoke.mjs` (+ tests in `tests/phase6-ops.test.js` static checks), `docs/plans/...` (if needed).

**Add checks (total ~12):**
- **Placement diagnostic**: start via `course.startPlacementDiagnostic()`, assert 10 questions and `_placement`; simulate levelStats and `showPlacementResults`, click `apply-placement`, assert placementSkipped populated, current lesson is the recommended level's first lesson, and mobile/state cleared; reset progress/localStorage after.
- **Spaced repetition**: `recordReviewOutcome` schedules a weak concept due in ~1 day (assert persisted to localStorage); force due and `renderDueReviews` shows `.review-due-item`; click starts re-quiz with `requizMode` and selected concept; reset.
- **Certificate placement parity**: `StudyTools.computeEarnedCertificates` excludes placement-skipped levels while granting truly passed levels; sidebar hint (`#certificateCount`) matches computed count after applying placement.
- **New lessons render**: L30–L33 `showLesson` renders title + ≥6 `.lesson-section` blocks + Start Knowledge Check button; starting quiz on L31 yields ≥6 questions; M5/M8 widgets already covered.
- Keep existing 8 checks; ensure ordering/cleanup doesn't leak state (reload/clear localStorage between groups).

**Verify:** `npm run test:smoke` (11/11 expected; certificate parity folded into the placement check), `npm test`.

**Commit** `test(smoke): cover placement, spaced repetition, certificate parity, and Phase 5 lessons`.

---

## Task 6.6: Final docs + verification

Update `quantum-course/README.md` CI note if needed (verify-samples now in CI), plan check, run all gates: `npm test`, `npm run validate`, `npm run check:readme`, `npm run test:smoke`, `node --check`, `git diff --check`. Then whole-branch reviewer, LLM Council, PR #6.

## Acceptance checklist
- Historical docs clearly archived/updated; current counts 33/333; no misleading top-level "26 lessons" as current state.
- Old merged remote branches removed.
- CI workflow runs pinned `verify-samples.py`; requirements file pinned; local verify green.
- Lighthouse audit recorded with scores; any found regressions fixed and documented honesty.
- Smoke suite covers placement, spaced repetition, certificate parity, L30–L33 rendering (all pass locally).
- All gates green; review + council approved; PR #6 opened with WibbleWorks credential.

*Plan authored 2026-12-28 for Phase 6.*

> **Implementation note (2026-12-28):** CI uses Python 3.15 (matching the verified venv); smoke suite ended at 11 checks; `pennylane-lightning` pin was dropped because `verify-samples.py` uses `pennylane` `default.qubit`.
