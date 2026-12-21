# Quantum Course Remediation (Dec 2026 Review) — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Close every P0/P1 defect found in `docs/REVIEW_2026-12.md` (app bugs + wrong content), make the three flagship simulations compute real quantum states, and lay the test/CI foundation — so the course teaches December-2026-accurate quantum computing with working interactivity.

**Architecture:** The course is dependency-free vanilla JS loaded as classic `<script>` tags mutating a global `COURSE_DATA`. We add (1) a zero-dependency Node test harness (`node:test` + `vm` context loader) that enforces curriculum invariants, (2) a pure-math simulation core (`quantum-sim.js`, no DOM) that the three canvas renderers consume, and (3) surgical content fixes across the five data files. Phases 2–5 (framework lesson rebuilds, new modules, experience layer) are outlined below and get their own detailed sub-plans before execution.

**Tech Stack:** Vanilla JS (ES5-compatible style, no build step), HTML5 Canvas, Node.js ≥ 20 (`node:test`, `vm`), Python `http.server` for manual browser checks, Supabase (SQL only in this plan).

**Spec:** `docs/REVIEW_2026-12.md` — read §1 (summary), §2a (app defects), §3 (content findings), §4 (Dec-2026 fact base), §5.1 (fix list) before starting. Appendix B of this plan restates the fact base for convenience.

**Verification note:** The Task 0.1 harness and the Task 1.1 simulation core were prototyped against this repo's real files on Node 26 before this plan was finalized (validator 0 errors / 0 warnings; 26 lessons; all invariants clean; all synthetic validator self-tests catch their bugs; Bell/GHZ/CNOT/SWAP/CZ, measurement normalization, Bloch angles, noise and double-slit sampling tests pass). The code below is that verified code.

---

## Ground rules

1. **Branch, never main.** Before Task 0.1: `git checkout -b remediation/2026-12` (or create a worktree: `git worktree add ../Quantum-remediation -b remediation/2026-12`).
2. **Verification loop after every task:**
   ```bash
   cd Quantum && npm test                      # node:test invariants — must be GREEN
   cd quantum-course && python3 -m http.server 8000
   # browser console: validateCurriculum(COURSE_DATA)  ->  {errors: [], warnings: []}
   ```
3. **Never commit with a red test or a validator error.**
4. **Line numbers shift.** Every `~Lnnn` reference below is approximate (from the audit). Always `grep` the quoted anchor text to find the current location before editing.
5. **Content edits are string surgery.** Apply the exact replacement given where provided; where the plan says "spec", grep the anchor, read 10 lines of context, and apply the correction per the review §5.1 entry cited. Do not paraphrase physics — when in doubt, the review text + Appendix B is authoritative.
6. **Commit style:** `fix(app): ...`, `fix(content): ...`, `feat(sim): ...`, `test: ...`, `docs: ...`. One task = one commit.
7. **Scope discipline:** Phase 0 fixes *wrong* content and *dead-end* UX. It does NOT rebuild the framework lessons' code samples (Phase 2) — Task 0.12 adds warning banners instead. Do not "improve" beyond the checklist.

---

# Phase 0 — Trust repairs (~3–4 days)

## Task 0.1: Test harness + curriculum invariants

The project has zero test infrastructure. We add a zero-dependency harness: Node's built-in `node:test` runner loads the five curriculum data files into a `vm` context (with `window`/`document` stubs) and asserts the invariants from review §7.5. This is the CI gate for every later task.

**Files:**
- Create: `Quantum/package.json`
- Create: `Quantum/tests/helpers/load-course.js`
- Create: `Quantum/tests/validate.test.js`

**Step 1: Create `package.json`**

```json
{
  "name": "quantum-course",
  "private": true,
  "version": "1.0.0",
  "description": "Quantum Computing Mastery course — test harness (zero dependencies)",
  "scripts": {
    "test": "node --test tests/"
  }
}
```

**Step 2: Create `tests/helpers/load-course.js`**

Loads classic-script curriculum files into an isolated `vm` context. Top-level `const COURSE_DATA` in `course-data.js` is visible to subsequent scripts in the same context (same semantics as browser `<script>` tags; verified on Node 26). `practical-examples.js` touches `document` at load time, hence the DOM stub.

```js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const COURSE_DIR = path.join(__dirname, '..', '..', 'quantum-course');

// Data files in browser load order (must match index.html).
const DATA_FILES = [
    'course-data.js',
    'core-curriculum.js',
    'phase3-curriculum.js',
    'genai-extensions.js',
    'practical-examples.js'
];

function makeDomStub() {
    const el = () => ({
        style: {}, classList: { add() {}, remove() {} },
        addEventListener() {}, appendChild() {}, setAttribute() {},
        remove() {}, querySelector() { return null; }, click() {}
    });
    return {
        readyState: 'complete',
        getElementById: () => null,
        createElement: () => el(),
        addEventListener: () => {},
        querySelector: () => null,
        body: el()
    };
}

// Load an arbitrary list of quantum-course scripts into a fresh context.
function loadScripts(files) {
    const ctx = vm.createContext({
        console: { log() {}, warn() {}, error() {}, group() {}, groupEnd() {} },
        document: makeDomStub(),
        localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        setTimeout, clearTimeout, setInterval, clearInterval,
        fetch: () => Promise.reject(new Error('no network in tests')),
        location: { reload() {} },
        navigator: { userAgent: 'node-test' }
    });
    ctx.window = ctx;
    for (const file of files) {
        const code = fs.readFileSync(path.join(COURSE_DIR, file), 'utf8');
        vm.runInContext(code, ctx, { filename: file });
    }
    return ctx;
}

// Load the full curriculum (all five data files) and return the context.
function loadCourse() {
    return loadScripts(DATA_FILES);
}

// Evaluate an expression in the context and return a plain-JS clone.
// (Cross-realm objects fail deepStrictEqual's prototype check; this avoids it.)
function evalJSON(ctx, expr) {
    return JSON.parse(vm.runInContext('JSON.stringify(' + expr + ')', ctx));
}

module.exports = { loadCourse, loadScripts, evalJSON, COURSE_DIR, DATA_FILES };
```

**Step 3: Create `tests/validate.test.js`**

Two groups: (a) invariants of the *real* curriculum data; (b) the *validator itself* against synthetic broken data.

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadCourse, loadScripts, evalJSON, COURSE_DIR } = require('./helpers/load-course');

// ---- Dump the curriculum into plain JS objects for assertion ----
function dumpLessons(ctx) {
    return evalJSON(ctx, `(function () {
        var out = [];
        ['beginner', 'intermediate', 'advanced', 'expert', 'phd'].forEach(function (k) {
            var lv = COURSE_DATA.levels[k];
            if (!lv || !lv.lessons) return;
            Object.keys(lv.lessons).forEach(function (id) {
                var l = lv.lessons[id];
                out.push({
                    id: id, number: l.number, level: k, lessonLevel: l.level,
                    prereqs: l.prerequisites || [],
                    concepts: l.concepts || [],
                    hasContent: !!(l.content || l.contentUrl),
                    contentUrl: l.contentUrl || null,
                    quiz: l.quiz ? {
                        passingScore: l.quiz.passingScore,
                        questions: (l.quiz.questions || []).map(function (q) {
                            var opts = q.options || [];
                            return {
                                id: q.id,
                                type: q.type || 'multiple-choice',
                                concept: q.concept || null,
                                hasText: !!q.question,
                                hasExplanation: !!q.explanation,
                                optCount: opts.length,
                                correctCount: opts.filter(function (o) { return o.isCorrect; }).length,
                                orders: opts.map(function (o) { return o.order; })
                            };
                        })
                    } : null
                });
            });
        });
        return out;
    })()`);
}

test('curriculum: validator reports 0 errors and 0 warnings', () => {
    const ctx = loadCourse();
    const result = evalJSON(ctx, 'validateCurriculum(COURSE_DATA)');
    assert.deepStrictEqual(result.errors, [], 'validator errors:\n' + result.errors.join('\n'));
    assert.deepStrictEqual(result.warnings, [], 'validator warnings:\n' + result.warnings.join('\n'));
});

test('curriculum: 26 lessons numbered 1..26 contiguously, unique ids', () => {
    const ctx = loadCourse();
    const lessons = dumpLessons(ctx);
    assert.strictEqual(lessons.length, 26);
    const numbers = lessons.map(l => l.number).sort((a, b) => a - b);
    assert.deepStrictEqual(numbers, Array.from({ length: 26 }, (_, i) => i + 1));
    const ids = new Set(lessons.map(l => l.id));
    assert.strictEqual(ids.size, 26, 'duplicate lesson ids');
});

test('curriculum: every lesson has content and a level matching its bucket', () => {
    const ctx = loadCourse();
    for (const l of dumpLessons(ctx)) {
        assert.ok(l.hasContent, `${l.id}: no content or contentUrl`);
        if (l.contentUrl) {
            assert.ok(fs.existsSync(path.join(COURSE_DIR, l.contentUrl)),
                `${l.id}: contentUrl ${l.contentUrl} does not exist on disk`);
        }
        assert.strictEqual(l.level, l.lessonLevel,
            `${l.id}: level field "${l.lessonLevel}" != bucket "${l.level}"`);
    }
});

test('curriculum: every quiz has >=10 questions; question hygiene holds', () => {
    const ctx = loadCourse();
    for (const l of dumpLessons(ctx)) {
        assert.ok(l.quiz, `${l.id}: no quiz`);
        assert.ok(l.quiz.questions.length >= 10,
            `${l.id}: only ${l.quiz.questions.length} questions`);
        const qIds = new Set();
        for (const q of l.quiz.questions) {
            assert.ok(q.hasText, `${l.id}: question without text`);
            assert.ok(q.hasExplanation, `${l.id}: question without explanation`);
            assert.ok(q.optCount >= 2, `${l.id}: question with <2 options`);
            assert.ok(q.concept && l.concepts.includes(q.concept),
                `${l.id}: concept "${q.concept}" not in lesson concepts`);
            if (q.id) {
                assert.ok(!qIds.has(q.id), `${l.id}: duplicate question id ${q.id}`);
                qIds.add(q.id);
            }
            if (q.type === 'multiple-choice') {
                assert.strictEqual(q.correctCount, 1, `${l.id}: MC must have exactly 1 correct`);
            } else if (q.type === 'multi-select') {
                assert.ok(q.correctCount >= 1, `${l.id}: MS needs >=1 correct`);
                assert.ok(q.correctCount < q.optCount, `${l.id}: degenerate MS (all correct)`);
            } else if (q.type === 'ordering') {
                assert.ok(q.optCount >= 2, `${l.id}: ordering with <2 options`);
                const sorted = q.orders.slice().sort((a, b) => a - b);
                assert.deepStrictEqual(sorted, q.orders.map((_, i) => i),
                    `${l.id}: ordering orders are not a permutation of 0..n-1`);
            }
        }
    }
});

test('curriculum: prerequisites resolve, no self-refs, no cycles', () => {
    const ctx = loadCourse();
    const lessons = dumpLessons(ctx);
    const byId = new Map(lessons.map(l => [l.id, l]));
    for (const l of lessons) {
        for (const p of l.prereqs) {
            assert.notStrictEqual(p, l.id, `${l.id}: self-prerequisite`);
            assert.ok(byId.has(p), `${l.id}: prereq "${p}" does not exist`);
        }
    }
    const state = new Map(); // id -> 1 = on stack, 2 = done
    function visit(id, stack) {
        if (state.get(id) === 2) return;
        if (state.get(id) === 1) throw new Error('prereq cycle: ' + stack.concat(id).join(' -> '));
        state.set(id, 1);
        for (const p of byId.get(id).prereqs) visit(p, stack.concat(id));
        state.set(id, 2);
    }
    for (const l of lessons) visit(l.id, []);
});

// ---- Validator self-tests on synthetic broken data ----
// Loading course-data.js + core-curriculum.js registers validateCurriculum;
// we then call it against a synthetic COURSE_DATA-shaped object (__d).

function validateSynthetic(data) {
    const ctx = loadScripts(['course-data.js', 'core-curriculum.js']);
    ctx.__d = data;
    return evalJSON(ctx, 'validateCurriculum(__d)');
}

function synth(lessonsMap) {
    return { meta: {}, levels: { beginner: { lessons: lessonsMap } } };
}

function validLesson(id, number) {
    return {
        id, number, prerequisites: [], concepts: ['C1'],
        quiz: {
            passingScore: 70,
            questions: [{
                id: id + '_q1', question: 'Q?', explanation: 'E', concept: 'C1',
                options: [{ text: 'a', isCorrect: true }, { text: 'b', isCorrect: false }]
            }]
        }
    };
}

test('validator: catches duplicate lesson numbers', () => {
    const res = validateSynthetic(synth({ a: validLesson('a', 1), b: validLesson('b', 1) }));
    assert.ok(res.errors.some(e => /Duplicate lesson number/.test(e)), JSON.stringify(res.errors));
});

test('validator: catches dangling prerequisite', () => {
    const bad = validLesson('a', 1); bad.prerequisites = ['ghost'];
    const res = validateSynthetic(synth({ a: bad }));
    assert.ok(res.errors.some(e => /prerequisite/.test(e)), JSON.stringify(res.errors));
});

test('validator: catches MC with 2 correct options', () => {
    const bad = validLesson('a', 1);
    bad.quiz.questions[0].options[1].isCorrect = true;
    const res = validateSynthetic(synth({ a: bad }));
    assert.ok(res.errors.some(e => /exactly 1/.test(e)), JSON.stringify(res.errors));
});

test('validator: warns on thin quiz and empty concepts', () => {
    const bad = validLesson('a', 1);
    bad.quiz.questions = bad.quiz.questions.slice(0, 3);
    bad.concepts = [];
    const res = validateSynthetic(synth({ a: bad }));
    assert.ok(res.warnings.some(w => /minimum 4/.test(w)), JSON.stringify(res.warnings));
    assert.ok(res.warnings.some(w => /concepts/.test(w)), JSON.stringify(res.warnings));
});
```

**Step 4: Run the tests**

Run: `cd Quantum && npm test`
Expected: **9 PASS** — 5 real-data tests (the September remediation left the data clean) + 4 validator self-tests. If any real-data test fails, that is a genuine finding — fix the data per review §5.1 before proceeding.

**Step 5: Commit**

```bash
git add package.json tests/
git commit -m "test: add zero-dependency curriculum invariant harness (node:test + vm)"
```

---

## Task 0.2: Fix sign-in merge data loss (P0)

`main.js:191-211` overwrites local progress with the cloud row whenever `cloud.completedLessons` is truthy — and `[]` (the empty row auto-created by the `ensure_progress_row` trigger at signup) is truthy. First sign-in wipes local progress.

**Files:**
- Create: `Quantum/quantum-course/progress-merge.js`
- Create: `Quantum/tests/progress-merge.test.js`
- Modify: `Quantum/quantum-course/main.js` (~L190-211, the cloud branch of `loadProgress`)
- Modify: `Quantum/quantum-course/index.html` (~L163, add script tag before `supabase.js`/`main.js`)

**Step 1: Write the failing test** — `tests/progress-merge.test.js`

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadScripts } = require('./helpers/load-course');

function ctxWithMerge() {
    return loadScripts(['progress-merge.js']);
}
const blob = (completed, scores) => ({
    completedLessons: completed, scores: scores || {}, weakAreas: [], timeSpent: 0, confidenceLevels: {}
});

test('merge: empty cloud row does NOT wipe local progress (P0 regression)', () => {
    const ctx = ctxWithMerge();
    const local = blob(['lesson_a', 'lesson_b'], { lesson_a: 90 });
    const cloud = blob([], {}); // what the signup trigger auto-creates
    const merged = ctx.window.mergeProgress(local, cloud);
    assert.deepStrictEqual(merged.completedLessons.slice().sort(), ['lesson_a', 'lesson_b']);
    assert.strictEqual(merged.scores.lesson_a, 90);
});

test('merge: unions completed lessons and takes max score', () => {
    const ctx = ctxWithMerge();
    const local = blob(['a', 'b'], { a: 70, b: 80 });
    const cloud = blob(['b', 'c'], { b: 95, c: 60 });
    const merged = ctx.window.mergeProgress(local, cloud);
    assert.deepStrictEqual(merged.completedLessons.slice().sort(), ['a', 'b', 'c']);
    assert.deepStrictEqual(merged.scores, { a: 70, b: 95, c: 60 });
});

test('merge: null cloud returns local; null local returns cloud', () => {
    const ctx = ctxWithMerge();
    const local = blob(['a'], { a: 50 });
    assert.deepStrictEqual(ctx.window.mergeProgress(local, null).completedLessons, ['a']);
    assert.deepStrictEqual(ctx.window.mergeProgress(null, blob(['z'])).completedLessons, ['z']);
});

test('merge: timeSpent and confidenceLevels take max', () => {
    const ctx = ctxWithMerge();
    const local = { ...blob(['a']), timeSpent: 100, confidenceLevels: { x: 40 } };
    const cloud = { ...blob([]), timeSpent: 250, confidenceLevels: { x: 80, y: 10 } };
    const merged = ctx.window.mergeProgress(local, cloud);
    assert.strictEqual(merged.timeSpent, 250);
    assert.deepStrictEqual(merged.confidenceLevels, { x: 80, y: 10 });
});
```

