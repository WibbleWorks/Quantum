'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadCourse, loadScripts, evalJSON } = require('./helpers/load-course');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('registry: course-registry.js loads right after course-data.js in all entry points', () => {
    for (const p of ['quantum-course/index.html', 'quantum-course/certificate.html']) {
        const html = read(p);
        const dataIdx = html.indexOf('src="course-data.js"');
        const regIdx = html.indexOf('src="course-registry.js"');
        const coreIdx = html.indexOf('src="core-curriculum.js"');
        assert.ok(dataIdx >= 0 && regIdx > dataIdx && coreIdx > regIdx,
            p + ': load order must be course-data.js -> course-registry.js -> core-curriculum.js');
    }
    const helper = read('tests/helpers/load-course.js');
    assert.ok(helper.indexOf("'course-registry.js'") < helper.indexOf("'core-curriculum.js'"));
});

test('registry: extension data files register through CourseRegistry (no direct lesson mutation)', () => {
    for (const f of ['core-curriculum.js', 'phase3-curriculum.js', 'quantum-modules.js', 'genai-extensions.js', 'practical-examples.js']) {
        const src = read('quantum-course/' + f);
        assert.ok(!/COURSE_DATA\.levels\.\w+\.lessons\.\w+\s*=/.test(src),
            f + ' still directly assigns COURSE_DATA.levels.*.lessons.*');
        assert.ok(!/COURSE_DATA\.levels\.\w+\.description\s*=/.test(src),
            f + ' still directly assigns level description');
        assert.ok(src.includes('CourseRegistry.registerLesson('), f + ' should call CourseRegistry.registerLesson');
    }
});

test('registry: full course loads with 0 errors; duplicate/unknown/mismatched registrations are reported', () => {
    const ctx = loadCourse();
    const errs = evalJSON(ctx, 'CourseRegistry.getErrors()');
    assert.deepStrictEqual(errs, []);
    const snapshot = evalJSON(ctx, `(function(){
        var n = 0, q = 0;
        Object.values(COURSE_DATA.levels).forEach(function (lv) {
            Object.values(lv.lessons || {}).forEach(function (l) { n++; q += l.quiz.questions.length; });
        });
        return { lessons: n, questions: q };
    })()`);
    assert.strictEqual(snapshot.lessons, 33);
    assert.strictEqual(snapshot.questions, 333);

    // Synthetic registry behaviour with a minimal base COURSE_DATA.
    const mini = loadScripts(['course-registry.js']);
    // course-registry requires the lexical COURSE_DATA global; supply via vm eval
    const vm = require('node:vm');
    vm.runInContext("const COURSE_DATA = { levels: { beginner: { name: 'B', lessons: {} }, expert: { name: 'E', lessons: {} } } };", mini);
    const reg = mini.window.CourseRegistry;
    const ok = reg.registerLesson('beginner', { id: 'l1', number: 1, level: 'beginner' });
    assert.ok(ok && ok.id === 'l1');
    assert.deepStrictEqual(JSON.parse(JSON.stringify(reg.getErrors())), []);
    assert.strictEqual(reg.registerLesson('beginner', { id: 'l1', number: 2 }), null, 'duplicate id rejected');
    assert.strictEqual(reg.registerLesson('beginner', { id: 'l2', number: 1 }), null, 'duplicate number rejected');
    assert.strictEqual(reg.registerLesson('nope', { id: 'l3', number: 3 }), null, 'unknown level rejected');
    reg.registerLesson('expert', { id: 'l4', number: 4, level: 'beginner' });
    const errs2 = JSON.parse(JSON.stringify(reg.getErrors()));
    assert.ok(errs2.some(e => /Duplicate lesson id/.test(e)));
    assert.ok(errs2.some(e => /Duplicate lesson number/.test(e)));
    assert.ok(errs2.some(e => /unknown level/.test(e)));
    assert.ok(errs2.some(e => /declares level "beginner" but is registered in bucket "expert"/.test(e)));
    assert.strictEqual(reg.setLevelDescription('beginner', 'Updated'), true);
    assert.strictEqual(vm.runInContext('COURSE_DATA.levels.beginner.description', mini), 'Updated');
    assert.strictEqual(reg.setLevelDescription('missing', 'x'), false);
});

test('CI validator script: exits 0 and reports 0 errors/0 warnings on the real curriculum', () => {
    const { spawnSync } = require('node:child_process');
    const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'validate-curriculum.js')], { encoding: 'utf8' });
    assert.strictEqual(r.status, 0, 'validator script failed: ' + r.stdout + r.stderr);
    assert.ok(/0 errors, 0 warnings/.test(r.stdout), r.stdout);
    assert.ok(/33 lessons, 333 questions/.test(r.stdout), r.stdout);
});

test('README generator: check passes on repo; detects drift on a modified copy; generated block matches data', () => {
    const { spawnSync } = require('node:child_process');
    const os = require('node:os');
    const check = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'generate-readme.js'), '--check'], { encoding: 'utf8' });
    assert.strictEqual(check.status, 0, check.stdout + check.stderr);
    const readme = read('quantum-course/README.md');
    assert.ok(readme.includes('<!-- COURSE_OVERVIEW:START -->') && readme.includes('<!-- COURSE_OVERVIEW:END -->'));
    assert.ok(readme.includes('**33 lessons, 333 quiz questions**'), 'generated counts present');
    assert.ok(readme.includes('capstone.html') && readme.includes('certificate.html'));
    // drift detection on a temp copy
    const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'qreadme-')), 'README.md');
    fs.writeFileSync(tmp, readme.replace('**33 lessons, 333 quiz questions**', '**1 lessons, 1 quiz questions**'));
    const bad = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'generate-readme.js'), '--check', '--file', tmp], { encoding: 'utf8' });
    assert.notStrictEqual(bad.status, 0, 'drifted README should fail --check');
    // generator write mode repairs the copy
    const fix = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'generate-readme.js'), '--file', tmp], { encoding: 'utf8' });
    assert.strictEqual(fix.status, 0, fix.stdout + fix.stderr);
    assert.ok(fs.readFileSync(tmp, 'utf8').includes('**33 lessons, 333 quiz questions**'));
});

