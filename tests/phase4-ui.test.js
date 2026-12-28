'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadScripts } = require('./helpers/load-course');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

function relLum(hex) {
    const n = hex.replace('#', '');
    const rgb = [0, 2, 4].map(i => parseInt(n.slice(i, i + 2), 16) / 255)
        .map(c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrast(a, b) {
    const la = relLum(a), lb = relLum(b);
    const hi = Math.max(la, lb), lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
}

test('index.html: study tools, mobile tabs, progressbar semantics, dialog markup, script order', () => {
    const html = read('quantum-course/index.html');
    const studyIdx = html.indexOf('src="study-tools.js"');
    const quizIdx = html.indexOf('src="quiz-system.js"');
    assert.ok(studyIdx > 0 && studyIdx < quizIdx, 'study-tools.js must load before quiz-system.js');
    for (const marker of [
        'role="tablist"', 'data-mobile-tab="learn"', 'data-mobile-tab="lab"', 'data-mobile-tab="quiz"',
        'id="trackSelect"', 'id="mathDepthToggle"', 'id="placementBtn"', 'id="certificateCount"',
        'href="certificate.html"', 'id="reviewDueList"', 'id="reviewHeading"', 'id="trackDescription"',
        'role="progressbar"', 'aria-valuemin="0"', 'aria-valuemax="100"', 'aria-valuenow="0"',
        'role="dialog"', 'aria-modal="true"', 'id="completionTitle"'
    ]) {
        assert.ok(html.includes(marker), 'index.html missing: ' + marker);
    }
    assert.ok(/<button type="button" class="close-modal"/.test(html), 'close control should be a real button');
    assert.strictEqual((html.match(/role="dialog"/g) || []).length, 2, 'both modals should be dialogs');
});

test('styles.css: AA contrast on correct/incorrect options, mobile tabs, hide-math, reduced motion', () => {
    const css = read('quantum-course/styles.css');
    for (const [cls, label] of [['correct', 'green'], ['incorrect', 'red'], ['selected', 'selected']]) {
        const rule = css.match(new RegExp('\\.quiz-option\\.' + cls + '\\s*\\{([^}]*)\\}'));
        assert.ok(rule, '.quiz-option.' + cls + ' rule missing');
        const bgLine = (rule[1].match(/background:[^;]*;/) || [''])[0];
        const hexes = bgLine.match(/#[0-9a-fA-F]{6}/g) || [];
        assert.ok(hexes.length >= 2, 'expected gradient hex colors in .quiz-option.' + cls + ' background');
        for (const hex of hexes) {
            const ratio = contrast(hex, '#ffffff');
            assert.ok(ratio >= 4.5, `${label} ${hex} vs white contrast ${ratio.toFixed(2)} < 4.5`);
        }
    }
    for (const marker of [
        '.mobile-tabs', 'display: none', '@media (max-width: 900px)', 'data-mobile-tab="learn"',
        'body.hide-math .math-display', '@media (prefers-reduced-motion: reduce)',
        '.quiz-code', '.quiz-circuit-builder', '.review-due-item'
    ]) {
        assert.ok(css.includes(marker), 'styles.css missing: ' + marker);
    }
});

test('main.js: spaced repetition, placement, tracks, certificates, modals, mobile tabs, progressbar wiring', () => {
    const js = read('quantum-course/main.js');
    for (const marker of [
        'recordReviewOutcome', 'getDueReviews', 'recordQuizOutcome', 'renderDueReviews', 'startReviewForConcept',
        'buildPlacementQuiz', 'startPlacementDiagnostic', 'applyPlacement',
        'resolveTrackSettings', 'initTrackSettings', 'applyTrackSettings', 'setTrack', 'setShowMath',
        'computeEarnedCertificates', 'updateCertificateHint', 'setMobileTab', 'isMobileViewport',
        'openModal', 'closeModal', 'handleModalKeydown', 'getModalFocusable',
        'ensureLabPanelVisible', "setMobileTab('lab')", 'placementSkipped',
        'options.auto', 'auto: true',
        "setAttribute('aria-valuenow'", 'animations.resize', 'data-mobile-tab',
        "setAttribute('role', 'status')", "setAttribute('aria-live', 'polite')",
        'startQuiz(lessonId, options)', 'this.quiz.startQuiz(lesson.quiz, options)'
    ]) {
        assert.ok(js.includes(marker), 'main.js missing: ' + marker);
    }
    const reviewCount = (js.match(/reviewSchedule/g) || []).length;
    assert.ok(reviewCount >= 8, 'reviewSchedule should be persisted/loaded/merged/exported (found ' + reviewCount + ' refs)');
    const skippedCount = (js.match(/placementSkipped/g) || []).length;
    assert.ok(skippedCount >= 8, 'placementSkipped should be persisted/loaded/merged/exported (found ' + skippedCount + ' refs)');
    assert.ok(js.includes('placementSkipped: this.placementSkipped'),
        'certificate hint must receive placementSkipped (parity with certificate page)');
    assert.ok(js.includes('alreadyCompleted'), 'applyPlacement must preserve genuinely completed lessons');
    const passedCount = (js.match(/passedLessons/g) || []).length;
    assert.ok(passedCount >= 8, 'passedLessons should be persisted/loaded/merged/exported (found ' + passedCount + ' refs)');
    assert.ok(js.includes("modal.classList.add('show')") && js.includes("modal.classList.remove('show')"));
    assert.ok(js.includes("e.key === 'Escape'"), 'Escape should close modals');
});

test('quiz-system: placement results call StudyTools.recommendPlacement', () => {
    const js = read('quantum-course/quiz-system.js');
    assert.ok(js.includes('recommendPlacement'), 'quiz-system should use StudyTools.recommendPlacement');
    assert.ok(js.includes('data-action="apply-placement"'));
});

test('certificate.html: earned certificates, verification link mode, print, honest verification note', () => {
    const html = read('quantum-course/certificate.html');
    for (const marker of [
        'styles.css', 'study-tools.js', 'computeEarnedCertificates', 'verifyCertificate', 'certificateCode',
        'learnerName', 'quantumCourseLearnerName', 'quantumCourseCertificateDates', 'window.print()',
        'quiz_attempts', 'progress_admin_view', 'cohort_pass_rate', 'escapeHtml'
    ]) {
        assert.ok(html.includes(marker), 'certificate.html missing: ' + marker);
    }
    assert.ok(!html.includes(".replace(/[<>&]/g, '')"), 'verification banner should use escapeHtml, not strip characters');
    assert.ok(/params\.get\('verify'\)/.test(html), 'verification query mode missing');
    assert.ok(/id="certificateList"/.test(html) && /id="verifyBanner"/.test(html));
});

test('progress-merge.js: reset clears reviewSchedule too', () => {
    const js = read('quantum-course/progress-merge.js');
    assert.ok((js.match(/reviewSchedule/g) || []).length >= 3, 'merge + reset should handle reviewSchedule');
});

test('README: Phase 4 features and links documented', () => {
    const md = read('quantum-course/README.md');
    for (const marker of ['study-tools.js', 'capstone.html', '345 quiz questions']) {
        assert.ok(md.includes(marker), 'README missing: ' + marker);
    }
    assert.ok(/certificate\.html/i.test(md), 'README should link certificate.html');
    assert.ok(/spaced repetition|Due for Review/i.test(md), 'README should mention spaced repetition');
    assert.ok(/placement diagnostic/i.test(md), 'README should mention the placement diagnostic');
});


test('supabase: cloud progress round-trips reviewSchedule and placementSkipped through the blob', async () => {
    let row = null;
    const fakeClient = {
        auth: {
            getSession: async () => ({ data: { session: { user: { id: 'u1', email: 'a@b' } } } }),
            onAuthStateChange() {},
            signOut: async () => {}
        },
        from() {
            return {
                select() { return this; },
                eq() { return this; },
                limit() { return this; },
                maybeSingle: async () => ({ data: row, error: null }),
                upsert: async (r) => { row = r; return { error: null }; },
                insert: async () => ({ error: null })
            };
        }
    };
    const ctx = loadScripts(['supabase.js'], {
        QUANTUM_SUPABASE_CONFIG: { url: 'https://example.supabase.co', anonKey: 'test-key', providers: {} },
        supabase: { createClient: () => fakeClient }
    });
    const auth = ctx.window.quantumAuth;
    assert.strictEqual(auth.isConfigured(), true);
    // supabase.js kicks off an initial getSession() on load; let it settle.
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.strictEqual(auth.isSignedIn(), true, 'fake session should be active');
    const blob = {
        completedLessons: ['a'], scores: { a: 90 }, weakAreas: [], timeSpent: 10, confidenceLevels: { a: 90 },
        reviewSchedule: { A: { lessonId: 'l1', due: 123, step: 0, lastReviewed: 100 } },
        placementSkipped: ['b'], passedLessons: ['a']
    };
    await auth.saveProgressToCloud(blob);
    assert.ok(row && row.blob && row.blob.reviewSchedule && row.blob.reviewSchedule.A,
        'save must include reviewSchedule in the stored blob');
    const loaded = await auth.loadProgressFromCloud();
    assert.deepStrictEqual(JSON.parse(JSON.stringify(loaded.reviewSchedule)), blob.reviewSchedule);
    assert.deepStrictEqual(Array.from(loaded.placementSkipped), ['b']);
    assert.deepStrictEqual(Array.from(loaded.passedLessons), ['a']);
    // Old rows without the newer blob fields still load gracefully.
    row = { completed_lessons: [], scores: {}, weak_areas: [], time_spent_seconds: 0, confidence_levels: {}, blob: {} };
    const old = await auth.loadProgressFromCloud();
    assert.deepStrictEqual(JSON.parse(JSON.stringify(old.reviewSchedule)), {});
    assert.deepStrictEqual(Array.from(old.placementSkipped), []);
    assert.deepStrictEqual(Array.from(old.passedLessons), []);
});
