// attempt-queue.js — pure offline quiz-attempt queue + attempt numbering.
// Loaded before main.js (after progress-merge.js). No DOM access.
// window.AttemptQueue API:
//   nextAttemptNumber(counts, lessonId) -> { attemptNumber, counts } (new object)
//   enqueue(queue, attempt, maxLen?)    -> new capped array (default 200)
//   drain(queue, sendFn)                -> Promise<{queue, sent, failed}>
(function (global) {
    'use strict';

    var MAX_QUEUE = 200;

    function nextAttemptNumber(counts, lessonId) {
        var next = {};
        Object.keys(counts || {}).forEach(function (k) { next[k] = counts[k]; });
        var prev = Number(next[lessonId]);
        if (!isFinite(prev) || prev < 0) prev = 0;
        var n = Math.floor(prev) + 1;
        next[lessonId] = n;
        return { attemptNumber: n, counts: next };
    }

    function enqueue(queue, attempt, maxLen) {
        var copy = (queue || []).slice();
        var entry = {};
        Object.keys(attempt || {}).forEach(function (k) { entry[k] = attempt[k]; });
        entry.queuedAt = (attempt && attempt.queuedAt) ? attempt.queuedAt : new Date().toISOString();
        copy.push(entry);
        var cap = (typeof maxLen === 'number' && maxLen > 0) ? maxLen : MAX_QUEUE;
        if (copy.length > cap) copy = copy.slice(copy.length - cap);
        return copy;
    }

    // sendFn(item) should resolve to true on success, or false/reject on failure.
    // Sends sequentially; stops on the first failure and keeps unsent + failed items.
    function drain(queue, sendFn) {
        var remaining = (queue || []).slice();
        var sent = 0;
        function step() {
            if (remaining.length === 0) {
                return Promise.resolve({ queue: remaining, sent: sent, failed: false });
            }
            var item = remaining[0];
            return Promise.resolve()
                .then(function () { return sendFn(item); })
                .then(function (ok) {
                    if (ok !== true) {
                        return { queue: remaining, sent: sent, failed: true };
                    }
                    remaining.shift();
                    sent++;
                    return step();
                }, function () {
                    return { queue: remaining, sent: sent, failed: true };
                });
        }
        return step();
    }

    global.AttemptQueue = {
        MAX_QUEUE: MAX_QUEUE,
        nextAttemptNumber: nextAttemptNumber,
        enqueue: enqueue,
        drain: drain
    };
})(typeof window !== 'undefined' ? window : this);
