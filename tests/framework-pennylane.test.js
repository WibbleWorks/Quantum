'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadCourse, evalJSON } = require('./helpers/load-course');

test('L15 PennyLane: qp alias, 0.45 note, TF-interface removal, relabelled exercise, no banner', () => {
    const ctx = loadCourse();
    const html = evalJSON(ctx, 'COURSE_DATA.levels.expert.lessons.practical_pennylane.content');
    assert.ok(html.includes('import pennylane as qp'));
    assert.ok(!html.includes('import pennylane as qml'), 'legacy qml alias should be replaced');
    assert.ok(/0\.45/.test(html), 'version note missing');
    assert.ok(/TensorFlow interface (was )?deprecated|dropped in v0\.44|TensorFlow.*dropped/i.test(html), 'must note TensorFlow interface removal');
    assert.ok(/Parameterized Circuit Evaluation/.test(html), 'exercise should be relabelled honestly');
    assert.ok(!html.includes('Being rebuilt'));
    assert.ok(!html.includes('✅ Verified (2026-12)'), 'green banner should be replaced by normal note');
    const meta = evalJSON(ctx, `(function(){ var l = COURSE_DATA.levels.expert.lessons.practical_pennylane; return { lastReviewed: l.lastReviewed, sources: l.sources }; })()`);
    assert.strictEqual(meta.lastReviewed, '2026-12');
});
