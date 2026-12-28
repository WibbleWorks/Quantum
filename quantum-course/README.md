# 🚀 Quantum Computing Mastery - From 101 to PhD

## 🌟 Introduction

**Quantum Computing Mastery** is a comprehensive, interactive web-based course that takes you from absolute beginner to PhD-level knowledge in quantum computing. This course features:

- ✨ **Interactive Animations**: Visualize quantum concepts like the Bloch sphere, double-slit experiments, and quantum circuits
- 📝 **Adaptive Quizzes**: Test your knowledge with intelligent quizzes that adapt to your understanding
- 🎯 **Reinforcement Learning**: Automatically identifies weak areas and provides targeted reinforcement
- 📊 **Progress Tracking**: Monitor your learning journey with detailed statistics
- 🏆 **Gamified Learning**: Earn confidence scores and unlock advanced content as you master concepts

## 📁 Project Structure

```
quantum-course/
├── index.html              # Main course HTML structure
├── styles.css              # Complete styling with modern design
├── supabase-config.js      # Phase A — your Supabase project URL + anon key (blank by default)
├── supabase.js             # Phase A — auth + cloud sync layer (window.quantumAuth)
├── course-data.js          # L1-L4 lesson metadata + quizzes (source of truth for COURSE_DATA)
├── course-registry.js      # Phase 5 single registration loader (CourseRegistry.registerLesson / setLevelDescription)
├── core-curriculum.js      # L5-L8 + validateCurriculum() (registers via CourseRegistry)
├── phase3-curriculum.js    # L11, L12, L21-L26 (via CourseRegistry)
├── quantum-modules.js      # L27-L29 (Fault Tolerance, PQC Migration, Reading Quantum Claims) + magic-state calculator (via CourseRegistry)
├── phase5-modules.js       # L30-L33 (AI × Quantum, Software Stack Lab, Quantum Networking, Careers) + memory-wall/career widgets (via CourseRegistry)
├── phase8-modules.js       # L34 M9 Quantum Sensing Primer (via CourseRegistry)
├── study-tools.js          # Phase 4 pure helpers: spaced repetition, placement, tracks, certificates, partial credit, shuffling, circuit grading
├── capstone.html           # Capstone Project Track — Tiers 1–3 (Bell pair, Grover, VQC/barren plateau; not a numbered lesson)
├── certificate.html        # Certificates page: earned level/course certificates + verification links (printable)
├── admin.html              # Instructor cohort dashboard (auth-gated; progress_admin_view / cohort_pass_rate / certificate check)
├── genai-extensions.js     # L13, L14, L18, L19 GenAI + Impact (via CourseRegistry)
├── practical-examples.js   # L9, L10, L15-L17, L20 hands-on + QuantumLab (via CourseRegistry)
├── progress-merge.js       # Pure merge logic for cloud+local progress (unit-tested)
├── attempt-queue.js        # Pure offline quiz-attempt queue + per-lesson attempt numbering
├── quantum-sim.js          # Pure quantum simulation core (statevector/gates/Bloch/noise), no DOM
├── quantum-animations.js   # Interactive quantum visualizations
├── quiz-system.js          # Adaptive quiz + multi-select/ordering/re-quiz renderer
├── main.js                 # Main course controller (async lesson body loader + auth sync)
├── lessons/                # External lesson HTML partials (L1-L4, L13-L14, L18-L19)
│   ├── quantum_mechanics_intro.html
│   ├── wave_particle_duality.html
│   ├── superposition_qubits.html
│   ├── single_qubit_gates.html
│   ├── quantum_genai_intro.html
│   ├── quantum_genai_advanced.html
│   ├── quantum_societal_impact.html
│   └── quantum_economic_impact.html
└── README.md               # This file

Repo root (outside quantum-course/):
├── scripts/validate-curriculum.js  # CI validator (same load order as index.html)
├── scripts/verify-samples.py       # Framework + capstone Python sample verification (10 executable samples, pinned venv)
├── scripts/generate-readme.js      # Regenerates the course overview block above (`npm run gen:readme`)
├── scripts/browser-smoke.mjs       # Playwright browser smoke suite (`npm run test:smoke`)
├── scripts/check-freshness.js     # Quarterly freshness audit (`npm run check:freshness`, CI-gated)
├── requirements-verify.txt         # Pinned Python frameworks used by CI for verify-samples.py
├── .github/workflows/ci.yml        # CI: tests + validator + README check + pinned Python samples + Playwright smoke
├── docs/LIGHTHOUSE_2026-12.md      # Latest Lighthouse audit (accessibility 100 mobile + desktop)
└── docs/FRESHNESS.md               # Quarterly content-refresh ritual + lastReviewed rule
```

