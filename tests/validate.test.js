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
                                orders: opts.map(function (o) { return o.order; }),
                                code: q.code || null,
                                qubits: q.qubits,
                                target: q.target || null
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

test('curriculum: 29 lessons numbered 1..29 contiguously, unique ids', () => {
    const ctx = loadCourse();
    const lessons = dumpLessons(ctx);
    assert.strictEqual(lessons.length, 29);
    const numbers = lessons.map(l => l.number).sort((a, b) => a - b);
    assert.deepStrictEqual(numbers, Array.from({ length: 29 }, (_, i) => i + 1));
    const ids = new Set(lessons.map(l => l.id));
    assert.strictEqual(ids.size, 29, 'duplicate lesson ids');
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
            if (q.type !== 'circuit-construction') {
                assert.ok(q.optCount >= 2, `${l.id}: question with <2 options`);
            }
            assert.ok(q.concept && l.concepts.includes(q.concept),
                `${l.id}: concept "${q.concept}" not in lesson concepts`);
            if (q.id) {
                assert.ok(!qIds.has(q.id), `${l.id}: duplicate question id ${q.id}`);
                qIds.add(q.id);
            }
            if (q.type === 'multiple-choice') {
                assert.strictEqual(q.correctCount, 1, `${l.id}: MC must have exactly 1 correct`);
            } else if (q.type === 'code-reading') {
                assert.ok(q.code && q.code.trim(), `${l.id}: code-reading needs code`);
                assert.strictEqual(q.correctCount, 1, `${l.id}: code-reading must have exactly 1 correct`);
            } else if (q.type === 'circuit-construction') {
                assert.ok(Number.isInteger(q.qubits) && q.qubits >= 2 && q.qubits <= 4, `${l.id}: circuit qubits invalid`);
                assert.ok(q.target, `${l.id}: circuit target missing`);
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

test('L6 circuit diagram renders on three aligned lines', () => {
    const ctx = loadCourse();
    const html = evalJSON(ctx, 'COURSE_DATA.levels.intermediate.lessons.quantum_circuits.content');
    const m = html.match(/<pre[^>]*>([\s\S]*?)<\/pre>/);
    assert.ok(m, 'quantum_circuits content has no <pre> block');
    const lines = m[1].split('\n');
    assert.strictEqual(lines.length, 3, 'diagram must render on 3 lines, got: ' + JSON.stringify(m[1]));
    const ctrl = lines[0].indexOf('\u2022');
    const bar = lines[1].indexOf('\u2502');
    const tgt = lines[2].indexOf('\u2295');
    assert.ok(ctrl > 0 && ctrl === bar && bar === tgt,
        `control/bar/target columns misaligned: ${ctrl}/${bar}/${tgt}`);
});

test('every animation.type in COURSE_DATA is routed in quantum-animations.js', () => {
    const ctx = loadCourse();
    const src = fs.readFileSync(path.join(COURSE_DIR, 'quantum-animations.js'), 'utf8');
    const types = evalJSON(ctx, `(function () {
        var m = {};
        ['beginner', 'intermediate', 'advanced', 'expert', 'phd'].forEach(function (k) {
            var lv = COURSE_DATA.levels[k];
            if (!lv || !lv.lessons) return;
            Object.keys(lv.lessons).forEach(function (id) {
                var a = lv.lessons[id].animation;
                if (a && a.type) m[a.type] = true;
            });
        });
        return Object.keys(m);
    })()`);
    const missing = types.filter(t => !src.includes("case '" + t + "':"));
    assert.deepStrictEqual(missing, [], 'unrouted animation types: ' + missing.join(', '));
});

test('no exact duplicate question stems within a lesson', () => {
    const ctx = loadCourse();
    for (const l of dumpLessons(ctx)) {
        const stems = evalJSON(ctx, `(function(){ var l = null; ['beginner','intermediate','advanced','expert','phd'].forEach(function(k){ var lv = COURSE_DATA.levels[k]; if (lv && lv.lessons['${l.id}']) l = lv.lessons['${l.id}']; }); return l.quiz.questions.map(function(q){ return q.question.replace(/\\s+/g,' ').trim().toLowerCase(); }); })()`);
        const dup = stems.filter((q, i) => stems.indexOf(q) !== i);
        assert.deepStrictEqual(dup, [], l.id + ' duplicate question stems: ' + dup.join(' | '));
    }
});

test('L23 BQP-vs-NP prose is consistent with the quiz (no "equivalently BQP subset NP")', () => {
    const ctx = loadCourse();
    const html = evalJSON(ctx, 'COURSE_DATA.levels.phd.lessons.quantum_complexity.content');
    assert.ok(!/is BQP \\u2286 NP\? Equivalently, can every efficiently verifiable/.test(html), 'wrong equivalence in L23 prose');
});

test('passing scores follow the AUTHORING_GUIDE per-level map', () => {
    const ctx = loadCourse();
    const expected = { beginner: 70, intermediate: 75, advanced: 80, expert: 85, phd: 90 };
    const mismatches = [];
    for (const l of dumpLessons(ctx)) {
        if (l.quiz.passingScore !== expected[l.level]) {
            mismatches.push(`${l.id} (${l.level}): ${l.quiz.passingScore} != ${expected[l.level]}`);
        }
    }
    assert.deepStrictEqual(mismatches, [], mismatches.join('\n'));
});

// ---- Validator self-tests on synthetic broken data ----
// Loading course-data.js + core-curriculum.js registers validateCurriculum;
// we then call it against a synthetic COURSE_DATA-shaped object (__d).

function validateSynthetic(data) {
    const ctx = loadScripts(['course-data.js', 'course-registry.js', 'core-curriculum.js']);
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
