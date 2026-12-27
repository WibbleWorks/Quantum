'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadScripts, loadCourse, evalJSON } = require('./helpers/load-course');

function quizCtx() {
    return loadScripts(['quantum-sim.js', 'study-tools.js', 'quiz-system.js']);
}

function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function freshQuiz(ctx) {
    const qs = ctx.window.quizSystem;
    qs.quizContainer = { innerHTML: '' };
    return qs;
}

function courseStub() {
    return {
        recorded: null,
        applied: null,
        completed: [],
        shownLesson: null,
        recordReviewOutcome(blob) { this.recorded = blob; },
        applyPlacement(levelKey) { this.applied = levelKey; },
        markLessonComplete(id) { this.completed.push(id); },
        showLesson(id) { this.shownLesson = id; },
        updateStats() {},
        completeCourse() {}
    };
}

const ORDER_Q = {
    id: 'o1', type: 'ordering', question: 'Order these:',
    options: [
        { text: 'first', order: 0 }, { text: 'second', order: 1 },
        { text: 'third', order: 2 }, { text: 'fourth', order: 3 }
    ],
    explanation: 'Because order.', concept: 'C'
};

// ---------------------------------------------------------------------------
// Ordering partial credit + require-all-chosen
// ---------------------------------------------------------------------------
test('ordering: partial credit is positionsCorrect/n; concept credit is fractional', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    qs.startQuiz({ id: 'q', title: 'Ordering', passingScore: 70, questions: [ORDER_Q], _lessonId: 'l1' }, { shuffle: false });
    assert.strictEqual(qs.userAnswers[0], undefined);
    qs._pendingOrder = [0, 1, 3, 2]; // 2 of 4 positions right
    qs.commitOrdering(0);
    assert.strictEqual(qs.score, 0.5);
    assert.strictEqual(qs.conceptStats.C.correct, 0.5);
    assert.strictEqual(qs.conceptStats.C.total, 1);
    assert.ok(Array.isArray(qs.userAnswers[0]));
    assert.ok(qs.quizContainer.innerHTML.includes('quiz-feedback show'), 'ordering feedback must be visible (show class)');
});

test('ordering: full order earns 1; _isOrderingCorrect true', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    qs.startQuiz({ id: 'q', title: 'Ordering', passingScore: 70, questions: [ORDER_Q] }, { shuffle: false });
    qs._pendingOrder = [0, 1, 2, 3];
    qs.commitOrdering(0);
    assert.strictEqual(qs.score, 1);
    assert.strictEqual(qs._isOrderingCorrect(ORDER_Q, [0, 1, 2, 3]), true);
    assert.strictEqual(qs._isOrderingCorrect(ORDER_Q, [0, 1, 3, 2]), false);
});

test('ordering: Submit is disabled until all items are chosen; partial pending shows disabled', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    qs.startQuiz({ id: 'q', title: 'Ordering', passingScore: 70, questions: [ORDER_Q] }, { shuffle: false });
    qs._pendingOrder = [0, 1];
    qs.renderQuestion();
    let html = qs.quizContainer.innerHTML;
    assert.ok(/id="ordSubmit"[^>]*disabled/.test(html), 'partial order should keep ordSubmit disabled');
    qs._pendingOrder = [0, 1, 2, 3];
    qs.renderQuestion();
    html = qs.quizContainer.innerHTML;
    assert.ok(/id="ordSubmit"/.test(html));
    assert.ok(!/id="ordSubmit"[^>]*disabled/.test(html), 'complete order should enable ordSubmit');
});

