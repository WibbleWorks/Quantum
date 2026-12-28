#!/usr/bin/env node
'use strict';
// Generate the course-structure overview block in quantum-course/README.md
// from COURSE_DATA (single source of truth).
//   node scripts/generate-readme.js          # rewrite README overview block
//   node scripts/generate-readme.js --check  # exit 1 if README is out of date
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadCourseInVm } = require('./validate-curriculum.js');

const START = '<!-- COURSE_OVERVIEW:START -->';
const END = '<!-- COURSE_OVERVIEW:END -->';
const LEVEL_ORDER = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];
const LEVEL_LABELS = {
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
    expert: 'Expert',
    phd: 'PhD'
};
const LEVEL_PREREQS = {
    beginner: 'None',
    intermediate: 'Level 1 completion',
    advanced: 'Level 2 completion',
    expert: 'Level 3 completion',
    phd: 'Level 4 completion'
};
const LAB_TRACK_IDS = [
    'practical_qiskit', 'practical_cirq', 'practical_pennylane',
    'practical_tfq', 'practical_braket', 'cloud_comparison', 'quantum_software_stack'
];

function getCourseData() {
    const ctx = loadCourseInVm();
    return JSON.parse(vm.runInContext('JSON.stringify(COURSE_DATA)', ctx, { filename: 'readme-data' }));
}

function buildCourseOverview(data) {
    const levels = (data && data.levels) || {};
    let totalLessons = 0;
    let totalQuestions = 0;
    const typeCounts = {};
    const typeOrder = ['multiple-choice', 'multi-select', 'ordering', 'code-reading', 'circuit-construction'];

    const sections = [];
    LEVEL_ORDER.forEach((levelKey, idx) => {
        const level = levels[levelKey];
        if (!level || !level.lessons) return;
        const lessons = Object.values(level.lessons).slice().sort((a, b) => (a.number || 0) - (b.number || 0));
        if (!lessons.length) return;
        const lines = [];
        lines.push(`### ${level.icon || '📘'} Level ${idx + 1}: ${level.name} (${LEVEL_LABELS[levelKey]})`);
        lines.push(`**Prerequisites**: ${LEVEL_PREREQS[levelKey]}`);
        lessons.forEach(lesson => {
            totalLessons++;
            const qs = (lesson.quiz && lesson.quiz.questions) || [];
            totalQuestions += qs.length;
            qs.forEach(q => {
                const t = q.type || 'multiple-choice';
                typeCounts[t] = (typeCounts[t] || 0) + 1;
            });
            const lab = LAB_TRACK_IDS.indexOf(lesson.id) !== -1 ? ' *(Lab Track)*' : '';
            const reviewed = lesson.lastReviewed ? ` *(last reviewed ${lesson.lastReviewed})*` : '';
            lines.push(`${lesson.number}. ${lesson.title}${lab}${reviewed}`);
        });
        sections.push(lines.join('\n'));
    });

    const orderedTypes = typeOrder.filter(t => typeCounts[t]).concat(
        Object.keys(typeCounts).filter(t => typeOrder.indexOf(t) === -1)
    );
    const typeSummary = orderedTypes.map(t => `${t}: ${typeCounts[t]}`).join(', ');

    return [
        START,
        '<!-- Generated from COURSE_DATA by `node scripts/generate-readme.js` — do not edit by hand; run `npm run gen:readme` after changing lessons. -->',
        '',
        '## 🎓 Course Structure',
        '',
        'The course is organized into **5 progressive levels** (lesson numbers are non-linear across data files by design; lessons below are sorted by number within each level):',
        '',
        sections.join('\n\n'),
        '',
        `**${totalLessons} lessons, ${totalQuestions} quiz questions** (${typeSummary}), 5 levels + the hands-on Lab Track. Run \`npm run validate\` / \`npm test\` at the repo root to verify the curriculum invariants.`,
        '',
        'Assessment & credentials: **Capstone Tiers 1–3** ([capstone.html](capstone.html)) · **Certificates** ([certificate.html](certificate.html)). Lessons carrying a `lastReviewed` date show a visible **Last reviewed: YYYY-MM** badge in the lesson header — see [docs/FRESHNESS.md](../docs/FRESHNESS.md) for the quarterly refresh ritual.',
        '',
        END
    ].join('\n');
}

function applyOverviewToReadme(readmeText, block) {
    const startIdx = readmeText.indexOf(START);
    const endIdx = readmeText.indexOf(END);
    if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
        throw new Error('README markers ' + START + ' / ' + END + ' not found');
    }
    return readmeText.slice(0, startIdx) + block + readmeText.slice(endIdx + END.length);
}

function main() {
    try {
        runMain();
    } catch (err) {
        console.error('README generation FAILED: ' + (err && err.message || err));
        process.exitCode = 1;
    }
}

function runMain() {
    const args = process.argv.slice(2);
    const check = args.indexOf('--check') !== -1;
    const fileIdx = args.indexOf('--file');
    const readmePath = fileIdx !== -1 && args[fileIdx + 1]
        ? path.resolve(args[fileIdx + 1])
        : path.join(__dirname, '..', 'quantum-course', 'README.md');
    const current = fs.readFileSync(readmePath, 'utf8');
    const data = getCourseData();
    const block = buildCourseOverview(data);
    const expected = applyOverviewToReadme(current, block);
    if (check) {
        if (expected !== current) {
            console.error('README course overview is out of date. Run `npm run gen:readme`.');
            process.exitCode = 1;
            return;
        }
        console.log('README course overview is in sync with COURSE_DATA.');
        return;
    }
    if (expected !== current) {
        fs.writeFileSync(readmePath, expected);
        console.log('Updated README course overview at ' + readmePath);
    } else {
        console.log('README already up to date.');
    }
}

if (require.main === module) main();
module.exports = { START, END, buildCourseOverview, applyOverviewToReadme, getCourseData };
