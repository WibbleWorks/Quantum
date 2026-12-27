# Phase 5 — Remaining Modules + Ops — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Complete the Dec-2026 remediation roadmap's final phase: add modules **M4 AI × Quantum**, **M5 Quantum Software Stack Lab**, **M6 Quantum Networking & Distributed QC**, and **M8 Careers in Quantum** (lessons 30–33), and finish the platform/ops items from review §7.5: single data-registration schema + loader, validator gap closure + CI, Playwright smoke suite, README generation from `COURSE_DATA`, freshness badges + quarterly refresh ritual, and a legacy-distractor upgrade pass.

**Architecture:**
- New `quantum-course/course-registry.js` (loaded right after `course-data.js`): one registration path (`CourseRegistry.registerLesson(levelKey, lesson)`, `CourseRegistry.setLevelDescription(...)`, `CourseRegistry.getErrors()`) replacing direct `COURSE_DATA.levels.<level>.lessons[id] = ...` mutations in the extension files. `COURSE_DATA` remains the single canonical schema.
- New `quantum-course/phase5-modules.js` (loaded after `quantum-modules.js`, before `genai-extensions.js`) registers lessons 30–33 on the registry.
- Validator (`validateCurriculum`) extended to enforce the §7.5 gap list so the console/CI guard matches `tests/validate.test.js`.
- Node scripts (`scripts/validate-curriculum.js`, `scripts/generate-readme.js`, `scripts/browser-smoke.mjs`) + `.github/workflows/ci.yml`; Playwright as a devDependency for browser smoke tests.
- Freshness badge in `main.js` lesson shell when `lesson.lastReviewed` exists; quarterly refresh ritual documented in `docs/AUTHORING_GUIDE.md` and `docs/FRESHNESS.md`.
- Legacy distractor pass: upgrade filler/joke distractors in legacy (pre-Phase-2) questions in L1–L4 / GenAI / Impact content; add a regex guard test for banned filler patterns.

**Spec:** `docs/REVIEW_2026-12.md` §6 (M4/M5/M6/M8), §7.5; Phase 5 outline in `docs/plans/2026-12-20-quantum-course-remediation.md`; fact base §4 (4.4–4.7).

---

## Ground rules

1. Worktree `../Quantum-phase5`, branch `remediation/2026-12-phase5` (from main `005bffa`). Never commit to `main`.
2. Commit per task; `npm test` green and validator 0 errors/0 warnings after every commit.
3. New lessons: `expert`/`phd`/`advanced` per spec, 10+ questions each with ≥1 multi-select + ≥1 ordering, concepts tagged, four `AUTHORING_GUIDE §4.1` markers, `lastReviewed: "2026-12"`, ≥3 sources traceable to the fact base; M5 Lab Track includes "Errors you'll hit".
4. Progress/quiz/UI compatibility: existing 29 lessons and 293 questions unchanged except distractor upgrades; new lessons append numbers 30–33 contiguously.
5. `gh` active account must be WibbleWorks before PR/merge; check `gh auth status` before creating the PR.

---

## Task 5.1: Data registry + loader consolidation

**Files:** Create `quantum-course/course-registry.js`; modify `course-data.js` (if needed to expose registry hook), `core-curriculum.js`, `phase3-curriculum.js`, `quantum-modules.js`, `genai-extensions.js`, `practical-examples.js`, `index.html`, `tests/helpers/load-course.js` (`DATA_FILES`), `tests/phase5-ops.test.js` (new).

**Test first:** registry is defined after course-data.js; extension files contain no direct `COURSE_DATA.levels.<level>.lessons.<id> =` mutation; registry rejects duplicate lesson id/number with errors and records them; `registerLesson` requires level bucket and lesson id; `setLevelDescription` works; load order includes `course-registry.js` after `course-data.js`; full `COURSE_DATA` unchanged (29 lessons, 293 Qs, validator 0/0).

**Implementation:** `course-registry.js` IIFE exposing `window.CourseRegistry` with `registerLesson(levelKey, lesson)`, `setLevelDescription(levelKey, desc)`, `getErrors()`, `snapshot()`. Refactor the 5 extension data files to call `CourseRegistry.registerLesson('<level>', {...})` instead of direct assignment (verify each closing `};` → `});`). Update `index.html` and `tests/helpers/load-course.js` DATA_FILES order.

**Verify:** `npm test`, validator 0/0.

