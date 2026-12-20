'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadScripts } = require('./helpers/load-course');

function ctxWithMerge() {
    return loadScripts(['progress-merge.js']);
}
// The merge runs in the vm realm, so its returned objects fail
// deepStrictEqual's prototype check; clone to host realm first.
function mergeIn(ctx, local, cloud) {
    return JSON.parse(JSON.stringify(ctx.window.mergeProgress(local, cloud)));
}
const blob = (completed, scores) => ({
    completedLessons: completed, scores: scores || {}, weakAreas: [], timeSpent: 0, confidenceLevels: {}
});

test('merge: empty cloud row does NOT wipe local progress (P0 regression)', () => {
    const ctx = ctxWithMerge();
    const local = blob(['lesson_a', 'lesson_b'], { lesson_a: 90 });
    const cloud = blob([], {}); // what the signup trigger auto-creates
    const merged = mergeIn(ctx, local, cloud);
    assert.deepStrictEqual(merged.completedLessons.slice().sort(), ['lesson_a', 'lesson_b']);
    assert.strictEqual(merged.scores.lesson_a, 90);
});

test('merge: unions completed lessons and takes max score', () => {
    const ctx = ctxWithMerge();
    const local = blob(['a', 'b'], { a: 70, b: 80 });
    const cloud = blob(['b', 'c'], { b: 95, c: 60 });
    const merged = mergeIn(ctx, local, cloud);
    assert.deepStrictEqual(merged.completedLessons.slice().sort(), ['a', 'b', 'c']);
    assert.deepStrictEqual(merged.scores, { a: 70, b: 95, c: 60 });
});

test('merge: null cloud returns local; null local returns cloud', () => {
    const ctx = ctxWithMerge();
    const local = blob(['a'], { a: 50 });
    assert.deepStrictEqual(mergeIn(ctx, local, null).completedLessons, ['a']);
    assert.deepStrictEqual(mergeIn(ctx, null, blob(['z'])).completedLessons, ['z']);
});

test('merge: timeSpent and confidenceLevels take max', () => {
    const ctx = ctxWithMerge();
    const local = { ...blob(['a']), timeSpent: 100, confidenceLevels: { x: 40 } };
    const cloud = { ...blob([]), timeSpent: 250, confidenceLevels: { x: 80, y: 10 } };
    const merged = mergeIn(ctx, local, cloud);
    assert.strictEqual(merged.timeSpent, 250);
    assert.deepStrictEqual(merged.confidenceLevels, { x: 80, y: 10 });
});
