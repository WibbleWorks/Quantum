# Content Improvement & Extension Roadmap
> **📦 Historical document (pre-Dec-2026 remediation).** Retained for context; current state is **34 lessons / 345 questions** — see [`quantum-course/README.md`](../quantum-course/README.md), [`docs/REVIEW_2026-12.md`](REVIEW_2026-12.md), and [`docs/FRESHNESS.md`](FRESHNESS.md).


**Date:** 2026-07-25
**Prerequisite:** `docs/CRITICAL_REVIEW.md` (showstoppers fixed) - the report below assumes the P0/P1 fixes from that review are merged.
**Scope:** How to *improve* the existing training content and *extend* the curriculum, not the hosting app or physics-correctness (those are in the critical review).

---

## 1. Where the content stands now (post-fix baseline)

After the P0/P1 fixes, the course loads and runs end-to-end: animations render, quizzes launch and score, the QuantumLab code editor executes, lesson numbering is unique, and `meta.totalLessons` is computed at load = **14 lessons**.

| # | Level | Title | Quiz Qs | Prereqs |
|----|-------|-------|---------|--|
| 1 | beginner | Introduction to Quantum Mechanics | ~5 | – |
| 2 | beginner | Wave-Particle Duality | ~5 | L1 |
| 3 | beginner | Quantum Superposition and Qubits | ~6 | L1, L2 |
| 4 | intermediate | Single Qubit Gates | ~6 | L3 |
| 9 | advanced | Hands-on Qiskit | 2 | L4 |
| 10 | advanced | Hands-on Cirq | 2 | L9 |
| 13 | expert | Quantum Meets GenAI | 2 | L4 |
| 14 | expert | Advanced Quantum GenAI | 2 | L13 |
| 15 | expert | Hands-on PennyLane | 1 | L13 |
| 16 | expert | Hands-on TensorFlow Quantum | 2 | L15 |
| 17 | expert | Hands-on Amazon Braket | 2 | L9 |
| 18 | phd | Societal Impact of Quantum Computing | 2 | L14 |
| 19 | phd | Economic Impact of Quantum Technologies | 2 | L18 |
| 20 | phd | Cloud Quantum Computing | 3 | L19 |

### The two structural problems this report addresses

**Problem A — the core quantum curriculum has a hole after L4.** A learner reaches "Single Qubit Gates" (gets Pauli, Hadamard, phase gates) and then jumps straight to "Hands-on Qiskit" with **no multi-qubit gates, no quantum circuits, no entanglement, no quantum algorithms, and no error correction**. The advertised "101 to PhD" arc has an ~5-lesson void precisely where the conceptual heart of quantum computing lives.

**Problem B — the level taxonomy is distorted by what was easy to write.** "Advanced" currently means *framework tutorials* (Qiskit, Cirq). "Expert" is *framework tutorials + GenAI*. "PhD" is *economics + cloud-provider comparison*. Shor's algorithm, Grover's algorithm, QFT, phase estimation, topological/adiabatic QC, and quantum complexity - the headline PhD topics - are absent. The level *names* imply a depth progression that the content doesn't deliver.

Everything else in this report flows from fixing Problem A first, then Problem B, then deepening what exists.

---

## 2. Curriculum gap analysis (priority order)

The gaps below are what a learner needs between **L4 (Single Qubit Gates)** and the framework/algorithm lessons. Each proposed lesson is sized to match the existing pattern in `course-data.js` (~30-50 min, ~5-6 quiz Qs, one animation).

### **Tier 1 — must-have core (fills the advertised curriculum)**

| New # | Level | Proposed lesson | Why it's missing-critical | Animation to reuse/build |
|----|------|-----------------|---------------------------|----|
| **5** | intermediate | **Multi-Qubit Gates** (CNOT, SWAP, controlled-U, Toffoli) | You cannot do entanglement, teleportation, or any algorithm without it. Currently 0 lessons cover it. | `gate-simulator` (extend to 2+ qubits) |
| **6** | intermediate | **Quantum Circuits** (composition, measurement, state evolution, circuit identities) | Whole level is named "Quantum Gates and Circuits" but has 0 circuit lessons. | `quantum-circuit` (already exists) |
| **7** | advanced | **Entanglement & Bell States** (EPR, Bell inequalities, CHSH) | Entanglement is mentioned in L1 as a "key insight" and never taught. The PhD "Societal Impact" lesson assumes it. Train a real Bell-pair circuit and measure correlations. | new: bell-state visualizer |
| **8** | advanced | **Quantum Algorithms I** (Deutsch-Jozsa, Grover intuition + the oracle/diffusion pair) | The Grover code already exists in `practical-examples.js:521` but has no conceptual lead-in; learners hit code before theory. | new: grover-step visualizer |
| **11** | advanced | **Quantum Error Correction** (bit-flip code, Shor code, surface code intuition) | Advertised in every marketing doc; absent in content. Essential before any "fault-tolerant" claim. | new: repetition-code decoder |
| **12** | expert | **Shor's Algorithm** (period finding, QPE subroutine, modular exponentiation) | The #1 cited quantum algorithm; `genai-extensions.js:107` already cites "Shor's algorithm can break RSA" as a quiz answer. Teach it. | new: QPE visualizer |

