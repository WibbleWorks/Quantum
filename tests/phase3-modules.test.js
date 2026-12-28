'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadCourse, evalJSON } = require('./helpers/load-course');

function lessonData(ctx, id) {
    return evalJSON(ctx, `(function () {
        var found = null;
        ['beginner','intermediate','advanced','expert','phd'].forEach(function (k) {
            var lv = COURSE_DATA.levels[k];
            if (lv && lv.lessons && lv.lessons['${id}']) found = { level: k, l: lv.lessons['${id}'] };
        });
        return found ? { level: found.level, id: found.l.id, number: found.l.number, title: found.l.title, prerequisites: found.l.prerequisites, passingScore: found.l.quiz.passingScore, questions: found.l.quiz.questions, concepts: found.l.concepts, content: found.l.content, lastReviewed: found.l.lastReviewed, sources: found.l.sources } : null;
    })()`);
}

function assertLessonBasics(l, expected) {
    assert.ok(l, expected.id + ' missing');
    assert.strictEqual(l.id, expected.id);
    assert.strictEqual(l.number, expected.number);
    assert.strictEqual(l.level, expected.level || 'expert');
    assert.deepStrictEqual(l.prerequisites, expected.prereq);
    assert.strictEqual(l.passingScore, 85);
    assert.ok(Array.isArray(l.questions) && l.questions.length >= 10, 'need >=10 questions');
    assert.ok(l.questions.some(q => q.type === 'multi-select'), 'need a multi-select question');
    assert.ok(l.questions.some(q => q.type === 'ordering'), 'need an ordering question');
    for (const q of l.questions) {
        assert.ok(q.concept && l.concepts.includes(q.concept), `concept "${q.concept}" not in concepts`);
        assert.ok(q.explanation && q.explanation.length > 15, `question ${q.id} lacks explanation`);
        if ((q.type || 'multiple-choice') === 'multiple-choice') {
            assert.strictEqual(q.options.filter(o => o.isCorrect).length, 1, `MC ${q.id} must have one correct`);
        } else if (q.type === 'multi-select') {
            const correct = q.options.filter(o => o.isCorrect).length;
            assert.ok(correct >= 2, `MS ${q.id} needs >=2 correct options`);
            assert.ok(q.options.length - correct >= 1, `MS ${q.id} needs >=1 incorrect option`);
        } else if (q.type === 'ordering') {
            const orders = q.options.map(o => o.order).sort((a, b) => a - b);
            assert.deepStrictEqual(orders, q.options.map((_, i) => i), `ordering ${q.id} orders must be contiguous 0..n-1`);
        }
    }
    for (const marker of ["What you'll build", "Let's compute", 'Common misconception', 'Why this matters']) {
        assert.ok(l.content.includes(marker), `${expected.id} missing content marker ${marker}`);
    }
    assert.strictEqual(l.lastReviewed, '2026-12');
    assert.ok(Array.isArray(l.sources) && l.sources.length >= 3, 'need >=3 sources');
    return l;
}

