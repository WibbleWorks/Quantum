# Content Freshness & Quarterly Refresh Ritual

Quantum computing content decays quickly: the December 2026 review documented changes that landed in *months* — Qiskit 2.x API removals, PQC timeline shifts after the AI-cryptanalysis disclosures, new below-threshold QEC and magic-state results, TensorFlow Quantum becoming community-maintained legacy, and fast-moving CUDA-Q/cuQuantum and QIR/OpenQASM 3 tooling. Freshness is therefore tracked in data and shown to learners.

## How freshness is recorded

- Time-sensitive lessons (framework/cloud labs, PQC/crypto, AI×quantum, fault-tolerance roadmaps, quantum networking, and other fast-moving content) carry `lastReviewed: "YYYY-MM"` and a `sources: [...]` array in their lesson object (see `docs/AUTHORING_GUIDE.md` §1 and §5.6). Foundational lessons that do not make version-specific claims may omit `lastReviewed`.
- The lesson header renders a visible **`Last reviewed: YYYY-MM`** badge whenever `lesson.lastReviewed` is present (`main.js` shell + `.freshness-badge` in `styles.css`).
- The generated README course overview includes `(last reviewed YYYY-MM)` for every dated lesson and is refreshed from `COURSE_DATA` with `npm run gen:readme`.

## Quarterly refresh ritual (every 3 months, or when a major shift is announced)

1. **Snapshot the date** — target `lastReviewed` values within the last 6 months of the current review month.
2. **Run the guard rails**: `npm test`, `npm run validate`, `npm run check:readme`, `npm run check:freshness`, `npm run test:smoke`.
   `npm run check:freshness` audits every lesson carrying `lastReviewed` against a 6-month cutoff (override the month with `--month YYYY-MM` or inspect JSON with `--json`) and fails if any dated lesson is older than 6 months (or future-dated) or lacks `sources`, or if any required time-sensitive lesson is missing its date.
3. **Audit time-sensitive lessons** — all lessons carrying `lastReviewed` (currently the 26 IDs in `REQUIRED_TIME_SENSITIVE` in `scripts/check-freshness.js`): framework/cloud labs (L9, L10, L15, L16, L17, L20); GenAI/impact lessons (L13, L14, L18, L19); phase-3 lessons (L11, L12, L21–L26); modules M1–M3 (L27–L29); M4–M6 + M8 (L30–L33); and M9 Quantum Sensing (L34). Keep the script list and this doc in sync when lessons are added:
   - check current releases/APIs against the pinned versions in `sources` and `scripts/verify-samples.py`;
   - check standards/deadlines (FIPS 203/204/205, HQC, NIST IR 8547, EO 14412 / OMB M-26-15, CNSA 2.0, UK NCSC / Singapore dates, PQC roadmap targets);
   - check advantage claims against the claims ledger (L29) and resource-estimate updates;
   - update deprecated names, dates, vendor targets and code snippets.
4. **Update metadata**: set `lastReviewed: "YYYY-MM"` and add/adjust `sources` on every lesson whose body was revised (do not bump the date without reading the body).
5. **Re-verify runnable samples**: `/tmp/qcourse-venv/bin/python scripts/verify-samples.py` when Python/Qiskit/Cirq/PennyLane/Braket/capstone samples change. CI runs the same script against the pinned versions in `requirements-verify.txt` (Qiskit 2.6.3, Aer 0.18.4, Cirq 1.8.0, PennyLane 0.45.1, Braket SDK 1.129.0).
6. **Regenerate docs**: `npm run gen:readme`, then commit content + metadata together.
7. **Record the review**: add a dated entry or plan doc under `docs/plans/`; note any vendor claims still marked as forward-looking.

## Current snapshot

- **34 lessons** (including M9 Quantum Sensing, L34) — **26 time-sensitive lessons carry `lastReviewed: "2026-12"`** and `sources`; foundational lessons rely on the curriculum review rather than a per-lesson date.
- **Audit 2026-12-28** (`npm run check:freshness -- --month 2026-12`): 26 dated lessons, 6-month cutoff `2026-06`, **0 stale**, **0 missing metadata/sources**. Start of the Phase 8 refresh cycle; no body revisions were required because Phases 2–5 and Phase 8 (M9) were authored against the Dec-2026 fact base.
- Pinned verification environment (see `docs/plans/2026-12-27-phase-2-framework-rebuild.md`): Qiskit 2.6.3, qiskit-aer 0.18.4, Cirq 1.8.0, PennyLane 0.45.1, Braket SDK 1.129.0 (Python venv at `/tmp/qcourse-venv` in the maintainer environment).
- **Next scheduled refresh: March 2027** (or immediately after a material change such as a cryptanalysis result, standards update, or major framework release). CI runs `npm run check:freshness` on every push/PR; once the 6-month window rolls past `2026-12`, the check fails until the quarterly ritual above is completed and dates are bumped.

## Quarterly refresh log

| Audit month | Cutoff | Dated lessons | Stale | Missing | Notes |
|---|---|---|---|---|---|
| 2026-12 (2026-12-28) | 2026-06 | 26 | 0 | 0 | Phase 8 baseline: added M9 Quantum Sensing (L34) and `scripts/check-freshness.js`; all dated lessons at `2026-12`; no stale facts. Next refresh 2027-03. |
