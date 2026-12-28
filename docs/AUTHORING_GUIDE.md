# Authoring Guide — Adding & Editing Lessons

**Date:** 2026-07-26
**Scope:** The bars a new lesson must clear before it ships. Read this before editing `course-data.js`, `course-registry.js`, `core-curriculum.js`, `phase3-curriculum.js`, `quantum-modules.js`, `phase5-modules.js`, `phase8-modules.js`, `genai-extensions.js`, or `practical-examples.js`.

This guide exists because the original course shipped with thin stubs (1-2 question quizzes, joke distractors, fabricated acronyms, duplicate lesson numbers) that the `validateCurriculum()` guard now catches mechanically — but the guard only enforces the *floor*. The bars below are the *quality* standard that keeps the curriculum honest.

---

## 1. Where lessons live

| File | Lessons | Purpose |
|------|--------|---------|
| `course-data.js` | L1-L4 | Beginner + Intermediate foundation (the source of truth for `COURSE_DATA`) |
| `course-registry.js` | — | Phase 5 single registration loader: `CourseRegistry.registerLesson(levelKey, lesson)` + `setLevelDescription(levelKey, text)`. Every extension file registers through it; direct `COURSE_DATA.levels.*.lessons` mutation is forbidden (also checked by `tests/phase5-ops.test.js`). |
| `core-curriculum.js` | L5-L8 | Tier 1 core curriculum (Phase 1). Also defines `validateCurriculum()` (§7.5 gap checks included). |
| `phase3-curriculum.js` | L11, L12, L21-L26 | Tier 1 overflow + Tier 2 PhD core (Phase 3), registered via `CourseRegistry`. |
| `quantum-modules.js` | L27-L29 | Phase 3 (2026-12) new modules: Fault Tolerance & Magic States, PQC & Migration Playbook, Reading Quantum Claims Critically. Also defines the M1 magic-state budget calculator (`window.computeMagicBudget`, `window.runMagicBudget`). |
| `phase5-modules.js` | L30-L33 | Phase 5 modules: AI × Quantum, Software Stack Lab (with statevector memory calculator), Quantum Networking, Careers in Quantum (with role matcher). |
| `phase8-modules.js` | L34 | Phase 8 module: M9 Quantum Sensing Primer (clocks, atom interferometry, magnetometry, quantum limits, networked sensing). |
| `genai-extensions.js` | L13, L14, L18, L19 | GenAI + Impact modules (registered via `CourseRegistry`) |
| `practical-examples.js` | L9, L10, L15, L16, L17, L20 | Hands-on framework lessons (registered via `CourseRegistry`) |

**Load order** (must match `index.html`):
```
course-data.js -> course-registry.js -> core-curriculum.js -> phase3-curriculum.js
              -> quantum-modules.js -> phase5-modules.js -> phase8-modules.js -> genai-extensions.js
              -> practical-examples.js -> main.js
```
`main.js` calls `window.validateCurriculum(COURSE_DATA)` at the end of `init()` once everyone has registered, so any violation is logged to the console on every page load.

### 1a. Body storage — `content` vs `contentUrl` (Phase 5.6)

A lesson body can be stored in one of two ways:

- **Inline `content: \`<HTML>\``** — the body lives in the data file as a JS template literal. Use for lessons that need template interpolations (`${LIBRARY_GUIDES.x.example}`, `${createCodeBlock(...)}`, `${quantumLab.createInteractiveLab()}`), since those need JS evaluation at load time. **The practical-examples lessons (L9, L10, L15-L17, L20) MUST stay inline** because their bodies interpolate `LIBRARY_GUIDES`, `CLOUD_GUIDES`, `createCodeBlock`, and `createInteractiveLab`.
- **External `contentUrl: 'lessons/<lesson_id>.html'`** — the body lives in a separate HTML partial under `lessons/`. Loaded by `fetch()` at view time, cached on the `course.lessonContentCache` map. Use for lessons whose body is pure static HTML — currently L1-L4, L13, L14, L18, L19. The core-curriculum and phase3 lessons (L5-L8, L11, L12, L21-L26) use `\` line-continuations and/or `[...].join('')` arrays-of-strings for historical nested-quote-avoidance reasons; they COULD be split but the syntactic indirection makes extraction more invasive, so they remain inline for now. The Phase 3 modules (L27-L29 in `quantum-modules.js`) use direct inline template literals.

Rules:
- **Inline `content` wins** — if both are present, `content` is used and `contentUrl` is ignored.
- **Lesson partials are fetched at runtime** — running the course via `file://` (double-clicking `index.html`) will fail to load split lessons. Use the local server (`python3 -m http.server 8000`) — see `LAUNCH_COURSE.sh` option 2. The fallback message on fetch failure tells the user this.
- **Quiz data stays inline** in `COURSE_DATA` regardless of body storage. Only `content` is split; quizzes must remain in `course-data.js` etc. so the validator and renderer can inspect them.
- **Required HTTP origin**: opening `quantum-course/index.html` via `file://` shows a fallback message telling the user to run an HTTP server. This is the only Phase 5.6 behaviour change visible to users.

