# Course Structure

Quantum Computing Mastery is a static, vanilla-JS course rooted at `quantum-course/`. It has no build step, but most lesson bodies are HTML partials fetched at view time, so the recommended way to run it is `cd quantum-course && python3 -m http.server 8000`; opening `index.html` via `file://` works for the shell and inline lessons but shows a guidance message instead of split lesson bodies.

Current state (December 2026 remediation, Phases 0–8): **34 lessons numbered 1..34 contiguous** across five levels (`beginner`, `intermediate`, `advanced`, `expert`, `phd`) plus a parallel hands-on **Lab Track**. The generated course overview in `quantum-course/README.md` lists the lessons per level, e.g.:

- **Level 1 (Beginner):** quantum mechanics intro, wave–particle duality, superposition and qubits.
- **Level 2 (Intermediate):** single-qubit gates, multi-qubit gates, quantum circuits.
- **Level 3 (Advanced):** entanglement/Bell states, algorithms I, Qiskit, Cirq, error correction, careers.
- **Level 4 (Expert):** Shor's algorithm, GenAI lessons, PennyLane, TensorFlow Quantum, Braket, QFT, QPE, fault tolerance/magic states, PQC migration, reading quantum claims, AI×quantum, software stack lab, quantum sensing.
- **Level 5 (PhD):** societal/economic impact, cloud quantum, complexity, topological, adiabatic/QAOA, advanced QML, quantum networking.

Learner surfaces beyond lessons and quizzes: **Capstone Tiers 1–3** (`capstone.html`: Bell pair, Grover, VQC/barren plateau, each with rubrics and starter snippets), **Certificates** (`certificate.html`, printable level/course certificates with deterministic checksum verification links), and the auth-gated **instructor cohort dashboard** (`admin.html`). The sidebar exposes spaced repetition, a 10-question placement diagnostic, and three audience tracks (Physics, Computer Science, Executive) with a math/code visibility override. Lessons with `lastReviewed` show a "Last reviewed: YYYY-MM" badge.

⚠️ CONFLICT: `quantum-course/README.md` footer states "Version: 1.1.0 | Last Updated: December 2026", while `package.json` and `COURSE_DATA.meta.version` report `1.0.0`. See `wiki/contradiction_log.md`.

See [Curriculum Registry](curriculum-registry.md), [Question Types and Assessment](question-types-and-assessment.md), and [Freshness and Quality](freshness-and-quality.md).

Last updated: 2027-01-01 | Sources: quantum-course/README.md, docs/AUTHORING_GUIDE.md, docs/FRESHNESS.md, quantum-course/course-data.js, package.json
