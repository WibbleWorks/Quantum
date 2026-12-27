'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadCourse, evalJSON } = require('./helpers/load-course');

test('L11 QEC follows threshold -> fault-tolerance narrative with 2026 detail', () => {
    const ctx = loadCourse();
    const l = evalJSON(ctx, `(function(){ var x = COURSE_DATA.levels.advanced.lessons.quantum_error_correction; return { subtitle: x.subtitle, content: x.content }; })()`);
    assert.ok(/threshold to fault tolerance/i.test(l.subtitle), 'subtitle should reflect the restructure');
    assert.ok(!/below threshold on three modalities/.test(l.content), 'heading must not claim three modalities');
    assert.ok(/three experiments across two modalities/.test(l.content), 'modality wording missing');
    for (const term of ['Logical vs physical qubits', 'Magic states', 'Lattice surgery and real-time decoding', 'qLDPC codes', 'Helios', 'Starling', 'Sol', 'Apollo', 'IonQ', 'AlphaQubit', 'Relay-BP']) {
        assert.ok(l.content.includes(term), 'L11 missing: ' + term);
    }
});

test('L12 records the Gidney 2025 logical-qubit count and all L11/L12/L21-L26 carry Dec-2026 metadata', () => {
    const ctx = loadCourse();
    const shor = evalJSON(ctx, 'COURSE_DATA.levels.expert.lessons.shors_algorithm.content');
    assert.ok(/1,600 logical qubits/.test(shor), 'missing logical-qubit count');
    const ids = [
        ['advanced', 'quantum_error_correction'], ['expert', 'shors_algorithm'],
        ['expert', 'quantum_fourier_transform'], ['expert', 'quantum_phase_estimation'],
        ['phd', 'quantum_complexity'], ['phd', 'topological_qc'],
        ['phd', 'adiabatic_qc_qaoa'], ['phd', 'advanced_qml']
    ];
    for (const [level, id] of ids) {
        const m = evalJSON(ctx, `(function(){ var l = COURSE_DATA.levels.${level}.lessons.${id}; return { lr: l.lastReviewed, n: (l.sources||[]).length }; })()`);
        assert.strictEqual(m.lr, '2026-12', `${id} lastReviewed`);
        assert.ok(m.n >= 2, `${id} sources`);
    }
});

test('duplicate quiz facets replaced in L12/L23/L24', () => {
    const ctx = loadCourse();
    const stems = evalJSON(ctx, `(function(){
        var out = {};
        [['expert','shors_algorithm'],['phd','quantum_complexity'],['phd','topological_qc']].forEach(function(pair){
            var l = COURSE_DATA.levels[pair[0]].lessons[pair[1]];
            out[pair[1]] = l.quiz.questions.map(function(q){ return q.question; });
        });
        return out;
    })()`);
    assert.ok(stems.shors_algorithm.some(q => /order r for base a/i.test(q)));
    assert.ok(stems.quantum_complexity.some(q => /BQP and NP is currently correct/i.test(q)));
    assert.ok(stems.quantum_complexity.some(q => /Quantum Echoes \(Oct 2025\)/i.test(q)));
    assert.ok(stems.topological_qc.some(q => /non-Abelian anyons from Abelian anyons/i.test(q)));
});
