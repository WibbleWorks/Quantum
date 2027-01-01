# CI Pipeline

`.github/workflows/ci.yml` is a single `test` job that runs on pushes to `main` and `remediation/**` and on pull requests to `main`. There is no deployment workflow in this repo.

Steps, in order:

1. Checkout and setup Node 24 with npm cache.
2. `npm ci` — installs dev dependencies (Playwright is the only declared devDependency in `package.json`).
3. `npm test` — `node --test` across the unit, content, framework, and operations suites.
4. `npm run validate` — runs `validateCurriculum(COURSE_DATA)` in Node with the same load order as the browser; must be 0 errors / 0 warnings.
5. `npm run check:readme` — verifies `quantum-course/README.md`'s generated overview matches `COURSE_DATA`.
6. `npm run check:freshness` — asserts dated lessons are within 6 months and carry `sources`.
7. Sets up Python 3.15 with pip cache keyed on `requirements-verify.txt`, then `pip install -r requirements-verify.txt`.
8. `python scripts/verify-samples.py` — executes the pinned Qiskit, Cirq, PennyLane, Braket, and capstone samples.
9. Installs Playwright Chromium (`npx playwright install --with-deps chromium`).
10. `npm run test:smoke` — runs `scripts/browser-smoke.mjs`, the Playwright suite covering the app surfaces and regressions listed in [Validation and Build Tooling](validation-and-build-tooling.md).

Because the course is a static site with fetched lesson partials, the browser smoke starts its own in-process static server rather than relying on an external one. Local development uses `python3 -m http.server 8000` from `quantum-course/` (or `LAUNCH_COURSE.sh`). The docs' quarterly refresh ritual (`docs/FRESHNESS.md`) runs the same guard-rails plus `verify-samples.py` and `gen:readme` before commit.

See [Validation and Build Tooling](validation-and-build-tooling.md), [Freshness and Quality](../concepts/freshness-and-quality.md), and [Progress and Supabase](../concepts/progress-and-supabase.md).

Last updated: 2027-01-01 | Sources: .github/workflows/ci.yml, package.json, requirements-verify.txt, docs/FRESHNESS.md, quantum-course/README.md
