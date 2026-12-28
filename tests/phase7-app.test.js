'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadScripts, evalJSON } = require('./helpers/load-course');

function plain(x) { return JSON.parse(JSON.stringify(x)); }

// ---------------------------------------------------------------------------
// Offline attempt queue (pure)
// ---------------------------------------------------------------------------
test('AttemptQueue.nextAttemptNumber: sequential per lesson, immutable, defaults missing to 0', () => {
    const ctx = loadScripts(['attempt-queue.js']);
    const AQ = ctx.window.AttemptQueue;
    assert.strictEqual(typeof AQ.nextAttemptNumber, 'function');
    const start = { l1: 2 };
    const r1 = plain(AQ.nextAttemptNumber(start, 'l1'));
    assert.strictEqual(r1.attemptNumber, 3);
    assert.strictEqual(r1.counts.l1, 3);
    assert.deepStrictEqual(plain(start), { l1: 2 }, 'input counts must not mutate');
    const r2 = plain(AQ.nextAttemptNumber(r1.counts, 'l2'));
    assert.strictEqual(r2.attemptNumber, 1);
    assert.strictEqual(r2.counts.l2, 1);
    const bad = plain(AQ.nextAttemptNumber({ l1: NaN }, 'l1'));
    assert.strictEqual(bad.attemptNumber, 1);
});

test('AttemptQueue.enqueue: appends immutable copy with queuedAt and caps at 200', () => {
    const ctx = loadScripts(['attempt-queue.js']);
    const AQ = ctx.window.AttemptQueue;
    assert.strictEqual(AQ.MAX_QUEUE, 200);
    const base = [{ lessonId: 'a', attemptNumber: 1 }];
    const attempt = { lessonId: 'b', attemptNumber: 1, scorePct: 80 };
    const out = plain(AQ.enqueue(base, attempt));
    assert.strictEqual(out.length, 2);
    assert.strictEqual(out[1].lessonId, 'b');
    assert.ok(out[1].queuedAt, 'queuedAt timestamp expected');
    assert.strictEqual(base.length, 1, 'input queue must not mutate');
    assert.strictEqual(attempt.queuedAt, undefined, 'input attempt must not mutate');

    let q = [];
    for (let i = 0; i < 205; i++) q = AQ.enqueue(q, { lessonId: 'x', attemptNumber: i + 1 });
    assert.strictEqual(q.length, 200, 'queue must cap at MAX_QUEUE');
    assert.strictEqual(q[0].attemptNumber, 6, 'oldest entries dropped');
    assert.strictEqual(q[199].attemptNumber, 205);
});

test('AttemptQueue.drain: sends in order, clears on success, stops and retains on failure/rejection', async () => {
    const ctx = loadScripts(['attempt-queue.js']);
    const AQ = ctx.window.AttemptQueue;
    const queue = [{ lessonId: 'a', attemptNumber: 1 }, { lessonId: 'a', attemptNumber: 2 }, { lessonId: 'b', attemptNumber: 1 }];
    const sent = [];
    const ok = await AQ.drain(queue, async (item) => { sent.push(item.attemptNumber + ':' + item.lessonId); return true; });
    assert.deepStrictEqual(sent, ['1:a', '2:a', '1:b']);
    assert.strictEqual(ok.queue.length, 0);
    assert.strictEqual(ok.sent, 3);
    assert.strictEqual(ok.failed, false);

    const sent2 = [];
    const partial = await AQ.drain(queue, async (item) => {
        sent2.push(item.lessonId + item.attemptNumber);
        return item.attemptNumber === 1;
    });
    assert.deepStrictEqual(sent2, ['a1', 'a2'], 'should stop after first false');
    assert.strictEqual(partial.sent, 1);
    assert.strictEqual(partial.failed, true);
    assert.strictEqual(partial.queue.length, 2, 'failed and unsent items retained');
    assert.deepStrictEqual(plain(partial.queue.map(x => x.lessonId + x.attemptNumber)), ['a2', 'b1']);

    const rejected = await AQ.drain(queue, async () => { throw new Error('network'); });
    assert.strictEqual(rejected.sent, 0);
    assert.strictEqual(rejected.failed, true);
    assert.strictEqual(rejected.queue.length, 3);

    const empty = await AQ.drain([], async () => true);
    assert.deepStrictEqual(plain(empty), { queue: [], sent: 0, failed: false });
});