test('multi-select: Submit disabled with no selection; enabled once >=1 selected', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    const msQ = {
        id: 'm1', type: 'multi-select', question: 'Pick two:',
        options: [
            { text: 'A', isCorrect: true }, { text: 'B', isCorrect: false }, { text: 'C', isCorrect: true }
        ],
        explanation: 'A and C.', concept: 'C'
    };
    qs.startQuiz({ id: 'q', title: 'MS', passingScore: 70, questions: [msQ] }, { shuffle: false });
    let html = qs.quizContainer.innerHTML;
    assert.ok(/id="msSubmit"[^>]*disabled/.test(html), 'msSubmit disabled with empty selection');
    qs._pendingMultiSelect = [0];
    qs.renderQuestion();
    html = qs.quizContainer.innerHTML;
    assert.ok(!/id="msSubmit"[^>]*disabled/.test(html), 'msSubmit enabled once one selected');
    qs._pendingMultiSelect = [0, 2];
    qs.commitMultiSelect(0);
    assert.strictEqual(qs.score, 1);
    assert.ok(qs.quizContainer.innerHTML.includes('quiz-feedback show'), 'MS feedback must be visible');
});

// ---------------------------------------------------------------------------
// Option shuffling + selection integration
// ---------------------------------------------------------------------------
test('option shuffling: MC options are permuted, correct answer still scores, ordering untouched', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    const mc = {
        id: 'mc1', type: 'multiple-choice', question: 'Pick right:',
        options: [
            { text: 'A', isCorrect: true }, { text: 'B', isCorrect: false },
            { text: 'C', isCorrect: false }, { text: 'D', isCorrect: false }
        ],
        explanation: 'A.', concept: 'C'
    };
    const sourceSnapshot = JSON.stringify(mc);
    qs.startQuiz({ id: 'q', title: 'MC', passingScore: 70, questions: [mc] }, { rng: () => 0 });
    const rendered = qs.currentQuiz.questions[0];
    assert.notStrictEqual(rendered.options.map(o => o.text).join(''), 'ABCD', 'options should be shuffled');
    assert.strictEqual(JSON.stringify(mc), sourceSnapshot, 'source quiz data untouched');
    const correctIdx = rendered.options.findIndex(o => o.isCorrect);
    assert.strictEqual(rendered.options[correctIdx].text, 'A');
    qs.selectAnswer(0, correctIdx);
    assert.strictEqual(qs.score, 1);

    qs.startQuiz({ id: 'q2', title: 'Ord', passingScore: 70, questions: [ORDER_Q] }, { rng: () => 0 });
    assert.deepStrictEqual(qs.currentQuiz.questions[0].options.map(o => o.text),
        ['first', 'second', 'third', 'fourth'], 'ordering options keep authored order');

    qs.startQuiz({ id: 'q3', title: 'MC2', passingScore: 70, questions: [mc] }, { rng: () => 0, shuffle: false });
    assert.strictEqual(qs.currentQuiz.questions[0].options.map(o => o.text).join(''), 'ABCD');
});

test('difficulty-weighted sampling: startQuiz delegates to StudyTools.selectQuestions with rng', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    const ST = ctx.window.StudyTools;
    let called = false;
    const orig = ST.selectQuestions;
    ST.selectQuestions = function (pool, k, rng) { called = true; return orig(pool, k, rng); };
    const pool = [];
    for (let i = 0; i < 8; i++) {
        pool.push({ id: 'q' + i, difficulty: (i < 4 ? 1 : 5), question: 'Q' + i, options: [{ text: 'a', isCorrect: true }], explanation: 'e', concept: 'C' });
    }
    qs.startQuiz({ id: 'q', title: 'Pool', passingScore: 70, questions: pool }, { subsetSize: 3, rng: makeRng(5) });
    ST.selectQuestions = orig;
    assert.ok(called, 'startQuiz must use StudyTools.selectQuestions');
    assert.strictEqual(qs.currentQuiz.questions.length, 3);
});

// ---------------------------------------------------------------------------
// Validator: new question types
// ---------------------------------------------------------------------------
function validateOne(question) {
    const ctx = loadCourse();
    const data = {
        levels: {
            beginner: {
                lessons: {
                    l1: {
                        id: 'l1', number: 1, level: 'beginner', prerequisites: [], concepts: ['C'],
                        content: '<p>x</p>',
                        quiz: { passingScore: 70, questions: [question] }
                    }
                }
            }
        }
    };
    const res = ctx.window.validateCurriculum(data);
    return {
        errors: JSON.parse(JSON.stringify(res.errors)),
        warnings: JSON.parse(JSON.stringify(res.warnings))
    };
}