### **Tier 2 — delivers the advertised "PhD" promise**

| New # | Level | Proposed lesson | Why |
|----|------|-----------------|-----|
| 21 | phd | Quantum Fourier Transform | The building block under Shor, QPE, and most "exponential speedup" claims |
| 22 | phd | Quantum Phase Estimation | Required to even name-drop Shor correctly |
| 23 | phd | Quantum Complexity (BQP, QMA, quantum advantage vs supremacy) | "Quantum Complexity" is advertised for PhD level; absent |
| 24 | phd | Topological Quantum Computing (anyons, braiding) | Advertised for PhD; absent. High conceptual payoff per page |
| 25 | phd | Adiabatic Quantum Computing & QAOA | Advertised; absent. Explains D-Wave (already in the cloud lesson L20) |
| 26 | phd | Advanced Quantum Machine Learning (variational, kernels, barren plateaus) | Advertised; absent. Currently L14 is a thin overview |

### **Tier 3 — prune or relocate**

| Lesson | Issue | Recommendation |
|----|------|-----|
| L9, L10 (Hands-on Qiskit, Cirq) | Labelled "Advanced Quantum Concepts" but are framework onboarding | Move to a new **Lab Track** sidebar section, not the conceptual Advanced level |
| L15, L16, L17 (PennyLane, TFQ, Braket) | Labelled "Expert" but are framework onboarding | Same - move to Lab Track |
| L13, L14 (Quantum Meets GenAI, Adv QML) | Reasonable Expert content but thin (2 Qs each) | Keep in Expert, deepen to 6+ Qs (see §3) |
| L18, L19 (Societal/Economic Impact) | Genuine PhD-rigor content is thin (2 Qs each, mostly projections) | Keep in PhD but move *after* the Topological/Adiabatic/Complexity core |

### Proposed final tiering

```
Level 1 (Beginner)   : L1 Intro, L2 Wave-Particle, L3 Superposition        [3 lessons - DONE]
Level 2 (Foundations): L4 Single-Qubit Gates, L5 Multi-Qubit Gates *, L6 Circuits *  [* = new]
Level 3 (Advanced)   : L7 Entanglement *, L8 Algorithms I *, L11 Error Correction *
Level 4 (Expert)     : L12 Shor *, L13 GenAI(deep), L14 Adv QML(deep), L21 QFT *, L22 QPE *
Level 5 (PhD)        : L23 Complexity *, L24 Topological *, L25 Adiabatic *, L26 Adv QML *, L18 Societal, L19 Economic, L20 Cloud
Lab Track (parallel) : L9 Qiskit, L10 Cirq, L15 PennyLane, L16 TFQ, L17 Braket
```
A learner could take the Lab Track in parallel from L4 onwards - it stops pretending framework tutorials are "advanced quantum concepts."

---

## 3. Deepening existing content (per-lesson)

The extension lessons all have thin assessments and shallow bodies. Specific gaps:

### All practical/framework lessons (L9, L10, L15, L16, L17)
- **Quiz depth**: each has only 1-2 questions. A pass with 1 question is meaningless. **Raise every practical quiz to ≥5 questions** spanning: install/setup, circuit construction API, a "what does this code do" code-reading Q, a "what went wrong" bug-spotting Q, and one conceptual Q tying the framework back to the underlying quantum principle.
- **No runnable checkpoints**: each lesson dumps 1 long code block and ends. Add 2-3 short target outputs ("you should see `{'00': 512, '11': 512}`") so the learner can verify their own run before moving on.
- **No "common errors" callout**: every framework lesson should include a 3-item "Errors you'll hit" box (e.g. Qiskit: `Aer` moved to `qiskit-aer` in 1.0; Cirq: simulators are stateless across `run` calls; PennyLane: `requires_grad=True` is easy to forget).

### L13 Quantum Meets GenAI
- The 2-question quiz is too thin for the headline Expert topic. Add questions on: the QRAM data-loading bottleneck, the barren-plateau problem, the difference between quantum-inspired and truly quantum ML, and one on hybrid training loops.
- The "Where Quantum Helps AI" table claims `O(N²)-O(N³)` → `O(√N)-O(log N)` for "Training Large Models." This is the same overclaim class as the HHL issue already fixed. **Cite a specific algorithm and add the same caveats** (data loading, readout).