**Commit** `refactor(data): consolidate lesson registration behind CourseRegistry loader`.

---

## Task 5.2: Validator gap closure + CI validator script

**Files:** `quantum-course/core-curriculum.js` (`validateCurriculum`), `scripts/validate-curriculum.js` (new), `package.json` (scripts), `tests/validate.test.js`, `tests/phase5-ops.test.js`.

**Test first:** synthetic-data tests for each new check:
- ordering with empty `options` errors;
- prerequisite self-reference and cycle errors;
- lesson numbers non-contiguous errors;
- duplicate question IDs within a lesson errors;
- duplicate or empty option texts errors;
- missing question text / explanation / concept errors;
- degenerate multi-select (all options correct) errors;
- missing `content` and `contentUrl` errors;
- lesson `level` mismatch with bucket errors;
- unknown question type errors (already added in Phase 4 — keep);
- real curriculum still 0/0; `scripts/validate-curriculum.js` exits 0 on repo and non-zero on synthetic bad data (test via `child_process` or direct invocation).

**Implementation:** add the checks to `validateCurriculum`; add `scripts/validate-curriculum.js` that loads scripts via the same helper logic (no test dependency ideally: inline VM load of `quantum-sim.js`, `course-registry.js`, data files, `core-curriculum.js` — load order matching index.html) and prints errors/warnings, exits 1 on errors or warnings; add `"validate": "node scripts/validate-curriculum.js"` to package.json.

**Verify:** `npm test`, `npm run validate`.

**Commit** `feat(validator): close §7.5 validator gaps and add Node validator script`.

---

## Task 5.3: README generation + freshness badges/ritual

**Files:** `quantum-course/README.md` (add generated markers block), `scripts/generate-readme.js` (new), `quantum-course/main.js` (freshness badge in lesson shell), `quantum-course/styles.css` (`.freshness-badge`), `docs/FRESHNESS.md` (new) + `docs/AUTHORING_GUIDE.md`, `package.json` scripts, tests.

**Test first:** generator `--check` passes when README in sync and fails on drift (test writes temp copy or exposes pure function); README generated block lists all 5 levels, counts (33 lessons / 333 questions after content tasks — adjust to current count as tasks land: final 33/333), and links `certificate.html` + `capstone.html`; `main.js` renders freshness badge for lessons with `lastReviewed` and emits none when absent; CSS class exists; `docs/FRESHNESS.md` describes quarterly ritual + `lastReviewed` rule.

**Implementation:** `scripts/generate-readme.js` reads `COURSE_DATA` via `tests/helpers/load-course.js` (or its own VM loader), builds a Markdown overview block between `<!-- COURSE_OVERVIEW:START -->` and `<!-- COURSE_OVERVIEW:END -->` (levels, lesson numbers/titles/freshness, totals, assessment links) and writes README (or `--check` exits 1 if mismatch); wire `"gen:readme"` / `"check:readme"`. In `main.js` `showLesson` shell, append `<span class="freshness-badge" title="...">Last reviewed: ${lesson.lastReviewed}</span>` inside `.lesson-header` when `lesson.lastReviewed`; CSS style subtle badge; document quarterly refresh ritual in `docs/FRESHNESS.md`.

**Verify:** `npm test`, `npm run check:readme`, browser check badge visible.

**Commit** `feat(ops): add README generator and visible lesson freshness badges`.

---

## Task 5.4: CI workflow + Playwright smoke suite

**Files:** `.github/workflows/ci.yml` (new), `scripts/browser-smoke.mjs` (new), `package.json` (devDependency `playwright`, scripts `test:smoke`), `.gitignore` (node_modules/dist if absent), `tests/phase5-ops.test.js` (static checks).

**Test first (static in phase5-ops):** workflow runs `npm test`, `npm run validate`, `npm run check:readme`, `npm run test:smoke`; smoke script covers: validator 0/0 in browser; `window.course.animations !== null`; Continue Learning button fires; MS/ORD keyboard reachable; sign-in merge preserves local progress.

**Implementation:** smoke script starts an in-process static HTTP server on an ephemeral port (serve `quantum-course/` with correct content types), launches `chromium` via `playwright`, navigates, runs assertions across index/certificate/quiz flows, prints pass/fail, kills browser/server, exits non-zero on failure. CI workflow: `actions/checkout`, `actions/setup-node` (Node 24), `npm install`, `npx playwright install --with-deps chromium`, then test/validate/readme/smoke. Install `playwright` devDependency locally (`npm install --save-dev playwright`), run `npx playwright install chromium` if needed, and verify `npm run test:smoke` passes locally.