test('validator: code-reading requires non-empty code and exactly one correct option', () => {
    const good = {
        id: 'c1', type: 'code-reading', question: 'What prints?', code: 'print(1)',
        options: [{ text: '1', isCorrect: true }, { text: '2', isCorrect: false }],
        explanation: 'prints 1', concept: 'C'
    };
    assert.deepStrictEqual(validateOne(good).errors, []);
    const noCode = { ...good, code: '   ' };
    assert.ok(validateOne(noCode).errors.some(e => /code-reading/.test(e)), 'empty code must error');
    const twoCorrect = { ...good, options: [{ text: '1', isCorrect: true }, { text: '2', isCorrect: true }] };
    assert.ok(validateOne(twoCorrect).errors.some(e => /code-reading/.test(e)), 'two correct must error');
    const oneOption = { ...good, options: [{ text: '1', isCorrect: true }] };
    assert.ok(validateOne(oneOption).errors.some(e => /code-reading/.test(e)), 'single option must error');
});

test('validator: circuit-construction validates qubits 2..4 and target present', () => {
    const good = {
        id: 'cc1', type: 'circuit-construction', question: 'Build Bell', qubits: 2, target: 'bell',
        explanation: 'H then CNOT', concept: 'C'
    };
    assert.deepStrictEqual(validateOne(good).errors, []);
    for (const bad of [
        { ...good, qubits: 1 }, { ...good, qubits: 5 }, { ...good, qubits: 2.5 }, { ...good, qubits: '2' },
        { ...good, target: '' }, { ...good, target: undefined }
    ]) {
        assert.ok(validateOne(bad).errors.some(e => /circuit-construction/.test(e)), 'bad circuit question must error: ' + JSON.stringify(bad));
    }
});

test('validator: rejects unknown question types and invalid allowedGates', () => {
    const unknown = {
        id: 'u1', type: 'mystery-type', question: 'Q?',
        options: [{ text: 'a', isCorrect: true }, { text: 'b', isCorrect: false }],
        explanation: 'e', concept: 'C'
    };
    const r = validateOne(unknown);
    assert.ok(r.errors.some(e => /unknown type/.test(e)), 'unknown type must error: ' + JSON.stringify(r.errors));
    const goodCircuit = {
        id: 'cc2', type: 'circuit-construction', question: 'Build Bell', qubits: 2, target: 'bell',
        explanation: 'e', concept: 'C'
    };
    const badGates = { ...goodCircuit, allowedGates: ['H', 'RX'] };
    assert.ok(validateOne(badGates).errors.some(e => /allowedGates/.test(e)), 'RX in allowedGates must error');
});

test('validator: real curriculum stays 0 errors / 0 warnings', () => {
    const ctx = loadCourse();
    const res = evalJSON(ctx, 'validateCurriculum(COURSE_DATA)');
    assert.deepStrictEqual(res.errors, []);
    assert.deepStrictEqual(res.warnings, []);
});

// ---------------------------------------------------------------------------
// New question-type rendering + grading
// ---------------------------------------------------------------------------
test('code-reading: renders escaped code block with radio options and grades via selectAnswer', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    const q = {
        id: 'cr1', type: 'code-reading', question: 'What does this print?',
        code: 'print("<b>hi</b>")',
        options: [{ text: '&lt;b&gt;hi&lt;/b&gt;', isCorrect: true }, { text: 'error', isCorrect: false }],
        explanation: 'it prints the tags literally', concept: 'C'
    };
    qs.startQuiz({ id: 'q', title: 'Code', passingScore: 70, questions: [q] }, { shuffle: false });
    let html = qs.quizContainer.innerHTML;
    assert.ok(html.includes('quiz-code'), 'code block class missing');
    assert.ok(html.includes('print(&quot;&lt;b&gt;hi&lt;/b&gt;&quot;)') || html.includes('print("&lt;b&gt;hi&lt;/b&gt;")'), 'code should be HTML-escaped');
    assert.ok(!html.includes('print("<b>hi</b>")'), 'raw HTML in code must be escaped');
    assert.ok(/role="radio"/.test(html) && /tabindex="0"/.test(html));
    const idx = qs.currentQuiz.questions[0].options.findIndex(o => o.isCorrect);
    qs.selectAnswer(0, idx);
    assert.strictEqual(qs.score, 1);
    html = qs.quizContainer.innerHTML;
    assert.ok(/role="status"/.test(html) && /aria-live="polite"/.test(html), 'feedback must be a live region');
    assert.ok(html.includes('quiz-feedback show'), 'code-reading feedback must be visible');
});

