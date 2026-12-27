// Quantum Computing Course - Phase 3 Curriculum (Tier 1 overflow + Tier 2 PhD core)
// =============================================================================
// Adds 8 lessons that deliver the advertised "PhD-level" promise:
//
//   Tier 1 overflow (closes the algorithm/error-correction half of the L4->L9 hole):
//     L11 Quantum Error Correction        (Advanced / Level 3)
//     L12 Shor's Algorithm                 (Expert   / Level 4)
//
//   Tier 2 PhD core (the headline topics missing under the "PhD" label):
//     L21 Quantum Fourier Transform         (Expert   / Level 4)  -- prereq for L12
//     L22 Quantum Phase Estimation          (Expert   / Level 4)  -- prereq for L12
//     L23 Quantum Complexity (BQP, QMA)     (PhD      / Level 5)
//     L24 Topological Quantum Computing     (PhD      / Level 5)
//     L25 Adiabatic QC & QAOA               (PhD      / Level 5)
//     L26 Advanced Quantum Machine Learning (PhD      / Level 5)
//
// Per docs/CONTENT_IMPROVEMENT_ROADMAP.md the proposed tiering puts QFT and QPE
// in EXPERT level (not PhD) because they are the building blocks Shor needs.
//
// Load order in index.html:
//   <script src="course-data.js"></script>
//   <script src="core-curriculum.js"></script>
//   <script src="phase3-curriculum.js"></script>     <-- THIS FILE
//   <script src="genai-extensions.js"></script>
//   <script src="practical-examples.js"></script>
//   <script src="main.js"></script>
// main.js's load-time call to validateCurriculum() will then verify all 8 new
// lessons (duplicate numbers, dangling prerequisites, thin quizzes, etc.).

