// Quantum Computing Course — Phase 5 extension modules (Dec 2026 remediation)
// Registers M4 AI × Quantum (L30), M5 Software Stack Lab (L31),
// M6 Quantum Networking (L32), M8 Careers in Quantum (L33) via CourseRegistry.
// Loaded after quantum-modules.js and before genai-extensions.js.
(function () {
    'use strict';
    if (typeof COURSE_DATA === 'undefined') {
        console.error('ERROR: COURSE_DATA not loaded. Load course-data.js before phase5-modules.js.');
        return;
    }
    if (typeof CourseRegistry === 'undefined') {
        console.error('ERROR: CourseRegistry not loaded. Load course-registry.js before phase5-modules.js.');
        return;
    }
    if (typeof window !== 'undefined') {
        // M5 interactive: statevector memory wall calculator.
        function computeStatevectorMemory(qubits) {
            var q = Number(qubits);
            if (!isFinite(q) || q < 0) q = 0;
            q = Math.floor(Math.min(q, 53)); // 2^q exact in a JS double up to 53
            var amplitudes = Math.pow(2, q);
            var bytes = amplitudes * 16; // one complex128 amplitude = 16 bytes
            return {
                qubits: q,
                amplitudes: amplitudes,
                bytes: bytes,
                gib: bytes / (1024 * 1024 * 1024),
                tib: bytes / (1024 * 1024 * 1024 * 1024)
            };
        }
        window.computeStatevectorMemory = computeStatevectorMemory;
        window.runMemoryCalc = function () {
            var qEl = document.getElementById('memQubits');
            var out = document.getElementById('memResult');
            if (!qEl || !out) return;
            var r = computeStatevectorMemory(qEl.value);
            var size = r.tib >= 1
                ? r.tib.toLocaleString(undefined, { maximumFractionDigits: 3 }) + ' TiB'
                : (r.gib >= 1
                    ? r.gib.toLocaleString(undefined, { maximumFractionDigits: 3 }) + ' GiB'
                    : (r.bytes / (1024 * 1024)).toLocaleString(undefined, { maximumFractionDigits: 3 }) + ' MiB');
            out.textContent = r.qubits + ' qubits → ' + r.amplitudes.toLocaleString() +
                ' amplitudes × 16 bytes ≈ ' + size +
                ' (complex128 statevector; no overhead for gates, probability arrays or copies).';
        };
    }

    // =====================================================================
    // LESSON 30 — M4: AI × Quantum: Both Directions (Expert)
    // =====================================================================
    CourseRegistry.registerLesson('expert', {
        id: "ai_quantum_both_directions",
        title: "AI × Quantum: Both Directions",
        subtitle: "The honest QML picture, quantum-data learning, ML decoders, LLMs for quantum software, and AI-assisted cryptanalysis",
        level: "expert",
        number: 30,
        estimatedTime: 70,
        difficulty: 4,
        prerequisites: ["quantum_genai_advanced"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: [
            "2026 QML systematic reviews: parity on small benchmarks, no reproducible advantage; quantum-data learning (May 2026, 30-40 noisy qubits)",
            "Google DeepMind, AlphaQubit, Nature (Nov 2024): transformer QEC decoder on Sycamore data up to distance 11; ~40 µs inference vs ~1 µs cycle",
            "Anthropic theoretical cryptanalysis papers + Lean 4 verification, 21-cryptographer review panel, NIST / NSA-CISA-ONCD Dec 2026 statements",
            "2026 reviews of ML for calibration, error mitigation, and state-space/Mamba decoders"
        ],

        content: `
            <div class="lesson-section">
                <h3>🔑 What you'll build in this lesson</h3>
                <p>\"AI × quantum\" is two different directions often blurred together. In this lesson you will separate <strong>quantum→AI</strong> (quantum machine learning) from <strong>AI→quantum</strong> (ML decoding, calibration, LLMs for software and formal verification, AI-assisted cryptanalysis), learn to state the 2026 evidence honestly for each, and leave with a checklist for reading the next breathless headline. It builds on the GenAI lessons (L13–L14), fault tolerance (L27), PQC migration (L28), and claim auditing (L29).</p>
            </div>

            <div class="lesson-section">
                <h3>🧭 Two directions, two evidence bases</h3>
                <p><strong>Quantum→AI</strong> asks whether quantum computers can accelerate machine learning. <strong>AI→quantum</strong> asks whether classical machine learning and LLMs can make quantum computers work better (or make today's cryptography weaker). The tools, benchmarks and failure modes are different — never let a press release blur them.</p>
                <ul>
                    <li><strong>Quantum→AI:</strong> hybrid QML models, variational circuits, kernel methods, quantum data.</li>
                    <li><strong>AI→quantum:</strong> neural decoders, calibration and control, error mitigation, circuit synthesis/compilation, formal verification of quantum algorithms, AI-assisted cryptanalysis.</li>
                </ul>
            </div>

            <div class="lesson-section">
                <h3>🔬 Quantum→AI: the honest 2026 picture</h3>
                <p>2026 systematic reviews converge: <strong>hybrid QML matches or only marginally exceeds classical baselines</strong> on small benchmarks (MNIST-class) with fewer parameters; advantages that survive fair classical comparison are narrow, benchmark-specific, and unreplicated. <strong>No reproducible quantum advantage</strong> has been demonstrated in QML, and nothing is deployable.</p>
                <p>Three constraints remain binding:</p>
                <ul>
                    <li><strong>Barren plateaus</strong> — gradients vanish exponentially with qubit count and circuit depth for typical random parameterized circuits, making training scale poorly without special architectures, local cost functions, or problem-inspired ansätze.</li>
                    <li><strong>The data-loading bottleneck</strong> — loading classical data into a quantum state (encoding, QRAM, repeated state preparation) can cost more than the speed-up it enables, erasing any asymptotic advantage.</li>
                    <li><strong>Noise and limited shots</strong> — device errors and sampling noise further constrain what small demonstrations can show.</li>
                </ul>
                <p><strong>Most promising direction:</strong> <em>learning with quantum data</em> — coherent processing of quantum states rather than classical datasets. May 2026 work shows a clear performance separation at just <strong>30–40 noisy qubits</strong>, where the bottleneck becomes <strong>acquiring the quantum data</strong>, not computation. That is a genuine scientific direction, still far from a product.</p>
            </div>

            <div class="lesson-section">
                <h3>🤖 AI→Quantum: where ML is actually helping</h3>
                <ul>
                    <li><strong>ML decoding:</strong> AlphaQubit (Google DeepMind, Nature, Nov 2024) — a transformer decoder that beat tensor-network decoders on real Sycamore surface-code data up to distance 11. Its open problem is <strong>latency</strong>: inference took roughly <strong>40 µs</strong> while a superconducting QEC cycle is about <strong>1 µs</strong> (≈40× too slow). State-space/Mamba decoders, Relay-BP-style algorithms and dedicated ASICs target the microsecond budget.</li>
                    <li><strong>Calibration, control and error mitigation:</strong> ML models tune pulse parameters and predict/denoise readout errors; useful, but bounded by device noise and must be validated out-of-distribution.</li>
                    <li><strong>LLMs for quantum software and formal verification:</strong> LLMs can draft Qiskit/Cirq/CUDA-Q code and propose proofs. The December 2026 episode is the double-edged case study: Anthropic's Claude models discovered new theoretical quantum attacks on structured lattices (ML-KEM/ML-DSA parameter sizes), machine-verified in <strong>Lean 4</strong>. A panel of <strong>21 cryptographers</strong> found <strong>no practical break</strong> and enormous resource requirements — yet NIST promised a more aggressive deprecation timeline, NSA/CISA/ONCD urged accelerated migration, and Cloudflare pulled its fully-PQ target forward to end-2027. AI can accelerate discovery and verification; it does not replace human review or real resource analysis.</li>
                    <li><strong>AI-accelerated cryptanalysis:</strong> the same capability shortens PQC timelines — the tool is only as good as the people and formal checks auditing it.</li>
                </ul>
            </div>

            <div class="lesson-section">
                <h3>🧮 Worked example: Let's compute the decoder latency budget</h3>
                <p>A superconducting QEC cycle is about <strong>1 µs</strong>. If a neural decoder needs <strong>40 µs</strong> of inference per syndrome, it cannot keep up one-for-one:</p>
                <ul>
                    <li><strong>Latency ratio:</strong> 40 µs ÷ 1 µs = <strong>40×</strong> too slow to decode every cycle in real time.</li>
                    <li><strong>Throughput:</strong> at 1 µs per cycle there are <strong>1,000,000 syndrome cycles per second</strong>; a 40 µs decoder handles at most about <strong>25,000 cycles per second</strong> — a 40× shortfall.</li>
                    <li><strong>Implication:</strong> accurate ML decoders are not deployable until inference fits the cycle budget (≈1 µs superconducting, milliseconds for trapped ions) via faster architectures (state-space/Mamba, specialised hardware) or batched/streaming schemes that tolerate bounded reaction time.</li>
                </ul>
                <p><strong>Claim-reading checklist (from L29):</strong> (1) Which direction is it — quantum→AI or AI→quantum? (2) What is the baseline and dataset? (3) Is the metric accuracy, speed-up, latency, or energy? (4) Are data-loading, verification and error-mitigation overheads included? (5) What would falsify it?</p>
            </div>

            <div class="lesson-section">
                <h3>⛔ Common misconception: \"AI will just discover the quantum breakthroughs\"</h3>
                <p>AI is a powerful accelerator for search and proof drafting, not a substitute for theory, hardware or engineering. It does not make noisy qubits coherent, does not remove the data-loading bottleneck, and does not make 40 µs decoders run in 1 µs. Likewise, high decoder <em>accuracy</em> is not enough if <em>latency</em> misses the cycle; and the 2026 QML literature shows parity, not advantage. Always ask which direction, which baseline, and what the overheads are.</p>
            </div>

            <div class="lesson-section">
                <h3>🚀 Why this matters</h3>
                <p>This is the most fast-moving overlap in the field and the easiest place to be misled by marketing. Employers increasingly want people who can bridge the two cultures — evaluate an ML decoder against a latency budget, design a hybrid workflow, audit an AI-generated proof or claim, or translate both into a credible PQC migration plan. You now have the two-direction map and the numbers to do it.</p>
            </div>
        `,

        concepts: [
            "Quantum→AI",
            "AI→Quantum",
            "Barren Plateaus",
            "Data-Loading Bottleneck",
            "ML Decoding",
            "AI-Assisted Cryptanalysis",
            "Quantum Data Learning"
        ],

        quiz: {
            id: "ai_quantum_both_directions_quiz",
            title: "AI × Quantum Quiz",
            passingScore: 85,
            timeLimit: 480,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "What does the May 2026 'learning with quantum data' work suggest about advantage?",
                    options: [
                        { text: "It shows a clear separation at 30–40 noisy qubits, where the bottleneck becomes acquiring the quantum data rather than computation", isCorrect: true },
                        { text: "It proves deployable QML beats classical deep learning on classical datasets today", isCorrect: false },
                        { text: "It demonstrates quantum advantage at 300–400 logical qubits with no data overhead", isCorrect: false },
                        { text: "It shows quantum data cannot be learned with any quantum circuit", isCorrect: false }
                    ],
                    explanation: "The promising direction is coherent learning with quantum data: May 2026 work reports clear separation with 30–40 noisy qubits, and the practical bottleneck is data acquisition. It is not a deployable product or a classical-dataset QML win.",
                    difficulty: 3,
                    concept: "Quantum Data Learning"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "AlphaQubit beat tensor-network decoders on real surface-code data up to distance 11. What is the main open problem for deploying such ML decoders?",
                    options: [
                        { text: "Latency: inference ~40 µs versus a ~1 µs superconducting QEC cycle (about 40× too slow)", isCorrect: true },
                        { text: "Accuracy: it cannot decode above distance 3", isCorrect: false },
                        { text: "Storage: the decoder cannot fit in a classical data centre", isCorrect: false },
                        { text: "It only works on trapped-ion hardware", isCorrect: false }
                    ],
                    explanation: "AlphaQubit's accuracy was strong, but ~40 µs inference versus a ~1 µs superconducting syndrome cycle is roughly 40× too slow for real-time decoding. Faster state-space/Mamba decoders, Relay-BP, and ASICs target that budget.",
                    difficulty: 3,
                    concept: "ML Decoding"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "Which summary matches the 2026 evidence for quantum machine learning (quantum→AI)?",
                    options: [
                        { text: "Hybrid QML shows parity or marginal gains on small benchmarks; no reproducible quantum advantage and nothing deployable; barren plateaus and data loading remain binding constraints", isCorrect: true },
                        { text: "QML has reproducible exponential advantage on MNIST and is widely deployed", isCorrect: false },
                        { text: "All QML claims have been mathematically disproved", isCorrect: false },
                        { text: "Barren plateaus only affect classical neural networks", isCorrect: false }
                    ],
                    explanation: "Systematic reviews find parity on small benchmarks, no reproducible advantage, and nothing deployable. Barren plateaus, data-loading overhead and noise remain binding. Quantum-data learning is the promising exception direction, not a general QML win.",
                    difficulty: 3,
                    concept: "Quantum→AI"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "What is the accurate summary of the December 2026 AI-assisted cryptanalysis episode?",
                    options: [
                        { text: "Claude-derived theoretical lattice attacks were verified in Lean 4; a 21-cryptographer panel found no practical break, but NIST promised a more aggressive timeline and NSA/CISA/ONCD urged acceleration", isCorrect: true },
                        { text: "A working quantum computer broke ML-KEM, forcing withdrawal of FIPS 203", isCorrect: false },
                        { text: "The papers were rejected as incorrect and had no policy effect", isCorrect: false },
                        { text: "An LLM factored RSA-2048 on a laptop", isCorrect: false }
                    ],
                    explanation: "The Nov 30, 2026 theoretical papers were machine-verified in Lean 4; the panel found no practical break and enormous quantum resource needs. Policy still moved: NIST (Dec 3) promised a more aggressive deprecation timeline, NSA/CISA/ONCD (Dec 2) urged accelerated migration, and Cloudflare moved its fully-PQ target to end-2027. The episode is double-edged: AI accelerates discovery and verification, not a practical break.",
                    difficulty: 4,
                    concept: "AI-Assisted Cryptanalysis"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "Why are barren plateaus a barrier for variational quantum machine learning?",
                    options: [
                        { text: "Gradients of typical random parameterized circuits vanish exponentially with qubit count and depth, making optimization scale poorly", isCorrect: true },
                        { text: "They are regions where qubits become entangled too strongly for any classical computer to simulate", isCorrect: false },
                        { text: "They prevent measuring qubits in the computational basis", isCorrect: false },
                        { text: "They describe readout errors only on trapped-ion systems", isCorrect: false }
                    ],
                    explanation: "A barren plateau is a region of exponentially flat cost landscape: gradients vanish with system size/depth for generic ansätze, so training stalls. Local cost functions, problem-inspired circuits, and careful initialization can mitigate but not eliminate the issue.",
                    difficulty: 3,
                    concept: "Barren Plateaus"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "Google DeepMind's AlphaQubit is a transformer decoder reading surface-code syndromes. Which direction of AI × quantum is this?",
                    options: [
                        { text: "AI→quantum: classical ML improves a quantum computing component (error-correction decoding)", isCorrect: true },
                        { text: "Quantum→AI: a quantum computer accelerates a classical transformer", isCorrect: false },
                        { text: "Neither — it is quantum networking", isCorrect: false },
                        { text: "Both — the transformer runs on the quantum processor", isCorrect: false }
                    ],
                    explanation: "AlphaQubit is classical ML improving quantum error correction — an AI→quantum example. Quantum→AI would mean a quantum processor accelerating an ML task. Keeping the direction straight is the first step in auditing any AI × quantum claim.",
                    difficulty: 2,
                    concept: "AI→Quantum"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about the 2026 AI × quantum picture (select all that apply):",
                    options: [
                        { text: "QML reviews find parity rather than reproducible advantage on small benchmarks", isCorrect: true },
                        { text: "Learning with quantum data (coherent processing of quantum states) is the most promising QML direction so far", isCorrect: true },
                        { text: "An ML decoder must meet both accuracy and cycle-time latency budgets to be useful in real-time QEC", isCorrect: true },
                        { text: "A high-accuracy decoder is automatically deployable regardless of inference time", isCorrect: false },
                        { text: "LLM-generated proofs or code should be accepted without formal or human verification", isCorrect: false }
                    ],
                    explanation: "Parity not advantage, quantum-data learning as the promising direction, and the joint accuracy+latency requirement are true. High accuracy without latency fails in real-time QEC; AI-generated proofs/code need Lean-style formal or human verification.",
                    difficulty: 3,
                    concept: "Quantum→AI"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange the steps for auditing an 'AI × quantum' claim from first to last:",
                    options: [
                        { text: "Identify the direction: quantum→AI or AI→quantum?", order: 0 },
                        { text: "Pin down the metric and classical baseline (accuracy, latency, speed-up, energy)", order: 1 },
                        { text: "Check hidden overheads: data loading, state preparation, mitigation, verification", order: 2 },
                        { text: "Check feasibility constraints such as real-time latency, noise, or resource estimates", order: 3 },
                        { text: "Ask what would falsify the claim and assign a verdict", order: 4 }
                    ],
                    explanation: "Direction → metric/baseline → overheads → feasibility (latency/noise/resources) → falsifier/verdict. This mirrors the L29 claims-ledger discipline and catches the common failure of comparing a QML result against a weak classical baseline or ignoring decoder latency.",
                    difficulty: 3,
                    concept: "AI→Quantum"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "What is the 'data-loading bottleneck' in quantum machine learning?",
                    options: [
                        { text: "Encoding classical data into a quantum state can cost more than the speed-up it enables, erasing the asymptotic advantage", isCorrect: true },
                        { text: "Quantum computers have no way to output classical predictions", isCorrect: false },
                        { text: "Cloud quantum computers limit how many users can download datasets", isCorrect: false },
                        { text: "Loading data into a classical GPU is slower than into a QPU", isCorrect: false }
                    ],
                    explanation: "Many QML speed-ups assume the data is already in a quantum state (or accessible via QRAM). Preparing that state from classical data can take polynomial time or huge memory, so the overhead can cancel the advantage — one of the binding constraints in the 2026 reviews.",
                    difficulty: 3,
                    concept: "Data-Loading Bottleneck"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "An executive asks: 'Should we replace our classical ML stack with QML?' Based on the 2026 evidence, what is the best answer?",
                    options: [
                        { text: "No general replacement: evidence shows parity, not advantage, on classical datasets; consider pilots only where quantum data is naturally available, and keep classical baselines", isCorrect: true },
                        { text: "Yes — 2026 reviews show reproducible exponential QML advantage", isCorrect: false },
                        { text: "Yes — quantum-data learning already works at 300–400 qubits and replaces classical ML", isCorrect: false },
                        { text: "QML is impossible in principle, so avoid all quantum experiments", isCorrect: false }
                    ],
                    explanation: "Replace-stack claims are unsupported: QML reviews show parity, not reproducible advantage. The promising direction is learning with quantum data at 30–40 noisy qubits, where data acquisition is the bottleneck — worth a focused pilot, not a wholesale replacement.",
                    difficulty: 3,
                    concept: "Quantum Data Learning"
                }
            ]
        }
    });

    // =====================================================================
    // LESSON 31 — M5: The Quantum Software Stack Lab (Expert / Lab Track)
    // =====================================================================
    CourseRegistry.registerLesson('expert', {
        id: "quantum_software_stack",
        title: "The Quantum Software Stack Lab",
        subtitle: "QIR, OpenQASM 3, CUDA-Q + cuQuantum, transpilation, error mitigation, and the simulation memory wall",
        level: "expert",
        number: 31,
        estimatedTime: 80,
        difficulty: 4,
        prerequisites: ["practical_qiskit"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: [
            "QIR Alliance — hardware-agnostic Quantum Intermediate Representation; OpenQASM 3 specification",
            "NVIDIA CUDA-Q 0.16 (Sep 2026) + cuQuantum (cuStateVec / cuTensorNet); Q-Gear Qiskit→CUDA-Q bridge",
            "2026 error-mitigation literature: ZNE, PEC, TREX and their sampling/calibration trade-offs",
            "Qiskit 2.6 / qiskit-aer 0.18 / Cirq 1.8 / PennyLane 0.45 / Braket SDK 1.129 Dec-2026 status (L9/L10/L15/L17)"
        ],

        content: `
            <div class="lesson-section">
                <h3>🔑 What you'll build in this lab</h3>
                <p>The 2026 toolchain is bigger than one SDK. In this lab you will map the stack — interchange formats (QIR, OpenQASM 3), GPU-accelerated simulation (CUDA-Q + cuQuantum), transpilation costs, error mitigation (ZNE/PEC/TREX), and the memory wall of classical simulators — and compute when each tool is the right one. It builds directly on the Qiskit lab (L9) and complements the GPU/cloud picture (L17, L20).</p>
            </div>

            <div class="lesson-section">
                <h3>🔌 Interchange and intermediate representations</h3>
                <ul>
                    <li><strong>QIR (Quantum Intermediate Representation)</strong> — the QIR Alliance's hardware-agnostic IR built on LLVM: compilers and vendors lower circuits to QIR so the same program can target different backends (superconducting, trapped-ion, photonic) with optimisations and profiles layered on top.</li>
                    <li><strong>OpenQASM 3</strong> — the textual interchange language for quantum circuits: gate declarations, qubit registers, classical control flow, timing and pulse-level extensions. It is readable, portable across ecosystems, and increasingly a target for import/export in SDKs.</li>
                    <li><strong>Why it matters:</strong> portability between Qiskit, Cirq, PennyLane, CUDA-Q and Braket; IRs let classical optimisers reason about quantum programs. They do not make the hardware noise-free — they make the software stack less vendor-locked.</li>
                </ul>
            </div>

            <div class="lesson-section">
                <h3>🚀 GPU simulation: CUDA-Q and cuQuantum</h3>
                <ul>
                    <li><strong>CUDA-Q</strong> (0.16, Sep 2026) — NVIDIA's GPU-accelerated hybrid quantum-classical programming platform. You write quantum kernels (Python/C++) alongside classical GPU code; <code>mqpu</code> targets let you run many circuit instances in parallel across GPUs (useful for QML parameter sweeps and sampling).</li>
                    <li><strong>cuQuantum</strong> — NVIDIA's library of GPU primitives, notably <strong>cuStateVec</strong> (dense statevector simulation) and <strong>cuTensorNet</strong> (tensor-network contraction). It accelerates simulators such as PennyLane Lightning-GPU, Qiskit Aer, and qsim.</li>
                    <li><strong>Q-Gear</strong> — bridges Qiskit circuits to CUDA-Q/cuQuantum so existing Qiskit code can run at HPC/GPU scale.</li>
                    <li><strong>Reality check:</strong> GPU acceleration cuts time, not the 2ⁿ memory wall; tensor-network simulation helps for circuits with limited entanglement, at a contraction cost that depends on circuit structure.</li>
                </ul>
            </div>

            <div class="lesson-section">
                <h3>🔁 Transpilation and what it costs</h3>
                <p>Real hardware has a limited connectivity graph and a native gate set (often CNOT/CZ + single-qubit rotations). <strong>Transpilation</strong> rewrites your abstract circuit to that target: choosing a qubit layout, inserting <strong>SWAP</strong> gates to route interactions along the coupling map, synthesising non-native gates, and applying optimisation passes. Each pass changes depth and two-qubit-gate count — and two-qubit gates dominate error rates. Always report the <em>transpiled</em> circuit metrics (2-qubit count, depth, estimated fidelity), not just the logical circuit.</p>
            </div>

            <div class="lesson-section">
                <h3>🛡️ Error mitigation: ZNE, PEC, TREX</h3>
                <p>Error <em>mitigation</em> reduces expected bias in NISQ estimates; it is not quantum error correction and does not replace fault tolerance.</p>
                <ul>
                    <li><strong>ZNE (zero-noise extrapolation):</strong> run the circuit at amplified noise levels (e.g. gate folding) and extrapolate the measured expectation value to zero noise. Cheap, but assumptions about the noise scaling must hold.</li>
                    <li><strong>PEC (probabilistic error cancellation):</strong> express the ideal channel as a quasi-probability combination of noisy operations and sample; unbiased in theory, but the sampling overhead grows exponentially with the number of mitigated gates.</li>
                    <li><strong>TREX (twirled readout error extinction):</strong> mitigates readout (measurement) errors by twirling/calibrating readout and rescaling the estimator; cheaper than full circuit mitigation and often combined with ZNE.</li>
                </ul>
                <p>When it helps: expectation values and near-term biases on modest circuits with good calibration data. When it will not save you: deep circuits where mitigation overhead explodes, or anything requiring logical-qubit fault tolerance.</p>
            </div>

            <div class="lesson-section">
                <h3>🧮 Worked example: Let's compute the statevector memory wall</h3>
                <p>A dense statevector stores one complex128 amplitude (16 bytes) per basis state, so <strong>n qubits → 2ⁿ × 16 bytes</strong>. Try it with the calculator below.</p>
                <ul>
                    <li>20 qubits: 2²⁰ = 1,048,576 amplitudes × 16 B ≈ <strong>16 MiB</strong>.</li>
                    <li>30 qubits: 2³⁰ ≈ 1.07 billion amplitudes × 16 B = <strong>16 GiB</strong> (one copy, before gates/scratch arrays).</li>
                    <li>40 qubits: ≈ 1.1 × 10¹² amplitudes → <strong>16 TiB</strong>.</li>
                    <li>50 qubits: ≈ <strong>16 PiB</strong>.</li>
                </ul>
                <p><strong>Try it: statevector memory calculator</strong></p>
                <div class="budget-calculator" style="padding: 1rem; background: var(--surface-color); border-radius: 8px; border: 1px solid var(--border-color);">
                    <label style="display:block; margin-bottom:0.5rem;">Qubits n: <input id="memQubits" type="number" value="30" min="0" max="53" style="width:8rem; margin-left:0.5rem;"></label>
                    <button type="button" class="btn-secondary" onclick="runMemoryCalc()">Estimate statevector memory</button>
                    <p id="memResult" aria-live="polite" style="margin-top:0.75rem; color: var(--text-secondary);"></p>
                </div>
                <p>Tensor-network simulators trade this memory for contraction time and work well for shallow/low-entanglement circuits; density-matrix simulators need 4ⁿ entries and hit the wall even sooner (~n = 15–20); GPU acceleration moves time, not capacity.</p>
            </div>

            <div class="lesson-section">
                <h3>⛔ Common misconception: \"error mitigation is basically error correction\"</h3>
                <p>No. Error mitigation post-processes <em>expectation values</em> using calibration and sampling — it does not protect a logical qubit or allow arbitrary deep circuits. PEC's overhead grows exponentially with mitigated gates; ZNE assumes a noise-scaling model; TREX only addresses readout. Fault tolerance (L11, L27) uses encoded logical qubits, syndrome extraction, real-time decoding and magic states — a different regime entirely.</p>
                <p>Likewise, GPU simulators do not magically simulate 60-qubit dense states, and QIR/OpenQASM portability does not make hardware noise-free.</p>
            </div>

            <div class="lesson-section">
                <h3>⚠️ Errors you'll hit</h3>
                <ol>
                    <li><strong>CUDA-Q / GPU not installed:</strong> importing <code>cudaq</code> fails or no GPU is present. Use the built-in CPU target/simulator for learning, and check the install docs for CUDA toolkit/GPU requirements.</li>
                    <li><strong>Old Qiskit APIs:</strong> <code>qiskit.execute</code> and top-level <code>Aer</code> were removed in Qiskit 1.0. Use <code>StatevectorSampler</code> for local primitives or <code>qiskit_aer.AerSimulator</code> for noisy simulation.</li>
                    <li><strong>Density-matrix blow-up:</strong> a noise simulation of 12+ qubits using a density matrix needs 4ⁿ entries; switch to statevector + stochastic Pauli noise or reduce qubits.</li>
                    <li><strong>Coupling-map transpile errors:</strong> a circuit that violates backend connectivity fails transpilation; let <code>transpile</code> route/remap or select a matching initial layout.</li>
                    <li><strong>Assuming mitigation equals correction:</strong> PEC overhead explodes with width/depth, and mitigated expectation values still carry sampling error — report error bars and transpiled metrics.</li>
                </ol>
            </div>

            <div class="lesson-section">
                <h3>🚀 Why this matters</h3>
                <p>Job postings in 2026 name this stack directly: CUDA-Q/cuQuantum, QIR/OpenQASM 3, transpilation and error mitigation, GPU/HPC workflows. Being able to choose between statevector, tensor-network and density-matrix simulation — and to state the memory/time/overhead costs — is what separates someone who can run a tutorial from someone who can ship or evaluate quantum software.</p>
            </div>
        `,

        concepts: [
            "QIR",
            "OpenQASM 3",
            "CUDA-Q",
            "cuQuantum",
            "Transpilation",
            "Error Mitigation",
            "Simulation Backends"
        ],

        quiz: {
            id: "quantum_software_stack_quiz",
            title: "Quantum Software Stack Quiz",
            passingScore: 85,
            timeLimit: 480,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "What is the role of the QIR Alliance's Quantum Intermediate Representation?",
                    options: [
                        { text: "A hardware-agnostic IR (built on LLVM) that lets compilers and vendors lower circuits to different backends", isCorrect: true },
                        { text: "A GPU simulation library for tensor-network contraction", isCorrect: false },
                        { text: "A quantum error-correcting code used on superconducting chips", isCorrect: false },
                        { text: "A cloud billing format for quantum job queues", isCorrect: false }
                    ],
                    explanation: "QIR is an intermediate representation standardised by the QIR Alliance on LLVM, enabling portability and optimisation across hardware backends. cuQuantum is the GPU simulation library; QEC codes are separate.",
                    difficulty: 2,
                    concept: "QIR"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Which description matches CUDA-Q (0.16, Sep 2026)?",
                    options: [
                        { text: "NVIDIA's GPU-accelerated hybrid quantum-classical programming platform with quantum kernels and mqpu multi-QPU execution", isCorrect: true },
                        { text: "IBM's replacement for Qiskit Runtime", isCorrect: false },
                        { text: "A quantum error-correcting code for photonic qubits", isCorrect: false },
                        { text: "A Python package for PQC key exchange", isCorrect: false }
                    ],
                    explanation: "CUDA-Q is NVIDIA's platform for GPU-accelerated hybrid quantum-classical programming; it supports quantum kernels, multiple targets, and mqpu parallelism for QML/parameter sweeps. cuQuantum supplies the simulation primitives underneath.",
                    difficulty: 2,
                    concept: "CUDA-Q"
                },
                {
                    id: "q3",
                    type: "code-reading",
                    question: "What does this OpenQASM 3 snippet prepare?",
                    code: "OPENQASM 3.0;\ninclude \"stdgates.inc\";\nqubit[2] q;\nh q[0];\ncx q[0], q[1];",
                    options: [
                        { text: "The Bell state (|00⟩ + |11⟩)/√2 — H on q[0] then CNOT(0→1)", isCorrect: true },
                        { text: "|+⟩|0⟩ = (|00⟩ + |10⟩)/√2 — cx does nothing on q[1]", isCorrect: false },
                        { text: "|11⟩ — the H and cx deterministically flip both qubits", isCorrect: false },
                        { text: "The GHZ state of three qubits", isCorrect: false }
                    ],
                    explanation: "H on q[0] creates (|0⟩+|1⟩)/√2, and cx with control q[0], target q[1] entangles them into (|00⟩+|11⟩)/√2. OpenQASM 3 is the portable textual interchange for such circuits.",
                    difficulty: 3,
                    concept: "OpenQASM 3"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Why can transpiling a circuit to a real backend change its error profile?",
                    options: [
                        { text: "Routing inserts SWAP gates and gate synthesis adds operations, increasing two-qubit gate count and depth", isCorrect: true },
                        { text: "Transpilation removes all noise by rewriting the circuit optimally", isCorrect: false },
                        { text: "Transpilation only changes qubit names and never adds gates", isCorrect: false },
                        { text: "It converts the circuit into a classical tensor network", isCorrect: false }
                    ],
                    explanation: "Transpilation maps to connectivity/native gates, inserting SWAPs and decomposing gates; two-qubit gates dominate error rates, so the transpiled 2-qubit count, depth and estimated fidelity are what matter on hardware.",
                    difficulty: 3,
                    concept: "Transpilation"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "Which pairing of error-mitigation method to description is correct?",
                    options: [
                        { text: "ZNE extrapolates from noise-amplified runs; PEC samples quasi-probabilities with exponential overhead; TREX mitigates readout errors via twirling/calibration", isCorrect: true },
                        { text: "ZNE corrects logical qubits; PEC implements surface-code decoding; TREX is a GPU simulator", isCorrect: false },
                        { text: "ZNE requires a fault-tolerant quantum computer; PEC is free of sampling overhead", isCorrect: false },
                        { text: "TREX extrapolates circuit noise; PEC only fixes readout; ZNE is a QIR profile", isCorrect: false }
                    ],
                    explanation: "ZNE = zero-noise extrapolation; PEC = probabilistic error cancellation (unbiased but exponential sampling overhead with mitigated gates); TREX = readout-error mitigation via twirling/calibration. None is quantum error correction.",
                    difficulty: 4,
                    concept: "Error Mitigation"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "Roughly how much memory does one dense complex128 statevector of 30 qubits need?",
                    options: [
                        { text: "About 16 GiB (2^30 amplitudes × 16 bytes)", isCorrect: true },
                        { text: "About 16 MiB", isCorrect: false },
                        { text: "About 16 TiB", isCorrect: false },
                        { text: "About 16 KiB", isCorrect: false }
                    ],
                    explanation: "2^30 ≈ 1.07 billion amplitudes × 16 bytes = 16 GiB — and that is a single copy before gates, probability arrays or scratch space. This is the 2ⁿ memory wall; 40 qubits would need ~16 TiB.",
                    difficulty: 3,
                    concept: "Simulation Backends"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about simulation backends and GPU acceleration (select all that apply):",
                    options: [
                        { text: "Statevector simulation needs 2ⁿ complex amplitudes; density-matrix simulation needs 4ⁿ and hits the wall sooner", isCorrect: true },
                        { text: "cuQuantum's cuStateVec and cuTensorNet accelerate statevector and tensor-network simulation respectively", isCorrect: true },
                        { text: "Tensor-network simulation can handle some larger circuits when entanglement is limited, at a contraction cost that depends on circuit structure", isCorrect: true },
                        { text: "A GPU removes the 2ⁿ memory wall for dense statevector simulation", isCorrect: false },
                        { text: "Density-matrix simulation is the cheapest way to simulate 40 noiseless qubits", isCorrect: false }
                    ],
                    explanation: "Statevector is 2ⁿ, density matrix 4ⁿ; cuStateVec/cuTensorNet accelerate the respective methods; tensor networks trade memory for contraction time depending on entanglement. GPUs speed computation but do not remove the memory capacity wall.",
                    difficulty: 3,
                    concept: "cuQuantum"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Order a GPU-accelerated hybrid workflow from first to last:",
                    options: [
                        { text: "Write the hybrid quantum-classical kernel (e.g. CUDA-Q)", order: 0 },
                        { text: "Compile/transpile to the target or IR (QIR/OpenQASM 3 or framework backend)", order: 1 },
                        { text: "Choose and configure the simulation backend (statevector vs tensor-network, cuQuantum GPU)", order: 2 },
                        { text: "Run shots or expectation-value sweeps (mqpu parallelism for parameter sets)", order: 3 },
                        { text: "Apply error mitigation where hardware noise is simulated", order: 4 },
                        { text: "Analyse results with uncertainty/sampling error and transpiled metrics", order: 5 }
                    ],
                    explanation: "Kernel → compile/transpile → backend choice → run shots/sweeps → mitigate noise where relevant → analyse with uncertainty. This is the modern HPC quantum workflow: CUDA-Q/cuQuantum at the simulation layer, QIR/OpenQASM 3 for portability.",
                    difficulty: 4,
                    concept: "CUDA-Q"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Which fix is correct for the Qiskit error 'execute has been removed' in a 2026 codebase?",
                    options: [
                        { text: "Use Qiskit 2.x primitives such as StatevectorSampler for local sampling, or qiskit_aer.AerSimulator for noisy simulation", isCorrect: true },
                        { text: "Import execute from qiskit_aer instead", isCorrect: false },
                        { text: "Downgrade to Qiskit 0.46 to keep the API", isCorrect: false },
                        { text: "Replace the circuit with a density matrix and call transpile", isCorrect: false }
                    ],
                    explanation: "Qiskit 1.0 removed execute and top-level Aer. In 2026 Qiskit 2.x, local primitives are StatevectorSampler/StatevectorEstimator, and noisy work uses qiskit_aer.AerSimulator. Don't pin ancient versions for new code.",
                    difficulty: 2,
                    concept: "Transpilation"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "When does error mitigation (ZNE/PEC/TREX) help, and when does it not?",
                    options: [
                        { text: "It reduces bias in NISQ expectation values; it cannot replace fault tolerance and PEC overhead grows exponentially with mitigated gates", isCorrect: true },
                        { text: "It turns NISQ devices into fault-tolerant machines for arbitrary-depth algorithms", isCorrect: false },
                        { text: "It removes sampling error so a small number of shots is always enough", isCorrect: false },
                        { text: "It only works on logical qubits encoded in surface codes", isCorrect: false }
                    ],
                    explanation: "Mitigation corrects expected bias of NISQ observables using calibration/sampling; it is not QEC, PEC sampling overhead grows exponentially with mitigated gates, and statistical sampling error still needs error bars.",
                    difficulty: 3,
                    concept: "Error Mitigation"
                }
            ]
        }
    });

})();
