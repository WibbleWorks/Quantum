'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadCourse, evalJSON } = require('./helpers/load-course');

function content(ctx, level, id) {
    return evalJSON(ctx, `COURSE_DATA.levels.${level}.lessons.${id}.content`);
}

test('L10 Cirq: seeded simulator, honest Google access, no fabricated Engine example', () => {
    const ctx = loadCourse();
    const html = content(ctx, 'advanced', 'practical_cirq');
    assert.ok(/cirq\.Simulator\(seed=/.test(html), 'Cirq sample should demonstrate seeded simulator');
    assert.ok(!html.includes('Sycamore processor'), 'stale Sycamore hardware line');
    assert.ok(/not self-serve|not public|research partnership/i.test(html), 'Google hardware access must be stated honestly');
    assert.ok(!html.includes('QuantumEngineProcessor'));
    assert.ok(!html.includes('cirq.google import Engine'));
    assert.ok(!html.includes('rainbow'));
    assert.ok(!html.includes('Being rebuilt'), 'rebuild banner should be removed');
    assert.ok(!html.includes('cirq.barrier'), 'cirq.barrier does not exist; Grover block must run');
    assert.ok(html.includes('Grover results'), 'Grover exercise should remain');
    const meta = evalJSON(ctx, `(function(){ var l = COURSE_DATA.levels.advanced.lessons.practical_cirq; return { lastReviewed: l.lastReviewed, sources: l.sources }; })()`);
    assert.strictEqual(meta.lastReviewed, '2026-12');
    assert.ok(/Cirq 1\.8/.test(meta.sources.join(' ')));
});
