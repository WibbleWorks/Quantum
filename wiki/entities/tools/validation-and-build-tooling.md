# Validation and Build Tooling

Tooling lives in `scripts/`, tests in `tests/`, and npm scripts in root `package.json`. There is no bundler; these are verification and generation commands.

## npm scripts

| Script | Command | Purpose |
|---|---|---|
| `npm test` | `node --test` | Runs all `tests/*.test.js` suites |
| `npm run validate` | `node scripts/validate-curriculum.js` | Loads `quantum-course` files in browser order with a DOM stub and asserts `validateCurriculum(COURSE_DATA)` reports 0 errors/0 warnings |
| `npm run gen:readme` | `node scripts/generate-readme.js` | Regenerates the `<!-- COURSE_OVERVIEW -->` block in `quantum-course/README.md` from `COURSE_DATA` |
| `npm run check:readme` | `node scripts/generate-readme.js --check` | Fails if the README overview drifts from `COURSE_DATA` |
| `npm run check:freshness` | `node scripts/check-freshness.js` | 6-month freshness audit for dated lessons (supports `--month`, `--json`) |
| `npm run test:smoke` | `node scripts/browser-smoke.mjs` | Playwright browser smoke suite with an in-process static server |

## Tests

`tests/*.test.js` groups cover content regressions, framework idioms (`framework-qiskit/cirq/pennylane/tfq/braket/cloud`, `frameworks-all`), lesson/lab simulations, phase content and modules (phases 2–8), quiz/UI behaviors, progress merge, reset flow, study tools, and the validator itself. `tests/helpers/load-course.js` mirrors the browser load order for Node tests.

`scripts/browser-smoke.mjs` runs 17 browser scenarios including animations/validator health, continue-learning, keyboard-accessible multi-select/ordering, sign-in merge preservation, certificate rendering, Phase 5 widgets, freshness badges, placement, spaced repetition, Phase 5 lessons, offline attempt queue and per-account scoping, admin page without Supabase, Executive toggle, M9/L34, capstone Tiers 1–3, and zero uncaught page errors.

## Python sample verification

`scripts/verify-samples.py` executes ten pinned framework/capstone snippets against the maintainer venv (Qiskit 2.6.3, qiskit-aer 0.18.4, Cirq 1.8.0, PennyLane 0.45.1, Braket SDK 1.129.0; `requirements-verify.txt` pins direct deps including numpy/scipy). TensorFlow Quantum is legacy and static-checked only. CI runs this script with the pinned requirements.

See [CI Pipeline](ci-pipeline.md), [Freshness and Quality](../concepts/freshness-and-quality.md), and [Curriculum Registry](../concepts/curriculum-registry.md).

Last updated: 2027-01-01 | Sources: package.json, scripts/validate-curriculum.js, scripts/generate-readme.js, scripts/check-freshness.js, scripts/browser-smoke.mjs, scripts/verify-samples.py, requirements-verify.txt, tests/
