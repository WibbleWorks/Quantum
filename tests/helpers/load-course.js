'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const COURSE_DIR = path.join(__dirname, '..', '..', 'quantum-course');

// Data files in browser load order (must match index.html).
const DATA_FILES = [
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
        remove() {}, querySelector() { return null; }, click() {}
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

// Load an arbitrary list of quantum-course scripts into a fresh context.
// `extra` is an optional object merged into the sandbox before scripts run
// (e.g. QUANTUM_SUPABASE_CONFIG + a fake `supabase` client).
function loadScripts(files, extra) {
    const ctx = vm.createContext(Object.assign({
        console: { log() {}, warn() {}, error() {}, group() {}, groupEnd() {} },
        document: makeDomStub(),
        localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        setTimeout, clearTimeout, setInterval, clearInterval,
        fetch: () => Promise.reject(new Error('no network in tests')),
        location: { reload() {} },
        navigator: { userAgent: 'node-test' }
    }, extra || {}));
    ctx.window = ctx;
    for (const file of files) {
        const code = fs.readFileSync(path.join(COURSE_DIR, file), 'utf8');
        vm.runInContext(code, ctx, { filename: file });
    }
    return ctx;
}

// Load the full curriculum (all five data files) and return the context.
function loadCourse() {
    return loadScripts(DATA_FILES);
}

// Evaluate an expression in the context and return a plain-JS clone.
// (Cross-realm objects fail deepStrictEqual's prototype check; this avoids it.)
function evalJSON(ctx, expr) {
    return JSON.parse(vm.runInContext('JSON.stringify(' + expr + ')', ctx));
}

module.exports = { loadCourse, loadScripts, evalJSON, COURSE_DIR, DATA_FILES };
