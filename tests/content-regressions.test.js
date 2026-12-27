'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { loadCourse, evalJSON, COURSE_DIR } = require('./helpers/load-course');
const fs = require('fs');

function lessonHtml(ctx, level, id) {
    return evalJSON(ctx, `COURSE_DATA.levels.${level}.lessons.${id}.content`);
}
function quizText(ctx, level, id, qid) {
    return evalJSON(ctx, `(function(){ var q = COURSE_DATA.levels.${level}.lessons.${id}.quiz.questions.filter(function (x) { return x.id === '${qid}'; })[0]; return JSON.stringify(q); })()`);
}

test('L24 Fibonacci anyons: three anyons give universal single-qubit gates; no false "four or more" threshold', () => {
    const ctx = loadCourse();
    const html = lessonHtml(ctx, 'phd', 'topological_qc');
    assert.ok(!/requires four or more/.test(html), 'stale false universality threshold present');
    assert.ok(/dense in SU\(2\)/.test(html), 'missing single-qubit universality statement');
    const q3 = quizText(ctx, 'phd', 'topological_qc', 'q3');
    assert.ok(!/requires four or more/.test(q3), 'q3 repeats false threshold');
    assert.ok(/dense in SU\(2\)/.test(q3), 'q3 missing single-qubit universality');
});

test('L25 QAOA: 0.6924 bound attributed to Farhi-Goldstone-Gutmann (2014), not Bittel-Kliesch (2017)', () => {
    const ctx = loadCourse();
    const html = lessonHtml(ctx, 'phd', 'adiabatic_qc_qaoa');
    assert.ok(!/Bittel & Kliesch \(2017\)/.test(html), 'wrong attribution remains in body');
    assert.ok(/Farhi, Goldstone & Gutmann \(2014\)/.test(html) || /Farhi\\u2013Goldstone\\u2013Gutmann \(2014\)|<p>.*0\.6924.*Farhi/.test(html), 'missing correct 0.6924 attribution');
    const q5 = quizText(ctx, 'phd', 'adiabatic_qc_qaoa', 'q5');
    assert.ok(!/Bittel & Kliesch/.test(q5), 'wrong attribution remains in q5');
    assert.ok(/Farhi/.test(q5) && /0\.6924/.test(q5), 'q5 missing correct attribution');
});