// ---------------------------------------------------------------------------
// Progress merge: attemptCounts
// ---------------------------------------------------------------------------
test('mergeProgress: attemptCounts takes per-lesson max and defaults to empty; reset clears it', () => {
    const ctx = loadScripts(['progress-merge.js', 'attempt-queue.js']);
    const local = {
        completedLessons: ['a'], scores: {}, weakAreas: [], timeSpent: 0, confidenceLevels: {},
        attemptCounts: { l1: 2, l2: 1 }
    };
    const cloud = {
        completedLessons: [], scores: {}, weakAreas: [], timeSpent: 0, confidenceLevels: {},
        attemptCounts: { l1: 5, l3: 4 }
    };
    const merged = plain(ctx.window.mergeProgress(local, cloud));
    assert.deepStrictEqual(merged.attemptCounts, { l1: 5, l2: 1, l3: 4 });
    const noCounts = plain(ctx.window.mergeProgress({ completedLessons: [] }, { completedLessons: [] }));
    assert.deepStrictEqual(noCounts.attemptCounts, {});
});

// ---------------------------------------------------------------------------
// Supabase helpers: recordQuizAttempt boolean, attemptCounts, admin API
// ---------------------------------------------------------------------------
function supabaseCtx(initialRow) {
    let row = initialRow || null;
    const calls = [];
    const fakeClient = {
        auth: {
            getSession: async () => ({ data: { session: { user: { id: 'u1', email: 'admin@example.com', app_metadata: { role: { course_admin: true } } } } } }),
            onAuthStateChange() {},
            signOut: async () => {}
        },
        from(table) {
            const chain = {
                _table: table,
                select() { return this; },
                eq() { return this; },
                order(...args) { calls.push(['order', table, ...args]); return this; },
                limit(n) {
                    calls.push(['limit', table, n]);
                    return {
                        maybeSingle: async () => ({ data: row, error: null }),
                        then(resolve) {
                            var data = Array.isArray(row) ? row : (row ? [row] : []);
                            return Promise.resolve({ data: data, error: null }).then(resolve);
                        }
                    };
                },
                upsert: async (r) => { row = r; return { error: null }; },
                insert: async (r) => {
                    calls.push(['insert', table, r]);
                    return row.__insertError ? { error: new Error('insert failed') } : { error: null };
                }
            };
            return chain;
        },
        async rpc(name, params) {
            calls.push(['rpc', name, params]);
            return { data: [{ lesson_id: params.target_lesson, attempts: 3, distinct_learners: 2, passed: 1, pass_rate: 33.3 }], error: null };
        }
    };
    const ctx = loadScripts(['supabase.js'], {
        QUANTUM_SUPABASE_CONFIG: { url: 'https://example.supabase.co', anonKey: 'test-key', providers: {} },
        supabase: { createClient: () => fakeClient }
    });
    return { ctx, calls, auth: ctx.window.quantumAuth };
}

test('supabase: recordQuizAttempt returns true/false and sends real attempt_number; cloud load returns attemptCounts', async () => {
    const row = {
        completed_lessons: ['a'], scores: { a: 90 }, weak_areas: [], time_spent_seconds: 10, confidence_levels: {},
        blob: { attemptCounts: { a: 4, b: 2 } }
    };
    const { auth, calls } = supabaseCtx(row);
    await new Promise(r => setTimeout(r, 0));
    assert.strictEqual(auth.isSignedIn(), true);

    const ok = await auth.recordQuizAttempt({ lessonId: 'a', attemptNumber: 4, scorePct: 88, passed: true, weakConcepts: [], masteredConcepts: [], questionCount: 10, durationSeconds: 42 });
    assert.strictEqual(ok, true);
    const insert = calls.find(c => c[0] === 'insert' && c[1] === 'quiz_attempts');
    assert.ok(insert, 'insert into quiz_attempts expected');
    assert.strictEqual(insert[2].attempt_number, 4);

    row.__insertError = true;
    const fail = await auth.recordQuizAttempt({ lessonId: 'a', attemptNumber: 5, scorePct: 50, passed: false, weakConcepts: [], masteredConcepts: [], questionCount: 10, durationSeconds: 10 });
    assert.strictEqual(fail, false);

    const loaded = await auth.loadProgressFromCloud();
    assert.deepStrictEqual(plain(loaded.attemptCounts), { a: 4, b: 2 });
    row.blob = {};
    const old = await auth.loadProgressFromCloud();
    assert.deepStrictEqual(plain(old.attemptCounts), {});
});