### L14 Advanced Quantum GenAI
- 2-question quiz. The lesson body lists VQC/QSVM/QBM/QGAN but quizzes none of them. One question per algorithm minimum.
- The framework list (TFQ, PennyLane, Qiskit ML) has no version info. Add "as of <date>" tags so future readers can spot staleness.

### L18 Societal Impact / L19 Economic Impact
- Both entirely projection-based (market sizes to 2040, ROI numbers like "Pharma 1400%", "Finance 2400%"). Mark every number as **"industry projection"** with a source or a "BCG/McKinsey estimate" tag - currently they read as fact.
- The L19 quiz asks "What is the ROI for quantum portfolio optimization?" and grades `2400%` - grading a learner on a memorized industry projection is not defensible. Replace with methodological questions (e.g. "Which methodology estimates value across the whole value chain?").

### L20 Cloud Quantum Computing
- The provider qubit counts will be stale within months. **Pull live-ish data into a dated table** and add a "*Last verified: YYYY-MM*" footer so a maintainer knows when to refresh.
- 3 quiz questions is okay but the questions are pure recall (which provider has longest coherence). Add 1-2 scenario questions: "You need high-fidelity 2-qubit gates for a small VQC - which provider minimizes transpile loss?"

### L1-L4 (the only lessons with real depth)
- L1-L3 are solid. Consider adding **"why this matters"** callouts linking forward: e.g., in L3 Superposition, after the parallelism example, add "this is what Grover's algorithm exploits in L8."
- L4 Single Qubit Gates ends at general U(θ,φ,λ). It should end with an explicit bridge to L5: "All of these are single-qubit - next we'll compose them across multiple qubits, which is where entanglement and real algorithms begin."

---

## 4. New pedagogical features (content-side, not app-side)

1. **Concept dependency graph** at the top of every lesson. Today prereqs are an array used only for lock/unlock. Render a tiny "You are here" diagram (L3 → L4 → this) so the learner sees the path, not just a lock icon.
2. **Worked-example callouts** in every body. The existing content states results ("H|0⟩ = |+⟩"); it rarely *derives* them. Add 3-5 "let's compute it" boxes that show the matrix multiply step by step. Cheap to write, very high pedagogical value.
3. **"Common misconception" boxes**. For each lesson, flag the #1 thing learners get wrong (e.g. L3: "superposition is not 'being in two states at once' - it's a complex linear combination with a normalization constraint"). Worth its weight in retention.
4. **Spaced-repetition prompts**. The adaptive system already tracks weak concepts (`quiz-system.js:258`); add a "3 lessons later" pop-up that re-asks one question from a weak concept *before* the next quiz. This is a content/quiz-pooling task, not an app change.
5. **"What you'll build" framing** in lesson intros. The framework lessons bury the runnable example at the end. Lead with it: "In this lesson you'll run a real Bell-pair on a simulator. First, the theory..."
6. **Glossary page**. The course uses Dirac notation, gates, and acronyms freely from L2. A one-page glossary (`|ψ⟩`, `H`, `CNOT`, `NISQ`, `VQC`, etc.) removes the silent drop-off point for newcomers.

---

## 5. Assessment improvements

1. **Question banks, not single questions.** Each quiz should draw from a pool of ≥10 questions and show 5-6 per attempt. Re-takes then test different facets, defeating memorization. Currently every quiz has exactly 1 question per concept.
2. **Question type variety.** 100% of current questions are single-select multiple choice. Add: (a) **multi-select** ("select all that apply"), (b) **ordering** ("arrange these circuit gates to produce |Φ+⟩"), (c) **code-reading** ("what does this 3-line Qiskit snippet output?"), (d) **true/false-with-justification**. The quiz renderer in `quiz-system.js:83` only branches on `multiple-choice`; extend it.
3. **Distractor quality.** Several current distractors are comedic ("Running Microsoft Word", "A farming technique"). Replace the joke distractors with the actual misconceptions a learner will hold (e.g. for L4 "what does the X gate do", have a distractor "creates superposition" - a real misunderstanding, not a nonsense option).
4. **Passing-score policy.** Currently 80/85/90 by level but quizzes with 1-2 questions round to 0% or 100%. Enforce a **minimum question count per quiz** (e.g. 4) before the passing score is meaningful, and disallow <4-question quizzes at the schema level.
5. **Per-concept re-quiz.** Today the whole quiz re-tries on failure. Add a "re-quiz only the weak concepts" mode that pulls just those questions - faster, less demoralizing, better spaced repetition.

