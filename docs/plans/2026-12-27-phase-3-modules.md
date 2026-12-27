# Phase 3 — Highest-Value New Modules & Capstone Tier 1 — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Deliver the four highest-value 2026 extensions from review §6: **M1 Fault Tolerance & Magic States**, **M2 PQC & Migration Playbook**, **M3 Reading Quantum Claims Critically** (lessons 27–29), plus the **M7 Capstone Tier 1** assessment track. Every new lesson meets `docs/AUTHORING_GUIDE.md` (10+ questions, ≥1 multi-select, ≥1 ordering, concepts tagged, worked example, misconception, forward links) and validates at 0 errors / 0 warnings.

**Architecture:** A new data file `quantum-course/quantum-modules.js` registers lessons 27–29 on `COURSE_DATA` (loaded after `phase3-curriculum.js`, before `genai-extensions.js`). It also exposes pure helper `window.computeMagicBudget(logicalQubits, tPerLogical, yieldPct)` + DOM handler `window.runMagicBudget()` for M1's inline calculator widget. Capstone Tier 1 is a standalone `quantum-course/capstone.html` assessment track (not a numbered lesson), linked from the sidebar and README, with a runnable Qiskit 2.x starter snippet verified by `scripts/verify-samples.py`.

**Tech Stack:** Vanilla JS curriculum data, Node `node:test` harness, HTML/CSS, Python 3.15 `/tmp/qcourse-venv` (Qiskit 2.6.3 + Aer 0.18.4) for the capstone sample.

**Spec:** `docs/REVIEW_2026-12.md` §4 (Dec-2026 fact base), §6 (M1, M2, M3, M7); `docs/plans/2026-12-20-quantum-course-remediation.md` Phase 3 outline; Appendix B of that plan for facts.

---

## Ground rules

1. Worktree `../Quantum-phase3`, branch `remediation/2026-12-phase3` (from main `d4809b3`). Never commit to main.
2. Commit per task; `npm test` green after each commit. Update lesson-count invariants in `tests/validate.test.js` as each lesson lands (27 → 28 → 29) so every commit stays green.
3. New lesson content uses inline `content: \`...\`` template literal (avoids JS quote-escaping); no backticks or `${` inside the body. All fact claims traceable to the fact base (Appendix B / `docs/REVIEW_2026-12.md` §4); hedge vendor roadmaps as vendor claims.
4. Required content markers per lesson: "What you'll build", "Let's compute" (worked example), "Common misconception", "Why this matters" (tests assert these markers).
5. `AUTHORING_GUIDE §5.2` passing score for `expert` = **85**.

---

## Task 3.1: M1 — Fault Tolerance & Magic States (lesson 27) + calculator helper

**Files:**
- Create: `quantum-course/quantum-modules.js`
- Modify: `quantum-course/index.html` (add `<script src="quantum-modules.js"></script>` after `phase3-curriculum.js`)
- Modify: `tests/helpers/load-course.js` (add `'quantum-modules.js'` to `DATA_FILES` after `phase3-curriculum.js`)
- Modify: `tests/validate.test.js` (lesson count 26 → 27, numbers 1..27)
- Create: `tests/phase3-modules.test.js`

**Test first** (`tests/phase3-modules.test.js`): assert M1 lesson exists with id `fault_tolerance_magic_states`, number 27, level expert, prerequisites `["quantum_error_correction"]`, passingScore 85, ≥10 questions with ≥1 multi-select + ≥1 ordering, every question concept in concepts, content contains markers `What you'll build`, `Let's compute`, `Common misconception`, `Why this matters`, terms `magic state`, `cultivation`, `distillation`, `lattice surgery`, `real-time decoding`, `Gidney`, `Starling`, `Apollo`, `Sol`, `IonQ`, `DARPA`, `99.99%`, `1,600`; content contains calculator DOM ids `magicLQ`, `magicT`, `magicYield`, `magicBudgetResult`; `computeMagicBudget(100, 1000, 8)` returns `{totalT: 100000, attempts: 1250000, ...}`; lastReviewed `2026-12`, sources ≥3.

