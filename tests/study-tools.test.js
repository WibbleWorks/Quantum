'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadScripts } = require('./helpers/load-course');

function toolsCtx() {
    return loadScripts(['quantum-sim.js', 'study-tools.js']);
}

// Small deterministic PRNG (mulberry32-style) so distribution tests are stable.
function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function plain(x) { return JSON.parse(JSON.stringify(x)); }

const ORDER_Q = {
    options: [
        { text: 'a', order: 2 },
        { text: 'b', order: 0 },
        { text: 'c', order: 3 },
        { text: 'd', order: 1 }
    ]
};

// ---------------------------------------------------------------------------
// Ordering partial credit
// ---------------------------------------------------------------------------
test('gradeOrdering: full correct order gives credit 1; position swaps earn partial credit', () => {
    const ctx = toolsCtx();
    const ST = ctx.window.StudyTools;
    // order: option 1 (order 0), option 3 (order 1), option 0 (order 2), option 2 (order 3)
    const correct = plain(ST.gradeOrdering(ORDER_Q, [1, 3, 0, 2]));
    assert.strictEqual(correct.correct, true);
    assert.strictEqual(correct.credit, 1);
    assert.strictEqual(correct.positionsCorrect, 4);

    // swap the last two: positions 0,1 correct -> 2/4 = 0.5
    const half = plain(ST.gradeOrdering(ORDER_Q, [1, 3, 2, 0]));
    assert.strictEqual(half.correct, false);
    assert.strictEqual(half.positionsCorrect, 2);
    assert.strictEqual(half.credit, 0.5);

    // incomplete / duplicate submissions earn no credit
    assert.strictEqual(plain(ST.gradeOrdering(ORDER_Q, [1, 3])).credit, 0);
    assert.strictEqual(plain(ST.gradeOrdering(ORDER_Q, [1, 1, 0, 2])).credit, 0);
    assert.strictEqual(plain(ST.gradeOrdering(ORDER_Q, [])).credit, 0);
});

// ---------------------------------------------------------------------------
// Difficulty-weighted selection
// ---------------------------------------------------------------------------
test('selectQuestions: returns k unique questions, never mutates pool, handles small pools', () => {
    const ctx = toolsCtx();
    const ST = ctx.window.StudyTools;
    const pool = [];
    for (let i = 0; i < 12; i++) pool.push({ id: 'q' + i, difficulty: (i % 5) + 1 });
    const before = JSON.stringify(pool);
    const picked = plain(ST.selectQuestions(pool, 6, makeRng(42)));
    assert.strictEqual(picked.length, 6);
    assert.strictEqual(new Set(picked.map(q => q.id)).size, 6);
    assert.strictEqual(JSON.stringify(pool), before, 'pool must not be mutated');

    const all = plain(ST.selectQuestions(pool.slice(0, 3), 6, makeRng(1)));
    assert.strictEqual(all.length, 3);
    assert.strictEqual(new Set(all.map(q => q.id)).size, 3);
});

test('selectQuestions: harder questions are weighted more heavily than easy ones', () => {
    const ctx = toolsCtx();
    const ST = ctx.window.StudyTools;
    const pool = [];
    for (let i = 0; i < 4; i++) pool.push({ id: 'easy' + i, difficulty: 1 });
    for (let i = 0; i < 4; i++) pool.push({ id: 'hard' + i, difficulty: 5 });
    const rng = makeRng(12345);
    let hardCount = 0;
    const N = 400;
    for (let t = 0; t < N; t++) {
        const picked = ST.selectQuestions(pool, 1, rng);
        if (picked[0].id.indexOf('hard') === 0) hardCount++;
    }
    // Expected hard-rate = 4*1.5 / (4*1.5 + 4*1) = 0.6; generous bounds keep it stable.
    assert.ok(hardCount > 200 && hardCount < 290, 'hard picks=' + hardCount + '/' + N);
});