test('supabase admin: isAdmin, listCohortProgress, getCohortPassRate', async () => {
    const rows = [{ learner_pseudonym: 'abc123', completed_count: 5, scored_lessons_count: 5, weak_count: 2, time_spent_seconds: 600 }];
    const { auth, calls } = supabaseCtx(rows);
    await new Promise(r => setTimeout(r, 0));
    assert.strictEqual(auth.isAdmin(), true, 'admin claim should be detected');
    const list = await auth.listCohortProgress();
    assert.strictEqual(list.error, null);
    assert.deepStrictEqual(plain(list.rows), rows);
    assert.ok(calls.some(c => c[0] === 'order' && c[1] === 'progress_admin_view'));
    assert.ok(calls.some(c => c[0] === 'limit' && c[1] === 'progress_admin_view' && c[2] === 500));

    const pr = await auth.getCohortPassRate('shors_algorithm');
    assert.strictEqual(pr.error, null);
    assert.strictEqual(pr.rows.length, 1);
    assert.strictEqual(pr.rows[0].pass_rate, 33.3);
    assert.deepStrictEqual(plain(calls[calls.length - 1]), ['rpc', 'cohort_pass_rate', { target_lesson: 'shors_algorithm' }]);
});

test('supabase admin: isAdmin false for non-admin/signed-out; helper methods refuse when signed out', async () => {
    const { auth } = supabaseCtx(null);
    // Replace session with non-admin by using a separate context.
    const fakeClient = {
        auth: {
            getSession: async () => ({ data: { session: { user: { id: 'u2', email: 'user@example.com', app_metadata: {} } } } }),
            onAuthStateChange() {}, signOut: async () => {}
        },
        from() { return { select() { return this; }, eq() { return this; }, order() { return this; }, limit() { return this; }, maybeSingle: async () => ({ data: null, error: null }) }; }
    };
    const ctx = loadScripts(['supabase.js'], {
        QUANTUM_SUPABASE_CONFIG: { url: 'https://example.supabase.co', anonKey: 'test-key', providers: {} },
        supabase: { createClient: () => fakeClient }
    });
    const nonAdmin = ctx.window.quantumAuth;
    await new Promise(r => setTimeout(r, 0));
    assert.strictEqual(nonAdmin.isSignedIn(), true);
    assert.strictEqual(nonAdmin.isAdmin(), false);

    // Unconfigured context: signed out
    const off = loadScripts(['supabase.js']);
    assert.strictEqual(off.window.quantumAuth.isConfigured(), false);
    assert.strictEqual(off.window.quantumAuth.isAdmin(), false);
    assert.strictEqual(off.window.quantumAuth.isSignedIn(), false);
    const list = await off.window.quantumAuth.listCohortProgress();
    assert.deepStrictEqual(plain(list.rows), []);
    assert.ok(list.error);
    const pr = await off.window.quantumAuth.getCohortPassRate('a');
    assert.deepStrictEqual(plain(pr.rows), []);
    assert.ok(pr.error);
});

// ---------------------------------------------------------------------------
// Quiz-system -> course.recordQuizAttempt hook
// ---------------------------------------------------------------------------
test('quiz completion calls course.recordQuizAttempt with payload (no direct quantumAuth requirement)', () => {
    const ctx = loadScripts(['quantum-sim.js', 'study-tools.js', 'quiz-system.js']);
    const qs = ctx.window.quizSystem;
    qs.quizContainer = { innerHTML: '' };
    const recorded = [];
    ctx.window.course = {
        recorded: null,
        recordQuizAttempt(payload) { recorded.push(JSON.parse(JSON.stringify(payload))); },
        recordReviewOutcome() {},
        updateStats() {},
        markLessonComplete() {},
        completeCourse() {}
    };
    const q = {
        id: 'x1', type: 'multiple-choice', question: 'Q',
        options: [{ text: 'right', isCorrect: true }, { text: 'wrong', isCorrect: false }],
        explanation: 'e', concept: 'ConceptA'
    };
    qs.startQuiz({ id: 'q', title: 'T', passingScore: 70, questions: [q], _lessonId: 'lesson_x', _levelKey: 'beginner' }, { shuffle: false });
    qs.selectAnswer(0, 0);
    qs.endQuiz();
    assert.strictEqual(recorded.length, 1);
    assert.strictEqual(recorded[0].lessonId, 'lesson_x');
    assert.strictEqual(recorded[0].passed, true);
    assert.strictEqual(recorded[0].questionCount, 1);
    assert.ok(typeof recorded[0].durationSeconds === 'number');
    assert.ok(Array.isArray(recorded[0].weakConcepts));
    assert.ok(Array.isArray(recorded[0].masteredConcepts));
});

