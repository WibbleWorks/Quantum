// study-tools.js — pure study/assessment helpers (no DOM).
// Loaded after quantum-sim.js and before quiz-system.js in index.html.
// Exposes window.StudyTools for quiz-system.js, main.js, certificate.html
// and the Node test suite (tests/study-tools.test.js).
(function (global) {
    'use strict';

    var DAY_MS = 24 * 60 * 60 * 1000;
    var REVIEW_INTERVALS_DAYS = [1, 3, 7];
    var LEVEL_ORDER = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];

    function cloneShallow(obj) {
        var out = {};
        if (obj && typeof obj === 'object') {
            Object.keys(obj).forEach(function (k) { out[k] = obj[k]; });
        }
        return out;
    }

    function shuffleInPlace(arr, rng) {
        rng = rng || Math.random;
        for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1));
            var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
        }
        return arr;
    }

    // ---- Ordering partial credit ----
    // Each option has `order` = its target 0-based position. Credit is the
    // fraction of positions that match; `correct` requires the full order.
    // Incomplete or non-permutation submissions earn no credit.
    function gradeOrdering(question, orderedIndices) {
        var options = (question && question.options) || [];
        var n = options.length;
        if (!Array.isArray(orderedIndices) || orderedIndices.length !== n || n === 0) {
            return { correct: false, credit: 0, positionsCorrect: 0, total: n };
        }
        var seen = {};
        for (var i = 0; i < n; i++) {
            var idx = orderedIndices[i];
            if (typeof idx !== 'number' || idx < 0 || idx >= n || seen[idx]) {
                return { correct: false, credit: 0, positionsCorrect: 0, total: n };
            }
            seen[idx] = true;
        }
        var positionsCorrect = 0;
        for (var pos = 0; pos < n; pos++) {
            if (options[orderedIndices[pos]].order === pos) positionsCorrect++;
        }
        return {
            correct: positionsCorrect === n,
            credit: positionsCorrect / n,
            positionsCorrect: positionsCorrect,
            total: n
        };
    }

    // ---- Difficulty-weighted question selection ----
    // Used when a quiz pool is larger than the per-attempt subset. Harder
    // questions get a modestly higher draw weight (difficulty 4 -> 1.25,
    // 5 -> 1.5; default/unknown -> 3 -> 1.0). Weighted sampling without
    // replacement. Never mutates the pool.
    function questionWeight(q) {
        var d = (q && typeof q.difficulty === 'number') ? q.difficulty : 3;
        return 1 + 0.25 * Math.max(0, d - 3);
    }

    function selectQuestions(pool, subsetSize, rng) {
        rng = rng || Math.random;
        var remaining = (pool || []).slice();
        var k = typeof subsetSize === 'number' && subsetSize > 0 ? subsetSize : remaining.length;
        if (k >= remaining.length) {
            return shuffleInPlace(remaining, rng);
        }
        var out = [];
        for (var pick = 0; pick < k && remaining.length > 0; pick++) {
            var weights = remaining.map(questionWeight);
            var total = weights.reduce(function (a, b) { return a + b; }, 0);
            var r = rng() * total;
            var chosen = remaining.length - 1;
            var acc = 0;
            for (var i = 0; i < remaining.length; i++) {
                acc += weights[i];
                if (r < acc) { chosen = i; break; }
            }
            out.push(remaining.splice(chosen, 1)[0]);
        }
        return out;
    }

    // ---- Option-order shuffling ----
    // MC / code-reading / multi-select options are shuffled per attempt to
    // remove answer-position bias. Ordering questions keep their authored
    // display order (the learner must arrange them). Returns a new object.
    function shuffleQuestionOptions(question, rng) {
        rng = rng || Math.random;
        var out = cloneShallow(question);
        var qType = (question && question.type) || 'multiple-choice';
        if (!Array.isArray(question && question.options)) return out;
        out.options = question.options.slice();
        if (qType !== 'ordering') {
            shuffleInPlace(out.options, rng);
        }
        return out;
    }

    // ---- Spaced repetition (SM-2-lite: 1 / 3 / 7 days) ----
    // schedule: { [concept]: { lessonId, due, step, lastReviewed } }
    // step indexes REVIEW_INTERVALS_DAYS (0=1d, 1=3d, 2=7d); after a
    // successful 7-day review the concept graduates (entry removed).
    function cloneSchedule(schedule) {
        var out = {};
        if (schedule && typeof schedule === 'object') {
            Object.keys(schedule).forEach(function (k) {
                var e = schedule[k];
                out[k] = e ? {
                    lessonId: e.lessonId !== undefined ? e.lessonId : null,
                    due: e.due,
                    step: e.step || 0,
                    lastReviewed: e.lastReviewed
                } : e;
            });
        }
        return out;
    }

    function recordQuizOutcome(schedule, outcome, nowMs) {
        var now = typeof nowMs === 'number' ? nowMs : Date.now();
        outcome = outcome || {};
        var next = cloneSchedule(schedule);
        var lessonId = outcome.lessonId || null;
        var weakSet = {};
        var masteredSet = {};
        (outcome.weakConcepts || []).forEach(function (concept) {
            weakSet[concept] = true;
            next[concept] = {
                lessonId: lessonId,
                due: now + REVIEW_INTERVALS_DAYS[0] * DAY_MS,
                step: 0,
                lastReviewed: now
            };
        });
        (outcome.masteredConcepts || []).forEach(function (concept) {
            masteredSet[concept] = true;
            var entry = next[concept];
            if (!entry) return;
            if (typeof entry.due === 'number' && entry.due <= now) {
                // A scheduled review came due and the learner got it right.
                if ((entry.step || 0) >= REVIEW_INTERVALS_DAYS.length - 1) {
                    delete next[concept];
                } else {
                    var newStep = (entry.step || 0) + 1;
                    entry.step = newStep;
                    entry.due = now + REVIEW_INTERVALS_DAYS[newStep] * DAY_MS;
                    entry.lastReviewed = now;
                }
            }
        });
        // Concepts that were practised (60-84% mastery: neither weak nor
        // mastered) and whose review was due count as "reviewed, not yet
        // mastered": keep the same interval step and reschedule from now so
        // they do not stay perpetually due.
        (outcome.concepts || []).forEach(function (concept) {
            if (weakSet[concept] || masteredSet[concept]) return;
            var entry = next[concept];
            if (!entry) return;
            if (typeof entry.due === 'number' && entry.due <= now) {
                var step = entry.step || 0;
                entry.lastReviewed = now;
                entry.due = now + REVIEW_INTERVALS_DAYS[step] * DAY_MS;
            }
        });
        return next;
    }

    function completeReview(schedule, concept, remembered, nowMs) {
        var now = typeof nowMs === 'number' ? nowMs : Date.now();
        var next = cloneSchedule(schedule);
        var entry = next[concept];
        if (!entry) return next;
        if (remembered) {
            if ((entry.step || 0) >= REVIEW_INTERVALS_DAYS.length - 1) {
                delete next[concept];
            } else {
                var newStep = (entry.step || 0) + 1;
                entry.step = newStep;
                entry.due = now + REVIEW_INTERVALS_DAYS[newStep] * DAY_MS;
                entry.lastReviewed = now;
            }
        } else {
            entry.step = 0;
            entry.due = now + REVIEW_INTERVALS_DAYS[0] * DAY_MS;
            entry.lastReviewed = now;
        }
        return next;
    }

    function getDueReviews(schedule, nowMs) {
        var now = typeof nowMs === 'number' ? nowMs : Date.now();
        var out = [];
        if (!schedule || typeof schedule !== 'object') return out;
        Object.keys(schedule).forEach(function (concept) {
            var entry = schedule[concept];
            if (!entry || typeof entry.due !== 'number' || entry.due > now) return;
            var step = entry.step || 0;
            out.push({
                concept: concept,
                lessonId: entry.lessonId || null,
                due: entry.due,
                step: step,
                intervalDays: REVIEW_INTERVALS_DAYS[step] || REVIEW_INTERVALS_DAYS[REVIEW_INTERVALS_DAYS.length - 1],
                overdueDays: Math.max(0, Math.floor((now - entry.due) / DAY_MS))
            });
        });
        out.sort(function (a, b) {
            if (a.due !== b.due) return a.due - b.due;
            return a.concept < b.concept ? -1 : (a.concept > b.concept ? 1 : 0);
        });
        return out;
    }

    // ---- Audience tracks + math-depth toggle ----
    var TRACKS = {
        physics: {
            label: 'Physics',
            showMath: true,
            description: 'Math-forward: full matrices and derivations shown by default.'
        },
        cs: {
            label: 'Computer Science',
            showMath: true,
            description: 'Code-forward: full math available, with code-first framing.'
        },
        executive: {
            label: 'Executive',
            showMath: false,
            description: 'Concept + implications only: matrix math and lesson code examples are hidden until you toggle them on.'
        }
    };

    function normalizeTrack(track) {
        return (typeof track === 'string' && TRACKS[track]) ? track : 'physics';
    }

    function resolveTrackSettings(track, showMathOverride) {
        var t = normalizeTrack(track);
        var showMath = (typeof showMathOverride === 'boolean') ? showMathOverride : TRACKS[t].showMath;
        return { track: t, showMath: showMath };
    }

    // ---- Placement diagnostic ----
    // 10 questions across the 5 levels (2 per level when available). Each
    // sampled question is a clone stamped with _level and _lessonId so the
    // quiz system can tally per-level results without touching course data.
    function buildPlacementQuiz(courseData, rng) {
        rng = rng || Math.random;
        var questions = [];
        LEVEL_ORDER.forEach(function (levelKey) {
            var level = courseData && courseData.levels && courseData.levels[levelKey];
            if (!level || !level.lessons) return;
            var pool = [];
            Object.keys(level.lessons).forEach(function (lessonId) {
                var lesson = level.lessons[lessonId];
                if (!lesson || !lesson.quiz || !lesson.quiz.questions) return;
                lesson.quiz.questions.forEach(function (q) {
                    var clone = cloneShallow(q);
                    clone._level = levelKey;
                    clone._lessonId = lessonId;
                    pool.push(clone);
                });
            });
            shuffleInPlace(pool, rng);
            var take = Math.min(2, pool.length);
            for (var i = 0; i < take; i++) questions.push(pool[i]);
        });
        return {
            id: 'placement',
            title: 'Placement Diagnostic',
            passingScore: 0,
            timeLimit: 600,
            _placement: true,
            questions: questions
        };
    }

    function recommendPlacement(levelStats) {
        var scores = {};
        // Walk levels in order. The first level that is unassessed (e.g. timer
        // expired before reaching it) or below 60% is the recommendation. Only
        // when all five levels were assessed at >= 60% do we recommend phd.
        var recommended = null;
        var any = false;
        LEVEL_ORDER.forEach(function (levelKey) {
            var s = levelStats && levelStats[levelKey];
            if (s && s.total) {
                any = true;
                scores[levelKey] = Math.round((s.correct / s.total) * 100);
                if (recommended === null && scores[levelKey] < 60) recommended = levelKey;
            } else if (recommended === null) {
                recommended = levelKey;
            }
        });
        if (!any) return { recommendedLevel: 'beginner', scores: scores };
        return { recommendedLevel: recommended || 'phd', scores: scores };
    }

    // ---- Certificates (offline, deterministic verification code) ----
    function computeEarnedCertificates(progress, courseData) {
        var completed = {};
        ((progress && progress.completedLessons) || []).forEach(function (id) { completed[id] = true; });
        // Lessons skipped via the placement diagnostic are marked complete so
        // they unlock later levels, but they are NOT quiz-passed and must not
        // earn a certificate. Exclude them from certificate credit.
        var skipped = {};
        ((progress && progress.placementSkipped) || []).forEach(function (id) { skipped[id] = true; });
        function credited(id) { return !!completed[id] && !skipped[id]; }
        var out = [];
        var totalLessons = 0;
        var allDone = true;
        LEVEL_ORDER.forEach(function (levelKey) {
            var level = courseData && courseData.levels && courseData.levels[levelKey];
            if (!level || !level.lessons) return;
            var ids = Object.keys(level.lessons);
            if (!ids.length) return;
            totalLessons += ids.length;
            var done = ids.filter(credited).length;
            if (done !== ids.length) allDone = false;
            if (done === ids.length) {
                out.push({
                    scope: 'level',
                    levelKey: levelKey,
                    title: level.name || levelKey,
                    lessonCount: ids.length
                });
            }
        });
        if (totalLessons > 0 && allDone) {
            out.push({
                scope: 'course',
                levelKey: 'all',
                title: 'All Levels',
                lessonCount: totalLessons
            });
        }
        return out;
    }

    function certificatePayloadString(payload) {
        payload = payload || {};
        return [
            String(payload.name || ''),
            String(payload.levelKey || ''),
            String(payload.date || ''),
            String(payload.lessonCount || 0)
        ].join('|');
    }

    function certificateCode(payload) {
        var str = certificatePayloadString(payload);
        var h = 0x811c9dc5;
        for (var i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 0x01000193) >>> 0;
        }
        return 'QC-' + ('00000000' + h.toString(16).toUpperCase()).slice(-8);
    }

    function verifyCertificate(payload, code) {
        return typeof code === 'string' && code === certificateCode(payload);
    }

    // ---- Circuit-construction grading (delegates to QS) ----
    function gradeCircuit(qubits, gates, targetName) {
        var QS = global.QS;
        if (!QS || typeof QS.circuitFidelity !== 'function') {
            return { correct: false, fidelity: 0 };
        }
        try {
            var f = QS.circuitFidelity(qubits, gates, targetName);
            if (f === null) return { correct: false, fidelity: null };
            return { correct: f >= 0.999, fidelity: f };
        } catch (e) {
            // Invalid gate names/types must fail the check, never crash the quiz.
            return { correct: false, fidelity: 0, error: String(e && e.message || e) };
        }
    }

    global.StudyTools = {
        DAY_MS: DAY_MS,
        REVIEW_INTERVALS_DAYS: REVIEW_INTERVALS_DAYS,
        TRACKS: TRACKS,
        gradeOrdering: gradeOrdering,
        selectQuestions: selectQuestions,
        shuffleQuestionOptions: shuffleQuestionOptions,
        recordQuizOutcome: recordQuizOutcome,
        completeReview: completeReview,
        getDueReviews: getDueReviews,
        normalizeTrack: normalizeTrack,
        resolveTrackSettings: resolveTrackSettings,
        buildPlacementQuiz: buildPlacementQuiz,
        recommendPlacement: recommendPlacement,
        computeEarnedCertificates: computeEarnedCertificates,
        certificateCode: certificateCode,
        verifyCertificate: verifyCertificate,
        gradeCircuit: gradeCircuit
    };
})(typeof window !== 'undefined' ? window : this);