## 🚀 Quick Start

### Option 1 (recommended): Local HTTP server
Most lesson bodies are loaded as HTML partials via `fetch()`, which requires
an HTTP origin. Start a small server and open the course in your browser:

```bash
cd quantum-course
python3 -m http.server 8000
# Open http://localhost:8000 in your browser
```

If a lesson body fails to load you'll see a guidance message telling you to
run the local server; that's the symptom of opening via `file://` instead of
`http://`.

### Option 2: Open Locally via file:// (limited)
Simply open `index.html` in any modern web browser. The course shell,
navigation, animations, and quizzes work entirely client-side with no server
required. **However, lessons whose bodies live in `lessons/*.html` will fail
to render their content** — `fetch()` is blocked on `file://` origins in
modern browsers. For the full experience use Option 1.

```bash
# Navigate to the course directory
cd quantum-course

# Open in browser (macOS)
open index.html

# Or use Python to serve
python -m http.server 8000
# Then open http://localhost:8000
```

### Option 3: Deploy to a static web host
Copy all files (including the `lessons/` directory) to any static web host (GitHub Pages, Netlify, Vercel, S3, etc.). The course requires no backend — it's a pure static site, but the `lessons/` partials are fetched at view time, so the host must serve the `lessons/` directory at its expected path.

### Option 4: Multi-user install with cloud sync (Phase A)
The course ships offline-first; per-user progress is held in `localStorage` by default
and lost on browser-clear / device-switch. To give learners cross-device saved progress,
social login (Google / GitHub / email magic-link), and an admin cohort view, set up a
Supabase project by following **`docs/SUPABASE_SETUP.md`**:

1. Create a Supabase project, run `supabase/schema.sql` in its SQL editor.
2. Enable the Google / GitHub / email providers in the dashboard.
3. Paste your Project URL + "anon public" key into `quantum-course/supabase-config.js`.
4. Redeploy the static site — within seconds `#authBar` in the header paints the
   sign-in buttons, signed-in users' `localStorage` write-throughs to the cloud
   `public.progress` table, and every quiz attempt is queued locally and
   flushed to `public.quiz_attempts` (with a real per-lesson `attempt_number`)
   for cohort analytics. Offline attempts stay queued and flush on next
   sign-in/online; see `attempt-queue.js`.

If `supabase-config.js` is left as-shipped (blank URL / blank key), the bar shows a
small "Cloud sync off" grey pill and everything else keeps working — the offline
path is fully preserved.

<!-- COURSE_OVERVIEW:START -->
<!-- Generated from COURSE_DATA by `node scripts/generate-readme.js` — do not edit by hand; run `npm run gen:readme` after changing lessons. -->

## 🎓 Course Structure

The course is organized into **5 progressive levels** (lesson numbers are non-linear across data files by design; lessons below are sorted by number within each level):

### 🎓 Level 1: Quantum Computing 101 (Beginner)
**Prerequisites**: None
1. Introduction to Quantum Mechanics
2. Wave-Particle Duality
3. Quantum Superposition and Qubits

### 🔧 Level 2: Quantum Gates and Circuits (Intermediate)
**Prerequisites**: Level 1 completion
4. Single Qubit Gates
5. Multi-Qubit Gates
6. Quantum Circuits

### 🔬 Level 3: Advanced Quantum Concepts (Advanced)
**Prerequisites**: Level 2 completion
7. Entanglement & Bell States
8. Quantum Algorithms I
9. Hands-on Qiskit *(Lab Track)* *(last reviewed 2026-12)*
10. Hands-on Cirq *(Lab Track)* *(last reviewed 2026-12)*
11. Quantum Error Correction *(last reviewed 2026-12)*
33. Careers in Quantum *(last reviewed 2026-12)*