test('circuit-construction: renders builder controls and grades by final statevector', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    const q = {
        id: 'cc1', type: 'circuit-construction', question: 'Build the Bell state.',
        qubits: 2, target: 'bell', explanation: 'Apply H to q0 then CNOT(0->1).', concept: 'Entanglement'
    };
    qs.startQuiz({ id: 'q', title: 'Circuit', passingScore: 70, questions: [q] }, { shuffle: false });
    const html = qs.quizContainer.innerHTML;
    for (const marker of ['id="circuitSubmit"', 'id="circuitClear"', 'data-circuit-gate="H"', 'data-circuit-gate="CNOT"']) {
        assert.ok(html.includes(marker), 'missing circuit builder marker: ' + marker);
    }
    assert.ok(/id="circuitSubmit"[^>]*disabled/.test(html), 'submit disabled with empty circuit');
    // Wrong circuit
    qs._pendingCircuit = [{ type: 'X', qubit: 0 }];
    qs.commitCircuit(0);
    assert.strictEqual(qs.score, 0);
    assert.strictEqual(qs.userAnswers[0].correct, false);
    // Fresh quiz, correct circuit
    qs.startQuiz({ id: 'q', title: 'Circuit', passingScore: 70, questions: [q] }, { shuffle: false });
    qs._pendingCircuit = [{ type: 'H', qubit: 0 }, { type: 'CNOT', control: 0, target: 1 }];
    qs.commitCircuit(0);
    assert.strictEqual(qs.score, 1);
    assert.strictEqual(qs.userAnswers[0].correct, true);
    assert.ok(qs.userAnswers[0].fidelity > 0.999);
    assert.ok(/role="status"/.test(qs.quizContainer.innerHTML));
    assert.ok(qs.quizContainer.innerHTML.includes('quiz-feedback show'), 'circuit feedback must be visible');
});

// ---------------------------------------------------------------------------
// A11y markup for MS / ordering / timer
// ---------------------------------------------------------------------------
test('multi-select and ordering options are keyboard-focusable with roles and aria-checked', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    const ms = {
        id: 'm1', type: 'multi-select', question: 'Pick:',
        options: [{ text: 'A', isCorrect: true }, { text: 'B', isCorrect: false }],
        explanation: 'A.', concept: 'C'
    };
    qs.startQuiz({ id: 'q', title: 'MS', passingScore: 70, questions: [ms], timeLimit: 0 }, { shuffle: false });
    qs.timeLimit = 300;
    qs.renderQuestion();
    let html = qs.quizContainer.innerHTML;
    assert.ok(/role="checkbox"/.test(html));
    assert.ok(/tabindex="0"/.test(html));
    assert.ok(/aria-checked="false"/.test(html));
    assert.ok(/role="timer"/.test(html), 'timer should have role=timer');
    qs._pendingMultiSelect = [0];
    qs.renderQuestion();
    html = qs.quizContainer.innerHTML;
    assert.ok(/aria-checked="true"/.test(html));

    qs.startQuiz({ id: 'q2', title: 'Ord', passingScore: 70, questions: [ORDER_Q] }, { shuffle: false });
    html = qs.quizContainer.innerHTML;
    assert.ok(/role="checkbox"/.test(html) && /tabindex="0"/.test(html), 'ordering options keyboard-focusable');
    qs._pendingOrder = [0, 1];
    qs.renderQuestion();
    html = qs.quizContainer.innerHTML;
    assert.ok(/aria-checked="true"/.test(html) && /aria-checked="false"/.test(html));
});