**Step 2: Run — expect FAIL** (`progress-merge.js` does not exist yet).

Run: `cd Quantum && node --test tests/progress-merge.test.js`
Expected: FAIL — `Cannot find module` / `mergeProgress is not a function`.

**Step 3: Implement** — `quantum-course/progress-merge.js`

```js
// progress-merge.js — pure progress-merge logic (no DOM). Loaded before main.js.
// Extracted from main.js loadProgress() so it can be unit-tested in Node and
// so the merge rule lives in exactly one place.
(function (global) {
    'use strict';

    // Merge two progress blobs. Rules (decided 2026-12 review, docs/REVIEW_2026-12.md §2a):
    //  - completedLessons: union (a lesson completed anywhere is completed)
    //  - scores: per-lesson maximum (best attempt wins)
    //  - weakAreas: union (de-duplicated)
    //  - timeSpent: maximum
    //  - confidenceLevels: per-key maximum
    // Neither blob may be clobbered by an empty one: the signup trigger creates
    // an empty cloud row, and overwriting real local progress with it was the
    // P0 data-loss bug.
    function mergeProgress(local, cloud) {
        var l = local || { completedLessons: [], scores: {}, weakAreas: [], timeSpent: 0, confidenceLevels: {} };
        var c = cloud || { completedLessons: [], scores: {}, weakAreas: [], timeSpent: 0, confidenceLevels: {} };

        var completed = {};
        (l.completedLessons || []).forEach(function (id) { completed[id] = true; });
        (c.completedLessons || []).forEach(function (id) { completed[id] = true; });

        var scores = {};
        Object.keys(l.scores || {}).forEach(function (k) { scores[k] = l.scores[k]; });
        Object.keys(c.scores || {}).forEach(function (k) {
            scores[k] = Math.max(scores[k] || 0, c.scores[k] || 0);
        });

        var weak = {};
        (l.weakAreas || []).forEach(function (w) { weak[typeof w === 'string' ? w : JSON.stringify(w)] = w; });
        (c.weakAreas || []).forEach(function (w) { weak[typeof w === 'string' ? w : JSON.stringify(w)] = w; });

        var confidence = {};
        Object.keys(l.confidenceLevels || {}).forEach(function (k) { confidence[k] = l.confidenceLevels[k]; });
        Object.keys(c.confidenceLevels || {}).forEach(function (k) {
            confidence[k] = Math.max(confidence[k] || 0, c.confidenceLevels[k] || 0);
        });

        return {
            completedLessons: Object.keys(completed),
            scores: scores,
            weakAreas: Object.keys(weak).map(function (k) { return weak[k]; }),
            timeSpent: Math.max(l.timeSpent || 0, c.timeSpent || 0),
            confidenceLevels: confidence
        };
    }

    global.mergeProgress = mergeProgress;
})(typeof window !== 'undefined' ? window : this);
```

**Step 4: Run — expect PASS.**

Run: `cd Quantum && node --test tests/progress-merge.test.js`
Expected: 4 PASS.

**Step 5: Rewire `main.js`.** Find the cloud branch of `loadProgress` (grep for `const cloud = await window.quantumAuth.loadProgressFromCloud();`). Replace the block from `if (cloud && cloud.completedLessons) {` through the matching closing `}` (the one before `} catch (e) {`) with:

```js
            if (cloud) {
                // Dec 2026 review fix: merge instead of overwrite. The signup
                // trigger auto-creates an EMPTY cloud row; the old code treated
                // any truthy completedLessons (including []) as authoritative
                // and wiped real local progress on first sign-in. Merge rule
                // lives in progress-merge.js (unit-tested).
                var localBlob = {
                    completedLessons: Array.from(this.completedLessons),
                    scores: this.scores,
                    weakAreas: this.weakAreas,
                    timeSpent: this.timeSpent,
                    confidenceLevels: this.confidenceLevels
                };
                var merged = (typeof window.mergeProgress === 'function')
                    ? window.mergeProgress(localBlob, cloud)
                    : localBlob;
                this.completedLessons = new Set(merged.completedLessons || []);
                this.scores = merged.scores || {};
                this.weakAreas = merged.weakAreas || [];
                this.timeSpent = merged.timeSpent || 0;
                this.confidenceLevels = merged.confidenceLevels || {};

                // Write-through so localStorage catches up.
                this._writeLocalStorage();

                // Refresh the visible surfaces (nav check-marks, sidebar counts).
                this.updateNavigation();
                this.updateProgress();
                console.log('Progress merged from cloud:', { completed: this.completedLessons.size });
            }
```

**Step 6: Add the script tag** in `index.html`. Grep for `<script src="practical-examples.js"></script>` and insert immediately after it:

```html
    <script src="progress-merge.js"></script>
```

**Step 7: Manual browser verification.**

1. `cd quantum-course && python3 -m http.server 8000`, open `http://localhost:8000`.
2. In DevTools console: `localStorage.setItem('quantumCourseProgress', JSON.stringify({completedLessons:['quantum_mechanics_intro'],scores:{quantum_mechanics_intro:85},weakAreas:[],timeSpent:60,confidenceLevels:{}}))`, then reload. Confirm the sidebar shows 1 completed.
3. Sign in with a **fresh** test account (Supabase test project). Expected: progress is **preserved** (was: wiped).
4. Complete a second lesson quiz, reload signed-in. Progress persists.

**Step 8: Run full suite + validator; commit.**

```bash
cd Quantum && npm test
git add quantum-course/progress-merge.js quantum-course/main.js quantum-course/index.html tests/progress-merge.test.js
git commit -m "fix(app): merge cloud+local progress instead of overwrite (P0 sign-in data loss)"
```

---

## Task 0.3: Fix dead "Continue Learning" button (P1)

`quiz-system.js:639` embeds JSON (with double quotes) inside a double-quoted inline `onclick` → the attribute terminates at the first inner quote → SyntaxError whenever weak areas exist. The adaptive reinforcement loop dead-ends here.

**Files:**
- Modify: `Quantum/quantum-course/quiz-system.js` (~L630-655, inside `showResults`)