### 🚀 Level 4: Quantum Algorithms and Protocols (Expert)
**Prerequisites**: Level 3 completion
12. Shor’s Algorithm *(last reviewed 2026-12)*
13. Quantum Meets GenAI *(last reviewed 2026-12)*
14. Advanced Quantum GenAI *(last reviewed 2026-12)*
15. Hands-on PennyLane *(Lab Track)* *(last reviewed 2026-12)*
16. Hands-on TensorFlow Quantum *(Lab Track)* *(last reviewed 2026-12)*
17. Hands-on Amazon Braket *(Lab Track)* *(last reviewed 2026-12)*
21. Quantum Fourier Transform *(last reviewed 2026-12)*
22. Quantum Phase Estimation *(last reviewed 2026-12)*
27. Fault Tolerance & Magic States *(last reviewed 2026-12)*
28. Post-Quantum Cryptography & the Migration Playbook *(last reviewed 2026-12)*
29. Reading Quantum Claims Critically *(last reviewed 2026-12)*
30. AI × Quantum: Both Directions *(last reviewed 2026-12)*
31. The Quantum Software Stack Lab *(Lab Track)* *(last reviewed 2026-12)*
34. Quantum Sensing: The Third Pillar *(last reviewed 2026-12)*

### 🎓 Level 5: Research Frontiers (PhD)
**Prerequisites**: Level 4 completion
18. Societal Impact of Quantum Computing *(last reviewed 2026-12)*
19. Economic Impact of Quantum Technologies *(last reviewed 2026-12)*
20. Cloud Quantum Computing *(Lab Track)* *(last reviewed 2026-12)*
23. Quantum Complexity Theory *(last reviewed 2026-12)*
24. Topological Quantum Computing *(last reviewed 2026-12)*
25. Adiabatic Quantum Computing & QAOA *(last reviewed 2026-12)*
26. Advanced Quantum Machine Learning *(last reviewed 2026-12)*
32. Quantum Networking & Distributed Quantum Computing *(last reviewed 2026-12)*

**34 lessons, 345 quiz questions** (multiple-choice: 272, multi-select: 35, ordering: 34, code-reading: 3, circuit-construction: 1), 5 levels + the hands-on Lab Track. Run `npm run validate` / `npm test` at the repo root to verify the curriculum invariants.

Assessment & credentials: **Capstone Tiers 1–3** ([capstone.html](capstone.html)) · **Certificates** ([certificate.html](certificate.html)). Lessons carrying a `lastReviewed` date show a visible **Last reviewed: YYYY-MM** badge in the lesson header — see [docs/FRESHNESS.md](../docs/FRESHNESS.md) for the quarterly refresh ritual.

<!-- COURSE_OVERVIEW:END -->

### 🧭 Study Tools, Spaced Repetition & Certificates
- **Spaced repetition**: quiz results schedule weak concepts for 1/3/7-day reviews (SM-2-lite). Due concepts appear in the sidebar under "Due for Review"; clicking one starts a concept re-quiz. The schedule is stored in your progress blob and merged across devices.
- **Placement diagnostic**: click "🎯 Placement diagnostic" in the sidebar for a 10-question diagnostic across all five levels; the results screen recommends a starting level and can mark earlier levels as known.
- **Learning tracks**: choose Physics (math-forward), Computer Science (code-forward), or Executive (concepts + implications; math displays and lesson code examples hidden) in the sidebar, with a "Show math & code examples" checkbox to override per browser.
- **Certificates**: open [`certificate.html`](certificate.html) (linked from the sidebar) once you complete a level to view/print its certificate and copy a verification link. Offline verification is a deterministic checksum; cloud cohort instructors can confirm underlying attempts via `quiz_attempts` / `progress_admin_view` / `cohort_pass_rate`.
- **Instructor dashboard**: [`admin.html`](admin.html) is an auth-gated cohort dashboard (requires a Supabase account with `app_metadata.role.course_admin = true`). It shows a pseudonymous cohort summary + leaderboard (`progress_admin_view`), per-lesson pass-rate lookup (`cohort_pass_rate`), the Capstone Tiers 1–3 grading rubric reference, and an offline certificate-code checker. Assignments/capstone-submission tables are not in the schema yet (documented on the page).
- **Offline quiz-attempt queue**: every attempt is queued locally with a sequential per-lesson `attempt_number` and flushed to Supabase when signed in + online (failed sends stay queued; queue is scoped per account so shared browsers do not cross-attribute, anonymous attempts are claimed on sign-in, queued numbers are renumbered after cloud merges, and the queue is capped at 200 entries). Counts merge by max across devices; truly simultaneous multi-device sessions can still interleave numbers (audit-only; no unique constraint).

