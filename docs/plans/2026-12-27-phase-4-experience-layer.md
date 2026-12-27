# Phase 4 — Experience Layer — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Deliver the review §7.2–7.4 experience upgrades: spaced repetition, new assessment types (code-reading, circuit-construction), ordering partial credit + require-all-chosen, option shuffling + difficulty-weighted selection, placement diagnostic, audience tracks + math-depth toggle, certificates with verifiable links, mobile tabbed layout, and the a11y remainder (modal focus trap/Escape, quiz-feedback aria-live, MS/ORD keyboard access, contrast, progressbar semantics, reduced-motion CSS).

**Architecture:** A new pure logic module `quantum-course/study-tools.js` (loaded after `quantum-sim.js`, before `quiz-system.js`) holds testable scheduling, selection, placement, track, certificate, and partial-credit helpers. `quantum-sim.js` gains pure circuit-evolution/target/fidelity helpers for grading circuit-construction questions. `quiz-system.js` gains the new render branches, partial credit, shuffling, a11y roles, placement mode and review-schedule hooks. `main.js` wires spaced repetition, placement, tracks, certificates, modal focus management, mobile tabs and progressbar semantics; `certificate.html` is a standalone assessment-credential page. Styles/markup live in `styles.css`/`index.html`.

**Tech Stack:** Vanilla JS, Node `node:test`, HTML/CSS, Playwright for browser verification, `/tmp/qcourse-venv` only if any Python sample changes (none planned).

**Spec:** `docs/REVIEW_2026-12.md` §7.2–7.4; Phase 4 outline in `docs/plans/2026-12-20-quantum-course-remediation.md`; `docs/AUTHORING_GUIDE.md` §5–7.

---

## Ground rules

1. Worktree `../Quantum-phase4`, branch `remediation/2026-12-phase4` (from main `717f74f`). Never commit to `main`.
2. Commit per task; `npm test` green after every commit; browser validator 0 errors / 0 warnings.
3. Pure logic first with unit tests (Node `node:test`), then UI wiring; static/HTML tests for markup contracts; browser checks for interactive flows.
4. Keep offline-first and existing progress blobs backwards compatible: new `reviewSchedule` field defaults to `{}`; merge/import/export/reset all handle it; old blobs without it still load.
5. New question types must be backwards compatible with existing 290 questions; validator stays 0/0.

---

## Task 4.1: Pure study tools + circuit grading core + merge support

**Files:**
- Create `quantum-course/study-tools.js`
- Modify `quantum-course/quantum-sim.js` (add `evolveCircuit`, `fidelity`, `circuitFidelity`, `CIRCUIT_TARGETS`)
- Modify `quantum-course/progress-merge.js` (merge `reviewSchedule`)
- Create `tests/study-tools.test.js`

**Test first (`tests/study-tools.test.js`):**
- Ordering partial credit: `gradeOrdering(q, order)` returns `credit = positionsCorrect / n`; full correct gives `correct:true, credit:1`; adjacent swap on 6 items gives `correct:false, credit: 4/6` (or exact positions count); empty/partial arrays give `correct:false`.
- Difficulty-weighted selection: `selectQuestions(pool, k, rng)` returns `k` unique questions without mutating pool; when `pool.length <= k`, returns all (shuffled); higher-difficulty questions are picked more often than low-difficulty over many seeded draws (statistical sanity with fixed PRNG).
- Option shuffling: `shuffleQuestionOptions(question, rng)` returns a new question with permuted MC/code-reading/multi-select options (same option set, `isCorrect` preserved; input untouched); ordering questions returned unchanged (same order arrays).
- Spaced repetition: `recordQuizOutcome(schedule, {lessonId, weakConcepts, masteredConcepts}, now)` schedules weak concepts due now+1d, step 0; `getDueReviews` returns only entries due ≤ now sorted; `completeReview(schedule, concept, true, now)` advances 1d→3d→7d→graduated (removed); `completeReview(..., false, now)` resets to 1d; mastered concept from a due entry advances; non-due entry not advanced; original object never mutated.
- Tracks: `normalizeTrack` defaults/unknown → `physics`; `resolveTrackSettings('executive')` gives `showMath:false`; explicit override respected.
- Placement: `buildPlacementQuiz(courseData, rng)` yields `_placement:true`, 10 questions, 2 per level (when available), each stamped `_level`, unique question ids, doesn't mutate source; `recommendPlacement({beginner:{correct:2,total:2}, intermediate:{correct:0,total:2}, ...})` returns `intermediate`; all ≥60% → `phd`; empty → `beginner`.
- Certificates: `computeEarnedCertificates(progress, courseData)` returns one entry per fully completed level plus an overall entry when all lessons complete; partial level not earned; `certificateCode(payload)` deterministic, `verifyCertificate(payload, code)` true for untampered, false when name/level/date/count changed.
- Circuit grading (via `QS`): `evolveCircuit(2, [{type:'H',qubit:0},{type:'CNOT',control:0,target:1}])` has fidelity 1 to `bell` up to phase; `X` on q0 reaches `flip0`; `H` on q0 reaches `plus0`; 3-qubit GHZ gates reach `ghz`; unknown target returns `null`; `fidelity` ignores global phase and is 0 for orthogonal states.
- Merge: `mergeProgress` unions `reviewSchedule` concepts, preferring the entry with the later `lastReviewed` (tie: smaller `due`); missing `reviewSchedule` in either blob defaults to `{}`; existing merge tests still pass.

