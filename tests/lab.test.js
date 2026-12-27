'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadCourse } = require('./helpers/load-course');

test('Interactive lab: every simulated output is explicitly labelled and preview matches library', () => {
    const ctx = loadCourse();
    const lab = ctx.window.quantumLab;
    assert.ok(lab, 'quantumLab missing');
    assert.strictEqual(typeof lab.simulateOutput, 'function', 'simulateOutput helper missing');
    const q = lab.simulateOutput("from qiskit import QuantumCircuit\nqc = QuantumCircuit(2)");
    assert.ok(/SIMULATED OUTPUT/i.test(q.output), 'Qiskit output must be labelled simulated');
    assert.ok(/no Python/i.test(q.output), 'must say no Python executed');
    const c = lab.simulateOutput("import cirq\nprint('hi')");
    assert.ok(/SIMULATED OUTPUT/i.test(c.output));
    assert.ok(/Cirq/i.test(c.output));
    const g = lab.simulateOutput('print(1+1)');
    assert.ok(/SIMULATED OUTPUT/i.test(g.output));
    assert.ok(/does not execute Python|not execute/i.test(g.output), 'generic output must not claim real execution');
    const tfq = lab.simulateOutput("import tensorflow_quantum as tfq\nimport cirq");
    assert.ok(/TFQ|TensorFlow Quantum/i.test(tfq.output) && !/Cirq preview/.test(tfq.output), 'TFQ snippet must not route to the Cirq preview');
    const src = lab.createInteractiveLab();
    assert.ok(src.includes('StatevectorSampler'), 'default editor snippet should be Qiskit 2.x');
    assert.ok(!src.includes('Aer, execute'), 'removed API in default snippet');
    assert.ok(/simulates output/i.test(src), 'placeholder must say output is simulated');
});
