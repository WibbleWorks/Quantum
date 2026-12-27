'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadCourse, evalJSON, COURSE_DIR } = require('./helpers/load-course');

test('L20 cloud comparison: Dec-2026 snapshot, logical qubits, current use-cases/quizzes, fixed orchestrator/Azure', () => {
    const ctx = loadCourse();
    const html = evalJSON(ctx, 'COURSE_DATA.levels.phd.lessons.cloud_comparison.content');
    assert.ok(/last-verified[^.]*2026-12|verified[^.]*December 2026|December 2026/i.test(html), 'freshness must be 2026-12');
    assert.ok(/logical\s*(qubit|qubits)/i.test(html), 'must discuss logical qubits');
    for (const s of ['Helios', 'Willow', 'Starling', 'below-threshold', 'magic-state']) {
        assert.ok(html.includes(s), 'missing 2026 snapshot item: ' + s);
    }
    for (const bad of ['5-127', '53-72+', '20-32', 'TFQ integration', 'Specialized for annealing']) {
        assert.ok(!html.includes(bad), 'stale cloud table/quiz text: ' + bad);
    }
    assert.ok(!html.includes('from qiskit import execute'));
    assert.ok(!html.includes('self.ibm_provider'));
    assert.ok(html.includes('QiskitRuntimeService') && html.includes('transpile') && html.includes('Sampler(mode=backend)'));
    assert.ok(!html.includes('Being rebuilt'));
    const meta = evalJSON(ctx, `(function(){ var l = COURSE_DATA.levels.phd.lessons.cloud_comparison; return { lastReviewed: l.lastReviewed, sources: l.sources }; })()`);
    assert.strictEqual(meta.lastReviewed, '2026-12');

    const src = fs.readFileSync(path.join(COURSE_DIR, 'practical-examples.js'), 'utf8');
    for (const bad of ['qiskit-providers-azure', 'azure.quantum.providers', 'azure.quantum.workspaces', 'ionq-aria-1']) {
        assert.ok(!src.includes(bad), 'stale Azure guide pattern: ' + bad);
    }
    assert.ok(src.includes('from azure.quantum.qiskit import AzureQuantumProvider'), 'fixed Azure provider import missing');
    assert.ok(src.includes('from azure.quantum import Workspace'), 'fixed Azure Workspace import missing');
    assert.ok(src.includes('provider.backends()'), 'Azure provider must use backends()');
    assert.ok(!src.includes('provider.get_backends'), 'nonexistent Azure provider.get_backends() remains');
});
