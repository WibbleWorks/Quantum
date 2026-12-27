'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadCourse, evalJSON } = require('./helpers/load-course');

function content(ctx, level, id) {
    return evalJSON(ctx, `COURSE_DATA.levels.${level}.lessons.${id}.content`);
}

test('L9 Qiskit: 2.x idioms, conditional teleportation, runtime setup, no stale API', () => {
    const ctx = loadCourse();
    const html = content(ctx, 'advanced', 'practical_qiskit');
    assert.ok(html.includes('from qiskit_aer import AerSimulator'), 'missing qiskit_aer import');
    assert.ok(html.includes('from qiskit.primitives import StatevectorSampler'), 'missing StatevectorSampler');
    assert.ok(html.includes('if_test'), 'teleportation must use dynamic if_test corrections');
    assert.ok(html.includes('save_account'), 'IBM setup must use QiskitRuntimeService.save_account');
    assert.ok(!/always be \|1/i.test(html), 'false always-|1> teleportation claim must be gone');
    assert.ok(/0\.46/.test(html) && /1\.0/.test(html), 'missing 0.46/1.0 version history');
    assert.ok(!html.includes('from qiskit import QuantumCircuit, Aer, execute'));
    assert.ok(!html.includes('Aer.get_backend'));
    assert.ok(!html.includes('ibm-quantum login'));
    assert.ok(!html.includes('Being rebuilt'), 'rebuild banner should be removed');
    assert.ok(!html.includes('SamplerV2 / EstimatorV2 primitives from <code>qiskit_ibm_runtime</code> for new code'),
        'must not recommend deprecated server-side V2 primitives as current');
});