**Verify:** `npm test`, `npm run test:smoke`.

**Commit** `ci: add validator/README/Playwright smoke workflow and browser smoke suite`.

---

## Task 5.5: M4 AI × Quantum (L30, Expert) + M5 Software Stack Lab (L31, Expert)

**Files:** Create `quantum-course/phase5-modules.js`; modify `index.html`, `tests/helpers/load-course.js` (`DATA_FILES`), `tests/validate.test.js` counts (29→31), `tests/phase5-modules.test.js` (new), README counts.

**Test first:** M4 id `ai_quantum_both_directions`, number 30, level expert, prereq `["quantum_genai_advanced"]`, passingScore 85, ≥10 Qs with MS+ORD, markers, terms `AlphaQubit`, `40`, `barren plateau`, `data-loading`, `quantum data`, `Lean 4`, `Anthropic`, `cryptanalysis`, `30–40` / `30-40`, `latency`, sources ≥3, lastReviewed 2026-12. M5 id `quantum_software_stack`, number 31, level expert, prereq `["practical_qiskit"]`, passingScore 85, ≥10 Qs with MS+ORD, markers + "Errors you'll hit", terms `QIR`, `OpenQASM 3`, `CUDA-Q`, `cuQuantum`, `ZNE`, `PEC`, `TREX`, `transpil`, `statevector`, `tensor-network`, `memory`, sources, lastReviewed. M5 interactive calculator `computeStatevectorMemory(qubits)` (pure global; 2^n amplitudes × 16 bytes per complex128 amplitude; return `{amplitudes, bytes, gib}`), DOM ids `memQubits`, `memResult`, `runMemoryCalc()`; tests for 20/30/50 qubits. M4 content covers quantum→AI honest QML (parity not advantage; barren plateaus; data-loading bottleneck; quantum-data learning 30–40 noisy qubits, May 2026), AI→quantum (AlphaQubit Nov 2024, ~40 µs vs ~1 µs cycle, state-space/Mamba decoders; ML calibration/mitigation; LLMs + formal verification — Anthropic Nov 30 2026 papers verified in Lean 4, 21-cryptographer panel no practical break, NIST more aggressive timeline; AI-accelerated cryptanalysis double-edged). M5 content covers QIR Alliance/hardware-agnostic IR; OpenQASM 3; CUDA-Q 0.16 + cuQuantum GPU sim; hybrid kernels; `mqpu` parallelism; transpilation cost (routing/SWAP, native gates, layout); error mitigation ZNE/PEC/TREX; backends statevector vs tensor-network vs density-matrix + 2ⁿ memory wall; Q-Gear Qiskit→GPU bridge; honest TFQ legacy comparison; lab errors section (CUDA-Q not installed; `qiskit.execute` removed; density matrix memory blow-up; noise model vs mitigation). Quiz: 10 each, scenario/code-reading/circuit where useful; MS+ORD.

**Verify:** `npm test`, validator 0/0, browser check.

**Commit** `feat(content): add M4 AI × Quantum (L30) and M5 Software Stack Lab (L31)`.

---

## Task 5.6: M6 Quantum Networking & Distributed QC (L32, PhD) + M8 Careers in Quantum (L33, Advanced)

**Files:** `quantum-course/phase5-modules.js`, `index.html`, helper, `tests/validate.test.js` counts (31→33), `tests/phase5-modules.test.js`, README.

**Test first:** M6 id `quantum_networking`, number 32, level phd, prereq `["entanglement_bell"]`, passingScore 90, ≥10 Qs MS+ORD, markers, terms `entanglement swapping`, `quantum repeater`, `no-cloning`, `Brooklyn`, `17.6`, `5,400`, `l-coupler`, `ORNL`, `AMD`, `QED-C`, `QKD`, `PQC`, `blind`, `Fraunhofer`, `2030`/`2035`, sources. M8 id `quantum_careers`, number 33, level advanced, prereqs `[]`, passingScore 80, ≥10 Qs MS+ORD, markers, terms `hardware`, `algorithms`, `software`, `sales engineering`, `policy`, `compliance`, `technician`, `skills`, `PQC`, `QED-C`, `mentorship`, `job posting`, sources. M8 optional role-matcher widget: `recommendQuantumRole(interests)` pure helper (interests array from ['math','code','hardware','people','policy']) returning role suggestion; DOM ids + handler; tests.