---

## 2. The lesson object schema

```javascript
COURSE_DATA.levels.<level>.lessons.<lesson_id> = {
    id: "unique_snake_case_id",       // MUST match the key
    title: "Lesson Title",
    subtitle: "One-line description",
    level: "beginner" | "intermediate" | "advanced" | "expert" | "phd",
    number: <integer>,                 // MUST be unique across ALL lessons (not just this level)
    estimatedTime: <minutes>,         // integer
    difficulty: 1-5,
    prerequisites: ["<lesson_id>", ...],  // MUST reference real lesson IDs
    unlocked: false,

    // Body storage — pick ONE (see §1a):
    content: `...inline HTML string...`,                  // template-literal; supports interpolations
    contentUrl: 'lessons/<lesson_id>.html',               // external partial fetched at view time

    concepts: ["Concept A", "Concept B", ...],  // MUST be non-empty; one per assessed idea

    quiz: {
        id: "<lesson_id>_quiz",
        title: "Quiz Title",
        passingScore: 70 | 75 | 80 | 85 | 90,  // by level (see §5)
        timeLimit: <seconds>,                   // 0 = untimed
        questions: [ ... ]                       // >= 4 questions; >= 10 if you want re-take variety
    },

    animation: {
        type: "bloch-sphere" | "double-slit" | "gate-simulator" | "quantum-circuit" | ...,
        title: "...",
        description: "...",
        controls: [...]
    },

    // Phase 5 recommendations (not yet enforced by validator, but expected
    // for any framework/cloud lesson whose content decays):
    lastReviewed: "YYYY-MM",
    sources: ["...", "..."]
};
```

---

## 3. The bars (what the validator enforces)

The `validateCurriculum()` guard in `core-curriculum.js` rejects:

- **Duplicate lesson numbers** across any level (e.g. two lessons numbered 17)
- **Duplicate lesson IDs** across any level
- **Missing `number`** field (must be numeric)
- **Prerequisites that don't reference a real lesson ID** (catches typos in prereq chains)
- **Quiz with < 4 questions** (logged as a warning — fix before shipping)
- **Multiple-choice question with != 1 correct option**
- **Multi-select question with no `isCorrect: true` option**
- **Ordering question whose option `order` fields are missing / duplicated / not a permutation of `0..n-1`**
- **Missing `passingScore`** (warning)
- **Empty `concepts` array** (warning)

Run `window.validateCurriculum(COURSE_DATA)` in the console after any edit; **0 errors is mandatory** before commit.

---

## 4. Content body — what every lesson must contain

The roadmap calls these the "pedagogical features." They are not optional extras; they are what distinguishes a real lesson from a stub.

### 4.1 Section structure (use all of these)
Every lesson content block should include, in this order:

1. **"What you'll build in this lesson"** — 2-3 sentences framing the payoff and naming downstream lessons that depend on it. Stops the learner from wondering "why am I reading this?"
2. **Core exposition** — the underlying concept, with LaTeX-style inline math where appropriate (use plain HTML `<sub>`, `<sup>`, Greek letters via Unicode).
3. **Worked example** — at least one "Let's compute it by hand" box showing the matrix multiply / state evolution / circuit trace step by step. This is the single highest-pedagogical-value element; do not skip it.
4. **Common misconception** — the #1 thing learners get wrong on this topic. Name the misconception explicitly, then refute it. Examples: "CNOT does not copy a qubit", "QFT does not output the spectrum", "Grover does not check all answers at once", "topological qubits are not error-free".
5. **Why this matters** — 2-3 sentences linking forward to where this concept is used in the course or in real systems.

