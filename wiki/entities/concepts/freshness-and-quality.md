# Freshness and Quality

## Freshness metadata

Quantum content decays quickly (framework APIs, hardware roadmaps, PQC deadlines). Time-sensitive lessons carry `lastReviewed: "YYYY-MM"` and a `sources: [...]` array; the lesson header renders a visible "Last reviewed: YYYY-MM" badge and the generated README overview appends `(last reviewed YYYY-MM)`. Foundational lessons without version-specific claims may omit the date.

`scripts/check-freshness.js` audits `REQUIRED_TIME_SENSITIVE` (26 lesson IDs: framework/cloud labs, GenAI/impact lessons, phase-3 content, modules M1–M3, M4–M6+M8, M9 sensing) against a 6-month cutoff: it fails if any dated lesson is older than 6 months or future-dated, lacks `sources`, or if a required lesson lacks a date. The recorded 2026-12-28 audit found 26 dated lessons, 0 stale, 0 missing; the next scheduled refresh is March 2027. The quarterly ritual in `docs/FRESHNESS.md` covers guard-rails, auditing standards/deadlines/claims against sources, bumping metadata, re-verifying samples, regenerating the README, and recording the review.

## Curriculum validator

`validateCurriculum(COURSE_DATA)` in `core-curriculum.js` runs in the browser at the end of `main.js` `init()` and in CI via `scripts/validate-curriculum.js`; it must report 0 errors and 0 warnings. It enforces unique lesson numbers/ids, valid prerequisite ids, quiz rules (minimum question counts, exact option correctness per type, valid `order` permutations, valid `circuit-construction` targets/qubits/gates), and surfaces `CourseRegistry` errors.

## Authoring bars and docs caveat

`docs/AUTHORING_GUIDE.md` defines the quality standard: lessons include a "What you'll build" opening, worked example, misconception box, and "Why this matters"; framework lessons add an "Errors you'll hit" box. Quiz distractors must be real misconceptions (not jokes), every question needs an explanation and matching concept tag, and framework samples carry pins/verification. Historical root docs (`FINAL_DELIVERY.md`, `FINAL_IMPLEMENTATION_GUIDE.md`, `QUANTUM_COURSE_SUMMARY.md`) and `docs/CRITICAL_REVIEW.md`/`docs/CONTENT_IMPROVEMENT_ROADMAP.md` are explicitly caveated as historical and overstate features; current state should be read from `quantum-course/README.md`, `docs/AUTHORING_GUIDE.md`, and `docs/FRESHNESS.md`. Lighthouse (Dec 2026) reports Accessibility/Best Practices/SEO 100 on mobile and desktop, with performance 55–70 in the local unbundled harness.

See [Curriculum Registry](curriculum-registry.md), [Validation and Build Tooling](../tools/validation-and-build-tooling.md), and [CI Pipeline](../tools/ci-pipeline.md).

Last updated: 2027-01-01 | Sources: docs/FRESHNESS.md, docs/AUTHORING_GUIDE.md, scripts/check-freshness.js, quantum-course/core-curriculum.js, docs/LIGHTHOUSE_2026-12.md