**Implementation:**
- `quantum-sim.js`: add named states (`bell`, `ghz`, `flip0`, `plus0`, all with `qubits`+`sv`), `evolveCircuit(n, gates)` (supports single `I,X,Y,Z,H,S,T` and `CNOT,CZ,SWAP` with control/target), `fidelity(svA, svB)` = `|sum conj(a)*b|^2`, `circuitFidelity(n, gates, targetName)`.
- `study-tools.js`: IIFE exposing `window.StudyTools` with all pure helpers above. All functions return fresh objects/arrays (no mutation); use `global.QS` for circuit helpers.
- `progress-merge.js`: add `reviewSchedule` to defaults and merge output (concept-keyed object, later `lastReviewed` wins, tie smaller `due`).

**Verify:** `npm test` (new tests red before implementation, green after), `node --check` on changed files.

**Commit** `feat(study): add pure study tools (reviews, placement, certificates, circuit grades) and merge support`.

---

## Task 4.2: Quiz-system upgrades (new types, partial credit, shuffling, a11y, placement/review hooks)

**Files:** `quantum-course/quiz-system.js`, `quantum-course/core-curriculum.js` (validator branches), `quantum-course/index.html` (load `study-tools.js` before `quiz-system.js`), `tests/phase4-quiz.test.js` (new), update `tests/helpers/load-course.js` if DATA_FILES unaffected (study-tools is runtime, not data).

**Test first (`tests/phase4-quiz.test.js`, loads `quantum-sim.js`, `study-tools.js`, `quiz-system.js` via `loadScripts` with a fake `quizContainer` object):**
- Ordering partial credit: `commitOrdering` with a 4-item permutation that has 3 correct positions gives `score += 0.75`, conceptStats credit 0.75, `_isOrderingCorrect` false; full order gives 1.
- Require-all-chosen: rendered ordering markup disables `#ordSubmit` until all items chosen (check `disabled` attribute / hint); MS submit disabled until ≥1 selected; once all chosen button enabled.
- Option shuffling: after `startQuiz(quizData, {shuffle:true})` with deterministic `Math.random` override, MC options order is a permutation of source and `selectAnswer` still scores the same correct option; ordering options unchanged; `options.shuffle === false` disables.
- Difficulty-weighted sampling: `startQuiz` with pool > subsetSize uses `StudyTools.selectQuestions` (assert via injected `quizSystem._rng` or monkey-patched function? Use explicit `options.rng` hook).
- Question types: validator accepts `code-reading` (`code` non-empty, exactly 1 correct option) and `circuit-construction` (`qubits` 2–4, target string; validator structural) and rejects malformed ones; `quizSystem._isCircuitCorrect(question, gates)` uses `StudyTools.gradeCircuit` (returns true for H+CNOT on bell, false for X).
- Rendering: `renderQuestion` for multi-select emits `role="checkbox"` + `aria-checked` + `tabindex="0"` on each option; ordering options get `role="checkbox"`/`tabindex="0"`; code-reading renders `<pre class="quiz-code">` escaped; circuit-construction renders builder buttons `data-circuit-gate`/`data-circuit-two`/`id="circuitSubmit"` + `#circuitClear`; MC feedback container has `role="status" aria-live="polite"`; timer span has `role="timer"`.
- Placement mode: `quizSystem.startPlacement(quiz, courseData)` (or `startQuiz(quiz, {placement:true})`) tallies `levelStats` from `question._level`; results screen for placement shows per-level breakdown and a button `data-action="apply-placement"` that calls `course.applyPlacement(levelKey)`.
- Review hook: `updateCourseStats` calls `window.course.recordReviewOutcome(...)` when available (weak/mastered list); guard when missing.
- DOM safety: `code` snippets HTML-escaped (no raw `<` injection).

