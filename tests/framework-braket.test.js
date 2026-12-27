'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadCourse, evalJSON } = require('./helpers/load-course');

test('L17 Braket: Dec-2026 fleet, valid measure API, no stale provider list or billing scare, banner removed', () => {
    const ctx = loadCourse();
    const html = evalJSON(ctx, 'COURSE_DATA.levels.expert.lessons.practical_braket.content');
    for (const s of ['IQM Garnet', 'IQM Emerald', 'AQT IBEX-Q1', 'QuEra Aquila', 'Rigetti', 'Cepheus', 'IonQ Forte', 'SV1']) {
        assert.ok(html.includes(s), 'missing current Braket fleet entry: ' + s);
    }
    assert.ok(!html.includes('D-Wave:</strong> Quantum annealing'));
    assert.ok(!html.includes('Xanadu:</strong> Photonic'));
    assert.ok(!html.includes('OQC:</strong> Superconducting'));
    assert.ok(!/20-32 qubits/.test(html), 'stale IonQ qubit range');
    assert.ok(!/basis=\["Z", "Z"\], target=/.test(html), 'invalid measure kwargs');
    assert.ok(html.includes('circuit.measure([0, 1])'), 'fixed measure call missing');
    assert.ok(!/high default \(often 1024\)/.test(html), 'billing scare remains');
    assert.ok(!/1000x more shots/.test(html), 'billing scare quiz remains');
    assert.ok(!html.includes('Being rebuilt'));
    assert.ok(/1\.129|Dec 2026|December 2026/i.test(html));
    const meta = evalJSON(ctx, `(function(){ var l = COURSE_DATA.levels.expert.lessons.practical_braket; return { lastReviewed: l.lastReviewed, sources: l.sources }; })()`);
    assert.strictEqual(meta.lastReviewed, '2026-12');
});
