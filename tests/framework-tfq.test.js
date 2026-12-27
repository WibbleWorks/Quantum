'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadCourse, evalJSON } = require('./helpers/load-course');

test('L16 TFQ: legacy status, pinned install, corrected PQC/State samples, migration path', () => {
    const ctx = loadCourse();
    const html = evalJSON(ctx, 'COURSE_DATA.levels.expert.lessons.practical_tfq.content');
    assert.ok(/community-maintained legacy|community-maintained/i.test(html), 'TFQ legacy status missing');
    assert.ok(html.includes('TF_USE_LEGACY_KERAS'), 'Keras 2 env var note missing');
    assert.ok(/2\.18\.1/.test(html), 'TF 2.18.1 pin missing');
    assert.ok(html.includes('import sympy'), 'missing sympy import in sample');
    assert.ok(html.includes('operators='), 'PQC must pass operators=');
    assert.ok(!html.includes('readout_operators'), 'old readout_operators kwarg remains');
    assert.ok(!/Dense\(4[^]*tfq\.layers\.State\(\)/.test(html), 'incoherent Dense->State->PQC model remains');
    assert.ok(/PennyLane/.test(html) && /Qiskit ML|CUDA-Q/.test(html), 'migration path missing');
    assert.ok(!html.includes('Being rebuilt'), 'rebuild banner should be replaced with legacy notice');
    const meta = evalJSON(ctx, `(function(){ var l = COURSE_DATA.levels.expert.lessons.practical_tfq; return { lastReviewed: l.lastReviewed, sources: l.sources }; })()`);
    assert.strictEqual(meta.lastReviewed, '2026-12');
});
