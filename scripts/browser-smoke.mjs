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
//  11. no uncaught page errors during the run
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
            assert.ok(info.lessons >= 29 && info.questions >= 293, 'lessons/questions loaded');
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

        await check('placement diagnostic: 10 questions, applies recommendation, skips earlier levels (no certs)', async () => {
            await page.goto(baseUrl + '/index.html', { waitUntil: 'load' });
            await page.waitForFunction(() => typeof window.course !== 'undefined');
            const out = await page.evaluate(async () => {
                localStorage.removeItem('quantumCourseProgress');
                window.course.completedLessons = new Set();
                window.course.scores = {};
                window.course.weakAreas = [];
                window.course.confidenceLevels = {};
                window.course.reviewSchedule = {};
                window.course.placementSkipped = [];
                window.course.passedLessons = [];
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
                await new Promise(r => setTimeout(r, 60));
                const earned = window.StudyTools.computeEarnedCertificates(
                    { completedLessons: Array.from(window.course.completedLessons), placementSkipped: window.course.placementSkipped },
                    COURSE_DATA
                ).map(c => c.levelKey);
                return {
                    started, applyLevel,
                    currentLesson: window.course.currentLessonId,
                    skipped: window.course.placementSkipped.slice().sort(),
                    passed: window.course.passedLessons.slice(),
                    earned,
                    hint: document.getElementById('certificateCount').textContent
                };
            });
            assert.deepEqual(out.started, { isPlacement: true, count: 10 });
            assert.equal(out.applyLevel, 'intermediate');
            assert.equal(out.currentLesson, 'single_qubit_gates');
            assert.deepEqual(out.skipped, ['quantum_mechanics_intro', 'superposition_qubits', 'wave_particle_duality']);
            assert.deepEqual(out.passed, []);
            assert.deepEqual(out.earned, [], 'placement-skipped level must not earn a certificate');
            assert.equal(out.hint, '', 'sidebar certificate hint must match earned count');
        });

        await check('spaced repetition: weak concept schedules a due review and starts a concept re-quiz', async () => {
            await page.goto(baseUrl + '/index.html', { waitUntil: 'load' });
            await page.waitForFunction(() => typeof window.course !== 'undefined');
            const out = await page.evaluate(async () => {
                localStorage.removeItem('quantumCourseProgress');
                window.course.reviewSchedule = {};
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
                await new Promise(r => setTimeout(r, 300));
                const qs = window.quizSystem;
                return {
                    dueInDays, label,
                    requiz: qs.requizMode,
                    concepts: qs.selectedConcepts,
                    lesson: window.course.currentLessonId,
                    qCount: qs.currentQuiz ? qs.currentQuiz.questions.length : 0
                };
            });
            assert.equal(out.dueInDays, 1);
            assert.ok(out.label && /Quantum Measurement/.test(out.label), 'due review button missing: ' + out.label);
            assert.equal(out.requiz, true);
            assert.deepEqual(out.concepts, ['Quantum Measurement']);
            assert.equal(out.lesson, 'quantum_mechanics_intro');
            assert.ok(out.qCount >= 1);
        });

        await check('Phase 5 lessons (L30-L33) render content and start quizzes', async () => {
            await page.goto(baseUrl + '/index.html', { waitUntil: 'load' });
            await page.waitForFunction(() => typeof window.course !== 'undefined');
            const rows = await page.evaluate(async () => {
                const ids = ['ai_quantum_both_directions', 'quantum_software_stack', 'quantum_networking', 'quantum_careers'];
                const out = [];
                for (const id of ids) {
                    await window.course.showLesson(id);
                    const titleEl = document.querySelector('.lesson-title');
                    const sections = document.querySelectorAll('.lesson-content .lesson-section').length;
                    const startBtn = Array.from(document.querySelectorAll('button')).find(b => /Start Knowledge Check/.test(b.textContent));
                    window.course.startQuiz(id);
                    const q = window.quizSystem.currentQuiz;
                    out.push({
                        id,
                        title: titleEl ? titleEl.textContent.trim() : null,
                        sections,
                        hasStart: !!startBtn,
                        qCount: q ? q.questions.length : 0,
                        rendered: document.querySelectorAll('.quiz-option').length > 0
                    });
                }
                return out;
            });
            for (const row of rows) {
                assert.ok(row.title && row.title.length > 3, row.id + ' title missing');
                assert.ok(row.sections >= 6, row.id + ' expected >=6 sections, got ' + row.sections);
                assert.equal(row.hasStart, true, row.id + ' Start Knowledge Check button missing');
                assert.ok(row.qCount >= 6, row.id + ' quiz should sample >=6 questions, got ' + row.qCount);
                assert.equal(row.rendered, true, row.id + ' quiz options not rendered');
            }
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