**Implementation:**
- `index.html`: add `<script src="study-tools.js"></script>` after `quantum-sim.js` and before `quiz-system.js`.
- `core-curriculum.js` validator: `code-reading` branch (must have non-empty `code` and exactly 1 correct option, options ≥2); `circuit-construction` branch (question, explanation, concept, `qubits` integer 2..4, non-empty `target`; no options required). Keep existing types unchanged.
- `quiz-system.js`:
  - `startQuiz` uses `StudyTools.selectQuestions` (difficulty-weighted) and `StudyTools.shuffleQuestionOptions` per sampled question when `opts.shuffle !== false`; use `opts.rng || Math.random`.
  - Shared MC/code-reading option renderer with `role="radio" tabindex="0" aria-checked aria-label`; feedback wrapper `role="status" aria-live="polite"`; code-reading prepends `<pre class="quiz-code"><code>escaped</code></pre>`.
  - Multi-select options: `role="checkbox" aria-checked tabindex="0" aria-label`; submit disabled when no selection.
  - Ordering: partial credit via `StudyTools.gradeOrdering`; `commitOrdering` adds `credit` to score and concept tally; submit disabled until `chosenOrder.length === options.length` with hint; options focusable `role="checkbox"` with aria-checked (chosen) and aria-label including position/removal hint.
  - Circuit-construction: pending `_pendingCircuit` array; renderer shows gate palette buttons (single gates from `allowedGates` default `['H','X','Y','Z','S','T']`, two-qubit `CNOT 0→1`, `CNOT 1→0`, and `CZ`/`SWAP` if allowed), list of placed gates with remove buttons, Clear and Submit (`#circuitSubmit`, disabled when empty); `commitCircuit` grades via `StudyTools.gradeCircuit(question.qubits, gates, question.target)`, stores `{gates, fidelity}`, updates score/tally, re-renders feedback showing fidelity/explanation and the placed circuit.
  - `_tallyConcept` accepts numeric credit and accumulates `this.levelStats[q._level]` when present.
  - `endQuiz`/`showResults`: fractional score formatting; placement results branch (`this.currentQuiz._placement`) rendering per-level results + recommended start + `data-action="apply-placement"` button calling `course.applyPlacement(recommendedLevel)`; non-placement unchanged.
  - `updateCourseStats`: after existing course updates/attempt recording, call `window.course.recordReviewOutcome({lessonId, weakConcepts, masteredConcepts})` if function exists; for placement skip cloud quiz_attempts/markLessonComplete.
  - Timer span `role="timer" aria-live="off"`.

**Verify:** `npm test`, `node --check`.

**Commit** `feat(quiz): add code-reading and circuit-construction types, partial credit, shuffling, a11y, placement mode`.

---

## Task 4.3: New-type content questions + docs/validator invariants

**Files:** `quantum-course/core-curriculum.js` (L6 quiz add q11 circuit-construction), `quantum-course/practical-examples.js` (L9 q11 code-reading Qiskit, L10 q11 code-reading Cirq), `docs/AUTHORING_GUIDE.md` (§5.3 new types, §7 circuit targets), `quantum-course/README.md` (counts 29 lessons / 293 questions), `tests/phase4-quiz.test.js` / `tests/content-regressions.test.js` updates.

**Test first:** new tests assert L6 has one `circuit-construction` (target `bell`, qubits 2, concept in lesson concepts, explanation), L9 and L10 each have one `code-reading` with non-empty `code` and exactly one correct option, concept in lesson concepts; validator 0 errors; total question count 293; every new-type question id unique within lesson; no duplicate stems (existing test).

**Implementation:** add questions with accurate Qiskit 2.x/Cirq 1.x snippets and options (stored Qiskit `{'1': 100}`; Cirq histogram `Counter({3: 100})`); update counts/README/AUTHORING_GUIDE.

