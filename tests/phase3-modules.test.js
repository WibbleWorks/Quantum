'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadCourse, evalJSON } = require('./helpers/load-course');

function lessonData(ctx, id) {
    return evalJSON(ctx, `(function () {
        var found = null;
        ['beginner','intermediate','advanced','expert','phd'].forEach(function (k) {
            var lv = COURSE_DATA.levels[k];
            if (lv && lv.lessons && lv.lessons['${id}']) found = { level: k, l: lv.lessons['${id}'] };
        });
        return found ? { level: found.level, id: found.l.id, number: found.l.number, title: found.l.title, prerequisites: found.l.prerequisites, passingScore: found.l.quiz.passingScore, questions: found.l.quiz.questions, concepts: found.l.concepts, content: found.l.content, lastReviewed: found.l.lastReviewed, sources: found.l.sources } : null;
    })()`);
}

function assertLessonBasics(l, expected) {
    assert.ok(l, expected.id + ' missing');
    assert.strictEqual(l.id, expected.id);
    assert.strictEqual(l.number, expected.number);
    assert.strictEqual(l.level, expected.level || 'expert');
    assert.deepStrictEqual(l.prerequisites, expected.prereq);
    assert.strictEqual(l.passingScore, 85);
    assert.ok(Array.isArray(l.questions) && l.questions.length >= 10, 'need >=10 questions');
    assert.ok(l.questions.some(q => q.type === 'multi-select'), 'need a multi-select question');
    assert.ok(l.questions.some(q => q.type === 'ordering'), 'need an ordering question');
    for (const q of l.questions) {
        assert.ok(q.concept && l.concepts.includes(q.concept), `concept "${q.concept}" not in concepts`);
        assert.ok(q.explanation && q.explanation.length > 15, `question ${q.id} lacks explanation`);
        if ((q.type || 'multiple-choice') === 'multiple-choice') {
            assert.strictEqual(q.options.filter(o => o.isCorrect).length, 1, `MC ${q.id} must have one correct`);
        }
    }
    for (const marker of ["What you'll build", "Let's compute", 'Common misconception', 'Why this matters']) {
        assert.ok(l.content.includes(marker), `${expected.id} missing content marker ${marker}`);
    }
    assert.strictEqual(l.lastReviewed, '2026-12');
    assert.ok(Array.isArray(l.sources) && l.sources.length >= 3, 'need >=3 sources');
    return l;
}

test('M1 Fault Tolerance & Magic States (L27): structure, content, calculator helper', () => {
    const ctx = loadCourse();
    const l = assertLessonBasics(lessonData(ctx, 'fault_tolerance_magic_states'), {
        id: 'fault_tolerance_magic_states', number: 27, prereq: ['quantum_error_correction']
    });
    for (const term of ['magic state', 'cultivation', 'distillation', 'lattice surgery', 'real-time decoding',
        'Gidney', 'Starling', 'Apollo', 'Sol', 'IonQ', 'DARPA', '99.99%', '1,600']) {
        assert.ok(l.content.includes(term), 'M1 missing term: ' + term);
    }
    for (const id of ['magicLQ', 'magicT', 'magicYield', 'magicBudgetResult']) {
        assert.ok(l.content.includes('id="' + id + '"'), 'M1 missing calculator DOM id ' + id);
    }
    const budget = ctx.window.computeMagicBudget(100, 1000, 8);
    assert.strictEqual(budget.totalT, 100000);
    assert.strictEqual(budget.attempts, 1250000);
    assert.ok(budget.factorySecondsAt1PerMicrosecond > 0);
});

test('M2 PQC & Migration Playbook (L28): structure, content, scenario quiz', () => {
    const ctx = loadCourse();
    const l = assertLessonBasics(lessonData(ctx, 'pqc_migration'), {
        id: 'pqc_migration', number: 28, prereq: ['shors_algorithm']
    });
    for (const term of ['Harvest-Now-Decrypt-Later', 'Mosca', 'FIPS 203', 'FIPS 204', 'FIPS 205', 'HQC',
        'CNSA 2.0', 'EO 14412', 'OMB M-26-15', '2030', '2031', '2035', 'Anthropic', 'Lean 4',
        'Cloudflare', 'cryptographic agility']) {
        assert.ok(l.content.includes(term), 'M2 missing term: ' + term);
    }
    assert.ok(l.questions.some(q => /medical records|records|your org/i.test(q.question)),
        'M2 should include at least one scenario-based question');
});

test('M3 Reading Quantum Claims Critically (L29): structure, ledger content, autopsy quiz', () => {
    const ctx = loadCourse();
    const l = assertLessonBasics(lessonData(ctx, 'reading_quantum_claims'), {
        id: 'reading_quantum_claims', number: 29, prereq: ['quantum_algorithms_1']
    });
    for (const term of ['Sycamore', 'Jiuzhang', 'Quantum Echoes', 'OTOC', 'verifiable', 'supremacy',
        'physical', 'logical', 'QML', '13,000', 'falsif', 'ledger']) {
        assert.ok(l.content.includes(term), 'M3 missing term: ' + term);
    }
});

test('M7 Capstone Tier 1: page, verified noisy-Bell sample, nav + README links', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const root = path.join(__dirname, '..');
    const html = fs.readFileSync(path.join(root, 'quantum-course', 'capstone.html'), 'utf8');
    for (const marker of ['Capstone Project Track', 'Tier 1', 'Bell', 'StatevectorSampler', 'AerSimulator',
        'NoiseModel', 'depolarizing_error', 'Rubric', 'Deliverables', 'Self-check', 'styles.css']) {
        assert.ok(html.includes(marker), 'capstone.html missing: ' + marker);
    }
    const main = fs.readFileSync(path.join(root, 'quantum-course', 'main.js'), 'utf8');
    assert.ok(main.includes('capstone.html'), 'main.js should link the capstone page');
    const readme = fs.readFileSync(path.join(root, 'quantum-course', 'README.md'), 'utf8');
    assert.ok(readme.includes('capstone.html'), 'README should link the capstone page');
    const verify = fs.readFileSync(path.join(root, 'scripts', 'verify-samples.py'), 'utf8');
    for (const marker of ['capstone-noise', 'StatevectorSampler', 'NoiseModel']) {
        assert.ok(verify.includes(marker), 'verify-samples.py missing capstone marker: ' + marker);
    }
});