(function () {
    'use strict';

    if (typeof COURSE_DATA === 'undefined') {
        console.error('ERROR: COURSE_DATA not loaded. Load course-data.js before phase3-curriculum.js.');
        return;
    }

    // Shared helper for compact content strings (avoids 400-char inline HTML).
    function misconceptionBox(title, body) {
        return [
            '<div class="lesson-section">',
            '<h3>\u26D4 Common misconception: ' + title + '</h3>',
            body,
            '</div>'
        ].join('');
    }
    function workedExampleBox(title, steps) {
        return [
            '<div class="lesson-section">',
            '<h3>\uD83E\uDC80 Worked example: ' + title + '</h3>',
            steps,
            '</div>'
        ].join('');
    }
    function whyThisMatters(body) {
        return [
            '<div class="lesson-section">',
            '<h3>\uD83D\uDE80 Why this matters</h3>',
            body,
            '</div>'
        ].join('');
    }

    // =========================================================================
    // LESSON 21: QUANTUM FOURIER TRANSFORM (Expert / Level 4)
    // Placed here so it can be a prerequisite of L22 QPE -> L12 Shor.
    // =========================================================================
    COURSE_DATA.levels.expert.lessons.quantum_fourier_transform = {
        id: "quantum_fourier_transform",
        title: "Quantum Fourier Transform",
        subtitle: "The engine behind Shor, QPE, and most exponential speedups",
        level: "expert",
        number: 21,
        estimatedTime: 60,
        difficulty: 4,
        prerequisites: ["quantum_algorithms_1"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: ["Nielsen & Chuang, Ch. 5", "Qiskit 2.x QFT references"],

        content: [
            '<div class="lesson-section">',
            '<h3>\uD83D\uDD11 What you\u2019ll build in this lesson</h3>',
            '<p>You\u2019ll understand the discrete Fourier transform as a <em>unitary</em>, see why the quantum version (QFT) is exponentially faster than the classical FFT for the operations where it matters, and trace the QFT circuit construction by hand for n=2 and n=3. This is the prerequisite for Quantum Phase Estimation (L22) and Shor\u2019s algorithm (L12).</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDCD0 The classical DFT and its quantum cousin</h3>',
            '<p>The discrete Fourier transform (DFT) of a vector (a_0, ..., a_{N-1}) is a new vector (A_0, ..., A_{N-1}) where A_k = (1/\u221aN) \u03a3_j a_j \u00b7 e^{2\u03c0i\u00b7jk/N}. The fast Fourier transform (FFT) computes it in O(N log N) classical operations, where N = 2^n for n-bit inputs.</p>',
            '<p>The <strong>Quantum Fourier Transform</strong> is the same map, but applied to the amplitudes of a quantum state |x\u27e9 = \u03a3_j a_j |j\u27e9:</p>',
            '<div class="math-display">',
            '<p>QFT |x\u27e9 = (1/\u221a(2^n)) \u03a3_{k=0}^{2^n-1} e^{2\u03c0i\u00b7xk/2^n} |k\u27e9</p>',
            '</div>',
            '<p>The crucial observation: on a quantum computer the QFT needs only <strong>O(n^2)</strong> gates (and even O(n log n) with approximations), whereas reading a full classical description of the input takes O(N) \u2014 but <em>computing</em> a classical FFT of N amplitudes takes O(N log N) = O(2^n \u00b7 n). The catch: you cannot read all 2^n output amplitudes (measurement collapses to one), so the speedup is only useful when the QFT is part of a larger algorithm (Shor, QPE) where the next step extracts one relevant amplitude.</p>',
            '</div>',

            misconceptionBox(
                'the QFT does not "output the Fourier spectrum"',
                '<p>A common expectation is that running QFT on |x\u27e9 and measuring yields the Fourier spectrum of x. <strong>It does not, directly.</strong> QFT produces a superposition whose amplitudes ARE the Fourier coefficients, but measuring collapses to one basis state with the corresponding probability. To USE the spectrum you need a follow-up algorithm whose success probability depends on the relevant amplitude \u2014 that is what Shor and QPE do.</p>'
            ),

            '<div class="lesson-section">',
            '<h3>\uD83E\uDC80 QFT circuit construction</h3>',
            '<p>The QFT has a beautiful recursive circuit. For n qubits:</p>',
            '<ol>',
            '<li>Apply <strong>H</strong> to qubit 0, followed by controlled-R_2, R_3, ..., R_n rotations from qubits 1, 2, ..., n-1 into qubit 0 (R_k = rotation by 2\u03c0/2^k).</li>',
            '<li>Recurse on qubits 1 through n-1 (the same pattern on one fewer qubit).</li>',
            '<li>Swap qubit order at the end (the bit-reversal step).</li>',
            '</ol>',
            '<p>Total gate count: \u03a3_{k=1}^{n} k = O(n^2) gates, plus O(n) for the swaps. With approximation (\u03b5-close rotations only) this drops to O(n log n).</p>',
            '</div>',

            workedExampleBox(
                'QFT on 2 qubits',
                '<p>For n=2, basis order is {|00\u27e9, |01\u27e9, |10\u27e9, |11\u27e9}. The QFT matrix is:</p>',
                '<div class="math-display">',
                '<p>QFT_4 = (1/2) [[1, 1, 1, 1], [1, i, -1, -i], [1, -1, 1, -1], [1, -i, -1, i]]</p>',
                '</div>',
                '<p>Circuit: H on q_0, then CR_2 (control q_1, target q_0) with R_2 = diag(1, e^{i\u03c0/2}), then H on q_1, then SWAP q_0,q_1. Tracing |00\u27e9 \u2192 (|00\u27e9+|01\u27e9+|10\u27e9+|11\u27e9)/2 confirms QFT|00\u27e9 = (1/2)\u03a3_k |k\u27e9 (the all-ones superposition, as expected for the DFT of an impulse).</p>'
            ),

            '<div class="lesson-section">',
            '<h3>\uD83D\uDE80 Why this matters</h3>',
            '<p>The QFT is the engine of nearly every famous "exponential" quantum speedup: Shor\u2019s factoring (L12) calls QFT to extract the period; Quantum Phase Estimation (L22) wraps QFT to estimate eigenphases of unitaries; the Hidden Subgroup framework generalises both. Without the QFT, a quantum computer is essentially a Grover machine (quadratic at best). With it, you get the speedups that justify the field.</p>',
            '</div>'
        ].join(''),

        concepts: [
            "Quantum Fourier Transform",
            "Discrete Fourier Transform",
            "QFT Circuit Construction",
            "Bit Reversal",
            "Approximate QFT"
        ],

        quiz: {
            id: "quantum_fourier_transform_quiz",
            title: "Quantum Fourier Transform Quiz",
            passingScore: 85,
            timeLimit: 480,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "How many gates does the exact n-qubit QFT require, and how does this compare to the classical FFT on 2^n amplitudes?",
                    options: [
                        { text: "QFT: O(n\u00b2); FFT: O(2^n \u00b7 n) \u2014 the quantum version is exponentially smaller in the input size, but you cannot read all 2^n output amplitudes", isCorrect: true },
                        { text: "Both take O(2^n) gates; no speedup", isCorrect: false },
                        { text: "QFT: O(n log n); FFT: O(n log n) \u2014 same asymptotic cost", isCorrect: false },
                        { text: "QFT: O(2^n); FFT: O(n\u00b2) \u2014 quantum is slower", isCorrect: false }
                    ],
                    explanation: "The QFT needs O(n\u00b2) Hadamard + controlled-rotation gates (recursive construction); the FFT on a 2^n-element vector needs O(2^n \u00b7 n) operations. The catch: the QFT produces a superposition you cannot fully read \u2014 the speedup only matters when a downstream step (Shor, QPE) extracts the one relevant amplitude.",
                    difficulty: 2,
                    concept: "Discrete Fourier Transform"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "What does QFT|00...0\u27e9 (n qubits all in |0\u27e9) produce?",
                    options: [
                        { text: "(1/\u221a(2^n)) \u03a3_{k=0}^{2^n-1} |k\u27e9 \u2014 the uniform superposition (DFT of an impulse is the all-ones vector)", isCorrect: true },
                        { text: "|00...0\u27e9 itself (QFT fixes |0\u27e9)", isCorrect: false },
                        { text: "A single basis state picked at random", isCorrect: false },
                        { text: "|11...1\u27e9 (the bit-reversed input)", isCorrect: false }
                    ],
                    explanation: "QFT of the impulse |0...0\u27e9 is (1/\u221aN) \u03a3_k |k\u27e9 \u2014 the uniform superposition \u2014 because the DFT of a Kronecker delta is the all-ones vector (each A_k = (1/\u221aN) \u00b7 1 \u00b7 e^0 = 1/\u221aN). Equivalently, H^{\u2297n}|0...0\u27e9 = |+...+\u27e9 \u2014 the n Hadamards at the start of the QFT circuit give this directly.",
                    difficulty: 2,
                    concept: "Quantum Fourier Transform"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "Why does the QFT circuit include a final SWAP-reversal step?",
                    options: [
                        { text: "Because the recursive construction outputs amplitudes in bit-reversed order; the swaps restore natural order so the next algorithm reads phases correctly", isCorrect: true },
                        { text: "Because the QFT is not unitary without the swaps", isCorrect: false },
                        { text: "To cancel the Hadamards at the start", isCorrect: false },
                        { text: "To fix a bug in the rotation gates", isCorrect: false }
                    ],
                    explanation: "The recursive QFT processes qubits from most- to least-significant but writes the phase into the opposite-order output qubits, so the natural-state vector comes out bit-reversed. A SWAP network at the end (O(n/2) swaps) reverses the order so downstream stages (e.g. continued-fraction extraction in Shor) read the answer in the correct bit order.",
                    difficulty: 3,
                    concept: "Bit Reversal"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "What is the \u201capproximate QFT\u201d and why is it standard practice at scale?",
                    options: [
                        { text: "Drop rotation gates R_k with k > some cutoff m; their angle is so small the error per gate is <\u03b5, and dropping them takes gate count from O(n\u00b2) to O(n log n) with bounded \u03b5-error", isCorrect: true },
                        { text: "Approximate QFT means using a classical FFT instead", isCorrect: false },
                        { text: "Replace each H with an approximate classical random bit", isCorrect: false },
                        { text: "Drop the SWAP step entirely, which is always safe", isCorrect: false }
                    ],
                    explanation: "Controlled rotations R_k = diag(1, e^{2\u03c0i/2^k}) have angle 2\u03c0/2^k. For k \u2265 m (large), the angle is tiny; dropping those gates incurs a bounded error \u0394 ~ n/2^m. Choosing m = O(log(1/\u03b5) + log n) gives an O(n log n)-gate QFT approximation within \u03b5 of the exact unitary, which is essential because every rotation gate on real hardware has finite fidelity.",
                    difficulty: 4,
                    concept: "Approximate QFT"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "Common misconception: \u201cI can use QFT to extract the frequency of a quantum signal.\u201d When does this actually work?",
                    options: [
                        { text: "When the signal is encoded as a periodic superposition \u03a3_j |j\u27e9 with period r \u2014 QFT concentrates amplitude on multiples of 2^n/r, and measuring yields a value from which r is recovered (the Shor step)", isCorrect: true },
                        { text: "Any quantum signal \u2014 QFT always gives a sharp frequency peak on measurement", isCorrect: false },
                        { text: "Never \u2014 QFT cannot be used for frequency extraction at all", isCorrect: false },
                        { text: "Only on a single qubit", isCorrect: false }
                    ],
                    explanation: "QFT alone on an arbitrary state gives a spread of amplitudes; measuring yields a random outcome. The payoff comes when the input is a PERIODIC superposition (e.g. from Shor\u2019s modular-exponentiation step): the QFT then concentrates amplitude on multiples of 2^n/r, and the measured value is close to k\u00b7(2^n/r) for some k. Continued fractions on the classical side recover r. Without the periodic structure the QFT speedup doesn\u2019t help.",
                    difficulty: 3,
                    concept: "Quantum Fourier Transform"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "Which of these famous algorithms calls QFT as a subroutine?",
                    options: [
                        { text: "Shor\u2019s factoring algorithm, Quantum Phase Estimation, and the Hidden Subgroup family (incl. discrete logarithm, Abelian hidden subgroup)", isCorrect: true },
                        { text: "Only Grover\u2019s algorithm", isCorrect: false },
                        { text: "Only Deutsch-Jozsa", isCorrect: false },
                        { text: "None \u2014 QFT is a standalone primitive with no algorithmic uses", isCorrect: false }
                    ],
                    explanation: "Shor, QPE, and the general Hidden Subgroup Problem (of which discrete log, period finding, and Abelian hidden subgroup are special cases) all use the QFT to extract the period / phase / subgroup structure. Grover uses an entirely different primitive (amplitude amplification, L8) and does NOT call QFT. Deutsch-Jozsa is its own single-query pattern.",
                    difficulty: 2,
                    concept: "Quantum Fourier Transform"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about QFT vs classical FFT (select all that apply):",
                    options: [
                        { text: "QFT needs O(n^2) gates for n qubits vs O(n2^n) classical for 2^n amplitudes", isCorrect: true },
                        { text: "QFT output cannot be fully read out; only sampling/phases via QPE are accessible", isCorrect: true },
                        { text: "QFT computes all 2^n Fourier coefficients as readable classical numbers", isCorrect: false },
                        { text: "FFT is exponentially faster than QFT end-to-end on classical data", isCorrect: false }
                    ],
                    explanation: "Gate-count advantage is real, readout bottleneck is real. Full-amplitude readout would erase the speedup.",
                    difficulty: 3,
                    concept: "Quantum Fourier Transform"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange the n-qubit QFT circuit in order:",
                    options: [
                        { text: "Bit-reversal swaps at the end", order: 2 },
                        { text: "H on top qubit", order: 0 },
                        { text: "Controlled-R_k rotations from lower qubits", order: 1 }
                    ],
                    explanation: "H creates superposition, controlled phases encode frequency, reversal fixes qubit order. Reversal first scrambles the construction.",
                    difficulty: 3,
                    concept: "QFT Circuit Construction"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Why does the approximate QFT suffice for Shor\u2019s algorithm?",
                    options: [
                        { text: "Shor needs only an n-bit phase estimate accurate enough to recover the period; dropping tiny R_k rotations beyond a cutoff m adds bounded error \u03b5 that shrinks exponentially with m, keeping success probability high while reducing depth to O(n log n)", isCorrect: true },
                        { text: "Shor never uses the QFT, so approximation only affects unrelated algorithms", isCorrect: false },
                        { text: "Approximate QFT removes the need for error correction in Shor", isCorrect: false },
                        { text: "Approximate QFT is exact for every input; only the name suggests approximation", isCorrect: false }
                    ],
                    explanation: "Dropping controlled rotations R_k with large k (angle \u2248 2\u03c0/2^k) incurs cumulative error ~n/2^m. Choosing m = O(log(1/\u03b5) + log n) gives an O(n log n)-gate circuit within \u03b5 of exact. Shor\u2019s period extraction via continued fractions tolerates this bounded error, so the approximation is essential in practice because every rotation gate adds hardware error.",
                    difficulty: 4,
                    concept: "Approximate QFT"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Which part of the QFT gives its exponential gate-count advantage over computing the classical DFT?",
                    options: [
                        { text: "n qubits encode 2^n amplitudes, and the circuit\u2019s O(n\u00b2) gates beat the classical FFT\u2019s O(2^n \u00b7 n) operations on that 2^n-dimensional vector", isCorrect: true },
                        { text: "The final SWAP network implements the FFT butterfly stages exponentially faster", isCorrect: false },
                        { text: "QFT has O(log n) gates because it computes all DFT outputs at once", isCorrect: false },
                        { text: "QFT avoids the readout bottleneck, so all 2^n amplitudes can be read in O(n) time", isCorrect: false }
                    ],
                    explanation: "The advantage is structural: n qubits carry 2^n amplitudes, and the recursive QFT uses O(n\u00b2) gates, whereas classically computing the DFT of 2^n amplitudes costs O(n\u00b7 2^n). The SWAP network is only an O(n) qubit-order convention fix; measurement still cannot expose all 2^n amplitudes.",
                    difficulty: 3,
                    concept: "QFT Circuit Construction"
                }
            ]
        },

        animation: {
            type: "gate-simulator",
            title: "QFT Visualizer",
            description: "Run QFT on periodic superpositions and watch amplitude concentrate at the period\u2019s harmonic.",
            controls: ["initPeriodic", "applyQFT", "showSpectrum", "measure"]
        }
    };

    // =========================================================================
    // LESSON 22: QUANTUM PHASE ESTIMATION (Expert / Level 4)
    // =========================================================================
    COURSE_DATA.levels.expert.lessons.quantum_phase_estimation = {
        id: "quantum_phase_estimation",
        title: "Quantum Phase Estimation",
        subtitle: "Recover the eigenphase of any unitary \u2014 the engine of Shor and quantum chemistry",
        level: "expert",
        number: 22,
        estimatedTime: 55,
        difficulty: 4,
        prerequisites: ["quantum_fourier_transform"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: ["Nielsen & Chuang, Ch. 5", "Kitaev (1995)"],

        content: [
            '<div class="lesson-section">',
            '<h3>\uD83D\uDD11 What you\u2019ll build in this lesson</h3>',
            '<p>Given a unitary U and one of its eigenvectors |u\u27e9 with eigenvalue e^{2\u03c0i\u03b8} (so U|u\u27e9 = e^{2\u03c0i\u03b8}|u\u27e9), QPE recovers the phase \u03b8 to n bits of precision. This is the foundation of Shor\u2019s algorithm (L12, where U = modular exponentiation), HHL for linear systems (L13), and quantum simulation / chemistry.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDCCB The controlled-power trick</h3>',
            '<p>QPE uses two registers: an n-qubit <em>phase</em> register and a target register holding |u\u27e9. The key primitive is the <strong>controlled-U^{2^k}</strong> gate: apply U^{2^k} to |u\u27e9 only when the k-th phase qubit is |1\u27e9. Powers of U are exponentially faster to apply than naive repetition for problems where U has structure (e.g. modular exponentiation or a Hamiltonian simulation).</p>',
            '<p>Step the phase register through H \u2192 controlled-U^{2^{n-1}} \u2192 controlled-U^{2^{0}} \u2192 inverse-QFT. Measuring the phase register yields an n-bit estimate of \u03b8.</p>',
            '</div>',

            workedExampleBox(
                'one-step phase kickback',
                '<p>For a single phase qubit in (|0\u27e9 + |1\u27e9)/\u221a2 (H|0\u27e9) and the target in |u\u27e9, apply controlled-U:</p>',
                '<p>(|0\u27e9+|1\u27e9)/\u221a2 \u2297 |u\u27e9 \u2192 (|0\u27e9|u\u27e9 + |1\u27e9 U|u\u27e9)/\u221a2 = (|0\u27e9|u\u27e9 + e^{2\u03c0i\u03b8}|1\u27e9|u\u27e9)/\u221a2 = (|0\u27e9 + e^{2\u03c0i\u03b8}|1\u27e9)/\u221a2 \u2297 |u\u27e9.</p>',
                '<p>The phase has been "kicked back" into the control qubit. Measuring the control in the {|+\u27e9, |\u2212\u27e9} basis tells you the sign of e^{2\u03c0i\u03b8} \u2014 one bit of \u03b8. QPE generalises this to n bits via controlled-U^{2^k} + inverse-QFT.</p>'
            ),

            '<div class="lesson-section">',
            '<h3>\uD83E\uDDEA The QPE circuit, end to end</h3>',
            '<ol>',
            '<li>Initialise phase register |0...0\u27e9 and target |u\u27e9.</li>',
            '<li>Apply H to every phase qubit \u2192 uniform superposition.</li>',
            '<li>For k = 0..n-1: apply controlled-U^{2^k} from phase qubit k to the target.</li>',
            '<li>Apply inverse-QFT (the inverse of L21\u2019s circuit) to the phase register.</li>',
            '<li>Measure the phase register \u2014 yields the n-bit binary fraction closest to \u03b8.</li>',
            '</ol>',
            '<p>Success probability \u2265 4/\u03c0\u00b2 \u2248 0.405 for the top estimate unconditionally, and \u2265 1 \u2212 \u03b5 with n = O(log(1/\u03b5)) extra qubits (or by retrying with a 1-bit larger register and rounding).</p>',
            '</div>',

            misconceptionBox(
                'QPE does NOT require you to know \u03b8 in advance',
                '<p>QPE recovers an <em>unknown</em> \u03b8 from U and |u\u27e9. You need (a) the ability to prepare |u\u27e9, (b) the ability to implement powers U^{2^k} efficiently, and (c) nothing \u2014 QPE works for ANY phase \u03b8; for \u03b8 not an exact multiple of 1/2^n it returns the best n-bit approximation with probability \u2265 4/\u03c0\u00b2 (boostable by repetition). If you cannot prepare |u\u27e9 you use a superposition of eigenstates and read one eigenvalue per shot \u2014 this is how quantum chemistry QPE on a molecular ground state works.</p>'
            ),

            '<div class="lesson-section">',
            '<h3>\uD83D\uDE80 Why this matters</h3>',
            '<p>QPE is the single most-used subroutine in quantum algorithms. Shor (L12) runs QPE on U = modular multiplication to extract the multiplicative order r. Quantum chemistry runs QPE on a Trotterised Hamiltonian e^{-iHt} to extract molecular energies. HHL (L13) uses QPE to invert eigenvalues. Phase estimation algorithms solve a class of problems beyond the reach of variational methods, at the cost of needing deep circuits \u2014 hence the practical race toward fault-tolerant hardware.</p>',
            '</div>'
        ].join(''),

        concepts: [
            "Phase Kickback",
            "Controlled-U^k Powers",
            "Inverse QFT",
            "Eigenphase Estimation",
            "QPE Success Probability"
        ],

        quiz: {
            id: "quantum_phase_estimation_quiz",
            title: "Quantum Phase Estimation Quiz",
            passingScore: 85,
            timeLimit: 480,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "What inputs does QPE need and what does it output?",
                    options: [
                        { text: "Input: U (a unitary), |u\u27e9 (an eigenvector of U with U|u\u27e9 = e^{2\u03c0i\u03b8}|u\u27e9), and n (number of phase bits). Output: an n-bit estimate of \u03b8", isCorrect: true },
                        { text: "Input: the unknown \u03b8 itself; output: a single random bit", isCorrect: false },
                        { text: "Input: an arbitrary state |u\u27e9 that is not an eigenvector; output: garbage", isCorrect: false },
                        { text: "Input: only the matrix size n; output: the eigenvalues of every unitary", isCorrect: false }
                    ],
                    explanation: "QPE estimates the eigenphase \u03b8 of a known unitary U on a known eigenstate |u\u27e9. You need to (a) prepare |u\u27e9, (b) implement controlled-U^{2^k} for k=0..n-1, (c) the eigenvalue must be a phase e^{2\u03c0i\u03b8}. Output is an n-bit binary-fraction estimate of \u03b8.",
                    difficulty: 2,
                    concept: "Eigenphase Estimation"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Why does QPE need controlled-U^{2^k} gates (not just controlled-U)?",
                    options: [
                        { text: "Each controlled-U^{2^k} gives one bit of \u03b8; the phase e^{2\u03c0i\u00b72^k\u00b7\u03b8} encodes the k-th binary digit of \u03b8, and the inverse-QFT at the end assembles all bits together", isCorrect: true },
                        { text: "To make the circuit deeper for no reason", isCorrect: false },
                        { text: "Because U must be its own k-th power", isCorrect: false },
                        { text: "To avoid using Hadamards on the phase register", isCorrect: false }
                    ],
                    explanation: "Phase kickback from controlled-U^{2^k} writes e^{2\u03c0i\u00b72^k\u00b7\u03b8} into the k-th phase qubit \u2014 that\u2019s the k-th bit of \u03b8\u2019s binary expansion. The inverse-QFT at the end converts these phases (already in the right bit slots) into a basis-state readout. Skipping the powers would lose all but the first bit.",
                    difficulty: 3,
                    concept: "Controlled-U^k Powers"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "Apply controlled-U to (|0\u27e9+|1\u27e9)/\u221a2 \u2297 |u\u27e9 with U|u\u27e9 = e^{2\u03c0i\u03b8}|u\u27e9. What is the resulting state of the top (control) qubit?",
                    options: [
                        { text: "(|0\u27e9 + e^{2\u03c0i\u03b8}|1\u27e9)/\u221a2 \u2014 the phase has been kicked back into the control", isCorrect: true },
                        { text: "|+\u27e9 unchanged", isCorrect: false },
                        { text: "|0\u27e9", isCorrect: false },
                        { text: "(|0\u27e9 + |1\u27e9)/\u221a2 with no phase \u2014 controlled-U has no effect", isCorrect: false }
                    ],
                    explanation: "controlled-U |0\u27e9|u\u27e9 = |0\u27e9|u\u27e9 (target unchanged); controlled-U |1\u27e9|u\u27e9 = |1\u27e9 e^{2\u03c0i\u03b8}|u\u27e9. So (|0\u27e9+|1\u27e9)/\u221a2 \u2297 |u\u27e9 \u2192 (|0\u27e9 + e^{2\u03c0i\u03b8}|1\u27e9)/\u221a2 \u2297 |u\u27e9. The phase has been kicked back into the control. This is the building block of QPE.",
                    difficulty: 3,
                    concept: "Phase Kickback"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "What operation does QPE apply to the phase register AFTER all the controlled-U^{2^k} gates?",
                    options: [
                        { text: "The inverse Quantum Fourier Transform (QFT^\u2020) from L21 \u2014 converts phase-encoded bits back into a computational-basis readout", isCorrect: true },
                        { text: "A second round of controlled-U gates", isCorrect: false },
                        { text: "A direct measurement of |u\u27e9", isCorrect: false },
                        { text: "Nothing \u2014 the controlled-U gates already give the answer", isCorrect: false }
                    ],
                    explanation: "After the controlled-U^{2^k} gates, the phase register holds the bits of \u03b8 encoded as <em>phases</em> on |+\u27e9-like states. The inverse-QFT converts these phases into a computational-basis state \u2014 measuring then gives you \u03b8 as a binary fraction. Without the inverse-QFT, measurement would collapse to a random basis state and lose all the phase information.",
                    difficulty: 3,
                    concept: "Inverse QFT"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "QPE is run with n=3 phase qubits on U|u\u27e9 = e^{2\u03c0i\u00b75/8}|u\u27e9. What measurement outcome is most likely on the phase register?",
                    options: [
                        { text: "|101\u27e9 \u2014 binary for 5, since \u03b8 = 5/8 is exactly representable in 3 binary-fraction bits (0.101)", isCorrect: true },
                        { text: "|000\u27e9 \u2014 the |0\u27e9 state is always most likely", isCorrect: false },
                        { text: "|111\u27e9 \u2014 the all-ones outcome", isCorrect: false },
                        { text: "|010\u27e9 \u2014 binary for 2, for some reason", isCorrect: false }
                    ],
                    explanation: "\u03b8 = 5/8 has exact 3-bit binary expansion 0.101 (= 1/2 + 1/8 = 5/8). With probability \u2265 4/\u03c0\u00b2 the inverse-QFT output is the integer 5 = 101_2. Reading the 3 phase-qubit measurement as a binary-fraction yields \u03b8 = 0.101 = 5/8 exactly.",
                    difficulty: 3,
                    concept: "Eigenphase Estimation"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "Why is QPE central to quantum chemistry (ground-state energy estimation)?",
                    options: [
                        { text: "Encode the molecular Hamiltonian H as a unitary U = e^{-iHt}, prepare an approximation to the ground state |u_0\u27e9, run QPE \u2014 the recovered \u03b8 gives the ground-state energy E_0 = 2\u03c0\u03b8/t", isCorrect: true },
                        { text: "Because QPE is the only unitary that can act on a Hamiltonian", isCorrect: false },
                        { text: "Because QPE yields the molecular geometry directly", isCorrect: false },
                        { text: "Because QPE uses hardware-native gates only", isCorrect: false }
                    ],
                    explanation: "Quantum chemistry: implement U = e^{-iHt} via Trotterisation/qubitisation, prepare |u_0\u27e9 (an approximate ground state via VQE), run QPE to estimate the eigenphase \u03b8 of U on |u_0\u27e9 \u2014 then E_0 = 2\u03c0\u03b8/t. This is the canonical route to chemically-accurate ground-state energies and is a major driver of the fault-tolerant quantum-hardware roadmap.",
                    difficulty: 3,
                    concept: "Eigenphase Estimation"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about QPE inputs (select all that apply):",
                    options: [
                        { text: "Needs U, an eigenvector |u> with U|u>=e^{2pi i theta}|u>, and n phase bits", isCorrect: true },
                        { text: "Needs controlled-U^{2^k} powers for k=0..n-1", isCorrect: true },
                        { text: "Works on any arbitrary non-eigenvector with full precision", isCorrect: false },
                        { text: "Outputs theta exactly with one shot and no failure probability", isCorrect: false }
                    ],
                    explanation: "Eigenvector + powers are mandatory; arbitrary inputs give superpositions of phases, and success is >=4/pi^2, boosted by extra bits.",
                    difficulty: 3,
                    concept: "Eigenphase Estimation"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange QPE in order:",
                    options: [
                        { text: "Inverse QFT then measure phase register", order: 2 },
                        { text: "Prepare |+>^n on phase register + |u> on target", order: 0 },
                        { text: "Apply controlled-U^{2^k} ladder (phase kickback)", order: 1 }
                    ],
                    explanation: "Superposition, kickback, inverse Fourier. Measuring before IQFT yields random bits.",
                    difficulty: 3,
                    concept: "Inverse QFT"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "What is phase kickback in QPE?",
                    options: [
                        { text: "Controlled-U writes the eigenvalue phase onto the control qubit amplitude, not the target", isCorrect: true },
                        { text: "U measures its own eigenvalue", isCorrect: false },
                        { text: "Kickback copies theta as a classical bit", isCorrect: false },
                        { text: "Kickback only works for X gates", isCorrect: false }
                    ],
                    explanation: "If U|u>=e^{2pi i theta}|u>, then controlled-U|+>|u> puts e^{2pi i theta} on the |1> branch of control. The target is unchanged.",
                    difficulty: 3,
                    concept: "Phase Kickback"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "How do you boost QPE success probability?",
                    options: [
                        { text: "Add a few extra phase qubits beyond target precision and take the nearest n-bit result", isCorrect: true },
                        { text: "Repeat with fewer qubits", isCorrect: false },
                        { text: "Measure the eigenvector register", isCorrect: false },
                        { text: "Remove controlled-U powers", isCorrect: false }
                    ],
                    explanation: "Overhead qubits concentrate amplitude on best n-bit estimates; success exceeds 4/pi^2 and approaches 1 with O(log 1/eps) extras.",
                    difficulty: 4,
                    concept: "QPE Success Probability"
                }
            ]
        },

        animation: {
            type: "gate-simulator",
            title: "QPE Step Visualizer",
            description: "Watch phase accumulate on each phase qubit via controlled-U^{2^k}, then inverse-QFT to read \u03b8.",
            controls: ["initEigenstate", "applyControlledU", "applyIQFT", "measure"]
        }
    };

    // =========================================================================
    // LESSON 11: QUANTUM ERROR CORRECTION (Advanced / Level 3)
    // =========================================================================
    COURSE_DATA.levels.advanced.lessons.quantum_error_correction = {
        id: "quantum_error_correction",
        title: "Quantum Error Correction",
        subtitle: "From error threshold to fault tolerance: codes, logical qubits, magic states, decoding, and the 2026 status",
        level: "advanced",
        number: 11,
        estimatedTime: 65,
        difficulty: 4,
        prerequisites: ["entanglement_bell"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: ["Google Willow Nature (Dec 2024)", "Harvard/MIT/QuEra Nature (2025)", "Quantinuum Helios results (Oct 2026)", "Gidney arXiv:2505.15917 (2025)"],

        content: [
            '<div class="lesson-section">',
            '<h3>\uD83D\uDD11 What you\u2019ll build in this lesson</h3>',
            '<p>Quantum hardware is noisy: qubits decohere, gates misfire, measurements jitter. <strong>Quantum Error Correction (QEC)</strong> is what makes a quantum computer useful at all. You\u2019ll see why classical redundancy cannot work on qubits (no-cloning), trace the 3-qubit bit-flip code and the Shor [[9,1,3]] code by hand, and get the intuition for why the surface code is today\u2019s leading candidate for fault-tolerant hardware.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDD12 Why classical redundancy fails for qubits</h3>',
            '<p>Classical error correction is straightforward: store a bit as 000 instead of 0; a single bit-flip (000\u2192010) is corrected by majority vote. But two quantum facts break this:</p>',
            '<ol>',
            '<li><strong>No-cloning theorem</strong> (L5): you cannot copy an arbitrary |u\u27e9 \u2192 |u\u27e9|u\u27e9|u\u27e9 \u2014 you cannot duplicate a qubit.</li>',
            '<li><strong>Continuous errors</strong>: a qubit can pick up an arbitrary small rotation, not just a flip; you must detect <em>which</em> error occurred without measuring the data (measuring would collapse the superposition).</li>',
            '</ol>',
            '<p>QEC solves both via <strong>entanglement</strong> (encode one logical qubit across several physical qubits) and <strong>syndrome measurement</strong> (measure redundancy, not the data) \u2014 the same big idea as classical linear codes, but rebuilt for the quantum ground rules.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDE80\u200D The 3-qubit bit-flip code</h3>',
            '<p>Encode |0\u27e9 \u2192 |000\u27e9 and |1\u27e9 \u2192 |111\u27e9 via two CNOTs from the data qubit to two ancilla qubits. An arbitrary state |u\u27e9 = \u03b1|0\u27e9 + \u03b2|1\u27e9 becomes \u03b1|000\u27e9 + \u03b2|111\u27e9 (an entangled code state \u2014 not a copy). If a single X error flips one physical qubit (say q_0), the syndrome measurement compares qubit pairs (q_0,q_1) and (q_1,q_2) without reading \u03b1,\u03b2: the syndrome pins down <em>which</em> qubit flipped, and a corrective X undoes it.</p>',
            '</div>',

            workedExampleBox(
                'bit-flip code on |+\u27e9 after a q_0 flip',
                '<p>Encode |+\u27e9 = (|0\u27e9+|1\u27e9)/\u221a2 \u2192 (|000\u27e9+|111\u27e9)/\u221a2 \u2014 the Bell-like code state. Apply X on q_0 (the simulated error): \u2192 (|100\u27e9+|011\u27e9)/\u221a2. Measure syndrome parities Z\u2297Z\u2297I and I\u2297Z\u2297Z: first gives |1\u27e9 (q_0,q_1 differ), second gives |0\u27e9 (q_1,q_2 match). Syndrome = binary 10 = "qubit 0 flipped". Apply X on q_0 to undo: back to (|000\u27e9+|111\u27e9)/\u221a2. The data superposition |+\u27e9 was preserved throughout.</p>'
            ),

            '<div class="lesson-section">',
            '<h3>\uD83D\uDCD0 The phase-flip code and the Shor [[9,1,3]] code</h3>',
            '<p>X errors are half the problem; Z errors (phase flips) are the other half. The phase-flip code is the bit-flip code <em>in the X basis</em>: encode |+\u27e9 \u2192 |+++\u27e9 and |\u2212\u27e9 \u2192 |\u2212\u2212\u2212\u27e9, syndrome measured in the Hadamard basis.</p>',
            '<p>The <strong>Shor code</strong> [[9,1,3]] concatenates the bit-flip and phase-flip codes: 9 physical qubits encode 1 logical qubit and correct any single-qubit error (X, Y, Z, or arbitrary rotation). Its distance is 3 \u2014 any two errors can be <em>detected</em> and any single error <em>corrected</em>. The Shor code is the first constructive proof that fault-tolerant quantum computation is possible.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDCED Steane, surface, and the modern codes</h3>',
            '<p>Modern fault-tolerance experiments use codes that are far more efficient than Shor:</p>',
            '<ul>',
            '<li><strong>Steane [[7,1,3]] code:</strong> CSS code from the classical Hamming [7,4,3] code; corrects any single-qubit X or Z error with 7 physical qubits per logical.</li>',
            '<li><strong>Surface code (topological):</strong> arrange qubits on a 2D lattice; logical qubits are defined by lattice surgery / lattice defects. Distance d scales with linear lattice size ~ sqrt(N). Threshold ~1% per gate \u2014 high and 2D-local, which is why it is the hardware favorite (thresholds are noise-model-dependent; some codes/decoders claim higher effective thresholds under different noise models).</li>',
            '<li><strong>Quantum low-density-parity-check (qLDPC) codes:</strong> asymptotically better than surface codes (constant overhead per logical qubit); active research frontier.</li>',
            '</ul>',
            '</div>',

            misconceptionBox(
                'QEC does not "reraise the noise floor"',
                '<p>QEC <em>suppresses</em> errors below the logical error rate needed for algorithms, provided the <em>physical</em> error rate is below a <em>threshold</em> (the fault-tolerance threshold). Above the threshold, more physical qubits make the logical error <em>worse</em>; below it, more qubits make it <em>better</em>. For the surface code this threshold is ~1% per two-qubit gate. The entire industry race is to get physical error rates below ~10^{-3} so surface-code QEC becomes viable at scale.</p>'
            ),
            '<div class="lesson-section">',
            '<h3>\uD83D\uDD52 2026 status: below threshold in three experiments across two modalities</h3>',
            '<p><strong>2026 status (verified 2026-12):</strong> below-threshold operation has been demonstrated in three independent experiments across two hardware modalities \u2014 superconducting (Google Willow, Dec 2024), neutral-atom (Harvard/MIT/QuEra, Nov 2025, Nature-confirmed), and superconducting at another lab (USTC, Dec 2025). Quantinuum\u2019s Helios reached 99.9995% logical fidelity (Oct 2026, distance-7 colour code; ~5 errors per million operations) with error suppression improving ~12\u00d7 per code-distance step. Google demonstrated magic-state cultivation at 99.99% T-state fidelity (Oct 2026). IBM\u2019s roadmap targets the Starling fault-tolerant system (~200 logical qubits) in 2029; Quantinuum targets Sol (2027) and Apollo (2029). The question has shifted from \u201cdoes error correction work?\u201d to \u201chow cheaply can it run?\u201d</p>',
            '</div>',
            '<div class="lesson-section">',
            '<h3>\uD83E\uDDE9 Logical vs physical qubits</h3>',
            '<p>A <strong>logical qubit</strong> is the error-protected qubit encoded across many noisy physical qubits. Two metrics must be separated: <em>logical memory</em> fidelity (keeping an encoded state alive) and <em>logical gate</em> fidelity (performing encoded operations). A code of distance d corrects t = \u230a(d\u22121)/2\u230b errors; below threshold each increase in distance suppresses the logical error rate by a factor \u039b > 1. Quantinuum\u2019s October 2026 Helios result reported \u039b \u2248 12 per distance step on a distance-7 colour code \u2014 that exponential suppression, not a single low error number, is what makes fault tolerance scalable.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\u2728 Magic states: the non-Clifford resource</h3>',
            '<p>Clifford gates (H, S, CNOT, measurement) are easy to protect but not universal. Non-Clifford gates such as <strong>T</strong> are supplied by <strong>magic states</strong> teleported into the circuit, so magic-state production is often the dominant overhead in fault-tolerant designs. Traditional <strong>distillation</strong> combines many noisy T states into fewer cleaner ones; <strong>cultivation</strong> (Google, Oct 2026) instead grows a high-fidelity T state inside a small error-detecting code and post-selects successful attempts \u2014 99.99% T-state fidelity with ~40\u00d7 error reduction, though only about 8% of attempts were kept. Magic-state cost is what drives resource estimates such as Gidney\u2019s RSA-2048 study (L12).</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDD27 Lattice surgery and real-time decoding</h3>',
            '<p>In surface codes, logical gates are performed by <strong>lattice surgery</strong>: merging and splitting patches of the 2D grid via syndrome measurements. Syndrome extraction runs every QEC cycle, and a decoder must identify errors <em>during</em> the computation \u2014 faster than the coherence budget. For superconducting hardware a cycle is ~1 \u00b5s, so decoders need microsecond-scale latency; IBM\u2019s Relay-BP decoder and its 2 nm real-time decoder ASIC target this. ML decoders such as AlphaQubit (Google DeepMind, Nature 2024) beat tensor-network decoders on real surface-code data up to distance 11, but attention-based inference took ~40 \u00b5s \u2014 an order of magnitude slower than a 1 \u00b5s cycle \u2014 motivating faster state-space/optimized decoders.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDDD8\uFE0F qLDPC codes and the 2029\u20132030 roadmaps</h3>',
            '<p><strong>Quantum LDPC codes</strong> promise asymptotically constant overhead per logical qubit versus the surface code\u2019s ~1000:1. IBM\u2019s 2026 qLDPC improvements reduced connections per qubit from six to five and cut Josephson-junction count from ~5,000 to ~2,000 while lowering logical errors 20\u2013100\u00d7. Roadmaps to first fault-tolerant machines cluster around 2029\u20132030: IBM <strong>Starling</strong> (2029, ~200 logical qubits, ~100M operations), Quantinuum <strong>Sol</strong> (2027, ~100 logical qubits) and <strong>Apollo</strong> (2029), IonQ (company target 800 logical qubits in 2027), and DARPA\u2019s Quantum Benchmarking Initiative test (2033). Vendor logical-qubit counts are defined differently and are not directly comparable \u2014 compare error rates, code distances, cycle times, and which operations are demonstrated.</p>',
            '</div>',


            '<div class="lesson-section">',
            '<h3>\uD83D\uDE80 Why this matters</h3>',
            '<p>Without QEC, every algorithm in this course (Shor, Grover, QPE, VQE) caps out at a few hundred qubits before noise swamps the result. With QEC, you trade ~1000 physical qubits per logical qubit; resource estimates for 2048-bit RSA dropped to <strong>fewer than one million noisy qubits and under a week</strong> in Gidney 2025 (see L12), but then any algorithm in this course runs essentially forever. QEC is what separates "demo algorithms on 100 qubits" from "useful algorithms on logical qubits".</p>',
            '</div>'
        ].join(''),

        concepts: [
            "No-Cloning Constraint",
            "Syndrome Measurement",
            "Bit-Flip Code",
            "Phase-Flip Code",
            "Shor [[9,1,3]] Code",
            "Surface Code",
            "Error Threshold",
            "Logical Qubits",
            "Magic States",
            "Real-Time Decoding",
        ],

        quiz: {
            id: "quantum_error_correction_quiz",
            title: "Quantum Error Correction Quiz",
            passingScore: 80,
            timeLimit: 480,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Why can\u2019t you protect a qubit by copying it 3 times (|u\u27e9 \u2192 |u\u27e9|u\u27e9|u\u27e9) like a classical bit?",
                    options: [
                        { text: "The no-cloning theorem forbids copying an unknown quantum state; you can only entangle, not replicate", isCorrect: true },
                        { text: "Three copies would be too expensive; classical is cheaper", isCorrect: false },
                        { text: "Quantum states cannot be measured, even collectively", isCorrect: false },
                        { text: "Quantum copies work fine \u2014 the theorem is a misconception", isCorrect: false }
                    ],
                    explanation: "The no-cloning theorem (L5) proves there is no unitary U with U|u\u27e9|0\u27e9 = |u\u27e9|u\u27e9 for all |u\u27e9. You can entangle one qubit with ancillas (CNOTs from data to ancilla) to produce a code state \u03b1|000\u27e9 + \u03b2|111\u27e9 \u2014 but that\u2019s not a copy, it\u2019s an encoding.",
                    difficulty: 1,
                    concept: "No-Cloning Constraint"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "In the 3-qubit bit-flip code, what does the syndrome measurement actually measure?",
                    options: [
                        { text: "Parity comparisons of qubit pairs (Z\u2297Z\u2297I, I\u2297Z\u2297Z) \u2014 it reveals WHICH qubit flipped without revealing the data (\u03b1,\u03b2)", isCorrect: true },
                        { text: "The amplitudes \u03b1 and \u03b2 directly", isCorrect: false },
                        { text: "Whether the qubits are entangled", isCorrect: false },
                        { text: "The quantum state |u\u27e9 itself, then re-prepare it", isCorrect: false }
                    ],
                    explanation: "The syndrome is a parity check (Z\u2297Z\u2297I) (q_0,q_1) and (I\u2297Z\u2297Z) (q_1,q_2). Each gives one bit (\u201cdiffer\u201d or \u201cmatch\u201d) which jointly index the flipped qubit (or \u201cnone\u201d) \u2014 crucially WITHOUT measuring \u03b1 or \u03b2, so the data superposition survives. Apply X to the identified qubit to correct.",
                    difficulty: 2,
                    concept: "Syndrome Measurement"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "Encode |+\u27e9 in the 3-qubit bit-flip code, then a q_0 X flip occurs. What is the syndrome, and how is the error corrected?",
                    options: [
                        { text: "Syndrome = (|1\u27e9, |0\u27e9) (\u201cq_0 differs from q_1, q_1 matches q_2\u201d) \u2192 identifies q_0 \u2192 apply X on q_0 to restore the code state", isCorrect: true },
                        { text: "Syndrome = (|0\u27e9, |0\u27e9); no correction possible", isCorrect: false },
                        { text: "Syndrome = (|1\u27e9, |1\u27e9); identify q_2 as the culprit and apply X on q_2", isCorrect: false },
                        { text: "Reset all qubits to |0\u27e9", isCorrect: false }
                    ],
                    explanation: "Start: (|000\u27e9+|111\u27e9)/\u221a2 (encodes |+\u27e9). X on q_0: (|100\u27e9+|011\u27e9)/\u221a2. Parity Z\u2297Z\u2297I of (q_0,q_1) = |1\u27e9 (they differ in both terms). Parity I\u2297Z\u2297Z of (q_1,q_2) = |0\u27e9 (they match in both terms). Syndrome (10)_2 points to q_0; X on q_0 undoes the error.",
                    difficulty: 3,
                    concept: "Bit-Flip Code"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "How is the phase-flip code related to the bit-flip code?",
                    options: [
                        { text: "Phase-flip is the bit-flip code in the X basis (Hadamard basis): encode |+\u27e9/\u2212\u27e9 as |+++\u27e9/\u2212\u2212\u2212\u27e9; Z errors become X errors in the Hadamard basis", isCorrect: true },
                        { text: "Phase-flip replaces the syndrome measurement with a Hadamard on every gate", isCorrect: false },
                        { text: "The two are unrelated; phase-flip uses a completely different mathematical structure", isCorrect: false },
                        { text: "Phase-flip is just bit-flip followed by an H gate", isCorrect: false }
                    ],
                    explanation: "Apply H to every qubit of the bit-flip code and you get the phase-flip code \u2014 because H\u00b7Z\u00b7H = X (L6). So a phase (Z) error in the original basis is an X error in the Hadamard-conjugated basis. You correct Z by bit-flip-correcting in the |+\u27e9|\u2212\u27e9 basis. This duality is the building block of the Shor and surface codes.",
                    difficulty: 3,
                    concept: "Phase-Flip Code"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "The Shor [[9,1,3]] code concatenates bit-flip and phase-flip. Its \u201cdistance\u201d d=3 means it can correct up to how many single-qubit errors of any type (X, Y, or Z)?",
                    options: [
                        { text: "One single-qubit error (X, Y, or Z) of any kind \u2014 d=3 corrects t = \u230a(d\u22121)/2\u230b = 1 errors per code block", isCorrect: true },
                        { text: "Two errors per block", isCorrect: false },
                        { text: "Three errors per block (equal to the distance)", isCorrect: false },
                        { text: "Zero errors (d=3 is the minimum detection-only)", isCorrect: false }
                    ],
                    explanation: "A code with distance d corrects t = \u230a(d\u22121)/2\u230b errors per block, and detects up to d\u22121. d=3 gives t = \u230a2/2\u230b = 1 \u2014 the Shor code corrects any single-qubit X, Y, or Z error (Y = iXZ counts as one error). Distance 3 is the minimum needed to correct one error; with smaller distance you can only detect errors.",
                    difficulty: 3,
                    concept: "Shor [[9,1,3]] Code"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "What does it mean for an error-correcting code to have an \u201cerror threshold\u201d \u03b8?",
                    options: [
                        { text: "If the physical error rate p < \u03b8, increasing the code size suppresses the logical error rate exponentially; if p > \u03b8, more physical qubits make things WORSE", isCorrect: true },
                        { text: "An upper bound on the number of physical qubits the code can use", isCorrect: false },
                        { text: "The minimum number of shots needed to estimate errors", isCorrect: false },
                        { text: "The maximum logical error rate achievable by the code", isCorrect: false }
                    ],
                    explanation: "The threshold is the physical error rate that separates \u201cmore qubits help\u201d (p < \u03b8) from \u201cmore qubits hurt\u201d (p > \u03b8). For the surface code, \u03b8 \u2248 1% per two-qubit gate. Below-threshold operation has now been demonstrated in three independent experiments across two modalities (Google Willow, Dec 2024; Harvard/MIT/QuEra neutral atoms, Nov 2025; USTC, Dec 2025), and Quantinuum\u2019s Helios reached 99.9995% logical fidelity (Oct 2026). The open challenge is scale: making this work for Shor / chemistry / useful algorithms.",
                    difficulty: 4,
                    concept: "Error Threshold"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about surface codes vs Shor [[9,1,3]] (select all that apply):",
                    options: [
                        { text: "Surface code needs only nearest-neighbour 2D parity checks, Shor needs long-range concatenation", isCorrect: true },
                        { text: "Surface code threshold (~1%) far exceeds Shor-code threshold, which is why industry bets on surfaces", isCorrect: true },
                        { text: "Shor [[9,1,3]] corrects 2 arbitrary errors per block", isCorrect: false },
                        { text: "Surface codes measure data qubits directly to find errors", isCorrect: false }
                    ],
                    explanation: "Surfaces win on locality + threshold. d=3 corrects 1 error, not 2. And QEC never measures data — only ancilla syndromes — or superposition dies.",
                    difficulty: 4,
                    concept: "Surface Code"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange the QEC cycle in time order:",
                    options: [
                        { text: "Apply correction (X/Z) to identified qubit", order: 2 },
                        { text: "Encode data into code state via entangling gates", order: 0 },
                        { text: "Measure ancilla syndromes (parities), not data", order: 1 }
                    ],
                    explanation: "Encode → syndrome ancillas → correct. Measuring data first collapses α,β; measuring ancilla parities preserves them.",
                    difficulty: 3,
                    concept: "Syndrome Measurement"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Why do surface-code stabilizers use weight-4 X and Z plaquettes on a 2D grid?",
                    options: [
                        { text: "Each ancilla checks parity of 4 neighbours, giving local error location without long-range gates or data collapse", isCorrect: true },
                        { text: "Weight-4 is the only weight that is unitary", isCorrect: false },
                        { text: "Plaquettes directly copy the logical qubit for redundancy", isCorrect: false },
                        { text: "Weight-4 guarantees zero physical errors", isCorrect: false }
                    ],
                    explanation: "Local 4-body parities tile the grid with nearest-neighbour CNOTs. Syndromes point to error chains; minimum-weight matching decodes. No cloning, no data measurement.",
                    difficulty: 4,
                    concept: "Surface Code"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Physical error p=2% with surface threshold θ≈1%. What happens if you double the code distance?",
                    options: [
                        { text: "Logical error gets worse — above threshold, bigger codes amplify noise", isCorrect: true },
                        { text: "Logical error halves", isCorrect: false },
                        { text: "Logical error stays flat", isCorrect: false },
                        { text: "Threshold doubles to 2%", isCorrect: false }
                    ],
                    explanation: "Threshold is a phase transition. p>θ means extra qubits add more failure modes than correction power. Must first push hardware below θ, then scale.",
                    difficulty: 4,
                    concept: "Error Threshold"
                }
            ]
        },

        animation: {
            type: "gate-simulator",
            title: "Repetition Code Decoder",
            description: "Inject a single-qubit error and watch the syndrome identify it for correction.",
            controls: ["injectError", "measureSyndrome", "applyCorrection", "decode"]
        }
    };

    // =========================================================================
    // LESSON 12: SHOR'S ALGORITHM (Expert / Level 4)
    // =========================================================================
    COURSE_DATA.levels.expert.lessons.shors_algorithm = {
        id: "shors_algorithm",
        title: "Shor\u2019s Algorithm",
        subtitle: "Factoring integers in polynomial time \u2014 the algorithm that put quantum computing on the map",
        level: "expert",
        number: 12,
        estimatedTime: 70,
        difficulty: 5,
        prerequisites: ["quantum_phase_estimation", "quantum_error_correction"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: ["Gidney arXiv:2505.15917 (May 2025)", "NIST IR 8547 (Oct 2026)", "Shor (1994/1997)"],

        content: [
            '<div class="lesson-section">',
            '<h3>\uD83D\uDD11 What you\u2019ll build in this lesson</h3>',
            '<p>You\u2019ll convert factoring (N = p\u00b7q) into period finding of f(x) = a^x mod N, then run Quantum Phase Estimation (L22) to extract the period r in polynomial time, finishing with continued fractions on the classical side to recover p and q. This is the algorithm that broke RSA as asymptotic insurance \u2014 the reason nation-states are migrating to PQC today (L18).</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDCD0 Step 1: reduce factoring to order finding</h3>',
            '<p>Given N = p\u00b7q (or any composite), pick a random a coprime to N (if gcd(a,N) \u2260 1 you\u2019ve found a factor directly). The <strong>multiplicative order</strong> r of a mod N is the smallest r > 0 with a^r \u2261 1 (mod N). Compute r; if r is even, compute gcd(a^{r/2} \u00b1 1, N). Each non-trivial gcd returns a factor of N.</p>',
            '<p>The reduction works when, for even r, a^{r/2} \u226d \u00b11 (mod N): then gcd(a^{r/2} \u2212 1, N) and gcd(a^{r/2} + 1, N) are non-trivial factors of N. If a^{r/2} \u2261 \u00b11 (mod N) the gcds come out trivial (1 or N) and you must retry with a different base a. Random a yields a valid even, non-degenerate r at least half the time, so a constant number of retries suffices.</p>',
            '</div>',

            misconceptionBox(
                'Shor does NOT "check every divisor at once"',
                '<p>The naive myth is that Shor superposes 0..N and checks each as a factor in parallel. It does not. Factoring is converted to a <em>period-finding</em> problem, and the period is extracted by a quantum Fourier transform of a periodic superposition \u2014 the constructive interference of the period\u2019s harmonics is what does the work. The classical bottleneck is period finding (best known O(exp(c \u00b7 n^{1/3})) for n-bit N); Shor makes it polynomial by computing f(x) = a^x mod N in superposition and reading the period via QPE+QFT.</p>'
            ),

            '<div class="lesson-section">',
            '<h3>\uD83D\uDCD0 Step 2: quantum period finding via QPE</h3>',
            '<p>Build a unitary U_f|x\u27e9 = |x\u27e9 \u2297 |a^x mod N\u27e9 (modular exponentiation) on two registers; the first is n = O(log N) qubits, the second n qubits too. The state |x\u27e9 \u2297 |1\u27e9, after applying a uniform superposition over x, becomes (via the structure of modular exponentiation) a superposition of eigenstates of the multiplication-by-a operator U:U_b|x\u27e9 = |a\u00b7x mod N\u27e9.</p>',
            '<p>Run QPE (L22) on U with a modular-exponentiation target \u2014 the recovered eigenphase is k/r for some k coprime to r. Run inverse-QFT and measure; from the rational result s/2^n use continued fractions to extract r (the denominator of the closest rational with denominator < N).</p>',
            '</div>',

            workedExampleBox(
                'factoring N = 15',
                '<p>Take a = 7 (coprime to 15 \u2014 gcd(7,15)=1). The multiplicative order of 7 mod 15: 7^1=7, 7^2=49 \u2261 4, 7^3=28 \u2261 13, 7^4=91 \u2261 1 (mod 15). So r = 4 (even). Compute a^{r/2} = 7^2 = 49 \u2261 4 (mod 15). gcd(4\u22121, 15) = gcd(3, 15) = 3, gcd(4+1, 15) = gcd(5, 15) = 5. So 15 = 3\u00d75. Quantum-side work: find r = 4 via QPE on the modular-multiplication unitary; classical-side work: a few gcds. Total: polynomial in log N.</p>'
            ),

            '<div class="lesson-section">',
            '<h3>\uD83D\uDCD0 Step 3: classical post-processing</h3>',
            '<p>After QPE returns an estimate s/2^n \u2248 k/r, use the <strong>continued-fraction algorithm</strong> to find the unique fraction k\u2019/r\u2019 with r\u2019 < N closest to s/2^n. With a constant fraction of (k, r) coprime, r\u2019 = r and you\u2019re done; otherwise retry with a new a. Total complexity: O((log N)^3) \u2014 polynomial in the number of bits of N, vs the classical best known O(exp(\u2091 \u00b7 (\u2091og N)^{1/3} \u00b7 (\u2091og \u2091og N)^{2/3})) for the Number Field Sieve.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDE80 Why this matters \u2014 and why the threat is not yet realised</h3>',
            '<p>Shor\u2019s asymptotic polynomial-time factoring algorithm breaks RSA-2048 in principle. State of the art (Gidney, May 2025, arXiv:2505.15917): RSA-2048 can be factored in <strong>under a week on fewer than one million noisy qubits</strong> (roughly 1,600 logical qubits including idle patches; assuming 0.1% physical gate error), down from the 2019 estimate of 20 million qubits / 8 hours. The reduction comes from approximate residue arithmetic, yoked surface codes for idle qubits, and magic-state cultivation replacing most of distillation. This is the number that matters for post-quantum-cryptography planning. Today\u2019s headline machines are 100\u2013500 physical qubits demonstrating logical qubits \u2014 raw qubit count is no longer the interesting metric (see L11 and the 2026 status there). PQC migration is happening NOW (L18) \u2014 not because a CRQC exists, but because Harvest-Now-Decrypt-Later is a current threat and a CRQC on a 10-30 year horizon is plausible enough to act on.</p>',
            '</div>'
        ].join(''),

        concepts: [
            "Order Finding",
            "Modular Exponentiation",
            "Reduction Factoring to Period",
            "Continued Fractions",
            "Polynomial Speedup",
            "Cryptographic Implications"
        ],

        quiz: {
            id: "shors_algorithm_quiz",
            title: "Shor\u2019s Algorithm Quiz",
            passingScore: 85,
            timeLimit: 540,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Shor\u2019s factoring algorithm reduces factoring N to which other problem, and how?",
                    options: [
                        { text: "To finding the multiplicative ORDER r of a random a mod N (smallest r with a^r \u2261 1 mod N); then gcd(a^{r/2} \u00b1 1, N) yields a non-trivial factor for even r at least half the time", isCorrect: true },
                        { text: "To sorting a list of size N", isCorrect: false },
                        { text: "To unstructured search over divisors of N", isCorrect: false },
                        { text: "To checking whether N is prime", isCorrect: false }
                    ],
                    explanation: "Factoring N reduces to order finding: pick random a with gcd(a,N)=1, find multiplicative order r, and if r is even, gcd(a^{r/2}\u00b11, N) yields a non-trivial factor for at least half of valid a. The order-finding step is the bottleneck classically; Shor speeds it up exponentially.",
                    difficulty: 3,
                    concept: "Reduction Factoring to Period"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Factoring N = 15 with a = 7: what is the order r of 7 mod 15, and what factor do you recover?",
                    options: [
                        { text: "r = 4 (since 7^4 \u2261 1 mod 15); compute a^{r/2} = 7^2 = 49 \u2261 4; gcd(4\u22121, 15) = 3 and gcd(4+1, 15) = 5 \u2192 factors 3 and 5", isCorrect: true },
                        { text: "r = 2; gcd(7^1 \u2212 1, 15) = 6 (degenerate, no factor)", isCorrect: false },
                        { text: "r = 7; r is odd, no factor recoverable", isCorrect: false },
                        { text: "r = 1; trivial, retry with another a", isCorrect: false }
                    ],
                    explanation: "Powers of 7 mod 15: 7, 49 \u2261 4, 28 \u2261 13, 91 \u2261 1. So r = 4 (even). 7^{r/2} = 7^2 = 49 \u2261 4 mod 15. gcd(4\u22121, 15)=gcd(3,15)=3, gcd(4+1, 15)=gcd(5,15)=5. So 15 = 3\u00d75. Quantum-side work: extract r=4 via QPE on U_b|x\u27e9=|7x mod 15\u27e9; classical-side: a few gcds.",
                    difficulty: 3,
                    concept: "Order Finding"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "Which quantum subroutine does Shor invoke, and on which unitary?",
                    options: [
                        { text: "Quantum Phase Estimation on the multiplication-by-a operator U_b|x\u27e9 = |a\u00b7x mod N\u27e9 \u2014 its eigenvalues reveal the period r via the eigenphases k/r", isCorrect: true },
                        { text: "Grover\u2019s algorithm to search divisors of N", isCorrect: false },
                        { text: "Deutsch-Jozsa to test whether N is prime", isCorrect: false },
                        { text: "Just the Quantum Fourier Transform applied to |0\u27e9", isCorrect: false }
                    ],
                    explanation: "Shor calls QPE (L22) on U_b|x\u27e9 = |a\u00b7x mod N\u27e9. The eigenvalues of U_b are roots of unity of order r (the multiplicative order), so the eigenphase is k/r for some k coprime to r. QPE output s/2^n \u2248 k/r; continued fractions recover r from there. The QFT inside QPE is what makes the period extraction polynomial.",
                    difficulty: 3,
                    concept: "Modular Exponentiation"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "After QPE returns the rational estimate s/2^n \u2248 k/r, which classical algorithm recovers r?",
                    options: [
                        { text: "Continued fractions \u2014 finds the unique k'/r' with r' < N closest to s/2^n, giving r = r' with constant probability", isCorrect: true },
                        { text: "Euclid\u2019s gcd on N and s", isCorrect: false },
                        { text: "Linear regression on the binary digits of s", isCorrect: false },
                        { text: "Brute-force search up to N", isCorrect: false }
                    ],
                    explanation: "Continued fractions convert the binary-fraction phase estimate s/2^n into the nearest rational k'/r' with bounded denominator (r' < N). With constant probability over the random a, k is coprime to r so r' = r exactly; if not, retry with a new a. Continued fractions run in O(n^2) classical time, so the whole post-processing stays polynomial in log N.",
                    difficulty: 3,
                    concept: "Continued Fractions"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "What is Shor\u2019s asymptotic complexity for factoring an n-bit integer, and how does that compare to the best classical factoring algorithm?",
                    options: [
                        { text: "Shor: O((log N)^3) = O(n^3) on a fault-tolerant quantum computer; classical Number Field Sieve: sub-exponential O(exp(\u2091 \u00b7 n^{1/3} \u00b7 (\u2091og n)^{2/3})) \u2014 a super-polynomial speedup in the input size", isCorrect: true },
                        { text: "Both exponential; no speedup", isCorrect: false },
                        { text: "Shor is O(2^n); classical is O(n^2) \u2014 quantum is worse", isCorrect: false },
                        { text: "Shor is O(n) constant; classical is O(n)", isCorrect: false }
                    ],
                    explanation: "Shor is O((log N)^3) gate count on a fault-tolerant quantum computer (the cube comes from modular exponentiation + QPE). The classical NFS for n-bit N is sub-exponential \u2014 O(exp(\u2091 \u00b7 n^{1/3} \u00b7 (\u2091og n)^{2/3})), still intractable for RSA-2048. The speedup is super-polynomial, the foundation for the polynomial-vs-sub-exponential security-gap narrative that motivates PQC migration.",
                    difficulty: 3,
                    concept: "Polynomial Speedup"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "Why is the cryptography community migrating to post-quantum crypto (PQC) NOW if no cryptographically-relevant quantum computer (CRQC) exists yet?",
                    options: [
                        { text: "Harvest-Now-Decrypt-Later is a current threat; the migration itself takes 5-10 years; and Shor on a CRQC in the 10-30 year horizon is plausible enough to act on precautionarily", isCorrect: true },
                        { text: "Because a factoring quantum computer is widely deployed", isCorrect: false },
                        { text: "Because Shor is provably impossible and PQC is a backup", isCorrect: false },
                        { text: "Because PQC is faster than RSA on classical hardware", isCorrect: false }
                    ],
                    explanation: "The PQC migration is precautionary: (1) HNDL \u2014 adversaries store current RSA/ECC traffic expecting to decrypt it once a CRQC exists, so today\u2019s long-lived-confidentiality data is already at risk; (2) cryptographic migrations take 5-10 years; (3) even a 10-30 year CRQC horizon is plausible and the consequences of being late are severe. This is the standard risk-management framing from NIST / BCG / White House OMB.",
                    difficulty: 3,
                    concept: "Cryptographic Implications"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about Shor's reduction (select all that apply):",
                    options: [
                        { text: "Factoring N reduces to finding the order r of a^x mod N for random a coprime to N", isCorrect: true },
                        { text: "If r is even and a^(r/2) ≠ -1 mod N, gcd(a^(r/2)±1,N) yields factors", isCorrect: true },
                        { text: "Shor directly measures prime factors from the quantum register", isCorrect: false },
                        { text: "Any random a works with certainty on the first try", isCorrect: false }
                    ],
                    explanation: "Shor finds r via QPE, then classical post-processing extracts factors. Direct factor readout is the misconception; retry with new a is often needed when r is odd or trivial.",
                    difficulty: 4,
                    concept: "Reduction Factoring to Period"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange Shor's pipeline in order:",
                    options: [
                        { text: "Continued fractions on s/2^n → r, then gcd → factors", order: 2 },
                        { text: "Pick random a, build U|x⟩=|a·x mod N⟩", order: 0 },
                        { text: "QPE on U to get phase k/r", order: 1 }
                    ],
                    explanation: "Classical setup → quantum period extraction → classical fraction recovery. QPE before modular exponentiation is backwards; continued fractions before QPE has no input.",
                    difficulty: 3,
                    concept: "Order Finding"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "QPE finds an order r for base a, but r is odd or a^(r/2) \u2261 \u00b11 (mod N). What does Shor\u2019s algorithm do?",
                    options: [
                        { text: "Discard that run and retry with a different random a coprime to N \u2014 the reduction succeeds for at least half of valid bases", isCorrect: true },
                        { text: "Double r and continue with the same base", isCorrect: false },
                        { text: "The algorithm fails permanently and N cannot be factored", isCorrect: false },
                        { text: "Use the trivial factors 1 and N directly", isCorrect: false }
                    ],
                    explanation: "Only even r with a^(r/2) \u2262 \u00b11 (mod N) gives non-trivial gcds; otherwise retry with another random a. At least half of valid bases yield a usable r, so the expected number of retries is constant.",
                    difficulty: 3,
                    concept: "Reduction Factoring to Period"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Why does Shor need fault-tolerant QEC (L11) rather than NISQ hardware?",
                    options: [
                        { text: "Modular exponentiation + QPE need ~10^9 gates; without QEC logical error → random output", isCorrect: true },
                        { text: "Shor uses only 2 qubits so noise is irrelevant", isCorrect: false },
                        { text: "QEC makes Shor exponentially faster", isCorrect: false },
                        { text: "NISQ can already factor RSA-2048", isCorrect: false }
                    ],
                    explanation: "Depth kills NISQ: RSA-2048 needs thousands of logical qubits and billions of gates. Physical error 10^-3 without QEC → success ≈ 0. Threshold + surfaces (L11) are prerequisites, not extras.",
                    difficulty: 4,
                    concept: "Cryptographic Implications"
                }
            ]
        },

        animation: {
            type: "gate-simulator",
            title: "Shor Step Visualizer",
            description: "Watch modular exponentiation create a periodic superposition, then QPE+IQFT extract the period r.",
            controls: ["initSup", "applyModExp", "applyIQFT", "extractPeriod"]
        }
    };

    // =========================================================================
    // LESSON 23: QUANTUM COMPLEXITY (PhD / Level 5)
    // =========================================================================
    COURSE_DATA.levels.phd.lessons.quantum_complexity = {
        id: "quantum_complexity",
        title: "Quantum Complexity Theory",
        subtitle: "BQP, QMA, and what \u201cquantum advantage\u201d actually means",
        level: "phd",
        number: 23,
        estimatedTime: 70,
        difficulty: 5,
        prerequisites: ["shors_algorithm"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: ["Aaronson & Chen (2016)", "Google Quantum Echoes, Nature (Oct 2025)"],

        content: [
            '<div class="lesson-section">',
            '<h3>\uD83D\uDD11 What you\u2019ll build in this lesson</h3>',
            '<p>You\u2019ll learn the formal complexity classes that bound what a quantum computer can do (BQP), what a quantum proof can certify (QMA), and why the phrase "quantum advantage" has several distinct technical meanings that are routinely conflated in the popular press. By the end you can read a "quantum advantage" claim and tell whether it is a real complexity separation or a PR release.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDCCB BQP: bounded-error quantum polynomial time</h3>',
            '<p><strong>BQP</strong> is the class of decision problems solvable by a uniform family of polynomial-size quantum circuits with success probability \u2265 2/3. It is the quantum analogue of <strong>BPP</strong> (bounded-error probabilistic polynomial time, classical). Known inclusions:</p>',
            '<div class="math-display">',
            '<p>P \u2286 BPP \u2286 BQP \u2286 PSPACE</p>',
            '<p>P \u2286 NP \u2286 PP \u2286 PSPACE</p>',
            '<p>BQP \u2286 PP (the relation of BQP to NP is open and widely believed to be one of incomparability \u2014 neither BQP \u2286 NP nor NP \u2286 BQP is known or expected)</p>',
            '</div>',
            '<p>BQP is the natural class for "what quantum computers do well": factoring (Shor), unstructured search with quadratic speedup (Grover), and quantum simulation. The big open question: how do BQP and NP relate? Is NP \u2286 BQP (can every efficiently verifiable problem be solved efficiently by a quantum computer)? Most complexity theorists expect the classes to be incomparable, but neither separation is proven.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDCCB QMA: quantum Merlin-Arthur (quantum NP)</h3>',
            '<p><strong>QMA</strong> is the class of decision problems where a "yes" answer has a quantum state |\u03c8\u27e9 (the "witness") that can be verified by a polynomial-time quantum circuit with probability \u2265 2/3. It is the quantum analogue of NP (classical witness) and MA (randomised classical verifier). Known inclusions:</p>',
            '<div class="math-display">',
            '<p>NP \u2286 QMA \u2286 PP</p>',
            '<p>MA \u2286 QMA \u2286 PSPACE</p>',
            '</div>',
            '<p>Local-Hamiltonian (is the ground state energy of a k-local Hamiltonian below some threshold?) is <strong>QMA-complete</strong> \u2014 the canonical QMA-hard problem, the quantum analogue of SAT. Practical consequence: quantum chemistry ground-state energies are QMA-hard to compute exactly, which is why we approximate via VQE / QPE (L22) rather than solve them exactly.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDCD0 What "quantum advantage" actually means</h3>',
            '<p>The phrase "quantum advantage" has three distinct technical meanings commonly conflated:</p>',
            '<ol>',
            '<li><strong>Complexity-theoretic advantage</strong>: a proven separation in complexity classes \u2014 e.g. Shor gives a super-polynomial advantage over the best known classical factoring algorithm in the asymptotic model. Note: this is asymptotic and not necessarily realised at the input sizes classical hardware can handle today.</li>',
            '<li><strong>Computational advantage (a.k.a. "quantum supremacy")</strong>: solving a well-defined sampling or benchmark problem faster than a classical computer can, on hardware that exists today (Google Sycamore 2019, IBM subsequently disputed the classical baseline; USTC Jiuzhang 2020 photonic). The benchmark problem is typically chosen to be classically hard but not commercially useful.</li>',
            '<li><strong>Practical / commercial advantage</strong>: end-to-end on a real workload (chemistry, optimisation, ML) where a quantum computer is faster <em>or cheaper</em> <em>or more accurate</em> than the best classical pipeline at the same scale. <strong>No public demonstration of sense (3) exists today</strong>; most credible roadmaps target late 2020s for first commercial-grade advantage.</li>',
            '</ol>',
            '</div>',

            misconceptionBox(
                '"Google achieved quantum supremacy in 2019" (without qualification)',
                '<p>Google\u2019s 2019 Sycamore experiment demonstrated (2): computational advantage on a <em>specific random circuit sampling task</em>, with the best classical algorithm and hardware available then. IBM disputed the baseline (argued a better classical simulation was possible with smarter code); subsequent classical algorithms narrowed the gap further. So the cleanest defensible statement is "demonstrated computational advantage on a chosen benchmark, contested." It is NOT (3) (practical advantage on a useful task) and NOT (1) (a formal complexity separation). Conflating the three senses is one of the most common hype tells in the field.</p>'
            ),
            '<div class="lesson-section">',
            '<h3>\uD83C\uDD95 2025 update: verifiable advantage</h3>',
            '<p>Google\u2019s <strong>Quantum Echoes</strong> algorithm (Oct 2025, Nature) measured out-of-time-order correlators on the Willow chip: about 2 hours on hardware versus an estimated 13,000\u00d7 longer classical tensor-network cost. It is the first <em>verifiable</em> advantage claim (the result is repeatable on any comparable machine). As of late 2026 no published classical reproduction exists \u2014 but \u201cno reproduction found\u201d is not \u201cproved hard\u201d. It remains sense (2): not a complexity separation (1), and not a practical useful-workload advantage (3) \u2014 the companion molecular demo is explicitly not yet beyond classical. Use it as an exercise in the three-senses taxonomy above.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDE80 Why this matters</h3>',
            '<p>If you read "quantum advantage" in a press release, ask which of the three senses is meant. Complexity-theoretic advantage (1) justifies long-term investment. Computational advantage (2) is a hardware milestone worth tracking but is benchmark-driven and often disputed. Practical advantage (3) is the only one that ultimately justifies commercial deployment \u2014 and the one that does not yet exist. Knowing the difference turns hype into signal.</p>',
            '</div>'
        ].join(''),

        concepts: [
            "BQP",
            "QMA",
            "Complexity Inclusions",
            "Local Hamiltonian Problem",
            "Quantum Supremacy vs Advantage",
            "Concrete Advantage Types"
        ],

        quiz: {
            id: "quantum_complexity_quiz",
            title: "Quantum Complexity Theory Quiz",
            passingScore: 90,
            timeLimit: 540,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Which is the correct formal definition of BQP?",
                    options: [
                        { text: "Decision problems solvable by polynomial-size uniform quantum circuits with success probability \u2265 2/3 \u2014 the quantum analogue of BPP", isCorrect: true },
                        { text: "Problems solvable in polynomial time by a quantum computer with zero error", isCorrect: false },
                        { text: "Problems verifiable by a quantum computer in polynomial time given a quantum witness", isCorrect: false },
                        { text: "Problems solvable in exponential time by a quantum computer", isCorrect: false }
                    ],
                    explanation: "BQP = bounded-error quantum polynomial time: decision problems decidable by polynomial-size uniform quantum circuits with success probability \u2265 2/3 (amplifiable by repetition). The 2/3 is bounded error, not zero \u2014 quantum computation is inherently probabilistic. BPP is the classical analogue.",
                    difficulty: 2,
                    concept: "BQP"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Which containment is known and accepted?",
                    options: [
                        { text: "BQP \u2286 PP \u2286 PSPACE; P \u2286 BPP \u2286 BQP \u2286 PSPACE", isCorrect: true },
                        { text: "NP \u2286 BQP \u2014 quantum computers can verify all NP proofs", isCorrect: false },
                        { text: "BQP \u2286 NP \u2014 every quantum computation has a short classical proof", isCorrect: false },
                        { text: "BQP = PSPACE \u2014 quantum computers solve PSPACE-complete problems", isCorrect: false }
                    ],
                    explanation: "Known chain: P \u2286 BPP \u2286 BQP \u2286 PP \u2286 PSPACE. The relationships between BQP and NP (classes outside this chain) are open: it is believed NP \u2288 BQP and BQP \u2288 NP, but neither is proven. The classical hierarchy within (P \u2286 BPP \u2286 PP \u2286 PSPACE) is standard.",
                    difficulty: 3,
                    concept: "Complexity Inclusions"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "What is QMA, and which problem is its canonical complete problem?",
                    options: [
                        { text: "Quantum NP \u2014 decision problems with a quantum witness |\u03c8\u27e9 verifiable by a poly-size quantum circuit with probability \u2265 2/3. Local-Hamiltonian (ground-state energy of a k-local H below threshold?) is QMA-complete", isCorrect: true },
                        { text: "QMA = quantum Master Algorithm, a single algorithm that solves everything", isCorrect: false },
                        { text: "QMA = \u201cquantum Multiple Arithmetics\u201d, referring to mixed number bases", isCorrect: false },
                        { text: "QMA is a hardware vendor certification, not a complexity class", isCorrect: false }
                    ],
                    explanation: "QMA (Quantum Merlin-Arthur) is the quantum analogue of NP (classical witness) / MA (randomised verifier): a yes-answer has a polynomial-size quantum witness verifiable by polynomial-size randomised quantum circuit with prob \u2265 2/3. The k-Local-Hamiltonian problem (ground-state energy \u2264 a vs \u2265 b for a Promise gap b\u2212a) is QMA-complete \u2014 the quantum SAT, framing why exact quantum chemistry is hard.",
                    difficulty: 4,
                    concept: "QMA"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Conflated senses of \u201cquantum advantage\u201d: which is the cleanest distinction?",
                    options: [
                        { text: "(1) Complexity-theoretic: proven asymptotic class separation (e.g. Shor); (2) Computational/supremacy: hardware-beats-classical-on-a-benchmark today (e.g. Sycamore 2019 random-circuit sampling); (3) Practical/commercial: end-to-end faster/cheaper on a useful workload (no public demo yet)", isCorrect: true },
                        { text: "All three are the same thing; the words are interchangeable", isCorrect: false },
                        { text: "Only (1) counts; (2) and (3) are not real categories", isCorrect: false },
                        { text: "Only (3) counts; (1) and (2) are irrelevant", isCorrect: false }
                    ],
                    explanation: "These three senses are routinely conflated in press releases. (1) justifies long-term investment; (2) is a hardware milestone, often benchmark-driven and contested; (3) is the only one that ultimately justifies commercial deployment \u2014 and the practical/commercial sense (3) still has no public demonstration (Quantum Echoes, Oct 2025, added a verifiable sense-(2) claim \u2014 see above). Telling them apart is the most useful skill for reading quantum hype critically.",
                    difficulty: 3,
                    concept: "Concrete Advantage Types"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "Why is the Local-Hamiltonian problem being QMA-complete a problem for quantum chemistry simulations \u2014 aren\u2019t quantum computers supposed to be GOOD at chemistry?",
                    options: [
                        { text: "QMA-complete means no polynomial-time algorithm is believed to exist even on a quantum computer for the EXACT problem; we use approximate methods (VQE, QPE) instead, which work well for specific instances despite the worst-case hardness", isCorrect: true },
                        { text: "QMA-complete means quantum computers cannot solve chemistry at all", isCorrect: false },
                        { text: "Local-Hamiltonian being QMA-hard is purely a classical concern, irrelevant to quantum", isCorrect: false },
                        { text: "QMA is the same as P, so chemistry is easy", isCorrect: false }
                    ],
                    explanation: "The Local-Hamiltonian problem being QMA-complete is a worst-case hardness result: SOME k-local Hamiltonian instances are intractable even for quantum computers. Real molecular Hamiltonians are not worst-case; they have structure (geometric locality, symmetries, low-energy subspaces). Approximate methods \u2014 VQE for ground states (variational, scalable shallow), QPE for chemically-exact accuracy (L22) given an approximate starting state \u2014 exploit this structure to do useful work despite the worst-case hardness.",
                    difficulty: 4,
                    concept: "Local Hamiltonian Problem"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "Google\u2019s 2019 \u201cquantum supremacy\u201d claim demonstrated which of the three senses above?",
                    options: [
                        { text: "Sense (2) only \u2014 computational advantage on a random-circuit-sampling benchmark, contested on the classical baseline by IBM; NOT asymptotic complexity separation, NOT end-to-end commercial advantage", isCorrect: true },
                        { text: "Sense (1) \u2014 a new complexity class separation", isCorrect: false },
                        { text: "Sense (3) \u2014 commercial advantage on a useful workload", isCorrect: false },
                        { text: "All three at once", isCorrect: false }
                    ],
                    explanation: "Google\u2019s 2019 Sycamore result sampled a random 53-qubit, 20-cycle circuit faster than the best classical algorithm they benchmarked against (sense 2). IBM subsequently argued a better classical simulation existed; later classical algorithms narrowed the gap further. The result did NOT prove a new complexity-class separation (sense 1) and was NOT a useful-workload advantage (sense 3). Calling it \u201csupremacy\u201d without qualification is one of the canonical hype tells this lesson arms you to spot.",
                    difficulty: 3,
                    concept: "Quantum Supremacy vs Advantage"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE inclusions (select all that apply):",
                    options: [
                        { text: "P ⊆ BPP ⊆ BQP ⊆ PSPACE", isCorrect: true },
                        { text: "NP ⊆ QMA (classical witness is a special case of quantum witness)", isCorrect: true },
                        { text: "BQP contains NP (quantum solves all NP efficiently)", isCorrect: false },
                        { text: "QMA ⊆ NP (quantum witnesses verify classically)", isCorrect: false }
                    ],
                    explanation: "First two are standard. BQP vs NP is open and believed incomparable; QMA verification needs a quantum circuit.",
                    difficulty: 4,
                    concept: "Complexity Inclusions"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange advantage claims from weakest to strongest:",
                    options: [
                        { text: "Practical commercial advantage on useful workloads", order: 2 },
                        { text: "Computational advantage on a benchmark (e.g. random sampling)", order: 1 },
                        { text: "Complexity-theoretic asymptotic separation", order: 0 }
                    ],
                    explanation: "Asymptotics justify theory, benchmarks mark hardware, practical advantage justifies deployment. Conflating them is the top hype tell.",
                    difficulty: 3,
                    concept: "Concrete Advantage Types"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Which statement about the relationship between BQP and NP is currently correct?",
                    options: [
                        { text: "It is open: neither BQP \u2286 NP nor NP \u2286 BQP is known, and most theorists expect the classes to be incomparable", isCorrect: true },
                        { text: "BQP = NP because quantum computers can verify all proofs efficiently", isCorrect: false },
                        { text: "NP \u2286 BQP is proven by Shor\u2019s algorithm", isCorrect: false },
                        { text: "BQP \u2286 NP because every quantum computation can be simulated classically", isCorrect: false }
                    ],
                    explanation: "Shor shows factoring \u2208 BQP, not NP \u2286 BQP. The known chain P \u2286 BPP \u2286 BQP \u2286 PP \u2286 PSPACE does not settle BQP vs NP; the relationship is open and widely believed incomparable.",
                    difficulty: 4,
                    concept: "Complexity Inclusions"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "What made Google\u2019s Quantum Echoes (Oct 2025) different from earlier random-circuit-sampling claims?",
                    options: [
                        { text: "It measured a verifiable expectation value (an OTOC) repeatable on comparable hardware, while still being a benchmark (sense 2) rather than practical or complexity-theoretic advantage", isCorrect: true },
                        { text: "It factored RSA-2048, proving a complexity-theoretic separation", isCorrect: false },
                        { text: "It delivered end-to-end commercial advantage on a chemistry workload", isCorrect: false },
                        { text: "It showed classical computers cannot simulate any quantum experiment", isCorrect: false }
                    ],
                    explanation: "Quantum Echoes (Willow, Oct 2025, Nature) is the first verifiable advantage claim: the OTOC result can be checked on another comparable quantum processor; as of late 2026 no published classical reproduction exists. It remains sense (2) \u2014 not a proven separation (1) and not practical useful-workload advantage (3); the companion molecular demo was not yet beyond classical.",
                    difficulty: 4,
                    concept: "Concrete Advantage Types"
                },
            ]
        },

        animation: {
            type: "gate-simulator",
            title: "Complexity Class Venn",
            description: "Interactive diagram of P, NP, BQP, QMA, PP, PSPACE with examples from the lessons.",
            controls: ["toggleClass", "showInclusions", "clickProblem"]
        }
    };

    // =========================================================================
    // LESSON 24: TOPOLOGICAL QUANTUM COMPUTING (PhD / Level 5)
    // =========================================================================
    COURSE_DATA.levels.phd.lessons.topological_qc = {
        id: "topological_qc",
        title: "Topological Quantum Computing",
        subtitle: "Anyons, braiding, and encoding qubits in spatial topology",
        level: "phd",
        number: 24,
        estimatedTime: 70,
        difficulty: 5,
        prerequisites: ["quantum_complexity"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: ["Freedman, Larsen, Wang (2002)", "Microsoft Majorana 1 (Feb 2025) + community critiques", "Nayak et al. RMP (2008)"],

        content: [
            '<div class="lesson-section">',
            '<h3>\uD83D\uDD11 What you\u2019ll build in this lesson</h3>',
            '<p>You\u2019ll understand why storing qubits in spatially-separated quasi-particles ("anyons") can give hardware-native immunity to local noise, see how braiding their world-lines implements gates, and learn why Microsoft\u2019s topological qubit program (and alternatives like Majorana zero modes) is betting on this approach for fault tolerance without explicit QEC.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83C\uDF0D The problem topology solves</h3>',
            '<p>In standard ("circuit-model") quantum computation, qubits live in physical degrees of freedom (spin, charge, photon polarisation) that local noise couples to directly. Quantum error correction (L11) fights this with redundancy:sacrifice ~1000 physical qubits per logical qubit.</p>',
            '<p><strong>Topological quantum computing</strong> takes a different bet: encode qubits in the global <em>topology</em> of particle world-lines rather than local degrees of freedom. Local noise cannot easily decohere a global topological property (you can\u2019t undo a knot by wiggling one strand), so the qubit is protected without explicit syndrome measurement.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDC8E Anyons: particles in 2D with fractional statistics</h3>',
            '<p>In 3D, exchanging two identical particles gives a phase of \u00b11: +1 for bosons, \u22121 for fermions. In 2D, you can get <em>any</em> phase e^{i\u03b8} (hence "any-ons"). The phase depends only on the <em>topology</em> of the exchange path (whether the world-lines braid clockwise or anti-clockwise around each other), not on the precise path.</p>',
            '<p>Non-Abelian anyons have richer exchange: the braid is described by a matrix (B_i) acting on a degenerate fusion space; sequences of exchanges compose as matrix products. Different braids \u2192 different unitaries. The space of anyon fusion states IS the computational Hilbert space; braiding IS the gate set.</p>',
            '</div>',

            workedExampleBox(
                'Fibonacci anyons encode a qubit',
            '<p>Fibonacci anyons (one of the simplest non-Abelian anyon models) have fusion rule \u03c4 \u00d7 \u03c4 = 1 + \u03c4 (a \u03c4 anyon fuses with another \u03c4 to produce either a 1 or another \u03c4). Three \u03c4 anyons with total charge 1 span a 2-dimensional fusion space \u2014 a qubit. Braiding the three anyons implements SU(2) gates on this qubit: for three Fibonacci \u03c4 anyons the braid group is dense in SU(2) (Freedman, Larsen, Wang), giving universal single-qubit gates. Universal multi-qubit computation requires more anyons (the braid image scales to SU(2^n) for larger encoding spaces) \u2014 unlike the simpler Ising anyons which need a non-topological "magic" gate to be universal.</p>',
            ),

            '<div class="lesson-section">',
            '<h3>\uD83E\uDDF5 Majorana zero modes: today\u2019s hardware bet</h3>',
            '<p>In 1D topological superconductors, Majorana zero modes (MZMs) sit at wire ends and obey non-Abelian statistics. They are the most experimentally-studied anyon candidate: Microsoft\u2019s topological-qubit program targets MZM-based qubits. Status as of mid-2020s:</p>',
            '<ul>',
            '<li><strong>Microsoft Majorana 1 (Feb 2025):</strong> Microsoft announced a topological qubit prototype using MZMs in InAs/Al nanowires. NOTE: the announcement was met with open skepticism in the physics community (editorials in Science and Nature questioned whether the data evidences Majorana zero modes; calls for retractions of associated papers followed), and as of late 2026 <strong>no peer-reviewed demonstration of a working topological qubit exists</strong>. Treat the MZM path as promising-but-contested \u2014 the 2017\u20132022 retraction history below is the pattern to watch.</li>',
            '<li><strong>Caveats:</strong> the experimental signals are subtle; multiple retractions and contested interpretations over 2017-2022; the field is still at the "convincing-anyon" stage, not yet "useful-anyon."</li>',
            '</ul>',
            '</div>',

            misconceptionBox(
                'topological qubits are NOT "automatically error-free"',
                '<p>Topological encoding suppresses <em>local</em> noise exponentially with anyon separation. But: (a) thermal excitations can spawn stray anyon pairs, (b) finite braiding speed can excite higher-energy states, (c) finite wire length weakens the topological gap, (d) measurement and initialisation still have non-zero error. Topological qubits reduce the burden of QEC \u2014 they do not eliminate it. Microsoft\u2019s roadmap still assumes some surface-code-like layer on top for the residual errors.</p>'
            ),

            '<div class="lesson-section">',
            '<h3>\uD83D\uDE80 Why this matters</h3>',
            '<p>Topological QC is the principal hardware bet aimed at <em>reducing</em> the overhead of fault tolerance rather than just adding more QEC on top. If realised at scale, topological qubits could shrink the ~1000:1 physical-to-logical overhead of surface codes by 1-2 orders of magnitude, dramatically lowering the qubit count needed for Shor-on-RSA-2048, fault-tolerant chemistry, and other useful algorithms. It is a high-risk, high-payoff path \u2014 not the only one, but the one with the most distinctive physics.</p>',
            '</div>'
        ].join(''),

        concepts: [
            "Anyons",
            "Braid Group",
            "Non-Abelian Statistics",
            "Fusion Rules",
            "Majorana Zero Modes",
            "Topological Protection"
        ],

        quiz: {
            id: "topological_qc_quiz",
            title: "Topological Quantum Computing Quiz",
            passingScore: 90,
            timeLimit: 480,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Why does encoding qubits in anyon braids give natural protection against local noise?",
                    options: [
                        { text: "Local noise perturbs the local degrees of freedom of individual anyons, but the quantum information is in the GLOBAL TOPOLOGY of the braid \u2014 small local perturbations cannot change the topology", isCorrect: true },
                        { text: "Anyons are physically smaller than qubits, so noise cannot reach them", isCorrect: false },
                        { text: "Anyons move at light speed, so noise cannot catch up", isCorrect: false },
                        { text: "Braiding is fast enough to outrun any decoherence", isCorrect: false }
                    ],
                    explanation: "The information is in the braid\u2019s topological class (which anyon went around which), not in the precise local configuration. Local noise shakes the anyons slightly but cannot change which strand braids around which \u2014 to change topology, two world-lines would need to actually cross, which requires non-local perturbation. This is the whole appeal of topological QC: hardware-native noise immunity where the encoding lives in a global invariant.",
                    difficulty: 3,
                    concept: "Topological Protection"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "In 2D (vs 3D), particle exchange is more general. What does this enable?",
                    options: [
                        { text: "Exchange in 2D can give ANY phase e^{i\u03b8} (anyons); in 3D you only get bosons (+1) or fermions (\u22121). Non-Abelian anyons even give matrices on a degenerate fusion space \u2014 that matrix is the gate", isCorrect: true },
                        { text: "Only 2D allows bosons", isCorrect: false },
                        { text: "Only 3D allows fermions", isCorrect: false },
                        { text: "2D forbids particles", isCorrect: false }
                    ],
                    explanation: "In 3D, an exchange path can be continuously deformed past either side of a particle, so the path\u2019s topology is trivial \u2014 only \u00b71 phases survive (bosons, fermions). In 2D the path cannot pass \u201caround\u201d another particle without leaving the plane, so the braid class is a non-trivial invariant of the world-line; phase e^{i\u03b8} can be anything (anyons), or even a matrix on a topologically-degenerate fusion space (non-Abelian anyons). The matrix IS the quantum gate.",
                    difficulty: 3,
                    concept: "Anyons"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "In the Fibonacci anyon model, three \u03c4 anyons with total charge 1 span a 2D fusion space. What does that mean computationally?",
                    options: [
                        { text: "The two-dimensional fusion space IS a qubit; braiding three Fibonacci anyons gives universal single-qubit gates (braids dense in SU(2)), and more anyons are needed for multi-qubit universal computation", isCorrect: true },
                        { text: "Fibonacci anyons cannot be used for computation; they are only of mathematical interest", isCorrect: false },
                        { text: "Three \u03c4 anyons span a 0-dimensional (impossible-to-measure) space", isCorrect: false },
                        { text: "The braid always just multiplies by a scalar phase \u2014 not a true unitary", isCorrect: false }
                    ],
                    explanation: "The Fibonacci fusion rule \u03c4 \u00d7 \u03c4 = 1 + \u03c4 means two \u03c4\u2019s fuse to either \u201cvacuum 1\u201d or \u201canother \u03c4\u201d. With three \u03c4 anyons pinned to total charge 1, the consistent-fusion ways give a 2-dimensional space \u2014 a qubit \u2014 and braiding the three implements topologically protected gates on this one qubit \u2014 for three Fibonacci \u03c4 anyons the braid group is dense in SU(2) (Freedman, Larsen, Wang), giving universal single-qubit gates. Universal multi-qubit computation requires more anyons (the braid image scales to SU(2^n)). Unlike Ising anyons, no non-topological \u201cmagic\u201d gate is needed.",
                    difficulty: 3,
                    concept: "Fusion Rules"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Majorana zero modes (MZMs) are the most-studied anyon candidate. Where do they occur and why are they attractive for a topological qubit?",
                    options: [
                        { text: "At the ends of 1D topological superconductors \u2014 the zero-energy mode is pinned by topology, so it is naturally separated from any local noise model; pairs of MZMs span a topological qubit", isCorrect: true },
                        { text: "In bulk superconductors at high temperature", isCorrect: false },
                        { text: "Inside ordinary metals via the Hall effect", isCorrect: false },
                        { text: "In optical fibres only", isCorrect: false }
                    ],
                    explanation: "MZMs sit at the boundaries of 1D topological superconducting wires (e.g. InAs/Al proximitised wires in a magnetic field). The zero mode is pinned to zero energy by particle-hole symmetry + topology; pair up two MZMs (at two wire ends) and you get a non-Abelian anyon pair spanning a topological qubit. Microsoft\u2019s Majorana 1 program (announced Feb 2025; evidence contested \u2014 see above) targets this architecture; experiments 2017-2024 showed increasing but not-yet-definitive evidence of MZMs.",
                    difficulty: 3,
                    concept: "Majorana Zero Modes"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: '"Topological qubits are error-free hardware." True or false, and why?',
                    options: [
                        { text: "FALSE. Topological encoding exponentially suppresses local noise but residual errors remain: thermal excitations spawn stray anyon pairs; braiding can excite higher states; finite wires weaken the gap. Topological qubits REDUCE QEC overhead, they do not eliminate it", isCorrect: true },
                        { text: "TRUE. The topological gap gives literally zero errors", isCorrect: false },
                        { text: "TRUE for Fibonacci anyons, FALSE for Ising anyons", isCorrect: false },
                        { text: "It depends only on the temperature", isCorrect: false }
                    ],
                    explanation: "Topological protection is asymptotic and probabilistic, not absolute. Real-world topological qubits have finite error rates from: thermal pair creation (suppressed by the topological gap, but finite at T>0), finite-speed braiding errors (non-adiabatic excitations), finite-length wire corrections, and readout errors. So a topological-qubit computer is expected to still use surface-code-style QEC, just with a much better physical-qubit overhead (a vendor-optimistic range, not consensus: e.g. ~10-100:1 instead of ~1000:1).",
                    difficulty: 4,
                    concept: "Topological Protection"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "If realised at scale, what is the most direct payoff of topological qubits vs. surface-code-protected gate-model qubits?",
                    options: [
                        { text: "Lower physical-to-logical qubit overhead (vendor-optimistic range ~10-100:1 vs. ~1000:1) \u2192 smaller machines for Shor-on-RSA-2048, chemistry, and other useful algorithms", isCorrect: true },
                        { text: "Faster-clock-rate quantum gates", isCorrect: false },
                        { text: "Eliminates the need for quantum algorithms entirely", isCorrect: false },
                        { text: "Works at room temperature, no cryogenics needed", isCorrect: false }
                    ],
                    explanation: "The main promise of topological qubits is a dramatically lower QEC overhead: surface codes need ~1000 physical qubits per logical qubit; well-engineered topological qubits might need ~10-100\u00d7 fewer (a vendor-optimistic range, not a consensus figure). Hedged accordingly, this could shrink a \u201cShor-on-RSA-2048\u201d machine substantially versus surface-code overheads \u2014 still huge, and Gidney 2025\u2019s improved surface-code estimate (<1M noisy qubits, see L12) already narrowed the gap. Clock rates stay comparable; algorithmic content unchanged.",
                    difficulty: 3,
                    concept: "Topological Protection"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about non-Abelian anyons (select all that apply):",
                    options: [
                        { text: "Braiding order matters: R12 R23 ≠ R23 R12 (braid group, not permutation)", isCorrect: true },
                        { text: "Fusion outcomes can be multi-channel (e.g. σ×σ=I+ψ)", isCorrect: true },
                        { text: "Anyons are fermions with half-integer spin in 3D", isCorrect: false },
                        { text: "Braiding directly measures the qubit", isCorrect: false }
                    ],
                    explanation: "Non-Abelian statistics live in 2D: path-dependent unitaries + fusion degeneracy. Measurement is via fusion/interferometry, not braiding alone.",
                    difficulty: 4,
                    concept: "Non-Abelian Statistics"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange a topological gate in order:",
                    options: [
                        { text: "Fuse/interfere to read out (measurement)", order: 2 },
                        { text: "Create anyon pair from vacuum", order: 0 },
                        { text: "Braid worldlines to apply unitary", order: 1 }
                    ],
                    explanation: "Create, braid, fuse. Fusing before braiding yields trivial vacuum.",
                    difficulty: 3,
                    concept: "Fusion Rules"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "What distinguishes non-Abelian anyons from Abelian anyons?",
                    options: [
                        { text: "Exchanging non-Abelian anyons applies non-commuting unitaries on a degenerate fusion space, so braiding order matters and can encode protected gates; Abelian exchanges only add phases", isCorrect: true },
                        { text: "Non-Abelian anyons exist only in three spatial dimensions", isCorrect: false },
                        { text: "Abelian anyons are quantum; non-Abelian anyons are purely classical", isCorrect: false },
                        { text: "Non-Abelian anyons cannot be braided", isCorrect: false }
                    ],
                    explanation: "In 2+1 dimensions, non-Abelian quasiparticles have a degenerate fusion space; exchanging them acts by non-commuting matrices (e.g. Ising or Fibonacci anyons), enabling topologically protected gates. Abelian exchange only multiplies by a phase.",
                    difficulty: 4,
                    concept: "Non-Abelian Statistics"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "What does topological protection NOT guarantee?",
                    options: [
                        { text: "Immunity to all errors including quasiparticle poisoning and finite-temperature splitting", isCorrect: true },
                        { text: "Suppression of local perturbations below the gap", isCorrect: false },
                        { text: "Path-dependent gates robust to wiggles", isCorrect: false },
                        { text: "Degenerate ground space for encoding", isCorrect: false }
                    ],
                    explanation: "Gap protects against small local noise, not poisoning, tunneling splitting at finite separation, or non-topological errors. No error-free claim.",
                    difficulty: 5,
                    concept: "Topological Protection"
                }
            ]
        },

        animation: {
            type: "gate-simulator",
            title: "Braid Visualizer",
            description: "Drag anyon world-lines to form braids; see the corresponding unitary on the encoded qubit.",
            controls: ["dragAnyon", "formBraid", "showUnitary", "applyGate"]
        }
    };

    // =========================================================================
    // LESSON 25: ADIABATIC QUANTUM COMPUTING & QAOA (PhD / Level 5)
    // =========================================================================
    COURSE_DATA.levels.phd.lessons.adiabatic_qc_qaoa = {
        id: "adiabatic_qc_qaoa",
        title: "Adiabatic Quantum Computing & QAOA",
        subtitle: "Quantum annealing, the adiabatic theorem, and the variational QAOA bridge to gate-model",
        level: "phd",
        number: 25,
        estimatedTime: 75,
        difficulty: 5,
        prerequisites: ["quantum_complexity"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: ["Farhi, Goldstone, Gutmann (2014)", "Aharonov et al. (FOCS 2004; SICOM 2007)", "Bittel & Kliesch (2021)"],

        content: [
            '<div class="lesson-section">',
            '<h3>\uD83D\uDD11 What you\u2019ll build in this lesson</h3>',
            '<p>You\u2019ll understand the adiabatic model of quantum computation (slowly morph one Hamiltonian into another so the ground state stays in the ground state), see why it is polynomially equivalent to the gate model (Aharonov et al. 2007),and learn why the Quantum Approximate Optimisation Algorithm (QAOA) is the modern gate-model descendant used on NISQ hardware for combinatorial optimisation.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83C\uDF44 The adiabatic theorem and the adiabatic model</h3>',
            '<p>The <strong>adiabatic theorem</strong>: a system initially in an eigenstate of a Hamiltonian H_0 stays in the corresponding eigenstate of the slowly-varying H(t) provided the change is slow relative to the gap between eigenvalues (sufficient: runtime T \u226b max |\u27e8\u0125_1|\u1e0a_0\u27e9| / gap(t)^2 over the path).</p>',
            '<p><strong>Adiabatic Quantum Computation (AQC)</strong>: choose H_0 with an easy-to-prepare ground state (e.g. uniform superposition |+...+\u27e9), and an H_1 whose ground state encodes the answer to your problem (e.g. a classical Ising Hamiltonian whose min is the optimum of a QUBO). Slowly interpolate H(t) = (1\u2212t/T) H_0 + (t/T) H_1. If T is large enough, the system ends in the ground state of H_1 \u2014 which encodes the answer.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83C\uDFD0\u200D Equivalence to the gate model (Aharonov et al. 2007)</h3>',
            '<p>Surprisingly, AQC is polynomially equivalent to BQP: any BQP computation can be encoded as the ground state of a poly-local H_1 and reached adiabatically in polynomial time, and vice versa. So AQC and the gate model are two ways of doing the same class of computations \u2014 there is no "different power" in annealers in principle.</p>',
            '<p>In <em>practice</em>, current annealers (D-Wave) implement only a restricted subclass (stoquastic, transverse-field Ising) that is <em>not</em> believed to capture all of BQP efficiently. So D-Wave-style annealers are <em>classically simulable</em> for some cases (via Quantum Monte Carlo) and are best treated as a heuristic optimisation tool, not a universal quantum computer.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83C\uDFD0\u200D QAOA: the gate-model descendant</h3>',
            '<p>The <strong>Quantum Approximate Optimisation Algorithm</strong> (Farhi, Goldstone, Gutmann 2014) discretises the adiabatic path:</p>',
            '<div class="math-display">',
            '<p>|\u03b3,\u03b2\u27e9 = \u220f_{j=1}^{p} e^{-i\u03b2_j H_M} e^{-i\u03b3_j H_C} |+...+\u27e9</p>',
            '</div>',
            '<p>with <em>H_C</em> the cost Hamiltonian (encodes the objective), <em>H_M</em> the mixer (transverse-field X\u2297n, ensures ergodicity), and 2p classical parameters (\u03b3_j, \u03b2_j) optimised greedily. For p = 1 on regular graphs, Farhi, Goldstone and Gutmann proved an approximation-ratio guarantee (better than the trivial 1/2 bound for some graph families); the \u22650.6924 guarantee for 3-regular graphs is due to Farhi, Goldstone & Gutmann (2014). No unconditional quantum-classical separation of this kind is known: MaxCut on degree-2 graphs (unions of cycles) is exactly solvable classically in polynomial time, and the classic Goemans\u2013Williamson algorithm already achieves 0.878 for general MaxCut. For p \u2192 \u221e, QAOA recovers the adiabatic path (deep QAOA simulates AQC); for finite p, it is a shallow variational algorithm that fits NISQ budgets.</p>',
            '</div>',

            workedExampleBox(
                'QAOA p=1 on a single MaxCut edge',
                '<p>For one edge (u,v) with weight w_uv in a graph, MaxCut cost is H_C = w_uv \u00b7 (1 \u2212 Z_u Z_v)/2 and the mixer is H_M = X_u + X_v. Starting from |++\u27e9, applying e^{-i\u03b3 H_C} entangles the qubits with a phase e^{-i\u00b7\u03b3\u00b7w_uv/2 \u00b7 (1 \u2212 Z_u Z_v)}, then e^{-i\u03b2 (X_u + X_v)} rotates them. Measuring Z_u Z_v probabilistically. The expectation value E[\u03b3,\u03b2] = \u27e8Z_u Z_v\u27e9 traces out a surface in (\u03b3, \u03b2) shifted by \u00b1w_uv. Optimising (\u03b3, \u03b2) by classical grid search maximises it \u2014 at p=1 the optimum provably cuts the edge if w_uv > 0.</p>'
            ),

            '<div class="lesson-section">',
            '<h3>\uD83D\uDE80 Why this matters</h3>',
            '<p>AQC/QAOA is a leading gate-model approach to NP-hard combinatorial optimisation \u2014 finance portfolio optimisation, logistics routing, scheduling, machine-learning hyperparameter tuning. But as of late 2026 no QAOA speedup on any optimization problem has survived scrutiny (several published claims were refuted by classical baselines), while verifiable advantage has been demonstrated elsewhere (Google\u2019s Quantum Echoes, Oct 2025 \u2014 see L23). The pairing: AQC = the asymptotic benchmark; QAOA = the deployable variational approximation.</p>',
            '</div>'
        ].join(''),

        concepts: [
            "Adiabatic Theorem",
            "Adiabatic Quantum Computation",
            "Quantum Annealing",
            "Stoquastic Hamiltonians",
            "QAOA",
            "Variational Algorithms"
        ],

        quiz: {
            id: "adiabatic_qc_qaoa_quiz",
            title: "Adiabatic QC & QAOA Quiz",
            passingScore: 90,
            timeLimit: 540,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "What does the adiabatic theorem guarantee about a slowly-varying Hamiltonian H(t)?",
                    options: [
                        { text: "If the system starts in an eigenstate of H(0) and H(t) varies slowly enough (relative to the spectral gap), the system stays in the corresponding instantaneous eigenstate of H(t)", isCorrect: true },
                        { text: "It guarantees the system always ends up in the ground state, regardless of speed", isCorrect: false },
                        { text: "It only applies to free (non-interacting) systems", isCorrect: false },
                        { text: "It guarantees the system always ends up in the max eigenstate, given time", isCorrect: false }
                    ],
                    explanation: "Adiabatic theorem: if the Hamiltonian changes slowly relative to 1/gap^2, the system tracks the instantaneous eigenstate. This is what enables AQC: encode the answer in H_1\u2019s ground state, start in H_0\u2019s easy ground state, interpolate slowly \u2014 you end in the answer. Speed-ups depend crucially on the gap scaling along the path; minimum-gap scaling is what bounds the runtime.",
                    difficulty: 3,
                    concept: "Adiabatic Theorem"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Which statement about Adiabatic Quantum Computation (AQC) and the gate-model circuit model is correct?",
                    options: [
                        { text: "Aharonov et al. (2007) proved AQC and the gate model are polynomially equivalent \u2014 they can simulate each other with only polynomial overhead", isCorrect: true },
                        { text: "AQC is provably more powerful than the gate model (BQP \u2286 AQC)", isCorrect: false },
                        { text: "AQC is provably weaker than Grover on all problems", isCorrect: false },
                        { text: "AQC and gate-model are entirely different complexity classes with no known relation", isCorrect: false }
                    ],
                    explanation: "AQC and the gate model both characterise BQP. Aharonov, van Dam, Kempe, Landau, Lloyd, Regev (FOCS 2004; SIAM J. Comput. 2007) constructed a poly-size local-Hamiltonian adiabatic path for any circuit and a poly-size circuit for any adiabatic path. So they are not different paradigms in the complexity-theoretic sense \u2014 just different circuit constructions.",
                    difficulty: 3,
                    concept: "Adiabatic Quantum Computation"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "Why is D-Wave-style quantum annealing best described as a heuristic optimiser, not a universal quantum computer?",
                    options: [
                        { text: "D-Wave annealers implement stoquastic transverse-field Ising models, a subclass of AQC for which Quantum Monte Carlo gives polynomial-time classical simulation in some cases \u2014 so they do not (provably) capture all of BQP", isCorrect: true },
                        { text: "Because they are physically smaller than gate-model hardware", isCorrect: false },
                        { text: "Because \u201cuniversal\u201d is a meaningless term", isCorrect: false },
                        { text: "Because annealers cannot be sold commercially", isCorrect: false }
                    ],
                    explanation: "The Aharonov equivalence proof builds non-stoquastic Hamiltonians (with non-positive off-diagonal entries). D-Wave\u2019s hardware implements stoquastic transverse-field Ising models, a more restricted subclass for which Quantum Monte Carlo can sample the thermal/Gibbs distribution in polynomial time on a classical computer. So a real D-Wave annealer is best modelled as a fast Ising sampler / heuristic optimiser rather than a BQP-equivalent universal quantum computer.",
                    difficulty: 4,
                    concept: "Stoquastic Hamiltonians"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "How does QAOA relate to AQC?",
                    options: [
                        { text: "QAOA parametrically discretises the adiabatic path into p alternating cost / mixer unitaries with 2p tunable angles \u03b3_j, \u03b2_j; as p \u2192 \u221e, QAOA recovers the full adiabatic path. At finite p it is a shallow variational algorithm", isCorrect: true },
                        { text: "QAOA is unrelated to AQC", isCorrect: false },
                        { text: "QAOA replaces AQC and supersedes it completely \u2014 AQC is obsolete", isCorrect: false },
                        { text: "QAOA only works on quantum annealers, never on gate-model hardware", isCorrect: false }
                    ],
                    explanation: "QAOA (Farhi, Goldstone, Gutmann 2014): split the time-ordered adiabatic evolution e^{-iHt} into p Trotterised layers, each with a tunable duration \u03b3_j (cost) and \u03b2_j (mixer). For p\u2192\u221e with the right angles it reproduces the adiabatic evolution exactly. For finite p, you get a shallow (depth-2p gates) variational circuit that fits NISQ hardware \u2014 a tradeoff between algorithmic depth and classical optimisation budget.",
                    difficulty: 3,
                    concept: "QAOA"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "QAOA with depth p=1 on MaxCut has which provable property?",
                    options: [
                        { text: "It has an approximation-ratio guarantee for regular graphs (Farhi\u2013Goldstone\u2013Gutmann); the \u22650.6924 guarantee for 3-regular graphs is Farhi\u2013Goldstone\u2013Gutmann (2014) \u2014 no classical separation is implied", isCorrect: true },
                        { text: "QAOA at p=1 solves MaxCut exactly on any graph, faster than any classical algorithm", isCorrect: false },
                        { text: "QAOA at p=1 cannot beat random guessing on any graph", isCorrect: false },
                        { text: "It proves a quantum-classical separation because degree-2 MaxCut is hard classically", isCorrect: false }
                    ],
                    explanation: "Farhi, Goldstone, Gutmann (2014) showed p=1 QAOA gives an approximation-ratio guarantee on regular graphs (better than the trivial 1/2 bound for some families); the \u22650.6924 guarantee for 3-regular graphs is Farhi, Goldstone & Gutmann (2014). MaxCut on degree-2 graphs (unions of cycles) is exactly solvable classically in polynomial time, and Goemans\u2013Williamson achieves 0.878 for general MaxCut \u2014 no unconditional quantum-classical separation of this kind is known.",
                    difficulty: 4,
                    concept: "Variational Algorithms"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "What is the main practical motivation for using QAOA / QAOA-like variational algorithms on NISQ hardware today?",
                    options: [
                        { text: "QAOA circuits are shallow (depth O(p) for p chosen ~1-10), all parameters are classically optimised in a hybrid loop, and the structure maps to combinatorial optimisation problems found in logistics/finance/ML", isCorrect: true },
                        { text: "QAOA is provably polynomial-time faster than classical for all NP-hard problems", isCorrect: false },
                        { text: "QAOA requires no classical optimiser; the answer pops out as a single measurement", isCorrect: false },
                        { text: "QAOA only runs on a perfect fault-tolerant quantum computer", isCorrect: false }
                    ],
                    explanation: "On NISQ: deepest gates are limited (decoherence); QAOA gives depth-O(p) circuits with p often small (1-10), tunable via classical optimiser in a hybrid loop, mapped to combinatorial optimisation (MaxCut, portfolio, Ising models). No provable exponential speedup has been demonstrated, but the variational-hybrid structure matches NISQ\u2019s constraints and offers a credible path to near-term practical advantage.",
                    difficulty: 2,
                    concept: "Variational Algorithms"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about AQC vs QAOA (select all that apply):",
                    options: [
                        { text: "AQC evolves H(s) slowly to stay in ground state; QAOA Trotterizes it into p alternating layers", isCorrect: true },
                        { text: "QAOA with p→∞ recovers adiabatic path; finite p is variational approximation", isCorrect: true },
                        { text: "Quantum annealing guarantees the global optimum in finite time", isCorrect: false },
                        { text: "QAOA needs no classical optimizer", isCorrect: false }
                    ],
                    explanation: "Adiabatic theorem needs gap × time >> 1. Annealers/QAOA are heuristic at finite time/depth; classical loop tunes angles.",
                    difficulty: 4,
                    concept: "QAOA"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange QAOA in order:",
                    options: [
                        { text: "Classical optimizer updates (gamma,beta), repeat", order: 2 },
                        { text: "Prepare |+>^n, apply p layers of cost+mixer", order: 0 },
                        { text: "Measure bitstrings, estimate cost expectation", order: 1 }
                    ],
                    explanation: "State prep + ansatz, measurement, outer loop. Optimizing before measuring has no cost signal.",
                    difficulty: 3,
                    concept: "Variational Algorithms"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "What is a stoquastic Hamiltonian and why does it matter?",
                    options: [
                        { text: "Off-diagonals ≤0 in computational basis; amenable to QMC, so annealers with only stoquastic paths may lack speedup", isCorrect: true },
                        { text: "Any Hamiltonian with noise", isCorrect: false },
                        { text: "A Hamiltonian that guarantees exponential speedup", isCorrect: false },
                        { text: "A classical Ising model with no transverse field", isCorrect: false }
                    ],
                    explanation: "Stoquastic = sign-problem-free. Non-stoquastic drivers are needed for potential advantage arguments.",
                    difficulty: 5,
                    concept: "Stoquastic Hamiltonians"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "When does the adiabatic condition fail?",
                    options: [
                        { text: "Gap closes exponentially (first-order transition); evolution time would need to be exponential", isCorrect: true },
                        { text: "Gap stays constant", isCorrect: false },
                        { text: "Number of qubits is small", isCorrect: false },
                        { text: "Classical optimizer converges", isCorrect: false }
                    ],
                    explanation: "Time scales as 1/gap^2. Tiny gaps from level crossings kill polynomial-time adiabatic paths.",
                    difficulty: 4,
                    concept: "Adiabatic Theorem"
                }
            ]
        },

        animation: {
            type: "gate-simulator",
            title: "QAOA Energy Surface",
            description: "Slide p, \u03b3, \u03b2 sliders and watch the cost landscape react.",
            controls: ["setP", "scanGamma", "scanBeta", "showLandscape"]
        }
    };

    // =========================================================================
    // LESSON 26: ADVANCED QML (PhD / Level 5)
    // =========================================================================
    COURSE_DATA.levels.phd.lessons.advanced_qml = {
        id: "advanced_qml",
        title: "Advanced Quantum Machine Learning",
        subtitle: "Variational circuits, quantum kernels, and the barren-plateau frontier",
        level: "phd",
        number: 26,
        estimatedTime: 75,
        difficulty: 5,
        prerequisites: ["quantum_complexity"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: ["Liu, Arunachalam, Temme, Nat. Phys. 17, 1013 (2021)", "McClean et al. (2018)", "Tang (2018/2019) dequantization", "2026 QML systematic reviews"],

        content: [
            '<div class="lesson-section">',
            '<h3>\uD83D\uDD11 What you\u2019ll build in this lesson</h3>',
            '<p>You\u2019ll go beyond the L14 overview into the rigorous results that define the modern QML research frontier: quantum-kernel results (Havlicek et al.\u2019s kernel concentration; Liu et al.\u2019s separation theorem), explicit (and broken) exponential separations for specific learning problems, the barren-plateau phenomenon and its mitigations, and the question of <em>whether</em> QML can deliver a realisable advantage on real data.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDCCB Quantum kernels: the rigorous advantage case</h3>',
            '<p>A classical kernel SVM computes k(x,x\u2019) = \u03d5(x) \u00b7 \u03d5(x\u2019) for a feature map \u03d5. A <strong>quantum kernel</strong> is k(x,x\u2019) = |\u27e8\u03d0(x)|\u03d0(x\u2019)\u27e9|\u00b2 computed by running a circuit that encodes x and x\u2019 and measuring the overlap (Havlicek et al. 2018, Schuld 2021).</p>',
            '<p><strong>Rigorous separations</strong> exist (Liu et al. 2021): there are distributions for which a quantum-kernel SVM achieves a learning advantage over any efficient classical learner \u2014 a provable (with complexity assumptions) QML separation. Caveat: these are constructed adversarial distributions; whether they exist on real-world data is open. So the kernel route is presently the most defensible QML-advantage path (vs. variational circuit training, where proofs are harder).</p>',
            '<p><strong>Context:</strong> many early QML \u201cspeedups\u201d collapsed under classical dequantization (Ewin Tang, 2018\u201319) \u2014 the reason the field\u2019s current skepticism is warranted.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83C\uDF21\uFE0F Barren plateaus: the empirical barrier</h3>',
            '<p>For parameterised circuits sampled from a Haar-random ensemble, the cost gradient variance decays as Var(\u2202C/\u2202\u03b8) \u2248 O(1/2^n) with qubit count n (McClean, Boixo, Smelyanskiy, Babbush, Neven 2018). At n=20, gradients are smaller than any reasonable shot-noise \u2014 training is impossible without mitigation.</p>',
            '<p>Mitigations include:</p>',
            '<ul>',
            '<li><strong>Problem-inspired ansatz</strong> (Hamiltonian Variational Ansatz, QAOA-style) \u2014 structured, not Haar-random, so gradient variance stays polynomial.</li>',
            '<li><strong>Layerwise / local cost functions</strong> \u2014 measure a few qubits, not all; gradient variance improves from O(1/2^n) to O(1/poly(n)).</li>',
            '<li><strong>Initialisation strategies</strong> (e.g. approximate tensor network, ML-inspired, penny-lane layerwise) \u2014 start in a tractable regime.</li>',
            '</ul>',
            '</div>',

            misconceptionBox(
                'QML is not "exponentially faster than classical ML"',
                '<p>The headline quantum-ML advantage claims apply to <em>specific subroutines</em> (HHL for linear systems; QSVMs for adversarial distributions; amplitude amplification for search sub-routines) under restrictive assumptions (sparse / data-loading oracles / shot budget). End-to-end QML advantage on real data has <em>not</em> been demonstrated. The honest summary: variational QML is empirically on par with classical ML (sometimes); kernel QML has provable separation on constructed data; end-to-end commercial QML advantage is a research goal, not a delivered fact.</p>'
            ),

            '<div class="lesson-section">',
            '<h3>\uD83D\uDCD0 Data loading, the input bottleneck</h3>',
            '<p>Even with a perfect quantum-algorithm primitive, the input (QRAM) and output (tomography) costs can erase the end-to-end advantage. For a quantum-kernel SVM on m training points you need O(m\u00b2) kernel evaluations, each a circuit with O(log d) qubits for d-dim data, so the cost is O(m\u00b2 log d) quantum operations vs O(m\u00b2 d) classical dot products \u2014 a speedup only if the feature dimension d is very large and the quantum feature map is well-conditioned. The HHL caveats from L13 generalise to most QML.</p>',
            '</div>',

            '<div class="lesson-section">',
            '<h3>\uD83D\uDE80 Why this matters</h3>',
            '<p>QML today walks a tightrope: kernel QML has the only provable separation proofs but requires large quantum feature maps and many circuit evaluations; variational QML fits NISQ but is empirically circumstantial and plagued by barren plateaus. The research frontier asks which problem structures admit the largest separations with the smallest data-loading cost \u2014 the answer determines whether QML is a realisable technology or mostly an asymptotic curiosity. Knowing the rigorous state of the art is the prerequisite for cutting through the hype.</p>',
            '</div>'
        ].join(''),

        concepts: [
            "Quantum Kernel Methods",
            "Barren Plateaus",
            "Haar-Random Circuits",
            "Problem-Inspired Ansatz",
            "QRAM Data Loading"
        ],

        quiz: {
            id: "advanced_qml_quiz",
            title: "Advanced QML Quiz",
            passingScore: 90,
            timeLimit: 480,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "How is a quantum kernel k(x,x\u2019) implemented, and what does it compute?",
                    options: [
                        { text: "Run a circuit encoding x and x\u2019 into |*\u03d0(x)\u27e9 and |*\u03d0(x\u2019)\u27e9; k(x,x\u2019) = |\u27e8\u03d0(x)|\u03d0(x\u2019)\u27e9|\u00b2 \u2014 the squared overlap, equivalent to an inner product in a (potentially high-dimensional) quantum feature space", isCorrect: true },
                        { text: "A quantum kernel is the eigenvalue of a Hamiltonian", isCorrect: false },
                        { text: "A quantum kernel multiplies x by x\u2019 as classical integers", isCorrect: false },
                        { text: "Quantum kernels require a fully fault-tolerant quantum computer always", isCorrect: false }
                    ],
                    explanation: "A quantum-kernel SVM (Havlicek et al. 2018) maps data x to a quantum state |\u03d0(x)\u27e9 via an encoding circuit, then computes k(x,x\u2019)=|\u27e8\u03d0(x)|\u03d0(x\u2019)\u27e9| as a swap-test or inversion-of-encoding measurement. The \u201ckernel\u201d is then fed into a classical SVM; only the kernel computation is quantum. This route has the most defensible QML-advantage proofs in the literature.",
                    difficulty: 3,
                    concept: "Quantum Kernel Methods"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Which result gives the most rigorous QML-classical separation?",
                    options: [
                        { text: "Liu et al. 2021 \u2014 there exist adversarial distributions for which a quantum-kernel classifier learns with polynomial samples where any efficient classical learner fails (under complexity assumptions)", isCorrect: true },
                        { text: "Variational circuit training (no provable separation on real data)", isCorrect: false },
                        { text: "HHL alone applied to LLM training (caveats aside \u2014 not a learning separation per se)", isCorrect: false },
                        { text: "No rigorous separations exist", isCorrect: false }
                    ],
                    explanation: "Y. Liu, S. Arunachalam, K. Temme, \u201cA rigorous and robust quantum speed-up in supervised machine learning,\u201d Nature Physics 17, 1013\u20131017 (2021) proved polynomial-sample separations on adversarial distributions vs. efficient classical learners (under standard complexity assumptions). The Havlicek-style kernel route is the most rigorously-supported QML-advantage case. Variational circuit training has no comparable separation proof on real data; constructions on adversarial distributions remain the benchmark.",
                    difficulty: 4,
                    concept: "Quantum Kernel Methods"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "What is the barren-plateau phenomenon, and what scales it?",
                    options: [
                        { text: "Var(\u2202C/\u2202\u03b8) \u2248 O(1/2^n) for parameterised circuits sampled from Haar-random distribution \u2014 gradients vanish exponentially with qubit count n, so beyond ~20 qubits training stalls for any reasonable shot budget", isCorrect: true },
                        { text: "A plateau where all circuits give identical outputs", isCorrect: false },
                        { text: "A \u201cbarren\u201d region in the lab where the quantum computer cannot be plugged in", isCorrect: false },
                        { text: "A classical GPU VRAM shortage in QML training", isCorrect: false }
                    ],
                    explanation: "McClean-Boixo-Smelyanskiy-Babbush-Neven 2018: cost-gradient variance for Haar-random parameterised circuits decays as 1/2^n, exponentially in qubit count. At n=20, gradient ~10^{-6} \u2192 below shot-noise \u2192 training impossible without mitigation. This is the principal theoretical barrier to scaling variational QML.",
                    difficulty: 3,
                    concept: "Barren Plateaus"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Which barren-plateau mitigation is most effective in practice?",
                    options: [
                        { text: "Use a problem-inspired (structured) ansatz \u2014 NOT Haar-random \u2014 e.g. Hamiltonian Variational Ansatz or hardware-efficient with layerwise local cost, so gradient variance decays polynomially rather than exponentially", isCorrect: true },
                        { text: "Always use Haar-random ans\u00e6 because random is best", isCorrect: false },
                        { text: "Buy a faster classical GPU and hope", isCorrect: false },
                        { text: "Switch to a non-quantum algorithm", isCorrect: false }
                    ],
                    explanation: "Problem-inspired ans\u00e6 (HVA, QAOA-style, chemistry-inspired) structure the parameter space so gradients stay polynomial (variance scales as 1/poly(n) not 1/2^n). Layerwise / local cost functions further help by reducing the measurement-induced gradient noise. Hardware-efficient ans\u00e6 sit between Haar and problem-inspired, with mixed results. Initialisation strategies (tensor-network pre-training, layerwise training) round out the toolkit.",
                    difficulty: 4,
                    concept: "Problem-Inspired Ansatz"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "On end-to-end QML advantage (real data, real workload), what is the honest current status?",
                    options: [
                        { text: "No end-to-end commercial QML advantage has been publicly demonstrated on real data; the field has provable separations on adversarial inputs and circumstantial evidence on small/medium benchmarks", isCorrect: true },
                        { text: "QML is widely deployed and beats classical ML routinely", isCorrect: false },
                        { text: "All QML claims have been proven false", isCorrect: false },
                        { text: "QML is faster on every machine-learning task on every dataset", isCorrect: false }
                    ],
                    explanation: "Status as of 2026: end-to-end QML advantage on real data has not been publicly demonstrated. The strongest rigorous separation (Liu et al. 2021) is on constructed adversarial distributions, while Havlicek et al. showed that quantum kernel values can concentrate exponentially (a trainability limitation); circumstantial benchmarks on small-to-medium real datasets show QML roughly on par with classical ML. Whether any real-data workload admits a realisable quantum advantage is open \u2014 the central research question.",
                    difficulty: 3,
                    concept: "Quantum Kernel Methods"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "What is the input-bottleneck warning for quantum-kernel QML on m real-valued data points?",
                    options: [
                        { text: "k(x,x\u2019) for every pair needs a separate quantum circuit; that\u2019s O(m\u00b2) circuit executions, so any speedup over the O(m\u00b2 d) classical kernel requires d to be large AND the quantum feature map to be more expressive than any comparably-costed classical one", isCorrect: true },
                        { text: "There is no input bottleneck; QRAM is free", isCorrect: false },
                        { text: "Classical SVMs are free, so no comparison is meaningful", isCorrect: false },
                        { text: "Quantum kernels cannot be computed for real-valued data", isCorrect: false }
                    ],
                    explanation: "Each kernel evaluation k(x,x\u2019) is one circuit execution; an m-point SVM needs all O(m\u00b2) pairs. So the complexity is O(m\u00b2) quantum executions vs. O(m\u00b2 d) classical kernel evaluations. A speedup requires the quantum feature dimension or expressivity to redeem the cost gap \u2014 which is exactly what constructed adversarial distributions exploit. On real datasets the answer depends on the actual feature richness.",
                    difficulty: 4,
                    concept: "QRAM Data Loading"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about barren plateaus (select all that apply):",
                    options: [
                        { text: "Haar-random deep ansätze have exponentially vanishing gradient variance", isCorrect: true },
                        { text: "Local cost functions and problem-inspired/shallow ansätze mitigate plateaus", isCorrect: true },
                        { text: "More parameters always improve trainability", isCorrect: false },
                        { text: "Barren plateaus are purely hardware noise", isCorrect: false }
                    ],
                    explanation: "Concentration of measure flattens global costs; locality + structure + initialization restore gradients. Noise-induced plateaus are separate.",
                    difficulty: 4,
                    concept: "Barren Plateaus"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange a quantum-kernel SVM pipeline in order:",
                    options: [
                        { text: "Classical SVM on kernel matrix", order: 2 },
                        { text: "Feature map |phi(x)> via parameterized circuit (no QRAM)", order: 0 },
                        { text: "Estimate K(x,x')=|<phi(x)|phi(x')>|^2 via overlap circuits", order: 1 }
                    ],
                    explanation: "Embed, estimate overlaps O(m^2) circuits, classical SVM. Loading via QRAM is a different (HHL-style) pipeline.",
                    difficulty: 3,
                    concept: "Quantum Kernel Methods"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "What did Havlicek et al. (2018/2019) actually show about quantum kernels?",
                    options: [
                        { text: "Quantum kernels can concentrate exponentially: as qubit count grows their kernel values concentrate around a constant with high probability, which hurts trainability \u2014 a limitation, not a separation", isCorrect: true },
                        { text: "They proved an end-to-end quantum advantage on real datasets", isCorrect: false },
                        { text: "They showed quantum kernels never concentrate", isCorrect: false },
                        { text: "They proved classical kernels cannot be computed", isCorrect: false }
                    ],
                    explanation: "Havlicek et al. (2018/2019) showed that for many encoding circuits quantum kernel values concentrate exponentially toward a constant as the number of qubits grows. This is a trainability limitation for quantum-kernel methods; the rigorous separation is Liu, Arunachalam and Temme (2021) on constructed adversarial distributions.",
                    difficulty: 5,
                    concept: "Quantum Kernel Methods"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Why does QRAM loading threaten QML speedups?",
                    options: [
                        { text: "O(N)-depth state prep + tomography readout can erase end-to-end advantage for classical-data workloads", isCorrect: true },
                        { text: "QRAM makes circuits shallower", isCorrect: false },
                        { text: "QRAM removes need for training", isCorrect: false },
                        { text: "QRAM guarantees exponential speedup", isCorrect: false }
                    ],
                    explanation: "Input/output costs dominate. Advantage survives when inputs are already quantum (prior subroutine outputs).",
                    difficulty: 4,
                    concept: "QRAM Data Loading"
                }
            ]
        },

        animation: {
            type: "gate-simulator",
            title: "QML Variational Trainer",
            description: "Run VQC on a synthetic dataset; visualise gradient variance vs barren plateau.",
            controls: ["chooseAnsatz", "runEpoch", "monitorGradient", "evaluate"]
        }
    };

    console.log('\u2705 Phase 3 curriculum registered: L11 QEC, L12 Shor, L21 QFT, L22 QPE (Expert); L23 Complexity, L24 Topological, L25 Adiabatic/QAOA, L26 Adv QML (PhD).');

})();