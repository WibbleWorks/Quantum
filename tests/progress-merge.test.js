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

test('progress percent: denominator is ALL lessons, not only currently unlocked ones', () => {
    const ctx = ctxWithMerge();
    const data = { levels: {
        beginner: { lessons: { a: { prerequisites: [] } } },
        advanced: { lessons: { b: { prerequisites: ['not_done'] }, c: { prerequisites: [] } } }
    } };
    const r = ctx.window.computeProgressPercent(data, new Set(['a']));
    assert.strictEqual(r.total, 3);
    assert.strictEqual(r.completed, 1);
    assert.ok(Math.abs(r.percent - 33.3333333) < 0.001, 'percent=' + r.percent);
});

test('merge: timeSpent and confidenceLevels take max', () => {
    const ctx = ctxWithMerge();
    const local = { ...blob(['a']), timeSpent: 100, confidenceLevels: { x: 40 } };
    const cloud = { ...blob([]), timeSpent: 250, confidenceLevels: { x: 80, y: 10 } };
    const merged = mergeIn(ctx, local, cloud);
    assert.strictEqual(merged.timeSpent, 250);
    assert.deepStrictEqual(merged.confidenceLevels, { x: 80, y: 10 });
});

test('merge: reviewSchedule unions concepts and keeps the more recently reviewed entry', () => {
    const ctx = ctxWithMerge();
    const local = {
        ...blob(['a']),
        reviewSchedule: {
            A: { lessonId: 'l1', due: 1000, step: 0, lastReviewed: 500 },
            B: { lessonId: 'l2', due: 2000, step: 1, lastReviewed: 900 }
        }
    };
    const cloud = {
        ...blob([]),
        reviewSchedule: {
            A: { lessonId: 'l1', due: 5000, step: 2, lastReviewed: 4000 },
            C: { lessonId: 'l3', due: 3000, step: 0, lastReviewed: 100 }
        }
    };
    const merged = mergeIn(ctx, local, cloud);
    assert.deepStrictEqual(Object.keys(merged.reviewSchedule).sort(), ['A', 'B', 'C']);
    assert.strictEqual(merged.reviewSchedule.A.lastReviewed, 4000, 'later review wins');
    assert.strictEqual(merged.reviewSchedule.A.step, 2);
    assert.strictEqual(merged.reviewSchedule.B.due, 2000);
    assert.strictEqual(merged.reviewSchedule.C.due, 3000);
});

test('merge: missing reviewSchedule defaults to empty object; tie keeps earlier due', () => {
    const ctx = ctxWithMerge();
    const merged = mergeIn(ctx, blob(['a']), blob([]));
    assert.deepStrictEqual(merged.reviewSchedule || {}, {});
    const local = { ...blob(['a']), reviewSchedule: { A: { lessonId: 'x', due: 2000, step: 0, lastReviewed: 100 } } };
    const cloud = { ...blob([]), reviewSchedule: { A: { lessonId: 'x', due: 1000, step: 1, lastReviewed: 100 } } };
    const tie = mergeIn(ctx, local, cloud);
    assert.strictEqual(tie.reviewSchedule.A.due, 1000, 'earlier due wins on lastReviewed tie');
});

test('merge: placementSkipped unions across devices', () => {
    const ctx = ctxWithMerge();
    const local = { ...blob(['a']), placementSkipped: ['a'] };
    const cloud = { ...blob([]), placementSkipped: ['b', 'a'] };
    const merged = mergeIn(ctx, local, cloud);
    assert.deepStrictEqual(merged.placementSkipped.slice().sort(), ['a', 'b']);
});


test('merge: placementSkipped drops ids in passedLessons (real pass wins); failed score does not clear a skip', () => {
    const ctx = ctxWithMerge();
    const local = { ...blob(['a'], { a: 88 }), placementSkipped: ['a', 'b'], passedLessons: ['a'] };
    const cloud = { ...blob(['a', 'b'], {}), placementSkipped: ['a', 'b'] };
    const merged = mergeIn(ctx, local, cloud);
    assert.deepStrictEqual(merged.placementSkipped, ['b'], 'passed lesson a must not be skipped');
    assert.deepStrictEqual(merged.passedLessons, ['a']);

    // A failed attempt writes a numeric score but is NOT a pass.
    const failed = { ...blob(['b'], { b: 40 }), placementSkipped: ['b'], passedLessons: [] };
    const mergedFail = mergeIn(ctx, failed, blob([]));
    assert.deepStrictEqual(mergedFail.placementSkipped, ['b'], 'fail score must not clear placementSkipped');
    assert.deepStrictEqual(mergedFail.passedLessons, []);
});