**Verify:** `npm test`, validator 0/0, `node --check`.

**Commit** `feat(content): add code-reading and circuit-construction questions + authoring docs`.

---

## Task 4.4: Main app experience layer (reviews sidebar, placement, tracks, certificates, modals, mobile tabs, styles, certificate.html)

**Files:** `quantum-course/main.js`, `quantum-course/index.html`, `quantum-course/styles.css`, `quantum-course/certificate.html` (new), `quantum-course/study-tools.js` (any helper tweaks), `tests/phase4-ui.test.js` (new), README links.

**Test first (`tests/phase4-ui.test.js`, static + pure/VM where feasible):**
- `index.html` contains mobile tab buttons (`data-mobile-tab="learn|lab|quiz"`), review section (`reviewDueList`), track selector (`trackSelect`), math toggle (`mathDepthToggle`), placement button (`placementBtn`), certificates link (`certificate.html`), progressbar with `role="progressbar"` + `aria-valuemin/max/now`, modals with `role="dialog" aria-modal="true"` and `<button class="close-modal"`; loads `study-tools.js` before `quiz-system.js`.
- `styles.css` contains dark correct/incorrect colors meeting WCAG AA (parse hex values and compute contrast ≥4.5 with white in test), `@media (max-width: 900px)` tab rules, `body.hide-math .math-display { display:none }`, `@media (prefers-reduced-motion: reduce)`.
- `main.js` references StudyTools functions (recordQuizOutcome, getDueReviews, buildPlacementQuiz, recommendPlacement, resolveTrackSettings, computeEarnedCertificates), `setMobileTab`, modal open/close with focus trap/Escape, `aria-valuenow` updates, `animations.resize()` on panel toggle, and `startQuiz` accepts options.
- `progress-merge.js` merge test already covers reviewSchedule; add main.js static check that `reviewSchedule` is persisted in saveProgress/loadProgress/export/import/reset paths.
- `certificate.html` exists, loads scripts + study-tools, handles `verify` query params, has printable markup and name input; README links it.
- DOM behaviour test (VM with fake document where practical): `openModal(modal)` sets `.show`, focuses first focusable, Escape calls close; Tab wraps (use minimal fake elements) — or at minimum test a pure `nextFocusIndex` helper if extracted into study-tools (`StudyTools.focusTrapIndex(currentIdx, count, shift, forward)`), plus static wiring assertions.

**Implementation:**
- `main.js`:
  - constructor state: `reviewSchedule = {}`, `track='physics'`, `showMath=true`, `_activeModal`, `_modalReturnFocus`, `mobileTab='learn'`.
  - progress plumbing: include `reviewSchedule` in load/save/_writeLocalStorage/export/import/reset fallbacks; merge via `mergeProgress`; normalize arrays/objects safely.
  - `recordReviewOutcome({lessonId, weakConcepts, masteredConcepts})` → `StudyTools.recordQuizOutcome` → save + `renderDueReviews`.
  - `renderDueReviews()` builds sidebar list of due concepts (buttons with `data-review-concept`/`data-review-lesson`), clicking calls `startReviewForConcept(concept, lessonId)` → `showLesson` + `startQuiz(lessonId, {requiz:true, concepts:[concept]})`; show "All caught up" when none; called on init, loadProgress, recordReviewOutcome, import.
  - `startQuiz(lessonId, options)` passes options through; on small screens switch to quiz tab.
  - Placement: `startPlacementDiagnostic()` → build quiz via StudyTools (from `this.courseData`) → `quiz.startQuiz(placementQuiz, {shuffle:true})`? placement quiz already sampled; `applyPlacement(levelKey)` marks all lessons in levels before `levelKey` complete in `completedLessons`, rebuilds nav/updateProgress/save, shows first lesson of `levelKey`; bind `#placementBtn`.
  - Tracks: `initTrackSettings()` reads `quantumCourseTrack` / `quantumCourseShowMath`; apply `body` classes `track-<track>` + `hide-math`; bind `#trackSelect`/`#mathDepthToggle`; save to localStorage; update UI state.
  - Certificates: sidebar link is static in HTML; optionally `updateCertificateHint` shows number earned next to link.
  - Modal refactor: `openModal(modal)`/`closeModal(modal)` with focus trap + Escape + restore focus; use for completionModal and animationModal; close buttons use these.
  - `updateProgress`: set `progressBar` `aria-valuenow`/`aria-valuetext`.
  - mobile tabs: `setMobileTab(tab)`, bind tab buttons, resize canvas, scroll quiz into view; togglePanel handler calls `animations.resize()`.
  - reinforcement toast: role=status aria-live=polite.
