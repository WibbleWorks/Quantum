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
    assert.strictEqual(snapshot.lessons, 29);
    assert.strictEqual(snapshot.questions, 293);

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
    assert.ok(/29 lessons, 293 questions/.test(r.stdout), r.stdout);
});
