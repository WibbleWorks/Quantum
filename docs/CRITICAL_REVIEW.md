# Critical Review: Quantum Computing Course
> **📦 Historical document (pre-Dec-2026 remediation).** Retained for context; current state is **33 lessons / 333 questions** — see [`quantum-course/README.md`](../quantum-course/README.md), [`docs/REVIEW_2026-12.md`](REVIEW_2026-12.md), and [`docs/FRESHNESS.md`](FRESHNESS.md).


**Review date:** 2026-07-25
**Reviewer method:** Static read of all source files + live browser test (Chrome DevTools) served from `python3 -m http.server` + Lighthouse audit.
**Scope:** Course content correctness, hosting/player app behaviour, user-testing risk, cross-cutting improvements.

---

## Executive summary

The course does not work as shipped. A two-line JavaScript scoping bug (`const` vs `window`) silently disables **every** animation and **every** quiz, so the entire advertised interactive/adaptive layer is dead on arrival. On top of that, the advertised 16-lesson "101 to PhD" curriculum has large gaps (lessons 5-8 and 11-12 are missing, lesson 17 is numbered twice), and several technical claims in the content and in the marketing docs are wrong or fabricated. The fix list below is ordered by priority; the P0 items are trivial (single-digit-line edits) and should be done before any user testing.

---

## A. Showstopper bugs (the app does not work as sold)

### A1. ALL animations and quizzes are dead on arrival
**Severity:** P0 — blocks all interactivity.
**Files:** `quantum-animations.js:735`, `quiz-system.js:423`, `main.js:57-58`.

`quantum-animations.js` and `quiz-system.js` declare their singletons with `const`:
```js
const animations = new QuantumAnimations();
const quizSystem = new QuizSystem();
```
`const` at the top level of a classic `<script>` does **not** create a property on `window` in modern browsers. But `main.js` looks them up via `window`:
```js
this.animations = window.animations || null;   // -> null
this.quiz     = window.quizSystem || null;     // -> null
```
Verified live in Chrome DevTools: `course.animations === null`, `course.quiz === null`. Downstream effects, all confirmed:
- `startQuiz()` returns early at `main.js:314` — clicking "Start Knowledge Check" does nothing (confirmed by clicking and re-snapshotting the DOM: the quiz panel is unchanged).
- `startAnimation()` returns early at `main.js:338` — the `<canvas>` stays 100% black (verified: `getImageData` returns 0 non-black pixels).
- The adaptive reinforcement system depends on quiz results, so it is never triggered.

**Fix:** change `const` to `var`, or add `window.animations = animations;` / `window.quizSystem = quizSystem;` after construction.

### A2. `course-data-complete.js` is a dead, conflicting file
**Severity:** P1 — confusing, would crash if loaded.
**File:** `course-data-complete.js`.

`index.html` loads `course-data.js` only. `course-data-complete.js` redeclares `const COURSE_DATA`, which would throw `SyntaxError: Identifier 'COURSE_DATA' has already been declared` if it were ever loaded together with `course-data.js`. It also only fully populates Lesson 1, then writes "More lessons would go here…" for Levels 2-5. 476 lines of orphaned, misleading code that drifts from the real source of truth.

**Fix:** delete the file; consolidate into `course-data.js`.

### A3. The "Interactive Quantum Lab" code editor is non-functional
**Severity:** P0 (for the lab feature) — broken + dead code.
**File:** `practical-examples.js:303-321`.

`createInteractiveLab()` injects a `<script>` tag via `innerHTML`:
```js
this.quizContainer.innerHTML = '... <script> ... </script>';
```
Script tags inserted via `innerHTML` do not execute in any modern browser, so `window.runCurrentCode` is never defined and the "Run" button (`onclick="quantumLab.runCurrentCode()"`) throws. In addition, `createInteractiveLab()` is never called by any lesson — it is dead code. The "Interactive code editors" claim in the README is false.

**Fix:** remove the dead `<script>` injection; wire the Run button via `addEventListener` after `innerHTML` is set, or build the lab DOM with `createElement`. Either way, actually call `createInteractiveLab()` from a lesson or delete it.

### A4. "Drag-and-drop quantum gates" does not exist
**Severity:** P1 — false advertising.
**File:** `quantum-animations.js:593-598`.

README and `FINAL_DELIVERY.md` promise "drag and drop quantum gates". The circuit builder assigns gates to **random** qubits:
```js
qubit: Math.floor(Math.random() * this.numQubits),
control: type === 'CNOT' ? Math.floor(Math.random() * this.numQubits) : null
```
No drag, no drop, no target selection. The "circuit builder" is a random-gate generator.

