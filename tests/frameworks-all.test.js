'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadCourse, evalJSON } = require('./helpers/load-course');

function fullText(ctx) {
    return evalJSON(ctx, `(function () {
        var out = [];
        ['beginner','intermediate','advanced','expert','phd'].forEach(function (k) {
            var lv = COURSE_DATA.levels[k]; if (!lv || !lv.lessons) return;
            Object.keys(lv.lessons).forEach(function (id) {
                var l = lv.lessons[id];
                if (l.content) out.push(l.content);
                if (l.quiz) out.push(JSON.stringify(l.quiz));
            });
        });
        return out.join('\\n');
    })()`);
}

test('no removed/broken framework API, provider, or stale-billing patterns remain anywhere', () => {
    const ctx = loadCourse();
    const all = fullText(ctx);
    const forbidden = [
        'from qiskit import QuantumCircuit, Aer, execute',
        'from qiskit import execute',
        'simulator = Aer.get_backend',
        'ibm-quantum login',
        'readout_operators',
        'cirq.google import Engine',
        'QuantumEngineProcessor',
        'processor_id="rainbow"',
        'basis=["Z", "Z"], target=',
        'qiskit-providers-azure',
        'azure.quantum.providers',
        'azure.quantum.workspaces',
        'ionq-aria-1',
        'SV1 / TN1 simulators',
        'D-Wave:</strong> Quantum annealing',
        'Xanadu:</strong> Photonic',
        'high default (often 1024)',
        '1000x more shots'
    ];
    const hits = forbidden.filter(f => all.includes(f));
    assert.deepStrictEqual(hits, [], 'stale patterns still present: ' + hits.join(' | '));
});

test('all framework/cloud lessons carry Dec-2026 metadata and no rebuild banners remain', () => {
    const ctx = loadCourse();
    const ids = [
        ['advanced', 'practical_qiskit'], ['advanced', 'practical_cirq'],
        ['expert', 'practical_pennylane'], ['expert', 'practical_tfq'],
        ['expert', 'practical_braket'], ['phd', 'cloud_comparison']
    ];
    for (const [level, id] of ids) {
        const meta = evalJSON(ctx, `(function(){ var l = COURSE_DATA.levels.${level}.lessons.${id}; return { lr: l.lastReviewed, sources: l.sources, content: l.content }; })()`);
        assert.strictEqual(meta.lr, '2026-12', `${id} lastReviewed`);
        assert.ok(Array.isArray(meta.sources) && meta.sources.length >= 1, `${id} sources`);
        assert.ok(!meta.content.includes('Being rebuilt'), `${id} still has rebuild banner`);
    }
});