// ---------------------------------------------------------------------------
// Option shuffling
// ---------------------------------------------------------------------------
test('shuffleQuestionOptions: permutes MC options without mutating input; ordering untouched', () => {
    const ctx = toolsCtx();
    const ST = ctx.window.StudyTools;
    const mc = {
        id: 'mc1', type: 'multiple-choice', question: '?',
        options: [
            { text: 'A', isCorrect: true },
            { text: 'B', isCorrect: false },
            { text: 'C', isCorrect: false },
            { text: 'D', isCorrect: false }
        ]
    };
    const snapshot = JSON.stringify(mc);
    let moved = false;
    for (let seed = 1; seed < 20 && !moved; seed++) {
        const out = plain(ST.shuffleQuestionOptions(mc, makeRng(seed)));
        assert.strictEqual(JSON.stringify(mc), snapshot, 'input must not mutate');
        assert.strictEqual(out.options.length, 4);
        const byText = {};
        out.options.forEach(o => { byText[o.text] = o.isCorrect; });
        assert.deepStrictEqual(byText, { A: true, B: false, C: false, D: false });
        if (out.options.map(o => o.text).join('') !== 'ABCD') moved = true;
    }
    assert.ok(moved, 'shuffle should change option order for at least one seed');

    const ordering = {
        id: 'ord1', type: 'ordering', question: 'order',
        options: [
            { text: 'first', order: 0 }, { text: 'second', order: 1 }
        ]
    };
    const outOrd = plain(ST.shuffleQuestionOptions(ordering, makeRng(3)));
    assert.deepStrictEqual(outOrd.options.map(o => o.text), ['first', 'second']);

    const codeQ = { id: 'c1', type: 'code-reading', code: 'print(1)', question: 'out?', options: [{ text: '1', isCorrect: true }, { text: '2', isCorrect: false }] };
    const outCode = plain(ST.shuffleQuestionOptions(codeQ, makeRng(7)));
    assert.strictEqual(outCode.code, 'print(1)');
    assert.strictEqual(outCode.options.length, 2);
});

// ---------------------------------------------------------------------------
// Spaced repetition (SM-2-lite: 1/3/7 days)
// ---------------------------------------------------------------------------
const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 11, 27, 12, 0, 0);

test('spaced repetition: weak concepts schedule 1/3/7-day reviews and graduate', () => {
    const ctx = toolsCtx();
    const ST = ctx.window.StudyTools;
    assert.deepStrictEqual(plain(ST.REVIEW_INTERVALS_DAYS), [1, 3, 7]);

    const empty = {};
    const s1 = plain(ST.recordQuizOutcome(empty, { lessonId: 'l1', weakConcepts: ['A'], masteredConcepts: [] }, T0));
    assert.deepStrictEqual(Object.keys(empty), [], 'original schedule must not mutate');
    assert.strictEqual(s1.A.lessonId, 'l1');
    assert.strictEqual(s1.A.step, 0);
    assert.strictEqual(s1.A.due, T0 + 1 * DAY);

    // not due yet
    assert.strictEqual(ST.getDueReviews(s1, T0 + 3 * 60 * 60 * 1000).length, 0);
    // due at 1 day
    const due = plain(ST.getDueReviews(s1, T0 + 1 * DAY));
    assert.strictEqual(due.length, 1);
    assert.strictEqual(due[0].concept, 'A');
    assert.strictEqual(due[0].intervalDays, 1);

    // remember at due -> 3 days, then 7 days, then graduated (removed)
    const next = T0 + 1 * DAY;
    const s2 = plain(ST.completeReview(s1, 'A', true, next));
    assert.strictEqual(s2.A.step, 1);
    assert.strictEqual(s2.A.due, next + 3 * DAY);
    const s3 = plain(ST.completeReview(s2, 'A', true, next + 3 * DAY));
    assert.strictEqual(s3.A.step, 2);
    assert.strictEqual(s3.A.due, next + 3 * DAY + 7 * DAY);
    const s4 = plain(ST.completeReview(s3, 'A', true, next + 3 * DAY + 7 * DAY));
    assert.strictEqual(s4.A, undefined, 'graduated concept removed');

    // forgetting resets to 1-day interval from now
    const forgot = plain(ST.completeReview(s2, 'A', false, next + 5 * DAY));
    assert.strictEqual(forgot.A.step, 0);
    assert.strictEqual(forgot.A.due, next + 5 * DAY + 1 * DAY);
});

