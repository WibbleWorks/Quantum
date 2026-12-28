# Phase 8 — Roadmap §1: Content Extensions — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Deliver the final follow-up backlog (section 1 — content extensions): the optional **M9 Quantum Sensing Primer** (lesson L34), **Capstone Tier 2 (Grover) and Tier 3 (VQC / barren plateau)** with verified runnable samples, and an operational **quarterly freshness refresh** (automated report + documented Dec-2026 audit/log + CI gate) so time-sensitive content stays honest.

**Worktree:** `../Quantum-phase8`, branch `remediation/2026-12-phase8` from `main` `174608c` (after PR #7).
**Spec:** `docs/REVIEW_2026-12.md` §M7 (Capstone tiers), §M9 (Quantum Sensing Primer); `docs/FRESHNESS.md` quarterly ritual; `docs/AUTHORING_GUIDE.md`; `docs/CONTENT_IMPROVEMENT_ROADMAP.md` (historical tiering).
**Tech:** vanilla JS data files via `CourseRegistry`, Python Qiskit 2.6.3 / PennyLane 0.45.1 (`scripts/verify-samples.py`, pinned `requirements-verify.txt`), Node `node:test`, Playwright smoke.

**Counts after this phase:** 34 lessons, 345 quiz questions (M9 adds 12 questions; 34 lessons / 345 questions are the new current-state counts across README/generated overview/docs/tests).

---

## Task 8.1: M9 — Quantum Sensing Primer (L34)

**Files:** Create `quantum-course/phase8-modules.js` (registers L34 via `CourseRegistry.registerLesson('expert', ...)`); modify `quantum-course/index.html`, `quantum-course/certificate.html`, `quantum-course/admin.html` (load `phase8-modules.js` after `phase5-modules.js`, before `genai-extensions.js`); `tests/helpers/load-course.js` (`DATA_FILES`); `scripts/validate-curriculum.js` (`DATA_FILES`); `scripts/browser-smoke.mjs` (lesson content smoke); `tests/phase8-content.test.js` (new); count updates in `tests/validate.test.js`, `tests/phase4-quiz.test.js`, `tests/phase4-ui.test.js`, `tests/phase5-ops.test.js`, `tests/phase6-ops.test.js`; docs/README regenerated/updated.

**Test first (`tests/phase8-content.test.js`):**
- L34 exists through `CourseRegistry`, number 34, level `expert`, id `quantum_sensing`, prereqs `["quantum_mechanics_intro"]`, passing score 85, `lastReviewed` valid YYYY-MM within the 6-month window, `sources` ≥3.
- 12 questions (10 multiple-choice, 1 multi-select, 1 ordering), each tagged with a concept in `concepts`, each explanation >15 chars, unique ids, multi-select non-degenerate, ordering permutation valid.
- Content markers: `What you'll build`, `Let's compute`, `Common misconception`, `Why this matters`; key terms: atomic clock, optical lattice, Ramsey, Mach-Zehnder/atom interferometry, gravimeter, magnetometer, NV centre, SQUID, squeezing, standard quantum limit, Heisenberg limit, QED-C, networked sensing, clock network, no-cloning / QKD distinction, `10^-18` (or 1e-18) precision; worked frequency/phase calculation; common misconception refuted (e.g. "quantum sensors are just smaller classical sensors"/"entanglement always helps").
- Registry load order in all three HTML entry points (`index.html`, `certificate.html`, `admin.html`) matches `DATA_FILES`/validator; `phase8-modules.js` after `phase5-modules.js` and before `genai-extensions.js`; loadCourse has 0 registry errors; snapshot is 34 lessons / 345 questions.

**Implementation:**
- `phase8-modules.js`: IIFE; guard COURSE_DATA/CourseRegistry like `phase5-modules.js`; lesson "Quantum Sensing: The Third Pillar" (M9), subtitle: "Atomic clocks, atom interferometers, gravimeters, magnetometers, and networked sensing — what quantum sensing actually measures and what it does not promise"; estimatedTime ~50, difficulty 4, lastReviewed `2026-12`, 3–5 sources (QED-C 2026 roadmap; NIST/JILA optical-clock reviews; atom-interferometry/gravimetry reviews; NV-diamond magnetometry reviews; LIGO squeezed-light results).
  - Content sections: what you'll build; why sensing is the closest-to-commercial quantum technology; atomic clocks & optical lattice clocks (fractional uncertainty ~1e-18, ~1 s over age of universe scale; Ramsey method); atom interferometers & gravimeters (light-pulse Mach-Zehnder, Δφ = k_eff g T²); magnetometers (NV centres, SQUIDs/OPMs); "Let's compute": Ramsey/Mach-Zehnder phase for T = 0.1 s, k_eff = 4π/λ (λ=780 nm), g=9.81 → Δφ ≈ 2.0×10^6 rad (~3.2×10^5 cycles) — show why a π/2 pulse phase readout resolves tiny Δg; also frequency shift Δf = g Δh / c² (optical clock redshift ~1e-17 per metre? compute g*1/c² ≈ 1.09e-16; optical clock fractional uncertainty 1e-18 → cm-scale height sensitivity); quantum limits (shot noise SQL ∝ 1/√N; squeezing beats SQL; Heisenberg 1/N only with GHZ/entangled states fragile to loss); networked sensing (QED-C: networked sensing among closest-to-commercial; clock networks/relativistic geodesy; entanglement distribution; quantum illumination/radar caveats — entanglement does not give free lunch); common misconception ("quantum sensors are just hype" vs "entanglement always gives advantage" — most deployed sensors use superposition/interference, not entanglement; entanglement-based distributed sensing is promising but loss-limited); why this matters (bridge to M6 networking, L28 PQC/QKD, careers M8; full computing/sensing/communication trifecta).
  - 12 questions across concepts: `Atomic Clocks`, `Atom Interferometry`, `Quantum Limits & Squeezing`, `Magnetometry`, `Distributed Quantum Sensing`, `Quantum Sensing Landscape` (multi-select on which are genuine quantum-sensing mechanisms/caveats, ordering of Ramsey sequence or sensing application pipeline / clock-network timeline). Include one calculation question (phase shift / clock redshift) with numeric distractors grounded in the worked example.
- Update count-sensitive tests to 34/345 as appropriate (validate contiguous 1..34, phase4 total, phase5-ops snapshot/validator/README generated counts, phase6 docs counts, phase4-ui README marker `345 quiz questions`).
- Add smoke check: L34 renders content (`quantum_sensing`) and starts quiz; or fold into existing lesson rendering check? Add a dedicated check in `scripts/browser-smoke.mjs` (15 → 16 checks).
- Commit `feat(content): add M9 Quantum Sensing Primer (L34)`.

---

## Task 8.2: Capstone Tier 2 (Grover) and Tier 3 (VQC / barren plateau)

**Files:** Modify `quantum-course/capstone.html` (tier nav + Tier 2 & Tier 3 sections, rubrics, deliverables, self-check; Tier 1 remains first); `scripts/verify-samples.py` (new `capstone-grover` and `capstone-vqc` samples + checks; summary count 8 → 10 executable samples); `tests/phase3-modules.test.js` (extend capstone assertions) and/or `tests/phase8-content.test.js`; `quantum-course/admin.html` (capstone grading reference card covers Tiers 1–3); `quantum-course/README.md`; `docs/REVIEW_2026-12.md`? (historical, no); maybe `docs/AUTHORING_GUIDE.md` playbook link.

**Test first:**
- `capstone.html` has exactly one `<h1>`, all `aria-labelledby` targets exist, tier nav links/ids for `tier-1`, `tier-2`, `tier-3`; Tier 2 content: Grover, 2–3 qubits, amplitude amplification, `sin²((2k+1)θ)` with `θ = arcsin(1/√N)`, iterations 0..3, shots, Standard `StatevectorSampler`; Tier 3 content: PennyLane, VQC, tiny dataset, barren plateau, global vs local cost, `expval`, learning rate/seed, reproducible.
- Each tier rubric table weights sum to 100 and rows exist; all 3 `<pre><code>` starter snippets in `capstone.html` match the corresponding `scripts/verify-samples.py` samples (`capstone-noise`, `capstone-grover`, `capstone-vqc`) normalized-whitespace; no "verified in CI" claim (the pinned script is run in CI, but keep wording consistent with existing rule — say "verified by `scripts/verify-samples.py` (run in CI)" only if the existing test allows; prefer existing phrasing without "verified in CI").
- `tests/phase8-content.test.js` or phase3 test checks `verify-samples.py` includes the two new sample names and they are in the `check(...)` list.
- `scripts/verify-samples.py` passes on pinned venv: `capstone-grover` asserts ideal probability for marked `|11>` at k=0 ≈ 0.25, k=1 ≥ 0.9, k=2 ≈ 0.25 (tolerances for 4096 shots); `capstone-vqc` asserts finite loss, accuracy on the 4-point dataset ≥ 0.75 (or deterministic training improvement) and gradient-norm global vs local comparison showing local gradient variance > global (with several seeds).
- `admin.html` grading reference mentions Tier 1, Tier 2, Tier 3 (Tier 2: Grover implementation/curve/analysis; Tier 3: VQC training, barren-plateau demonstration, local-cost fix, write-up) while keeping schema-limitations note.
- Smoke: capstone page renders Tier 2 & Tier 3 headings and starter code blocks (extend existing/new check 16 → 17 or incorporate in check 16).

**Implementation:**
- `capstone.html`:
  - Hero copy: "Capstone Project Track — Tiers 1–3" + tier overview cards/links with time estimates and prerequisites (Tier 1: Bell pair, 2–4 h, L1–L9; Tier 2: Grover, 3–5 h, L5–L8/L9 + L25? use actual lesson numbers/ids: L5 Multi-Qubit Gates, L6 Circuits, L7 Entanglement, L8 Quantum Algorithms I, L9 Qiskit; Tier 3: VQC, 4–6 h, L13/L14/L15/L30/L31 + Python/PennyLane).
  - Keep Tier 1 sections unchanged as anchor `id="tier-1"`; add heading navigation at top (accessibility links); add Tier 2 section `id="tier-2"` with goal/prereqs/deliverable, Part A theory/amplitude amplification (formula + worked table for N=4: k=0 25%, k=1 100%, k=2 25%, k=3 25%), Part B runnable Qiskit 2.x sample (manual oracle CZ + diffusion, loop k 0..3, `StatevectorSampler` shots=4096, print success probability table; starter verified by `capstone-grover`), Part C analysis questions (why k=2 overshoots/wraps; shot-noise spread; compare 2 vs 3 qubits? maybe optional extension to 3 qubits: N=8, optimal k=2? For 3 qubits θ=arcsin(1/√8)=20.7°, k=2 gives sin²(5*20.7°)=~0.999? Actually optimal k ≈ π/(4θ)-1/2 ≈ 1.63 -> k=2 gives ~0.99; mention extension), rubric weights e.g. Grover circuit correctness 30, amplitude-amplification curve 25, shot-noise & deviation analysis 25, reproducibility 10, write-up 10 = 100; deliverables; self-check.
  - Add Tier 3 section `id="tier-3"` with goal/prereqs/deliverable, Part A VQC on tiny dataset (XOR or 4-point binary classification: e.g. inputs `[0,0]->0, [0,1]->1, [1,0]->1, [1,1]->0` XOR is non-linearly separable; 2 qubits data encoding RX, variational ansatz RY/RZ + CNOT, measure expval PauliZ, cost MSE, Adam optimizer), Part B runnable PennyLane 0.45 sample: train a 2-qubit VQC on 4-point XOR (or linearly separable? XOR better shows need entanglement; but training success threshold need verify) + barren-plateau probe: 6-qubit random circuit with global cost `<Z0>` vs local cost average `<Zi>`, compute gradient norm across e.g. 8 seeds and print mean; show local gradient ~larger than global. Keep runtime <5 s. Part C explain barren plateau, local cost fix, business of measurement/readout, write-up; rubric weights: VQC implementation/training 30, barren-plateau experiment 25, local-cost fix & explanation 25, reproducibility 10, write-up 10 = 100; self-check.
  - Tier 1 rubric remains 100; existing test iterates all rubric rows globally; update test to scope per tier or ensure total across all tables? Existing test regex collects all `<tr><td>...` weights; with three rubrics sum becomes 300. Update test to find each rubric table/section and assert each sums to 100.
- `scripts/verify-samples.py`: add `"capstone-grover"` and `"capstone-vqc"` strings matching code blocks verbatim (normalized); add checks; print "all 10 executable samples ...".
- `admin.html`: update capstone card to "Capstone grading reference (Tiers 1–3)" listing tier rubrics/weights concisely + link; keep complaints about no submissions table.
- `README.md`: generated assessment line updated in generator to `Capstone Tiers 1–3`; feature section mention Tier 2/3; update admin description if needed.
- Commit `feat(capstone): add Tier 2 Grover and Tier 3 VQC capstones with verified samples`.

---

## Task 8.3: Quarterly freshness refresh + automated freshness report

**Files:** Create `scripts/check-freshness.js`; modify `package.json` (`"check:freshness": "node scripts/check-freshness.js"`), `.github/workflows/ci.yml` (step after check:readme), `docs/FRESHNESS.md` (ritual step 2 includes `npm run check:freshness`; current snapshot counts 34 lessons; quarterly refresh log table; next scheduled March 2027), `docs/AUTHORING_GUIDE.md` (counts 34/345, phase8 file row, load order, freshness script), `tests/phase8-content.test.js` (freshness report tests), docs count updates in `quantum-course/README.md`, `docs/SUPABASE_SETUP.md`, historical banners (`docs/CONTENT_IMPROVEMENT_ROADMAP.md`, `docs/CRITICAL_REVIEW.md`, `docs/CURRICULUM_QUALITY_REMEDIATION_PLAN.md`, `quantum-course/IMPLEMENTATION_SUMMARY.md`, top-level summaries), `tests/phase6-ops.test.js` expected 34/345.

**Test first:**
- `node scripts/check-freshness.js --month 2026-12` exits 0 and prints dated lesson count (25 after M9), stale count 0, missing required count 0, and each required time-sensitive lesson ids are included (`practical_qiskit`, `practical_cirq`, `practical_pennylane`, `practical_tfq`, `practical_braket`, `cloud_comparison`, `fault_tolerance_magic_states`, `pqc_migration`, `reading_quantum_claims`, `quantum_sensing`, etc.).
- `--month 2028-01` (beyond 6 months) exits nonzero and lists stale lessons (`lastReviewed` `2026-12` older than cutoff `2027-07`), proving the guard catches drift; `--json` returns parseable summary counts.
- A required time-sensitive lesson missing `lastReviewed` or `sources` is reported as missing (test via exported pure function? Make script export `buildFreshnessReport(courseData, month)` and test with synthetic mini-data by requiring module; CLI guarded by `require.main === module`).
- All dated lessons after M9 satisfy 6-month window relative to Dec 2026 (25 dated), sources ≥1.
- Docs: FRESHNESS.md includes refresh log entry dated Dec 2026, `npm run check:freshness`, next March 2027; README generated overview says 34/345; phase6 docs checks pass with new counts.

**Implementation:**
- `scripts/check-freshness.js`: load course via `scripts/validate-curriculum.js` (`loadCourseInVm`); extract all lessons with `lastReviewed` and `sources`; define required time-sensitive id list; compute cutoff = month minus 6 months (same semantics as tests, dynamic `--month` or current date); report per-lesson (id, number, title, lastReviewed, sources count), errors for stale or missing; exit 1 on errors; `--json` output; export `buildFreshnessReport` for tests.
- Actually perform the Dec-2026 audit: run `npm run check:freshness`, confirm 25 dated lessons within window and sources present. Update `docs/FRESHNESS.md` "Current snapshot" (34 lessons incl. M9 sensing; audit date 2026-12-28; all time-sensitive lessons `2026-12`; next scheduled March 2027) and add "Quarterly refresh log" table with 2026-12-28 row (audited with script; no stale content; Phase 8 content additions).
- Update docs/counts/README via `npm run gen:readme`; update generator assessment line to "Capstone Tiers 1–3".
- Update CI workflow step `npm run check:freshness`.
- Commit `feat(ops): quarterly freshness report, Dec-2026 refresh log and CI gate`.

---

## Task 8.4: Integration, smoke, full gates, review, Council, PR

**Files:** `scripts/browser-smoke.mjs` (check count 15 → 17: M9 L34 render/quiz; capstone tiers 2/3 render + code blocks), `tests/phase8-content.test.js`, README, plan/ledger, `quantum-course/README.md` structure, docs/plans.

**Steps:**
1. Browser smoke additions (fresh pages; no page errors): L34 `quantum_sensing` renders content, starts quiz (12 questions, 6-question subset sample) and states; capstone page shows Tier 1/2/3 headings and all three starter code blocks, tier nav anchors resolve.
2. Run all gates: `npm test`, `npm run validate`, `npm run check:readme`, `npm run check:freshness`, `npm run test:smoke`, `/tmp/qcourse-venv/bin/python scripts/verify-samples.py` (10 executable samples + cloud syntax), `node --check` changed JS, `git diff --check`.
3. Update ledger `.superpowers/sdd/2026-12-28-phase-8-content/progress.md` (gitignored), push branch with WibbleWorks active (`gh auth status`), fresh whole-branch reviewer subagent over `174608c..HEAD`; fix Critical/Important test-first; rerun gates; commit.
4. LLM Council (3 collectors + 3 rankers; discover models via opencode models; same pattern as Phase 7); fix findings; rerun gates; push.
5. Confirm `gh auth status` WibbleWorks; open PR `--repo WibbleWorks/Quantum --base main --head remediation/2026-12-phase8` with summary, verification, review/Council outcome, known follow-ups.

**Verification success criteria:**
- 34 lessons / 345 questions; validator 0 errors / 0 warnings; README in sync; freshness report 0 stale / 0 missing; 10 Python samples pass on pinned env; 17/17 smoke checks; unit tests green.
- M9 content is scientifically accurate, honestly framed, and cross-linked to M6/L28/M8.
- Capstone Tiers 1–3 each have a runnable, verified sample, worked example, rubric summing to 100, deliverables and self-check; admin dashboard grading reference covers all three tiers.
- Freshness ritual is executable (`npm run check:freshness`), in CI, documented with a refresh log and next scheduled March 2027.
