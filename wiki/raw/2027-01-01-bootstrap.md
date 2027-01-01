# Raw Source Index — 2027-01-01 Bootstrap

Immutable record of the repository files consulted when compiling this wiki. Do not edit after creation; add a new raw file instead.

- **Source commit:** `a4a82e23e5db76483d0f6edcd0c29b91d20f7c96`

## Files consulted

- `quantum-course/README.md` — current overview, project structure, run options, generated course overview (34 lessons/345 questions), study tools, capstones, quiz/features.
- `docs/AUTHORING_GUIDE.md` — lesson locations and load order, body storage (`content` vs `contentUrl`), schema, validator rules, content/quiz bars, question types, adding lessons, freshness metadata.
- `docs/FRESHNESS.md` — `lastReviewed`/`sources` recording, quarterly refresh ritual, 26 time-sensitive IDs, current snapshot and refresh log.
- `docs/REVIEW_2026-12.md` — Dec 2026 critical review, current state table, app-layer defects, content audit findings, planned remediation.
- `docs/LIGHTHOUSE_2026-12.md` — Lighthouse scores (accessibility 100), fixes, performance notes, reproduce steps.
- `docs/SUPABASE_SETUP.md` — Supabase project setup, schema objects, auth providers, admin claim, instructor dashboard.
- `docs/CRITICAL_REVIEW.md`, `docs/CONTENT_IMPROVEMENT_ROADMAP.md` — historical (caveated) reviews/roadmaps.
- `docs/CURRICULUM_QUALITY_REMEDIATION_PLAN.md` — remediation plan document (title/scope).
- `FINAL_DELIVERY.md`, `FINAL_IMPLEMENTATION_GUIDE.md`, `QUANTUM_COURSE_SUMMARY.md` — historical delivery docs with prominent caveats pointing to current state.
- `quantum-course/README.md` footer — version 1.1.0 claim compared against package/course-data 1.0.0.
- `quantum-course/course-data.js` — `COURSE_DATA` meta.version 1.0.0, level structure, sample lesson shape, `contentUrl` usage.
- `quantum-course/course-registry.js` — `CourseRegistry` registration API and error tracking.
- `quantum-course/index.html` — script load order and shell links.
- `quantum-course/quantum-sim.js`, `study-tools.js`, `progress-merge.js`, `attempt-queue.js`, `supabase.js`, `quiz-system.js`, `core-curriculum.js`, `quantum-animations.js` — headers and key functions for simulation, study tools, merge/queue rules, auth API, quiz scoring, validator checks.
- `quantum-course/lessons/` — eight external HTML lesson partials listing.
- `supabase/schema.sql` — schema header describing `progress`, `quiz_attempts`, RLS, admin view, trigger.
- `package.json` — npm scripts and devDependency.
- `requirements-verify.txt` — pinned Python framework versions.
- `scripts/validate-curriculum.js`, `generate-readme.js`, `check-freshness.js`, `browser-smoke.mjs`, `verify-samples.py` — script headers and load order/sample verification details.
- `.github/workflows/ci.yml` — CI job steps.
- `tests/` — test suite file listing and browser smoke scenario list from `browser-smoke.mjs`.