### 🏁 Capstone Project Track (Assessment)
A project-based assessment track alongside the lessons, not a numbered lesson:
- **[Capstone Tiers 1–3](capstone.html)**: three project tiers with rubrics, deliverables and self-checks, each with a verified runnable starter snippet.
  - **Tier 1 (Beginner, 2–4 h):** build a Bell pair in the in-browser circuit simulator, reproduce it in Qiskit 2.x, add depolarizing noise with `AerSimulator` + `NoiseModel`, compare histograms, and write a short report.
  - **Tier 2 (Intermediate, 3–5 h):** implement Grover on 2–3 qubits, measure the success probability across iterations, plot the amplitude-amplification curve, and explain shot-noise deviations.
  - **Tier 3 (Advanced, 4–6 h):** train a PennyLane VQC on a tiny XOR dataset, deliberately reproduce a barren plateau with a global cost, and fix it with a local cost function.
Linked from the sidebar under "Capstone Track".

## 🎮 Interactive Features

### 1. **Bloch Sphere Playground**
- Interactive Bloch sphere playground: θ/φ sliders, X/Y/Z/H/S/T gate matrices move the state arrow, Born-rule measurement collapses it, 3D orthographic projection with depth-shaded great circles, and a live text readout (screen-reader alternative)

### 2. **Double-Slit Histogram Simulation**
- Fire 100/1000 particles and watch the interference pattern EMERGE as an accumulated landing histogram (sampled from |ψ|²)
- Toggle observation vs unobserved: which-path observation collapses the fringes into an envelope
- Live particle counter and readout

### 3. **Quantum Circuit Simulator**
- Click a wire to choose the target qubit, add H/X/Y/Z/S/T/CNOT/CZ/SWAP/Measure gates, then Run
- Real 2ⁿ statevector simulation (from 1 to 4 qubits) with a Born-rule probability chart
- Depolarizing-noise slider (stochastic, pedagogical) to see fidelity decay
- Live readout of top outcomes and active noise level

### 4. **Adaptive Quiz System**
- Multiple-choice, multi-select, ordering, code-reading and circuit-construction questions with explanations
- Question pools (>=10 per quiz) sampled per attempt (difficulty-weighted selection)
- Option-order shuffling to remove answer-position bias
- Ordering partial credit (fraction of positions correct); circuit-construction graded by final-state fidelity
- Timed quizzes for challenge
- Instant feedback on answers (aria-live announced)
- Identifies weak areas automatically
- Per-concept re-quiz mode
- Recommends reinforcement content (toast is a polite live region)
- Spaced repetition: weak concepts are scheduled for 1/3/7-day reviews and surface under "Due for Review" in the sidebar
- Placement diagnostic (10 questions across levels) recommends a starting level and can mark earlier levels as known
- Audience tracks (Physics / Computer Science / Executive) + "Show math & code examples" toggle (Executive hides matrix displays and lesson code examples; quiz code snippets stay visible)
- Keyboard-accessible multi-select / ordering options (checkbox roles, aria-checked, Enter/Space)
- Mobile Learn / Lab / Quiz tabs at <= 900px with canvas re-sizing

### 5. **Reinforcement Learning**
- System tracks your mastery of each concept
- Scores below 60% trigger reinforcement recommendations
- Concepts above 85% are marked as mastered
- Personalized learning path based on your performance

## 🎯 Adaptive Learning Algorithm

The course uses an intelligent adaptive learning system:

1. **Concept Tracking**: Each question is tagged with specific concepts
2. **Mastery Calculation**: Tracks your percentage correct for each concept
3. **Weak Area Identification**: Concepts below 60% mastery are flagged
4. **Reinforcement Recommendation**: Suggests specific lessons to review
5. **Confidence Scoring**: Calculates overall confidence based on scores and weak areas

### Confidence Score Formula:
```
confidence = quiz_score - (weak_concept_count × 5)
confidence = max(0, min(100, confidence))
```

## 📊 Progress Tracking

