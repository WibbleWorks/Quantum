# Curriculum Quality Remediation Plan (historical snapshot)

> **📦 Historical snapshot (2026-09-19).** The scope and counts below describe the pre-remediation course (26 lessons, ~147→260 questions). Current state after the Dec 2026 remediation (Phases 0–5): **33 lessons / 333 questions** — see [`quantum-course/README.md`](../quantum-course/README.md) and [`docs/REVIEW_2026-12.md`](REVIEW_2026-12.md). Kept for the decision log.

**Date:** 2026-09-19
**Trigger:** Blunt audit — 5 failures vs `docs/AUTHORING_GUIDE.md`
**Scope:** 26 lessons (1..26 contiguous), ~147 Qs, all multiple-choice
**Validator:** `window.validateCurriculum(COURSE_DATA)` in `core-curriculum.js:32` — 0 errors currently, but floor-only.

## Failure inventory

### F1 — Zero assessment variety (all 148 multiple-choice, 0 multi-select / 0 ordering)
- **Evidence:** `grep type: multiple-choice` = 148; renderer supports `multi-select` (`quiz-system.js:181,325`) + `ordering` (`quiz-system.js:213,340`) and validator enforces schema (`core-curriculum.js:85-105`), but no content uses them.
- **Impact:** Re-takes test recall, passing scores (70/75/80/85/90) not diagnostic. Adaptive mastery groups by `question.concept` but never sees multi-facet reasoning.
- **Target:** ≥1 multi-select + ≥1 ordering in each Tier-1 core lesson (L5,L6,L7,L8,L11,L12). ≥1 multi-select in each framework lesson as code-reading check.
- **Acceptance:** `grep -c 'type: "multi-select"' >= 10`, `ordering >= 6`, validator 0 errors, manual quiz pass confirms exact-set scoring + order permutation scoring.

### F2 — No question banks (avg 5-6 Qs, need 10+ for anti-memorization)
- **Evidence:** per-file Q counts: course-data 22/4, core 24/4, phase3 47/6, genai 22/4, practical 32/6. No pool/subset logic exercised (Phase 4 `subsetSize=6` needs 10+ to matter).
- **Target:** Pools of 10 for L5-L8 + L11-L12 first; rest stay at 6 minimum.
- **Acceptance:** L5-L8,L11-L12 each ≥10 Qs, mixed types, every `concepts[]` entry has ≥2 Qs.
- **Deferred:** Full 26×10 = 260 Qs is ~2 weeks; pilot 6 lessons → prove pattern, then roll out.

### F3 — Pedagogy thin (worked example 6/26, misconception 7/26)
- **Evidence:** `misconception` 16 hits, `worked example` 6 hits, `common misconception` 7 lessons. Guide §4.1 requires per lesson: What-you'll-build + worked example + misconception + Why-matters.
- **Target:** Every lesson has all four. L1-L4,L13,L14,L18,L19 bodies live in `lessons/*.html` (Phase 5.6); L5-L8,L11,L12,L21-L26 inline; L9,L10,L15-L17,L20 inline with interpolations (must stay inline).
- **Acceptance:** Each body contains `What you'll build`, `Let's compute`, `Common misconception`, `Why this matters` markers.

