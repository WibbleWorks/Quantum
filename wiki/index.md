# Quantum Course — Wiki Index

The **Quantum Computing Mastery** course is a static, no-build-step browser course taking learners from quantum mechanics basics to research-level topics. It ships 34 sequentially numbered lessons across five levels (beginner through PhD) plus a hands-on Lab Track for Qiskit, Cirq, PennyLane, TensorFlow Quantum, Braket, and cloud platforms, 345 quiz questions across five question types, a Capstone Tiers 1–3 project track, certificates, spaced repetition, a placement diagnostic, audience learning tracks, an instructor dashboard, and optional Supabase cross-device sync with an offline quiz-attempt queue. The live curriculum is assembled from multiple data files through `CourseRegistry`; the authoritative overview is generated into `quantum-course/README.md` from `COURSE_DATA`. The root-level `FINAL_*` and `QUANTUM_COURSE_SUMMARY.md` documents are explicitly historical and overstate earlier features.

## Concepts

| Entity | Description |
|---|---|
| [Course Structure](entities/concepts/course-structure.md) | The 34-lesson, 5-level curriculum, Lab Track, capstones, certificates, admin dashboard |
| [Curriculum Registry](entities/concepts/curriculum-registry.md) | Multi-file data loading via `CourseRegistry`, inline vs partial lesson bodies, load order |
| [Question Types and Assessment](entities/concepts/question-types-and-assessment.md) | Five question types and scoring, pools/sampling, study tools, certificates, placement |
| [Simulation and Labs](entities/concepts/simulation-and-labs.md) | Pure statevector simulator, Bloch/double-slit/circuit widgets, framework labs |
| [Progress and Supabase](entities/concepts/progress-and-supabase.md) | Offline-first localStorage, merge rules, attempt queue, optional Supabase schema and RLS |
| [Freshness and Quality](entities/concepts/freshness-and-quality.md) | `lastReviewed` metadata, 6-month freshness gate, validator, authoring bars, Lighthouse |

## Tools

| Entity | Description |
|---|---|
| [Validation and Build Tooling](entities/tools/validation-and-build-tooling.md) | npm scripts, validator, README generator, freshness script, Python sample verification, tests |
| [CI Pipeline](entities/tools/ci-pipeline.md) | GitHub Actions steps, pinned Python frameworks, Playwright smoke suite |

## People

| Entity | Description |
|---|---|
| — | No dedicated people entity pages yet. |

## Open questions / gaps

- Version metadata disagrees: `quantum-course/README.md` footer says `Version: 1.1.0`, while `package.json` and `COURSE_DATA.meta.version` report `1.0.0` (logged in `wiki/contradiction_log.md`).
- Historical root documents (`FINAL_DELIVERY.md`, `FINAL_IMPLEMENTATION_GUIDE.md`, `QUANTUM_COURSE_SUMMARY.md`) and historical docs (`docs/CRITICAL_REVIEW.md`, `docs/CONTENT_IMPROVEMENT_ROADMAP.md`) carry caveats and describe aspirational or pre-remediation state; do not cite them for current counts.
- `admin.html` notes that assignments and capstone-submission tables are not yet in `supabase/schema.sql`.
- Lighthouse performance is 55–70 in the local, unbundled static-server harness; hosting recommendations (minify/bundle, compression, CDN) are future work.

Last updated: 2027-01-01 | Sources: quantum-course/README.md, docs/AUTHORING_GUIDE.md, docs/FRESHNESS.md, docs/REVIEW_2026-12.md, docs/LIGHTHOUSE_2026-12.md, package.json, .github/workflows/ci.yml