test('M1 Fault Tolerance & Magic States (L27): structure, content, calculator helper', () => {
    const ctx = loadCourse();
    const l = assertLessonBasics(lessonData(ctx, 'fault_tolerance_magic_states'), {
        id: 'fault_tolerance_magic_states', number: 27, prereq: ['quantum_error_correction']
    });
    for (const term of ['magic state', 'cultivation', 'distillation', 'lattice surgery', 'real-time decoding',
        'Gidney', 'Starling', 'Apollo', 'Sol', 'IonQ', 'DARPA', '99.99%', '1,600',
        'three independent experiments across two hardware modalities']) {
        assert.ok(l.content.includes(term), 'M1 missing term: ' + term);
    }
    assert.ok(!l.content.includes('trapped-ion'), 'M1 must not claim trapped-ion below-threshold (fact base: superconducting + neutral-atom)');
    for (const id of ['magicLQ', 'magicT', 'magicYield', 'magicBudgetResult']) {
        assert.ok(l.content.includes('id="' + id + '"'), 'M1 missing calculator DOM id ' + id);
    }
    const budget = ctx.window.computeMagicBudget(100, 1000, 8);
    assert.strictEqual(budget.totalT, 100000);
    assert.strictEqual(budget.attempts, 1250000);
    assert.strictEqual(budget.yieldPct, 8);
    assert.ok(Math.abs(budget.factorySecondsAt1PerMicrosecond - 1.25) < 1e-9);
    // Edge cases: yields are clamped to the valid [0.01, 100]% range.
    assert.strictEqual(ctx.window.computeMagicBudget(100, 1000, 0).yieldPct, 0.01);
    assert.strictEqual(ctx.window.computeMagicBudget(100, 1000, -5).yieldPct, 0.01);
    assert.strictEqual(ctx.window.computeMagicBudget(100, 1000, NaN).yieldPct, 0.01);
    assert.strictEqual(ctx.window.computeMagicBudget(100, 1000, 0.001).yieldPct, 0.01);
    assert.ok(ctx.window.computeMagicBudget(100, 1000, 0).attempts >= 1000000000);
    assert.strictEqual(ctx.window.computeMagicBudget(100, 1000, 200).yieldPct, 100);
    assert.strictEqual(ctx.window.computeMagicBudget(100, 1000, 200).attempts, 100000);
    const zeroLQ = ctx.window.computeMagicBudget(NaN, 1000, 8);
    assert.strictEqual(zeroLQ.totalT, 0);
    assert.strictEqual(zeroLQ.attempts, 0);
    // DOM handler: default values, clamped yield display, NaN-free output.
    const els = {
        magicLQ: { value: '100' }, magicT: { value: '1000' },
        magicYield: { value: '8' }, magicBudgetResult: { textContent: '' }
    };
    ctx.document.getElementById = (id) => els[id] || null;
    ctx.window.runMagicBudget();
    let out = els.magicBudgetResult.textContent;
    assert.ok(/1,?250,?000/.test(out), 'should show 1,250,000 attempts: ' + out);
    assert.ok(out.includes('1.25'), 'should show 1.25 factory-seconds: ' + out);
    assert.ok(out.includes('8%'), 'should show effective yield 8%: ' + out);
    assert.ok(!out.includes('clamped'), 'valid yield should not be flagged as clamped');
    els.magicYield.value = '0';
    els.magicBudgetResult.textContent = '';
    ctx.window.runMagicBudget();
    out = els.magicBudgetResult.textContent;
    assert.ok(out.includes('0.01%') && out.includes('clamped'), 'zero yield must show clamped effective yield: ' + out);
    assert.ok(!out.includes('at 0%'), 'must not display the raw out-of-range yield as effective: ' + out);
    els.magicYield.value = '';
    els.magicBudgetResult.textContent = '';
    ctx.window.runMagicBudget();
    out = els.magicBudgetResult.textContent;
    assert.ok(!out.includes('NaN'), 'NaN yield must not leak NaN into output: ' + out);
    assert.ok(out.includes('input was empty'), 'empty yield input should be described as empty: ' + out);
    els.magicYield.value = '200';
    els.magicBudgetResult.textContent = '';
    ctx.window.runMagicBudget();
    out = els.magicBudgetResult.textContent;
    assert.ok(out.includes('100%') && out.includes('clamped'), 'over-100 yield must clamp to 100%: ' + out);
});

test('M2 PQC & Migration Playbook (L28): structure, content, scenario quiz', () => {
    const ctx = loadCourse();
    const l = assertLessonBasics(lessonData(ctx, 'pqc_migration'), {
        id: 'pqc_migration', number: 28, prereq: ['shors_algorithm']
    });
    for (const term of ['Harvest-Now-Decrypt-Later', 'Mosca', 'FIPS 203', 'FIPS 204', 'FIPS 205', 'HQC',
        'CNSA 2.0', 'EO 14412', 'OMB M-26-15', '2030', '2031', '2035', 'Anthropic', 'Lean 4',
        'Cloudflare', 'cryptographic agility']) {
        assert.ok(l.content.includes(term), 'M2 missing term: ' + term);
    }
    assert.ok(l.questions.some(q => /medical records|records|your org/i.test(q.question)),
        'M2 should include at least one scenario-based question');
    const cnsaIdx = l.content.indexOf('<strong>CNSA 2.0</strong>');
    assert.ok(cnsaIdx >= 0, 'CNSA 2.0 standards bullet missing');
    const cnsaPara = l.content.slice(cnsaIdx, cnsaIdx + 700);
    assert.ok(cnsaPara.includes('not approved'), 'CNSA 2.0 bullet must state SLH-DSA is not approved for NSS');
    const q7 = l.questions.find(q => q.id === 'q7');
    assert.ok(q7.explanation.includes('not approved'), 'q7 explanation must not imply SLH-DSA is approved under CNSA 2.0');
    assert.ok(!l.content.includes('SLH-DSA and stateful hash-based'), 'CNSA 2.0 must not list SLH-DSA as approved');
});

test('M3 Reading Quantum Claims Critically (L29): structure, ledger content, autopsy quiz', () => {
    const ctx = loadCourse();
    const l = assertLessonBasics(lessonData(ctx, 'reading_quantum_claims'), {
        id: 'reading_quantum_claims', number: 29, prereq: ['quantum_algorithms_1']
    });
    for (const term of ['Sycamore', 'Jiuzhang', 'Quantum Echoes', 'OTOC', 'verifiable', 'supremacy',
        'physical', 'logical', 'QML', '13,000', 'falsif', 'ledger']) {
        assert.ok(l.content.includes(term), 'M3 missing term: ' + term);
    }
});