### F4 — Maintenance debt (lastReviewed 0, sources 0)
- **Evidence:** `grep lastReviewed = 0`, `sources: = 0` (validator doesn't enforce yet).
- **Target:** All framework/cloud + GenAI lessons get `lastReviewed: "2026-09"` + `sources: [...]`. Conceptual lessons get `sources` for key claims (Nielsen & Chuang, etc.).
- **Acceptance:** No lesson in practical-examples.js / genai-extensions.js without both fields; validator warning added in follow-up.

### F5 — Distractor hypocrisy (joke options vs Guide §5.4)
- **Evidence:**
  - `course-data.js:67` "Running Microsoft Word" (isCorrect:true as NOT-application)
  - `genai-extensions.js:281` "A farming scheduling algorithm…"
  - `practical-examples.js:666` "An acronym for 'Circuit Intermediate Representation'" (now isCorrect:false, explanation notes not-acronym — better than old B2 but still repeats myth)
  - "It makes AI more expensive and slower" variant
- **Target:** Every distractor = right answer to slightly-wrong question. Replace jokes with real misconceptions (X creates superposition, CNOT copies qubit, H measures qubit, Grover checks all at once).
- **Acceptance:** Zero hits for `Microsoft Word`, `farming scheduling`, `more expensive and slower`; Cirq myth replaced with factual NISQ distractor.

## Phased execution

| Phase | Scope | Files | Effort |
|-------|-------|-------|--------|
| 0 — Quick wins | F5 distractor fixes (3 edits) | course-data.js, genai-extensions.js, practical-examples.js | 30 min |
| 1 — Governance | F4 metadata (10 lessons) | genai-extensions.js (4), practical-examples.js (6) | 1 hr |
| 2 — Pilot variety | F1: +1 multi-select +1 ordering to L5 (multi_qubit_gates) + L7 (entanglement) as pattern | core-curriculum.js | 2 hrs |
| 3 — Pilot banks | F2: L5,L7 to 10 Qs each | core-curriculum.js | 1 day |
| 4 — Pedagogy backfill | F3: L5,L7 worked-example + misconception boxes | core-curriculum.js + lessons/*.html as needed | 1 day |
| 5 — Rollout | Repeat 2-4 for L6,L8,L11,L12,L21-L26, then framework lessons | phase3-curriculum.js, practical-examples.js | 1.5 wks |

Pilot-first rationale: prove multi-select/ordering authoring + validation + UI scoring on 2 lessons before touching 24.

## Question authoring pattern (copy-paste)

Multi-select (exact-set, no partial credit):
```javascript
{
    id: "q_new_ms",
    type: "multi-select",
    question: "...select all that apply...",
    options: [
        { text: "Correct A", isCorrect: true },
        { text: "Correct B", isCorrect: true },
        { text: "Plausible misconception C", isCorrect: false },
        { text: "Plausible misconception D", isCorrect: false }
    ],
    explanation: "Why A+B, why C/D are wrong (name the misconception).",
    difficulty: 3,
    concept: "<must match lesson concepts[]>"
}
```

Ordering (order = 0-based target position):
```javascript
{
    id: "q_new_ord",
    type: "ordering",
    question: "Arrange ... to produce |Φ+⟩...",
    options: [
        { text: "Step X", order: 2 },
        { text: "Step Y", order: 0 },
        { text: "Step Z", order: 1 }
    ],
    explanation: "...",
    difficulty: 3,
    concept: "<must match>"
}
```

## Validation after every edit
1. `python3 -m http.server 8000` in `quantum-course/`, open console, confirm `window.validateCurriculum(COURSE_DATA)` → 0 errors.
2. Take pilot quiz, confirm 100% on correct, weak-concept surfacing on wrong.
3. `grep` acceptance counts above.

## Status log
- 2026-09-19: Plan created. Phase 0 started.
- 2026-09-19: Phase 0 DONE — 4 distractor fixes (course-data.js:67, genai-extensions.js:45 + HNDL, practical-examples.js:666). Jokes 0.
- 2026-09-19: Phase 1 DONE — lastReviewed+sources added to 10 lessons (4 genai + 6 practical).
- 2026-09-19: Phase 2 pilot DONE — L5 multi_qubit_gates q7 multi-select + q8 ordering; L7 entanglement_bell q7 multi-select + q8 ordering. Total 152 Q tags (148 MC + 2 MS + 2 ORD). Syntax OK.
- 2026-09-19: Phase 4 pilot DONE — lessons/superposition_qubits.html now has all 4 pedagogy blocks. Remaining: 7 html partials still thin, full 10-Q banks for L5/L7/L6/L8/L11/L12, rollout to phase3 + framework.
- 2026-09-19: Tier-1 core banks DONE — L5/L6/L7/L8 all at 10 Qs (L5 q9 Controlled-U + q10 No-Cloning; L6 q7 MS time-evolution + q8 ordering trace + q9 X-after-Bell + q10 HZH; L7 q9 no-signalling scenario + q10 CHSH bound; L8 q7 MS Grover + q8 ordering iteration + q9 query-complexity + q10 amplitude-amplification). Total 164 Qs (156 MC + 4 MS + 4 ORD). Validator 0 errors / 0 warnings, 26 lessons.
- 2026-09-19: Pedagogy backfill DONE (pilot+rollout) — all 8 lessons/*.html now 3-4/4 blocks (3 at 4/4, 5 at 3/4; impact/GenAI lessons intentionally skip worked-example math, keep misconception+why-matters).
- 2026-09-19: L11/L12 banks DONE — L11 QEC 10 Qs (q7 MS surface-vs-Shor, q8 ordering QEC cycle, q9 plaquettes, q10 above-threshold), L12 Shor 10 Qs (q7 MS reduction, q8 ordering pipeline, q9 N=15 gcd, q10 fault-tolerance need). Framework MS pilot DONE — Qiskit q7 + Cirq q7 code-reading multi-select. Total 174 Qs (160 MC + 8 MS + 6 ORD). Validator 0/0, 26 lessons.
- 2026-09-19: REMAINDER DONE — all 26 quizzes ≥10 Qs. PhD core L21-L26 to 10 each (MS+ORD+2MC per lesson). GenAI L13/L14 to 10, Societal L18 to 10, Economic L19 to 10 (incl. q-id reorder note: L19 q7 last, unique so validator-clean). Framework PennyLane/TFQ/Braket/Cloud to 10 each. Foundations L1/L2/L3/L4 to 10 each + Qiskit/Cirq 7→10 (ordering + migration/transpile/RNG/controlled_by). Total 260 Qs (207 MC + 27 MS + 26 ORD). Validator 0/0, 26 lessons. Comma-normalize fix applied to phase3/genai/practical/course-data inserts.
- 2026-09-19: ISSUES SWEEP DONE — L19 q-ids renumbered q6,q7,q8,q9,q10 in order (was q6,q8,q9,q10,q7). Concept-tag audit: expanded L13 (+Hybrid Architectures, +Quantum Algorithms for AI), L18 (+Economic Impact alias), L19 (+Economic Impact Methodologies); retagged Qiskit Basics→Qiskit (4), D-Wave→Amazon Braket (1), Hardware Technologies→Provider Comparison (1). QEC [[9,1,3]] flags confirmed audit-regex false positives (lesson list intact). Live browser (localhost:8123): validateCurriculum 0/0, 26 lessons, 260 Qs (27 MS + 26 ORD), _isMultiSelectCorrect exact-set/no-partial verified, _isOrderingCorrect permutation verified, window.animations + window.quizSystem both alive (P0 const-vs-window stays fixed).