// ---------------------------------------------------------------------------
// Admin dashboard page (static contract)
// ---------------------------------------------------------------------------
test('admin.html: auth-gated instructor dashboard over progress_admin_view / cohort_pass_rate', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const html = fs.readFileSync(path.join(__dirname, '..', 'quantum-course', 'admin.html'), 'utf8');
    for (const marker of [
        'Instructor Cohort Dashboard', 'progress_admin_view', 'cohort_pass_rate',
        'renderAuthBar', 'isConfigured()', 'isSignedIn()', 'isAdmin()', 'course_admin',
        'app_metadata', 'adminLessonSelect', 'adminPassRateBtn', 'passRateResult',
        'cohortTableBody', 'adminSummary', 'certCheckBtn', 'certCheckResult',
        'verifyCertificate', 'capstone.html', '25%', '20%', '10%',
        'listCohortProgress', 'getCohortPassRate', 'textContent',
        'src="supabase-config.js"', 'src="course-data.js"', 'src="course-registry.js"',
        'src="study-tools.js"', 'src="supabase.js"'
    ]) {
        assert.ok(html.includes(marker), 'admin.html missing: ' + marker);
    }
    assert.ok(html.indexOf('src="course-registry.js"') < html.indexOf('src="core-curriculum.js"'));
    assert.ok(html.indexOf('src="study-tools.js"') < html.indexOf('src="supabase.js"'));
    assert.ok(!/rows\.forEach\([^)]*\)\s*=>?\s*\{?[^}]*innerHTML\s*=\s*r\./s.test(html), 'dynamic cohort rows must use textContent');
    assert.ok(/no admin UI|not in the current schema|not part of the schema/i.test(html), 'admin page should state schema limitations');
    const setup = fs.readFileSync(path.join(__dirname, '..', 'docs', 'SUPABASE_SETUP.md'), 'utf8');
    assert.ok(setup.includes('admin.html'), 'SUPABASE_SETUP should document admin.html');
    assert.ok(!setup.includes('There\'s no admin UI in this commit'), 'stale no-admin-UI claim must be removed');
    const readme = fs.readFileSync(path.join(__dirname, '..', 'quantum-course', 'README.md'), 'utf8');
    assert.ok(readme.includes('admin.html') && readme.includes('attempt-queue.js'));
});

test('Executive math-depth toggle hides both matrix math and lesson code examples (not quiz snippets)', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const css = fs.readFileSync(path.join(__dirname, '..', 'quantum-course', 'styles.css'), 'utf8');
    const rule = css.match(/body\.hide-math \.math-display,\s*\nbody\.hide-math \.lesson-content pre\s*\{[^}]*\}/);
    assert.ok(rule, 'hide-math rule should target .math-display AND .lesson-content pre');
    assert.ok(/display:\s*none\s*!important/.test(rule[0]));
    assert.ok(!/\.quiz-code/.test(rule[0]), 'quiz code-reading snippets must stay visible');

    const html = fs.readFileSync(path.join(__dirname, '..', 'quantum-course', 'index.html'), 'utf8');
    assert.ok(html.includes('Show math &amp; code examples'), 'toggle label should mention math & code');
    assert.ok(!html.includes('Show matrix math'), 'old label should be gone');

    const ctx = loadScripts(['study-tools.js']);
    const desc = ctx.window.StudyTools.TRACKS.executive.description;
    assert.ok(/math/i.test(desc) && /code/i.test(desc), 'executive track description should mention math and code');
    assert.strictEqual(ctx.window.StudyTools.resolveTrackSettings('executive').showMath, false);
});

