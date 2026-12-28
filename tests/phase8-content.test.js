'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadCourse, evalJSON } = require('./helpers/load-course');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

function lessonData(ctx, id) {
    return evalJSON(ctx, `(function () {
        var found = null;
        ['beginner','intermediate','advanced','expert','phd'].forEach(function (k) {
            var lv = COURSE_DATA.levels[k];
            if (lv && lv.lessons && lv.lessons['${id}']) found = { level: k, l: lv.lessons['${id}'] };
        });
        return found ? {
            level: found.level, id: found.l.id, number: found.l.number, title: found.l.title,
            prerequisites: found.l.prerequisites, passingScore: found.l.quiz.passingScore,
            questions: found.l.quiz.questions, concepts: found.l.concepts, content: found.l.content,
            lastReviewed: found.l.lastReviewed, sources: found.l.sources
        } : null;
    })()`);
}

test('M9 Quantum Sensing Primer (L34): structure, content, crisp accuracy', () => {
    const ctx = loadCourse();
    const l = lessonData(ctx, 'quantum_sensing');
    assert.ok(l, 'quantum_sensing missing');
    assert.strictEqual(l.id, 'quantum_sensing');
    assert.strictEqual(l.number, 34);
    assert.strictEqual(l.level, 'expert');
    assert.deepStrictEqual(l.prerequisites, ['quantum_mechanics_intro']);
    assert.strictEqual(l.passingScore, 85);
    assert.ok(Array.isArray(l.questions) && l.questions.length === 12, 'need 12 questions, got ' + (l.questions && l.questions.length));
    assert.ok(l.questions.some(q => q.type === 'multi-select'), 'need a multi-select question');
    assert.ok(l.questions.some(q => q.type === 'ordering'), 'need an ordering question');
    assert.ok(Array.isArray(l.sources) && l.sources.length >= 3, 'need >=3 sources');
    assert.ok(/^\d{4}-(0[1-9]|1[0-2])$/.test(l.lastReviewed), 'YYYY-MM');
    const currentMonth = new Date().toISOString().slice(0, 7);
    const [cy, cm] = currentMonth.split('-').map(Number);
    const cutoffIdx = cy * 12 + (cm - 1) - 6;
    const cutoffMonth = Math.floor(cutoffIdx / 12) + '-' + String((cutoffIdx % 12) + 1).padStart(2, '0');
    assert.ok(l.lastReviewed >= cutoffMonth && l.lastReviewed <= currentMonth,
        'lastReviewed must be within the 6-month window ending ' + currentMonth + ': ' + l.lastReviewed);
    const ids = new Set();
    for (const q of l.questions) {
        assert.ok(q.concept && l.concepts.includes(q.concept), 'concept not in list: ' + q.concept);
        assert.ok(q.explanation && q.explanation.length > 15, q.id + ' lacks explanation');
        assert.ok(!ids.has(q.id), 'duplicate q id ' + q.id);
        ids.add(q.id);
        const t = q.type || 'multiple-choice';
        if (t === 'multiple-choice' || t === 'code-reading') {
            assert.strictEqual(q.options.filter(o => o.isCorrect).length, 1, q.id + ' needs one correct');
        }
        if (t === 'multi-select') {
            const c = q.options.filter(o => o.isCorrect).length;
            assert.ok(c >= 1 && c < q.options.length, q.id + ' degenerate multi-select');
        }
        if (t === 'ordering') {
            const orders = q.options.map(o => o.order);
            assert.deepStrictEqual(orders.slice().sort((a, b) => a - b), q.options.map((_, i) => i));
            assert.notDeepStrictEqual(orders, q.options.map((_, i) => i), q.id + ' display order must be scrambled');
            assert.ok(orders.some((v, i) => i > 0 && v < orders[i - 1]), q.id + ' display order must not be ascending');
        }
    }
    for (const marker of ["What you'll build", "Let's compute", 'Common misconception', 'Why this matters']) {
        assert.ok(l.content.includes(marker), 'missing content marker: ' + marker);
    }
    for (const term of ['atomic clock', 'optical lattice', 'Ramsey', 'Mach-Zehnder', 'gravimeter',
        'magnetometer', 'NV centre', 'SQUID', 'squeezing', 'standard quantum limit', 'Heisenberg limit',
        'QED-C', 'networked sensing', 'clock network', '1e-18', '1.1 × 10', '1.58 × 10', 'no-cloning']) {
        assert.ok(l.content.toLowerCase().includes(term.toLowerCase()), 'M9 missing term: ' + term);
    }
    for (const concept of ['Atomic Clocks', 'Ramsey Interferometry', 'Atom Interferometry', 'Magnetometry',
        'Quantum Limits & Squeezing', 'Distributed Quantum Sensing', 'Quantum Sensing Landscape']) {
        assert.ok(l.concepts.includes(concept), 'missing concept: ' + concept);
    }
    assert.ok(/does not mean|No\./.test(l.content), 'common misconception refuted');
    assert.ok(/30 billion years/.test(l.content), 'clock precision age wording corrected');
    assert.ok(/NOON states/.test(l.content) && /spin-squeezed/.test(l.content), 'GHZ/NOON vs spin-squeezed distinction present');
    assert.ok(!/SQUIDs (are|is) the most sensitive/.test(l.content), 'avoid overbroad SQUID claim');
    assert.ok(/among the most sensitive magnetometers/.test(l.content), 'SQUID claim qualified');
    assert.ok(/lab-grade SERF OPMs can rival or exceed typical SQUID sensitivities/.test(l.content), 'OPM comparison qualified');
    assert.ok(/no-cloning forbids copying an arbitrary unknown state/.test(l.content), 'no-cloning wording precise');
    assert.ok(/even after entanglement with the return is lost/.test(l.content), 'quantum illumination nuance present');
    const q3 = l.questions.find(q => q.id === 'q3');
    assert.ok(q3.options.some(o => o.isCorrect && /10\^-16/.test(o.text)), 'q3 redshift calculation option');
});

