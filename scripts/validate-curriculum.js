#!/usr/bin/env node
'use strict';
// Run the curriculum validator from Node (CI + local).
// Loads the same scripts in the same order as quantum-course/index.html,
// then calls validateCurriculum(COURSE_DATA) and prints errors/warnings.
// Exits 0 only when there are no errors, no warnings, and no registry errors.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const COURSE_DIR = path.join(__dirname, '..', 'quantum-course');
const DATA_FILES = [
    'quantum-sim.js',
    'course-data.js',
    'course-registry.js',
    'core-curriculum.js',
    'phase3-curriculum.js',
    'quantum-modules.js',
    'phase5-modules.js',
    'phase8-modules.js',
    'genai-extensions.js',
    'practical-examples.js'
];

function makeDomStub() {
    const el = () => ({
        style: {}, classList: { add() {}, remove() {} },
        addEventListener() {}, appendChild() {}, setAttribute() {},
        remove() {}, querySelector() { return null; }, querySelectorAll() { return []; }, click() {}
    });
    return {
        readyState: 'complete',
        getElementById: () => null,
        createElement: () => el(),
        addEventListener: () => {},
        querySelector: () => null,
        querySelectorAll: () => [],
        body: el()
    };
}

function loadCourseInVm() {
    const logs = [];
    const ctx = vm.createContext({
        console: {
            log() {}, warn() {}, error() {}, group() {}, groupEnd() {},
            info() {}
        },
        document: makeDomStub(),
        localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        setTimeout, clearTimeout, setInterval, clearInterval,
        fetch: () => Promise.reject(new Error('no network in validator')),
        location: { reload() {} },
        navigator: { userAgent: 'node-validator' }
    });
    ctx.window = ctx;
    for (const file of DATA_FILES) {
        const full = path.join(COURSE_DIR, file);
        if (!fs.existsSync(full)) {
            throw new Error('Missing data file: ' + full);
        }
        vm.runInContext(fs.readFileSync(full, 'utf8'), ctx, { filename: file });
    }
    return ctx;
}

function main() {
    let ctx;
    try {
        ctx = loadCourseInVm();
    } catch (err) {
        console.error('Curriculum validation FAILED: ' + (err && err.message || err));
        process.exitCode = 1;
        return;
    }
    const result = vm.runInContext(
        'JSON.stringify({ validation: validateCurriculum(COURSE_DATA), registry: (typeof CourseRegistry !== "undefined" ? CourseRegistry.getErrors() : []), meta: (function(){ var n=0,q=0; Object.values(COURSE_DATA.levels).forEach(function(lv){ Object.values(lv.lessons||{}).forEach(function(l){ n++; q += l.quiz.questions.length; }); }); return { lessons: n, questions: q }; })() })',
        ctx, { filename: 'validator-run' }
    );
    const out = JSON.parse(result);
    // validateCurriculum already includes CourseRegistry errors; de-dupe for
    // older/custom curriculums where the script-level concat adds them again.
    const errors = Array.from(new Set(out.validation.errors.concat(out.registry || [])));
    const warnings = out.validation.warnings;
    errors.forEach(e => console.error('ERROR: ' + e));
    warnings.forEach(w => console.warn('WARNING: ' + w));
    if (errors.length || warnings.length) {
        console.error('Curriculum validation FAILED: ' + errors.length + ' error(s), ' + warnings.length + ' warning(s)');
        process.exitCode = 1;
        return;
    }
    console.log('Curriculum validation passed: ' + out.meta.lessons + ' lessons, ' + out.meta.questions + ' questions, 0 errors, 0 warnings.');
}

if (require.main === module) main();
module.exports = { loadCourseInVm, DATA_FILES };