test('M7 Capstone Tiers 1–3: page, verified samples, tier rubrics, nav + README links', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const root = path.join(__dirname, '..');
    const html = fs.readFileSync(path.join(root, 'quantum-course', 'capstone.html'), 'utf8');
    for (const marker of ['Capstone Project Track', 'Tier 1', 'Tier 2', 'Tier 3', 'Bell', 'Grover',
        'barren plateau', 'StatevectorSampler', 'AerSimulator', 'NoiseModel', 'depolarizing_error',
        'PennyLane', 'pennylane', 'amplitude', 'Rubric', 'Deliverables', 'Self-check', 'styles.css',
        'id="tier-1"', 'id="tier-2"', 'id="tier-3"', 'href="#tier-2"', 'href="#tier-3"']) {
        assert.ok(html.includes(marker), 'capstone.html missing: ' + marker);
    }
    const main = fs.readFileSync(path.join(root, 'quantum-course', 'main.js'), 'utf8');
    assert.ok(main.includes('capstone.html'), 'main.js should link the capstone page');
    const readme = fs.readFileSync(path.join(root, 'quantum-course', 'README.md'), 'utf8');
    assert.ok(readme.includes('capstone.html'), 'README should link the capstone page');
    assert.ok(/Capstone Tiers 1[–-]3/.test(readme), 'README should describe Capstone Tiers 1-3');
    const verify = fs.readFileSync(path.join(root, 'scripts', 'verify-samples.py'), 'utf8');
    for (const marker of ['capstone-noise', 'capstone-grover', 'capstone-vqc', 'StatevectorSampler', 'NoiseModel', 'pennylane']) {
        assert.ok(verify.includes(marker), 'verify-samples.py missing capstone marker: ' + marker);
    }
    // Every executable capstone sample in verify-samples.py must match the tagged code block on the page.
    const blocks = {};
    for (const m of html.matchAll(/<pre><code data-sample="([^"]+)">([\s\S]*?)<\/code><\/pre>/g)) {
        blocks[m[1]] = m[2];
    }
    const names = ['capstone-noise', 'capstone-grover', 'capstone-vqc'];
    assert.deepStrictEqual(Object.keys(blocks).sort(), names.slice().sort(), 'capstone page sample tags');
    const norm = (s) => s.split('\n').map(l => l.trim()).filter(Boolean).join('\n');
    names.forEach((name) => {
        const m = verify.match(new RegExp('"' + name + '":\\s*\'\'\'([\\s\\S]*?)\'\'\''));
        const pySample = m ? m[1] : '';
        assert.ok(norm(pySample).length > 100, name + ' sample not found in verify-samples.py');
        assert.strictEqual(norm(blocks[name]), norm(pySample), name + ' starter snippet must match the verified sample');
    });
    // Tier 2 worked example must quote the exact 3-qubit optimum, not a rounded-up figure.
    assert.ok(html.includes('0.945'), 'Tier 2 must state P(k=2) ≈ 0.945 for n=3');
    assert.ok(!/0\.98\b/.test(html), 'Tier 2 must not claim P ≈ 0.98 for n=3');
    assert.ok(!html.includes('verified in CI'), 'do not claim "verified in CI" in page copy');
    // Each tier rubric weights must sum to 100.
    const t1 = html.indexOf('id="tier-1"');
    const t2 = html.indexOf('id="tier-2"');
    const t3 = html.indexOf('id="tier-3"');
    assert.ok(t1 >= 0 && t2 > t1 && t3 > t2, 'tier anchors must be in order');
    const tierSections = [html.slice(t1, t2), html.slice(t2, t3), html.slice(t3)];
    tierSections.forEach((sec, idx) => {
        const weights = [];
        const rowRe = /<tr><td>[^<]*<\/td><td>(\d+)<\/td>/g;
        let m;
        while ((m = rowRe.exec(sec)) !== null) weights.push(Number(m[1]));
        assert.ok(weights.length >= 4, 'tier-' + (idx + 1) + ' rubric rows not found');
        assert.strictEqual(weights.reduce((a, b) => a + b, 0), 100, 'tier-' + (idx + 1) + ' rubric weights must sum to 100');
    });
    // Accessibility: exactly one h1; all aria-labelledby targets exist.
    assert.strictEqual((html.match(/<h1\b/g) || []).length, 1, 'capstone page must have exactly one h1');
    const labelled = [...html.matchAll(/aria-labelledby="([^"]+)"/g)].map(x => x[1]);
    assert.ok(labelled.length >= 5, 'expected aria-labelledby sections');
    for (const id of labelled) {
        assert.ok(html.includes('id="' + id + '"'), 'aria-labelledby target missing: ' + id);
    }
    // Part A must describe what the Interactive Lab actually does (probability bars, not shot counts).
    assert.ok(!/largest shot count available/i.test(html), 'in-browser panel has no shot-count control');
    assert.ok(html.includes('Noise p') && html.includes('Interactive Lab'), 'Part A should name the real UI');
});

test('Interactive Lab slider regression: fractional ranges get a fine step and the readout updates', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const src = fs.readFileSync(path.join(__dirname, '..', 'quantum-course', 'quantum-animations.js'), 'utf8');
    assert.ok(/slider\.step\s*=\s*\(max - min\)\s*<\s*10\s*\?\s*'0\.01'\s*:\s*'1'/.test(src),
        'addSlider must set a fractional step for 0..0.2 ranges (default step=1 pins the noise slider at 0)');
    assert.ok(/valueDisplay\.textContent\s*=\s*v\.toFixed\(2\)/.test(src),
        'slider input handler must update the numeric display');
});