**Step 1: Replace the button block.** Grep for `var weakConceptsJSON = JSON.stringify`. Replace from that line through the closing of the `html += ...` button block (the `` `; `` after `</div>`) with:

```js
        var hasWeak = this.weakConcepts && this.weakConcepts.length > 0;
        html += `
            <div style="display: flex; gap: 1rem; margin-top: 1rem; flex-wrap: wrap;">
                <button class="btn-secondary" onclick="quizSystem.restartQuiz()">Try Again (full)</button>
                ${hasWeak ? `<button class="btn-primary" onclick="quizSystem.startRequizWeakAreas()">Re-quiz weak areas (${this.weakConcepts.length})</button>` : ''}
                <button class="btn-primary" data-action="continue-learning">
                    Continue Learning
                </button>
            </div>
        `;
```

**Step 2: Wire the button after injection.** Grep for `this.quizContainer.innerHTML = html;` inside `showResults` (the one followed by `this.updateCourseStats(percentage, ...)`). Insert immediately after it:

```js
        // Dec 2026 review fix: the old inline onclick embedded JSON with double
        // quotes inside a double-quoted attribute -> SyntaxError whenever weak
        // areas existed. data-action + addEventListener instead. (this.lastPercentage
        // is set in endQuiz; weakConcepts is instance state.)
        var continueBtn = this.quizContainer.querySelector('[data-action="continue-learning"]');
        if (continueBtn) {
            continueBtn.addEventListener('click', () => {
                this.continueLearning(this.lastPercentage, this.weakConcepts.map(w => w.concept));
            });
        }
```

(The other two inline handlers — `restartQuiz()` and `startRequizWeakAreas()` — take no arguments and are safe; leave them.)

**Step 3: Manual verification.** Serve the course → open Lesson 1 → start the quiz → answer ≥2 questions **wrong** → submit → on the results screen click "Continue Learning". Expected: no console error; the reinforcement toast/recommendation appears (adaptiveLearning fires). Also verify with a perfect score (no weak areas): button still works.

**Step 4: Commit.**

```bash
git add quantum-course/quiz-system.js
git commit -m "fix(app): wire Continue Learning via addEventListener (inline-onclick JSON broke it)"
```

---

## Task 0.4: Fix "Try Again (full)" re-quizzing from the subset (P1)

`restartQuiz()` passes `this.currentQuiz` (the sampled 6-question subset) back into `startQuiz`, so retries never rotate through the pool. The full pool is already stored in `this.requizSource` (`quiz-system.js:61`).

**Files:**
- Modify: `Quantum/quantum-course/quiz-system.js` (~L675-679)

**Step 1: Apply the fix.** Grep for `restartQuiz() {`:

```js
    restartQuiz() {
        // Dec 2026 review fix: re-sample from the FULL pool (requizSource),
        // not from the subset locked into currentQuiz — otherwise re-takes
        // show the same 6 questions forever once pools exceed the subset.
        if (this.requizSource) {
            this.startQuiz(this.requizSource);
        } else if (this.currentQuiz) {
            this.startQuiz(this.currentQuiz);
        }
    }
```

**Step 2: Manual verification.** Any 10-question quiz → answer and submit → "Try Again (full)" → note the questions → submit → "Try Again (full)" again. Expected: question sets differ between attempts (pool sampling active).

**Step 3: Commit.**

```bash
git add quantum-course/quiz-system.js
git commit -m "fix(app): restartQuiz re-samples from full pool, not the subset"
```

---

## Task 0.5: Fix `schema.sql` (deploy-blocking ordering + security gaps)

Three defects in `supabase/schema.sql`: (1) `progress_admin_view` (L191) calls `jsonb_object_keys_count()` before it is defined (L205) → script aborts mid-deploy; (2) the admin policy checks `auth.jwt()->'role'` but Supabase surfaces `raw_app_meta_data` under `app_metadata` → policy never matches; (3) `cohort_pass_rate()` has no claim check despite its comment → anonymous callers get real aggregates. Also: the view exposes `blob` (raw per-learner JSON), undercutting its own privacy design, and `create or replace view` cannot drop that column on an existing DB — drop and recreate.

**Files:**
- Modify: `Quantum/supabase/schema.sql` (~L191-250)
- Modify: `Quantum/docs/SUPABASE_SETUP.md` (§5 — admin claim instructions)

**Step 1: Replace the block.** Grep for `create or replace view public.progress_admin_view`. Replace everything from that line through the end of the `cohort_pass_rate` function definition (the `$$;` before the `-- Done.` comment) with:

```sql
-- Helper to count keys in a jsonb object. MUST be defined before the view
-- that uses it: PostgreSQL resolves function names at view-creation time
-- (Dec 2026 review fix — the old ordering aborted the script mid-deploy).
create or replace function jsonb_object_keys_count(j jsonb)
returns integer language sql immutable as $$
    select count(*)::integer from jsonb_object_keys(j);
$$;

-- Drop + recreate (not create-or-replace): the old view had a `blob` column
-- and CREATE OR REPLACE VIEW cannot remove columns on an existing view.
drop view if exists public.progress_admin_view;

create view public.progress_admin_view as
select
    encode(digest(user_id::text, 'sha256'), 'hex') as learner_pseudonym,
    created_at,
    updated_at,
    cardinality(completed_lessons) as completed_count,
    cardinality(weak_areas)       as weak_count,
    time_spent_seconds,
    jsonb_object_keys_count(scores) as scored_lessons_count
from public.progress;
-- Dec 2026 review fix: `blob` removed from the view. It carried the verbatim
-- per-learner scores/confidence JSON, undercutting the pseudonymization.

-- Restrict reads of the admin view to users with a course_admin claim.
-- Dec 2026 review fix: Supabase surfaces raw_app_meta_data under the JWT's
-- `app_metadata` claim; the top-level `role` claim is the DB role
-- ("authenticated"), so the old path never matched.
alter view public.progress_admin_view owner to postgres;
drop policy if exists "progress_admin_view_select_admin" on public.progress_admin_view;
create policy "progress_admin_view_select_admin"
    on public.progress_admin_view for select
    to authenticated
    using ( coalesce((select auth.jwt() -> 'app_metadata' -> 'role' ->> 'course_admin')::boolean, false) = true );

-- -----------------------------------------------------------------------------
-- 6. Optional: stored function for cohort pass-rate.
-- Dec 2026 review fix: the claim check now actually lives INSIDE the function
-- (the old comment promised it; the body had none, so anon callers got real
-- aggregates). Non-admins get zero rows.
-- -----------------------------------------------------------------------------
create or replace function public.cohort_pass_rate(target_lesson text)
returns table (lesson_id text, attempts integer, distinct_learners integer,
                passed integer, pass_rate numeric)
language sql security definer set search_path = public as $$
    with caller as (
        select coalesce(
            (select auth.jwt() -> 'app_metadata' -> 'role' ->> 'course_admin')::boolean,
            false
        ) as is_admin
    )
    select
        q.lesson_id,
        count(*)::integer as attempts,
        count(distinct q.user_id)::integer as distinct_learners,
        count(*) filter (where q.passed)::integer as passed,
        case when count(*) > 0
             then round(100.0 * count(*) filter (where q.passed) / count(*), 1)
             else 0 end as pass_rate
    from public.quiz_attempts q cross join caller
    where q.lesson_id = target_lesson
      and caller.is_admin
    group by q.lesson_id;
$$;
```

**Step 2: Update `docs/SUPABASE_SETUP.md` §5.** Grep for `course_admin` in that file; correct the claim-path instructions to `raw_app_meta_data = '{"role": {"course_admin": true}}'` producing `auth.jwt()->'app_metadata'->'role'->>'course_admin'`, and note that `cohort_pass_rate` returns no rows for non-admins.

**Step 3: Verify against a real database.** On a scratch Supabase project (or local Postgres with the Supabase roles):

```sql
-- clean slate, then run the whole script TWICE (idempotency), confirm no errors
drop view if exists public.progress_admin_view;
drop function if exists public.cohort_pass_rate(text);
drop function if exists jsonb_object_keys_count(jsonb);
-- ... paste full schema.sql, run again ...
select * from public.cohort_pass_rate('quantum_mechanics_intro'); -- anon: 0 rows
```

Then in the browser as the admin user (claim set per updated setup doc): the admin view returns rows; `cohort_pass_rate` returns aggregates. As a normal user: view empty, function returns 0 rows.

**Step 4: Commit.**

```bash
git add supabase/schema.sql docs/SUPABASE_SETUP.md
git commit -m "fix(db): schema.sql ordering, app_metadata admin claim, cohort claim check, drop blob from view"
```

---

## Task 0.6: Destructive reset — confirmation + backup (P1)

`restartCourse()` (`main.js:914-927`) instantly clears local state AND pushes the empty blob to Supabase, destroying the cloud row. No confirmation.

**Files:**
- Modify: `Quantum/quantum-course/main.js` (~L914-927)

**Step 1: Replace the method.** Grep for `restartCourse() {`:

```js
    restartCourse() {
        // Dec 2026 review fix: destructive + cloud-wide. Confirm first, and
        // keep a recoverable backup of the previous blob.
        var ok = window.confirm(
            'Start over? This clears ALL progress on this device and in your cloud save. ' +
            'A backup copy is kept in this browser (console: course.restoreBackup()).'
        );
        if (!ok) return;

        try {
            var prev = localStorage.getItem('quantumCourseProgress');
            if (prev) localStorage.setItem('quantumCourseProgress_backup', prev);
        } catch (e) { /* backup is best-effort */ }

        // Reset all progress
        this.completedLessons.clear();
        this.scores = {};
        this.weakAreas = [];
        this.timeSpent = 0;
        this.confidenceLevels = {};

        // Save cleared progress
        this.saveProgress();

        // Reload course
        location.reload();
    }

    // Escape hatch for the backup written by restartCourse().
    restoreBackup() {
        try {
            var backup = localStorage.getItem('quantumCourseProgress_backup');
            if (!backup) { console.log('No backup found.'); return; }
            localStorage.setItem('quantumCourseProgress', backup);
            console.log('Backup restored. Reloading...');
            location.reload();
        } catch (e) {
            console.error('Restore failed:', e);
        }
    }
```

**Step 2: Manual verification.** Completion modal → "Start Over" → confirm dialog appears; **Cancel** → nothing changes; **Confirm** → progress cleared; then in console `course.restoreBackup()` → reload → prior progress is back.

**Step 3: Commit.**

```bash
git add quantum-course/main.js
git commit -m "fix(app): confirm before course reset; keep recoverable backup"
```

---

## Task 0.7: Progress export / import

The offline-only audience has no way to move progress without an account. Add a JSON round-trip that merges through the (now-tested) `mergeProgress`.

**Files:**
- Modify: `Quantum/quantum-course/index.html` (~L37-39, header `user-stats`)
- Modify: `Quantum/quantum-course/main.js` (methods near `restartCourse`; wiring in `init()`)

**Step 1: Add header buttons.** Grep for `id="authBar"` in `index.html`. Insert immediately after the closing `</span>` of the authBar span and before the `</div>` that closes `.user-stats`:

```html
                <button id="exportProgressBtn" class="btn-secondary" type="button"
                        style="margin-left: 0.5rem; padding: 0.25rem 0.6rem; font-size: 0.75rem;"
                        title="Download your progress as a JSON file"
                        aria-label="Export progress as JSON">&#x2B07; Export</button>
                <button id="importProgressBtn" class="btn-secondary" type="button"
                        style="margin-left: 0.25rem; padding: 0.25rem 0.6rem; font-size: 0.75rem;"
                        title="Restore progress from a JSON export file"
                        aria-label="Import progress from JSON">&#x2B06; Import</button>
                <input type="file" id="importProgressFile" accept="application/json,.json"
                       style="display:none" aria-hidden="true" tabindex="-1">
```

**Step 2: Add the methods.** Grep for `restoreBackup() {` (added in Task 0.6) and insert after it:

```js
    exportProgress() {
        var payload = JSON.stringify({
            app: 'quantum-course',
            version: 1,
            exportedAt: new Date().toISOString(),
            progress: {
                completedLessons: Array.from(this.completedLessons),
                scores: this.scores,
                weakAreas: this.weakAreas,
                timeSpent: this.timeSpent,
                confidenceLevels: this.confidenceLevels
            }
        }, null, 2);
        var blob = new Blob([payload], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'quantum-progress-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.logActivity('Exported progress');
    }

    importProgressJSON(text) {
        var parsed;
        try { parsed = JSON.parse(text); } catch (e) {
            window.alert('Import failed: not valid JSON.');
            return false;
        }
        if (!parsed || parsed.app !== 'quantum-course' || !parsed.progress) {
            window.alert('Import failed: not a Quantum Course progress file.');
            return false;
        }
        var p = parsed.progress;
        var incoming = {
            completedLessons: Array.isArray(p.completedLessons) ? p.completedLessons : [],
            scores: (p.scores && typeof p.scores === 'object') ? p.scores : {},
            weakAreas: Array.isArray(p.weakAreas) ? p.weakAreas : [],
            timeSpent: typeof p.timeSpent === 'number' ? p.timeSpent : 0,
            confidenceLevels: (p.confidenceLevels && typeof p.confidenceLevels === 'object') ? p.confidenceLevels : {}
        };
        var localBlob = {
            completedLessons: Array.from(this.completedLessons),
            scores: this.scores,
            weakAreas: this.weakAreas,
            timeSpent: this.timeSpent,
            confidenceLevels: this.confidenceLevels
        };
        var merged = (typeof window.mergeProgress === 'function')
            ? window.mergeProgress(localBlob, incoming)
            : incoming;
        this.completedLessons = new Set(merged.completedLessons || []);
        this.scores = merged.scores || {};
        this.weakAreas = merged.weakAreas || [];
        this.timeSpent = merged.timeSpent || 0;
        this.confidenceLevels = merged.confidenceLevels || {};
        this.saveProgress();
        this.buildNavigation();
        this.updateProgress();
        this.logActivity('Imported progress');
        return true;
    }
```

**Step 3: Wire in `init()`.** Grep for `// Build navigation` in `init()`. Insert before it:

```js
        // Progress export/import (Dec 2026 review Phase 0).
        var exportBtn = document.getElementById('exportProgressBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportProgress());
        }
        var importBtn = document.getElementById('importProgressBtn');
        var importFile = document.getElementById('importProgressFile');
        if (importBtn && importFile) {
            importBtn.addEventListener('click', () => importFile.click());
            importFile.addEventListener('change', () => {
                var file = importFile.files && importFile.files[0];
                if (!file) return;
                var reader = new FileReader();
                reader.onload = () => this.importProgressJSON(String(reader.result));
                reader.readAsText(file);
                importFile.value = '';
            });
        }
```

**Step 4: Manual verification.** Complete one lesson → Export → a `quantum-progress-YYYY-MM-DD.json` downloads with the expected shape → clear progress via console (`localStorage.removeItem('quantumCourseProgress'); location.reload()`) → Import the file → progress is back. Import a garbage file → friendly alert, no crash.

**Step 5: Run suite; commit.**

```bash
cd Quantum && npm test
git add quantum-course/index.html quantum-course/main.js
git commit -m "feat(app): progress export/import with merge-on-import"
```

---

## Task 0.8: Content fixes — `core-curriculum.js` (L5–L8)

Four false formulas + internal inconsistencies (review §3a, §5.1). Every item: grep the anchor, apply the replacement, keep the surrounding style (`\u` escapes as in the file).

**Files:**
- Modify: `Quantum/quantum-course/core-curriculum.js`

**Step 1: L5 CNOT projector (false formula).** Grep for `|c\u27e9\u27e8c|`. In the sentence `CNOT(control, target) = |c\u27e9\u27e8c| \u2297 I + |1\u27e9\u27e81| \u2297 X`, replace `|c\u27e9\u27e8c|` with `|0\u27e9\u27e80|`. (The projector must be on the control's |0⟩ state; `|c⟩⟨c|` is meaningless — if `c` were the control's actual state, e.g. |+⟩, the expression would not be CNOT.)

**Step 2: L5 Toffoli + CZ.** Grep for `Controlled-U and the Toffoli gate`. Expand the Toffoli paragraph: add its action table (|11⟩ input → flips target iff both controls are 1; otherwise identity; it is the classical AND/NAND gate made reversible) and one forward link: "Toffoli (CCX) is the workhorse of fault-tolerant arithmetic — magic-state injection in error-corrected quantum computers is built on it (see the Fault Tolerance module)." Then add a short CZ paragraph before it: "There is one more two-qubit gate you will meet constantly: **CZ** (controlled-Z), the diagonal matrix diag(1, 1, 1, −1). It is symmetric in control and target, and it is the *native* entangling gate of superconducting hardware — CNOT is just H on the target between two CZs: CNOT = (I⊗H)·CZ·(I⊗H)."

**Step 3: L6 ASCII diagram.** Grep for the circuit diagram block (~L418, contains `╰` or `─` wire art). Replace with an aligned diagram, e.g.:

```
q0: ───H───●───
            │
q1: ───────⊕───╳─── (measure)
```

(consistent column alignment; `•` control, `⊕` target, `╳`/`═╡` for classical measurement wires — match whatever glyphs the file already uses elsewhere). Verify the diagram matches the circuit the text describes (H on q0, CNOT(0,1), measurement).

**Step 4: L6 "H kick".** Grep for `H kick` → replace with `H conjugation`.

**Step 5: L7 density-matrix equation (false formula, body).** Grep for `coin flip` near `|00\u27e9`. The sentence claims `|00⟩⟨00| / 2 = (|0⟩⟨0|/√2) ⊗ (|0⟩⟨0|/√2) — a classical coin flip`. Two errors: `|00⟩⟨00|/2` has trace 1/2 (not a valid density matrix), and a coin flip is the *mixture* ½(|00⟩⟨00| + |11⟩⟨11|). Replace the equation with:

`A classical coin flip over |00\u27e9 and |11\u27e9 is the MIXTURE \u00bd(|00\u27e9\u27e800| + |11\u27e9\u27e811|) \u2014 not a pure product state, and not |\u03c8\u27e9\u27e8\u03c8| of any single state. A separable PURE state like |00\u27e9 has density matrix |00\u27e9\u27e800| (trace 1).`

Keep the surrounding sentence structure; adjust grammar as needed.

**Step 6: L7 quiz q1 option A (false formula, assessed item).** Grep for `mixed state of` in the q1 options. The option reads `|00⟩⟨00| / 2 = mixed state of |00⟩ and |11⟩ with 50% each`. Replace the option text with: `½(|00⟩⟨00| + |11⟩⟨11|) — a 50/50 classical mixture of |00⟩ and |11⟩ (separable, not entangled)`. Keep `isCorrect` semantics unchanged (read the stem first and ensure the corrected option still fits the question's logic).

**Step 7: L7 entanglement criterion (false criterion).** Grep for `off-diagonal blocks`. Replace the sentence with: `Equivalently: a pure state is entangled if and only if it cannot be written as a tensor product of single-qubit states (its Schmidt rank is greater than 1).` (The old claim — "non-zero off-diagonal blocks in a product basis" — is false: the separable state |++⟩⊗|0⟩ has abundant off-diagonal elements in the computational basis.)

**Step 8: L7 quiz q6 EPR mischaracterization.** Grep for `entanglement was impossible`. Replace that option's text with: `EPR accepted the perfect correlations but argued quantum mechanics was incomplete — local hidden variables must exist`. Keep it as the correct option (matches the lesson prose at ~L678).

**Step 9: L7 "loophole" misnomer.** Grep for `loophole` in the Bell-test discussion (~L673). Where the text says the X-basis correlation "is the **loophole** Bell exploited", replace `loophole` with `correlation`.

**Step 10: L7 dangling reference.** Grep for `quantum-cryptography lesson`. Replace with: `the post-quantum-cryptography section of the Societal Impact lesson (L18)`.

**Step 11: L8 Grover iteration count (false formula).** Grep for `\u03c0/4` near `overshoot` (~L932). The prose says the rotation overshoots after `~π/4 · √N/4` steps — that is π√N/16, off by 4×, and contradicts the paragraph's own last sentence and q5's correct explanation. Replace with `~(\u03c0/4)\u00b7\u221aN` (and if the text generalizes to M marked items out of N total, use `\u221a(N/M)`).

**Step 12: L8 dangling L9 reference.** Grep for `implement in Qiskit (L9)` (~L883). L9 implements teleportation, not Grover. Replace with: `you\u2019ll see it implemented in Cirq (L10)`.

**Step 13: Verify + commit.**

```bash
cd Quantum && npm test
grep -n '|c\\u27e9\\u27e8c|' quantum-course/core-curriculum.js   # must return nothing
git add quantum-course/core-curriculum.js
git commit -m "fix(content): L5-L8 false formulas, EPR/EPR-quiz fixes, dangling refs (review 5.1)"
```

(Also re-run the browser validator: 0 errors / 0 warnings.)

---

## Task 0.9: Content fixes — `phase3-curriculum.js` (L11–L26)

The P0 cluster (review §3b, §5.1). Same grep-then-surgery method. For items marked **[P0]**, the current text is wrong physics/facts — fix exactly per spec.

**Files:**
- Modify: `Quantum/quantum-course/phase3-curriculum.js`

**Step 1: [P0] L12 Shor condition inverted (~L766).** Grep for `a^{r/2}`. Current: "The reduction works because if a^{r/2} ≡ ∓1 (mod N) for an even r, then a^{r/2} − 1 and a^{r/2} + 1 are multiples of p and q." Replace with the correct condition: "The reduction works when, for even r, a^{r/2} \u226d \u00b11 (mod N): then gcd(a^{r/2} \u2212 1, N) and gcd(a^{r/2} + 1, N) are non-trivial factors of N. If a^{r/2} \u2261 \u00b11 (mod N) the gcds come out trivial (1 or N) and you must retry with a different base a." Cross-check: the lesson's own quiz (~L901) states the correct version — make body and quiz agree.

**Step 2: L12 resource estimate (~L792).** Grep for `20 million` / `Beverland`. Replace the stale estimate with the current one: "State of the art (Gidney, May 2025, arXiv:2505.15917): RSA-2048 can be factored in **under a week on fewer than one million noisy qubits** (assuming 0.1% physical gate error), down from the 2019 estimate of 20 million qubits / 8 hours. The reduction comes from approximate residue arithmetic, yoked surface codes for idle qubits, and magic-state cultivation replacing most of distillation. This is the number that matters for post-quantum-cryptography planning." Keep the existing "today's processors top out..." framing only if updated to: "today's headline machines are 100–500 physical qubits demonstrating *logical* qubits — raw qubit count is no longer the interesting metric (see L11 and the 2026 status below)."

**Step 3: L11 resource-estimate reconciliation (~L573).** Grep for `multi-billion`. Replace with the Gidney 2025 figure (<1M qubits, ~week) and a pointer: "(estimate updated per Gidney 2025; see L12 for the full discussion)".

**Step 4: L11 threshold claims (~L561, ~L568).** Grep for `highest known` → replace with: "high *and* 2D-local — which is why it is the hardware favorite (thresholds are noise-model-dependent; some codes/decoders claim higher effective thresholds under different noise models)." Grep for `Code Capacity Threshold` → delete the term; say "the fault-tolerance threshold" instead.

**Step 5: L11 2026 status paragraph.** Grep for `the industry race is to get physical error rates below` (~L561-568, the circa-2023 framing). Append a dated status paragraph after it: "**2026 status (verified 2026-12):** below-threshold operation has been demonstrated on three hardware modalities — superconducting (Google Willow, Dec 2024), neutral-atom (Harvard/MIT/QuEra, Nov 2025, Nature-confirmed), and again superconducting at another lab (USTC, Dec 2025). Quantinuum's Helios reached 99.9995% logical fidelity (Oct 2026, distance-7 colour code; ~5 errors per million operations) with error suppression improving ~12\u00d7 per code-distance step. Google demonstrated magic-state cultivation at 99.99% T-state fidelity (Oct 2026). IBM's roadmap targets the Starling fault-tolerant system (~200 logical qubits) in 2029; Quantinuum targets Sol (2027) and Apollo (2029). The question has shifted from 'does error correction work?' to 'how cheaply can it run?'" (Full restructure of L11 into "threshold → fault tolerance" is Phase 2 — this paragraph is the Phase 0 factual floor.)

**Step 6: [P0] L24 Microsoft claim (~L1229).** Grep for `StationQ`. Current: "Microsoft StationQ: reported a topological qubit prototype (2023) using MZMs in InAs/Al nanowires." Replace with: "**Microsoft Majorana 1 (Feb 2025):** Microsoft announced a topological qubit prototype using MZMs in InAs/Al nanowires. NOTE: the announcement was met with open skepticism in the physics community (editorials in Science and Nature questioned whether the data evidences Majorana zero modes; calls for retractions of associated papers followed), and as of late 2026 **no peer-reviewed demonstration of a working topological qubit exists**. Treat the MZM path as promising-but-contested — the 2017\u20132022 retraction history above is the pattern to watch." (Station Q is Microsoft's quantum research lab; Azure Quantum is the cloud service — the 2023 attribution is wrong.)

**Step 7: L24 unverifiable citations (~L1230).** Grep for `transistor spectroscopy` and `Subset-charge`. Delete both citations; if a sentence depends on them, rewrite it to cite only verifiable work.

**Step 8: L24 braiding universality (~L1222 + Q3 explanation ~L1299).** Grep for `three anyons` / `Fibonacci anyons are computationally universal`. Correct both spots: braiding **three** Fibonacci τ anyons gives universal single-qubit gates (braids dense in SU(2), Freedman–Larsen–Wang); multi-qubit universal computation requires more anyons. (Erratum after whole-branch review: the earlier claim that three are not universal / four+ required was wrong.) Also hedge the overhead numbers (~L1327, ~L1336, ~L1341): "~10\u2013100:1" is a vendor-optimistic range, not consensus — label it as such.

**Step 9: [P0] L25 QAOA false separation (~L1449 + Q5 ~L1539-1544).** Grep for `provably optimal` and `first provable`. Delete/replace both claims. Correct statement: "For p = 1 on regular graphs, Farhi, Goldstone and Gutmann proved an approximation-*ratio* guarantee (better than the trivial 1/2 bound for some graph families); the \u22650.6924 guarantee for 3-regular graphs is due to Farhi, Goldstone & Gutmann (2014). No unconditional quantum-classical *separation* of this kind is known: MaxCut on degree-2 graphs (unions of cycles) is exactly solvable classically in polynomial time, and the classic Goemans\u2013Williamson algorithm already achieves 0.878 for general MaxCut." Q5's explanation must be corrected to match (delete "classical algorithms achieve at best 1/2 = a fair coin").

**Step 10: L25 author list (Q2 explanation ~L1502).** Grep for `Matveev`. Replace "Aharonov, van Dam, Kempe, Landau, Matveev, Kitaev (2007)" with "Aharonov, van Dam, Kempe, Landau, **Lloyd, Regev** (FOCS 2004; SIAM J. Comput. 2007)".

**Step 11: L25 QAOA-advantage hedge (~L1459).** Grep for `most likely to deliver practical advantage first`. Replace with: "QAOA is one of the most-studied variational approaches — but as of late 2026 no QAOA speedup on any optimization problem has survived scrutiny (several published claims were refuted by classical baselines), while verifiable advantage has been demonstrated elsewhere (Google's Quantum Echoes, Oct 2025 — see L23)."

**Step 12: [P0] L26 fabricated citation (~L1721).** Grep for `Coyle` or `rigorous quantum speed-up for quantum kernel`. Replace with the real citation: "Y. Liu, S. Arunachalam, K. Temme, \u201cA rigorous and robust quantum speed-up in supervised machine learning,\u201d Nature Physics 17, 1013\u20131017 (2021)."

**Step 13: L26 dequantization + mitigation fixes.** (a) Grep for the barren-plateau mitigation list (~L1662): remove "Parameter-shift + classical momentum" as a barren-plateau mitigation (parameter shift gives *exact* gradients; the plateau — exponentially vanishing gradient variance — persists). Keep only structural fixes (local costs, layered/initialization strategies). (b) Add a dequantization sentence to the honest-hype section (~L1651): "Context: many early QML 'speedups' collapsed under classical dequantization (Ewin Tang, 2018\u201319) — the reason the field's current skepticism is warranted." (c) Grep for the `Havlicek` concept tag: retag those questions to a correct concept (e.g., "Quantum Kernels") — Havlíček et al. proved kernel *concentration* (a trainability limitation), not a separation. (d) Grep for `McClean` citations (~L1656, ~L1735): add **Babbush** to the author list (McClean, Boixo, Smelyanskiy, Babbush, Neven).

**Step 14: L21 QFT formula (~L90) + complexity claim (~L92) + duplicate questions.** (a) Grep for `jk/2^n` (the displayed formula uses exponent `e^{2πi·jk/2^n}` with `j` from the amplitude-decomposition index). Replace with `e^{2\u03c0i\u00b7xk/2^n}` (input `x`, output `k`). (b) The claim "the classical FFT needs O(N log N) = O(2^n · n) operations just to write down the input" splices two ideas: writing N amplitudes is O(N); O(N log N) is the FFT itself. Rewrite: "reading a full classical description of the input takes O(N) — but *computing* the classical FFT of N amplitudes takes O(N log N) = O(2^n \u00b7 n), which is why the quantum transform's output-readout remains the bottleneck." (c) Grep for the Q3/Q10 pair (both ask why QFT ends with bit-reversal swaps) and the Q4/Q9 pair (both ask what the approximate QFT is): reword Q10 and Q9 to test *different* facets (e.g., Q10 → "which part of QFT gives the exponential gate-count advantage over classical DFT?"; Q9 → "why does approximate QFT suffice for Shor?"). Keep 10 questions.

**Step 15: L22 misconception box (~L337) + typos.** (a) The box lists "(c) θ to be a rational multiple of 1/2^n (else...)" as a QPE *requirement* — self-contradictory. Replace with: "(c) nothing — QPE works for ANY phase \u03b8; for \u03b8 not an exact multiple of 1/2^n it returns the best n-bit approximation with probability \u2265 4/\u03c0\u00b2 (boostable by repetition)." (b) Grep for `estimationalgorithms` → `estimation algorithms`. (c) Grep for the stray double arrow `→ →` (~L313) → single arrow.

**Step 16: L23 BQP⊆PP parenthetical (~L987) + Quantum Echoes.** (a) Grep for `BQP` + `PP`. Replace "(so BQP ≠ NP unless NP ⊆ BQP, unlikely)" with "(the relation of BQP to NP is open and widely believed to be one of incomparability — neither BQP ⊆ NP nor NP ⊆ BQP is known or expected)". (b) Grep for `no public demonstration exists` / the advantage examples (~L1090 q4 explanation + body): add Quantum Echoes — "Google's Quantum Echoes algorithm (Oct 2025, Nature) measured out-of-time-order correlators on Willow: ~2 hours on hardware vs an estimated 13,000\u00d7 longer classical tensor-network cost. It is the first *verifiable* advantage claim (the result is repeatable on any comparable machine). As of late 2026 no published classical reproduction exists — but 'no reproduction found' is not 'proved hard'. Use it as an exercise in the three-senses taxonomy above." Update the q4 explanation so it no longer asserts none exists in a way the Echoes example contradicts (the honest claim: no *practically relevant* advantage demonstrated — which Echoes does not yet claim).

**Step 17: File hygiene.** Grep for `wait, no` (~L1847-1867): delete the confused scratch comment block entirely.

**Step 18: Verify + commit.**

```bash
cd Quantum && npm test
grep -n "StationQ\|Matveev\|Coyle\|provably optimal\|first provable\|multi-billion\|highest known\|wait, no" quantum-course/phase3-curriculum.js  # all must return nothing
git add quantum-course/phase3-curriculum.js
git commit -m "fix(content): L11-L26 P0 errors (Shor condition, QAOA separation, citations, Majorana status) + 2026 status (review 5.1)"
```

(Browser validator: 0/0.)

---

## Task 0.10: Content fixes — `course-data.js` + `lessons/*.html` (L1–L4)

Pop-science framing the course later debunks + filler distractors (review §3a, §5.1).

**Files:**
- Modify: `Quantum/quantum-course/course-data.js`
- Modify: `Quantum/quantum-course/lessons/quantum_mechanics_intro.html`
- Modify: `Quantum/quantum-course/lessons/wave_particle_duality.html`
- Modify: `Quantum/quantum-course/lessons/superposition_qubits.html`
- Modify: `Quantum/quantum-course/lessons/single_qubit_gates.html`

**Step 1: L1 FTL framing.** (a) Grep `instantaneously` in `quantum_mechanics_intro.html` (~L14): replace "Particles can be **instantaneously connected** regardless of distance (entanglement)" with "Entangled particles show **correlations** that no classical mechanism can explain — but measuring one cannot *signal* the state of the other (no-communication theorem; see L7)". (b) Grep `instantaneously` in `course-data.js` (L1 quiz q5, ~L106-113): replace stem with: "Entangled particles show correlations regardless of distance. Why can't this be used to send messages faster than light?" and rewrite the correct option/explanation to: "Because measurement outcomes are random — the correlations only become visible when the two parties compare results over a classical channel (no-communication theorem)." Keep exactly one correct option; keep the concept tag.

**Step 2: L2/L3 quantum parallelism trope.** (a) Grep `parallelism` in `wave_particle_duality.html` (~L41): append to the bullet: " (Careful: this alone gives no speedup — measuring collapses the superposition to one outcome. L8 shows why algorithms like Grover are needed to extract real advantage.)" (b) Same in `superposition_qubits.html` (~L58-68, the "Quantum Parallelism" section): add the same caveat sentence or a forward-link to L8. (c) Grep `2^n states simultaneously` in `course-data.js` (L3 q6 explanation ~L483): append "— a true statement about the Hilbert space, but not a computational advantage by itself (L8)".

**Step 3: L4 reversibility overgeneralization.** (a) Grep `NOT reversible` in `single_qubit_gates.html` (~L11): "Classical gates are NOT reversible" → "Classical gates are *typically* irreversible (you can't unscramble an egg) — though reversible classical computation exists (e.g., Toffoli), which L5 builds on." (b) Grep the q6 explanation in `course-data.js` (~L672) containing `fundamental principle that distinguishes quantum from classical`: soften to "reversibility (unitarity) is a *defining structural feature* of quantum gates — every quantum gate is invertible, which is what makes interference and algorithm design possible."

**Step 4: L2 q3 ambiguous distractors (~L255-262).** Grep for the interference question ("What type of interference creates brighter regions?"). Replace the distractors "Quantum interference" and "Wave interference" with genuinely wrong options, e.g.: "Destructive interference", "Particle collisions", "Thermal noise" — keeping exactly one defensible correct answer ("Constructive interference").

**Step 5: L2 q4 observer-effect conflation (~L269-276).** Grep for `observer effect`. Rewrite: "Measurement entangles the particle's path with the detector, destroying the coherence between paths — the which-path information (however obtained, even without a human 'looking') removes the interference. This is decoherence via entanglement, not a mysterious 'observer effect'. Note L2 q9 tests the same idea correctly."

**Step 6: L1 filler distractors.** Grep for `Classical bits are faster than qubits` and `Qubits are larger than classical bits` (q1 options, ~L54-55). Replace with real misconceptions: "Qubits are just smaller bits that store more information" and "A qubit is in state 0 or 1 — we just don't know which, like a hidden card". Keep exactly one correct option and the existing explanation.

**Step 7: Verify + commit.**

```bash
cd Quantum && npm test
grep -rn "instantaneously" quantum-course/lessons/quantum_mechanics_intro.html quantum-course/course-data.js  # check context: only no-signalling usage remains
git add quantum-course/course-data.js quantum-course/lessons/
git commit -m "fix(content): L1-L4 FTL framing, parallelism trope, reversibility, distractor quality (review 5.1)"
```

---

## Task 0.11: Content fixes — `genai-extensions.js` + 4 HTML partials (L13/L14/L18/L19)

Overclaiming table, stale PQC names, fabricated stat, mojibake (review §3c, §5.1).

**Files:**
- Modify: `Quantum/quantum-course/genai-extensions.js`
- Modify: `Quantum/quantum-course/lessons/quantum_genai_intro.html`
- Modify: `Quantum/quantum-course/lessons/quantum_genai_advanced.html`
- Modify: `Quantum/quantum-course/lessons/quantum_societal_impact.html`
- Modify: `Quantum/quantum-course/lessons/quantum_economic_impact.html`

**Step 1: L13 overclaiming table.** Grep for `Global optima` in `quantum_genai_intro.html` (~L22-24). Replace the three offending table cells:
- "Training Large Models | O(N²)-O(N³) | O(√N)-O(log N) potential" → "Training Large Models | classical scaling | **no known quantum algorithm provides a speedup for LLM training; QML advantage is unproven (see misconceptions below)**"
- "Optimization | Local minima | Global optima" → "Optimization | local-minima trapping | **better exploration; no global-optimum guarantee (QAOA/annealing are heuristics)**"
- "Molecular Simulation | Approximate | Exact quantum simulation" → "Molecular Simulation | approximate methods | **exact in principle; state prep + readout overheads dominate in practice**"

**Step 2: L13 timeline labels.** Grep for `society transformed` (~L32-34). Prefix the timeline section with a label: "<em>Scenario projections — not forecasts (compare L19's methodology caveats):</em>" and soften "2035+: Fully quantum GenAI systems, society transformed" → "2035+: *if* fault-tolerant machines arrive at scale, quantum-accelerated GenAI becomes plausible (scenario, not prediction)".

**Step 3: L13 dangling HHL reference.** Grep for `HHL caveats above` (~L50): the lesson body never mentions HHL (only the quiz does). Replace with "(see the HHL question in this lesson's quiz and the caveats there)" or move the HHL caveat sentence into the body. The pointer must resolve.

**Step 4: L18 PQC names.** Grep for `CRYSTALS-Kyber` in `quantum_societal_impact.html` (~L33). Replace with: "Post-quantum cryptography (**ML-KEM / FIPS 203, ML-DSA / FIPS 204, SLH-DSA / FIPS 205** — standardized August 2024; the earlier CRYSTALS-Kyber/Dilithium/SPHINCS+ names are retired; HQC selected as backup KEM in 2025)". In `genai-extensions.js`, grep for the L18 quiz hedge (~L408, "was standardising as of the lesson's writing") → replace with "are standardized (FIPS 203/204/205, Aug 2024)".

**Step 5: L18 1000+ qubit milestone.** Grep for `1000+ qubit` (~L41). "2026-2030: Mainstream adoption, 1000+ qubit systems" → "2026-2030: *projection:* growing cloud access; note 1000+ physical-qubit machines already exist (IBM Condor, 1,121 qubits, Dec 2023) — the frontier metric now is **logical** qubits and error rates, not physical counts".

**Step 6: L18 national-statistics block.** Grep for `MEGA Project` (~L69-72). Replace the China line with: "China: multi-billion-$ state program via the Sci-Tech Innovation 2030 'Megaproject' (figures vary widely; the oft-quoted '$15B/5yr' traces to a contested 2022 McKinsey estimate — treat all national numbers as approximate)". UK line → cite the 2023 National Quantum Strategy (~£2.5B/10yr) instead of the loose "£1B+ ... National Quantum Technologies Programme". US line (~$1-2B/yr, NQI) is roughly fair — keep, add "(NQI reauthorization pending as of 2026 — verify current funding)".

**Step 7: L18 timeline projection labels.** Grep for `Quantum ubiquity` (~L38-44): add the same "<em>scenario projections, not forecasts</em>" label as Step 2, and soften "2026-2030: Mainstream adoption" → "2026-2030: *projection:* niche commercial deployments in optimization/simulation; 'mainstream' is not a defensible 2030 forecast".

**Step 8: L14 garbled phrase.** Grep for `steal the autograd main thread` in `quantum_genai_advanced.html` (~L42). Replace with: "Qiskit ML, PennyLane and TFQ each bring their own autodiff expectations — mixing interfaces in one workflow causes backend conflicts; pick one interface (autograd/NumPy, PyTorch, or JAX) per PennyLane workflow." Also fix the unclear "fewer-unbiased gradients" phrase (~L41) → "averaging many noisy gradient samples rather than trusting few".

**Step 9: Mojibake pass (all four HTML files).** Sweep:

```bash
grep -n 'u26A0\|uD83\|u201c\|u201d\|youu2' quantum-course/lessons/*.html
```

Fix each hit:
- `u26A0ฏ` → `⚠️` (e.g., `<h3>⚠️ Challenges</h3>`, `<h3>⚠️ Misconceptions you'll meet</h3>`)
- `uD83D಻`, `uD83Dರ`, `uD83C࿢`, `uD83C࿭` → the intended emoji is unrecoverable from the mojibake; substitute contextually: `quantum_genai_advanced.html:27` "Frameworks" → `🧩`; `quantum_societal_impact.html:8` "Economic Impact" → `💼`; `:19` "Industry Transformations" → `🏭`; `quantum_economic_impact.html:17` "Industry-Specific ROI" → `💰`. (Or drop the emoji — plain headings are fine.)
- `youu2019ll` → `you'll`; `u201c` → `"`; `u201d` → `"`.
- Stripped em-dashes: "change fast  the descriptions" → "change fast — the descriptions"; "qubit count  monitor" → "qubit count — monitor"; "own data  not by parroting" → "own data — not by parroting" (grep for double-space patterns to catch the rest).

**Step 10: Verify + commit.**

```bash
cd Quantum && npm test
grep -rn 'u26A0\|uD83\|u201c\|u201d\|MEGA Project\|Global optima\|CRYSTALS-Kyber' quantum-course/lessons/ quantum-course/genai-extensions.js  # must return nothing
git add quantum-course/genai-extensions.js quantum-course/lessons/
git commit -m "fix(content): L13/L18 overclaims, FIPS PQC names, stats sourcing, mojibake pass (review 5.1)"
```

---

## Task 0.12: Content fixes — `practical-examples.js` (wrong answers + honesty banners)

**Scope guard:** Phase 0 fixes *wrong quiz answers* and *misleading claims* only. The broken code samples (removed Qiskit APIs, TFQ signature, Braket `measure()` kwargs, fabricated cloud examples) are **Phase 2 rebuild work** — here we correct the answer keys and add warning banners so no learner is misled in the interim. Do not rewrite code samples in this task.

**Files:**
- Modify: `Quantum/quantum-course/practical-examples.js`

**Step 1: L10 seeding claims (body + 2 quiz answers).** Grep for `deterministic` (~L696) and `RNG(42)` (~L765 q4, ~L835 q9).
- Body: replace "Cirq simulators are deterministic without an explicit seed... same internal RNG state by default" with the documented truth: "Cirq simulation results depend on a random seed generator (NumPy by default) — **another run can produce different measurement results**. For reproducible runs, pass an explicit seed: `cirq.Simulator(seed=42)` or `seed=np.random.default_rng(42)`."
- q4 and q9: both currently mark the deterministic claim as correct. Rewrite both to test the *correct* fact (results vary without a seed; an explicit seed makes them reproducible), keeping exactly one correct option each and a real-misconception distractor ("Cirq caches results between runs" — false).

**Step 2: L17 quiz answers that no longer exist.** Grep for `annealing` (~L1425 q1, ~L1536 q9) and `TN1` (~L1446 q2 explanation).
- q1/q9 ("Which Braket-accessible provider uses quantum annealing? → D-Wave"): no annealer has been on Braket since Nov 2022. Replace the question with a current-fleet question, e.g.: "Which of these providers, accessible on Amazon Braket as of late 2026, offers a trapped-ion QPU? (AQT / **IonQ** / QuEra / Rigetti)" — one correct option, current facts. (The full provider-roster rewrite is Phase 2.)
- q2 explanation: remove the TN1 reference (retired Jul 2026); cite `SV1` (the simulator that remains) or rephrase generically.

**Step 3: L20 q3 TFQ recommendation.** Grep for `easiest entry point` (~L1775-1784). The correct answer currently recommends "TFQ integration" for QML. Replace with the defensible answer: "PennyLane (or Qiskit Machine Learning) — actively developed with PyTorch/JAX interfaces; TensorFlow Quantum is community-maintained legacy (Keras-2-locked, TF-pinned) and not recommended for new projects in 2026." Keep one correct option; update the explanation.

**Step 4: Warning banners on the framework lessons.** Grep for each lesson's content opening (`hands_on_qiskit`, `hands_on_cirq`, `hands_on_pennylane`, `hands_on_tfq`, `hands_on_braket`, `cloud_quantum` lesson ids). Prepend to each lesson body (L9, L10, L15, L16, L17, L20):

```html
<div class="lesson-section" style="border-left: 4px solid #f97316; padding: 0.75rem 1rem; background: rgba(249,115,22,0.08);">
    <strong>\u26A0\uFE0F Being rebuilt (Dec 2026 review):</strong> code samples in this lesson may reference outdated APIs or provider lineups and are being rewritten against current releases (Qiskit 2.x, Cirq 1.x, PennyLane 0.45, current Braket fleet). The concepts, troubleshooting intent, and quiz logic remain valid; verify any code against the framework's current docs before running it.
</div>
```

(For L15/PennyLane the banner can be milder — that lesson's code is current; say "code verified against PennyLane 0.45 (2026-12); PennyLane 2.0 beta adds Catalyst/qjit compilation — see review".)

**Step 5: Interactive Quantum Lab honesty.** Grep for `runCode` (~L242-258) and the placeholder text (~L303, "Output will appear here after execution").
- Change the placeholder to: "Output will appear here after execution. **Note: this lab simulates output — no Python actually executes in the browser.**"
- Fix the canned Cirq Bell histogram (~L253): `Counter({0: 3, 3: 997})` → `Counter({(0, 0): 497, (1, 1): 527})` (a plausible ~500/500 split matching the quizzes; key format per the surrounding canned outputs).
- The full rewiring (real execution or a real in-browser path) is Phase 2 — do not attempt here.

**Step 6: Verify + commit.**

```bash
cd Quantum && npm test
grep -n "RNG(42)\|TN1\|Counter({0: 3, 3: 997})" quantum-course/practical-examples.js  # must return nothing
git add quantum-course/practical-examples.js
git commit -m "fix(content): L10/L17/L20 wrong quiz answers, lab honesty label, rebuild banners (review 5.1)"
```

---

## Task 0.13: README sync + Phase 0 final verification

**Files:**
- Modify: `Quantum/quantum-course/README.md`

**Step 1: Sync the README** (review §2a doc-drift item). Fix, at minimum:
- "Rotate the sphere in 3D" → describe what the Bloch sphere widget actually does after Phase 1 (if Phase 0 runs first, write "interactive Bloch sphere schematic (3D projection landing in the next release)").
- "Drag and drop quantum gates" → "click-to-target gate placement" (post-Phase 1) or remove the claim.
- "No Accounts: No login or account creation required" → "No account required — optional Supabase sign-in for cross-device sync (see docs/SUPABASE_SETUP.md)".
- The 5-level course-structure list → regenerate from `COURSE_DATA` (26 lessons; remove the fictional "The Bloch Sphere"/"Measurement and Probability" lesson entries; add the framework/lab lessons).
- "Future Enhancements" → strike items that shipped (code examples exist; simulator lands in Phase 1; certificates pending).
- Footer: bump "Last Updated" to the current date.

**Step 2: Full Phase 0 verification sweep.**

```bash
cd Quantum && npm test                                  # all green
grep -rn "StationQ\|Matveev\|Coyle, Draper\|provably optimal\|first provable\|multi-billion\|instantaneously connected\|MEGA Project\|Global optima\|RNG(42)\|TN1\|u26A0\|uD83" quantum-course/  # must return nothing
cd quantum-course && python3 -m http.server 8000
# Browser: validator 0/0; take L1 + L7 + L12 quizzes (answer keys match corrected bodies);
# sign-in merge test (Task 0.2 step 7); export/import round-trip; reset confirm + restore.
```

**Step 3: Commit.**

```bash
git add quantum-course/README.md
git commit -m "docs: sync README with shipped reality (Phase 0 close-out)"
```

---

# Phase 1 — Make the simulations real (~1–1.5 weeks)

The three flagship animations are decorative (review §1.1): the Bloch "sphere" is a 2D circle whose state never moves; the double-slit paints a hardcoded cosine; the circuit builder assigns gates to random qubits and computes nothing. Phase 1 adds a pure-math core (`quantum-sim.js`, unit-tested) and rewrites the three renderers on top of it. The host class (`QuantumAnimations`, `addControl`/`addSlider`, `startAnimation`/`renderFrame` dispatch) stays as-is; class names and `start(data)`/`render(time)` signatures are preserved so `main.js` and `index.html` need no renderer changes.

**Qubit-indexing convention (used everywhere below):** qubit 0 is the **most significant** bit of the basis index, matching the lessons' |q0 q1 …⟩ notation and the L5 CNOT matrix in basis order |00⟩, |01⟩, |10⟩, |11⟩. Bit position helper: `bitOf(n, q) = 1 << (n - 1 - q)`. CNOT(control=0, target=1): index 2 (|10⟩) → index 3 (|11⟩); CNOT(1,0): index 1 (|01⟩) → index 3 (|11⟩).

## Task 1.1: Simulation core `quantum-sim.js` + tests (TDD)

**Files:**
- Create: `Quantum/quantum-course/quantum-sim.js`
- Create: `Quantum/tests/simulations.test.js`
- Modify: `Quantum/quantum-course/index.html` (script tag)

**Step 1: Write the failing tests** — `tests/simulations.test.js`

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadScripts } = require('./helpers/load-course');

function sim() {
    const ctx = loadScripts(['quantum-sim.js']);
    return ctx.QS;
}
const near = (a, b, eps) => assert.ok(Math.abs(a - b) < (eps || 1e-9), `${a} !~ ${b}`);
const re = (z) => z.re, im = (z) => z.im;

test('zeros: |0..0> normalized', () => {
    const QS = sim();
    const sv = QS.zeros(2);
    assert.strictEqual(sv.length, 4);
    near(re(sv[0]), 1); near(im(sv[0]), 0);
    near(re(sv[1]), 0); near(re(sv[2]), 0); near(re(sv[3]), 0);
});

test('H on |0> -> equal superposition; X on |0> -> |1>; Y on |0> -> i|1>', () => {
    const QS = sim();
    let sv = QS.apply1(QS.zeros(1), 1, QS.GATES.H, 0);
    near(re(sv[0]), Math.SQRT1_2); near(re(sv[1]), Math.SQRT1_2);
    sv = QS.apply1(QS.zeros(1), 1, QS.GATES.X, 0);
    near(re(sv[0]), 0); near(re(sv[1]), 1);
    sv = QS.apply1(QS.zeros(1), 1, QS.GATES.Y, 0);
    near(re(sv[1]), 0); near(im(sv[1]), 1);
});

test('T on |+> = [1/sqrt2, e^{i pi/4}/sqrt2]', () => {
    const QS = sim();
    let sv = QS.apply1(QS.zeros(1), 1, QS.GATES.H, 0);
    sv = QS.apply1(sv, 1, QS.GATES.T, 0);
    near(re(sv[0]), Math.SQRT1_2);
    near(re(sv[1]), Math.SQRT1_2 * Math.SQRT1_2);
    near(im(sv[1]), Math.SQRT1_2 * Math.SQRT1_2);
});

test('RX(pi) on |0> -> |1> up to phase; probabilities correct', () => {
    const QS = sim();
    const sv = QS.apply1(QS.zeros(1), 1, QS.GATES.RX(Math.PI), 0);
    const p = QS.probs(sv);
    near(p[0], 0); near(p[1], 1);
});

test('CNOT(0,1): |10> -> |11>; CNOT(1,0): |01> -> |11>; |+>|0> -> Bell', () => {
    const QS = sim();
    // |10> = index 2 with q0 = MSB
    let sv = QS.zeros(2); sv[2] = { re: 1, im: 0 };
    sv = QS.apply2(sv, 2, QS.GATE4.CNOT, 0, 1);
    near(re(sv[3]), 1); near(re(sv[2]), 0);
    // CNOT(1,0) maps |01> (idx 1) -> |11> (idx 3)
    sv = QS.zeros(2); sv[1] = { re: 1, im: 0 };
    sv = QS.apply2(sv, 2, QS.GATE4.CNOT, 1, 0);
    near(re(sv[3]), 1); near(re(sv[1]), 0);
    // Bell
    sv = QS.apply1(QS.zeros(2), 2, QS.GATES.H, 0);
    sv = QS.apply2(sv, 2, QS.GATE4.CNOT, 0, 1);
    const p = QS.probs(sv);
    near(p[0], 0.5); near(p[3], 0.5);
    near(p[1], 0); near(p[2], 0);
    // amplitudes both +1/sqrt2 (Bell state Phi+)
    near(re(sv[0]), Math.SQRT1_2); near(re(sv[3]), Math.SQRT1_2);
});

test('CZ on |11> -> phase -1; SWAP exchanges |01> and |10>', () => {
    const QS = sim();
    let sv = QS.zeros(2); sv[3] = { re: 1, im: 0 };
    sv = QS.apply2(sv, 2, QS.GATE4.CZ, 0, 1);
    near(re(sv[3]), -1);
    sv = QS.zeros(2); sv[1] = { re: 1, im: 0 }; // |01>
    sv = QS.apply2(sv, 2, QS.GATE4.SWAP, 0, 1);
    near(re(sv[2]), 1); near(re(sv[1]), 0);
});

test('GHZ-3 (H, CNOT(0,1), CNOT(1,2)): only |000> and |111> at 50% each; probs sum to 1', () => {
    const QS = sim();
    let sv = QS.zeros(3);
    sv = QS.apply1(sv, 3, QS.GATES.H, 0);
    sv = QS.apply2(sv, 3, QS.GATE4.CNOT, 0, 1);
    sv = QS.apply2(sv, 3, QS.GATE4.CNOT, 1, 2);
    const p = QS.probs(sv);
    near(p[0], 0.5); near(p[7], 0.5);
    for (let k = 1; k < 7; k++) near(p[k], 0);
    near(p.reduce((a, b) => a + b, 0), 1);
    // X on qubit 2 (LSB) of |000> -> |001> (index 1)
    const x = QS.apply1(QS.zeros(3), 3, QS.GATES.X, 2);
    near(re(x[1]), 1);
});

test('measure: deterministic rng -> expected outcome; state collapses and is renormalized', () => {
    const QS = sim();
    const sv = QS.apply1(QS.zeros(1), 1, QS.GATES.H, 0); // |+>
    let m = QS.measure(sv, () => 0.0);
    assert.strictEqual(m.outcome, 0);
    near(re(m.state[0]), 1); near(re(m.state[1]), 0);
    near(m.state.reduce((s, z) => s + re(z) * re(z) + im(z) * im(z), 0), 1);
    m = QS.measure(sv, () => 0.999);
    assert.strictEqual(m.outcome, 1);
    near(re(m.state[1]), 1);
    near(m.state.reduce((s, z) => s + re(z) * re(z) + im(z) * im(z), 0), 1);
});

test('blochAngles/fromBloch: |0> -> theta 0; |+> -> theta pi/2; round-trip', () => {
    const QS = sim();
    let a = QS.blochAngles(QS.zeros(1));
    near(a.theta, 0);
    let sv = QS.apply1(QS.zeros(1), 1, QS.GATES.H, 0);
    a = QS.blochAngles(sv);
    near(a.theta, Math.PI / 2); near(a.phi, 0);
    const sv2 = QS.fromBloch(Math.PI / 3, Math.PI / 4);
    const a2 = QS.blochAngles(sv2);
    near(a2.theta, Math.PI / 3, 1e-6); near(a2.phi, Math.PI / 4, 1e-6);
    // |1> -> theta pi
    a = QS.blochAngles([{ re: 0, im: 0 }, { re: 1, im: 0 }]);
    near(a.theta, Math.PI);
    // Z on |+> -> theta pi/2, |phi| = pi
    const az = QS.blochAngles(QS.apply1(sv, 1, QS.GATES.Z, 0));
    near(az.theta, Math.PI / 2); near(Math.abs(az.phi), Math.PI);
});

test('depolarizing noise: p=1 randomizes |0> toward 1/3 zeros; p=0 leaves |0> intact', () => {
    const QS = sim();
    const N = 6000;
    let zeros = 0;
    for (let i = 0; i < N; i++) {
        const noisy = QS.applyNoise(QS.zeros(1), 1, 1.0, Math.random);
        if (QS.measure(noisy, Math.random).outcome === 0) zeros++;
    }
    const frac = zeros / N;
    // With p=1 a random Pauli is applied: X, Y flip |0>; Z does not -> P(0) = 1/3.
    assert.ok(frac > 0.28 && frac < 0.39, `p=1 should give ~1/3 zeros, got ${frac}`);
    let det = 0;
    for (let i = 0; i < 50; i++) {
        if (QS.measure(QS.applyNoise(QS.zeros(1), 1, 0.0, Math.random), Math.random).outcome === 0) det++;
    }
    assert.strictEqual(det, 50);
});

test('double-slit: unobserved shows fringes; observed does not', () => {
    const QS = sim();
    const N = 20000;
    function bandCount(observed, center, halfWidth) {
        let c = 0;
        for (let i = 0; i < N; i++) {
            const y = QS.sampleDoubleSlit(observed, Math.random);
            if (Math.abs(y - center) < halfWidth) c++;
        }
        return c;
    }
    // Fringe maxima at y = m/5 (m integer); anti-fringes at y = 0.1 + m/5.
    const fringe = bandCount(false, 0.0, 0.02);
    const antifringe = bandCount(false, 0.1, 0.02);
    assert.ok(fringe > 3 * antifringe, `no fringes: fringe=${fringe} antifringe=${antifringe}`);
    const oFringe = bandCount(true, 0.0, 0.02);
    const oAnti = bandCount(true, 0.1, 0.02);
    assert.ok(oFringe < 1.5 * oAnti, `observed mode still interferes: ${oFringe} vs ${oAnti}`);
});
```

**Step 2: Run — expect FAIL** (`quantum-sim.js` does not exist).

Run: `cd Quantum && node --test tests/simulations.test.js`

**Step 3: Implement `quantum-course/quantum-sim.js`**

```js
// quantum-sim.js — pure quantum simulation core. NO DOM access.
// Loaded before quantum-animations.js in index.html; loaded directly in
// Node tests via tests/helpers/load-course.js.
//
// Statevector: Array of {re, im} amplitudes, length 2^n.
// Indexing: qubit 0 is the MOST significant bit (matches the course lessons'
// |q0 q1 ...> notation and the L5 CNOT matrix: CNOT(0,1) maps |10> (idx 2)
// to |11> (idx 3)). Bit position of qubit q is (n - 1 - q).
(function (global) {
    'use strict';

    function c(re, im) { return { re: re, im: im || 0 }; }
    function cmul(z, w) { return { re: z.re * w.re - z.im * w.im, im: z.re * w.im + z.im * w.re }; }
    function cadd(z, w) { return { re: z.re + w.re, im: z.im + w.im }; }
    function cabs2(z) { return z.re * z.re + z.im * z.im; }
    function carg(z) { return Math.atan2(z.im, z.re); }

    function zeros(n) {
        var sv = new Array(Math.pow(2, n));
        for (var i = 0; i < sv.length; i++) sv[i] = { re: 0, im: 0 };
        sv[0] = { re: 1, im: 0 };
        return sv;
    }

    function clone(sv) {
        return sv.map(function (a) { return { re: a.re, im: a.im }; });
    }

    // ---- 2x2 gates (complex entries) ----
    var GATES = {
        I: [[c(1), c(0)], [c(0), c(1)]],
        X: [[c(0), c(1)], [c(1), c(0)]],
        Y: [[c(0), c(0, -1)], [c(0, 1), c(0)]],
        Z: [[c(1), c(0)], [c(0), c(-1)]],
        H: [[c(Math.SQRT1_2), c(0)], [c(Math.SQRT1_2), c(0)]],
        S: [[c(1), c(0)], [c(0), c(0, 1)]],
        T: [[c(1), c(0)], [c(0), { re: Math.SQRT1_2, im: Math.SQRT1_2 }]],
        RX: function (t) {
            var cs = Math.cos(t / 2), sn = Math.sin(t / 2);
            return [[{ re: cs, im: 0 }, c(0, -sn)], [c(0, sn), { re: cs, im: 0 }]];
        },
        RY: function (t) {
            var cs = Math.cos(t / 2), sn = Math.sin(t / 2);
            return [[{ re: cs, im: 0 }, c(-sn, 0)], [c(sn, 0), { re: cs, im: 0 }]];
        },
        RZ: function (t) {
            return [[{ re: Math.cos(t / 2), im: -Math.sin(t / 2) }, c(0)],
                    [c(0), { re: Math.cos(t / 2), im: Math.sin(t / 2) }]];
        }
    };

    // ---- 4x4 two-qubit gates, basis order |c t> = 00,01,10,11 ----
    var GATE4 = {
        CNOT: [[c(1), c(0), c(0), c(0)], [c(0), c(1), c(0), c(0)],
               [c(0), c(0), c(0), c(1)], [c(0), c(0), c(1), c(0)]],
        CZ:   [[c(1), c(0), c(0), c(0)], [c(0), c(1), c(0), c(0)],
               [c(0), c(0), c(1), c(0)], [c(0), c(0), c(0), c(-1)]],
        SWAP: [[c(1), c(0), c(0), c(0)], [c(0), c(0), c(1), c(0)],
               [c(0), c(1), c(0), c(0)], [c(0), c(0), c(0), c(1)]]
    };

    // Qubit q is bit position (n - 1 - q): qubit 0 is the MOST significant bit.
    function bitOf(n, q) { return 1 << (n - 1 - q); }

    // Apply a 2x2 gate to qubit q.
    function apply1(sv, n, gate, q) {
        var bit = bitOf(n, q);
        var out = clone(sv);
        var g00 = gate[0][0], g01 = gate[0][1], g10 = gate[1][0], g11 = gate[1][1];
        for (var i = 0; i < sv.length; i++) {
            if ((i & bit) !== 0) continue;      // process each (q=0,q=1) pair once
            var j = i | bit;
            var a = sv[i], b = sv[j];
            out[i] = cadd(cmul(g00, a), cmul(g01, b));
            out[j] = cadd(cmul(g10, a), cmul(g11, b));
        }
        return out;
    }

    function blockSum(row, vec) {
        var re = 0, im = 0;
        for (var k = 0; k < 4; k++) {
            var m = row[k];
            if (m.re === 0 && m.im === 0) continue;
            re += m.re * vec[k].re - m.im * vec[k].im;
            im += m.re * vec[k].im + m.im * vec[k].re;
        }
        return { re: re, im: im };
    }

    // Apply a 4x4 gate to (control, target). For each assignment of the other
    // qubits (a "base" index with both bits clear), the four amplitudes
    // (c,t) in {00,01,10,11} form a 4-vector the gate acts on.
    function apply2(sv, n, gate4, control, target) {
        if (control === target) throw new Error('control and target must differ');
        var out = clone(sv);
        var cMask = bitOf(n, control), tMask = bitOf(n, target);
        var both = cMask | tMask;
        for (var base = 0; base < sv.length; base++) {
            if ((base & both) !== 0) continue;   // only bases with c=0, t=0
            // vec ordering matches the gate matrix basis |c t> = 00, 01, 10, 11
            var vec = [sv[base], sv[base | tMask], sv[base | cMask], sv[base | both]];
            out[base] = blockSum(gate4[0], vec);
            out[base | tMask] = blockSum(gate4[1], vec);
            out[base | cMask] = blockSum(gate4[2], vec);
            out[base | both] = blockSum(gate4[3], vec);
        }
        return out;
    }

    function probs(sv) { return sv.map(cabs2); }

    // Projective measurement. rng: () => [0,1). The collapsed state is
    // renormalized so its probabilities sum to 1.
    // Returns {outcome, state, probabilities}.
    function measure(sv, rng) {
        rng = rng || Math.random;
        var p = probs(sv);
        var r = rng(), acc = 0, outcome = sv.length - 1;
        for (var i = 0; i < p.length; i++) {
            acc += p[i];
            if (r < acc) { outcome = i; break; }
        }
        var norm = Math.sqrt(p[outcome]) || 1;
        var state = new Array(sv.length);
        for (var k = 0; k < sv.length; k++) {
            state[k] = (k === outcome)
                ? { re: sv[k].re / norm, im: sv[k].im / norm }
                : { re: 0, im: 0 };
        }
        return { outcome: outcome, state: state, probabilities: p };
    }

    // ---- Bloch sphere (single qubit) ----
    // |psi> = cos(theta/2)|0> + e^{i phi} sin(theta/2)|1>
    // theta = 2*acos(|alpha|); phi = arg(beta) - arg(alpha).
    function blochAngles(sv) {
        var a = sv[0], b = sv[1];
        var norm = Math.sqrt(cabs2(a) + cabs2(b)) || 1;
        var alpha = { re: a.re / norm, im: a.im / norm };
        var cosHalf = Math.min(1, Math.sqrt(cabs2(alpha)));
        var theta = 2 * Math.acos(cosHalf);
        var phi = carg(b) - carg(alpha);
        return { theta: theta, phi: phi };
    }

    function fromBloch(theta, phi) {
        return [
            { re: Math.cos(theta / 2), im: 0 },
            { re: Math.sin(theta / 2) * Math.cos(phi), im: Math.sin(theta / 2) * Math.sin(phi) }
        ];
    }

    // ---- Noise (pedagogical depolarizing approximation) ----
    // With probability p, apply a uniformly random Pauli (X, Y, or Z) to each
    // qubit; otherwise identity. Stochastic sampling of the channel — correct
    // for measurement-statistics demos; not a density-matrix evolution.
    function applyNoise(sv, n, p, rng) {
        rng = rng || Math.random;
        if (p <= 0) return sv;
        var out = clone(sv);
        for (var q = 0; q < n; q++) {
            if (rng() < p) {
                var pick = rng();
                var g = pick < 1 / 3 ? GATES.X : (pick < 2 / 3 ? GATES.Y : GATES.Z);
                out = apply1(out, n, g, q);
            }
        }
        return out;
    }

    // ---- Double-slit landing distribution ----
    // Unobserved: I(y) ∝ sinc²(π a y / λ) · cos²(π d y / λ)  (envelope × fringes)
    // Observed (which-path): envelope only — no fringes.
    // Returns y in normalized units [-1, 1]. Constants chosen so ~8-9 fringes
    // fit under the envelope on [-1, 1].
    var DS = { d: 0.25, a: 0.06, lam: 0.05, N: 2001 };
    var _dsCache = { observed: null, ys: null, cdf: null };

    function singleSlitEnvelope(y) {
        var u = Math.PI * DS.a * y / DS.lam;
        if (Math.abs(u) < 1e-9) return 1;
        var s = Math.sin(u) / u;
        return s * s;
    }

    function sampleDoubleSlit(observed, rng) {
        rng = rng || Math.random;
        observed = !!observed;
        if (_dsCache.observed !== observed) {
            var ys = new Float64Array(DS.N), cdf = new Float64Array(DS.N), cum = 0;
            for (var i = 0; i < DS.N; i++) {
                var y = -1 + 2 * i / (DS.N - 1);
                var env = singleSlitEnvelope(y);
                var I = observed ? env
                    : env * Math.pow(Math.cos(Math.PI * DS.d * y / DS.lam), 2);
                ys[i] = y;
                cum += I;
                cdf[i] = cum;
            }
            for (var j = 0; j < DS.N; j++) cdf[j] /= cum;
            _dsCache = { observed: observed, ys: ys, cdf: cdf };
        }
        var r = rng();
        var lo = 0, hi = DS.N - 1;
        while (lo < hi) {
            var mid = (lo + hi) >> 1;
            if (_dsCache.cdf[mid] < r) lo = mid + 1; else hi = mid;
        }
        return _dsCache.ys[lo];
    }

    var QS = {
        zeros: zeros, clone: clone, probs: probs,
        apply1: apply1, apply2: apply2,
        measure: measure,
        blochAngles: blochAngles, fromBloch: fromBloch,
        applyNoise: applyNoise,
        sampleDoubleSlit: sampleDoubleSlit,
        GATES: GATES, GATE4: GATE4
    };

    global.QS = QS;
})(typeof window !== 'undefined' ? window : this);
```

**Step 4: Run — expect PASS.**

Run: `cd Quantum && node --test tests/simulations.test.js`
Expected: **11 PASS**. If a test fails, check the bit-position helper `bitOf` first — everything else depends on it.

**Step 5: Add the script tag.** In `index.html`, grep for `<script src="quantum-animations.js"></script>` and insert before it:

```html
    <script src="quantum-sim.js"></script>
```

**Step 6: Commit.**

```bash
git add quantum-course/quantum-sim.js quantum-course/index.html tests/simulations.test.js
git commit -m "feat(sim): pure quantum simulation core (statevector, gates, Bloch, noise, double-slit sampling) + tests"
```

---

## Task 1.2: Bloch sphere → single-qubit playground

Replace the `BlochSphere` class. New behavior: complex statevector; θ/φ sliders set the state; X/Y/Z/H/S/T buttons apply real gate matrices (the arrow **moves**); Measure uses Born probabilities and collapses; orthographic 3D projection with depth-shaded great circles; text readout (screen-reader alternative).

**Files:**
- Modify: `Quantum/quantum-course/quantum-animations.js` (replace `class BlochSphere { ... }`, ~L195-368)
- Modify: `Quantum/quantum-course/index.html` (readout div next to the canvas)
- Modify: `Quantum/quantum-course/styles.css` (readout styling)

**Step 1: Add the readout element.** In `index.html`, grep for `id="animationControls"` and insert immediately before it (after the `</canvas>`):

```html
                        <div class="sim-readout" id="simReadout" role="status" aria-live="polite"></div>
```

In `styles.css`, append:

```css
/* Dec 2026 review Phase 1: text readout under simulation canvases.
   Doubles as the screen-reader alternative to the canvas graphics. */
.sim-readout {
    padding: 0.5rem 0.75rem;
    margin-top: 0.5rem;
    font-family: 'Fira Code', Consolas, monospace;
    font-size: 0.85rem;
    color: var(--text-secondary, #94a3b8);
    background: rgba(148, 163, 184, 0.06);
    border-left: 3px solid var(--quantum-indigo, #6366f1);
    border-radius: 4px;
    min-height: 2.2em;
}
```

**Step 2: Replace the `BlochSphere` class** (from `class BlochSphere {` through its closing `}` before `// Double Slit Animation`):

```js
// Bloch Sphere — single-qubit playground (Dec 2026 review Phase 1).
// Real complex statevector via QS core; gates move the arrow; measurement
// uses Born probabilities; orthographic projection with depth shading.
class BlochSphere {
    constructor(parent) {
        this.parent = parent;
        this.sv = [{ re: 1, im: 0 }, { re: 0, im: 0 }]; // |0>
        this.lastMeasurement = null;
        this.thetaSlider = null;
        this.phiSlider = null;
    }

    start(data) {
        var self = this;
        this.sv = [{ re: 1, im: 0 }, { re: 0, im: 0 }];
        this.lastMeasurement = null;

        // Sliders set the state directly (theta/phi in degrees).
        this.thetaSlider = this.parent.addSlider('\u03b8 (polar)', 0, 180, 0,
            function (deg) { self.setStateAngles(deg, self.phiValue()); });
        this.phiSlider = this.parent.addSlider('\u03c6 (azimuth)', 0, 360, 0,
            function (deg) { self.setStateAngles(self.thetaValue(), deg); });

        // Gate buttons apply real matrices — the state vector moves.
        ['X', 'Y', 'Z', 'H', 'S', 'T'].forEach(function (g) {
            self.parent.addControl(g, function () { self.applyGate(g); });
        });
        this.parent.addControl('Measure', function () { self.measure(); });
        this.parent.addControl('Reset', function () { self.resetState(); });

        this.syncSliders();
        this.updateReadout();
        this.parent.renderFrame();
    }

    thetaValue() { return this.thetaSlider ? parseFloat(this.thetaSlider.value) : 0; }
    phiValue() { return this.phiSlider ? parseFloat(this.phiSlider.value) : 0; }

    setStateAngles(thetaDeg, phiDeg) {
        this.sv = QS.fromBloch(thetaDeg * Math.PI / 180, phiDeg * Math.PI / 180);
        this.lastMeasurement = null;
        this.syncSliders();
        this.updateReadout();
        this.parent.renderFrame();
    }

    applyGate(name) {
        this.sv = QS.apply1(this.sv, 1, QS.GATES[name], 0);
        this.lastMeasurement = null;
        this.syncSliders();
        this.updateReadout();
        this.parent.renderFrame();
    }

    measure() {
        var m = QS.measure(this.sv);
        this.sv = m.state;
        this.lastMeasurement = m.outcome;
        this.syncSliders();
        this.updateReadout();
        this.parent.renderFrame();
    }

    // Reset only resets state — it must NOT re-add controls/sliders
    // (start() already built them; adding again would duplicate the UI).
    resetState() {
        this.sv = [{ re: 1, im: 0 }, { re: 0, im: 0 }];
        this.lastMeasurement = null;
        this.syncSliders();
        this.updateReadout();
        this.parent.renderFrame();
    }

    syncSliders() {
        var ang = QS.blochAngles(this.sv);
        if (this.thetaSlider) this.thetaSlider.value = (ang.theta * 180 / Math.PI).toFixed(1);
        if (this.phiSlider) {
            var phiDeg = ((ang.phi * 180 / Math.PI) % 360 + 360) % 360;
            this.phiSlider.value = phiDeg.toFixed(1);
        }
    }

    updateReadout() {
        var ang = QS.blochAngles(this.sv);
        var p = QS.probs(this.sv);
        var txt = '\u03b8=' + (ang.theta * 180 / Math.PI).toFixed(0) +
                  '\u00b0  \u03c6=' + (ang.phi * 180 / Math.PI).toFixed(0) +
                  '\u00b0   P(0)=' + (p[0] * 100).toFixed(1) + '%' +
                  '   P(1)=' + (p[1] * 100).toFixed(1) + '%';
        if (this.lastMeasurement !== null) {
            txt += '   last measurement: |' + this.lastMeasurement + '\u27e9';
        }
        var el = document.getElementById('simReadout');
        if (el) el.textContent = txt;
    }

    render() {
        var ctx = this.parent.ctx;
        var w = this.parent.canvas.width, h = this.parent.canvas.height;
        var cx = w / 2, cy = h / 2;
        var r = Math.min(w, h) / 2.6;
        var TAU = 0.35; // fixed view tilt (~20 deg) so the equator reads as an ellipse

        function project(x, y, z) {
            var yr = y * Math.cos(TAU) - z * Math.sin(TAU);
            var zr = y * Math.sin(TAU) + z * Math.cos(TAU);
            return { sx: cx + x * r, sy: cy - yr * r, depth: zr };
        }

        // Sphere outline
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        // Great circles (equator + two meridians), depth-shaded
        function drawGreatCircle(pointAt, color) {
            var prev = null;
            for (var i = 0; i <= 64; i++) {
                var t = (i / 64) * Math.PI * 2;
                var p = pointAt(t);
                if (prev) {
                    ctx.strokeStyle = color;
                    ctx.globalAlpha = 0.18 + 0.6 * (((p.depth + prev.depth) / 2) + 1) / 2;
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(prev.sx, prev.sy);
                    ctx.lineTo(p.sx, p.sy);
                    ctx.stroke();
                }
                prev = p;
            }
            ctx.globalAlpha = 1;
        }
        drawGreatCircle(function (t) { return project(Math.cos(t), Math.sin(t), 0); }, '#a855f7');
        drawGreatCircle(function (t) { return project(0, Math.cos(t), Math.sin(t)); }, '#334155');
        drawGreatCircle(function (t) { return project(Math.cos(t), 0, Math.sin(t)); }, '#334155');

        // Axes
        var axes = [
            { name: 'X', color: '#ef4444', v: [1, 0, 0] },
            { name: 'Y', color: '#22c55e', v: [0, 1, 0] },
            { name: 'Z', color: '#3b82f6', v: [0, 0, 1] }
        ];
        ctx.font = '14px monospace';
        ctx.textAlign = 'center';
        axes.forEach(function (axis) {
            var tip = project(axis.v[0] * 1.15, axis.v[1] * 1.15, axis.v[2] * 1.15);
            ctx.strokeStyle = axis.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(tip.sx, tip.sy);
            ctx.stroke();
            ctx.fillStyle = axis.color;
            ctx.fillText(axis.name, tip.sx, tip.sy - 8);
        });

        // Poles
        var p0 = project(0, 0, 1), p1 = project(0, 0, -1);
        ctx.fillStyle = '#22c55e';
        ctx.beginPath(); ctx.arc(p0.sx, p0.sy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('|0\u27e9', p0.sx, p0.sy - 12);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(p1.sx, p1.sy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('|1\u27e9', p1.sx, p1.sy + 18);

        // State arrow — derived from the REAL statevector
        var ang = QS.blochAngles(this.sv);
        var st = project(
            Math.sin(ang.theta) * Math.cos(ang.phi),
            Math.sin(ang.theta) * Math.sin(ang.phi),
            Math.cos(ang.theta)
        );
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(st.sx, st.sy);
        ctx.stroke();
        // Arrowhead
        var dx = st.sx - cx, dy = st.sy - cy;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var ux = dx / len, uy = dy / len;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(st.sx, st.sy);
        ctx.lineTo(st.sx - 10 * ux + 5 * uy, st.sy - 10 * uy - 5 * ux);
        ctx.lineTo(st.sx - 10 * ux - 5 * uy, st.sy - 10 * uy + 5 * ux);
        ctx.closePath();
        ctx.fill();
        ctx.font = '15px monospace';
        ctx.fillText(this.lastMeasurement !== null ? '|' + this.lastMeasurement + '\u27e9' : '|\u03c8\u27e9',
            st.sx + 16, st.sy - 8);
    }
}
```

**Step 3: Manual verification.** Serve → open L3 (Superposition) → click the Bloch sphere animation. Check, in order:
1. Arrow starts at |0⟩ (top pole); readout shows `θ=0° P(0)=100.0% P(1)=0.0%`.
2. Click **H** → arrow moves to the equator; readout `θ=90° φ=0° P(0)=50.0% P(1)=50.0%`.
3. Drag the φ slider → arrow rotates around the equator; P values stay 50/50.
4. Click **Measure** repeatedly → outcomes are random 0/1; after each, the arrow sits at a pole and the readout shows the last measurement.
5. Click **X** from |0⟩ → arrow to |1⟩ pole; **Z** from |+⟩ → arrow stays on equator but φ flips by 180° (check readout).
6. Click **Reset** → back to |0⟩, and the control buttons/sliders are NOT duplicated.
7. Screen reader / `aria-live`: readout text updates are announced.

**Step 4: Commit.**

```bash
git add quantum-course/quantum-animations.js quantum-course/index.html quantum-course/styles.css
git commit -m "feat(sim): Bloch sphere playground — real statevector, gate matrices, Born measurement, 3D projection"
```

---

## Task 1.3: Double-slit → emergent histogram

Replace the `DoubleSlit` class. Landing positions are sampled from `QS.sampleDoubleSlit` (real |ψ|² distribution); the on-screen pattern is the **accumulated histogram**, not a hardcoded curve; observation visibly collapses fringes into a blob; "Fire 100"/"Fire 1000" bursts; reduced-motion mode fills the histogram instantly.

**Files:**
- Modify: `Quantum/quantum-course/quantum-animations.js` (replace `class DoubleSlit { ... }`, ~L371-566)

**Step 1: Replace the class** (from `class DoubleSlit {` through its closing `}` before `// Quantum Circuit Animation`):

```js
// Double Slit — emergent-histogram simulation (Dec 2026 review Phase 1).
// Each particle's landing position is sampled from the correct distribution
// (QS.sampleDoubleSlit: fringes x envelope unobserved; envelope only when
// observed). The pattern on the screen IS the accumulated histogram.
// The drawn particle PATH is illustrative (quantum mechanics does not assign
// one); the landing STATISTICS are the physics. The readout says so.
class DoubleSlit {
    constructor(parent) {
        this.parent = parent;
        this.particles = [];
        this.numBins = 120;
        this.bins = new Array(this.numBins).fill(0);
        this.observe = false;
        this.firedTotal = 0;
        this._lastReadoutCount = -1;
        this._reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    start(data) {
        this.particles = [];
        this.bins = new Array(this.numBins).fill(0);
        this.observe = false;
        this.firedTotal = 250;
        this._lastReadoutCount = -1;
        // Seed an initial visible fringe pattern so the lesson opens with
        // something meaningful (reduced-motion users get it instantly).
        for (var i = 0; i < 250; i++) {
            this.bins[this.binFor(QS.sampleDoubleSlit(false, Math.random))]++;
        }
        var self = this;
        this.parent.addControl('Fire 100', function () { self.fireBurst(100); });
        this.parent.addControl('Fire 1000', function () { self.fireBurst(1000); });
        this.parent.addControl('Toggle Observation', function () {
            self.observe = !self.observe;
            self.updateReadout();
            self.parent.renderFrame();
        });
        this.parent.addControl('Clear', function () {
            self.particles = [];
            self.bins = new Array(self.numBins).fill(0);
            self.firedTotal = 0;
            self._lastReadoutCount = -1;
            self.updateReadout();
            self.parent.renderFrame();
        });
        this.updateReadout();
        this.parent.renderFrame();
    }

    fireBurst(n) {
        if (this._reduced) {
            // Reduced motion: no travel animation — land everything immediately.
            for (var i = 0; i < n; i++) {
                this.bins[this.binFor(QS.sampleDoubleSlit(this.observe, Math.random))]++;
                this.firedTotal++;
            }
        } else {
            for (var j = 0; j < n; j++) this.addParticle();
        }
        this.updateReadout();
        this.parent.renderFrame();
    }

    addParticle() {
        var targetY = QS.sampleDoubleSlit(this.observe, Math.random);
        this.particles.push({
            x: 0, y: 0,
            slit: Math.random() < 0.5 ? -1 : 1, // illustrative path choice only
            targetY: targetY,
            progress: 0,
            speed: 0.008 + Math.random() * 0.006
        });
    }

    binFor(yNorm) {
        var idx = Math.floor(((yNorm + 1) / 2) * this.numBins);
        return Math.min(this.numBins - 1, Math.max(0, idx));
    }

    pathPoint(q, t) {
        var w = this.parent.canvas.width, h = this.parent.canvas.height;
        var barrierX = w / 3, screenX = (w * 2) / 3, midY = h / 2;
        var slitOffset = h * 0.12;
        var srcX = w * 0.06 + 10;
        var slitY = midY + q.slit * slitOffset;
        var landY = midY + q.targetY * (h / 2) * 0.92;
        if (t < 0.5) {
            var u = t / 0.5;
            return { x: srcX + (barrierX - srcX) * u, y: midY + (slitY - midY) * u };
        }
        var v = (t - 0.5) / 0.5;
        return { x: barrierX + (screenX - barrierX) * v, y: slitY + (landY - slitY) * v };
    }

    updateReadout() {
        var el = document.getElementById('simReadout');
        if (!el) return;
        var txt = this.firedTotal + ' particles landed' +
            (this.firedTotal > 50 ? ' \u2014 pattern emerging from individual hits' : '') +
            (this.observe ? '  |  OBSERVING which-path: interference destroyed' : '');
        el.textContent = txt;
    }

    render() {
        var ctx = this.parent.ctx;
        var w = this.parent.canvas.width, h = this.parent.canvas.height;
        ctx.fillStyle = '#0d1117';
        ctx.fillRect(0, 0, w, h);

        var barrierX = w / 3, screenX = (w * 2) / 3;
        var midY = h / 2;
        var slitOffset = h * 0.12;
        var slitH = h * 0.06;

        // Source
        ctx.fillStyle = '#64748b';
        ctx.fillRect(w * 0.06, midY - 12, 10, 24);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('source', w * 0.06 + 5, midY + 32);

        // Barrier with two slits
        ctx.fillStyle = '#475569';
        ctx.fillRect(barrierX - 5, 0, 10, midY - slitOffset - slitH / 2);
        ctx.fillRect(barrierX - 5, midY - slitOffset + slitH / 2, 10, 2 * slitOffset - slitH);
        ctx.fillRect(barrierX - 5, midY + slitOffset + slitH / 2, 10, h - (midY + slitOffset + slitH / 2));

        // Screen line
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(screenX, 0);
        ctx.lineTo(screenX, h);
        ctx.stroke();

        // Advance particles; land them into the histogram
        if (!this._reduced) {
            var inFlight = [];
            for (var j = 0; j < this.particles.length; j++) {
                var q = this.particles[j];
                q.progress += q.speed;
                if (q.progress >= 1) {
                    this.bins[this.binFor(q.targetY)]++;
                    this.firedTotal++;
                    continue;
                }
                var pos = this.pathPoint(q, q.progress);
                q.x = pos.x; q.y = pos.y;
                inFlight.push(q);
            }
            this.particles = inFlight;
            // Gentle auto-stream so the pattern builds without clicking
            if (this.particles.length < 20 && this.firedTotal < 4000) this.addParticle();
            if (this.firedTotal !== this._lastReadoutCount) {
                this._lastReadoutCount = this.firedTotal;
                this.updateReadout();
            }
        }

        // Histogram — drawn FROM THE DATA, growing left from the screen
        var maxCount = 0;
        for (var b = 0; b < this.bins.length; b++) {
            if (this.bins[b] > maxCount) maxCount = this.bins[b];
        }
        if (maxCount > 0) {
            ctx.fillStyle = 'rgba(99, 102, 241, 0.85)';
            var binH = h / this.bins.length;
            for (var b2 = 0; b2 < this.bins.length; b2++) {
                if (!this.bins[b2]) continue;
                var barLen = (this.bins[b2] / maxCount) * (screenX - barrierX) * 0.9;
                ctx.fillRect(screenX - barLen, b2 * binH + 1, barLen, Math.max(1, binH - 2));
            }
        }

        // Particles in flight
        ctx.fillStyle = '#f59e0b';
        for (var i = 0; i < this.particles.length; i++) {
            var p = this.particles[i];
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        // Labels
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '13px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(this.firedTotal + ' particles', 12, 20);
        if (this.observe) {
            ctx.fillStyle = '#f97316';
            ctx.fillText('OBSERVING (which-path): no interference', 12, 38);
        }
        ctx.fillStyle = '#64748b';
        ctx.font = '11px monospace';
        ctx.fillText('pattern = accumulated landing histogram', 12, h - 10);
    }
}
```

**Step 2: Manual verification.** Serve → L2 (Wave-Particle) → double-slit animation:
1. Opens with ~250 seeded landings already forming **fringes**; auto-stream adds more. Bars at regular intervals, near-zero bars between.
2. "Fire 1000" → fringes sharpen; readout counter climbs.
3. "Toggle Observation" → fire more → the pattern flattens toward a **single blob** (envelope, no fringes); orange OBSERVING label shows.
4. "Clear" → histogram empties.
5. With `prefers-reduced-motion` enabled (OS setting), "Fire 100" fills the histogram instantly with no travel animation.

**Step 3: Commit.**

```bash
git add quantum-course/quantum-animations.js
git commit -m "feat(sim): double-slit with emergent histogram from sampled |psi|^2 landings"
```

---

## Task 1.4: Circuit builder → true simulator

Replace the `QuantumCircuit` class. Click-a-wire target selection; real 2ⁿ statevector via QS; Born-rule probability chart; depolarizing-noise slider; measurement gates actually collapse.

**Files:**
- Modify: `Quantum/quantum-course/quantum-animations.js` (replace `class QuantumCircuit { ... }`, ~L569-732)

**Step 1: Replace the class** (from `class QuantumCircuit {` through its closing `}` before the `const animations = ...` / instantiation lines — verify what follows the class and keep it):

```js
// Quantum Circuit — true simulator (Dec 2026 review Phase 1).
// Click a wire to select the target qubit; palette buttons add gates;
// Run computes a real 2^n statevector (QS core) and draws Born-rule
// probabilities. Noise slider applies a stochastic depolarizing channel
// after each gate (pedagogical approximation, see quantum-sim.js).
class QuantumCircuit {
    constructor(parent) {
        this.parent = parent;
        this.nQubits = 2;
        this.gates = [];        // {type, target} or {type, control, target} or {type:'M', q}
        this.selected = 0;
        this.sv = null;
        this.probsOut = null;
        this.noiseP = 0;
        this.noiseSlider = null;
        this._layout = null;
        var self = this;
        this._onClick = function (e) {
            if (self.parent.animationType !== 'gate-simulator') return;
            var rect = self.parent.canvas.getBoundingClientRect();
            var scaleY = self.parent.canvas.height / (rect.height || 1);
            var y = (e.clientY - rect.top) * scaleY;
            var best = -1, bestDist = 1e9;
            for (var i = 0; i < self.nQubits; i++) {
                var d = Math.abs(y - self.wireY(i));
                if (d < bestDist) { bestDist = d; best = i; }
            }
            if (best >= 0 && bestDist < 26) {
                self.selected = best;
                self.updateReadout();
                self.parent.renderFrame();
            }
        };
        if (this.parent.canvas) this.parent.canvas.addEventListener('click', this._onClick);
    }

    start(data) {
        this.nQubits = (data && data.qubits) || 2;
        this.gates = [];
        this.sv = QS.zeros(this.nQubits);
        this.probsOut = null;
        this.noiseP = 0;
        this.selected = 0;

        var self = this;
        ['H', 'X', 'Y', 'Z', 'S', 'T'].forEach(function (g) {
            self.parent.addControl(g, function () { self.addGate1(g); });
        });
        self.parent.addControl('CNOT', function () { self.addGate2('CNOT'); });
        self.parent.addControl('CZ', function () { self.addGate2('CZ'); });
        self.parent.addControl('SWAP', function () { self.addGate2('SWAP'); });
        self.parent.addControl('Measure', function () { self.addMeasure(); });
        this.noiseSlider = this.parent.addSlider('Noise p', 0, 0.2, 0, function (p) {
            self.noiseP = p;
            self.updateReadout();
        });
        this.parent.addControl('Run', function () { self.run(); });
        this.parent.addControl('Clear', function () { self.start(); });
        this.parent.addControl('+ Qubit', function () { self.resize(1); });
        this.parent.addControl('\u2212 Qubit', function () { self.resize(-1); });

        this.updateReadout();
        this.parent.renderFrame();
    }

    wireY(i) {
        var L = this._layout;
        if (!L) return 0;
        return L.wireTop + (i + 0.5) * (L.wireBottom - L.wireTop) / this.nQubits;
    }

    resize(delta) {
        var n = Math.max(1, Math.min(4, this.nQubits + delta));
        if (n === this.nQubits) return;
        this.nQubits = n;
        this.gates = this.gates.filter(function (g) {
            var maxQ = g.type === 'M' ? g.q : Math.max(g.target, g.control === undefined || g.control === null ? -1 : g.control);
            return maxQ < n;
        });
        this.selected = Math.min(this.selected, n - 1);
        this.sv = QS.zeros(n);
        this.probsOut = null;
        this.updateReadout();
        this.parent.renderFrame();
    }

    addGate1(g) {
        this.gates.push({ type: g, target: this.selected });
        this.updateReadout();
        this.parent.renderFrame();
    }

    addGate2(g) {
        if (this.nQubits < 2) {
            this.updateReadout('Need \u2265 2 qubits for ' + g + ' (use + Qubit).');
            return;
        }
        var control = this.selected === 0 ? 1 : 0; // control = the other wire, for a sane default
        this.gates.push({ type: g, control: control, target: this.selected });
        this.updateReadout(g + ' added: control q' + control + ' \u2192 target q' + this.selected +
            ' (gates apply in insertion order left-to-right).');
        this.parent.renderFrame();
    }

    addMeasure() {
        this.gates.push({ type: 'M', q: this.selected });
        this.updateReadout();
        this.parent.renderFrame();
    }

    run() {
        var sv = QS.zeros(this.nQubits);
        var rng = Math.random;
        for (var s = 0; s < this.gates.length; s++) {
            var step = this.gates[s];
            if (step.type === 'M') {
                var m = QS.measure(sv, rng);
                sv = m.state;
                step.result = m.outcome;
            } else if (step.control !== undefined && step.control !== null) {
                sv = QS.apply2(sv, this.nQubits, QS.GATE4[step.type], step.control, step.target);
            } else {
                sv = QS.apply1(sv, this.nQubits, QS.GATES[step.type], step.target);
            }
            if (this.noiseP > 0) sv = QS.applyNoise(sv, this.nQubits, this.noiseP, rng);
        }
        this.sv = sv;
        this.probsOut = QS.probs(sv);
        this.updateReadout();
        this.parent.renderFrame();
    }

    updateReadout(msg) {
        var el = document.getElementById('simReadout');
        if (!el) return;
        if (msg) { el.textContent = msg; return; }
        var parts = [this.nQubits + ' qubits, ' + this.gates.length + ' ops, target q' + this.selected +
            ' (click a wire to retarget)'];
        if (this.probsOut) {
            var n = this.nQubits;
            var top = this.probsOut
                .map(function (p, k) { return { k: k, p: p }; })
                .sort(function (a, b) { return b.p - a.p; })
                .slice(0, 3)
                .map(function (e) {
                    return '|' + e.k.toString(2).padStart(n, '0') + '\u27e9:' + (e.p * 100).toFixed(1) + '%';
                });
            parts.push('top outcomes ' + top.join(' '));
        }
        if (this.noiseP > 0) parts.push('noise p=' + this.noiseP.toFixed(2));
        el.textContent = parts.join('  |  ');
    }

    drawTargetBox(ctx, x, y, label, fill) {
        ctx.fillStyle = fill || '#6366f1';
        ctx.fillRect(x - 14, y - 14, 28, 28);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, x, y + 5);
    }

    drawMeasureSymbol(ctx, x, y) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 13, Math.PI, 2 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 11, y - 11);
        ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('M', x, y + 24);
    }

    render() {
        var ctx = this.parent.ctx;
        var w = this.parent.canvas.width, h = this.parent.canvas.height;
        ctx.fillStyle = '#0d1117';
        ctx.fillRect(0, 0, w, h);

        var leftPad = 46, rightPad = 20;
        var wireTop = 30, wireBottom = h * 0.52;
        this._layout = { wireTop: wireTop, wireBottom: wireBottom };
        var n = this.nQubits;
        var self = this;

        function wy(i) { return wireTop + (i + 0.5) * (wireBottom - wireTop) / n; }

        // Wires
        ctx.font = '13px monospace';
        for (var i = 0; i < n; i++) {
            var y = wy(i);
            ctx.strokeStyle = (i === self.selected) ? '#f59e0b' : '#475569';
            ctx.lineWidth = (i === self.selected) ? 3 : 2;
            ctx.beginPath();
            ctx.moveTo(leftPad, y);
            ctx.lineTo(w - rightPad, y);
            ctx.stroke();
            ctx.fillStyle = (i === self.selected) ? '#f59e0b' : '#94a3b8';
            ctx.textAlign = 'left';
            ctx.fillText('q' + i, 8, y + 4);
        }

        // Gates, spaced by insertion order
        var gateX0 = leftPad + 34, gateX1 = w - rightPad - 34;
        var slotW = this.gates.length ? (gateX1 - gateX0) / this.gates.length : 0;
        for (var g = 0; g < this.gates.length; g++) {
            var gate = this.gates[g];
            var gx = gateX0 + slotW * (g + 0.5);
            if (gate.type === 'M') {
                this.drawMeasureSymbol(ctx, gx, wy(gate.q));
            } else if (gate.control !== undefined && gate.control !== null && gate.control !== gate.target) {
                var yc = wy(gate.control), yt = wy(gate.target);
                ctx.fillStyle = '#e2e8f0';
                ctx.beginPath(); ctx.arc(gx, yc, 5, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#e2e8f0';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(gx, yc); ctx.lineTo(gx, yt); ctx.stroke();
                var isX = gate.type === 'CNOT';
                this.drawTargetBox(ctx, gx, yt, isX ? '\u2295' : gate.type,
                    isX ? '#6366f1' : '#8b5cf6');
            } else {
                this.drawTargetBox(ctx, gx, wy(gate.target), gate.type);
            }
        }

        // Probability chart
        if (this.probsOut) {
            var chartTop = wireBottom + 46, chartH = h - chartTop - 34;
            var dim = this.probsOut.length;
            var slot = (w - leftPad - rightPad) / dim;
            var barW = Math.min(44, slot - 8);
            ctx.font = '11px monospace';
            for (var k = 0; k < dim; k++) {
                var bh = this.probsOut[k] * chartH;
                var bx = leftPad + k * slot + (slot - barW) / 2;
                ctx.fillStyle = 'rgba(34, 197, 94, 0.8)';
                ctx.fillRect(bx, chartTop + chartH - bh, barW, bh);
                ctx.fillStyle = '#94a3b8';
                ctx.textAlign = 'center';
                ctx.fillText('|' + k.toString(2).padStart(n, '0') + '\u27e9', bx + barW / 2, chartTop + chartH + 15);
                if (this.probsOut[k] > 0.005) {
                    ctx.fillStyle = '#e2e8f0';
                    ctx.fillText((this.probsOut[k] * 100).toFixed(1) + '%', bx + barW / 2, chartTop + chartH - bh - 4);
                }
            }
            ctx.fillStyle = '#64748b';
            ctx.textAlign = 'left';
            ctx.fillText('measurement probabilities' +
                (this.noiseP > 0 ? '  (stochastic depolarizing noise p=' + this.noiseP.toFixed(2) + ')' : ''),
                leftPad, chartTop - 10);
        } else {
            ctx.fillStyle = '#64748b';
            ctx.font = '12px monospace';
            ctx.textAlign = 'left';
            ctx.fillText('add gates, then press Run', leftPad, wireBottom + 40);
        }
    }
}
```

**Step 2: Manual verification.** Serve → any lesson with the `gate-simulator` animation (L5/L6):
1. Click wire q1 → highlight moves; readout says `target q1`.
2. H on q0, CNOT → Run → chart shows |00⟩:50.0% and |11⟩:50.0% only (Bell pair). **This is the key correctness check** — the old builder showed nothing.
3. Add Measure on q0, Run repeatedly → q0 outcomes random but |00⟩/|11⟩ correlations preserved.
4. Verify a known 1-qubit relation: select q0, H → X → H → Run on 1 qubit (via − Qubit) → always |1⟩ (HXH = Z, Z|0⟩ = |1⟩).
5. Noise slider to 0.1 → Run many times → probabilities smear away from ideal values.
6. + Qubit to 4 → chart shows 16 basis states; − Qubit back.
7. Console cross-check: `QS.probs(QS.apply2(QS.apply1(QS.zeros(2), 2, QS.GATES.H, 0), 2, QS.GATE4.CNOT, 0, 1))` → `[0.5, 0, 0, 0.5]`.

**Step 3: Commit.**

```bash
git add quantum-course/quantum-animations.js
git commit -m "feat(sim): circuit builder with real statevector simulation, click-to-target, noise, probability chart"
```

---

## Task 1.5: Reduced-motion gating + Phase 1 close-out

**Files:**
- Modify: `Quantum/quantum-course/quantum-animations.js` (`QuantumAnimations.init` + `renderFrame`)
- Modify: `Quantum/quantum-course/README.md` (simulation claims now true)

**Step 1: Gate the rAF loop.** In `QuantumAnimations.init()` (grep for `this.blochSphere = new BlochSphere(this);`), add before it:

```js
        // Dec 2026 review Phase 1: honor prefers-reduced-motion. When set,
        // renderFrame() draws exactly one frame per state mutation (controls
        // call renderFrame explicitly) instead of running a continuous rAF
        // loop. Canvas content stays correct; only continuous motion stops.
        this._reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
```

Replace `renderFrame()` (grep for `renderFrame() {` in `QuantumAnimations`) with:

```js
    renderFrame() {
        if (!this.isAnimating) return;

        this.time += 16; // ~60fps step for time-based visuals

        // Clear canvas
        this.ctx.fillStyle = '#0d1117';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Render based on type
        switch (this.animationType) {
            case 'bloch-sphere':
            case 'bloch-sphere-interactive':
                this.blochSphere.render(this.time);
                break;
            case 'double-slit':
                this.doubleSlit.render(this.time);
                break;
            case 'gate-simulator':
                this.quantumCircuit.render(this.time);
                break;
            default:
                this.drawDefault();
        }

        if (this._reduced) return; // one static frame per mutation; no loop
        if (!this.animationId) {
            var self = this;
            this.animationId = requestAnimationFrame(function () {
                self.animationId = null;
                self.renderFrame();
            });
        }
    }
```

(The `if (!this.animationId)` guard prevents duplicate rAF chains when control callbacks also call `renderFrame()` directly — harmless extra draws in normal mode, the only draw mechanism in reduced mode.)

**Step 2: Update README simulation claims** (Bloch "interactive playground with real gate matrices", double-slit "accumulated histogram", circuit "real statevector simulation with noise"). Remove any remaining "60 FPS" / "3D visualization" overclaims if present.

**Step 3: Full verification.**

```bash
cd Quantum && npm test   # all green (validate + merge + simulations)
# Browser with reduced-motion OFF: all three sims animate; Bloch arrow moves with gates;
#   double-slit histogram emerges; circuit Run shows Bell 50/50.
# Browser with reduced-motion ON (OS accessibility setting): no continuous motion;
#   each control click redraws once; double-slit Fire buttons fill instantly.
# Validator: 0/0 in console.
```

**Step 4: Commit.**

```bash
git add quantum-course/quantum-animations.js quantum-course/README.md
git commit -m "feat(sim): prefers-reduced-motion gating; README simulation claims now true"
```

---

# Phases 2–5 — Outlines (write detailed sub-plans before executing)

Each phase below gets its own plan in `docs/plans/` following this document's format (bite-sized tasks, complete code, tests, commits) **before** any of its work starts. Re-grep all line numbers first — Phase 0/1 edits shift them.

## Phase 2 — Framework rebuild + freshness pass (~2 weeks)

**Spec:** review §4.6, §5.1 (practical-examples rebuild items), §5.2.

Task outline:
- **2.1** L9 Qiskit rebuild: all samples on Qiskit 2.x (`qiskit_aer`, `backend.run`, client-side `Sampler`); teleportation exercise with classically-conditioned corrections (verify 50/50 correlations, not "always |1⟩"); fix version-history box; `QiskitRuntimeService.save_account` instead of the fabricated CLI. Test: code samples executed against installed Qiskit 2.6 in a venv (add a `scripts/verify-samples.py` that imports and runs each sample — this is the phase's CI hook).
- **2.2** L10 Cirq rebuild: remove the fabricated Google Engine example; verified `cirq.Simulator(seed=...)` patterns.
- **2.3** L16 TFQ: honest legacy banner (community-maintained, "not an officially supported Google product", TF 2.18.1 + Keras 2 pins, `TF_USE_LEGACY_KERAS=1`) + corrected `PQC(circuit, operators)` signature + `import sympy` + coherent hybrid model — **or** replace the lesson with the M5 CUDA-Q/PennyLane-ML lab (decision needed before sub-planning).
- **2.4** L17 Braket rewrite on the Dec-2026 fleet (IQM Garnet/Emerald, AQT IBEX-Q1, QuEra Aquila, Rigetti Cepheus-1-108Q, IonQ Forte); `Circuit.measure(target_qubits)` fixes; quiz rewritten on current facts.
- **2.5** L20 cloud table refresh (logical-qubit metrics, current modalities, honest "last verified" stamp); fix orchestrator + Azure guide; Q3 TFQ recommendation already fixed in Phase 0 — verify.
- **2.6** L11 QEC full restructure ("threshold → fault tolerance" narrative per review §4.1); L12 Gidney-estimate integration; L21–L26 remaining P2 polish (dedupe questions, passingScore normalization per AUTHORING_GUIDE §5.2 with a test enforcing per-level scores).
- **2.7** Interactive Lab: label done in Phase 0; decide real-vs-simulated wiring (option: wire Run to the new in-browser circuit simulator when the snippet is recognizable; otherwise keep the label).
- **2.8** Remove all Phase 0 warning banners from lessons whose samples are now verified.

**Acceptance:** every code sample in L9/L10/L15/L16/L17/L20 executes (or is explicitly marked pseudocode) against the pinned versions; `scripts/verify-samples.py` green; no framework claim contradicts review §4.6.

## Phase 3 — Highest-value modules (~2 weeks)

**Spec:** review §6 (M1, M2, M3) + §4 fact base (Appendix B below).

Task outline:
- **3.1** M1 Fault Tolerance & Magic States (Expert, prereq L11): logical qubits, distillation vs cultivation, lattice surgery, real-time decoding, Gidney-2025 resource-estimate walkthrough, 2029–2030 roadmaps. 10+ questions with MS/ORD. Interactive: magic-state factory budget calculator (small JS widget).
- **3.2** M2 PQC & Migration Playbook (Advanced/Expert): HNDL, Mosca, FIPS 203/204/205 + HQC, CNSA 2.0, EO 14412 / OMB M-26-15 deadlines, Dec-2026 AI-cryptanalysis case study, migration playbook, scenario quiz.
- **3.3** M3 Reading Quantum Claims Critically (Expert): claims ledger (RCS, GBS, Quantum Echoes, QML), terminology discipline, press-release autopsy method.
- **3.4** M7 capstone tier 1 (Bell pair in simulator → Qiskit with noise; submission via form/repo; instructor grading via cohort view — depends on Task 0.5's fixed admin view).
- **3.5** Wire new lessons into prerequisite graph + `validateCurriculum` + tests; lesson numbers 27–29 (capstone is an assessment track, not numbered).

**Acceptance:** validator 0/0 with new lessons; every new quiz ≥10 questions with ≥1 MS + ≥1 ORD; all factual claims traceable to Appendix B sources; AUTHORING_GUIDE §4.1 section structure present in each body.

## Phase 4 — Experience layer (~2 weeks)

**Spec:** review §7.2–§7.4.

Task outline: spaced repetition (SM-2-lite over `quiz_attempts`, "Due for review" sidebar); new question types (code-reading, circuit-construction graded by final statevector via `quantum-sim.js`); ordering partial credit + require-all-chosen; option-order shuffling; placement diagnostic; audience tracks (Physics/CS/Executive) + math-depth toggle; certificates with verifiable links; mobile tabbed layout; a11y remainder (modal focus trap + Escape, `aria-live` on quiz feedback, MS/ORD keyboard access using the existing `optionRole`/`optionAriaChecked` helpers, white-on-green/red contrast fix, `role="progressbar"`).

**Acceptance:** keyboard-only completion of a full quiz including MS/ORD; Lighthouse still 100; reviews taken within 7 days ≥60% (measured from `quiz_attempts`).

## Phase 5 — Remaining modules + ops (~2–3 weeks)

**Spec:** review §6 (M4–M6, M8), §7.5.

Task outline: M4 AI×Quantum; M5 Software Stack Lab (QIR, OpenQASM 3, CUDA-Q/cuQuantum, transpilation, ZNE/PEC/TREX); M6 Quantum Networking; M8 Careers; data-file consolidation into one schema + loader; CI validator extension (the §7.5 gap list: empty-options ordering, prereq cycles, contiguity, question hygiene, degenerate MS, content presence, level consistency — several already covered by Task 0.1 tests, extend `validateCurriculum` to match); Playwright smoke tests (animations non-null, Continue Learning fires, MS/ORD keyboard-reachable, sign-in merge preserves progress); legacy-distractor upgrade pass (~100 items); freshness badges in UI + quarterly refresh ritual; README regeneration from `COURSE_DATA`.

**Acceptance:** `npm test` + Playwright suite green in CI; zero console-validator violations possible to ship; every framework lesson shows a visible "Last reviewed" badge ≤6 months old.

---

## Appendix A — Fix index (review §5.1 → plan tasks)

| Review item | Plan task |
|---|---|
| App P0/P1 (merge, Continue Learning, restartQuiz, schema, reset, export/import) | 0.2–0.7 |
| L5–L8 formulas/inconsistencies | 0.8 |
| L11–L26 P0 cluster + 2026 status | 0.9 |
| L1–L4 framing/distractors | 0.10 |
| L13/L14/L18/L19 overclaims, PQC names, stats, mojibake | 0.11 |
| L9/L10/L16/L17/L20 wrong answers + banners + lab honesty | 0.12 |
| README drift | 0.13 |
| Simulations (Bloch/double-slit/circuit) | 1.1–1.4 |
| Reduced motion | 1.5 |
| Framework rebuilds | Phase 2 |
| New modules M1/M2/M3/M7 | Phase 3 |
| Spaced repetition, question types, personalization, a11y remainder | Phase 4 |
| M4/M5/M6/M8, consolidation, CI, distractor pass | Phase 5 |

## Appendix B — December 2026 fact base (for content fixes)

| Fact | Value / date | Source anchor |
|---|---|---|
| Below-threshold QEC, superconducting | Google Willow, Dec 2024, errors ×0.54 per code growth | Nature, Dec 2024 |
| Below-threshold QEC, neutral atoms | Harvard/MIT/QuEra, Nov 2025, d=5 surface code 0.62%/round, Nature-confirmed | Nature 2025/2026 |
| Logical fidelity record | Quantinuum Helios (98q), d=7 colour code, 99.9995% (5 errors/M ops), ×12 suppression per distance step | Oct 19, 2026 |
| Magic-state cultivation | Google Willow (105q), 99.99% T-state fidelity, 40× error reduction, ~8% retention | Oct 15, 2026 |
| Verifiable advantage | Google "Quantum Echoes" (OTOC on Willow): ~2h vs est. 13,000× longer classically; no published classical reproduction as of late 2026 | Nature cover, Oct 22, 2025 |
| Shor resource estimate | RSA-2048 in <1 week on <1M noisy qubits (0.1% physical error); down from 20M/8h (2019) | Gidney, arXiv:2505.15917, May 2025 |
| FTQC roadmaps | IBM Starling 2029 (~200 LQ, ~100M ops); Quantinuum Sol 2027 (~100 LQ) / Apollo 2029; IonQ 800 LQ 2027; DARPA QBI test 2033 | vendor roadmaps / DARPA |
| IBM hardware path | Nighthawk 2026 (3×120q modules, 7.5k gates → 15k by 2028); Loon 2025 (c-couplers); Kookaburra 2026 (planned); Cockatoo 2027; qLDPC: 6→5 connections/qubit, ~5000→2000 junctions; Relay-BP decoder; 2nm decoder ASIC | IBM roadmap, Mar 2026 update |
| 1000+ physical qubits | IBM Condor, 1,121 qubits, Dec 2023 (already a current fact) | IBM |
| PQC standards | FIPS 203 ML-KEM / 204 ML-DSA / 205 SLH-DSA (Aug 2024); HQC selected as backup KEM (2025) | NIST |
| PQC deadlines | NIST IR 8547 (Oct 2026): deprecate vulnerable algos after 2030, disallow after 2035. EO 14412 + OMB M-26-15 (June 2026): federal KEM by Dec 31 2030, signatures by Dec 31 2031; TLS 1.3 by Jan 2 2030. NCSC: top priority by Jan 1 2031 | NIST / White House / NCSC |
| Dec 2026 AI-crypto episode | Anthropic lattice papers (Nov 30, 2026; Claude-discovered, Lean-4-verified; no practical break per 21-cryptographer panel); NSA/CISA/ONCD joint advisory (Dec 2); NIST pledges "more aggressive" timeline (Dec 3); Cloudflare fully-PQ by end-2027; Anthropic/OpenAI self-migration by H1 2027 | various |
| QML status | No reproducible advantage; nothing deployable; parity on small benchmarks; quantum-data learning promising at 30–40 noisy qubits | 2026 systematic reviews |
| AI→quantum | AlphaQubit (transformer QEC decoder beats tensor-network on Sycamore data to d=11; latency ~40µs vs ~1µs cycle is the open problem) | Nature, Nov 2024 |
| Frameworks | Qiskit 2.6.3 (Dec 3, 2026; primitives V2; qiskit-ibm-runtime 0.52 client-side Executor); Cirq 1.7; PennyLane 0.45 (`qp` alias Mar 2026; TF interface dropped v0.44; 2.0 open beta Dec 16, 2026); TFQ 0.7.6 legacy (TF 2.18.1 + Keras 2, "not an officially supported Google product"); CUDA-Q 0.16 (Sep 2026) + cuQuantum + QIR Alliance | PyPI / vendor docs |
| Braket fleet (Dec 2026) | IQM Garnet (20q) / Emerald (54q), AQT IBEX-Q1, QuEra Aquila (analog), Rigetti Cepheus-1-108Q, IonQ Forte-1 / Forte-Enterprise-1 (36q). Departed/retired: D-Wave (Nov 2022), Xanadu (2023), OQC Lucy (Jun 2024), IonQ Harmony (Sep 2024) / Aria (2025–26), Ankaa-3 (Dec 2026), TN1 (Jul 2026) | AWS docs |
| Topological QC status | Microsoft Majorana 1 (Feb 2025) met with editorial skepticism (Science/Nature); retraction calls; no peer-reviewed working topological qubit as of late 2026 | Science/Nature editorials |
| QAOA | No speedup survived scrutiny by late 2026; FGG p=1 result is an approximation-ratio guarantee (Farhi–Goldstone–Gutmann 2014: ≥0.6924 for 3-regular); Goemans–Williamson 0.878 for MaxCut | literature |
| Adiabatic equivalence authors | Aharonov, van Dam, Kempe, Landau, **Lloyd, Regev** (FOCS 2004; SICOM 2007) | paper |
| QFT speedup citation | Liu, Arunachalam, Temme, Nat. Phys. 17, 1013–1017 (2021) | paper |
| Quantum networking | Cisco+Qunnect+NYU 3-node entanglement network, 17.6 km Brooklyn fiber (Mar 2026): >5,400 swaps/h field, >99% fidelity, White Rabbit ps-sync; QED-C roadmap: data-center modular interconnect ~5 yrs, long-distance distributed ~10 yrs | Cisco blog / QED-C |

---

*Plan authored 2026-12-20 from `docs/REVIEW_2026-12.md`. Execute in order; do not skip the verification loop.*