test('freshness: lesson header renders Last reviewed badge; CSS + FRESHNESS.md ritual present', () => {
    const js = read('quantum-course/main.js');
    assert.ok(js.includes('freshness-badge') && js.includes("Last reviewed: ${lesson.lastReviewed}"), 'main.js badge missing');
    assert.ok(read('quantum-course/styles.css').includes('.freshness-badge'));
    const doc = read('docs/FRESHNESS.md');
    for (const marker of ['Quarterly refresh ritual', 'lastReviewed', 'npm run validate', 'npm run check:readme', '6 months']) {
        assert.ok(doc.includes(marker), 'FRESHNESS.md missing: ' + marker);
    }
    assert.ok(read('docs/AUTHORING_GUIDE.md').includes('docs/FRESHNESS.md'));
});

test('freshness: time-sensitive lessons carry a recent lastReviewed date and sources', () => {
    const ctx = loadCourse();
    const rows = evalJSON(ctx, `(function(){
        var out = [];
        Object.entries(COURSE_DATA.levels).forEach(function (kv) {
            Object.values(kv[1].lessons || {}).forEach(function (l) {
                if (l.lastReviewed) out.push({ id: l.id, lr: l.lastReviewed, sources: (l.sources || []).length });
            });
        });
        return out;
    })()`);
    const required = ['practical_qiskit', 'practical_cirq', 'practical_pennylane', 'practical_tfq', 'practical_braket', 'cloud_comparison',
        'fault_tolerance_magic_states', 'pqc_migration', 'reading_quantum_claims'];
    for (const id of required) {
        const row = rows.find(r => r.id === id);
        assert.ok(row, id + ' should carry lastReviewed');
        assert.ok(/^2026-(07|08|09|10|11|12)$/.test(row.lr), id + ' lastReviewed must be within 6 months of Dec 2026: ' + row.lr);
        assert.ok(row.sources >= 1, id + ' should carry sources');
    }
});

test('CI: workflow runs unit tests, validator, README check and Playwright smoke suite', () => {
    const wf = read('.github/workflows/ci.yml');
    for (const marker of ['npm test', 'npm run validate', 'npm run check:readme', 'npx playwright install', 'npm run test:smoke']) {
        assert.ok(wf.includes(marker), 'CI workflow missing: ' + marker);
    }
    const smoke = read('scripts/smoke-test.mjs');
    for (const marker of ['course.animations', 'validateCurriculum(COURSE_DATA)', 'Continue', 'mergeProgress', 'keyboard-reachable', 'certificate.html']) {
        assert.ok(smoke.includes(marker), 'smoke script missing coverage marker: ' + marker);
    }
    const pkg = JSON.parse(read('package.json'));
    assert.ok(pkg.scripts['test:smoke']);
    assert.ok(pkg.devDependencies && pkg.devDependencies.playwright, 'playwright devDependency missing');
});

test('legacy distractor upgrade: banned filler phrases are gone from all quiz options', () => {
    const ctx = loadCourse();
    const options = evalJSON(ctx, `(function(){
        var out = [];
        Object.values(COURSE_DATA.levels).forEach(function (lv) {
            Object.values(lv.lessons || {}).forEach(function (l) {
                (l.quiz.questions || []).forEach(function (q) {
                    (q.options || []).forEach(function (o) { if (typeof o.text === 'string') out.push(o.text); });
                });
            });
        });
        return out;
    })()`);
    const banned = [
        'All office software uniformly', 'Video playback', 'Web browsing',
        'To make qubits faster', 'To use less power', 'To run faster',
        'Both use slits', 'No connection', 'Grover avoids interference',
        'Version info confuses learners', 'No versions needed; APIs are stable forever',
        'Is the number large?', 'What is the vendor logo?', 'Is the demo video impressive?',
        'What is the exact ROI percentage to memorize?', 'Numbers are always wrong', 'Dates do not matter',
        'A circuit with no parameters', 'QBM needs no data', 'QBM is always faster', 'QBM uses no parameters',
        'A misprint; vendor case studies are always wrong',
        'Replace every classical computer with a quantum computer',
        'Outlaw all encryption until the migration is complete',
        'A classical perceptron with quantum branding', 'None exist; hybrid QML is impossible'
    ];
    const hits = [];
    for (const text of options) {
        for (const bad of banned) {
            if (text === bad) hits.push(bad + ' :: ' + text);
        }
    }
    assert.deepStrictEqual(hits, [], 'filler distractors still present: ' + hits.join(' | '));
});

test('legacy PQC quiz item uses FIPS names (ML-KEM / ML-DSA / SLH-DSA)', () => {
    const ctx = loadCourse();
    const q9 = evalJSON(ctx, `(function(){
        var l = COURSE_DATA.levels.phd.lessons.quantum_societal_impact;
        var q = l.quiz.questions.filter(function (x) { return x.id === 'q9'; })[0];
        return q ? JSON.stringify(q) : null;
    })()`);
    assert.ok(q9 && /ML-KEM/.test(q9) && /ML-DSA/.test(q9) && /SLH-DSA/.test(q9), 'L18 q9 should use FIPS names');
});