**Implementation:**
- `quantum-modules.js` IIFE: guard `typeof COURSE_DATA === 'undefined'`; define lessons in `COURSE_DATA.levels.expert.lessons.<id> = {...}` (number 27). Define/export `window.computeMagicBudget` and `window.runMagicBudget` (pure arithmetic: `totalT = logicalQubits * tPerLogical`, `attempts = totalT / (yieldPct/100)`, `factorySecondsAt1PerMicrosecond = attempts * 1e-6`, yield clamped >0). `runMagicBudget` reads DOM values and writes result text to `#magicBudgetResult`.
- Lesson 27 content sections:
  1. 🔑 What you'll build (read a fault-tolerance resource estimate; explain logical qubits, magic states, decoding; connect to L11/L12).
  2. 🧱 Logical qubits in practice (memory vs gate fidelity; distance/Λ; Helios 99.9995% d=7 Oct 2026; below-threshold on three experiments/two modalities; vendor logical counts differ).
  3. ✨ Magic states: the non-Clifford resource (Clifford non-universal; T gate via magic-state injection; distillation vs cultivation; Google Oct 2026: 99.99% T-state fidelity, ~40× reduction, ~8% retention; caveat: below-threshold magic-state preparation scaling not yet demonstrated).
  4. 🧮 Worked example: "Let's compute a magic-state budget" with explicit numbers: 100 logical qubits × 1,000 T gates = 100,000 T states; at 8% cultivation retention → 1,250,000 attempts; at 1 µs/attempt per factory → ~1.25 factory-seconds (toy model, not a full resource estimate). Interactive calculator widget with ids above and button `onclick="runMagicBudget()"`.
  5. 🔧 Lattice surgery and real-time decoding (patch merge/split; ~1 µs superconducting cycle vs ~40 µs attention-based decoder → latency gap; Relay-BP + 2 nm ASIC; trapped-ion ms cycles).
  6. 📄 Reading Gidney's RSA-2048 estimate (May 2025): <1M noisy qubits, <1 week, ~1,600 logical qubits incl idle patches, 0.1% physical error assumption, 1 µs cycle, cultivation/yoked surface codes; how to read a resource estimate: assumptions, footprint, runtime, T-count, factories, distance).
  7. 🗺️ 2029–2030 roadmaps (vendor claims: IBM Starling 2029 ~200 LQ/~100M ops; Quantinuum Sol 2027 ~100 LQ / Apollo 2029; IonQ 800 LQ 2027; DARPA QBI 2033; not directly comparable).
  8. ⛔ Common misconception: "fault tolerance means error-free" / "logical = physical" / "cultivation removes the need for magic-state overhead" with refutation.
  9. 🚀 Why this matters (workforce skill: read resource estimates; connect to M2 PQC deadlines).
- Quiz: 10 questions (7 MC + 1 multi-select + 1 ordering + 1 MC), concepts `["Logical Qubits","Magic-State Distillation","Magic-State Cultivation","Lattice Surgery","Real-Time Decoding","Resource Estimation","Fault-Tolerance Roadmaps"]`:
  1 MC logical vs physical; 2 MC why magic states needed; 3 MC distillation vs cultivation; 4 MC Google Oct-2026 numbers; 5 MC lattice surgery; 6 MC decoding latency; 7 MS true statements about Gidney 2025 estimate; 8 ordering fault-tolerance workflow (physical qubits → code patches → syndrome cycle → lattice-surgery logical gates → magic-state T injection → logical readout); 9 MC roadmap target (Starling 2029); 10 MC below-threshold magic-state prep caveat / logical fidelity meaning. All explanations explicit.
- `lastReviewed: "2026-12"`; `sources` list.

**Verify:** `npm test` (expect 53+), `node --check quantum-modules.js`, browser validator 0/0.

**Commit** `feat(content): add M1 Fault Tolerance & Magic States (L27) with budget calculator`.

---

## Task 3.2: M2 — PQC & Migration Playbook (lesson 28)

**Files:** `quantum-course/quantum-modules.js`, `tests/validate.test.js` (27→28), `tests/phase3-modules.test.js`.

**Test first:** lesson id `pqc_migration`, number 28, level expert, prerequisites `["shors_algorithm"]`, passingScore 85, ≥10 Qs (≥1 MS + ≥1 ORD), markers, terms `Harvest-Now-Decrypt-Later`, `Mosca`, `FIPS 203`, `FIPS 204`, `FIPS 205`, `HQC`, `CNSA 2.0`, `EO 14412`, `OMB M-26-15`, `2030`, `2031`, `2035`, `Anthropic`, `Lean 4`, `Cloudflare`, `cryptographic agility`; metadata 2026-12, sources ≥3.

