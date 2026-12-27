// Quantum Computing Course — Phase 3 extension modules (Dec 2026 remediation)
// Registers lessons 27–29 (M1–M3) on COURSE_DATA. Loaded after phase3-curriculum.js.
(function () {
    'use strict';
    if (typeof COURSE_DATA === 'undefined') {
        console.error('ERROR: COURSE_DATA not loaded. Load course-data.js before quantum-modules.js.');
        return;
    }

    // ---- M1 interactive calculator: pure math + DOM handler ----
    function clampYieldPct(yieldPct) {
        var y = Number(yieldPct);
        if (!isFinite(y) || y < 0.01) return 0.01;
        if (y > 100) return 100;
        return y;
    }

    function computeMagicBudget(logicalQubits, tPerLogical, yieldPct) {
        var lq = Math.max(0, Number(logicalQubits) || 0);
        var tPer = Math.max(0, Number(tPerLogical) || 0);
        var yPct = clampYieldPct(yieldPct);
        var y = yPct / 100;
        var totalT = lq * tPer;
        var attempts = Math.ceil(totalT / y);
        return {
            totalT: totalT,
            attempts: attempts,
            yieldPct: yPct,
            factorySecondsAt1PerMicrosecond: attempts * 1e-6
        };
    }

    function runMagicBudget() {
        var lqEl = document.getElementById('magicLQ');
        var tEl = document.getElementById('magicT');
        var yEl = document.getElementById('magicYield');
        var out = document.getElementById('magicBudgetResult');
        if (!lqEl || !tEl || !yEl || !out) return;
        var rawText = (yEl.value === null || yEl.value === undefined) ? '' : String(yEl.value).trim();
        var rawY = Number(rawText);
        var r = computeMagicBudget(Number(lqEl.value), Number(tEl.value), rawY);
        var clamped = rawY !== r.yieldPct;
        out.textContent = '≈ ' + r.totalT.toLocaleString() + ' T states needed; at ' +
            r.yieldPct + '% cultivation retention that is ≈ ' + r.attempts.toLocaleString() +
            ' attempts (~' + r.factorySecondsAt1PerMicrosecond.toFixed(2) +
            ' factory-seconds if one factory makes one attempt per µs).' +
            (clamped ? ' (Yield clamped to the valid 0.01–100% range; input was ' + (rawText === '' ? 'empty' : rawText) + '.)' : '') +
            ' This is a simplified toy model, not a full resource estimate.';
    }

    if (typeof window !== 'undefined') {
        window.computeMagicBudget = computeMagicBudget;
        window.runMagicBudget = runMagicBudget;
    }

    // =====================================================================
    // LESSON 27 — M1: Fault Tolerance & Magic States (Expert)
    // =====================================================================
    COURSE_DATA.levels.expert.lessons.fault_tolerance_magic_states = {
        id: "fault_tolerance_magic_states",
        title: "Fault Tolerance & Magic States",
        subtitle: "Logical qubits, magic-state cultivation, real-time decoding, and reading resource estimates",
        level: "expert",
        number: 27,
        estimatedTime: 75,
        difficulty: 4,
        prerequisites: ["quantum_error_correction"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: [
            "Gidney, How to factor 2048 bit RSA integers with less than a million noisy qubits, arXiv:2505.15917 (May 2025)",
            "Google Quantum AI, magic-state cultivation result (Oct 2026)",
            "Quantinuum, Helios logical fidelity result (Oct 2026)",
            "IBM Quantum roadmap update (Mar 2026)",
            "Below-threshold QEC results across superconducting and neutral-atom platforms (Google Willow Dec 2024; Harvard/MIT/QuEra Nov 2025; USTC Dec 2025); Freedman et al.; Bravyi — topological / magic-state background"
        ],

        content: `
            <div class="lesson-section">
                <h3>🔑 What you'll build in this lesson</h3>
                <p>In L11 you learned how quantum error correction (QEC) crosses a threshold and suppresses errors exponentially with code distance. Here you learn what it takes to turn that into a <strong>fault-tolerant machine</strong>: how logical qubits are counted, why non-Clifford gates need <strong>magic states</strong>, how distillation differs from cultivation, what <strong>lattice surgery</strong> and <strong>real-time decoding</strong> must achieve, and how to read a resource estimate like Gidney's 2025 RSA-2048 paper. This is the 2026 sequel to L11 and directly underpins the PQC migration story in L28 and the red-team audit of claims in L29.</p>
            </div>

            <div class="lesson-section">
                <h3>🧱 Logical qubits in practice: what is actually being scaled</h3>
                <p>A <strong>physical qubit</strong> is the noisy hardware qubit; a <strong>logical qubit</strong> is the error-protected qubit encoded across many physical qubits by a code of distance d. Counting logical qubits is only meaningful alongside three things: the code distance d, the logical error rate per QEC cycle, and which logical operations have actually been performed (memory is easier than gates).</p>
                <p>Below threshold, each increase in distance suppresses the logical error rate by a factor Λ &gt; 1. Below-threshold error correction has now been demonstrated in three independent experiments across two hardware modalities — superconducting (Google Willow, Dec 2024; USTC, Dec 2025) and neutral-atom (Harvard/MIT/QuEra, Nov 2025) — so the threshold is no longer the question; scaling the overhead is. Quantinuum's October 2026 Helios result reported 99.9995% logical fidelity on a distance-7 colour code (about five uncorrectable logical errors per million QEC operations, i.e. syndrome-extraction cycles) with Λ ≈ 12 per distance step. Vendors define logical-qubit counts differently — compare error rates, code distances, cycle times, and demonstrated operations rather than headline counts.</p>
            </div>

            <div class="lesson-section">
                <h3>✨ Magic states: the non-Clifford resource</h3>
                <p><strong>Clifford gates</strong> (H, S, CNOT, measurement) are easy to protect but not computationally universal. A non-Clifford gate such as <strong>T</strong> is supplied by injecting a <strong>magic state</strong> through gate teleportation. Because every T gate consumes one magic state (or a distilled/cultivated resource), magic-state production is often the dominant overhead in a fault-tolerant architecture.</p>
                <ul>
                    <li><strong>Distillation</strong> combines many noisy T states into fewer, cleaner ones (e.g. many-to-one factory schemes).</li>
                    <li><strong>Cultivation</strong> (Google, Oct 2026) grows a high-fidelity T state inside a small error-detecting code and post-selects successful attempts: 99.99% T-state fidelity, about 40× error reduction, while keeping only ~8% of attempts.</li>
                </ul>
                <p><em>Caveat:</em> below-threshold scaling for magic-state preparation has not yet been demonstrated end-to-end — production factories remain a core engineering challenge on the road to 2029–2030 fault-tolerant machines.</p>
            </div>

            <div class="lesson-section">
                <h3>🧮 Worked example: Let's compute a magic-state budget</h3>
                <p>Suppose an algorithm needs 100 logical qubits and uses 1,000 T gates per logical qubit. How many T states is that, and how many cultivation attempts does it imply?</p>
                <ul>
                    <li>Total T states = 100 × 1,000 = <strong>100,000 T states</strong>.</li>
                    <li>At Google-style 8% cultivation retention, attempts needed = 100,000 / 0.08 = <strong>1,250,000 attempts</strong>.</li>
                    <li>If one factory makes one attempt per microsecond (1 MHz), 1,250,000 attempts ≈ <strong>1.25 factory-seconds</strong>. That toy number ignores decoding, routing, and slow T gates — but it shows how a single algorithm multiplies into millions of resource operations.</li>
                </ul>
                <p><strong>Try it: magic-state factory budget calculator</strong></p>
                <div class="budget-calculator" style="padding: 1rem; background: var(--surface-color); border-radius: 8px; border: 1px solid var(--border-color);">
                    <label style="display:block; margin-bottom:0.5rem;">Logical qubits: <input id="magicLQ" type="number" value="100" min="0" style="width:8rem; margin-left:0.5rem;"></label>
                    <label style="display:block; margin-bottom:0.5rem;">T gates per logical qubit: <input id="magicT" type="number" value="1000" min="0" style="width:8rem; margin-left:0.5rem;"></label>
                    <label style="display:block; margin-bottom:0.5rem;">Cultivation yield (%): <input id="magicYield" type="number" value="8" min="0.01" max="100" step="0.1" style="width:8rem; margin-left:0.5rem;"></label>
                    <button type="button" class="btn-secondary" onclick="runMagicBudget()">Estimate factories</button>
                    <p id="magicBudgetResult" aria-live="polite" style="margin-top:0.75rem; color: var(--text-secondary);"></p>
                </div>
            </div>

            <div class="lesson-section">
                <h3>🔧 Lattice surgery and real-time decoding</h3>
                <p>In surface-code architectures, logical gates are done by <strong>lattice surgery</strong>: merging and splitting patches of the 2D grid through syndrome measurements while the encoded state stays protected. Every QEC cycle must be decoded <em>faster than the qubit decoheres</em>. For superconducting hardware a cycle is ~1 µs, so real-time decoders need microsecond-scale latency.</p>
                <p>IBM's Relay-BP decoder targets this and IBM is developing a 2 nm real-time decoder ASIC. ML decoders such as AlphaQubit (Google DeepMind, Nature 2024) beat tensor-network decoders on real surface-code data up to distance 11, but attention-based inference took ~40 µs — about 40× too slow for a 1 µs superconducting cycle — which motivates faster state-space and hardware decoders.</p>
            </div>

            <div class="lesson-section">
                <h3>📄 Reading Gidney's 2025 RSA-2048 estimate</h3>
                <p>Gidney (May 2025, arXiv:2505.15917) estimates that a 2048-bit RSA integer can be factored in <strong>under a week</strong> using <strong>fewer than one million noisy physical qubits</strong> — roughly <strong>1,600 logical qubits</strong> including idle patches — assuming a 0.1% physical gate error rate, a 1 µs surface-code cycle, and near-neighbour connectivity. The qubit count fell from the 2019 estimate of 20 million qubits by using approximate residue arithmetic, yoked surface codes for cold/idle storage, and magic-state cultivation.</p>
                <p><strong>How to read a resource estimate:</strong> (1) write down every physical assumption (error rate, cycle time, reaction time); (2) separate logical-qubit footprint from runtime; (3) check the T/Toffoli count and magic-state factory budget; (4) check the code distance and target logical error rate; (5) remember an estimate is a paper claim under assumptions, not a demonstrated machine.</p>
            </div>

            <div class="lesson-section">
                <h3>🗺️ The 2029–2030 roadmaps</h3>
                <p>Vendor roadmaps target first fault-tolerant systems around 2029–2030. IBM's <strong>Starling</strong> targets ~200 logical qubits and ~100 million quantum operations in 2029 (after Nighthawk, Loon, Kookaburra and Cockatoo); Quantinuum targets <strong>Sol</strong> (2027, ~100 logical qubits) and <strong>Apollo</strong> (2029); <strong>IonQ</strong> states a company target of 800 logical qubits in 2027; DARPA's Quantum Benchmarking Initiative test is targeted for 2033. These are vendor claims with differing qubit definitions — track them as dates to verify, not guaranteed products.</p>
            </div>

            <div class="lesson-section">
                <h3>⛔ Common misconception: "fault tolerance means error-free"</h3>
                <p>Fault tolerance does not eliminate errors or make qubits "perfect." It <em>suppresses</em> logical errors exponentially below threshold, at large physical overhead, and requires continuous syndrome extraction, real-time decoding, and magic-state supply. Cultivation does not remove the need for magic-state overhead either: it lowers the cost per T state compared with distillation, but every non-Clifford gate still consumes a state and factory time, and the ~8% post-selection retention is itself overhead. Likewise a "logical qubit" is not a slightly better physical qubit — it is an encoded object whose quality depends on code distance, gate operations performed, and the decoder. Always ask: which operations are demonstrated, at what distance, and at what logical error rate?</p>
            </div>

            <div class="lesson-section">
                <h3>🚀 Why this matters</h3>
                <p>Resource estimation is the lingua franca between algorithms, hardware, and policy: it translates "we need to break RSA" or "we need to simulate this molecule" into physical-qubit counts, runtimes, and factory sizes. Being able to read these estimates critically is a core 2026 quantum-workforce skill and the foundation for the migration planning in L28 and claim auditing in L29.</p>
            </div>
        `,

        concepts: [
            "Logical Qubits",
            "Magic-State Distillation",
            "Magic-State Cultivation",
            "Lattice Surgery",
            "Real-Time Decoding",
            "Resource Estimation",
            "Fault-Tolerance Roadmaps"
        ],

        quiz: {
            id: "fault_tolerance_magic_states_quiz",
            title: "Fault Tolerance & Magic States Quiz",
            passingScore: 85,
            timeLimit: 480,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Why can't two vendors' 'logical qubit counts' be compared as a like-for-like spec?",
                    options: [
                        { text: "Logical qubits are defined differently (code, distance, demonstrated operations); compare logical error per cycle, code distance, cycle time and which logical operations were truly performed", isCorrect: true },
                        { text: "Because all logical qubits have the same error rate once a system crosses threshold, so only the count matters", isCorrect: false },
                        { text: "Because a logical qubit is always exactly 1,000 physical qubits, regardless of code or distance", isCorrect: false },
                        { text: "Because logical-qubit counts are vendor-internal metrics with no relationship to error-correcting codes", isCorrect: false }
                    ],
                    explanation: "A logical qubit is defined relative to an error-correcting code, distance, decoder, and demonstrated gate set. Counting alone hides whether the system kept a memory alive or performed logical gates. Compare error rates per cycle, code distance, cycle time and operations.",
                    difficulty: 3,
                    concept: "Logical Qubits"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Why do fault-tolerant quantum computers need magic states (or T-state production)?",
                    options: [
                        { text: "Clifford gates can be protected but are not universal; non-Clifford T gates are supplied via magic-state injection to reach universal computation", isCorrect: true },
                        { text: "Magic states are simply the data qubits that store the logical information in a surface code", isCorrect: false },
                        { text: "Magic states replace the need for error correction entirely", isCorrect: false },
                        { text: "Magic states are only used to initialize qubits into |0>", isCorrect: false }
                    ],
                    explanation: "Clifford operations are efficient to protect in stabilizer codes, but universality requires a non-Clifford gate such as T. Gate teleportation injects a prepared magic state; producing those states with high fidelity and low overhead is one of the central resource costs of fault tolerance.",
                    difficulty: 3,
                    concept: "Magic-State Distillation"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "What is the key difference between magic-state cultivation and traditional distillation?",
                    options: [
                        { text: "Cultivation prepares a high-fidelity T state inside a small error-detecting code and post-selects successful attempts; distillation combines many noisy states into fewer cleaner ones", isCorrect: true },
                        { text: "Cultivation uses no measurements; distillation relies on measurement", isCorrect: false },
                        { text: "Cultivation works only for Clifford gates and distillation only for T gates", isCorrect: false },
                        { text: "Cultivation produces logical qubits directly, whereas distillation only produces T states", isCorrect: false }
                    ],
                    explanation: "Distillation takes many raw noisy T states and produces fewer lower-error states. Cultivation uses a small error-detecting code and keeps only successful attempts; Google reported 99.99% T-state fidelity and ~8% retention in Oct 2026.",
                    difficulty: 4,
                    concept: "Magic-State Cultivation"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Which summary matches Google's October 2026 magic-state cultivation result?",
                    options: [
                        { text: "~99.99% T-state fidelity, ~40× error reduction, with only ~8% of attempts retained", isCorrect: true },
                        { text: "99.99% fidelity with every attempt retained — no post-selection is needed", isCorrect: false },
                        { text: "99.9% fidelity on a distance-7 colour code with ~80% retention", isCorrect: false },
                        { text: "It eliminated magic-state overhead for fault-tolerant algorithms", isCorrect: false }
                    ],
                    explanation: "Google reported magic-state cultivation at 99.99% T-state fidelity with roughly 40× lower error, retaining about 8% of attempts. The post-selection trade-off and the remaining challenge of below-threshold scaling are key caveats.",
                    difficulty: 3,
                    concept: "Magic-State Cultivation"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "In a surface-code architecture, what is lattice surgery?",
                    options: [
                        { text: "Merging and splitting code patches via syndrome measurements to perform logical operations while the data stays encoded", isCorrect: true },
                        { text: "A classical routing algorithm for superconducting qubit wiring", isCorrect: false },
                        { text: "The process of measuring data qubits directly to read logical amplitudes", isCorrect: false },
                        { text: "A method for decoding syndromes faster than the qubit cycle", isCorrect: false }
                    ],
                    explanation: "Lattice surgery executes logical gates by performing joint stabilizer measurements across patches (merging) and separating them (splitting), keeping logical information in the code space. It is how planar surface codes realize logical CNOTs and other operations.",
                    difficulty: 3,
                    concept: "Lattice Surgery"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "Why is decoder latency a hard constraint for superconducting error correction?",
                    options: [
                        { text: "Syndrome cycles are ~1 µs, so decoders must keep pace; a ~40 µs attention-based decoder is far too slow and motivates specialized decoders/ASICs", isCorrect: true },
                        { text: "Decoder latency only matters for offline analysis after an experiment ends", isCorrect: false },
                        { text: "Syndrome cycles take about a millisecond, so a 40 µs decoder has ample time", isCorrect: false },
                        { text: "Decoders only run when a user measures the final answer", isCorrect: false }
                    ],
                    explanation: "Errors accumulate every syndrome cycle, so correction must keep up with the cycle time. IBM's Relay-BP decoder and a 2 nm real-time decoder ASIC target this; AlphaQubit's ~40 µs inference illustrates the latency gap versus a ~1 µs superconducting cycle.",
                    difficulty: 4,
                    concept: "Real-Time Decoding"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about Gidney's May 2025 RSA-2048 resource estimate (select all that apply):",
                    options: [
                        { text: "It estimates fewer than one million noisy physical qubits", isCorrect: true },
                        { text: "It estimates a runtime under one week", isCorrect: true },
                        { text: "It uses roughly 1,600 logical qubits including idle patches", isCorrect: true },
                        { text: "It has already been demonstrated on a real quantum computer", isCorrect: false },
                        { text: "It assumes a 10% physical gate error rate", isCorrect: false }
                    ],
                    explanation: "Gidney (arXiv:2505.15917) estimates RSA-2048 factoring in under a week on fewer than 1M noisy physical qubits (~1,600 logical qubits including idle patches), assuming 0.1% physical error, ~1 µs cycle time, approximate residue arithmetic, yoked surface codes and magic-state cultivation. It is a paper estimate, not a hardware demonstration.",
                    difficulty: 4,
                    concept: "Resource Estimation"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange the logical layers of a fault-tolerant surface-code computation from physical hardware to algorithm output:",
                    options: [
                        { text: "Prepare magic states for non-Clifford (T) gates (distillation or cultivation)", order: 3 },
                        { text: "Physical qubits below threshold", order: 0 },
                        { text: "Encode into distance-d surface-code patches", order: 1 },
                        { text: "Run repeated syndrome extraction with real-time decoding", order: 2 },
                        { text: "Execute logical gates via lattice surgery, consuming magic states for T gates", order: 4 },
                        { text: "Measure logical observables for the algorithm output", order: 5 }
                    ],
                    explanation: "Physical qubits below threshold → encoded patches → repeated syndrome cycles and decoding → magic-state preparation → logical gates via lattice surgery (consuming magic states for non-Clifford T gates) → logical readout. Every layer must work together; a strong memory alone is not a computer.",
                    difficulty: 4,
                    concept: "Fault-Tolerance Roadmaps"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Which pairing matches IBM's fault-tolerant roadmap target?",
                    options: [
                        { text: "Starling, targeted for 2029 (~200 logical qubits and ~100 million operations)", isCorrect: true },
                        { text: "Starling, targeted for 2027 (~10 logical qubits)", isCorrect: false },
                        { text: "Apollo, targeted for 2026 (~1,000 logical qubits)", isCorrect: false },
                        { text: "Quantinuum Sol, targeted for 2029 (~1 million logical qubits)", isCorrect: false }
                    ],
                    explanation: "IBM's roadmap names Starling (2029) as its first fault-tolerant system targeting ~200 logical qubits and ~100M operations. Quantinuum targets Sol (~100 logical qubits, 2027) and Apollo (2029). Roadmaps are vendor plans, not guarantees.",
                    difficulty: 3,
                    concept: "Fault-Tolerance Roadmaps"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Quantinuum reported 99.9995% logical fidelity on a distance-7 colour code (Oct 2026). What is the right interpretation?",
                    options: [
                        { text: "About five uncorrectable logical errors per million QEC operations (cycles) — strong error suppression — but below-threshold magic-state preparation scaling is still an open engineering milestone", isCorrect: true },
                        { text: "It proves logical gates are now as reliable as memory, so fault tolerance is solved", isCorrect: false },
                        { text: "It means 99.9995% of physical qubits never fail at any task", isCorrect: false },
                        { text: "It applies only to classical simulations, not real hardware", isCorrect: false }
                    ],
                    explanation: "99.9995% per syndrome-extraction cycle means roughly five uncorrectable logical errors per million QEC operations, with ~12× suppression per distance step. It is a logical-memory record on real hardware; magic-state production, gates and scaling remain active challenges.",
                    difficulty: 4,
                    concept: "Logical Qubits"
                }
            ]
        }
    };

    // =====================================================================
    // LESSON 28 — M2: PQC & Migration Playbook (Expert)
    // =====================================================================
    COURSE_DATA.levels.expert.lessons.pqc_migration = {
        id: "pqc_migration",
        title: "Post-Quantum Cryptography & the Migration Playbook",
        subtitle: "HNDL, Mosca's theorem, FIPS 203/204/205, deadlines, and a concrete migration plan",
        level: "expert",
        number: 28,
        estimatedTime: 80,
        difficulty: 4,
        prerequisites: ["shors_algorithm"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: [
            "NIST FIPS 203 (ML-KEM), FIPS 204 (ML-DSA), FIPS 205 (SLH-DSA) (Aug 2024)",
            "NIST IR 8547, Transition to Post-Quantum Cryptography Standards (Oct 2026)",
            "Executive Order 14412 + OMB Memorandum M-26-15 (June 2026)",
            "NSA, Commercial National Security Algorithm Suite 2.0 (CNSA 2.0) requirements + FAQ",
            "Anthropic theoretical cryptanalysis papers + NIST / NSA / CISA / ONCD December 2026 statements"
        ],

        content: `
            <div class="lesson-section">
                <h3>🔑 What you'll build in this lesson</h3>
                <p>You will build a <strong>migration decision</strong>: apply Mosca's theorem to a concrete data-lifetime scenario, map the relevant standards (FIPS 203/204/205, HQC, CNSA 2.0) to the right use cases, read the 2026 deadline landscape (EO 14412 / OMB M-26-15, NIST IR 8547, UK NCSC), and walk through a step-by-step migration playbook. This is the workforce-relevant sequel to Shor's algorithm (L12) and connects directly to the fault-tolerance estimates in L27: the reason migration cannot wait for a quantum computer to exist is <strong>Harvest-Now-Decrypt-Later</strong>.</p>
            </div>

            <div class="lesson-section">
                <h3>📦 Threat model: Harvest-Now-Decrypt-Later and Mosca's theorem</h3>
                <p><strong>Harvest-Now-Decrypt-Later (HNDL)</strong> is the name for the threat: an adversary records encrypted traffic or stolen ciphertext today and stores it until a cryptographically relevant quantum computer (CRQC) can run Shor's algorithm against RSA or elliptic-curve keys. Data with a long confidentiality lifetime is already at risk even if the machine is a decade away.</p>
                <p><strong>Mosca's theorem</strong> makes the timing precise. Let X = how long data must stay confidential, Y = how long migration of the protecting system will take, and Z = how long until a CRQC is credible. If <strong>X + Y &gt; Z</strong>, you already have a problem. Signatures are a different risk profile: they are not broken retroactively by harvesting, but forged signatures on firmware or certificates can break trust the moment a CRQC exists — and migrating PKI and signing infrastructure is slow, so signatures must be planned just as early.</p>
                <p><strong>Symmetric cryptography is largely fine:</strong> Grover's algorithm gives a quadratic speed-up against AES and SHA-2, not an exponential break, so AES-256 (and SHA-384/SHA-512 where collision resistance matters) remains appropriate. The emergency is in public-key key establishment and signatures.</p>
            </div>

            <div class="lesson-section">
                <h3>📜 Standards and deadlines (as of Dec 2026)</h3>
                <ul>
                    <li><strong>FIPS 203 — ML-KEM</strong> (formerly CRYSTALS-Kyber): module-lattice key encapsulation mechanism for key establishment.</li>
                    <li><strong>FIPS 204 — ML-DSA</strong> (formerly CRYSTALS-Dilithium): module-lattice digital signatures.</li>
                    <li><strong>FIPS 205 — SLH-DSA</strong> (formerly SPHINCS+): stateless hash-based signatures, based on different assumptions than lattices.</li>
                    <li><strong>HQC</strong> (2025) selected as a backup KEM with code-based assumptions, giving diversity if lattice assumptions weaken.</li>
                    <li><strong>CNSA 2.0</strong>: NSA's requirements for national security systems, requiring specific PQC algorithms and timelines — ML-KEM-1024 for key establishment, ML-DSA-87 for signatures, LMS/XMSS for firmware and software signing, and AES-256 / SHA-384 or SHA-512 for symmetric primitives. (SLH-DSA is not approved for national security systems under CNSA 2.0.)</li>
                    <li><strong>NIST IR 8547</strong> (Oct 2026): quantum-vulnerable algorithms deprecated after <strong>2030</strong> and disallowed after <strong>2035</strong>.</li>
                    <li><strong>US federal (EO 14412 + OMB M-26-15, June 2026):</strong> high-value systems must support PQC key establishment by <strong>Dec 31, 2030</strong> and PQC digital signatures by <strong>Dec 31, 2031</strong>, with TLS 1.3 required by <strong>Jan 2, 2030</strong>.</li>
                    <li><strong>UK NCSC:</strong> highest-priority migration actions by <strong>Jan 1, 2031</strong>. <strong>Singapore CII:</strong> end-2031.</li>
                </ul>
                <p>Treat these as compliance floorboards, not finish lines: long-lived confidentiality data needs protection sooner.</p>
            </div>

            <div class="lesson-section">
                <h3>🧮 Worked example: Let's compute a Mosca deadline</h3>
                <p>A hospital stores encrypted patient records for <strong>X = 15 years</strong>. Its records and imaging systems will take <strong>Y = 4 years</strong> to migrate to PQC. For illustration, suppose a credible planning horizon puts a CRQC at <strong>Z = 10 years</strong> from today (around 2036).</p>
                <ul>
                    <li>X + Y = 15 + 4 = <strong>19 years</strong>, versus Z = <strong>10 years</strong> → 19 &gt; 10, so the condition is already violated.</li>
                    <li>Latest start that Mosca's inequality can tolerate: Z − X − Y = 10 − 15 − 4 = <strong>−9 years</strong> — by this arithmetic the organization is already about nine years late.</li>
                    <li>Starting only by 2032 (the Z − Y = 10 − 4 = 6 date that merely lets a 4-year migration <em>finish</em> near the CRQC horizon) is too late for this data: every record encrypted before migration completes remains harvestable and decryptable.</li>
                    <li>With Z = 10, records encrypted today remain sensitive until 2041, but a CRQC may arrive around 2036 — roughly <strong>5 years of exposure</strong> even if migration starts right away.</li>
                    <li>Therefore the right action is not to schedule migration for 2032; it is to begin <strong>now</strong>, prioritize the long-lived record systems, and deploy hybrid PQC for new sessions immediately so freshly collected data is protected as early as possible.</li>
                </ul>
            </div>

            <div class="lesson-section">
                <h3>⚡ December 2026 case study: how timelines move</h3>
                <p>On <strong>Nov 30, 2026</strong>, Anthropic published four theoretical papers in which its Claude models discovered new quantum-attack techniques on structured lattices relevant to ML-KEM and ML-DSA parameter sizes; the arguments were machine-verified in <strong>Lean 4</strong>. A panel of <strong>21 cryptographers</strong> reviewed them and found <strong>no practical break</strong> — the attacks remain theoretical and would require enormous quantum resources — but the policy response was immediate:</p>
                <ul>
                    <li><strong>NIST (Dec 3)</strong> said it remained confident in the standards while preparing a more aggressive deprecation timeline.</li>
                    <li><strong>NSA, CISA and ONCD (Dec 2)</strong> issued a joint advisory urging accelerated migration.</li>
                    <li><strong>Cloudflare</strong> pulled its fully post-quantum target forward from 2029 to <strong>end-2027</strong>; <strong>Anthropic and OpenAI</strong> announced migration of their own systems by H1 2027.</li>
                </ul>
                <p>The takeaway is not that deployed cryptography is broken today — independent assessments said there is no immediate widespread threat. It is that the era of treating quantum risk as a decade-out issue is over: timelines can move, and <strong>cryptographic agility</strong> is what lets an organization respond quickly.</p>
            </div>

            <div class="lesson-section">
                <h3>🛠️ The PQC migration playbook</h3>
                <ol>
                    <li><strong>Inventory:</strong> build a cryptographic bill of materials (CBOM) — where RSA/ECC/DH is used, which versions, protocols, certificates, and firmware.</li>
                    <li><strong>Prioritize:</strong> rank by data lifetime and HNDL exposure (long-lived confidentiality first), plus high-value signing and critical availability.</li>
                    <li><strong>Design for cryptographic agility:</strong> abstract algorithms behind configuration so swapping algorithms is a deployable change, not a rewrite.</li>
                    <li><strong>Deploy hybrid modes first:</strong> combine ML-KEM with X25519/ECDH and hybrid signatures so you stay safe if either algorithm is later weakened.</li>
                    <li><strong>Plan certificates and PKI:</strong> bigger keys and signatures change TLS chains, code signing, and device certificates — test early.</li>
                    <li><strong>Handle firmware and roots of trust:</strong> embedded devices and HSMs are hardest to update; budget hardware refresh cycles now.</li>
                    <li><strong>Test interoperability and performance:</strong> pilots, cross-vendor tests, protocol limits (record sizes, handshake latency).</li>
                    <li><strong>Monitor and refresh:</strong> track standards changes and cryptanalysis; re-run the inventory as systems change.</li>
                </ol>
            </div>

            <div class="lesson-section">
                <h3>⛔ Common misconception: \"PQC is the same thing as QKD\"</h3>
                <p>No. Post-quantum cryptography is classical software cryptography designed to resist quantum attacks, and it runs today on existing networks and hardware. QKD (quantum key distribution) needs dedicated quantum links and is complementary, not a replacement. Two related misconceptions: \"Shor breaks AES too\" — wrong, AES is only quadratically weakened by Grover, so AES-256 stays secure; and \"we can wait until a CRQC exists\" — wrong, because HNDL means the harvest has already begun and migration takes years.</p>
            </div>

            <div class="lesson-section">
                <h3>🚀 Why this matters</h3>
                <p>PQC migration is one of the largest and most job-rich infrastructure projects of the decade: US federal high-value and national-security systems already face deadlines codified in law and policy, and UK and Singapore critical-infrastructure guidance sets dates too — so banks, hospitals, cloud providers and software vendors should expect to inventory their cryptography and migrate on a similar clock. Understanding Mosca's theorem, the FIPS algorithms, and the playbook is directly useful in security engineering, compliance, product management, and public policy — and it is the practical answer to the question Shor's algorithm raises in L12.</p>
            </div>
        `,

        concepts: [
            "Harvest-Now-Decrypt-Later",
            "Mosca's Theorem",
            "FIPS 203/204/205",
            "CNSA 2.0",
            "PQC Migration Playbook",
            "Cryptographic Agility",
            "AI-Assisted Cryptanalysis"
        ],

        quiz: {
            id: "pqc_migration_quiz",
            title: "Post-Quantum Cryptography & Migration Quiz",
            passingScore: 85,
            timeLimit: 480,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Your org stores encrypted medical records for 10 years and estimates migration will take several years. What should you do FIRST?",
                    options: [
                        { text: "Build a cryptographic inventory, prioritize long-lived confidentiality data, and begin hybrid PQC migration now", isCorrect: true },
                        { text: "Wait until a cryptographically relevant quantum computer is demonstrated, then begin", isCorrect: false },
                        { text: "Replace AES-256 with a post-quantum symmetric cipher immediately", isCorrect: false },
                        { text: "Switch to QKD infrastructure first and treat PQC as a later phase", isCorrect: false }
                    ],
                    explanation: "Long-lived data is already exposed to Harvest-Now-Decrypt-Later, and migration takes years. Inventory first, prioritize long-lived confidentiality systems, and start hybrid PQC now. AES-256 is fine (Grover gives only a quadratic speed-up), and QKD is complementary rather than a substitute.",
                    difficulty: 3,
                    concept: "PQC Migration Playbook"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "What does 'Harvest-Now-Decrypt-Later' mean?",
                    options: [
                        { text: "An adversary captures encrypted data now and stores it to decrypt once a cryptographically relevant quantum computer exists", isCorrect: true },
                        { text: "An attacker steals a quantum computer to decrypt current traffic in real time", isCorrect: false },
                        { text: "Data must be decrypted immediately after capture, so only live traffic is at risk", isCorrect: false },
                        { text: "A quantum computer breaks symmetric encryption faster than classical computers", isCorrect: false }
                    ],
                    explanation: "HNDL is the core reason migration begins before any quantum computer can break RSA/ECC: ciphertext captured today can be stored until Shor's algorithm becomes practical. Long-lived confidential data is already at risk.",
                    difficulty: 2,
                    concept: "Harvest-Now-Decrypt-Later"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "In Mosca's theorem, with X = data confidentiality lifetime, Y = migration time and Z = time until a CRQC, when are you already at risk?",
                    options: [
                        { text: "When X + Y > Z", isCorrect: true },
                        { text: "When X + Y < Z only", isCorrect: false },
                        { text: "When X > Z only, regardless of migration time", isCorrect: false },
                        { text: "When Y > X, regardless of quantum timeline", isCorrect: false }
                    ],
                    explanation: "Mosca's inequality is X + Y > Z: if data must stay secret longer than the time until a CRQC minus migration time allows, migration is already late. Example: X = 15, Y = 4, Z = 10 gives 19 > 10.",
                    difficulty: 3,
                    concept: "Mosca's Theorem"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Which mapping of NIST post-quantum standards to algorithms is correct?",
                    options: [
                        { text: "FIPS 203 = ML-KEM (key encapsulation), FIPS 204 = ML-DSA (signatures), FIPS 205 = SLH-DSA (hash-based signatures)", isCorrect: true },
                        { text: "FIPS 203 = ML-DSA, FIPS 204 = ML-KEM, FIPS 205 = HQC", isCorrect: false },
                        { text: "FIPS 203 = ML-KEM, FIPS 204 = SLH-DSA, FIPS 205 = ML-DSA", isCorrect: false },
                        { text: "FIPS 203 = SLH-DSA, FIPS 204 = ML-KEM, FIPS 205 = ML-DSA", isCorrect: false }
                    ],
                    explanation: "FIPS 203 is ML-KEM (formerly CRYSTALS-Kyber), FIPS 204 is ML-DSA (formerly CRYSTALS-Dilithium), FIPS 205 is SLH-DSA (formerly SPHINCS+). HQC was selected in 2025 as a backup KEM, not a FIPS standard.",
                    difficulty: 3,
                    concept: "FIPS 203/204/205"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "What does NIST IR 8547 (Oct 2026) say about quantum-vulnerable algorithms?",
                    options: [
                        { text: "They are deprecated after 2030 and disallowed after 2035", isCorrect: true },
                        { text: "They remain acceptable indefinitely for non-federal users", isCorrect: false },
                        { text: "They are disallowed immediately, starting 2026", isCorrect: false },
                        { text: "They are deprecated after 2035 and disallowed after 2040", isCorrect: false }
                    ],
                    explanation: "NIST IR 8547 sets a deprecation date after 2030 and disallowance after 2035 for quantum-vulnerable algorithms. Federal high-value systems have earlier operational deadlines under EO 14412 and OMB M-26-15.",
                    difficulty: 3,
                    concept: "FIPS 203/204/205"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "Under EO 14412 and OMB M-26-15, what are the US federal deadlines for high-value systems?",
                    options: [
                        { text: "PQC key establishment by Dec 31, 2030; PQC signatures by Dec 31, 2031; TLS 1.3 by Jan 2, 2030", isCorrect: true },
                        { text: "All PQC requirements by Dec 31, 2026; TLS 1.3 by 2027", isCorrect: false },
                        { text: "PQC key establishment by 2035; signatures by 2040", isCorrect: false },
                        { text: "Signatures by 2030; key establishment by 2031; TLS 1.3 by 2035", isCorrect: false }
                    ],
                    explanation: "EO 14412 + OMB M-26-15 (June 2026) require PQC key establishment by Dec 31 2030, PQC signatures by Dec 31 2031, and TLS 1.3 by Jan 2 2030 for federal high-value systems. UK NCSC's deadline for highest-priority actions is Jan 1 2031.",
                    difficulty: 3,
                    concept: "PQC Migration Playbook"
                },
                {
                    id: "q7",
                    type: "multiple-choice",
                    question: "What is CNSA 2.0?",
                    options: [
                        { text: "NSA's set of post-quantum algorithm requirements and timelines for national security systems", isCorrect: true },
                        { text: "A NIST standard for quantum key distribution over fibre", isCorrect: false },
                        { text: "A European Union cryptographic agility framework", isCorrect: false },
                        { text: "A UK NCSC deadline schedule for high-priority migration actions", isCorrect: false }
                    ],
                    explanation: "CNSA 2.0 is the NSA's Commercial National Security Algorithm Suite 2.0 for national security systems, specifying approved PQC algorithms (including ML-KEM-1024, ML-DSA-87, and LMS/XMSS for firmware and software signing) and transition timelines. SLH-DSA is not approved for national security systems under CNSA 2.0.",
                    difficulty: 3,
                    concept: "CNSA 2.0"
                },
                {
                    id: "q8",
                    type: "multiple-choice",
                    question: "What is the accurate summary of the December 2026 AI-assisted cryptanalysis episode?",
                    options: [
                        { text: "Claude's theoretical lattice attacks were verified in Lean 4, a 21-cryptographer panel found no practical break, yet NIST promised a more aggressive timeline and Cloudflare moved its target to end-2027", isCorrect: true },
                        { text: "A working quantum computer broke ML-KEM in practice, forcing immediate withdrawal of FIPS 203", isCorrect: false },
                        { text: "The papers were rejected as incorrect and had no policy impact", isCorrect: false },
                        { text: "NIST withdrew FIPS 203 and selected HQC as the replacement KEM", isCorrect: false }
                    ],
                    explanation: "The Nov 30, 2026 papers described theoretical quantum attacks on structured lattices discovered by Claude and machine-verified in Lean 4. A 21-cryptographer panel found no practical break and enormous resource requirements, but NIST (Dec 3) pledged a more aggressive deprecation timeline, NSA/CISA/ONCD (Dec 2) urged acceleration, and Cloudflare pulled its fully-PQ target to end-2027. There was no immediate widespread threat — but timelines can move.",
                    difficulty: 4,
                    concept: "AI-Assisted Cryptanalysis"
                },
                {
                    id: "q9",
                    type: "ordering",
                    question: "Order the steps of the PQC migration playbook from first to last:",
                    options: [
                        { text: "Build a cryptographic inventory (CBOM)", order: 0 },
                        { text: "Prioritize long-lived data and high-value signing systems", order: 1 },
                        { text: "Design for cryptographic agility", order: 2 },
                        { text: "Deploy hybrid PQC modes first (e.g. ML-KEM + X25519)", order: 3 },
                        { text: "Migrate certificates, PKI, firmware and roots of trust", order: 4 },
                        { text: "Monitor standards and re-run inventory", order: 5 }
                    ],
                    explanation: "Inventory → prioritize by lifetime/risk → design agility → deploy hybrid PQC modes → migrate PKI/certificates/firmware and roots of trust (testing interoperability and pilots along the way) → monitor and refresh. Starting with certificates without an inventory often breaks systems or misses the highest-risk data.",
                    difficulty: 3,
                    concept: "PQC Migration Playbook"
                },
                {
                    id: "q10",
                    type: "multi-select",
                    question: "Select all TRUE statements about cryptographic agility and hybrid PQC deployment (select all that apply):",
                    options: [
                        { text: "Cryptographic agility means algorithms are abstracted behind configuration so they can be swapped without rewriting systems", isCorrect: true },
                        { text: "A hybrid mode combines ML-KEM with a classical algorithm such as X25519 so the connection remains safe if either later weakens", isCorrect: true },
                        { text: "AES-256 remains appropriate under Grover because the speed-up is quadratic, not exponential", isCorrect: true },
                        { text: "Firmware and hardware roots of trust are typically the easiest components to update quickly", isCorrect: false },
                        { text: "Post-quantum cryptography requires a working quantum computer to run", isCorrect: false }
                    ],
                    explanation: "Agility, hybrid modes and AES-256's continued suitability are all true. Firmware/roots of trust are the hardest to update (they need long lead time and hardware refresh), and PQC runs on classical hardware today.",
                    difficulty: 3,
                    concept: "Cryptographic Agility"
                }
            ]
        }
    };

    // =====================================================================
    // LESSON 29 — M3: Reading Quantum Claims Critically (Expert)
    // =====================================================================
    COURSE_DATA.levels.expert.lessons.reading_quantum_claims = {
        id: "reading_quantum_claims",
        title: "Reading Quantum Claims Critically",
        subtitle: "A claims ledger, terminology discipline, and the press-release autopsy method",
        level: "expert",
        number: 29,
        estimatedTime: 70,
        difficulty: 4,
        prerequisites: ["quantum_algorithms_1"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: [
            "Google Sycamore random-circuit sampling paper, Nature (Oct 2019) and subsequent classical-baseline responses",
            "Jiuzhang Gaussian boson sampling paper, Science (Dec 2020) and follow-up classical simulations",
            "Google Quantum AI, Quantum Echoes, Nature cover (Oct 22, 2025); Google red-team analysis and April 2026 preprint",
            "2026 QML systematic reviews (parity, not advantage)",
            "Quantum advantage taxonomy discussions (three senses of advantage, L23/L25)"
        ],

        content: `
            <div class="lesson-section">
                <h3>🔑 What you'll build in this lesson</h3>
                <p>You will build two durable tools: an <strong>advantage claims ledger</strong> — a dated, evidence-tagged list of the field's headline quantum-advantage claims — and a repeatable <strong>press-release autopsy</strong> that turns any breathless announcement into a defensible verdict. This is media literacy for quantum: the skill employers, journalists, investors and policymakers need when they read a headline that says \"quantum computer beats supercomputer.\" It connects to the three senses of advantage (see L23 for the full taxonomy) and the QAOA caution (see L25).</p>
            </div>

            <div class="lesson-section">
                <h3>📒 The advantage claims ledger (as of late 2026)</h3>
                <p>A claims ledger records what was claimed, when, against what baseline, and what happened next. Keeping it dated is the point: statuses change when classical algorithms improve.</p>
                <ul>
                    <li><strong>Random-circuit sampling — Sycamore (Google, Oct 2019).</strong> Claimed ~200 seconds vs an estimated 10,000 years classically. Status: <strong>contested</strong> — IBM disputed the baseline immediately, and later classical algorithms (tensor-network and other simulations) dramatically narrowed the gap. It was a benchmark, not a practical task.</li>
                    <li><strong>Gaussian boson sampling — Jiuzhang (2020 and successors).</strong> Status: <strong>contested</strong> — the experiment was a real photonic milestone, but classical simulation algorithms were quickly published that made the sampling task far less intractable than initially claimed.</li>
                    <li><strong>Quantum Echoes (Google, Oct 2025, Nature cover).</strong> Measured out-of-time-order correlators (<strong>OTOC</strong>) on Willow: ~2 hours on hardware versus an estimated <strong>13,000×</strong> longer classical tensor-network cost (extrapolations to Frontier ran to roughly 150 years under further assumptions). What makes it distinct is <strong>verifiability</strong>: the expectation value can be checked on any comparable quantum processor, not just against a classical simulation. It is the first claim of a <strong>verifiable advantage</strong>. Google red-teamed it with nine classical algorithms over roughly 10 person-years; a Google-affiliated April 2026 preprint argued belief-propagation tensor networks cannot feasibly simulate it. Status as of late 2026: <strong>standing — no published classical reproduction exists</strong>. But \"no reproduction found\" is not a proof of hardness, and the companion molecular-structure demo is explicitly <em>not yet</em> beyond classical.</li>
                    <li><strong>Quantum machine learning (QML).</strong> 2026 systematic reviews converge: hybrid QML matches or only marginally exceeds classical baselines on small benchmarks; there is no reproducible quantum advantage and nothing deployable. The most promising direction is <strong>learning with quantum data</strong> — May 2026 work shows a clear separation at just 30–40 <em>noisy</em> qubits, where the bottleneck becomes acquiring the quantum data, not computing on it.</li>
                </ul>
            </div>

            <div class="lesson-section">
                <h3>📖 Terminology discipline: read the words literally</h3>
                <ul>
                    <li><strong>Quantum supremacy</strong> — the old word for beating classical hardware at <em>any</em> contrived computational task. The community largely retired it; use <em>advantage</em> or <em>utility</em> with a clear baseline.</li>
                    <li><strong>Quantum advantage</strong> — a demonstrated computational separation on some task. It does NOT mean the task is useful.</li>
                    <li><strong>Quantum utility</strong> — a quantum computer doing something beyond classical simulation that is actually <em>useful</em>; still unproven for practically relevant workloads.</li>
                    <li><strong>Verifiable advantage</strong> — an advantage where the answer can be checked independently (e.g. Quantum Echoes' repeatable expectation value).</li>
                    <li><strong>Physical vs logical qubits</strong> — physical qubits are hardware; logical qubits are encoded across them. A claim about \"qubits\" is ambiguous until you say which.</li>
                    <li><strong>Circuit-level vs end-to-end, per-cycle vs per-gate</strong> — error-rate claims must state the metric and the scope. And \"quantum-inspired classical\" algorithms can erase an advantage without any quantum hardware.</li>
                </ul>
            </div>

            <div class="lesson-section">
                <h3>🧮 Worked example: Let's compute what 13,000× means</h3>
                <p>Quantum Echoes ran in about 2.1 hours on Willow. Multiply by the claimed classical factor:</p>
                <ul>
                    <li>2.1 hours × 13,000 ≈ <strong>27,300 hours</strong>.</li>
                    <li>27,300 / 24 ≈ 1,138 days ≈ <strong>3.1 years</strong> for one classical tensor-network estimate.</li>
                    <li>Reported Frontier extrapolations were even larger (~150 years) because of memory and runtime assumptions — which is exactly why the assumptions matter more than the multiplier.</li>
                </ul>
                <p>And check the hardware side too: a claim of \"100 logical qubits\" might mean roughly 100 × ~600 physical qubits per logical patch ≈ <strong>60,000 physical qubits</strong>. Always convert to common units before comparing.</p>
                <p><strong>Microscope checklist:</strong> What is the metric? What is the classical baseline and which algorithm? What assumptions (memory, runtime, gate fidelity)? What are the input/output overheads? Has anyone reproduced it? <strong>What would falsify it?</strong></p>
            </div>

            <div class="lesson-section">
                <h3>🛠️ The press-release autopsy method</h3>
                <ol>
                    <li><strong>Identify the metric</strong> — what exactly was computed, and is it a benchmark or a useful task?</li>
                    <li><strong>Pin the baseline and assumptions</strong> — which classical algorithm, what hardware, what error and memory assumptions?</li>
                    <li><strong>Check input/output overheads</strong> — data loading, state preparation, readout and error mitigation are often excluded from headline timings.</li>
                    <li><strong>Look for independent attempts</strong> — has any classical response or reproduction appeared? Absence of a reproduction is evidence, not proof.</li>
                    <li><strong>State the falsifier and assign a verdict</strong> — one of: complexity separation, verifiable/computational benchmark advantage, practical advantage, insufficient evidence.</li>
                </ol>
                <p>An honest headline for Quantum Echoes reads: \"verifiable computational advantage on a benchmark observable; no practical advantage yet; molecular demo not beyond classical.\" An honest headline for Sycamore 2019 reads: \"benchmark advantage claim, later contested and narrowed by classical algorithms.\"</p>
            </div>

            <div class="lesson-section">
                <h3>⛔ Common misconception: \"quantum advantage is binary\"</h3>
                <p>It is not. Advantage is always advantage <em>over a specific classical baseline at a specific task under specific assumptions</em>, and the baseline improves over time. Related traps: a bigger qubit count does not mean a better machine (logical vs physical, noise matters); a benchmark win is not a practical win; and \"no classical reproduction yet\" does not prove the problem is classically hard. A falsifiable claim names the experiment and assumptions that would settle it — if a claim can't be falsified, it isn't a scientific claim.</p>
            </div>

            <div class="lesson-section">
                <h3>🚀 Why this matters</h3>
                <p>Quantum headlines drive funding, procurement, hiring, policy and journalism. Auditing a claim takes minutes once you have the ledger and the checklist — and organizations increasingly ask for exactly this skill when evaluating vendors, investments, or internal proposals. It also makes you a better learner: every lesson in this course now gets the same scrutiny.</p>
            </div>
        `,

        concepts: [
            "Advantage Claims Ledger",
            "Verifiable Advantage",
            "Benchmark Claims",
            "Terminology Discipline",
            "Press-Release Autopsy",
            "Falsifiability"
        ],

        quiz: {
            id: "reading_quantum_claims_quiz",
            title: "Reading Quantum Claims Critically Quiz",
            passingScore: 85,
            timeLimit: 480,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "What is the accurate status of Google's 2019 Sycamore random-circuit sampling claim (200 seconds vs an estimated 10,000 years)?",
                    options: [
                        { text: "A real benchmark milestone, but contested — IBM disputed the baseline and later classical algorithms narrowed the gap substantially", isCorrect: true },
                        { text: "A proven practical advantage that still holds against all classical computers", isCorrect: false },
                        { text: "A benchmark that has never been challenged and still shows a 10,000-year classical gap", isCorrect: false },
                        { text: "A demonstrated quantum advantage on a useful industrial problem", isCorrect: false }
                    ],
                    explanation: "Sycamore ran a real random-circuit sampling experiment, but the classical baseline was disputed immediately and improved repeatedly. It remains a benchmark claim in the claims ledger, later largely narrowed by classical algorithms — not a practical advantage.",
                    difficulty: 3,
                    concept: "Benchmark Claims"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "What happened after the Jiuzhang Gaussian boson sampling claims?",
                    options: [
                        { text: "Classical simulation algorithms were published that greatly reduced the claimed computational gap, so the claim is contested in the ledger", isCorrect: true },
                        { text: "No classical algorithm could ever simulate it, and the advantage is permanent", isCorrect: false },
                        { text: "The experiment was shown to run on a classical computer instead of photonic hardware", isCorrect: false },
                        { text: "It immediately produced a commercially useful application in drug discovery", isCorrect: false }
                    ],
                    explanation: "Jiuzhang was an important photonic milestone, but follow-up classical algorithms narrowed the gap substantially. The lesson is that a claims ledger must be dated: statuses change as classical baselines improve.",
                    difficulty: 3,
                    concept: "Benchmark Claims"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "What makes Google's Quantum Echoes (Oct 2025) claim distinctive?",
                    options: [
                        { text: "It measured an OTOC-based expectation value on Willow that is verifiable — repeatable/checkable on any comparable processor — with an estimated ~13,000× classical cost", isCorrect: true },
                        { text: "It was the first demonstration of a working fault-tolerant quantum computer", isCorrect: false },
                        { text: "It showed a practical speed-up on an industrial optimisation problem", isCorrect: false },
                        { text: "It proved quantum computers can break current encryption", isCorrect: false }
                    ],
                    explanation: "Quantum Echoes measured out-of-time-order correlators (OTOCs) on Willow (~2 hours), estimated ~13,000× faster than the classical tensor-network approach, and introduced verifiability: the expectation value can be reproduced on any comparable quantum processor. It is a benchmark/verifiable advantage, not a practical one.",
                    difficulty: 3,
                    concept: "Verifiable Advantage"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "As of late 2026, what is the right ledger entry for Quantum Echoes?",
                    options: [
                        { text: "Standing and verifiable: no published classical reproduction, though the companion molecular demo is not yet beyond classical and 'no reproduction' is not proof of hardness", isCorrect: true },
                        { text: "Refuted: a classical computer reproduced it in seconds", isCorrect: false },
                        { text: "A proven practical advantage in materials science and drug design", isCorrect: false },
                        { text: "Superseded: the companion molecular-structure demo already beats classical methods", isCorrect: false }
                    ],
                    explanation: "Google red-teamed the claim (nine classical algorithms, ~10 person-years), and a Google-affiliated April 2026 preprint argued belief-propagation tensor networks cannot feasibly simulate it. But as of late 2026 there is no published classical reproduction — standing, not proven hard — and the companion molecular-structure demo is explicitly not yet beyond classical.",
                    difficulty: 4,
                    concept: "Advantage Claims Ledger"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "Which pairing of term to meaning is correct, per terminology discipline?",
                    options: [
                        { text: "Verifiable advantage = the result can be independently checked on comparable hardware; utility = the computation goes beyond classical simulation and is actually useful", isCorrect: true },
                        { text: "Supremacy = a permanent law that classical computers can never match; utility = any benchmark win", isCorrect: false },
                        { text: "Advantage = a useful industrial win; utility = a benchmark win", isCorrect: false },
                        { text: "Verifiable advantage = a claim made by a peer-reviewed journal; utility = a quantum processor with more qubits", isCorrect: false }
                    ],
                    explanation: "'Supremacy' was largely retired because it implied beating classical on any task, without a baseline. Advantage is a demonstrated separation on some task; utility means genuinely useful computation; verifiable advantage means the answer can be independently checked.",
                    difficulty: 3,
                    concept: "Terminology Discipline"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "A press release says 'Vendor X's 50-qubit machine is better than Vendor Y's 40-qubit machine.' What is the main problem with the comparison?",
                    options: [
                        { text: "It doesn't say whether the qubits are physical or logical, nor mention error rates, code distance, connectivity or demonstrated operations — so it isn't a comparable spec", isCorrect: true },
                        { text: "More qubits always means better fidelity, so the comparison is valid", isCorrect: false },
                        { text: "Only logical qubits count, and no vendor reports physical qubits", isCorrect: false },
                        { text: "The comparison is invalid only because the vendors use different programming languages", isCorrect: false }
                    ],
                    explanation: "Qubit counts are meaningless without type (physical vs logical), error rates, connectivity and what operations were demonstrated. Terminology discipline means converting claims into common units before comparing them.",
                    difficulty: 3,
                    concept: "Terminology Discipline"
                },
                {
                    id: "q7",
                    type: "multiple-choice",
                    question: "What does the 2026 evidence say about quantum machine learning (QML)?",
                    options: [
                        { text: "Reviews show parity, not reproducible advantage; the most promising direction is learning with quantum data (clear separation at 30–40 noisy qubits), where data acquisition is the bottleneck", isCorrect: true },
                        { text: "QML has already replaced classical deep learning in production", isCorrect: false },
                        { text: "All QML claims have been proven impossible by mathematics", isCorrect: false },
                        { text: "QML advantages on MNIST-scale benchmarks are large, robust and widely reproduced", isCorrect: false }
                    ],
                    explanation: "2026 systematic reviews find hybrid QML matches or only marginally exceeds classical baselines on small benchmarks; there is no reproducible advantage and nothing deployable. Learning with quantum data is the promising direction, with 30–40 noisy qubits showing separation and data acquisition becoming the bottleneck.",
                    difficulty: 3,
                    concept: "Benchmark Claims"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Order the steps of the press-release autopsy method:",
                    options: [
                        { text: "Identify the metric: what was computed, and is it useful or a benchmark?", order: 0 },
                        { text: "Pin the classical baseline and its assumptions", order: 1 },
                        { text: "Check input/output and error-mitigation overheads", order: 2 },
                        { text: "Look for independent reproduction or classical responses", order: 3 },
                        { text: "State the falsifier and assign a verdict", order: 4 }
                    ],
                    explanation: "Metric → baseline and assumptions → overheads excluded from the headline → independent reproduction attempts → falsifier and verdict. Doing it in this order prevents being swayed by a headline number before you know what it was compared against.",
                    difficulty: 3,
                    concept: "Press-Release Autopsy"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Which question best applies the principle of falsifiability to a quantum advantage claim?",
                    options: [
                        { text: "What specific classical experiment or improved algorithm, if demonstrated, would show this claim fails?", isCorrect: true },
                        { text: "Was the result announced at a large press conference?", isCorrect: false },
                        { text: "Was the result published on the cover of a journal?", isCorrect: false },
                        { text: "Does the press release use the word 'supremacy'?", isCorrect: false }
                    ],
                    explanation: "A falsifiable claim names the condition or experiment that would settle it — e.g. a faster classical algorithm for the sampled task. If no possible result could count against it, it is not a scientific claim.",
                    difficulty: 3,
                    concept: "Falsifiability"
                },
                {
                    id: "q10",
                    type: "multi-select",
                    question: "Select all TRUE statements about auditing quantum advantage claims (select all that apply):",
                    options: [
                        { text: "A claims ledger records dated statuses because classical baselines improve over time", isCorrect: true },
                        { text: "'No published classical reproduction yet' is evidence in favor of a claim but not proof of hardness", isCorrect: true },
                        { text: "A verifiable expectation value can be independently checked on any comparable quantum processor", isCorrect: true },
                        { text: "A larger qubit count automatically proves a practical advantage", isCorrect: false },
                        { text: "Quantum advantage is a binary property that, once achieved, never changes", isCorrect: false }
                    ],
                    explanation: "Ledgers are dated, absence of a classical reproduction is not proof, and verifiability means independent checkability. Qubit counts alone say nothing about advantage, and advantage is always relative to a baseline and can be narrowed or erased by classical improvements.",
                    difficulty: 3,
                    concept: "Falsifiability"
                }
            ]
        }
    };

})();
