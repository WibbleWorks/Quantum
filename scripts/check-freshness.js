#!/usr/bin/env node
'use strict';
// Quarterly freshness guard: every time-sensitive lesson must carry a
// lastReviewed YYYY-MM within the last 6 months and at least one source.
// Usage:
//   node scripts/check-freshness.js                # audit against today's month
//   node scripts/check-freshness.js --month 2027-03
//   node scripts/check-freshness.js --json
const vm = require('node:vm');
const { loadCourseInVm } = require('./validate-curriculum.js');

// Lessons whose content decays (frameworks, cloud fleets, PQC deadlines,
// QML/roadmap, networking, sensing). Keep in sync with docs/FRESHNESS.md.
const REQUIRED_TIME_SENSITIVE = [
    'practical_qiskit', 'practical_cirq', 'practical_pennylane', 'practical_tfq',
    'practical_braket', 'cloud_comparison',
    'fault_tolerance_magic_states', 'pqc_migration', 'reading_quantum_claims',
    'ai_quantum_both_directions', 'quantum_software_stack', 'quantum_networking',
    'quantum_careers', 'quantum_sensing',
    'quantum_genai_intro', 'quantum_genai_advanced', 'quantum_societal_impact',
    'quantum_economic_impact',
    'quantum_fourier_transform', 'quantum_phase_estimation', 'quantum_error_correction',
    'shors_algorithm', 'quantum_complexity', 'topological_qc', 'adiabatic_qc_qaoa',
    'advanced_qml'
];

function monthToIndex(month) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) {
        throw new Error('month must be YYYY-MM, got: ' + month);
    }
    const parts = month.split('-').map(Number);
    return parts[0] * 12 + (parts[1] - 1);
}

function cutoffFor(month) {
    const idx = monthToIndex(month) - 6;
    const year = Math.floor(idx / 12);
    const m = (idx % 12) + 1;
    return year + '-' + String(m).padStart(2, '0');
}

function currentMonth() {
    const d = new Date();
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
}

function buildFreshnessReport(courseData, month, required) {
    const cutoff = cutoffFor(month);
    const requiredIds = required || REQUIRED_TIME_SENSITIVE;
    const dated = [];
    const byId = {};
    const levels = (courseData && courseData.levels) || {};
    Object.keys(levels).forEach(levelKey => {
        const lessons = (levels[levelKey] && levels[levelKey].lessons) || {};
        Object.keys(lessons).forEach(id => {
            const l = lessons[id] || {};
            byId[id] = l;
            if (l.lastReviewed) {
                dated.push({
                    id: l.id || id,
                    number: l.number,
                    title: l.title,
                    level: levelKey,
                    lastReviewed: l.lastReviewed,
                    sources: Array.isArray(l.sources) ? l.sources.length : 0
                });
            }
        });
    });
    dated.sort((a, b) => (a.number || 0) - (b.number || 0));

    const stale = dated.filter(d => {
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(d.lastReviewed)) return true;
        return d.lastReviewed < cutoff || d.lastReviewed > month;
    }).map(d => ({ id: d.id, number: d.number, lastReviewed: d.lastReviewed }));

    const missing = [];
    const seenMissing = new Set();
    function addMissing(id, reason) {
        const key = id + '|' + reason;
        if (seenMissing.has(key)) return;
        seenMissing.add(key);
        missing.push({ id, reason });
    }
    // Every dated lesson must have at least one source (not just the required list).
    dated.forEach(d => {
        if (!d.sources) addMissing(d.id, 'missing sources');
    });
    requiredIds.forEach(id => {
        const l = byId[id];
        if (!l) {
            addMissing(id, 'lesson not found');
            return;
        }
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(l.lastReviewed || '')) {
            addMissing(l.id || id, 'missing or invalid lastReviewed');
        }
        if (!Array.isArray(l.sources) || l.sources.length === 0) {
            addMissing(l.id || id, 'missing sources');
        }
    });

    return {
        month,
        cutoff,
        datedCount: dated.length,
        requiredCount: requiredIds.length,
        stale,
        missing,
        lessons: dated,
        ok: stale.length === 0 && missing.length === 0
    };
}

function main() {
    const args = process.argv.slice(2);
    const json = args.indexOf('--json') !== -1;
    const monthIdx = args.indexOf('--month');
    let month = currentMonth();
    if (monthIdx !== -1) {
        if (!args[monthIdx + 1] || args[monthIdx + 1].startsWith('--')) {
            console.error('Freshness check FAILED: --month requires a YYYY-MM value.');
            process.exitCode = 1;
            return;
        }
        month = args[monthIdx + 1];
    }
    let data;
    try {
        const ctx = loadCourseInVm();
        data = JSON.parse(vm.runInContext('JSON.stringify(COURSE_DATA)', ctx, { filename: 'freshness-data' }));
    } catch (err) {
        console.error('Freshness check FAILED: could not load course data: ' + (err && err.message || err));
        process.exitCode = 1;
        return;
    }
    let report;
    try {
        report = buildFreshnessReport(data, month);
    } catch (err) {
        console.error('Freshness check FAILED: ' + err.message);
        process.exitCode = 1;
        return;
    }
    if (json) {
        console.log(JSON.stringify(report, null, 2));
    } else {
        console.log('Freshness audit for ' + report.month + ' (6-month cutoff: ' + report.cutoff + ')');
        console.log('  dated lessons: ' + report.datedCount + ' / required time-sensitive lessons: ' + report.requiredCount);
        console.log('  stale (>6 months / invalid month): ' + report.stale.length);
        console.log('  missing metadata or sources: ' + report.missing.length);
        report.stale.forEach(s => console.log('  STALE: ' + s.id + ' (lastReviewed ' + s.lastReviewed + ')'));
        report.missing.forEach(m => console.log('  MISSING: ' + m.id + ' — ' + m.reason));
        if (report.ok) {
            console.log('Freshness check PASSED: all dated lessons are within 6 months and required lessons have sources.');
            console.log('Next scheduled quarterly refresh: see docs/FRESHNESS.md (March 2027).');
        } else {
            console.error('Freshness check FAILED: run the quarterly refresh ritual in docs/FRESHNESS.md.');
        }
    }
    if (!report.ok) process.exitCode = 1;
}

if (require.main === module) main();
module.exports = { buildFreshnessReport, cutoffFor, REQUIRED_TIME_SENSITIVE };