### 4.2 Formatting
- Wrap each section in `<div class="lesson-section"><h3>...</h3>...</div>`.
- Inline code: `<code>...</code>`. Code blocks: `<pre style="background: var(--code-bg); padding: 1rem; border-radius: 4px;">...</pre>`.
- Math: `<div class="math-display"><p>...</p></div>`. Use Unicode for Greek (`\u03b1` = α, `\u03b8` = θ, `\u221a` = √, `\u2297` = ⊗) — do NOT rely on MathJax/KaTeX being loaded; it isn't.
- **JS string safety**: lesson content is a JS template literal (backticks). If you need a single quote inside, use `\u2019` ('); if you need double quotes inside an `explanation: "..."` field, use `\u201c` / `\u201d` (" "). The Phase 3 commit has examples of the breakage if you skip this — see commit `eb3cd9d` for the patch list.

### 4.3 Errors-you'll-hit callouts (for framework lessons only)
Every hands-on / framework lesson (the ones in `practical-examples.js`) MUST include a "Errors you'll hit" section listing 3-5 real newcomer errors with the fix. This is cheapest to write and very high value — see L9 (Qiskit), L10 (Cirq), L15 (PennyLane), L16 (TFQ), L17 (Braket) for the pattern.

---

## 5. Quiz authoring bars

### 5.1 Question count
- **Minimum: 4 questions per quiz** (validator warns if fewer).
- **Target: 6 for conceptual lessons, 5-6 for practical/framework lessons.**
- **Pool for re-take variety: 10+ questions.** The Phase 4 renderer samples `subsetSize=6` per attempt from the pool, so 10+ questions means re-takes test different facets. With <10 the renderer uses everything (no subsetting). All 34 current lessons ship with 10+ questions (345 total), so every quiz gets re-take variety.
- **Phase 4 scoring:** ordering questions earn partial credit (fraction of positions correct), multi-select remains exact-set, MC/code-reading are all-or-nothing, and circuit-construction is graded by final-state fidelity (≥ 0.999). MC / code-reading / multi-select options are shuffled per attempt; ordering options keep authored display order.

### 5.2 Passing score by level
| Level | Passing score |
|-------|---------------|
| beginner | 70 |
| intermediate | 75 |
| advanced | 80 |
| expert | 85 |
| phd | 90 |

If you deviate, document why in the lesson's `sources` or a comment.

### 5.3 Question types (Phase 4)
- `multiple-choice` (default) — exactly 1 option `isCorrect: true`
- `multi-select` — ≥1 option `isCorrect: true`; the user must pick the *exact* set (no partial credit)
- `ordering` — each option carries an integer `order` field giving its 0-based target position. Partial credit = correct positions / total; the learner must place every item before Submit enables.
- `code-reading` — render a Python snippet and ask for its output: `{ type: 'code-reading', code: '<python source>', question: '...', options: [...exactly 1 isCorrect...], explanation, concept, difficulty }`. Same single-choice option rules as multiple-choice; `code` must be non-empty and is HTML-escaped when rendered.
- `circuit-construction` — learner builds a circuit in the quiz panel, graded by final-state fidelity against a named target in `quantum-sim.js` → `QS.CIRCUIT_TARGETS`: `{ type: 'circuit-construction', qubits: 2, target: 'bell', allowedGates: ['H','X','CNOT'], question: '...', explanation, concept, difficulty }`. `qubits` must be an integer 2..4 and `target` one of the registry names (`bell`, `plus0`, `flip0`, `ghz`; extend `CIRCUIT_TARGETS` for new targets). No `options` array is needed; fidelity ≥ 0.999 passes (global phase ignored).

Mix types within a quiz where it adds value (e.g. an ordering question for "arrange these gates to produce |Φ+⟩" is much more diagnostic than a 4-option multiple-choice on the same fact).

### 5.4 Distractor quality
- **No comedic distractors.** "Running Microsoft Word", "A farming technique", "It makes AI more expensive and slower" — these are not real misconceptions, they are filler. Replace with the actual wrong answers a learner would pick: "creates superposition" (for an X-gate question), "measures the qubit" (for an H-gate question), "copies the qubit" (for a CNOT question).
- **Every distractor should be the right answer to a slightly-wrong question.** If a learner picks it, you should be able to point at the specific misconception they hold.
- **Every question has an `explanation`** — 1-3 sentences saying *why* the right answer is right and (for the most tempting distractors) *why* the wrong answer is wrong. The Phase 4 results screen shows this on every question.

### 5.5 Concept tagging
- Every question has a `concept` field matching one of the lesson's `concepts[]` array entries.
- The validator does NOT enforce this yet, but the per-concept mastery tracking (`quiz-system.js identifyWeakAreas`) groups by `question.concept`. Untagged questions are invisible to the re-quiz system. Tag every question.

---

## 5.6 Freshness metadata and the refresh ritual

Time-sensitive lessons (framework/cloud/crypto/AI×quantum/roadmap content) must carry `lastReviewed: "YYYY-MM"` and `sources: [...]`; the lesson header shows a visible "Last reviewed" badge. Follow the quarterly refresh ritual in [`docs/FRESHNESS.md`](FRESHNESS.md), run `npm run check:freshness` (also in CI), and keep `quantum-course/README.md`'s generated course overview in sync with `npm run gen:readme`.

## 6. Adding a new lesson — checklist

Before commit, verify:

- [ ] Lesson `id` matches the object key and is unique across all files
- [ ] Lesson `number` is unique and contiguous (no gaps with the next lesson's number)
- [ ] `prerequisites` reference real lesson IDs (the validator checks this)
- [ ] `level` matches the level key you're attaching to
- [ ] `concepts` is non-empty and every quiz question's `concept` matches one of them
- [ ] Quiz has ≥ 4 questions (≥ 10 if you want re-take variety via Phase 4 pools)
- [ ] Every question has exactly 1 correct option (multiple-choice), ≥1 (multi-select), or valid `order` permutation (ordering)
- [ ] Every question has an `explanation`
- [ ] Every distractor is a real misconception, not a joke
- [ ] Body includes: "What you'll build", ≥1 worked example, ≥1 common-misconception box, "Why this matters"
- [ ] (Framework lessons only) "Errors you'll hit" section with 3-5 real errors
- [ ] (Framework/cloud lessons) `lastReviewed: "YYYY-MM"` and `sources: [...]` populated
- [ ] **Body storage decision (Phase 5.6):** if the body interpolates JS helpers (`${...}`), keep it inline as `content: \`...\``. If it is pure static HTML, prefer `contentUrl: 'lessons/<id>.html'` and write the body to `lessons/<id>.html`.
- [ ] If using `contentUrl`: verify the partial loads via the HTTP server (`python3 -m http.server`); `file://` will fail with a fallback message.
- [ ] JS string safety: no unescaped single quotes inside single-quoted strings; no unescaped double quotes inside double-quoted fields
- [ ] `window.validateCurriculum(COURSE_DATA)` in the browser console reports **0 errors**
- [ ] Render the lesson in the browser, take the quiz, confirm 100% on correct answers and that weak concepts are surfaced on wrong answers
- [ ] If you added a new file, add it to `index.html` (and `scripts/validate-curriculum.js` / `tests/helpers/load-course.js`) in the right place in the load order (see §1), and register the lesson via `CourseRegistry.registerLesson`, not by mutating `COURSE_DATA`
- [ ] Run `npm test`, `npm run validate`, `npm run check:freshness`, and `npm run gen:readme` (keeps the README course overview in sync)

---

## 7. Adding a new question type

> **Phase 4 note:** the existing renderer now supports `code-reading` and `circuit-construction` in addition to `multiple-choice` / `multi-select` / `ordering`. For `circuit-construction`, target states live in `quantum-sim.js` → `QS.CIRCUIT_TARGETS`; add a target there (with `qubits` and a normalised `sv`) and reference its name from the question. Partial credit / option shuffling / selection helpers live in `study-tools.js`.

If you need a question type beyond `multiple-choice` / `multi-select` / `ordering`:

1. Add a branch in `quiz-system.js` `renderQuestion()` dispatch on `question.type`
2. Add a commit method (e.g. `commit<Type>(questionIndex)`) that updates `this.userAnswers[i]` and calls `this._tallyConcept`
3. Add a scoring method (e.g. `_is<Type>Correct(question, answer)`)
4. Update `validateCurriculum()` in `core-curriculum.js` to validate the new type's schema
5. Update §5 of this guide with the new type's option requirements
6. Add at least one test quiz exercising the new type and confirm 0 validator errors

---

## 8. Where to put what

- **Curriculum content** (lesson bodies, quizzes, concepts): the 6 data files in `quantum-course/`
- **Runtime behaviour** (quiz render, animation, navigation): `quiz-system.js`, `quantum-animations.js`, `main.js`, `study-tools.js` (pure study/assessment helpers: spaced repetition, placement, tracks, certificates, partial credit, shuffling)
- **Validator**: `core-curriculum.js` (`window.validateCurriculum`)
- **Docs** (this file, the critical review, the roadmap): `docs/`

Do not put lesson content in `main.js`, do not put runtime behaviour in `course-data.js`. The split is currently soft (one `validateCurriculum` lives in `core-curriculum.js`, one `QuizSystem` lives in `quiz-system.js`); keeping the discipline makes Phase 5's content/format split straightforward when we get to it.

---

## 9. Contact / contributions

This is an internal educational course, not a public open-source project — but the same bar applies: every change should leave the validator at 0 errors and the live course still functional. When in doubt, run the validator, then take a quiz, then commit.