test('spaced repetition: mastered due concept advances; non-due or fresh mastered untouched; weak resets', () => {
    const ctx = toolsCtx();
    const ST = ctx.window.StudyTools;
    const s1 = plain(ST.recordQuizOutcome({}, { lessonId: 'l1', weakConcepts: ['A'], masteredConcepts: [] }, T0));
    // Due concept mastered in a later attempt -> advance
    const advanced = plain(ST.recordQuizOutcome(s1, { lessonId: 'l1', weakConcepts: [], masteredConcepts: ['A'] }, T0 + 2 * DAY));
    assert.strictEqual(advanced.A.step, 1);
    assert.strictEqual(advanced.A.due, T0 + 2 * DAY + 3 * DAY);
    // Non-due concept mastered -> unchanged due/step
    const untouched = plain(ST.recordQuizOutcome(advanced, { lessonId: 'l1', weakConcepts: [], masteredConcepts: ['A'] }, T0 + 2 * DAY + DAY));
    assert.strictEqual(untouched.A.step, 1);
    assert.strictEqual(untouched.A.due, advanced.A.due);
    // Weak again -> reset to 1 day from now
    const reset = plain(ST.recordQuizOutcome(advanced, { lessonId: 'l1', weakConcepts: ['A'], masteredConcepts: [] }, T0 + 2 * DAY + DAY));
    assert.strictEqual(reset.A.step, 0);
    assert.strictEqual(reset.A.due, T0 + 2 * DAY + DAY + DAY);
    // Fresh concept mastered with no schedule -> not added
    const fresh = plain(ST.recordQuizOutcome({}, { lessonId: 'l1', weakConcepts: [], masteredConcepts: ['NEW'] }, T0));
    assert.deepStrictEqual(fresh, {});

    // Middling result (60-84%: neither weak nor mastered) on a due review
    // counts as reviewed-not-mastered: same step, rescheduled from now.
    const middling = plain(ST.recordQuizOutcome(s1, {
        lessonId: 'l1', weakConcepts: [], masteredConcepts: [], concepts: ['A']
    }, T0 + 1 * DAY));
    assert.strictEqual(middling.A.step, 0);
    assert.strictEqual(middling.A.due, T0 + 2 * DAY, 'due entry should reschedule instead of staying permanently due');
    assert.strictEqual(middling.A.lastReviewed, T0 + 1 * DAY);
    assert.strictEqual(ST.getDueReviews(middling, T0 + 1 * DAY + 12 * 60 * 60 * 1000).length, 0);
});

test('getDueReviews sorts by due date then concept name', () => {
    const ctx = toolsCtx();
    const ST = ctx.window.StudyTools;
    let s = plain(ST.recordQuizOutcome({}, { lessonId: 'l1', weakConcepts: ['B', 'A'], masteredConcepts: [] }, T0));
    // schedule C due later via record then manually? schedule C with different lesson at T0 - 2d
    s = plain(ST.recordQuizOutcome(s, { lessonId: 'l2', weakConcepts: ['C'], masteredConcepts: [] }, T0 - 2 * DAY));
    const due = plain(ST.getDueReviews(s, T0 + 1 * DAY));
    // C due T0-2d+1d = T0-1d (earliest); A and B both T0+1d sorted alphabetically
    assert.deepStrictEqual(due.map(d => d.concept), ['C', 'A', 'B']);
});

// ---------------------------------------------------------------------------
// Audience tracks + math depth
// ---------------------------------------------------------------------------
test('tracks: normalize defaults and resolve showMath defaults + overrides', () => {
    const ctx = toolsCtx();
    const ST = ctx.window.StudyTools;
    assert.strictEqual(ST.normalizeTrack('executive'), 'executive');
    assert.strictEqual(ST.normalizeTrack('cs'), 'cs');
    assert.strictEqual(ST.normalizeTrack('physics'), 'physics');
    assert.strictEqual(ST.normalizeTrack('bogus'), 'physics');
    assert.strictEqual(ST.normalizeTrack(undefined), 'physics');

    assert.strictEqual(plain(ST.resolveTrackSettings('executive')).showMath, false);
    assert.strictEqual(plain(ST.resolveTrackSettings('physics')).showMath, true);
    assert.strictEqual(plain(ST.resolveTrackSettings('cs')).showMath, true);
    assert.strictEqual(plain(ST.resolveTrackSettings('physics', false)).showMath, false);
    assert.strictEqual(plain(ST.resolveTrackSettings('executive', true)).showMath, true);
    assert.ok(ST.TRACKS.executive.label && ST.TRACKS.physics.label && ST.TRACKS.cs.label);
});