- **Local Storage**: All progress is saved in browser localStorage
- **Lesson Completion**: Marks lessons as complete when quizzes are passed
- **Score History**: Tracks the latest per-lesson score locally (and appends quiz attempts to the cloud audit trail when signed in)
- **Time Tracking**: Records total time spent learning
- **Activity Log**: Logs all learning activities

## 🎨 Design Features

### Modern UI/UX
- Dark theme optimized for long study sessions
- Responsive design works on all devices
- Smooth animations and transitions
- Accessible color scheme
- Keyboard navigable

### Visual Design
- Quantum-inspired color palette
- Custom animations for quantum concepts
- Clean, professional typography
- Intuitive navigation
- Progress indicators

### Mathematical Notation
- Beautiful rendering of quantum equations
- Dirac notation support (|0⟩, |1⟩, |ψ⟩)
- Matrix representations of gates
- Complex number visualization

## 🔧 Customization

### Adding New Lessons
To add a new lesson to the course:

1. **Edit course-data.js** (for Level 1/2 content), **quantum-modules.js** (L27-L29), **phase5-modules.js** (L30-L33), **phase8-modules.js** (L34 M9), **genai-extensions.js** (GenAI/Impact), or **practical-examples.js** (hands-on library lessons), and register new lessons through the single loader `CourseRegistry.registerLesson('<level>', lesson)` (do not mutate `COURSE_DATA.levels.*.lessons` directly):

```javascript
CourseRegistry.registerLesson('beginner', {
    id: "new_lesson_id",
    title: "Lesson Title",
    subtitle: "Lesson subtitle",
    level: "beginner", // or intermediate, advanced, expert, phd
    number: 34, // unique lesson number (next contiguous slot for this course)
    estimatedTime: 30, // Minutes
    difficulty: 2, // 1-5 scale
    prerequisites: ["prerequisite_lesson_id"],
    unlocked: false, // Start as locked
    lastReviewed: "2026-12", // include for time-sensitive lessons
    sources: ["Source 1", "Source 2"],

    content: `
        <div class="lesson-section">
            <h3>Section Title</h3>
            <p>Lesson content here...</p>
        </div>
    `,

    concepts: ["Concept 1", "Concept 2"],

    quiz: {
        id: "quiz_id",
        title: "Quiz Title",
        passingScore: 70,
        timeLimit: 300, // seconds

        questions: [
            {
                id: "q1",
                type: "multiple-choice",
                question: "Question text?",
                options: [
                    { text: "Option 1", isCorrect: true, feedback: "Correct explanation" },
                    { text: "Option 2", isCorrect: false, feedback: "Why this is wrong" }
                ],
                explanation: "Detailed explanation of the answer",
                difficulty: 2,
                concept: "Related Concept"
            }
        ]
    }
});
```

2. **Validate and run** - run `npm test`, `npm run validate`, and `npm run gen:readme` (regenerates the course overview above), then open the course; the new lesson appears in the navigation.

### Customizing Styling
Edit `styles.css` to customize:
- Color scheme
- Fonts
- Layout
- Animations
- Responsive breakpoints

### Adding New Animations
Add new animation types to `quantum-animations.js`:

```javascript
class NewAnimation {
    constructor(parent) {
        this.parent = parent;
    }
    
    start(data) {
        // Setup animation
        this.parent.addControl('Control Name', () => this.doSomething());
        this.parent.renderFrame();
    }
    
    render(time) {
        // Render animation frame
    }
}
```

## 🎓 Learning Path Recommendations

### For Absolute Beginners (No Quantum Physics)
1. Start with "Introduction to Quantum Mechanics"
2. Complete "Wave-Particle Duality"
3. Study "Quantum Superposition and Qubits"
4. Take the quizzes and review any weak areas
5. Move to Level 2: Quantum Foundations

### For Physics Students
1. Skip basic physics lessons if comfortable
2. Start with "Quantum Superposition and Qubits"
3. Focus on mathematical representations
4. Move quickly to quantum gates and circuits

### For Computer Science Students
1. Focus on computational aspects
2. Understand how quantum gates differ from classical gates
3. Study quantum algorithms in detail
4. Learn about quantum complexity

### For Experts (Review/Refresh)
1. Start with advanced topics
2. Use quizzes to test current knowledge
3. Focus on weak areas identified by the system
4. Explore PhD-level research frontiers