Content: M6 — entanglement distribution/swapping; no-cloning forbids amplification; repeaters (Fraunhofer 3-node PoP 2030–2035); Cisco+Qunnect+NYU Brooklyn 3-node 17.6 km (Mar 2026; >5,400 pairs/hour, >99% fidelity, picosecond White Rabbit sync, SDN control plane); DOE QUANT-NET; modular scaling (IBM l-couplers joining Nighthawk modules, ORNL/AMD); QED-C 2026 roadmap (clustered/distributed ~5 yrs, long-distance ~10 yrs; ten applications); QKD reality check vs PQC (complementary, cost/scope limits, highest TRL); blind quantum computing; distributed sensing/clock networks. M8 — roles map, skills matrix per role, PQC-migration workforce boom (Dec 2026 deadlines/advisory), QED-C learner profiles (mentorship, career clarity, multiple entry points), how to read a job posting (must-haves vs nice-to-haves, stack vs research, title inflation), portfolio/capstone tie-in, ethical/honesty notes (avoid overclaiming), decision guidance.

**Verify:** `npm test`, validator 0/0, browser.

**Commit** `feat(content): add M6 Quantum Networking (L32) and M8 Careers in Quantum (L33)`.

---

## Task 5.7: Legacy distractor upgrade pass

**Files:** legacy question data in `quantum-course/course-data.js` (L1–L4 fixed inline questions), `quantum-course/genai-extensions.js`, `quantum-course/practical-examples.js`, possibly `lessons/*.html` if quizzes live there (they don't; quizzes are data files); `tests/phase5-ops.test.js` or `tests/content-regressions.test.js`.

**Plan:** audit legacy (pre-Phase-2) questions for filler/joke distractors using a heuristic (very short/hardcoded filler patterns like "Nothing", "All of the above", "It depends", "No effect", "Always", "Never", "Only ...", "Because ...", jokes) and upgrade a substantial batch (target ~100 distractors across L1–L4 + GenAI/Impact) to plausible misconceptions from the lesson content with accurate explanations; add a guard test rejecting a banned-phrase list in options/question stems (careful not to flag legitimate technical phrases like "never" in explanations). Keep question counts/IDs/topics unchanged so tests stay valid; verify validator 0/0 and total Qs unchanged.

**Verify:** `npm test`, validator 0/0, spot browser render of upgraded lessons.

**Commit** `content: upgrade legacy quiz distractors to misconception-based options`.

---

## Task 5.8: Final docs/integration/verification

**Files:** `quantum-course/README.md` (regenerate overview block; update feature/structure/counts: 33 lessons / 333 questions, `phase5-modules.js`, `course-registry.js`, scripts, CI), `docs/AUTHORING_GUIDE.md` (registry note, freshness ritual link, new modules), `docs/FRESHNESS.md` if not already, run generator check.

**Verify:**
- `npm test` (all green), `npm run validate` 0/0, `npm run check:readme`, `npm run test:smoke` local.
- `node --check quantum-course/*.js`, `scripts/*.mjs` syntax, `git diff --check`.
- Browser: new lessons render + quizzes playable; freshness badge; README counts; M5 calculator; M8 role matcher; existing features (capstone, certificate, placement) unaffected.

**Commit** `docs(content): Phase 5 integration — registry, CI, README generation, freshness ritual`.

---

## Acceptance checklist
- 33 lessons numbered 1..33 contiguous; 333 questions (10 each new); every new quiz ≥10 with ≥1 MS + ≥1 ORD; concepts tagged; markers; `lastReviewed: "2026-12"` + sources; M5 has Errors-you'll-hit.
- Registry loader is the only lesson-registration path; validator 0/0; Node validator script exits 0; `npm test` green.
- CI workflow runs unit tests + validator + README check + Playwright smoke; smoke suite passes locally.
- README generated block in sync (`check:readme`), freshness badges visible for lessons with `lastReviewed`, quarterly ritual documented.
- Legacy distractor guard + upgrades in place; existing 293 questions preserved (IDs/topics), now 333 total.
- Whole-branch reviewer + LLM Council approve before PR; PR opened with WibbleWorks credential.

*Plan authored 2026-12-27 for Phase 5 of the Dec 2026 remediation.*