// ---------------------------------------------------------------------------
// Placement diagnostic
// ---------------------------------------------------------------------------
function placementCourse() {
    const levels = {};
    const order = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];
    order.forEach((lk, i) => {
        const lessons = {};
        for (let l = 0; l < 2; l++) {
            const id = lk + '_' + l;
            lessons[id] = {
                id, number: i * 2 + l + 1, title: lk + ' lesson ' + l,
                concepts: ['Concept' + i],
                prerequisites: [],
                quiz: {
                    id: id + '_quiz', passingScore: 70,
                    questions: [0, 1, 2].map(q => ({
                        id: id + '_q' + q, question: 'Q' + id + q + '?', difficulty: 1 + ((q + l) % 5),
                        options: [{ text: 'right', isCorrect: true }, { text: 'wrong', isCorrect: false }],
                        explanation: 'because', concept: 'Concept' + i
                    }))
                }
            };
        }
        levels[lk] = { name: lk, lessons };
    });
    return { levels };
}

test('buildPlacementQuiz: 10 questions (2 per level), level-stamped clones, no mutation', () => {
    const ctx = toolsCtx();
    const ST = ctx.window.StudyTools;
    const data = placementCourse();
    const snapshot = JSON.stringify(data);
    const quiz = plain(ST.buildPlacementQuiz(data, makeRng(9)));
    assert.strictEqual(quiz._placement, true);
    assert.strictEqual(quiz.id, 'placement');
    assert.strictEqual(quiz.questions.length, 10);
    const counts = {};
    quiz.questions.forEach(q => {
        counts[q._level] = (counts[q._level] || 0) + 1;
        assert.ok(q._lessonId, 'question should carry _lessonId');
        assert.ok(q.question && Array.isArray(q.options));
    });
    assert.deepStrictEqual(counts, { beginner: 2, intermediate: 2, advanced: 2, expert: 2, phd: 2 });
    assert.strictEqual(new Set(quiz.questions.map(q => q.id)).size, 10);
    assert.strictEqual(JSON.stringify(data), snapshot, 'course data must not be mutated');
});

test('recommendPlacement: first level below 60% is recommended; all strong -> phd; empty -> beginner', () => {
    const ctx = toolsCtx();
    const ST = ctx.window.StudyTools;
    const stats = {
        beginner: { correct: 2, total: 2 },
        intermediate: { correct: 0, total: 2 },
        advanced: { correct: 2, total: 2 },
        expert: { correct: 2, total: 2 },
        phd: { correct: 1, total: 2 }
    };
    const r = plain(ST.recommendPlacement(stats));
    assert.strictEqual(r.recommendedLevel, 'intermediate');
    assert.strictEqual(r.scores.beginner, 100);
    assert.strictEqual(r.scores.intermediate, 0);

    const allStrong = {};
    ['beginner', 'intermediate', 'advanced', 'expert', 'phd'].forEach(l => { allStrong[l] = { correct: 2, total: 2 }; });
    assert.strictEqual(plain(ST.recommendPlacement(allStrong)).recommendedLevel, 'phd');
    assert.strictEqual(plain(ST.recommendPlacement({})).recommendedLevel, 'beginner');

    // Partial results (e.g. timer expiry) must NOT jump to phd: the first
    // unassessed level is the recommendation.
    const partial = plain(ST.recommendPlacement({ beginner: { correct: 1, total: 1 } }));
    assert.strictEqual(partial.recommendedLevel, 'intermediate', 'partial results should recommend first unassessed level');
    const twoLevels = plain(ST.recommendPlacement({
        beginner: { correct: 2, total: 2 }, intermediate: { correct: 2, total: 2 }
    }));
    assert.strictEqual(twoLevels.recommendedLevel, 'advanced');
});

