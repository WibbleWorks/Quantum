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
        return found ? {
            level: found.level, id: found.l.id, number: found.l.number, title: found.l.title,
            prerequisites: found.l.prerequisites, passingScore: found.l.quiz.passingScore,
            questions: found.l.quiz.questions, concepts: found.l.concepts, content: found.l.content,
            lastReviewed: found.l.lastReviewed, sources: found.l.sources
        } : null;
    })()`);
}

function assertLessonBasics(l, expected) {
    assert.ok(l, expected.id + ' missing');
    assert.strictEqual(l.id, expected.id);
    assert.strictEqual(l.number, expected.number);
    assert.strictEqual(l.level, expected.level);
    assert.deepStrictEqual(l.prerequisites, expected.prereq);
    assert.strictEqual(l.passingScore, expected.passing);
    assert.ok(Array.isArray(l.questions) && l.questions.length >= 10, 'need >=10 questions');
    assert.ok(l.questions.some(q => q.type === 'multi-select'), 'need a multi-select question');
    assert.ok(l.questions.some(q => q.type === 'ordering'), 'need an ordering question');
    const qIds = new Set();
    for (const q of l.questions) {
        assert.ok(q.concept && l.concepts.includes(q.concept), `concept "${q.concept}" not in concepts`);
        assert.ok(q.explanation && q.explanation.length > 15, `question ${q.id} lacks explanation`);
        if (q.id) {
            assert.ok(!qIds.has(q.id), `duplicate question id ${q.id}`);
            qIds.add(q.id);
        }
        const t = q.type || 'multiple-choice';
        if (t === 'multiple-choice' || t === 'code-reading') {
            assert.strictEqual(q.options.filter(o => o.isCorrect).length, 1, `${q.id} must have one correct`);
        }
        if (t === 'multi-select') {
            const correct = q.options.filter(o => o.isCorrect).length;
            assert.ok(correct >= 1 && correct < q.options.length, `${q.id} multi-select degenerate`);
        }
        if (t === 'ordering') {
            assert.deepStrictEqual(q.options.map(o => o.order).sort((a, b) => a - b), q.options.map((_, i) => i));
        }
    }
    for (const marker of ["What you'll build", "Let's compute", 'Common misconception', 'Why this matters']) {
        assert.ok(l.content.includes(marker), `${expected.id} missing content marker ${marker}`);
    }
    // Freshness metadata must be YYYY-MM and not older than the Phase 5 review
    // window (2026-07); maintainers bump lastReviewed during the quarterly
    // refresh ritual, so do NOT hard-code a specific month here.
    assert.ok(/^\d{4}-(0[1-9]|1[0-2])$/.test(l.lastReviewed), 'lastReviewed must be YYYY-MM: ' + l.lastReviewed);
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - 6);
    const cutoff = cutoffDate.toISOString().slice(0, 7);
    assert.ok(l.lastReviewed >= cutoff, 'lastReviewed older than the 6-month freshness window (cutoff ' + cutoff + '): ' + l.lastReviewed);
    assert.ok(Array.isArray(l.sources) && l.sources.length >= 3, 'need >=3 sources');
    return l;
}

test('M4 AI × Quantum (L30): structure, content, two-directions quiz', () => {
    const ctx = loadCourse();
    const l = assertLessonBasics(lessonData(ctx, 'ai_quantum_both_directions'), {
        id: 'ai_quantum_both_directions', number: 30, level: 'expert',
        prereq: ['quantum_genai_advanced'], passing: 85
    });
    for (const term of [
        'AlphaQubit', '40', 'barren plateau', 'data-loading', '30–40', 'Lean 4',
        'Anthropic', 'cryptanalysis', 'latency', 'quantum data', 'deployable'
    ]) {
        assert.ok(l.content.toLowerCase().includes(term.toLowerCase()), 'M4 missing term: ' + term);
    }
    for (const concept of ['Quantum→AI', 'AI→Quantum', 'Barren Plateaus', 'Data-Loading Bottleneck', 'ML Decoding', 'AI-Assisted Cryptanalysis', 'Quantum Data Learning']) {
        assert.ok(l.concepts.includes(concept), 'M4 missing concept ' + concept);
    }
    assert.ok(l.questions.some(q => q.type === 'multi-select'));
    assert.ok(l.questions.some(q => q.type === 'ordering'));
});

test('M5 Software Stack Lab (L31): structure, CUDA-Q/QIR/mitigation content, Errors you\'ll hit, calculator', () => {
    const ctx = loadCourse();
    const l = assertLessonBasics(lessonData(ctx, 'quantum_software_stack'), {
        id: 'quantum_software_stack', number: 31, level: 'expert',
        prereq: ['practical_qiskit'], passing: 85
    });
    for (const term of ['QIR', 'OpenQASM 3', 'CUDA-Q', 'cuQuantum', 'ZNE', 'PEC', 'TREX',
        'transpil', 'statevector', 'tensor-network', 'density-matrix', 'memory wall', 'mqpu', 'Q-Gear']) {
        assert.ok(l.content.toLowerCase().includes(term.toLowerCase()), 'M5 missing term: ' + term);
    }
    assert.ok(l.content.includes("Errors you'll hit"), 'Lab Track lesson needs Errors you\'ll hit section');
    for (const id of ['memQubits', 'memResult']) {
        assert.ok(l.content.includes('id="' + id + '"'), 'M5 missing calculator DOM id ' + id);
    }
    assert.ok(l.content.includes('runMemoryCalc()'));
    assert.ok(l.questions.some(q => q.type === 'code-reading'), 'M5 should include a code-reading question');

    // Calculator helper
    const mem = ctx.window.computeStatevectorMemory;
    assert.strictEqual(typeof mem, 'function');
    const m20 = JSON.parse(JSON.stringify(mem(20)));
    assert.strictEqual(m20.amplitudes, 1048576);
    assert.strictEqual(m20.bytes, 16777216);
    assert.ok(Math.abs(m20.gib - 1 / 64) < 1e-9);
    const m30 = JSON.parse(JSON.stringify(mem(30)));
    assert.strictEqual(m30.amplitudes, 1073741824);
    assert.strictEqual(Math.round(m30.gib), 16);
    const m40 = JSON.parse(JSON.stringify(mem(40)));
    assert.strictEqual(Math.round(m40.tib), 16);
    assert.strictEqual(JSON.parse(JSON.stringify(mem(-5))).amplitudes, 1);
    assert.strictEqual(JSON.parse(JSON.stringify(mem('abc'))).amplitudes, 1);

    // DOM handler
    const els = {
        memQubits: { value: '30' }, memResult: { textContent: '' }
    };
    ctx.document.getElementById = (id) => els[id] || null;
    ctx.window.runMemoryCalc();
    assert.ok(/30 qubits/.test(els.memResult.textContent), els.memResult.textContent);
    assert.ok(/16 GiB/.test(els.memResult.textContent), els.memResult.textContent);
});

test('M6 Quantum Networking (L32): structure, PhD content, quiz', () => {
    const ctx = loadCourse();
    const l = assertLessonBasics(lessonData(ctx, 'quantum_networking'), {
        id: 'quantum_networking', number: 32, level: 'phd',
        prereq: ['entanglement_bell'], passing: 90
    });
    for (const term of ['entanglement swapping', 'quantum repeater', 'no-cloning', 'Brooklyn', '17.6', '5,400',
        'l-coupler', 'ORNL', 'AMD', 'QED-C', 'QKD', 'PQC', 'blind', 'Fraunhofer', '2030', '2035', 'White Rabbit', 'QUANT-NET']) {
        assert.ok(l.content.toLowerCase().includes(term.toLowerCase()), 'M6 missing term: ' + term);
    }
    for (const concept of ['Entanglement Distribution', 'Entanglement Swapping', 'Quantum Repeaters', 'Quantum Interconnects', 'QKD vs PQC', 'Blind Quantum Computing', 'Distributed Quantum Sensing']) {
        assert.ok(l.concepts.includes(concept), 'M6 missing concept ' + concept);
    }
});

test('M8 Careers in Quantum (L33): structure, career content, role matcher', () => {
    const ctx = loadCourse();
    const l = assertLessonBasics(lessonData(ctx, 'quantum_careers'), {
        id: 'quantum_careers', number: 33, level: 'advanced',
        prereq: [], passing: 80
    });
    for (const term of ['hardware', 'algorithms', 'software', 'sales engineering', 'policy', 'compliance',
        'technician', 'skills', 'PQC', 'QED-C', 'mentorship', 'job posting', 'capstone', 'FIPS']) {
        assert.ok(l.content.toLowerCase().includes(term.toLowerCase()), 'M8 missing term: ' + term);
    }
    for (const id of ['careerMatcherResult']) {
        assert.ok(l.content.includes('id="' + id + '"'), 'M8 missing matcher DOM id ' + id);
    }
    assert.ok(l.content.includes('data-career-interest="math"'));
    assert.ok(l.content.includes('runCareerMatcher()'));

    const rec = ctx.window.recommendQuantumRole;
    assert.strictEqual(typeof rec, 'function');
    assert.ok(/policy|compliance/i.test(rec(['policy']).role));
    assert.ok(/hardware/i.test(rec(['hardware']).role));
    assert.ok(/sales engineering|solutions/i.test(rec(['people', 'code']).role));
    assert.ok(/software.*algorithms|algorithms.*software/i.test(rec(['code', 'math']).role));
    assert.ok(/algorithms researcher/i.test(rec(['math']).role));
    assert.ok(/software engineer/i.test(rec(['code']).role));
    assert.ok(/Explore/i.test(rec([]).role));

    // DOM handler
    const resultEl = { textContent: '' };
    ctx.document.getElementById = (id) => (id === 'careerMatcherResult' ? resultEl : null);
    ctx.document.querySelectorAll = () => ([
        { checked: true, getAttribute: (k) => (k === 'data-career-interest' ? 'code' : null), value: 'code' },
        { checked: true, getAttribute: (k) => (k === 'data-career-interest' ? 'math' : null), value: 'math' },
        { checked: false, getAttribute: () => 'hardware', value: 'hardware' }
    ]);
    ctx.window.runCareerMatcher();
    assert.ok(/software.*algorithms/i.test(resultEl.textContent), resultEl.textContent);
});


test('new lessons: ordering options are authored in shuffled display order (not 0..n-1) and M6 order teaches store-before-purify', () => {
    const ctx = loadCourse();
    for (const id of ['ai_quantum_both_directions', 'quantum_software_stack', 'quantum_networking', 'quantum_careers']) {
        const l = lessonData(ctx, id);
        const ord = l.questions.find(q => q.type === 'ordering');
        assert.ok(ord, id + ' should have an ordering question');
        const displayOrders = ord.options.map(o => o.order);
        const expectedSorted = ord.options.map((_, i) => i);
        assert.deepStrictEqual(displayOrders.slice().sort((a, b) => a - b), expectedSorted, id + ' orders must be a permutation');
        assert.notDeepStrictEqual(displayOrders, expectedSorted, id + ' ordering options should not be displayed in the correct order');
    }
    const m6 = lessonData(ctx, 'quantum_networking');
    const ord = m6.questions.find(q => q.type === 'ordering');
    const byText = {};
    ord.options.forEach(o => { byText[o.order] = o.text; });
    assert.ok(/store qubits in quantum memories/i.test(byText[1]), 'memory storage should be step 1 (after distribution): ' + byText[1]);
    assert.ok(/purify/i.test(byText[2]), 'purification should be step 2 (after storing pairs): ' + byText[2]);
    assert.ok(/distribute entangled pairs/i.test(byText[0]));
    assert.ok(/bell-state measurements/i.test(byText[3]));
});