// ---------------------------------------------------------------------------
// Placement mode + review hook
// ---------------------------------------------------------------------------
test('placement mode tallies levelStats, renders recommendation, and calls course.applyPlacement', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    const course = courseStub();
    ctx.window.course = course;
    const pq = {
        id: 'placement', title: 'Placement Diagnostic', passingScore: 0, _placement: true,
        questions: [
            { id: 'p1', question: 'Beginner Q', _level: 'beginner', _lessonId: 'bm1', options: [{ text: 'right', isCorrect: true }, { text: 'wrong', isCorrect: false }], explanation: 'e', concept: 'CB' },
            { id: 'p2', question: 'Intermediate Q', _level: 'intermediate', _lessonId: 'im1', options: [{ text: 'right', isCorrect: true }, { text: 'wrong', isCorrect: false }], explanation: 'e', concept: 'CI' }
        ]
    };
    qs.startQuiz(pq, { shuffle: false });
    // startQuiz still shuffles question order; use each question's own _level.
    const bIdx = qs.currentQuiz.questions.findIndex(q => q._level === 'beginner');
    const iIdx = qs.currentQuiz.questions.findIndex(q => q._level === 'intermediate');
    const answer = (idx, correct) => {
        const q = qs.currentQuiz.questions[idx];
        const ci = q.options.findIndex(o => o.isCorrect);
        qs.selectAnswer(idx, correct ? ci : (ci === 0 ? 1 : 0));
    };
    qs.currentQuestionIndex = bIdx;
    answer(bIdx, true);
    qs.currentQuestionIndex = iIdx;
    answer(iIdx, false);
    qs.endQuiz();
    assert.ok(qs.levelStats && qs.levelStats.beginner.correct === 1 && qs.levelStats.intermediate.correct === 0);
    const html = qs.quizContainer.innerHTML;
    assert.ok(/intermediate/i.test(html), 'recommended level should appear in results');
    assert.ok(html.includes('data-action="apply-placement"'));
    assert.ok(!course.completed.length, 'placement must not mark lessons complete before apply');
    qs.applyPlacementFromResults('intermediate');
    assert.strictEqual(course.applied, 'intermediate');
    assert.strictEqual(course.recorded, null, 'placement must not record a lesson review/quiz outcome');

    // "Start from the beginning instead" navigates to the first lesson.
    qs.skipPlacement();
    assert.strictEqual(course.shownLesson, 'quantum_mechanics_intro');
});

test('normal quiz completion notifies course.recordReviewOutcome with weak + mastered concepts', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    const course = courseStub();
    ctx.window.course = course;
    const q = {
        id: 'x1', type: 'multiple-choice', question: 'Q',
        options: [{ text: 'right', isCorrect: true }, { text: 'wrong', isCorrect: false }],
        explanation: 'e', concept: 'ConceptA'
    };
    qs.startQuiz({ id: 'q', title: 'T', passingScore: 70, questions: [q], _lessonId: 'lesson_x' }, { shuffle: false });
    qs.selectAnswer(0, 1); // wrong -> weak
    qs.endQuiz();
    assert.ok(course.recorded, 'recordReviewOutcome should be called');
    assert.strictEqual(course.recorded.lessonId, 'lesson_x');
    assert.deepStrictEqual(Array.from(course.recorded.weakConcepts), ['ConceptA']);
    assert.ok(Array.isArray(course.recorded.masteredConcepts));
    assert.ok(Array.isArray(course.recorded.concepts) && course.recorded.concepts.includes('ConceptA'),
        'review hook must include all attempted concepts so middling results reschedule');
});

// ---------------------------------------------------------------------------
// New-type content questions (L6, L9, L10) + totals
// ---------------------------------------------------------------------------
function getLesson(ctx, id) {
    return evalJSON(ctx, `(function(){
        var found = null;
        ['beginner','intermediate','advanced','expert','phd'].forEach(function (k) {
            var lv = COURSE_DATA.levels[k];
            if (lv && lv.lessons && lv.lessons['${id}']) found = lv.lessons['${id}'];
        });
        return found ? { id: found.id, number: found.number, concepts: found.concepts, questions: found.quiz.questions } : null;
    })()`);
}

