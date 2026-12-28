#!/usr/bin/env node
// Browser smoke tests for the quantum course (Playwright + an in-process
// static server). Runs the bugs that once shipped broken in the Dec-2026
// review §7.5 plus a few Phase 4/5 surfaces:
//   1. course.animations is non-null and the validator reports 0/0 in-browser
//   2. Continue-Learning button fires (quiz results -> container reset)
//   3. multi-select / ordering questions are keyboard-reachable and keyboard-
//      activatable
//   4. sign-in merge preserves local progress (mergeProgress + reload)
//   5. certificate page renders an earned certificate and verify link
//   6. Phase 5 widgets work (M5 statevector memory, M8 role matcher)
//   7. freshness badge renders only for lessons with lastReviewed
//   8. placement diagnostic (10 Qs, apply recommendation, skipped levels excluded from certs)
//   9. spaced repetition (due review schedules + concept re-quiz)
//  10. Phase 5 lessons L30-L33 render content and start quizzes
//  11. offline quiz-attempt queue: real attempt numbers + ordered flush
//  12. attempt queue is scoped per signed-in account (shared browser)
//  13. admin.html renders safely when Supabase is not configured
//  14. Executive toggle hides lesson math/code but not quiz code-reading snippets
//  15. M9 Quantum Sensing (L34) renders content and starts its quiz
//  16. capstone.html renders Tiers 1-3 with starter code blocks
//  17. no uncaught page errors during the run
// Note: this filename intentionally avoids Node's `*-test.mjs` discovery
// pattern so `npm test` (node --test) never launches a browser.
// Usage: npm run test:smoke   (requires `npx playwright install chromium`)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COURSE_DIR = path.join(__dirname, '..', 'quantum-course');
const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon'
};

function startServer() {
    return new Promise((resolve) => {
        const server = http.createServer((req, res) => {
            let rel;
            try {
                rel = decodeURIComponent((req.url || '/').split('?')[0]);
            } catch (e) {
                res.writeHead(400); res.end('bad request'); return;
            }
            if (rel === '/') rel = '/index.html';
            const full = path.resolve(COURSE_DIR, '.' + rel);
            if (full !== COURSE_DIR && !full.startsWith(COURSE_DIR + path.sep)) { res.writeHead(403); res.end('forbidden'); return; }
            fs.readFile(full, (err, data) => {
                if (err) { res.writeHead(404); res.end('not found'); return; }
                res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
                res.end(data);
            });
        });
        server.listen(0, '127.0.0.1', () => {
            const { port } = server.address();
            resolve({ server, baseUrl: 'http://127.0.0.1:' + port });
        });
    });
}