test('M9 wiring: phase8-modules.js loads after phase5-modules.js and before genai-extensions.js everywhere', () => {
    for (const p of ['quantum-course/index.html', 'quantum-course/certificate.html', 'quantum-course/admin.html']) {
        const html = read(p);
        const p5 = html.indexOf('src="phase5-modules.js"');
        const p8 = html.indexOf('src="phase8-modules.js"');
        const genai = html.indexOf('src="genai-extensions.js"');
        assert.ok(p5 >= 0 && p8 > p5 && genai > p8, p + ' script order wrong');
    }
    for (const p of ['tests/helpers/load-course.js', 'scripts/validate-curriculum.js']) {
        const s = read(p);
        assert.ok(s.includes("'phase5-modules.js',") && s.indexOf("'phase5-modules.js'") < s.indexOf("'phase8-modules.js'"));
        assert.ok(s.indexOf("'phase8-modules.js'") < s.indexOf("'genai-extensions.js'"));
    }
    const ctx = loadCourse();
    assert.deepStrictEqual(evalJSON(ctx, 'CourseRegistry.getErrors()'), []);
    const counts = evalJSON(ctx, `(function(){
        var n = 0, q = 0;
        Object.values(COURSE_DATA.levels).forEach(function (lv) {
            Object.values(lv.lessons || {}).forEach(function (l) { n++; q += l.quiz.questions.length; });
        });
        return { lessons: n, questions: q };
    })()`);
    assert.strictEqual(counts.lessons, 34);
    assert.strictEqual(counts.questions, 345);
});

test('Capstone Tiers 2-3: admin grading reference + verify-samples covers both new samples', () => {
    const admin = read('quantum-course/admin.html');
    for (const marker of ['Capstone grading reference (Tiers 1–3)', 'Tier 1 — Bell pair', 'Tier 2 — Grover', 'Tier 3 — VQC',
        '30%', '25%', '10%', 'capstone.html']) {
        assert.ok(admin.includes(marker), 'admin capstone grading reference missing: ' + marker);
    }
    const verify = read('scripts/verify-samples.py');
    for (const marker of ['"capstone-grover"', '"capstone-vqc"', 'capstone_grover', 'capstone_vqc',
        'check("capstone-grover"', 'check("capstone-vqc"', 'all 10 executable samples']) {
        assert.ok(verify.includes(marker), 'verify-samples.py missing: ' + marker);
    }
    // Verify-samples must actually pass with the pinned venv when available.
    const venv = '/tmp/qcourse-venv/bin/python';
    if (fs.existsSync(venv)) {
        const { spawnSync } = require('node:child_process');
        const r = spawnSync(venv, [path.join(ROOT, 'scripts', 'verify-samples.py')], { encoding: 'utf8', timeout: 120000 });
        assert.strictEqual(r.status, 0, 'verify-samples.py failed:\n' + r.stdout + r.stderr);
        assert.ok(/all 10 executable samples \+ 4 cloud syntax checks passed/.test(r.stdout), r.stdout);
    }
});