**Content sections:**
1. What you'll build: explain why migration is present-tense; apply Mosca; run a migration playbook.
2. 📦 Threat model: HNDL + Mosca's theorem (X + Y > Z); signatures (not HNDL but long migration/forgery risk); symmetric AES-256 fine (Grover quadratic; use 256-bit).
3. 📜 Standards & deadlines: FIPS 203 ML-KEM / 204 ML-DSA / 205 SLH-DSA (Aug 2024; old CRYSTALS names); HQC backup KEM (2025); NIST IR 8547 (Oct 2026) deprecate after 2030 / disallow after 2035; EO 14412 + OMB M-26-15: federal high-value KEM by Dec 31 2030, signatures Dec 31 2031, TLS 1.3 by Jan 2 2030; UK NCSC top priority Jan 1 2031; Singapore CII end-2031; CNSA 2.0 for NSS.
4. 🧮 Worked example: "Let's compute a Mosca deadline": data must stay confidential X=10 years; migration Y=3 years (say); if CRQC credible in Z=12 years, X+Y=13>12 → start now; show deadline date (e.g. if today 2026, Z=12→2038, latest start 2035? Need arithmetic: latest start = 2038-3=2035; hmm still future; choose numbers clear). Or 15-year medical records + 5-year migration, CRQC plausible 2035 → need start by 2030? X+Y=20 > Z=9 (2035-2026) → already behind; show. We'll write explicit formula and example.
5. ⚡ December 2026 case study: Anthropic Nov 30 2026 lattice papers (Claude-discovered theoretical quantum attacks on structured lattices; Lean 4 verification; 21-cryptographer panel: no practical break, more resources than known attacks); NIST Dec 3 statement confident in standards + more aggressive deprecation timeline planned; NSA/CISA/ONCD Dec 2 accelerated PQC advisory (not immediate widespread threat); Cloudflare moved full PQ target 2029→end 2027; Anthropic/OpenAI self-migration H1 2027; takeaway: timelines can move, agility matters, no need to panic.
6. 🛠️ Migration playbook: 1 inventory/CBOM; 2 risk-prioritize (long-lived data, HNDL, high-value); 3 cryptographic agility (abstraction/config); 4 hybrid deployment (ML-KEM + X25519/ECDH; hybrid signatures); 5 certificates/PKI/code signing; 6 firmware/roots of trust (hard to update → plan hardware refresh); 7 vendor/product readiness & performance; 8 test/interoperability/pilot; 9 monitor & refresh.
7. Common misconception: "PQC = QKD/quantum internet"; "Shor breaks AES too" (no; symmetric polite); "we can wait for a CRQC" (HNDL).
8. Why this matters (workforce demand, deadlines, policy).
**Quiz 10** (8 MC? include MS + ordering):
- scenario "org has 10 years of encrypted medical records — what first?" correct: inventory cryptographic dependencies + prioritize long-lived data + plan migration; distractors.
- HNDL definition; Mosca formula; FIPS names; deadlines; CNSA 2.0; Dec 2026 AI episode fact (no practical break, NIST confident, more aggressive timeline); symmetric AES; migration playbook ordering; MS true statements about cryptographic agility/hybrid/firmware; etc. Concepts `["Harvest-Now-Decrypt-Later","Mosca's Theorem","FIPS 203/204/205","CNSA 2.0","PQC Migration Playbook","Cryptographic Agility","AI-Assisted Cryptanalysis"]`.

**Verify/commit** similarly.

---

## Task 3.3: M3 — Reading Quantum Claims Critically (lesson 29)

**Files:** `quantum-course/quantum-modules.js`, `tests/validate.test.js` (28→29), `tests/phase3-modules.test.js`.

**Test first:** lesson id `reading_quantum_claims`, number 29, level expert, prereqs `["quantum_algorithms_1"]`, passingScore 85, ≥10 Qs incl MS+ORD, markers, terms `Sycamore`, `Jiuzhang`, `Quantum Echoes`, `OTOC`, `verifiable`, `supremacy`, `physical`, `logical`, `QML`, `13,000`, `falsif`, `ledger`; metadata.

