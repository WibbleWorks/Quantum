// progress-merge.js — pure progress-merge logic (no DOM). Loaded before main.js.
// Extracted from main.js loadProgress() so it can be unit-tested in Node and
// so the merge rule lives in exactly one place.
(function (global) {
    'use strict';

    // Merge two progress blobs. Rules (decided 2026-12 review, docs/REVIEW_2026-12.md §2a):
    //  - completedLessons: union (a lesson completed anywhere is completed)
    //  - scores: per-lesson maximum (best attempt wins)
    //  - weakAreas: union (de-duplicated)
    //  - timeSpent: maximum
    //  - confidenceLevels: per-key maximum
    // Neither blob may be clobbered by an empty one: the signup trigger creates
    // an empty cloud row, and overwriting real local progress with it was the
    // P0 data-loss bug.
    function mergeProgress(local, cloud) {
        var l = local || { completedLessons: [], scores: {}, weakAreas: [], timeSpent: 0, confidenceLevels: {} };
        var c = cloud || { completedLessons: [], scores: {}, weakAreas: [], timeSpent: 0, confidenceLevels: {} };

        var completed = {};
        (l.completedLessons || []).forEach(function (id) { completed[id] = true; });
        (c.completedLessons || []).forEach(function (id) { completed[id] = true; });

        var scores = {};
        Object.keys(l.scores || {}).forEach(function (k) { scores[k] = l.scores[k]; });
        Object.keys(c.scores || {}).forEach(function (k) {
            scores[k] = Math.max(scores[k] || 0, c.scores[k] || 0);
        });

        var weak = {};
        (l.weakAreas || []).forEach(function (w) { weak[typeof w === 'string' ? w : JSON.stringify(w)] = w; });
        (c.weakAreas || []).forEach(function (w) { weak[typeof w === 'string' ? w : JSON.stringify(w)] = w; });

        var confidence = {};
        Object.keys(l.confidenceLevels || {}).forEach(function (k) { confidence[k] = l.confidenceLevels[k]; });
        Object.keys(c.confidenceLevels || {}).forEach(function (k) {
            confidence[k] = Math.max(confidence[k] || 0, c.confidenceLevels[k] || 0);
        });

        return {
            completedLessons: Object.keys(completed),
            scores: scores,
            weakAreas: Object.keys(weak).map(function (k) { return weak[k]; }),
            timeSpent: Math.max(l.timeSpent || 0, c.timeSpent || 0),
            confidenceLevels: confidence
        };
    }

    global.mergeProgress = mergeProgress;
})(typeof window !== 'undefined' ? window : this);
