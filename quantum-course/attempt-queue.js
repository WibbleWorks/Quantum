// attempt-queue.js — pure offline quiz-attempt queue + attempt numbering.
// Loaded before main.js (after progress-merge.js). No DOM access.
// window.AttemptQueue API:
//   nextAttemptNumber(counts, lessonId) -> { attemptNumber, counts }
//   enqueue(queue, attempt, maxLen?)    -> new capped array (default 200)
//   drain(queue, sendFn)                -> Promise<{queue, sent, failed}>
//   ownerStorageKey(base, ownerId)      -> localStorage key scoped per user
//   claimAnonymousQueue(anon, user, max?) -> { userQueue, anonQueue }
//   renumberQueue(queue, cloudCounts, currentCounts) -> { queue, attemptCounts }
//   createAttemptFlusher({readQueue, writeQueue, send}) -> { flush }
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

    // sendFn(item) resolves to true (or any non-false value) on success, or
    // false / rejects on failure. Only explicit false / rejection counts as a
    // failure so older cached Supabase layers returning undefined do not make
    // the queue resend duplicates forever.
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
                    if (ok === false) {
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

    // Per-user localStorage key. Anonymous (signed-out) attempts use the base
    // key; signed-in attempts use base + '::user::' + userId. That keeps two
    // accounts on a shared browser from sending each other's attempts.
    function ownerStorageKey(base, ownerId) {
        return ownerId ? (base + '::user::' + ownerId) : base;
    }

    // Move anonymous attempts into a user's queue when they first sign in.
    function claimAnonymousQueue(anonQueue, userQueue, maxLen) {
        var anon = (anonQueue || []).slice();
        var mine = (userQueue || []).slice();
        var combined = mine.concat(anon);
        var cap = (typeof maxLen === 'number' && maxLen > 0) ? maxLen : MAX_QUEUE;
        if (combined.length > cap) combined = combined.slice(combined.length - cap);
        return { userQueue: combined, anonQueue: [] };
    }

    // After merging cloud attemptCounts, renumber queued attempts whose
    // attemptNumber would collide with cloud rows (<= cloudCounts[lesson]).
    function renumberQueue(queue, cloudCounts, currentCounts) {
        var counts = {};
        Object.keys(currentCounts || {}).forEach(function (k) {
            var n = Number(currentCounts[k]);
            counts[k] = (isFinite(n) && n > 0) ? Math.floor(n) : 0;
        });
        var cc = cloudCounts || {};
        var out = (queue || []).map(function (item) {
            var copy = {};
            Object.keys(item || {}).forEach(function (k) { copy[k] = item[k]; });
            var lesson = copy.lessonId;
            var cloudN = Number(cc[lesson]);
            if (!isFinite(cloudN) || cloudN < 0) cloudN = 0;
            var num = Number(copy.attemptNumber);
            if (!isFinite(num) || num < 1) num = 0;
            if (num <= cloudN) {
                var next = Math.max(counts[lesson] || 0, cloudN, num) + 1;
                copy.attemptNumber = next;
                counts[lesson] = next;
            } else if ((counts[lesson] || 0) < num) {
                counts[lesson] = num;
            }
            return copy;
        });
        return { queue: out, attemptCounts: counts };
    }

    // Async flush coordinator:
    // - snapshots the queue, drains it, then reconciles against the CURRENT
    //   queue (items appended while the drain was in flight are preserved and
    //   trigger a follow-up flush);
    // - reuses the in-flight promise for concurrent flush() calls.
    function createAttemptFlusher(opts) {
        opts = opts || {};
        var readQueue = opts.readQueue;
        var writeQueue = opts.writeQueue;
        var send = opts.send;
        var inFlight = null;
        var queuedAgain = false;

        function flush() {
            if (inFlight) {
                queuedAgain = true;
                return inFlight;
            }
            var snapshot = readQueue() || [];
            if (!snapshot.length) {
                return Promise.resolve({ sent: 0, queue: [], failed: false });
            }
            inFlight = drain(snapshot, send).then(function (res) {
                var current = readQueue() || [];
                var remove = Math.min(res.sent, current.length);
                var remaining = current.slice(remove);
                writeQueue(remaining);
                inFlight = null;
                var again = queuedAgain;
                queuedAgain = false;
                if (!res.failed && remaining.length > 0) {
                    return flush();
                }
                if (!res.failed && again && remaining.length === 0) {
                    // A new item was enqueued then drained? nothing left.
                }
                return { sent: res.sent, queue: remaining, failed: res.failed };
            }, function () {
                inFlight = null;
                queuedAgain = false;
                return { sent: 0, queue: readQueue() || [], failed: true };
            });
            return inFlight;
        }
        return { flush: flush };
    }

    global.AttemptQueue = {
        MAX_QUEUE: MAX_QUEUE,
        nextAttemptNumber: nextAttemptNumber,
        enqueue: enqueue,
        drain: drain,
        ownerStorageKey: ownerStorageKey,
        claimAnonymousQueue: claimAnonymousQueue,
        renumberQueue: renumberQueue,
        createAttemptFlusher: createAttemptFlusher
    };
})(typeof window !== 'undefined' ? window : this);
