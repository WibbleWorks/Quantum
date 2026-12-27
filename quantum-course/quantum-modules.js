// Quantum Computing Course — Phase 3 extension modules (Dec 2026 remediation)
// Registers lessons 27–29 (M1–M3) on COURSE_DATA. Loaded after phase3-curriculum.js.
(function () {
    'use strict';
    if (typeof COURSE_DATA === 'undefined') {
        console.error('ERROR: COURSE_DATA not loaded. Load course-data.js before quantum-modules.js.');
        return;
    }

    // ---- M1 interactive calculator: pure math + DOM handler ----
    function computeMagicBudget(logicalQubits, tPerLogical, yieldPct) {
        var lq = Math.max(0, Number(logicalQubits) || 0);
        var tPer = Math.max(0, Number(tPerLogical) || 0);
        var y = Math.max(0.01, Number(yieldPct) || 0.01) / 100;
        var totalT = lq * tPer;
        var attempts = Math.ceil(totalT / y);
        return {
            totalT: totalT,
            attempts: attempts,
            factorySecondsAt1PerMicrosecond: attempts * 1e-6
        };
    }

    function runMagicBudget() {
        var lqEl = document.getElementById('magicLQ');
        var tEl = document.getElementById('magicT');
        var yEl = document.getElementById('magicYield');
        var out = document.getElementById('magicBudgetResult');
        if (!lqEl || !tEl || !yEl || !out) return;
        var y = Number(yEl.value);
        var r = computeMagicBudget(Number(lqEl.value), Number(tEl.value), y);
        out.textContent = '≈ ' + r.totalT.toLocaleString() + ' T states needed; at ' + y +
            '% cultivation retention that is ≈ ' + r.attempts.toLocaleString() +
            ' attempts (~' + r.factorySecondsAt1PerMicrosecond.toFixed(1) +
            ' factory-seconds if one factory makes one attempt per µs). ' +
            'This is a simplified toy model, not a full resource estimate.';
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
            "Freedman et al.; Bravyi — topological / magic-state background"
        ],

        content: `
            <div class="lesson-section">
                <h3>🔑 What you'll build in this lesson</h3>
                <p>In L11 you learned how quantum error correction (QEC) crosses a threshold and suppresses errors exponentially with code distance. Here you learn what it takes to turn that into a <strong>fault-tolerant machine</strong>: how logical qubits are counted, why non-Clifford gates need <strong>magic states</strong>, how distillation differs from cultivation, what <strong>lattice surgery</strong> and <strong>real-time decoding</strong> must achieve, and how to read a resource estimate like Gidney's 2025 RSA-2048 paper. This is the 2026 sequel to L11 and directly underpins the PQC migration story in L28 and the red-team audit of claims in L29.</p>
            </div>

            <div class="lesson-section">
                <h3>🧱 Logical qubits in practice: what is actually being scaled</h3>
                <p>A <strong>physical qubit</strong> is the noisy hardware qubit; a <strong>logical qubit</strong> is the error-protected qubit encoded across many physical qubits by a code of distance d. Counting logical qubits is only meaningful alongside three things: the code distance d, the logical error rate per QEC cycle, and which logical operations have actually been performed (memory is easier than gates).</p>
                <p>Below threshold, each increase in distance suppresses the logical error rate by a factor Λ &gt; 1. Quantinuum's October 2026 Helios result reported 99.9995% logical fidelity on a distance-7 colour code (≈5 errors per million QEC cycles) with Λ ≈ 12 per distance step. Vendors define logical-qubit counts differently — compare error rates, code distances, cycle times, and demonstrated operations rather than headline counts.</p>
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
                <p>Fault tolerance does not eliminate errors or make qubits "perfect." It <em>suppresses</em> logical errors exponentially below threshold, at large physical overhead, and requires continuous syndrome extraction, real-time decoding, and magic-state supply. Likewise a "logical qubit" is not a slightly better physical qubit — it is an encoded object whose quality depends on code distance, gate operations performed, and the decoder. Always ask: which operations are demonstrated, at what distance, and at what logical error rate?</p>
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
                        { text: "Because logical qubits are purely theoretical and no experiment has ever encoded one", isCorrect: false },
                        { text: "Because a logical qubit always equals exactly 1,000 physical qubits", isCorrect: false },
                        { text: "Because logical qubits are just physical qubits with a marketing label", isCorrect: false }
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
                        { text: "Magic states make superconducting qubits operate at room temperature", isCorrect: false },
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
                        { text: "Cultivation was abandoned in favour of distillation in 2026", isCorrect: false }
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
                        { text: "100% fidelity with 100% retention and no post-selection", isCorrect: false },
                        { text: "50% fidelity with 90% retention on a 100-qubit colour code", isCorrect: false },
                        { text: "It eliminated the need for all non-Clifford gates", isCorrect: false }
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
                        { text: "A technique for building physical qubits into a 3D crystal", isCorrect: false }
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
                        { text: "Superconducting qubits have coherence times of hours, so decoders can take seconds", isCorrect: false },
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
                        { text: "Inject magic states for non-Clifford (T) gates", order: 4 },
                        { text: "Physical qubits below threshold", order: 0 },
                        { text: "Encode into distance-d surface-code patches", order: 1 },
                        { text: "Run repeated syndrome extraction with real-time decoding", order: 2 },
                        { text: "Execute logical gates via lattice surgery", order: 3 },
                        { text: "Measure logical observables for the algorithm output", order: 5 }
                    ],
                    explanation: "Physical qubits below threshold → encoded patches → repeated syndrome cycles and decoding → logical gates via lattice surgery → magic-state injection when non-Clifford gates are needed → logical readout. Every layer must work together; a strong memory alone is not a computer.",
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
                        { text: "About five logical errors per million QEC cycles — strong error suppression — but below-threshold magic-state preparation scaling is still an open engineering milestone", isCorrect: true },
                        { text: "It proves quantum computers are now error-free and need no further engineering", isCorrect: false },
                        { text: "It means 99.9995% of physical qubits never fail at any task", isCorrect: false },
                        { text: "It applies only to classical simulations, not real hardware", isCorrect: false }
                    ],
                    explanation: "99.9995% per syndrome-extraction cycle means roughly 5 uncorrectable logical errors per million cycles, with ~12× suppression per distance step. It is a logical-memory record on real hardware; magic-state production, gates and scaling remain active challenges.",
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
            "NSA CNSA 2.0 requirements",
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
                    <li><strong>CNSA 2.0</strong>: NSA's requirements for national security systems, requiring specific PQC algorithms and timelines, including ML-KEM-1024 and ML-DSA-87, SLH-DSA and stateful hash-based signatures for firmware, with symmetric keys at 256 bits.</li>
                    <li><strong>NIST IR 8547</strong> (Oct 2026): quantum-vulnerable algorithms deprecated after <strong>2030</strong> and disallowed after <strong>2035</strong>.</li>
                    <li><strong>US federal (EO 14412 + OMB M-26-15, June 2026):</strong> high-value systems must support PQC key establishment by <strong>Dec 31, 2030</strong> and PQC digital signatures by <strong>Dec 31, 2031</strong>, with TLS 1.3 required by <strong>Jan 2, 2030</strong>.</li>
                    <li><strong>UK NCSC:</strong> highest-priority migration actions by <strong>Jan 1, 2031</strong>. <strong>Singapore CII:</strong> end-2031.</li>
                </ul>
                <p>Treat these as compliance floorboards, not finish lines: long-lived confidentiality data needs protection sooner.</p>
            </div>

            <div class="lesson-section">
                <h3>🧮 Worked example: Let's compute a Mosca deadline</h3>
                <p>A hospital stores encrypted patient records for <strong>X = 15 years</strong>. Its records and imaging systems will take <strong>Y = 4 years</strong> to migrate to PQC. Current assessments put a CRQC at roughly <strong>Z = 10 years</strong> from today (around 2036).</p>
                <ul>
                    <li>X + Y = 15 + 4 = <strong>19 years</strong>, versus Z = <strong>10 years</strong> → 19 &gt; 10, so the condition is already violated.</li>
                    <li>Latest safe start for <em>new</em> data if migration took 4 years: Z − Y = 10 − 4 = <strong>6 years from now (2032)</strong> — but anything encrypted before migration finishes remains harvestable.</li>
                    <li>With Z = 10, records encrypted today remain sensitive until 2041, but a CRQC may arrive around 2036 — roughly <strong>5 years of exposure</strong> if nothing changes.</li>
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
                <p>PQC migration is one of the largest and most job-rich infrastructure projects of the decade: every bank, hospital, government agency and cloud provider must inventory its cryptography and migrate on deadlines that are now codified in law and standards. Understanding Mosca's theorem, the FIPS algorithms, and the playbook is directly useful in security engineering, compliance, product management, and public policy — and it is the practical answer to the question Shor's algorithm raises in L12.</p>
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
                        { text: "Organizations delay encrypting old backups until quantum computers arrive", isCorrect: false },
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
                        { text: "FIPS 203 = RSA-PQC, FIPS 204 = Kyber, FIPS 205 = Dilithium", isCorrect: false },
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
                        { text: "A cloud provider's post-quantum TLS configuration guide", isCorrect: false }
                    ],
                    explanation: "CNSA 2.0 is the NSA's Commercial National Security Algorithm Suite 2.0 for national security systems, specifying approved PQC algorithms (including ML-KEM-1024, ML-DSA-87, SLH-DSA and stateful hash-based signatures) and transition timelines.",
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
                        { text: "Anthropic announced that RSA-2048 had been factored on classical hardware", isCorrect: false }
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
                        { text: "Deploy hybrid PQC modes in pilots", order: 3 },
                        { text: "Migrate certificates, PKI, firmware and roots of trust", order: 4 },
                        { text: "Monitor standards and re-run inventory", order: 5 }
                    ],
                    explanation: "Inventory → prioritize by lifetime/risk → design agility → pilot hybrid deployment → migrate PKI/certificates/firmware and roots of trust → monitor and refresh. Starting with certificates without an inventory often breaks systems or misses the highest-risk data.",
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

})();