---

## 6. Content authoring & maintenance

1. **Single schema + validator.** All three data files (`course-data.js`, `genai-extensions.js`, `practical-examples.js`) mutate `COURSE_DATA` at load with no validation. Add a `validateCurriculum(COURSE_DATA)` that runs at load and enforces: unique lesson numbers, `prerequisites` reference real lessons, every quiz has ≥4 questions, every question has exactly one `isCorrect: true`, `passingScore` exists, `concepts` are non-empty. Log violations to console. This is ~40 lines and would have caught the duplicate-17 and 0-question quizzes before they shipped.
2. **Content/format split.** Move the lesson bodies (HTML strings) into separate `lessons/*.html` partials loaded at runtime, leaving `course-data.js` as pure metadata + quiz data. The current 51 KB single file is already past the point where a maintainer can safely edit one lesson without risking another.
3. **Versioning per lesson.** Add `lastReviewed: "YYYY-MM"` and `sources: ["..."]` fields to every lesson. The framework/cloud lessons decay fastest; without dates nobody knows what to refresh.
4. **Author guide.** The README's "Adding New Lessons" section shows the schema but not the *bars*: minimum quiz length, distractor rules, "common misconception" callout required, worked-example required. A 1-page authoring checklist would prevent the next batch of 2-question quizzes.
5. **Delete the marketing docs or mark them aspirational.** `FINAL_DELIVERY.md` and `QUANTUM_COURSE_SUMMARY.md` still claim "15+ lessons", "100+ questions", "3D", "drag-and-drop". They will mislead any stakeholder or learner who reads them before testing. Either rewrite to match shipped reality (recommended) or add a header: "*Aspirational scope - see `docs/` for current status.*"

---

## 7. Phased roadmap

| Phase | Scope | Effort | Outcome |
|-------|------|--------|---------|
| **Phase 1 - validator + Tier 1 core** | Add the `validateCurriculum()` guard; write L5 Multi-Qubit Gates, L6 Circuits, L7 Entanglement, L8 Algorithms I (each ≤50 min, 6 Qs, one animation). | ~1.5 weeks | Closes the L4→L9 hole; reaches an honest "101 to advanced" arc; advertising stops overselling. |
| **Phase 2 - deepen what exists** | Raise every practical/framework quiz to ≥5 Qs; add common-error callouts; mark all L18/L19 numbers as projections; add worked-example boxes to L1-L4. | ~3-4 days | Existing lessons stop being 1-2 question stubs. |
| **Phase 3 - Tier 2 PhD core** | L21 QFT, L22 QPE, L23 Complexity, L24 Topological, L25 Adiabatic, L26 Adv QML. | ~1 week | The "PhD level" name becomes defensible. |
| **Phase 4 - question banks + variety** | Extend `quiz-system.js` renderer for multi-select / ordering / code-reading; pool ≥10 Qs per quiz; add per-concept re-quiz. | ~3-5 days | Defeats memorization; richer assessment. |
| **Phase 5 - content/format split** | Extract lesson bodies to `lessons/*.html`; add author guide + checklist; rewrite or caveat the marketing docs. | ~2-3 days | Maintainable; future contributors can extend safely. **DONE** — see Phase 5 (`docs/AUTHORING_GUIDE.md`, marketing-doc caveats) and Phase 5.6 (commit `5785e94`, 8 pure-HTML lesson bodies excerpted to `lessons/`; L5-L8 + L11-L12 + L21-L26 stay inline by design — see `docs/AUTHORING_GUIDE.md` §1a). |

---

## 8. Success metrics

Observable, so we can tell when we're done:
- **Curriculum completeness**: every lesson number in 1..{N} exists; no gaps; no duplicates. (Trivially checkable by the validator from §6.1.)
- **Quiz depth**: no quiz has <4 questions; every concept in a lesson's `concepts` array has ≥1 dedicated question.
- **Prereq soundness**: every lesson's prereqs reference lessons that actually teach the concept (no "Hands-on Qiskit" reachable without multi-qubit gates).
- **Content freshness**: every framework/cloud lesson has `lastReviewed` within 6 months.
- **Marketing accuracy**: `FINAL_DELIVERY.md` lesson count and feature list matches `COURSE_DATA.meta.totalLessons` and the live feature set.

---

## 9. Bottom line

The fixes from the critical review made the app *run*. This report is about making the course *worth running*. The single highest-leverage move is **Phase 1**: four new core lessons (multi-qubit gates, circuits, entanglement, algorithms-I) plus a content validator. That alone turns the course from "a framework tutorial with a quantum intro bolted on" into "an actual quantum computing course." Everything else deepens or defends that.