test('main.js / index.html wire attempt queue, online flush and attemptCounts persistence', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const main = fs.readFileSync(path.join(__dirname, '..', 'quantum-course', 'main.js'), 'utf8');
    for (const marker of [
        'attemptCounts', 'recordQuizAttempt(attempt)', 'flushQuizAttempts()',
        "window.addEventListener('online'", "quantumCoursePendingAttempts",
        'AQ.nextAttemptNumber', 'AQ.drain', 'AQ.enqueue'
    ]) {
        assert.ok(main.includes(marker), 'main.js missing: ' + marker);
    }
    assert.ok(main.includes('this.flushQuizAttempts();'), 'init/auth should flush queued attempts');
    assert.ok(main.includes('_cloudAttemptCounts'), 'cloud attempt counts must be retained for claimed-queue renumbering');
    assert.ok(main.includes('this.loadProgress().then(() => { this.flushQuizAttempts(); })'), 'initial flush must wait for cloud merge/renumber');
    assert.ok(main.includes('_queueEpoch'), 'reset must invalidate in-flight flushes');
    assert.ok(main.includes('self._queueEpoch !== epochAtCreate'), 'in-flight sends must stop after reset/account change');
    assert.ok(/readQueue: function \(\) \{\s*return self\._queueEpoch === epochAtCreate/.test(main), 'stale drain must not read queue after reset');
    assert.ok(main.includes('if (self._queueEpoch === epochAtCreate) self._writePendingAttempts(q, owner);'), 'stale drain must not write queue after reset');
    assert.ok(main.includes('this._cloudAttemptCounts = null;'), 'sign-out must clear cached cloud counts');
    const html = fs.readFileSync(path.join(__dirname, '..', 'quantum-course', 'index.html'), 'utf8');
    assert.ok(html.indexOf('src="attempt-queue.js"') < html.indexOf('src="main.js"'), 'attempt-queue.js must load before main.js');
    assert.ok(html.indexOf('src="progress-merge.js"') < html.indexOf('src="attempt-queue.js"'), 'attempt-queue.js loads after progress-merge.js');
    const readme = fs.readFileSync(path.join(__dirname, '..', 'quantum-course', 'README.md'), 'utf8');
    assert.ok(readme.includes('Offline quiz-attempt queue') && readme.includes('Instructor dashboard'));
    const smoke = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'browser-smoke.mjs'), 'utf8');
    for (const marker of ['offline quiz attempt queue numbers attempts', 'admin.html renders safely', 'Executive toggle hides lesson math']) {
        assert.ok(smoke.includes(marker), 'smoke suite missing Phase 7 check: ' + marker);
    }
});


test('AttemptQueue: undefined send result is success (compat); owner key + anon claim; renumber conflicts; flusher preserves concurrent enqueues', async () => {
    const ctx = loadScripts(['attempt-queue.js']);
    const AQ = ctx.window.AttemptQueue;

    // undefined (older cached supabase.js) counts as success, not failure
    const undef = await AQ.drain([{ lessonId: 'a', attemptNumber: 1 }], async () => undefined);
    assert.deepStrictEqual(plain(undef), { queue: [], sent: 1, failed: false });

    // per-user storage keys + anonymous queue claim
    assert.strictEqual(AQ.ownerStorageKey('q', null), 'q');
    assert.strictEqual(AQ.ownerStorageKey('q', 'u1'), 'q::user::u1');
    const claimed = plain(AQ.claimAnonymousQueue([{ lessonId: 'a', attemptNumber: 1 }], [{ lessonId: 'b', attemptNumber: 1 }]));
    assert.strictEqual(claimed.userQueue.length, 2);
    assert.strictEqual(claimed.userQueue[0].lessonId, 'b');
    assert.strictEqual(claimed.userQueue[1].lessonId, 'a');
    assert.deepStrictEqual(claimed.anonQueue, []);

    // renumber colliding queued attempts after cloud merge (cloud has 3 attempts of l1)
    const re = plain(AQ.renumberQueue(
        [{ lessonId: 'l1', attemptNumber: 1 }, { lessonId: 'l1', attemptNumber: 2 }, { lessonId: 'l2', attemptNumber: 1 }],
        { l1: 3 },
        { l1: 2, l2: 1 }
    ));
    assert.deepStrictEqual(re.queue.map(q => q.lessonId + ':' + q.attemptNumber), ['l1:4', 'l1:5', 'l2:1']);
    assert.deepStrictEqual(re.attemptCounts, { l1: 5, l2: 1 });

    // concurrent enqueue during an in-flight flush is preserved and sent by a follow-up flush
    let queue = [{ lessonId: 'a', attemptNumber: 1 }];
    const sent = [];
    let releaseFirst;
    const firstGate = new Promise((resolve) => { releaseFirst = resolve; });
    let first = true;
    const flusher = AQ.createAttemptFlusher({
        readQueue: () => queue,
        writeQueue: (q) => { queue = q; },
        send: async (item) => {
            sent.push(item.lessonId + item.attemptNumber);
            if (first) { first = false; await firstGate; }
            return true;
        }
    });
    const p1 = flusher.flush();
    // enqueue B while A's send is pending
    queue = AQ.enqueue(queue, { lessonId: 'b', attemptNumber: 1 });
    const p2 = flusher.flush(); // joins in-flight and flags a follow-up
    releaseFirst();
    await p1;
    const r2 = await p2;
    assert.deepStrictEqual(sent, ['a1', 'b1'], 'B must be sent after A succeeds');
    assert.strictEqual(queue.length, 0, 'queue must end empty (B not lost)');
    assert.strictEqual(r2.sent, 1, 'follow-up flush reports its own sent count');
});

