# Question Types and Assessment

The course has 345 quiz questions across 34 lessons (every lesson has ≥10 to support re-take variety), with five question types accepted by the renderer and validator:

- `multiple-choice` — exactly one correct option.
- `multi-select` — one or more `isCorrect` options; learner must select the exact set (no partial credit).
- `ordering` — each option carries an integer `order` field forming a permutation of `0..n-1`; the learner orders items and earns partial credit equal to the fraction of positions correct.
- `code-reading` — a Python `code` snippet with a single-choice question; HTML-escaped when rendered.
- `circuit-construction` — learner builds a circuit in the quiz panel graded by final-state fidelity ≥0.999 against a named target in `quantum-sim.js` → `QS.CIRCUIT_TARGETS` (`bell`, `plus0`, `flip0`, `ghz`), with `qubits` 2–4 and an `allowedGates` list.

Question pools are sampled per attempt (`subsetSize` 6 in Phase 4, pools use everything when fewer than 10), and MC/code-reading/multi-select option order is shuffled; ordering keeps authored display order. Passing scores by level are beginner 70, intermediate 75, advanced 80, expert 85, phd 90. Every question has an explanation, concept tag, and difficulty; weak-area tracking flags concepts below 60% mastery and marks above 85% mastered.

## Study tools

Pure helpers in `study-tools.js` (`window.StudyTools`) cover spaced repetition (SM-2-lite 1/3/7-day reviews for weak concepts), the 10-question placement diagnostic that recommends a starting level and can mark earlier levels known, audience tracks (Physics / Computer Science / Executive, with Executive hiding math displays and lesson code examples), certificate checksums, partial-credit scoring helpers, shuffling, and circuit grading. Certificates live at `certificate.html`; capstones at `capstone.html` (Tiers 1–3 with rubrics); the instructor dashboard at `admin.html` shows cohort summaries and pass rates.

See [Curriculum Registry](curriculum-registry.md), [Progress and Supabase](progress-and-supabase.md), and [Simulation and Labs](simulation-and-labs.md).

Last updated: 2027-01-01 | Sources: docs/AUTHORING_GUIDE.md, quantum-course/README.md, quantum-course/study-tools.js, quantum-course/quiz-system.js, quantum-course/core-curriculum.js