test('freshness report: 2026-12 audit passes, future months flag stale, missing metadata is reported, CI runs check:freshness', () => {
    const { buildFreshnessReport, cutoffFor, REQUIRED_TIME_SENSITIVE } = require('../scripts/check-freshness.js');
    assert.strictEqual(cutoffFor('2026-12'), '2026-06');
    assert.strictEqual(cutoffFor('2027-03'), '2026-09');
    assert.strictEqual(cutoffFor('2027-01'), '2026-07');
    assert.strictEqual(REQUIRED_TIME_SENSITIVE.length, 26);
    assert.ok(REQUIRED_TIME_SENSITIVE.includes('quantum_sensing'));

    const r = buildFreshnessReport({ levels: { expert: { lessons: {
        quantum_sensing: { id: 'quantum_sensing', number: 34, title: 'Sensing', lastReviewed: '2026-12', sources: ['a'] },
        old_lesson: { id: 'old_lesson', number: 1, title: 'Old', lastReviewed: '2025-01', sources: ['a'] },
        future_lesson: { id: 'future_lesson', number: 3, title: 'Future', lastReviewed: '2027-06', sources: ['a'] },
        no_sources: { id: 'no_sources', number: 4, title: 'NoS', lastReviewed: '2026-12', sources: [] },
        practical_qiskit: { id: 'practical_qiskit', number: 2, title: 'NoSources', lastReviewed: '2026-12', sources: [] }
    } } } }, '2026-12');
    assert.strictEqual(r.datedCount, 5);
    assert.deepStrictEqual(r.stale.map(s => s.id).sort(), ['future_lesson', 'old_lesson']);
    assert.ok(r.missing.some(m => m.id === 'practical_qiskit' && /sources/.test(m.reason)), 'missing sources reported');
    assert.ok(r.missing.some(m => m.id === 'no_sources' && /sources/.test(m.reason)), 'non-required dated lesson missing sources reported');
    assert.ok(r.missing.some(m => m.id === 'practical_cirq' && /not found/.test(m.reason)), 'missing required lesson reported');
    assert.strictEqual(r.ok, false);

    // Required lesson present but without lastReviewed / invalid date is reported.
    const r2 = buildFreshnessReport({ levels: { expert: { lessons: {
        practical_qiskit: { id: 'practical_qiskit', number: 1, title: 'NoDate', sources: ['s'] },
        practical_cirq: { id: 'practical_cirq', number: 2, title: 'BadDate', lastReviewed: '2026-13', sources: ['s'] }
    } } } }, '2026-12');
    assert.ok(r2.missing.some(m => m.id === 'practical_qiskit' && /missing or invalid lastReviewed/.test(m.reason)),
        'required lesson without date reported');
    assert.ok(r2.missing.some(m => m.id === 'practical_cirq' && /missing or invalid lastReviewed/.test(m.reason)),
        'required lesson with invalid date reported');

    const { spawnSync } = require('node:child_process');
    const pass = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-freshness.js'), '--month', '2026-12'], { encoding: 'utf8' });
    assert.strictEqual(pass.status, 0, pass.stdout + pass.stderr);
    assert.ok(/dated lessons: 26/.test(pass.stdout), pass.stdout);
    assert.ok(/stale.*: 0/.test(pass.stdout), pass.stdout);
    assert.ok(/missing metadata or sources: 0/.test(pass.stdout), pass.stdout);
    const json = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-freshness.js'), '--month', '2026-12', '--json'], { encoding: 'utf8' });
    assert.strictEqual(json.status, 0, json.stderr);
    const parsed = JSON.parse(json.stdout);
    assert.strictEqual(parsed.datedCount, 26);
    assert.strictEqual(parsed.stale.length, 0);
    assert.strictEqual(parsed.missing.length, 0);
    const fail = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-freshness.js'), '--month', '2028-01'], { encoding: 'utf8' });
    assert.notStrictEqual(fail.status, 0, 'future month should fail when dated lessons are stale');
    assert.ok(/STALE: quantum_sensing/.test(fail.stdout), fail.stdout + fail.stderr);
    const failJson = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-freshness.js'), '--month', '2028-01', '--json'], { encoding: 'utf8' });
    assert.notStrictEqual(failJson.status, 0, '--json must also exit nonzero on stale lessons');
    assert.ok(JSON.parse(failJson.stdout).stale.length > 0);
    const missingVal = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check-freshness.js'), '--month'], { encoding: 'utf8' });
    assert.notStrictEqual(missingVal.status, 0, '--month without value must fail');
    const pkg = JSON.parse(read('package.json'));
    assert.ok(pkg.scripts['check:freshness']);
    const ci = read('.github/workflows/ci.yml');
    assert.ok(ci.includes('npm run check:freshness'));
    const doc = read('docs/FRESHNESS.md');
    for (const marker of ['npm run check:freshness', 'Quarterly refresh log', '2026-12-28', 'March 2027', '34 lessons', '26 time-sensitive']) {
        assert.ok(doc.includes(marker), 'FRESHNESS.md missing: ' + marker);
    }
});


test('Phase 8 smoke coverage: M9 + capstone tiers checks present and counted', () => {
    const smoke = read('scripts/browser-smoke.mjs');
    const checks = [...smoke.matchAll(/await check\('([^']+)'/g)].map(m => m[1]);
    assert.ok(checks.includes('M9 Quantum Sensing (L34) renders content and starts its quiz'));
    assert.ok(checks.includes('capstone.html renders Tiers 1-3 with their starter code blocks'));
    assert.strictEqual(checks.length, 17, 'smoke suite should register exactly 17 checks');
    assert.ok(/^\/\/  17\. no uncaught page errors during the run$/m.test(smoke), 'smoke header should list check 17');
    assert.ok(smoke.includes("code[data-sample]"), 'capstone smoke check must target tagged sample blocks');
});