// ---------------------------------------------------------------------------
// Certificates
// ---------------------------------------------------------------------------
test('certificates: earned per fully completed level plus overall; deterministic verifiable code', () => {
    const ctx = toolsCtx();
    const ST = ctx.window.StudyTools;
    const data = placementCourse(); // 2 lessons per level, 5 levels = 10 lessons
    const progressPartial = { completedLessons: ['beginner_0', 'beginner_1'] };
    const earnedPartial = plain(ST.computeEarnedCertificates(progressPartial, data));
    assert.strictEqual(earnedPartial.length, 1);
    assert.strictEqual(earnedPartial[0].levelKey, 'beginner');
    assert.strictEqual(earnedPartial[0].lessonCount, 2);

    const allIds = [];
    Object.values(data.levels).forEach(lv => Object.keys(lv.lessons).forEach(id => allIds.push(id)));
    const earnedAll = plain(ST.computeEarnedCertificates({ completedLessons: allIds }, data));
    const scopes = earnedAll.map(c => c.levelKey);
    assert.ok(scopes.includes('beginner') && scopes.includes('phd'), 'per-level certificates expected');
    assert.ok(earnedAll.some(c => c.levelKey === 'all'), 'overall certificate expected when all lessons complete');

    const payload = { name: 'Ada Lovelace', levelKey: 'beginner', date: '2026-12-27', lessonCount: 2 };
    const code = ST.certificateCode(payload);
    assert.ok(/^QC-[A-Z0-9-]+$/.test(code), 'code format: ' + code);
    assert.strictEqual(ST.certificateCode(payload), code, 'deterministic');
    assert.strictEqual(ST.verifyCertificate(payload, code), true);
    assert.strictEqual(ST.verifyCertificate({ ...payload, name: 'Grace Hopper' }, code), false);
    assert.strictEqual(ST.verifyCertificate({ ...payload, date: '2026-12-28' }, code), false);
    assert.strictEqual(ST.verifyCertificate({ ...payload, levelKey: 'phd' }, code), false);
    assert.strictEqual(ST.verifyCertificate({ ...payload, lessonCount: 3 }, code), false);

    // Placement-skipped lessons unlock levels but must not earn certificates.
    const skippedProgress = {
        completedLessons: allIds.slice(),
        placementSkipped: ['beginner_0', 'beginner_1']
    };
    const earnedSkipped = plain(ST.computeEarnedCertificates(skippedProgress, data));
    const skippedScopes = earnedSkipped.map(c => c.levelKey);
    assert.ok(!skippedScopes.includes('beginner'), 'skipped level must not earn a certificate');
    assert.ok(!skippedScopes.includes('all'), 'overall certificate requires every level credited');
    assert.ok(skippedScopes.includes('intermediate'), 'non-skipped level still earns its certificate');
});

// ---------------------------------------------------------------------------
// Circuit evolution + grading (via QS)
// ---------------------------------------------------------------------------
test('QS circuit grading: Bell / flip / plus / GHZ targets and fidelity phase-invariance', () => {
    const ctx = toolsCtx();
    const QS = ctx.window.QS;
    const ST = ctx.window.StudyTools;

    const bellGates = [{ type: 'H', qubit: 0 }, { type: 'CNOT', control: 0, target: 1 }];
    const bellSv = QS.evolveCircuit(2, bellGates);
    assert.ok(Math.abs(QS.circuitFidelity(2, bellGates, 'bell') - 1) < 1e-9);
    // global phase should not matter
    const negBell = bellSv.map(a => ({ re: -a.re, im: -a.im }));
    assert.ok(Math.abs(QS.fidelity(negBell, bellSv) - 1) < 1e-9);
    // orthogonal state has zero fidelity
    const flip = QS.evolveCircuit(2, [{ type: 'X', qubit: 0 }]);
    assert.ok(Math.abs(QS.fidelity(flip, bellSv)) < 1e-9);

    assert.ok(Math.abs(QS.circuitFidelity(2, [{ type: 'X', qubit: 0 }], 'flip0') - 1) < 1e-9);
    assert.ok(Math.abs(QS.circuitFidelity(2, [{ type: 'H', qubit: 0 }], 'plus0') - 1) < 1e-9);
    const ghz = [
        { type: 'H', qubit: 0 }, { type: 'CNOT', control: 0, target: 1 }, { type: 'CNOT', control: 1, target: 2 }
    ];
    assert.ok(Math.abs(QS.circuitFidelity(3, ghz, 'ghz') - 1) < 1e-9);
    assert.strictEqual(QS.circuitFidelity(2, bellGates, 'nope'), null);

    if (ST && typeof ST.gradeCircuit === 'function') {
        const g = plain(ST.gradeCircuit(2, bellGates, 'bell'));
        assert.strictEqual(g.correct, true);
        assert.ok(g.fidelity > 0.999);
        const bad = plain(ST.gradeCircuit(2, [{ type: 'X', qubit: 0 }], 'bell'));
        assert.strictEqual(bad.correct, false);
        assert.ok(bad.fidelity < 0.5);
        // Odd/invalid gate types fail gracefully rather than throwing.
        const weird = plain(ST.gradeCircuit(2, [{ type: 'NOT_A_GATE', qubit: 0 }], 'bell'));
        assert.strictEqual(weird.correct, false);
    }
});