## 📱 Browser Compatibility

- ✅ **Chrome/Chromium**: Full support
- ✅ **Firefox**: Full support
- ✅ **Safari**: Full support
- ✅ **Edge**: Full support
- ⚠️ **Mobile**: Responsive design works, but animations may be limited

## 🔒 Privacy & Data

- **No Tracking**: The course uses no external tracking or analytics
- **Local Storage**: Progress is saved in your browser by default; export/import JSON available
- **Offline Use**: Works completely offline once loaded (lessons split into `lessons/*.html` need an HTTP server)
- **No account required**: Optional Supabase sign-in (Google/GitHub/email magic link) enables cross-device sync — see `docs/SUPABASE_SETUP.md`. Without it, progress stays local.
- **Open Source**: You can view and modify all code

## 🤝 Contributing

This course is designed to be extended and improved:

1. **Fork the repository**
2. **Create a feature branch**
3. **Make your changes**
4. **Submit a pull request**

### Ways to Contribute:
- Add new lessons and content
- Improve existing animations
- Add more quiz questions
- Enhance the adaptive learning algorithm
- Improve accessibility
- Translate to other languages
- Fix bugs and issues

## 📄 License

This course is provided as **open educational material**. You are free to:

- Use it for personal learning
- Use it in educational settings
- Modify and extend it
- Share it with others

Please maintain attribution to the original creators.

## 🙏 Acknowledgments

- **Richard Feynman**: For inspiring the vision of quantum computers
- **Peter Shor**: For showing the practical power of quantum computing
- **David Deutsch**: For formalizing quantum computation
- **All quantum researchers**: For advancing the field

## 🌐 Resources

### Learn More About Quantum Computing:
- [Quantum Computing Report](https://quantumcomputingreport.com/)
- [IBM Quantum](https://www.ibm.com/quantum-computing/)
- [Google Quantum AI](https://quantumai.google/)
- [Microsoft Quantum](https://azure.microsoft.com/en-us/products/quantum/)

### Books:
- "Quantum Computation and Quantum Information" - Nielsen & Chuang
- "Quantum Computing: An Applied Approach" - Hidary
- "Programming Quantum Computers" - Johnston et al.

### Courses:
- MIT OpenCourseWare: Quantum Computation
- Caltech: Quantum Computing Bootcamp
- edX: Quantum Computing Fundamentals

## 🚀 Future Enhancements

Planned features for future versions:

1. **More interactive visualizations** and practice labs
2. **Community Features**: Share progress and compete on leaderboards
3. **Certification**: Earn certificates for completion
4. **Multi-language Support**: Translations to other languages
5. **Mobile App**: Native mobile applications
6. **VR/AR**: Virtual reality quantum visualizations
7. **Cohort assignments/submissions**: schema migrations for instructor assignments and capstone submissions on top of `admin.html` (dashboard currently covers progress, leaderboard, pass rates, certificate checks)

*Already shipped: 34 lessons with 345 quiz questions (including M4 AI × Quantum, M5 Software Stack Lab, M6 Quantum Networking, M8 Careers, and M9 Quantum Sensing), the Capstone Tiers 1–3 assessment track (Bell pair, Grover, VQC/barren plateau), spaced repetition, placement diagnostic, audience tracks, certificates, mobile tabs, CourseRegistry loader + CI validator + Playwright smoke suite, visible freshness badges, ~100 code examples (Qiskit, Cirq, PennyLane, TFQ, Braket — refreshed against Dec-2026 releases: Qiskit 2.6, Cirq 1.8, PennyLane 0.45, Braket SDK 1.129; TFQ kept as a legacy notice), real Bloch/double-slit/circuit simulations, a simulated interactive lab, export/import, optional cloud sync, Lighthouse-100 accessibility pass.*

## 📞 Support

For questions, issues, or feedback:

- **GitHub Issues**: Open an issue in the repository
- **Email**: Contact the maintainers
- **Discord**: Join the Quantum Computing community

## 💫 Start Your Quantum Journey!

Open `index.html` in your browser and begin your journey from quantum computing 101 to PhD-level mastery!

The future of computing is quantum. Are you ready?

---

**Built with ❤️ for learners everywhere**

*Version: 1.1.0 | Last Updated: December 2026*