**Content sections:**
1. What you'll build: a repeatable press-release autopsy + advantage claims ledger.
2. 📒 The claims ledger (dated table): RCS Sycamore 2019 (contested; IBM disputed baseline; later classical algorithms narrowed gap), Gaussian boson sampling Jiuzhang 2020 (contested), Quantum Echoes Oct 2025 (Nature; OTOC on Willow; ~2h vs est 13,000× classical tensor-network / ~150 years Frontier; verifiable expectation value; Google red-team ~10 person-years, 9 algorithms; Google-affiliated Apr 2026 preprint argues belief-propagation tensor networks can't simulate; **as of late 2026: no published classical reproduction = standing, not proof of hardness**; companion molecular demo not yet beyond classical), QML claims (2026 surveys: parity not advantage; no deployable capability; quantum-data learning promising at 30–40 noisy qubits but bottleneck data acquisition).
3. 📖 Terminology discipline: table supremacy (retired) vs advantage vs utility vs verifiable advantage; physical vs logical qubits; circuit-level vs end-to-end; per-cycle vs per-gate logical error; quantum-inspired classical; "solved" vs benchmark; vendor definitions differ.
4. 🧮 Worked example: "Let's compute what 13,000× means" — 2.1 hours × 13,000 ≈ 27,300 hours ≈ 3.1 years (Frontier estimate ~3.2 years vs 2.1 h); and "put a quantum claim under a microscope" checklist: metric, baseline, assumptions, input/output, reproduction, falsifier. Example compute physical/logical ratio (e.g. 1,600 logical × ~1000 physical ≈ 1.6M; Gidney refined <1M) — hmm use 1,600 logical including idle * ~430-1352 physical per logical → <1M; maybe keep simple: "100 logical qubits × ~600 physical/logical ≈ 60,000 physical".
5. 🛠️ The autopsy method (5 steps): identify metric; baseline & hardware assumptions; input/output overheads; independent reproduction/classical responses; falsification criterion; verdict one of {complexity separation, computational/verifiable benchmark advantage, practical advantage, insufficient evidence}.
6. Common misconception: "quantum advantage is binary / a bigger qubit count means better / benchmark wins are practical / no classical reproduction means proven hard"; refute.
7. Why this matters: investing, policy, journalism, due diligence.
**Quiz 10** incl ordering autopsy steps; MS true statements; classify Sycamore 2019 sense 2 contested; Quantum Echoes status standing/verifiable/sense 2 not practical; QML 2026 status; terminology; physical vs logical; falsifier question. Concepts `["Advantage Claims Ledger","Verifiable Advantage","Benchmark Claims","Terminology Discipline","Press-Release Autopsy","Falsifiability"]`.

**Verify/commit.**

---

## Task 3.4: M7 Capstone Tier 1 assessment track

**Files:**
- Create: `quantum-course/capstone.html`
- Modify: `scripts/verify-samples.py` (add executable capstone noise sample)
- Create/extend: `tests/phase3-modules.test.js` (capstone checks)
- Modify: `quantum-course/README.md` (link + description)

**Content:** standalone styled page (link `styles.css`; simple embedded `<style>` if helpful) titled "Capstone Project Track — Tier 1: Bell pair from simulator to noisy Qiskit". Sections:
- Goal & prerequisites (L7/L9; in-browser simulator).
- Part A: build Bell pair in in-browser circuit simulator; record four outcome probabilities; verify only 00/11.
- Part B: reproduce in Qiskit 2.x with `StatevectorSampler` then add noise with `AerSimulator` + `NoiseModel` (depolarizing error via `qiskit_aer.noise.depolarizing_error` or `NoiseModel` adding depolarizing error to `h`/`cx` gates) and compare histograms; run 1024 shots multiple times.
- Starter code (verified by `scripts/verify-samples.py`): create Bell, run ideal and noisy AerSimulator, print counts; assert runs. Need test actual code; we'll write and verify.
- Deliverables + submission: repo link/PR or instructor form (no backend form shipped); include results table, explanation, reflection; rubric (simulator correlation correctness 25%, Qiskit reproduction 25%, noise comparison 20%, explanation 20%, reproducibility 10%); instructor grading via Supabase admin cohort view (`progress_admin_view`/`cohort_pass_rate`) note.
- Self-check checklist.
- Link in sidebar `main.js` buildNavigation (after levels, append Capstone link) and README.

**Verify:** file exists, required section strings present; verify-samples `capstone-noise` passes in venv; `npm test`.

**Commit** `feat(content): add Capstone Tier 1 track (capstone.html + verified noisy Bell sample + nav link)`.

---

## Task 3.5: Docs/integration/final checks

**Files:** `quantum-course/README.md`, `docs/AUTHORING_GUIDE.md`, `tests/validate.test.js` or phase3 tests, `quantum-course/index.html`, `main.js`.

1. README: update counts to **29 lessons, 290 quiz questions** (verify exact by data dump; adjust if wording), add `futures`/`quantum-modules.js` and `capstone.html` to project structure, list M1–M3 in course structure (Expert level: 27, 28, 29) + Capstone track; mention calculator.
2. AUTHORING_GUIDE §1 table add `quantum-modules.js` (L27–L29); load order include it.
3. Ensure `validateCurriculum` 0/0, all tests green, `scripts/verify-samples.py` all pass (incl capstone sample), browser check (validator + new lesson render + capstone link) with local server/Chrome.
4. Run `git diff --check`, `node --check quantum-course/*.js`.
5. Commit `docs/content: Phase 3 integration — counts, authoring guide, capstone links`.

---

## Acceptance checklist
- 29 lessons numbered 1..29 contiguous; every quiz ≥10 Qs; ≥1 MS + ≥1 ORD per new lesson; all concepts tagged; passing score 85 for expert.
- New lessons include all four AUTHORING_GUIDE §4.1 markers and Dec-2026 fact-base sources.
- Capstone Tier 1 page exists, linked, rubric + runnable noisy-Bell sample verified.
- `npm test` green, `verify-samples.py` green, validator 0/0.

*Plan authored 2026-12-27 for Phase 3 of the Dec 2026 remediation.*