**Fix:** either build a real target-picking UI or stop claiming drag-and-drop.

---

## B. Incorrect or misleading technical content

### B1. Invalid Python in TFQ examples (x2)
**Severity:** P0 — syntactically invalid code presented as runnable.
**File:** `practical-examples.js:104` and `:757`.
```python
tfq.layers.State():
```
A call expression followed by a bare colon is a `SyntaxError` in Python. It appears twice, so copy-paste propagated it. Any learner who copies the example gets a syntax error.

**Fix:** replace with valid code, e.g. `tfq.layers.State()` as a separate layer line, or remove the broken line.

### B2. Quiz claims "Cirq" stands for "Circuit Intermediate Representation"
**Severity:** P1 — fabricated fact.
**File:** `practical-examples.js:556-562`.
Cirq is not an acronym; Google has never published this expansion. Presenting a fabricated expansion as fact undermines credibility for a "PhD-level" course.

**Fix:** reword the question to something factual (e.g. about NISQ focus, or about Google's stewardship).

### B3. Qiskit quiz answer is wrong/outdated
**Severity:** P1 — incorrect answer key.
**File:** `practical-examples.js:428`.
The quiz marks "qiskit-core" as correct for "main package for circuit construction." Historically the answer was `qiskit-terra`; Qiskit 1.0 (2024) collapsed everything into a single `qiskit` package. "qiskit-core" was never the canonical answer, and the distractor "qiskit-terra" is arguably *more* correct historically.

**Fix:** update the question to reflect Qiskit 1.x, or accept both `qiskit` and `qiskit-terra`.

### B4. Bloch sphere "3D visualization" is 2D
**Severity:** P2 — misleading feature description.
**File:** `quantum-animations.js:264-367`.
README and `QUANTUM_COURSE_SUMMARY.md` repeatedly call it "3D visualization" / "3D representation." The code draws a flat circle on a 2D canvas with no projection, no perspective, no depth sorting. The "Bloch Sphere" is a circle with lines.

**Fix:** either implement an orthographic/perspective projection (even a simple one is fine) or describe it honestly as a 2D schematic.

### B5. Bloch sphere math is incorrect for complex states
**Severity:** P2 — wrong simulation.
**File:** `quantum-animations.js:305-306`.
```js
const theta = Math.acos(this.stateVector[0]);
const phi   = Math.atan2(this.stateVector[1], this.stateVector[0]);
```
For a state `a|0> + b|1>`, the Bloch angles are `theta = 2*acos(|a|)` and `phi = arg(b) - arg(a)`. The code ignores complex phases entirely and uses the wrong angle convention. The state vector is also never modified by the "Rotate X/Y" buttons — they only rotate the drawn axes, not the quantum state.

**Fix:** represent the state as a 2-element complex vector; apply actual gate matrices (X = [[0,1],[1,0]], etc.); derive `theta`/`phi` correctly.

### B6. Double-slit simulation doesn't simulate interference
**Severity:** P2 — fake physics.
**File:** `quantum-animations.js:470-498, 539-565`.
When not observed, particles get a fixed `vy = +/-0.5` depending on which slit — this is deflection, not interference. The "interference pattern" is a static cosine overlay painted on the screen regardless of where particles land. The pattern does not emerge from particle statistics; it is decorative.

**Fix:** accumulate hit positions on the screen and let the pattern emerge from the histogram (with a proper path-difference phase), or be honest that the overlay is illustrative.

### B7. Grover diffusion operator is wrong
**Severity:** P1 — incorrect algorithm.
**File:** `practical-examples.js:514-523`.
The diffusion is implemented as `H - X - H(q1) - CZ - H(q1) - X - H`. The standard Grover diffusion operator on n qubits is `H^n . (2|0><0| - I) . H^n`, which on 2 qubits reduces to `H - X - CZ - X - H` on **both** qubits (with a multi-controlled Z). The given sequence is not equivalent.

**Fix:** correct to the standard 2-qubit Grover diffusion.

### B8. HHL claim is oversimplified
**Severity:** P1 — overclaim.
**File:** `genai-extensions.js:107`.
"HHL algorithm can solve linear systems exponentially faster… crucial for LLM training." HHL's exponential speedup requires sparse, well-conditioned matrices and ignores the exponential cost of state preparation (data loading) and tomography (readout). Presenting it as a straightforward LLM-training speedup is misleading.

**Fix:** add the caveats (sparse, well-conditioned, QRAM/readout overhead) or soften the claim.

### B9. Passing-score mismatch between docs and code
**Severity:** P2 — docs vs code drift.
**Files:** `QUANTUM_COURSE_SUMMARY.md`, `FINAL_DELIVERY.md` vs `course-data.js:87`.
Docs state Level 1 passing score = 70%. Code sets `passingScore: 80` for the same quiz. PhD level happens to agree (90).

**Fix:** pick one number and align docs + code.

### B10. "Quantum supremacy" framing
**Severity:** P3 — framing.
**File:** `course-data-complete.js:117`.
"2019: Google announces quantum supremacy with 53-qubit processor." The 53-qubit count is correct; the term "supremacy" is now contested (IBM disputed the classical baseline; "quantum advantage" is the preferred term in much of the community). For a 2026 course this should be contextualized, not stated as settled fact.

**Fix:** note the dispute and the terminology shift.

---

## C. Structural / curriculum gaps

### C1. The advertised 16-lesson curriculum is mostly missing
**Severity:** P1 — headline curriculum gap.

Actual lessons rendered in the browser (verified via DevTools):

| # | Level | Title |
|---|-------|-------|
| 1-3 | Beginner | Intro, Wave-Particle, Superposition (present) |
| 4 | Intermediate | Single Qubit Gates (present) |
| **5-8** | **Intermediate/Advanced** | **MISSING** (Multi-Qubit Gates, Quantum Circuits, Algorithms, Entanglement, Error Correction) |
| 9-10 | Advanced | Qiskit, Cirq |
| **11-12** | **Advanced** | **MISSING** |
| 13-17 | Expert | GenAI, Adv GenAI, PennyLane, TFQ, Braket |
| 17 | PhD | Societal Impact (**duplicate #17**) |
| 18-19 | PhD | Economic Impact, Cloud Comparison |

14 lessons exist, with gaps at 5-8 and 11-12, and **lesson 17 is numbered twice** ("Hands-on Amazon Braket" in Expert AND "Societal Impact" in PhD). The "101 to PhD" arc jumps from "Single Qubit Gates" straight to "Hands-on Qiskit" with no multi-qubit gates, no circuits, no algorithms, no entanglement, and no error correction — the core of the advertised curriculum.

**Fix:** renumber PhD lessons to 18, 19, 20; backfill the missing core lessons or stop claiming them in the docs.

### C2. `meta.totalLessons` is 0
**Severity:** P2 — wrong metadata.
Verified live: `COURSE_DATA.meta.totalLessons === 0`. Only the dead `course-data-complete.js` has an `addLesson()` helper that increments it. Any feature relying on this number is wrong.

**Fix:** compute `totalLessons` from the actual lesson objects at load time.

### C3. Three data files, one source of truth, no documentation of which wins
**Severity:** P2 — fragile architecture.
`course-data.js` defines `COURSE_DATA` with empty levels 3-5. `genai-extensions.js` and `practical-examples.js` mutate that same object at load time. `course-data-complete.js` redefines it entirely but isn't loaded. The split is invisible to a maintainer and fragile (load order matters; redefining `COURSE_DATA` would crash).

**Fix:** consolidate into one data file with one loader.

### C4. Prerequisite graph is broken / overly permissive
**Severity:** P2 — bad learning path.
`practical_qiskit` (Advanced, lesson 9) lists `prerequisites: ["single_qubit_gates"]` — you can reach "Hands-on Qiskit" without ever seeing multi-qubit gates, circuits, or entanglement. `cloud_comparison` (PhD, lesson 19) chains through the GenAI lessons but not through Shor's algorithm or any core PhD topic.

**Fix:** rewire prerequisites to enforce a sensible progression.

---

## D. User-testing risks

1. **First impression = broken.** A user opening the course sees a black canvas and a "Start Knowledge Check" button that does nothing. The advertised interactive features are the headline selling point; their absence will be the first thing noticed.
2. **No error feedback.** `startQuiz`/`startAnimation` fail silently (early return, console-only). Users will click repeatedly and conclude the site is broken.
3. **`alert()` for "Review Weak Areas".** `quiz-system.js:388` uses `alert(...)`. The reinforcement UX is a browser alert dialog — hostile on mobile, blocked in some embedded contexts.
4. **Auto-dismissing reinforcement toast (10s).** `main.js:582-586` removes the recommendation after 10 seconds. A user who steps away loses the suggestion permanently.
5. **`localStorage` only, no export.** Progress is device-bound. Users switching browsers/devices lose everything. No "reset" confirmation (`restartCourse` calls `location.reload()` immediately).
6. **Time tracking is seconds, labeled as minutes in the UI header.** `main.js:600-601` increments `timeSpent` by 1 every second. The completion modal converts correctly, but the in-progress stat is unlabeled and the mental model is ambiguous.
7. **`innerHTML` everywhere with no sanitization.** Lesson content is injected via `innerHTML` (`main.js:285`). Currently safe because content is hardcoded, but the architecture invites an XSS sink the moment content is loaded from a CMS, user notes, or an AI tutor.
8. **Canvas has no text alternatives.** Lighthouse accessibility: color-contrast **fail**, heading-order **fail**. The "accessible / screen-reader friendly" claim is not met. Canvas animations have no `aria-label`, no fallback text, and correct/incorrect quiz states are color-only.
9. **No favicon -> 404** in console. Cosmetic, but noisy and unprofessional for a "delivery" artifact.
10. **Mobile panel toggle** (`main.js:128-132`) sets `display: none/flex` but never restores the canvas size, so the animation (if it worked) would render at 0 height after toggling.

---

## E. Cross-cutting improvement opportunities

1. **Single source of truth for curriculum.** Collapse `course-data.js`, `course-data-complete.js`, `genai-extensions.js`, `practical-examples.js` into one typed schema (or one JSON file + one loader). Track `totalLessons` automatically. Validate lesson numbers are unique and contiguous on load.
2. **Fix the `const`->`window` bug and add a smoke test.** A 10-line Playwright/JS test that asserts `course.animations !== null` and `course.quiz !== null` after load would have caught the showstopper. Add it as a pre-merge check.
3. **Replace `innerHTML` lesson injection with a tiny template + DOM build**, or at minimum escape user-facing strings. This also fixes the `<script>`-in-`innerHTML` dead code in the QuantumLab.
4. **Make the circuit builder actually build circuits.** Let the user pick the target qubit and gate; maintain a real statevector; show the resulting amplitudes. Even a 2-qubit simulator in ~100 lines of JS would be more honest than random gates.
5. **Make the Bloch sphere a real 3D projection** (orthographic is fine) and have gates actually mutate the statevector so the vector moves. Right now "Rotate X" rotates the *axis drawing*, not the *state*.
6. **Content review pass by a subject-matter expert.** Flagged items: Cirq acronym, qiskit-core answer, HHL/LLM claim, Grover diffusion code, "quantum supremacy" framing. Each is a credibility hit for an audience that includes physics students.
7. **Honest marketing copy.** `FINAL_DELIVERY.md` and `README.md` claim "60 FPS", "3D", "drag-and-drop", "screen reader friendly", "adaptive quizzes", "15+ lessons / 100+ questions". Verified reality: 0 FPS (blank canvas), 2D, no drag-drop, Lighthouse a11y 88 with contrast fails, 14 lessons with gaps, and quizzes that don't launch. These documents will mislead any stakeholder who reads them before testing.
8. **Progressive disclosure for the lab panel.** Today the panel is a fixed sidebar; on mobile it's cramped. Consider a tabbed "Learn / Lab / Quiz" layout so each mode gets full width on small screens.
9. **Add a meta description and fix heading order** (quick SEO/a11y wins from the Lighthouse report).
10. **Decouple "expert/PhD" from "GenAI/Cloud/Economics".** The Expert and PhD levels are currently *only* GenAI, cloud-provider comparisons, and economic projections. The promised Shor, Grover, QFT, phase estimation, topological QC, adiabatic QC, and quantum complexity are absent. Either build them or stop claiming them.

---

## F. Priority ranking

| Priority | Item | Effort |
|----------|------|--------|
| P0 | A1: fix `const`->`window` so animations + quizzes run | 2 lines |
| P0 | A3/B1: remove broken `<script>`-in-`innerHTML`; fix `tfq.layers.State():` Python | small |
| P1 | C1: renumber duplicate lesson 17; backfill missing core lessons | large |
| P1 | B2/B3/B7/B8: correct the Cirq, Qiskit, Grover, HHL content | medium |
| P1 | E7: rewrite README/Delivery to match reality | medium |
| P2 | B4/B5/B6: make Bloch sphere, double-slit, and circuit sim actually simulate | medium-large |
| P2 | D8/E4: accessibility + real circuit builder | medium |
| P3 | A2/C3: delete `course-data-complete.js`, consolidate data files | small |

---

## G. Bottom line

The single most important finding: **the interactive layer is entirely non-functional due to a `const` vs `window` scoping bug**, so every claim about animations, quizzes, adaptive reinforcement, and mastery tracking is currently false. Second most important: **the advertised curriculum (multi-qubit gates through quantum complexity) largely doesn't exist**, and several technical claims (Cirq acronym, HHL for LLMs, Grover code, TFQ Python) are wrong or fabricated. Fix the two-line scoping bug first, then run a content-accuracy pass, then backfill the missing core lessons.