- `index.html`: add sidebar study-tools section (track selector, math toggle, placement button, certificates link, review section), mobile tabs nav, progressbar role/attrs, modal dialog attrs + button close, script tag for study-tools.js.
- `styles.css`: mobile tabs + tab visibility rules at max-width 900px, hide-math, dark correct/incorrect gradients (contrast checked), `.quiz-code` style, circuit-builder styles, `.close-modal` button reset, reduced-motion media block, `.mobile-tabs` hidden on desktop.
- `certificate.html`: standalone page (link styles.css + minimal inline styles) loading data files + study-tools + progress-merge; reads localStorage progress/name; lists earned level certificates + overall; verification code shown; share/verify link; `?verify=&level=&name=&date=&count=` verifies and shows VALID/INVALID; print button; name input persists `quantumCourseLearnerName`; honest note about offline checksum vs cloud `quiz_attempts`/`progress_admin_view`.

**Verify:** `npm test`, `node --check` all js, browser Playwright checks (see Task 4.5).

**Commit** `feat(app): add spaced repetition, placement, tracks, certificates, mobile tabs, and a11y fixes`.

---

## Task 4.5: Docs + final browser verification + integration

**Files:** `quantum-course/README.md`, `docs/AUTHORING_GUIDE.md`, `docs/plans/2026-12-27-phase-4-experience-layer.md` (update if decisions shifted), tests as needed.

1. README: update feature list (spaced repetition, placement diagnostic, audience tracks, certificates, mobile tabs), counts (29 lessons, 293 questions), project structure (`study-tools.js`, `certificate.html`), certificate/placement usage.
2. AUTHORING_GUIDE: §5.3 document `code-reading` + `circuit-construction` schemas and targets; §7 note partial credit/ordering requirements; update counts if present.
3. Browser verification with local HTTP server + Playwright:
   - validator 0 errors / 0 warnings in console;
   - take an ordering question via keyboard only (focus options, Enter/Space, submit) and MS question via keyboard;
   - placement button opens diagnostic, answer/completion path renders and apply marks levels;
   - spacing: force a due review in localStorage, reload, sidebar shows Due for review, clicking starts concept re-quiz, completing updates schedule;
   - track selector hides `.math-display` under executive, toggle restores; persisted reload;
   - mobile viewport (e.g., 390x844) shows Learn/Lab/Quiz tabs and switching hides/shows sections; canvas re-resizes;
   - completion modal focus trap/Escape restores focus (simulate show modal);
   - certificate.html renders earned cert after completing a level in localStorage, verification link valid, tampered link invalid;
   - contrast of correct/incorrect options verified via computed styles or WCAG test.
4. `git diff --check`, `node --check quantum-course/*.js`, `npm test`.

**Commit** `docs(content): Phase 4 integration — README/authoring guide + verification notes`.

---

## Acceptance checklist
- Spaced repetition (1/3/7-day SM-2-lite) works offline, persists/merges, surfaces "Due for review" in sidebar and links to concept re-quiz.
- New question types `code-reading` and `circuit-construction` validated, rendered, graded (circuit by final statevector fidelity), with ≥1 live example each.
- Ordering partial credit + require-all-chosen before submit; MS submit requires ≥1; option shuffling + difficulty-weighted selection.
- Placement diagnostic (10 questions across levels) with recommendation + skip/apply.
- Audience tracks (Physics/CS/Executive) + math-depth toggle persisted.
- Certificates page with earned per-level + overall certificates, deterministic verification code + verify link.
- Mobile Learn/Lab/Quiz tabs at ≤900px; canvas resize on panel toggle.
- A11y: dialogs role/aria-modal/focus trap/Escape/restore focus; quiz feedback aria-live; timer role; MS/ORD keyboard accessible with roles/aria-checked/tabindex; AA contrast for correct/incorrect options; progressbar role with aria-valuenow/text; CSS reduced-motion block.
- `npm test` green, validator 0/0, browser checks pass, README/AUTHORING_GUIDE synced.

*Plan authored 2026-12-27 for Phase 4 of the Dec 2026 remediation.*