test('content: L6 includes a circuit-construction question targeting the Bell state', () => {
    const ctx = loadCourse();
    const l = getLesson(ctx, 'quantum_circuits');
    assert.ok(l, 'L6 missing');
    const qs = l.questions.filter(q => q.type === 'circuit-construction');
    assert.strictEqual(qs.length, 1, 'L6 should have one circuit-construction question');
    const q = qs[0];
    assert.strictEqual(q.qubits, 2);
    assert.strictEqual(q.target, 'bell');
    assert.ok(l.concepts.includes(q.concept), 'concept must be in lesson concepts');
    assert.ok(q.explanation && q.explanation.length > 15);
    assert.strictEqual(l.questions.filter(x => x.id === q.id).length, 1, 'duplicate question id');
});

test('content: L9 and L10 each include a code-reading question with accurate snippets', () => {
    const ctx = loadCourse();
    const qiskit = getLesson(ctx, 'practical_qiskit');
    const cirq = getLesson(ctx, 'practical_cirq');
    for (const [lesson, name] of [[qiskit, 'L9'], [cirq, 'L10']]) {
        const qs = lesson.questions.filter(q => q.type === 'code-reading');
        assert.strictEqual(qs.length, 1, name + ' should have one code-reading question');
        const q = qs[0];
        assert.ok(typeof q.code === 'string' && q.code.trim().length > 20, name + ' code snippet missing');
        assert.strictEqual(q.options.filter(o => o.isCorrect).length, 1, name + ' needs exactly one correct option');
        assert.ok(lesson.concepts.includes(q.concept), name + ' concept must be in lesson concepts');
        assert.ok(q.explanation && q.explanation.length > 15);
    }
    assert.ok(qiskit.questions.find(q => q.type === 'code-reading').code.includes('StatevectorSampler'));
    assert.ok(cirq.questions.find(q => q.type === 'code-reading').code.includes('cirq.Simulator'));
});

test('content: total quiz question count is 293 after adding the Phase 4 items', () => {
    const ctx = loadCourse();
    const total = evalJSON(ctx, `(function(){
        var n = 0;
        Object.values(COURSE_DATA.levels).forEach(function (lv) {
            Object.values(lv.lessons || {}).forEach(function (l) { n += l.quiz.questions.length; });
        });
        return n;
    })()`);
    assert.strictEqual(total, 293);
});


test('code-reading: keyboard dispatch (_dispatchOptionClick) selects the focused option', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    const q = {
        id: 'ck', type: 'code-reading', question: 'out?', code: 'print(2)',
        options: [{ text: '2', isCorrect: true }, { text: '3', isCorrect: false }],
        explanation: 'prints 2', concept: 'C'
    };
    qs.startQuiz({ id: 'q', title: 'Code', passingScore: 70, questions: [q] }, { shuffle: false });
    const idx = qs.currentQuiz.questions[0].options.findIndex(o => o.isCorrect);
    qs._dispatchOptionClick(0, idx);
    assert.strictEqual(qs.score, 1, 'keyboard dispatch must select code-reading options');
    assert.strictEqual(qs.userAnswers[0], idx);
});

test('a11y: focus is restored to the equivalent option after re-render', () => {
    const ctx = quizCtx();
    const qs = freshQuiz(ctx);
    const ms = {
        id: 'm1', type: 'multi-select', question: 'Pick:',
        options: [{ text: 'A', isCorrect: true }, { text: 'B', isCorrect: false }],
        explanation: 'A.', concept: 'C'
    };
    qs.startQuiz({ id: 'q', title: 'MS', passingScore: 70, questions: [ms] }, { shuffle: false });
    let focused = 0;
    const target = { focus() { focused++; } };
    qs.quizContainer.contains = () => true;
    qs.quizContainer.querySelector = () => target;
    ctx.document.activeElement = {
        getAttribute(name) {
            if (name === 'data-index') return '0';
            if (name === 'data-question') return '0';
            return null;
        },
        id: ''
    };
    qs._pendingMultiSelect = [0];
    qs.renderQuestion();
    assert.strictEqual(focused, 1, 'renderQuestion should restore focus to the option after re-render');
});
