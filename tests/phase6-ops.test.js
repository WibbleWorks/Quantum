'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('docs hygiene: top-level legacy summaries carry historical banners + current 34/345 counts', () => {
    for (const f of ['QUANTUM_COURSE_SUMMARY.md', 'FINAL_DELIVERY.md', 'FINAL_IMPLEMENTATION_GUIDE.md']) {
        const s = read(f);
        const banner = s.slice(0, 1600);
        assert.ok(/historical/i.test(banner), f + ' should be labelled historical in its header');
        assert.ok(/34 lessons|\*\*Lessons\*\*:\s*\*\*34\*\*/.test(banner), f + ' banner should state current lesson count');
        assert.ok(/345/.test(banner), f + ' banner should state current quiz-question count');
        assert.ok(!/\*\*33\*\*|333|33 lessons/.test(banner), f + ' banner still has stale 33/333 counts');
        assert.ok(s.includes('quantum-course/README.md'), f + ' should point to the current README');
        assert.ok(s.includes('docs/FRESHNESS.md'), f + ' should point to freshness rules');
    }
    assert.ok(read('docs/CURRICULUM_QUALITY_REMEDIATION_PLAN.md').slice(0, 600).includes('Historical snapshot'));
    assert.ok(read('docs/SUPABASE_SETUP.md').includes('34 lessons'));
    for (const f of ['docs/CONTENT_IMPROVEMENT_ROADMAP.md', 'docs/CRITICAL_REVIEW.md', 'quantum-course/IMPLEMENTATION_SUMMARY.md']) {
        assert.ok(/Historical document/i.test(read(f).slice(0, 800)), f + ' should carry a historical banner');
    }
    for (const f of ['FINAL_DELIVERY.md', 'FINAL_IMPLEMENTATION_GUIDE.md', 'QUANTUM_COURSE_SUMMARY.md']) {
        assert.ok(/pinned Python sample verification/i.test(read(f)), f + ' CI summary should mention pinned Python verification');
    }
});

test('CI: requirements-verify.txt pins frameworks and workflow runs verify-samples.py', () => {
    const req = read('requirements-verify.txt');
    for (const line of [
        'qiskit==2.6.3', 'qiskit-aer==0.18.4', 'cirq-core==1.8.0',
        'pennylane==0.45.1', 'amazon-braket-sdk==1.129.0'
    ]) {
        assert.ok(req.includes(line), 'requirements-verify.txt missing ' + line);
    }
    assert.ok(req.includes('numpy==2.5.5') && req.includes('scipy==1.18.1'));
    assert.ok(!/^pennylane-lightning==/m.test(req), 'unused Lightning pin should be dropped');
    assert.ok(read('docs/FRESHNESS.md').includes('requirements-verify.txt'));
    const wf = read('.github/workflows/ci.yml');
    for (const marker of [
        'actions/setup-python@v5', 'python-version', 'pip install -r requirements-verify.txt',
        'python scripts/verify-samples.py', 'npm ci', 'npm run test:smoke', 'npx playwright install'
    ]) {
        assert.ok(wf.includes(marker), 'CI workflow missing: ' + marker);
    }
    assert.ok(fs.existsSync(path.join(ROOT, 'scripts', 'verify-samples.py')));
    // Local pinned venv sanity (only when present in maintainer environments).
    const venv = '/tmp/qcourse-venv/bin/python';
    if (fs.existsSync(venv)) {
        const r = spawnSync(venv, [path.join(ROOT, 'scripts', 'verify-samples.py')], { encoding: 'utf8' });
        assert.strictEqual(r.status, 0, 'verify-samples.py failed in pinned venv: ' + r.stdout + r.stderr);
        assert.ok(/10 executable samples \+ 4 cloud syntax checks passed/.test(r.stdout), r.stdout);
    }
});

test('Lighthouse audit recorded + slider label/contrast regression fixed', () => {
    const doc = read('docs/LIGHTHOUSE_2026-12.md');
    for (const marker of ['Accessibility', 'Best Practices', 'SEO', 'Performance', '100', 'color-contrast', 'label', '13.9.1']) {
        assert.ok(doc.includes(marker), 'Lighthouse doc missing: ' + marker);
    }
    assert.ok(doc.includes('lighthouse@13.9.1'), 'reproduce commands should pin Lighthouse 13.9.1');
    const anim = read('quantum-course/quantum-animations.js');
    assert.ok(anim.includes("const labelEl = document.createElement('label')"), 'slider label should be a <label> element');
    assert.ok(anim.includes("labelEl.style.color = '#cbd5e1'"), 'slider label should use AA-contrast #cbd5e1');
    assert.ok(anim.includes('labelEl.htmlFor = sliderId'), 'slider label must be associated via htmlFor');
    assert.ok(anim.includes("slider.setAttribute('aria-label', label)"), 'slider input should carry aria-label');
    const readme = read('quantum-course/README.md');
    assert.ok(readme.includes('requirements-verify.txt') && readme.includes('docs/LIGHTHOUSE_2026-12.md'));
});

test('smoke suite covers placement, spaced repetition, certificate parity, and Phase 5 lesson rendering', () => {
    const smoke = read('scripts/browser-smoke.mjs');
    for (const marker of [
        'placement diagnostic: 10 questions, applies recommendation', 'spaced repetition: weak concept schedules a due review',
        'Phase 5 lessons (L30-L33) render their own content', 'placement-skipped level must not earn a certificate',
        'freshness badge renders only for lessons with lastReviewed'
    ]) {
        assert.ok(smoke.includes(marker), 'smoke script missing check: ' + marker);
    }
    assert.ok(!fs.existsSync(path.join(ROOT, 'scripts', 'smoke-test.mjs')), 'smoke script must stay out of node --test discovery');
});
