# Content Freshness & Quarterly Refresh Ritual

Quantum computing content decays quickly: the December 2026 review documented changes that landed in *months* (Qiskit 2.x API removals, PQC timeline shifts from the AI-cryptanalysis disclosures, new below-threshold QEC and magic-state results, TensorFlow Quantum going community-maintained legacy, CUDA-Q/cuQuantum updates, CUDA-Q/OpenQASM 3 evolution). Freshness is therefore tracked in data and shown to learners.

## How freshness is recorded

- Lessons that make version- or time-sensitive claims carry `lastReviewed: "YYYY-MM"` and a `sources: [...]` array in their lesson object (see `docs/AUTHORING_GUIDE.md` §1 and the framework/cloud/crypto lessons).
- The lesson header renders a visible **`Last reviewed: YYYY-MM`** badge whenever `lesson.lastReviewed` is present (`main.js` shell + `.freshness-badge` in `styles.css`).
- The generated README course overview is refreshed from `COURSE_DATA` (`npm run gen:readme`).

## Quarterly refresh ritual (every 3 months, or when a major shift is announced)

1. **Snapshot the date** — target `lastReviewed` values within the last 6 months.
2. **Run the guard rails**: `npm test`, `npm run validate`, `npm run check:readme`.
3. **Audit time-sensitive lessons** (framework/cloud lessons L9, L10, L15, L16, L17, L20, M1–M6, PQC, networking, AI×quantum):
   - check current releases/APIs against the pinned versions in `sources` and `scripts/verify-samples.py`;
   - check standards/deadlines (FIPS 203/204/205, HQC, NIST IR 8547, EO 14412 / OMB M-26-15, treasury deadlines, roadmap targets);
   - check advantage claims against the claims ledger (L29) and resource-estimate updates;
   - update deprecated names, dates, vendor targets and code snippets.
4. **Update metadata**: set `lastReviewed: "YYYY-MM"` and add/adjust `sources` on every lesson whose body was revised (do not bump the date without reading the body).
5. **Re-verify runnable samples**: `/tmp/qcourse-venv/bin/python scripts/verify-samples.py` when Python/Qiskit/Cirq/PennyLane/Braket/capstone samples change.
6. **Regenerate docs**: `npm run gen:readme`, then commit content + metadata together.
7. **Record the review**: add a dated entry or plan doc under `docs/plans/`; note any vendor claims still marked as forward-looking.

## Current snapshot

- All 33 lessons were reviewed in **December 2026** (Phase 2 framework rebuild + Phase 3/5 modules); time-sensitive lessons carry `lastReviewed: "2026-12"`.
- The course's pinned verification environment is documented in `docs/plans/2026-12-27-phase-2-framework-rebuild.md` (`/tmp/qcourse-venv`: Qiskit 2.6.3, qiskit-aer 0.18.4, Cirq 1.8.0, PennyLane 0.45.1, Braket SDK 1.129.0).
- Next scheduled refresh: **March 2027** (or immediately after a material change such as a cryptanalysis result, standards update, or major framework release).