async function main() {
    const { server, baseUrl } = await startServer();
    let browser = null;
    const results = [];
    let failed = false;
    try {
        // Launch inside try so a missing browser/Playwright install still closes
        // the HTTP server and exits non-zero instead of hanging CI.
        browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
        const context = await browser.newContext();
        const page = await context.newPage();
        const pageErrors = [];
        page.on('pageerror', (err) => pageErrors.push(String(err)));
        // Keep smoke tests offline/deterministic: abort external requests (Supabase CDN).
        await page.route('**/*', (route) => {
            const url = route.request().url();
            if (url.startsWith(baseUrl) || url.startsWith('data:')) return route.continue();
            return route.abort();
        });

        async function check(name, fn) {
            try {
                await fn();
                console.log('  PASS ' + name);
                results.push({ name, ok: true });
            } catch (err) {
                console.error('  FAIL ' + name + ': ' + (err && err.stack || err));
                results.push({ name, ok: false });
                failed = true;
            }
        }

        async function freshIndex() {
            await page.evaluate(() => { try { localStorage.clear(); } catch (e) { /* ignore */ } }).catch(() => {});
            await page.goto(baseUrl + '/index.html', { waitUntil: 'load' });
            await page.waitForFunction(() => typeof window.course !== 'undefined' && typeof window.quizSystem !== 'undefined');
            await page.evaluate(() => {
                window.course.completedLessons = new Set();
                window.course.scores = {};
                window.course.weakAreas = [];
                window.course.confidenceLevels = {};
                window.course.reviewSchedule = {};
                window.course.placementSkipped = [];
                window.course.passedLessons = [];
                window.course.buildNavigation();
                window.course.updateProgress();
                window.course.renderDueReviews();
                window.course.updateCertificateHint();
                const qs = window.quizSystem;
                if (qs) {
                    qs.currentQuiz = null;
                    qs.userAnswers = [];
                    qs.score = 0;
                    qs.levelStats = {};
                    qs.requizMode = false;
                    qs.selectedConcepts = null;
                }
            });
        }

        await page.goto(baseUrl + '/index.html', { waitUntil: 'load' });
        await page.waitForFunction(() => typeof window.course !== 'undefined' && typeof window.quizSystem !== 'undefined');

        await check('animations non-null + validator 0/0 + lessons loaded', async () => {
            const info = await page.evaluate(() => {
                const v = validateCurriculum(COURSE_DATA);
                let lessons = 0, questions = 0;
                Object.values(COURSE_DATA.levels).forEach(lv => Object.values(lv.lessons || {}).forEach(l => { lessons++; questions += l.quiz.questions.length; }));
                return { animations: window.course.animations !== null, errors: v.errors, warnings: v.warnings, lessons, questions, registryErrors: CourseRegistry.getErrors() };
            });
            assert.equal(info.animations, true);
            assert.deepEqual(info.errors, []);
            assert.deepEqual(info.warnings, []);
            assert.deepEqual(info.registryErrors, []);
            assert.ok(info.lessons >= 34 && info.questions >= 345, 'lessons/questions loaded');
        });

        await check('Continue Learning button fires (quiz results -> reset)', async () => {
            const out = await page.evaluate(async () => {
                window.course.startQuiz('quantum_mechanics_intro');
                window.quizSystem.endQuiz();
                const btn = document.querySelector('[data-action="continue-learning"]');
                const hadBtn = !!btn;
                if (btn) btn.click();
                return { hadBtn, text: document.getElementById('quizContainer').innerText };
            });
            assert.equal(out.hadBtn, true, 'results screen should render Continue Learning');
            assert.ok(/Select a lesson/.test(out.text), 'Continue Learning should reset quiz container');
        });

        await check('MS / ordering questions are keyboard-reachable and keyboard-activatable', async () => {
            const out = await page.evaluate(() => {
                const qs = window.quizSystem;
                const lesson = COURSE_DATA.levels.intermediate.lessons.quantum_circuits;
                qs.startQuiz(lesson.quiz, { subsetSize: 20, shuffle: false });
                const list = qs.currentQuiz.questions;
                const ordIdx = list.findIndex(q => q.type === 'ordering');
                qs.currentQuestionIndex = ordIdx;
                qs._pendingOrder = [];
                qs.renderQuestion();
                const option = document.querySelector('.quiz-option');
                const role = option.getAttribute('role');
                const tabindex = option.getAttribute('tabindex');
                option.focus();
                option.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
                const ordPlaced = qs._pendingOrder.length;
                const msIdx = list.findIndex(q => q.type === 'multi-select');
                qs.currentQuestionIndex = msIdx;
                qs.renderQuestion();
                const msOpt = document.querySelector('.quiz-option');
                const msRole = msOpt.getAttribute('role');
                msOpt.focus();
                msOpt.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
                const msSelected = qs._pendingMultiSelect.length;
                return { role, tabindex, ordPlaced, msRole, msSelected };
            });
            assert.equal(out.role, 'checkbox');
            assert.equal(out.tabindex, '0');
            assert.equal(out.ordPlaced, 1);
            assert.equal(out.msRole, 'checkbox');
            assert.equal(out.msSelected, 1);
        });

        await check('sign-in merge preserves local progress (mergeProgress + reload)', async () => {
            const out = await page.evaluate(() => {
                const local = {
                    completedLessons: ['quantum_mechanics_intro', 'superposition_qubits'],
                    scores: { quantum_mechanics_intro: 90 },
                    weakAreas: [], timeSpent: 42, confidenceLevels: {}, reviewSchedule: {}, placementSkipped: [], passedLessons: []
                };
                const cloud = {
                    completedLessons: [], scores: {}, weakAreas: [], timeSpent: 0,
                    confidenceLevels: {}, reviewSchedule: {}, placementSkipped: [], passedLessons: []
                };
                const merged = window.mergeProgress(local, cloud);
                localStorage.setItem('quantumCourseProgress', JSON.stringify(local));
                return { completed: merged.completedLessons, score: merged.scores.quantum_mechanics_intro };
            });
            assert.deepEqual(out.completed.slice().sort(), ['quantum_mechanics_intro', 'superposition_qubits']);
            assert.equal(out.score, 90);
            await page.reload({ waitUntil: 'load' });
            await page.waitForFunction(() => typeof window.course !== 'undefined');
            const after = await page.evaluate(() => Array.from(window.course.completedLessons).sort());
            assert.deepEqual(after, ['quantum_mechanics_intro', 'superposition_qubits']);
        });

        await check('certificate page renders earned certificate and verify link', async () => {
            await page.evaluate(() => {
                localStorage.setItem('quantumCourseProgress', JSON.stringify({
                    completedLessons: ['quantum_mechanics_intro', 'wave_particle_duality', 'superposition_qubits'],
                    scores: {}, weakAreas: [], timeSpent: 0, confidenceLevels: {}, reviewSchedule: {}, placementSkipped: [], passedLessons: []
                }));
                localStorage.setItem('quantumCourseLearnerName', 'Smoke Tester');
                localStorage.removeItem('quantumCourseCertificateDates');
            });
            await page.goto(baseUrl + '/certificate.html', { waitUntil: 'load' });
            const info = await page.evaluate(() => {
                const card = document.querySelector('.cert-card');
                const link = card ? card.querySelector('.cert-links a') : null;
                return { cards: document.querySelectorAll('.cert-card').length, href: link ? link.getAttribute('href') : null };
            });
            assert.equal(info.cards, 1);
            assert.ok(info.href && info.href.startsWith('certificate.html?verify='));
            await page.goto(baseUrl + '/' + info.href, { waitUntil: 'load' });
            const banner = await page.evaluate(() => document.getElementById('verifyBanner').className);
            assert.ok(banner.includes('valid') && !banner.includes('invalid'));
        });

        await check('Phase 5 module widgets work (M5 statevector memory, M8 role matcher)', async () => {
            await page.goto(baseUrl + '/index.html', { waitUntil: 'load' });
            await page.waitForFunction(() => typeof window.course !== 'undefined');
            const out = await page.evaluate(async () => {
                await window.course.showLesson('quantum_software_stack');
                const mem = window.computeStatevectorMemory(30);
                const input = document.getElementById('memQubits');
                input.value = '30';
                window.runMemoryCalc();
                const result = document.getElementById('memResult').textContent;
                const role = window.recommendQuantumRole(['policy']);
                return { gib: Math.round(mem.gib), result, role: role.role };
            });
            assert.equal(out.gib, 16);
            assert.ok(/16 GiB/.test(out.result), out.result);
            assert.ok(/policy|compliance/i.test(out.role), out.role);
            await page.goto(baseUrl + '/index.html', { waitUntil: 'load' });
            await page.waitForFunction(() => typeof window.course !== 'undefined');
        });

        await check('freshness badge renders only for lessons with lastReviewed', async () => {
            await page.goto(baseUrl + '/index.html', { waitUntil: 'load' });
            await page.waitForFunction(() => typeof window.course !== 'undefined');
            const out = await page.evaluate(async () => {
                await window.course.showLesson('practical_qiskit');
                const withBadge = document.querySelector('.freshness-badge');
                const withText = withBadge ? withBadge.textContent : null;
                await window.course.showLesson('quantum_mechanics_intro');
                const withoutBadge = document.querySelector('.freshness-badge');
                return { withText, without: !!withoutBadge };
            });
            assert.ok(out.withText && /Last reviewed: \d{4}-\d{2}/.test(out.withText), 'badge missing: ' + out.withText);
            assert.equal(out.without, false, 'lesson without lastReviewed must not render a badge');
        });

        await check('placement diagnostic: 10 questions, applies recommendation, skipped levels excluded from certs', async () => {
            await freshIndex();
            const pre = await page.evaluate(() => {
                window.course.startPlacementDiagnostic();
                const qs = window.quizSystem;
                const started = { isPlacement: !!qs.currentQuiz._placement, count: qs.currentQuiz.questions.length };
                qs.levelStats = {
                    beginner: { correct: 2, total: 2 },
                    intermediate: { correct: 0, total: 2 }
                };
                qs.showPlacementResults(0, false);
                const applyBtn = qs.quizContainer.querySelector('[data-action="apply-placement"]');
                const applyLevel = applyBtn ? applyBtn.getAttribute('data-level') : null;
                if (applyBtn) applyBtn.click();
                return { started, applyLevel };
            });
            assert.deepEqual(pre.started, { isPlacement: true, count: 10 });
            assert.equal(pre.applyLevel, 'intermediate');
            await page.waitForFunction(() => window.course.currentLessonId === 'single_qubit_gates');
            const out = await page.evaluate(() => {
                const earned = window.StudyTools.computeEarnedCertificates(
                    { completedLessons: Array.from(window.course.completedLessons), placementSkipped: window.course.placementSkipped },
                    COURSE_DATA
                ).map(c => c.levelKey);
                const hintBefore = document.getElementById('certificateCount').textContent;
                // Mark a genuinely passed level (intermediate) complete; it should earn a cert
                // while the placement-skipped beginner level still does not.
                ['single_qubit_gates', 'multi_qubit_gates', 'quantum_circuits'].forEach(id => {
                    window.course.markLessonComplete(id, 90, []);
                });
                const earned2 = window.StudyTools.computeEarnedCertificates(
                    { completedLessons: Array.from(window.course.completedLessons), placementSkipped: window.course.placementSkipped },
                    COURSE_DATA
                ).map(c => c.levelKey);
                const hintAfter = document.getElementById('certificateCount').textContent;
                return {
                    currentLesson: window.course.currentLessonId,
                    skipped: window.course.placementSkipped.slice().sort(),
                    passedBefore: Array.from(window.course.passedLessons).length,
                    earned, hintBefore, earned2, hintAfter
                };
            });
            assert.equal(out.currentLesson, 'single_qubit_gates');
            assert.deepEqual(out.skipped, ['quantum_mechanics_intro', 'superposition_qubits', 'wave_particle_duality']);
            assert.deepEqual(out.earned, [], 'placement-skipped level must not earn a certificate');
            assert.equal(out.hintBefore, '', 'sidebar hint must match zero earned certificates');
            assert.deepEqual(out.earned2, ['intermediate'], 'genuinely passed level earns its certificate; skipped beginner does not');
            assert.equal(out.hintAfter, '(1)', 'sidebar hint must match the earned certificate count');
        });

        await check('spaced repetition: weak concept schedules a due review and starts a concept re-quiz', async () => {
            await freshIndex();
            const pre = await page.evaluate(() => {
                window.course.recordReviewOutcome({
                    lessonId: 'quantum_mechanics_intro',
                    weakConcepts: ['Quantum Measurement'],
                    masteredConcepts: [],
                    concepts: ['Quantum Measurement']
                });
                const saved = JSON.parse(localStorage.getItem('quantumCourseProgress') || '{}');
                const savedEntry = saved.reviewSchedule ? saved.reviewSchedule['Quantum Measurement'] : null;
                const dueInDays = savedEntry ? Math.round((savedEntry.due - Date.now()) / 86400000) : null;
                // Force the live schedule entry due (the saved copy above is only inspected).
                const live = window.course.reviewSchedule['Quantum Measurement'];
                if (live) live.due = Date.now() - 1000;
                window.course.renderDueReviews();
                const btn = document.querySelector('#reviewDueList .review-due-item');
                const label = btn ? btn.textContent : null;
                if (btn) btn.click();
                return { dueInDays, label };
            });
            assert.equal(pre.dueInDays, 1);
            assert.ok(pre.label && /Quantum Measurement/.test(pre.label), 'due review button missing: ' + pre.label);
            await page.waitForFunction(() => {
                const qs = window.quizSystem;
                return qs.requizMode === true && Array.isArray(qs.selectedConcepts) &&
                    qs.selectedConcepts.includes('Quantum Measurement') && !!qs.currentQuiz;
            });
            const out = await page.evaluate(() => {
                const qs = window.quizSystem;
                return {
                    requiz: qs.requizMode,
                    concepts: qs.selectedConcepts,
                    lesson: window.course.currentLessonId,
                    qCount: qs.currentQuiz ? qs.currentQuiz.questions.length : 0
                };
            });
            assert.equal(out.requiz, true);
            assert.deepEqual(out.concepts, ['Quantum Measurement']);
            assert.equal(out.lesson, 'quantum_mechanics_intro');
            assert.ok(out.qCount >= 1);
        });

        await check('Phase 5 lessons (L30-L33) render their own content and start quizzes', async () => {
            await freshIndex();
            const expected = {
                ai_quantum_both_directions: 'AI × Quantum: Both Directions',
                quantum_software_stack: 'The Quantum Software Stack Lab',
                quantum_networking: 'Quantum Networking & Distributed Quantum Computing',
                quantum_careers: 'Careers in Quantum'
            };
            const rows = await page.evaluate(async (expected) => {
                const out = [];
                for (const id of Object.keys(expected)) {
                    window.quizSystem.currentQuiz = null;
                    await window.course.showLesson(id);
                    const titleEl = document.querySelector('#lessonContainer .lesson-header .lesson-title');
                    const sections = document.querySelectorAll('#lessonContainer .lesson-content .lesson-section').length;
                    const startBtn = Array.from(document.querySelectorAll('#lessonContainer button'))
                        .find(b => /Start Knowledge Check/.test(b.textContent));
                    const activeLesson = window.course.currentLessonId;
                    window.course.startQuiz(id);
                    const q = window.quizSystem.currentQuiz;
                    out.push({
                        id,
                        title: titleEl ? titleEl.textContent.trim() : null,
                        activeLesson,
                        quizLessonId: q ? q._lessonId : null,
                        sections,
                        hasStart: !!startBtn,
                        qCount: q ? q.questions.length : 0,
                        rendered: document.querySelectorAll('#quizContainer .quiz-option').length > 0
                    });
                }
                return out;
            }, expected);
            for (const row of rows) {
                assert.equal(row.activeLesson, row.id, row.id + ' showLesson did not activate');
                assert.equal(row.title, expected[row.id], row.id + ' rendered title mismatch');
                assert.ok(row.sections >= 6, row.id + ' expected >=6 sections, got ' + row.sections);
                assert.equal(row.hasStart, true, row.id + ' Start Knowledge Check button missing');
                assert.equal(row.quizLessonId, row.id, row.id + ' quiz not stamped to lesson');
                assert.ok(row.qCount >= 6, row.id + ' quiz should sample >=6 questions, got ' + row.qCount);
                assert.equal(row.rendered, true, row.id + ' quiz options not rendered');
            }
            await freshIndex();
        });

        await check('offline quiz attempt queue numbers attempts and flushes in order', async () => {
            await freshIndex();
            const out = await page.evaluate(async () => {
                window.course.recordQuizAttempt({ lessonId: 'quantum_mechanics_intro', scorePct: 80, passed: true, weakConcepts: [], masteredConcepts: [], questionCount: 10, durationSeconds: 12 });
                window.course.recordQuizAttempt({ lessonId: 'quantum_mechanics_intro', scorePct: 70, passed: false, weakConcepts: ['C'], masteredConcepts: [], questionCount: 10, durationSeconds: 9 });
                const queued = JSON.parse(localStorage.getItem('quantumCoursePendingAttempts') || '[]');
                const saved = JSON.parse(localStorage.getItem('quantumCourseProgress') || '{}');
                const sent = [];
                window.quantumAuth = {
                    isConfigured: () => true,
                    isSignedIn: () => true,
                    getCurrentUserId: () => 'smoke-user',
                    recordQuizAttempt: async (item) => { sent.push(JSON.parse(JSON.stringify(item))); return true; }
                };
                const res = await window.course.flushQuizAttempts();
                let remaining = 0;
                try { remaining = JSON.parse(localStorage.getItem('quantumCoursePendingAttempts') || '[]').length; } catch (e) { remaining = -1; }
                return {
                    queuedNums: queued.map(q => q.attemptNumber),
                    count: saved.attemptCounts ? saved.attemptCounts.quantum_mechanics_intro : null,
                    sentNums: sent.map(s => s.attemptNumber),
                    sentLessons: sent.map(s => s.lessonId),
                    resSent: res.sent,
                    resFailed: !!res.failed,
                    remaining
                };
            });
            assert.deepEqual(out.queuedNums, [1, 2]);
            assert.equal(out.count, 2);
            assert.deepEqual(out.sentNums, [1, 2]);
            assert.deepEqual(out.sentLessons, ['quantum_mechanics_intro', 'quantum_mechanics_intro']);
            assert.equal(out.resSent, 2);
            assert.equal(out.resFailed, false);
            assert.equal(out.remaining, 0);
            await freshIndex();
        });

        await check('attempt queue is scoped per signed-in account (shared browser)', async () => {
            await freshIndex();
            const out = await page.evaluate(async () => {
                // Seed one attempt for user A and one anonymous (signed-out) attempt.
                // Pretend the cloud already holds two attempts of the anonymous
                // lesson, so the claimed attempt must be renumbered to 3.
                window.course._writePendingAttempts([{ lessonId: 'quantum_mechanics_intro', attemptNumber: 1 }], 'userA');
                window.course._writePendingAttempts([{ lessonId: 'wave_particle_duality', attemptNumber: 1 }], null);
                window.course._cloudAttemptCounts = { wave_particle_duality: 2 };
                const sentB = [];
                window.quantumAuth = {
                    isConfigured: () => true, isSignedIn: () => true, getCurrentUserId: () => 'userB',
                    saveProgressToCloud: async () => {},
                    recordQuizAttempt: async (item) => { sentB.push(JSON.parse(JSON.stringify(item))); return true; }
                };
                const resB = await window.course.flushQuizAttempts();
                const afterB = {
                    anonLeft: JSON.parse(localStorage.getItem('quantumCoursePendingAttempts') || '[]').length,
                    userAQueue: JSON.parse(localStorage.getItem('quantumCoursePendingAttempts::user::userA') || '[]').length,
                    userBQueue: JSON.parse(localStorage.getItem('quantumCoursePendingAttempts::user::userB') || '[]').length
                };
                const sentA = [];
                window.quantumAuth = {
                    isConfigured: () => true, isSignedIn: () => true, getCurrentUserId: () => 'userA',
                    saveProgressToCloud: async () => {},
                    recordQuizAttempt: async (item) => { sentA.push(JSON.parse(JSON.stringify(item))); return true; }
                };
                const resA = await window.course.flushQuizAttempts();
                return {
                    sentB: sentB.map(s => s.lessonId + ':' + s.attemptNumber), resBSent: resB.sent,
                    afterB,
                    sentA: sentA.map(s => s.lessonId), resASent: resA.sent,
                    userAQueueAfter: JSON.parse(localStorage.getItem('quantumCoursePendingAttempts::user::userA') || '[]').length
                };
            });
            assert.deepEqual(out.sentB, ['wave_particle_duality:3'], 'user B should receive only the claimed anonymous attempt, renumbered past cloud counts');
            assert.equal(out.resBSent, 1);
            assert.deepEqual(out.afterB, { anonLeft: 0, userAQueue: 1, userBQueue: 0 });
            assert.deepEqual(out.sentA, ['quantum_mechanics_intro'], 'user A should receive only their own queued attempt');
            assert.equal(out.resASent, 1);
            assert.equal(out.userAQueueAfter, 0);
            await freshIndex();
        });

        await check('admin.html renders safely when cloud sync is not configured', async () => {
            await page.goto(baseUrl + '/admin.html', { waitUntil: 'load' });
            await page.waitForFunction(() => typeof window.quantumAuth !== 'undefined');
            const out = await page.evaluate(() => {
                const status = document.getElementById('adminStatus');
                const dashboard = document.getElementById('adminDashboard');
                const authBar = document.getElementById('adminAuthBar');
                return {
                    title: document.title,
                    statusText: status ? status.textContent : null,
                    dashboardHidden: dashboard ? dashboard.hidden : null,
                    authBarText: authBar ? authBar.textContent : null
                };
            });
            assert.ok(/Instructor Dashboard/i.test(out.title), out.title);
            assert.ok(/not configured/i.test(out.statusText || ''), 'status should explain missing cloud config: ' + out.statusText);
            assert.equal(out.dashboardHidden, true, 'dashboard must stay hidden without admin session');
            assert.ok(/Cloud sync off/i.test(out.authBarText || ''), 'auth bar should show Cloud sync off: ' + out.authBarText);
        });

        await check('Executive toggle hides lesson math + code examples while quiz code-reading stays visible', async () => {
            await freshIndex();
            const out = await page.evaluate(async () => {
                await window.course.showLesson('practical_qiskit');
                const pre = document.querySelector('#lessonContainer .lesson-content pre');
                const select = document.getElementById('trackSelect');
                const toggle = document.getElementById('mathDepthToggle');
                select.value = 'executive';
                select.dispatchEvent(new Event('change'));
                const preHidden = pre ? getComputedStyle(pre).display : null;
                const toggleUnchecked = toggle.checked === false;
                // Start a practical_qiskit quiz and render its code-reading question
                // while hide-math is still active.
                window.course.startQuiz('practical_qiskit', { subsetSize: 20, shuffle: false });
                const qs = window.quizSystem;
                const codeIdx = qs.currentQuiz.questions.findIndex(q => q.type === 'code-reading');
                qs.currentQuestionIndex = codeIdx;
                qs.renderQuestion();
                const codeEl = document.querySelector('#quizContainer .quiz-code');
                const codeDisplay = codeEl ? getComputedStyle(codeEl).display : null;
                toggle.checked = true;
                toggle.dispatchEvent(new Event('change'));
                const preShown = pre ? getComputedStyle(pre).display : null;
                return { preHidden, toggleUnchecked, codeDisplay, preShown, codeIdx };
            });
            assert.equal(out.preHidden, 'none', 'Executive should hide lesson code examples');
            assert.equal(out.toggleUnchecked, true);
            assert.ok(out.codeIdx >= 0, 'practical_qiskit should have a code-reading question');
            assert.notEqual(out.codeDisplay, 'none', 'quiz code-reading snippet must remain visible');
            assert.notEqual(out.preShown, 'none', 'toggling show-math back on restores lesson code examples');
            await freshIndex();
        });

        await check('M9 Quantum Sensing (L34) renders content and starts its quiz', async () => {
            await freshIndex();
            const out = await page.evaluate(async () => {
                await window.course.showLesson('quantum_sensing');
                const titleEl = document.querySelector('#lessonContainer .lesson-header .lesson-title');
                const content = document.querySelector('#lessonContainer .lesson-content');
                const sections = content ? content.querySelectorAll('.lesson-section').length : 0;
                const text = content ? content.textContent : '';
                window.course.startQuiz('quantum_sensing');
                const q = window.quizSystem.currentQuiz;
                const quizContainer = document.getElementById('quizContainer');
                const qText = quizContainer ? quizContainer.querySelector('.quiz-question') : null;
                const optionEls = quizContainer ? quizContainer.querySelectorAll('.quiz-options .quiz-option') : [];
                const pool = COURSE_DATA.levels.expert.lessons.quantum_sensing.quiz.questions.length;
                return {
                    title: titleEl ? titleEl.textContent.trim() : null,
                    sections,
                    text,
                    activeLesson: window.course.currentLessonId,
                    quizLessonId: q ? q._lessonId : null,
                    qCount: q ? q.questions.length : 0,
                    pool,
                    qText: qText ? qText.textContent.trim() : null,
                    optionCount: optionEls.length
                };
            });
            assert.ok(/Quantum Sensing/i.test(out.title || ''), 'title=' + out.title);
            assert.equal(out.activeLesson, 'quantum_sensing');
            assert.ok(out.sections >= 6, 'sections=' + out.sections);
            for (const term of ['Ramsey', 'atom interferometer', 'gravimeter', 'SQUID', 'squeezing', 'QED-C']) {
                assert.ok(out.text.toLowerCase().includes(term.toLowerCase()), 'M9 content missing: ' + term);
            }
            assert.equal(out.quizLessonId, 'quantum_sensing');
            assert.equal(out.pool, 12, 'M9 pool should contain 12 questions');
            assert.equal(out.qCount, 6, 'startQuiz should sample the default 6-question subset');
            assert.ok(out.qText && out.qText.length > 5, 'quiz question should render in the DOM: ' + out.qText);
            assert.ok(out.optionCount >= 2, 'quiz options should render in the DOM: ' + out.optionCount);
            await freshIndex();
        });

        await check('capstone.html renders Tiers 1-3 with their starter code blocks', async () => {
            await page.goto(baseUrl + '/capstone.html', { waitUntil: 'load' });
            const out = await page.evaluate(() => {
                const ids = ['tier-1', 'tier-2', 'tier-3'];
                const headings = ids.map(id => {
                    const sec = document.getElementById(id);
                    const h = sec ? sec.querySelector('h2') : null;
                    return h ? h.textContent.trim() : null;
                });
                const links = Array.from(document.querySelectorAll('nav.capstone-nav a[href^="#tier-"]'))
                    .map(a => a.getAttribute('href'));
                const samples = Array.from(document.querySelectorAll('pre code[data-sample]')).map(c => c.getAttribute('data-sample'));
                const missingTargets = links.filter(href => !document.querySelector(href));
                const h1s = document.querySelectorAll('h1').length;
                return { headings, links, samples, missingTargets, h1s };
            });
            assert.ok(/Tier 1/i.test(out.headings[0] || '') && /Bell/i.test(out.headings[0] || ''), 'tier-1 heading');
            assert.ok(/Tier 2/i.test(out.headings[1] || '') && /Grover/i.test(out.headings[1] || ''), 'tier-2 heading');
            assert.ok(/Tier 3/i.test(out.headings[2] || '') && /Variational|VQC/i.test(out.headings[2] || ''), 'tier-3 heading');
            assert.deepEqual(out.links, ['#tier-1', '#tier-2', '#tier-3']);
            assert.deepEqual(out.missingTargets, []);
            assert.deepEqual(out.samples, ['capstone-noise', 'capstone-grover', 'capstone-vqc'],
                'expected the 3 tagged starter code blocks');
            assert.equal(out.h1s, 1);
        });

        await check('no uncaught page errors during smoke run', async () => {
            assert.deepEqual(pageErrors, []);
        });
    } finally {
        if (browser) {
            try { await browser.close(); } catch (e) { /* ignore */ }
        }
        server.close();
    }
    const failedCount = results.filter(r => !r.ok).length;
    console.log('\nsmoke-test: ' + (results.length - failedCount) + '/' + results.length + ' checks passed');
    if (failed) process.exitCode = 1;
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
