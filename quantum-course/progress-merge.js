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

        // placementSkipped: lessons marked complete by the placement
        // diagnostic (unlocked for prerequisites but not quiz-passed, so they
        // do not earn certificates). Union across devices.
        var skipped = {};
        (l.placementSkipped || []).forEach(function (id) { skipped[id] = true; });
        (c.placementSkipped || []).forEach(function (id) { skipped[id] = true; });

        // passedLessons: explicit record of lessons passed by quiz (added by
        // markLessonComplete; failed attempts record a score but never add
        // here). Used to reconcile placementSkipped across devices.
        var passed = {};
        (l.passedLessons || []).forEach(function (id) { passed[id] = true; });
        (c.passedLessons || []).forEach(function (id) { passed[id] = true; });

        // reviewSchedule: concept-keyed object. Union concepts; when both
        // sides have an entry, keep the one reviewed most recently (tie:
        // the earlier due date is the more urgent one).
        function mergeReviewSchedule(ls, cs) {
            var out = {};
            Object.keys(ls || {}).forEach(function (k) { out[k] = ls[k]; });
            Object.keys(cs || {}).forEach(function (k) {
                var ce = cs[k], le = out[k];
                if (!le) { out[k] = ce; return; }
                var lrL = (le && le.lastReviewed) || 0;
                var lrC = (ce && ce.lastReviewed) || 0;
                if (lrC > lrL) { out[k] = ce; return; }
                if (lrC === lrL) {
                    var dueL = (le && typeof le.due === 'number') ? le.due : Infinity;
                    var dueC = (ce && typeof ce.due === 'number') ? ce.due : Infinity;
                    if (dueC < dueL) out[k] = ce;
                }
            });
            return out;
        }

        // attemptCounts: per-lesson local attempt counters; take max per key
        // so attempt_number keeps increasing across devices.
        var attempts = {};
        Object.keys(l.attemptCounts || {}).forEach(function (k) { attempts[k] = Number(l.attemptCounts[k]) || 0; });
        Object.keys(c.attemptCounts || {}).forEach(function (k) {
            attempts[k] = Math.max(attempts[k] || 0, Number(c.attemptCounts[k]) || 0);
        });

        return {
            completedLessons: Object.keys(completed),
            scores: scores,
            weakAreas: Object.keys(weak).map(function (k) { return weak[k]; }),
            timeSpent: Math.max(l.timeSpent || 0, c.timeSpent || 0),
            confidenceLevels: confidence,
            reviewSchedule: mergeReviewSchedule(l.reviewSchedule, c.reviewSchedule),
            // Reconcile: a lesson in passedLessons was genuinely passed by
            // quiz somewhere, so it must not stay in placementSkipped (even
            // if a stale device still lists it as skipped). Failed attempts
            // write scores too, so scores alone are NOT a pass signal.
            placementSkipped: Object.keys(skipped).filter(function (id) { return !passed[id]; }),
            passedLessons: Object.keys(passed),
            attemptCounts: attempts
        };
    }

    // Course progress percent. The denominator is ALL lessons in the course
    // (not only currently-unlocked ones) so the header bar cannot hit 100%
    // while most of the course is still locked (Dec 2026 review §2a).
    function computeProgressPercent(courseData, completedLessons) {
        var total = 0, done = 0, seen = {};
        var order = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];
        order.forEach(function (key) {
            var lv = courseData && courseData.levels && courseData.levels[key];
            if (!lv || !lv.lessons) return;
            Object.keys(lv.lessons).forEach(function (id) {
                if (seen[id]) return;
                seen[id] = true;
                total++;
                if (completedLessons && completedLessons.has(id)) done++;
            });
        });
        return { total: total, completed: done, percent: total > 0 ? (done / total) * 100 : 0 };
    }

    function _cloudReady(auth) {
        return !!(auth &&
            typeof auth.isConfigured === 'function' && auth.isConfigured() &&
            typeof auth.isSignedIn === 'function' && auth.isSignedIn() &&
            typeof auth.saveProgressToCloud === 'function');
    }

    // Destructive reset flow. Writes the cleared blob locally immediately,
    // keeps the previous blob as a backup, and only reloads AFTER the cloud
    // upsert settles — otherwise page navigation cancels the in-flight save
    // and the old cloud row resurrects on the next load (Dec 2026 review).
    function resetProgressFlow(opts) {
        opts = opts || {};
        var storage = opts.storage;
        var reload = typeof opts.reload === 'function' ? opts.reload : function () {};
        if (typeof opts.confirmFn === 'function' && !opts.confirmFn(
            'Start over? This clears ALL progress on this device and in your cloud save. ' +
            'A backup copy is kept in this browser (console: course.restoreBackup()).')) {
            return Promise.resolve(false);
        }
        try {
            var prev = storage.getItem('quantumCourseProgress');
            if (prev) storage.setItem('quantumCourseProgress_backup', prev);
        } catch (e) { /* backup is best-effort */ }
        var cleared = {
            completedLessons: [], scores: {}, weakAreas: [], timeSpent: 0,
            confidenceLevels: {}, reviewSchedule: {}, placementSkipped: [], passedLessons: [], attemptCounts: {}
        };
        try {
            storage.setItem('quantumCourseProgress', JSON.stringify(cleared));
            // Certificate issue dates reference old completions; reset them too.
            storage.setItem('quantumCourseCertificateDates', '{}');
            // Drop the anonymous pending-attempt queue too (main.js also clears
            // per-user queue keys via course.clearPendingAttempts()).
            storage.setItem('quantumCoursePendingAttempts', '[]');
        } catch (e) { /* local write best-effort */ }
        if (typeof opts.onCleared === 'function') opts.onCleared(cleared);

        function done() {
            try { reload(); } catch (e) { /* ignore */ }
            return true;
        }
        if (_cloudReady(opts.auth)) {
            return Promise.resolve(opts.auth.saveProgressToCloud(cleared)).then(done, function (e) {
                console.warn('Cloud reset save failed; local copy cleared.', e);
                return done();
            });
        }
        return Promise.resolve(done());
    }

    // Restore the backup blob locally and push it back to the cloud (if signed
    // in), reloading only after the cloud save settles.
    function restoreProgressFlow(opts) {
        opts = opts || {};
        var storage = opts.storage;
        var reload = typeof opts.reload === 'function' ? opts.reload : function () {};
        var backup = null;
        try { backup = storage.getItem('quantumCourseProgress_backup'); } catch (e) { /* ignore */ }
        if (!backup) return Promise.resolve(false);
        try { storage.setItem('quantumCourseProgress', backup); } catch (e) { /* ignore */ }

        function done() {
            try { reload(); } catch (e) { /* ignore */ }
            return true;
        }
        if (_cloudReady(opts.auth)) {
            var blob = null;
            try { blob = JSON.parse(backup); } catch (e) { /* ignore */ }
            if (blob) {
                return Promise.resolve(opts.auth.saveProgressToCloud(blob)).then(done, function (e) {
                    console.warn('Cloud restore save failed; local backup restored.', e);
                    return done();
                });
            }
        }
        return Promise.resolve(done());
    }

    global.mergeProgress = mergeProgress;
    global.computeProgressPercent = computeProgressPercent;
    global.resetProgressFlow = resetProgressFlow;
    global.restoreProgressFlow = restoreProgressFlow;
})(typeof window !== 'undefined' ? window : this);