test('progress-merge resetProgressFlow clears attemptCounts, pending queue and certificate dates', async () => {
    const ctx = loadScripts(['progress-merge.js']);
    const m = new Map([
        ['quantumCourseProgress', JSON.stringify({ completedLessons: ['a'], attemptCounts: { a: 3 } })],
        ['quantumCoursePendingAttempts', JSON.stringify([{ lessonId: 'a', attemptNumber: 3 }])],
        ['quantumCourseCertificateDates', JSON.stringify({ beginner: '2026-12-28' })]
    ]);
    const storage = {
        getItem: (k) => (m.has(k) ? m.get(k) : null),
        setItem: (k, v) => m.set(k, String(v))
    };
    let reloaded = 0;
    await ctx.window.resetProgressFlow({
        storage, auth: null, confirmFn: () => true,
        reload: () => { reloaded++; }
    });
    assert.strictEqual(reloaded, 1);
    const cleared = JSON.parse(m.get('quantumCourseProgress'));
    assert.deepStrictEqual(cleared.attemptCounts, {});
    assert.strictEqual(m.get('quantumCoursePendingAttempts'), '[]');
    assert.strictEqual(m.get('quantumCourseCertificateDates'), '{}');
});

test('main.js Phase 7 review hardening: per-owner queue keys, clear on reset, renumber after cloud merge, flusher', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const main = fs.readFileSync(path.join(__dirname, '..', 'quantum-course', 'main.js'), 'utf8');
    for (const marker of [
        '_pendingKeyFor(ownerId)', 'ownerStorageKey', 'claimAnonymousQueue', 'renumberQueue',
        'createAttemptFlusher', 'clearPendingAttempts', '_renumberQueuedAttempts',
        '_attemptFlusherOwner', 'getCurrentUserId'
    ]) {
        assert.ok(main.includes(marker), 'main.js missing hardening: ' + marker);
    }
    const merge = fs.readFileSync(path.join(__dirname, '..', 'quantum-course', 'progress-merge.js'), 'utf8');
    assert.ok(merge.includes("quantumCoursePendingAttempts', '[]'"), 'reset flow should clear pending queue');
    const admin = fs.readFileSync(path.join(__dirname, '..', 'quantum-course', 'admin.html'), 'utf8');
    assert.ok(admin.includes('cohortReqSeq') && admin.includes('passRateSeq'), 'admin should sequence async requests');
    assert.ok(admin.includes('function hideDashboard()'), 'admin should clear prior cohort DOM when hiding dashboard');
    assert.ok(admin.includes('req !== cohortReqSeq || dashboard.hidden'), 'stale cohort response must not render after sign-out');
    assert.ok(/if \(s < 60\) return/.test(admin), 'admin duration formatter should show seconds under a minute');
});
