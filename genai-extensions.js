// Quantum Computing Course - GenAI & Impact Extensions
// ======================================================
// This file extends COURSE_DATA with new modules on GenAI and Quantum Impact
// Include this AFTER course-data.js in your HTML

// Check if COURSE_DATA exists
if (typeof COURSE_DATA === 'undefined') {
    console.error('ERROR: COURSE_DATA not loaded. Please load course-data.js first.');
} else {
    
    // =========================================================================
    // ADD GENAI MODULES TO EXPERT LEVEL
    // =========================================================================
    
    // Lesson 13: Quantum Meets GenAI
    COURSE_DATA.levels.expert.lessons.quantum_genai_intro = {
        id: "quantum_genai_intro",
        title: "Quantum Meets GenAI",
        subtitle: "Bridging Generative AI and Quantum Computing",
        level: "expert",
        number: 13,
        estimatedTime: 45,
        difficulty: 3,
        prerequisites: ["single_qubit_gates"],
        unlocked: false,
        
        content: `
            <div class="lesson-section">
                <h3>🤖+⚛️ The Convergence of Two Revolutions</h3>
                <p>Two of the most transformative technologies of our time are beginning to intersect: <strong>Generative AI</strong> and <strong>Quantum Computing</strong>. This module explores how quantum principles can enhance artificial intelligence, and how AI can help develop quantum systems.</p>
            </div>
            
            <div class="lesson-section">
                <h3>🔗 Key Intersections</h3>
                <ul>
                    <li><strong>Quantum Neural Networks:</strong> Using quantum circuits as neural network layers</li>
                    <li><strong>Quantum-Inspired AI:</strong> Classical algorithms inspired by quantum principles</li>
                    <li><strong>AI for Quantum:</strong> Using AI to design better quantum circuits</li>
                    <li><strong>Hybrid Systems:</strong> Combining quantum and classical AI</li>
                </ul>
            </div>
            
            <div class="lesson-section">
                <h3>💪 Where Quantum Helps AI</h3>
                <table style="width: 100%; border-collapse: collapse; margin: 1rem 0;">
                    <thead><tr style="border-bottom: 2px solid var(--border-color);"><th style="text-align: left; padding: 0.5rem;">AI Task</th><th style="text-align: left; padding: 0.5rem;">Classical</th><th style="text-align: left; padding: 0.5rem;">Quantum Advantage</th></tr></thead>
                    <tbody>
                        <tr style="border-bottom: 1px solid var(--border-color);"><td style="padding: 0.5rem;">Training Large Models</td><td style="padding: 0.5rem;">O(N²)-O(N³)</td><td style="padding: 0.5rem;">O(√N)-O(log N) potential</td></tr>
                        <tr style="border-bottom: 1px solid var(--border-color);"><td style="padding: 0.5rem;">Optimization</td><td style="padding: 0.5rem;">Local minima</td><td style="padding: 0.5rem;">Global optima</td></tr>
                        <tr><td style="padding: 0.5rem;">Molecular Simulation</td><td style="padding: 0.5rem;">Approximate</td><td style="padding: 0.5rem;">Exact quantum simulation</td></tr>
                    </tbody>
                </table>
            </div>
            
            <div class="lesson-section">
                <h3>🚀 Current State & Future Outlook</h3>
                <p><strong>Today:</strong> Early prototypes, hybrid systems, quantum ML frameworks (TFQ, PennyLane, Qiskit ML)</p>
                <p><strong>2026-2030:</strong> Quantum co-processors, first commercial applications</p>
                <p><strong>2030-2035:</strong> Quantum AI as a service, widespread industry adoption</p>
                <p><strong>2035+:</strong> Fully quantum GenAI systems, society transformed</p>
            </div>
            
            <div class="lesson-section">
                <h3>\u26A0\uFE0F Challenges</h3>
                <ul>
                    <li><strong>Hardware:</strong> Too few qubits (50-1000) with high error rates</li>
                    <li><strong>Algorithms:</strong> Many QML algorithms are still theoretical</li>
                    <li><strong>Data Loading:</strong> Quantum RAM bottleneck for large datasets</li>
                    <li><strong>Integration:</strong> Combining quantum and classical systems is complex</li>
                </ul>
            </div>

            <div class="lesson-section">
                <h3>\u26A0\uFE0F Misconceptions you\u2019ll meet</h3>
                <ul>
                    <li><strong>\u201cQuantum ML = exponential speedup for any model.\u201d</strong> Reality: most known quantum ML advantages require sparse / well-conditioned inputs and ignore QRAM/tomography costs (see HHL caveats above).</li>
                    <li><strong>\u201cGenAI + quantum = quantum GPT-5 next year.\u201d</strong> Reality: no fault-tolerant large-scale hardware exists; end-to-end quantum LLM training is not on any published near-term roadmap.</li>
                    <li><strong>\u201cQuantum-inspired = quantum.\u201d</strong> Quantum-inspired = classical tensor-network methods. Useful, but no quantum speedup. Conflating them is a hype tell.</li>
                    <li><strong>\u201cHybrid is a stopgap.\u201d</strong> Hybrid is the actual likely steady state: even fault-tolerant hardware is expected to work as a co-processor with classical accelerators for the foreseeable future.</li>
                </ul>
            </div>
        `,
        
        concepts: ["Quantum GenAI", "Quantum Machine Learning", "Quantum Neural Networks", "Hybrid Quantum-Classical AI"],
        
        quiz: {
            id: "quantum_genai_intro_quiz",
            title: "Quantum Meets GenAI Quiz",
            passingScore: 80,
            timeLimit: 400,
            
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "What is the main benefit of combining quantum computing with GenAI?",
                    options: [
                        { text: "Quantum computers can replace all classical AI", isCorrect: false, feedback: "They complement, not replace." },
                        { text: "Quantum can provide exponential speedup for *specific* AI operations, while classical hardware handles the rest end-to-end", isCorrect: true, feedback: "Correct! Quantum excels at optimization, linear algebra, and sampling subroutines \u2014 not at running whole LLMs." },
                        { text: "GenAI can make quantum computers unnecessary", isCorrect: false, feedback: "They solve different problems." },
                        { text: "It makes AI more expensive and slower", isCorrect: false, feedback: "The goal is to make AI faster." }
                    ],
                    explanation: "Quantum computing provides speedups for *specific* mathematical subroutines (e.g. linear-algebra primitives, sampling, optimisation). It is not a wholesale replacement for classical accelerators. The realistic near-term value is a hybrid pipeline where a quantum co-processor handles the bottleneck subroutine of a larger classical model.",
                    difficulty: 2,
                    concept: "Quantum GenAI"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Which quantum algorithm could, under the right conditions and with caveats, accelerate linear-algebra operations used in LLM training?",
                    options: [
                        { text: "Shor's algorithm", isCorrect: false, feedback: "For integer factoring, not matrix operations." },
                        { text: "Grover's algorithm", isCorrect: false, feedback: "Quadratic speedup for unstructured search, not an exponential matrix speedup." },
                        { text: "HHL algorithm", isCorrect: true, feedback: "Correct - with caveats. HHL solves sparse, well-conditioned linear systems with an exponential runtime advantage *in the matrix dimension*, but state preparation (QRAM) and readout (tomography) costs can erase the practical advantage." },
                        { text: "Deutsch-Jozsa", isCorrect: false, feedback: "For oracle-function classification." }
                    ],
                    explanation: "The HHL algorithm offers an exponential runtime reduction for sparse, well-conditioned linear systems in the matrix-dimension N. However, two major caveats apply to LLM-style workloads: (1) the data-loading (state preparation via QRAM) and result readout via tomography can be exponentially costly, and (2) LLM training matrices are typically dense and ill-conditioned, so the asymptotic advantage rarely translates into a practical end-to-end speedup today. HHL is best treated as a building block whose real-world benefit depends on the full input/output pipeline.",
                    difficulty: 3,
                    concept: "Quantum Algorithms for AI"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "What is the 'QRAM bottleneck' that limits HHL and other quantum linear-algebra algorithms on real data?",
                    options: [
                        { text: "Quantum random access memory (QRAM) is needed to load an N-dimensional classical vector into a quantum state, and the best known QRAM designs are O(N) depth \u2014 erasing any HHL speedup if you restart from classical data", isCorrect: true },
                        { text: "QRAM is just a faster classical RAM with no real cost", isCorrect: false },
                        { text: "QRAM refers to classical cache, not a quantum device", isCorrect: false },
                        { text: "QRAM cannot be built, so HHL is meaningless", isCorrect: false }
                    ],
                    explanation: "HHL assumes the input vector is already a quantum state |b\u27e9. Loading N classical amplitudes into |b\u27e9 needs a QRAM with O(N) depth (best known), so the end-to-end runtime loses the exponential advantage for input-from-classical-data workloads. The speedup is real only when the input vector is already quantum \u2014 e.g. is the output of a prior quantum subroutine \u2014 not when it must be rebuilt from classical data each run.",
                    difficulty: 3,
                    concept: "Quantum Algorithms for AI"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "What is the 'barren plateau' problem in variational quantum circuits / quantum neural networks?",
                    options: [
                        { text: "The cost-function landscape becomes exponentially flat as the number of qubits grows, so gradients vanish and gradient descent stalls", isCorrect: true },
                        { text: "A 'plateau' where hardware noise dominates training and prevents convergence", isCorrect: false },
                        { text: "A region in circuit space where ALL solutions are equally optimal", isCorrect: false },
                        { text: "A classical GPU VRAM shortage, not a quantum phenomenon", isCorrect: false }
                    ],
                    explanation: "For random parameterised circuits, the variance of the gradient shrinks exponentially with qubit count: Var(\u2202C/\u2202\u03b8) \u2248 1/2^n. With n=20+ qubits, gradients are too small for any reasonable shot budget to resolve, so gradient-based optimisation stalls. Mitigations include careful ansatz design (problem-inspired structure), parameter-shift rules with variance reduction, and layer-wise training.",
                    difficulty: 3,
                    concept: "Hybrid Architectures"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "What is the difference between 'quantum-inspired' and 'truly quantum' machine learning?",
                    options: [
                        { text: "Quantum-inspired = classical algorithms (often tensor networks) that borrow quantum-mechanical formalism; truly quantum = algorithms that run on quantum hardware and exploit superposition/entanglement", isCorrect: true },
                        { text: "Quantum-inspired = algorithms inspired by famous quantum researchers; truly quantum = anything with math", isCorrect: false },
                        { text: "There is no difference; the terms are synonyms", isCorrect: false },
                        { text: "Truly quantum ML means ML that runs on a classical GPU but fast", isCorrect: false }
                    ],
                    explanation: "'Quantum-inspired' classical algorithms (e.g. tensor-network methods, simulated bifurcation) use quantum mathematical structures (amplitudes, entanglement, tensor contractions) but run on classical hardware. 'Truly quantum' ML runs on quantum hardware and exploits superposition/entanglement for an actual computational advantage. Conflating the two is a common hype trap \u2014 quantum-inspired algorithms deliver no quantum speedup, only better classical methods.",
                    difficulty: 2,
                    concept: "Quantum GenAI"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "In a hybrid quantum-classical training loop (VQE/VQC), which of these steps runs on the classical processor?",
                    options: [
                        { text: "Computing the gradient of the cost w.r.t. the gate parameters, and updating the parameters with an optimiser", isCorrect: true },
                        { text: "Evaluating the quantum circuit at the current parameters", isCorrect: false },
                        { text: "Measuring circuit outputs on the quantum device", isCorrect: false },
                        { text: "Preparing the entangled ansatz state on the qubits", isCorrect: false }
                    ],
                    explanation: "In a hybrid loop, the quantum device handles circuit execution + measurement (gather expectation values); the classical processor runs the optimiser (gradient computation via parameter-shift or adjoint, parameter update). This loop iterates until the cost converges. Without the classical optimiser the quantum circuit cannot learn \u2014 hence 'hybrid'. Barren plateaus (q4) hurt precisely because the classical optimiser receives vanishing gradients.",
                    difficulty: 2,
                    concept: "Hybrid Architectures"
                }
            ]
        }
    };
    
    // Lesson 14: Advanced Quantum GenAI
    COURSE_DATA.levels.expert.lessons.quantum_genai_advanced = {
        id: "quantum_genai_advanced",
        title: "Advanced Quantum GenAI",
        subtitle: "Quantum Machine Learning Algorithms",
        level: "expert",
        number: 14,
        estimatedTime: 60,
        difficulty: 4,
        prerequisites: ["quantum_genai_intro"],
        unlocked: false,
        
        content: `
            <div class="lesson-section">
                <h3>🎓 Quantum Machine Learning Algorithms</h3>
                <p>Deep dive into specific quantum machine learning algorithms.</p>
            </div>
            
            <div class="lesson-section">
                <h3>🧮 Key Algorithms</h3>
                <ul>
                    <li><strong>Variational Quantum Classifiers (VQC):</strong> Quantum circuits as neural network layers</li>
                    <li><strong>Quantum Support Vector Machines (QSVM):</strong> Quantum kernels for classification</li>
                    <li><strong>Quantum Boltzmann Machines (QBM):</strong> Quantum generative models</li>
                    <li><strong>Quantum GANs (QGAN):</strong> Quantum generator and/or discriminator</li>
                </ul>
            </div>
            
            <div class="lesson-section">
                <h3>🔄 Hybrid Architectures</h3>
                <ul>
                    <li><strong>Quantum Layer:</strong> Quantum circuit as layer in classical neural network</li>
                    <li><strong>Quantum Co-Processor:</strong> Offload specific tasks to quantum</li>
                    <li><strong>Quantum Feature Extraction:</strong> Quantum circuits extract high-dimensional features</li>
                </ul>
            </div>
            
            <div class="lesson-section">
                <h3>\uD83D\uDCBB Frameworks <em>(as of 2026-07; verify before production use)</em></h3>
                <ul>
                    <li><strong>TensorFlow Quantum (TFQ):</strong> Google's framework, quantum circuits as Keras layers (<code>tfq.layers.PQC</code>, <code>tfq.layers.State</code>)</li>
                    <li><strong>PennyLane:</strong> Xanadu's framework, multi-backend (Qiskit, Cirq, Braket, lightning.qubit) with PyTorch / TensorFlow / JAX / autograd interfaces</li>
                    <li><strong>Qiskit Machine Learning:</strong> IBM's <code>qiskit-machine-learning</code> package, provides VQC, QSVM, and other QML building blocks on top of Qiskit</li>
                </ul>
                <p><em>API surfaces change fast \u2014 the descriptions above reflect state as of July 2026. Always check each framework's docs for the current PQC/QNode/primitive API before adapting examples.</em></p>
            </div>

            <div class="lesson-section">
                <h3>\u26A0\uFE0F Errors you\u2019ll hit in hybrid QML</h3>
                <ul>
                    <li><strong>Barren plateaus (L13):</strong> gradients shrink as 1/2^n with qubit count \u2014 monitor <code>np.var(grads)</code> early before wasting GPU hours; pick a structured ansatz, not random layers.</li>
                    <li><strong>Parameter-shift vs finite-difference:</strong> PennyLane/Qiskit give both. Finite-difference is cheaper per call but fails on shot noise; parameter-shift is exact for Pauli generators and shot-noise-aware, so prefer it.</li>
                    <li><strong>Shot noise vs gradient noise:</strong> at low shots, measurement noise drowns gradients. Increase shots cost-effectively by averaging fewer-unbiased gradients rather than many noisy ones.</li>
                    <li><strong>Interface mismatch:</strong> PennyLane's <code>interface='torch'</code>, TFQ's Keras integration, and Qiskit ML all steal the autograd main thread. Pick <em>one</em> ML backend per training run and keep classical + quantum parameters in the same interface.</li>
                </ul>
            </div>
        `,
        
        concepts: ["VQC", "QSVM", "QBM", "QGAN", "Hybrid Quantum-Classical", "TensorFlow Quantum", "PennyLane"],
        
        quiz: {
            id: "quantum_genai_advanced_quiz",
            title: "Advanced Quantum GenAI Quiz",
            passingScore: 85,
            timeLimit: 480,
            
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "What is a parameterized quantum circuit (PQC)?",
                    options: [
                        { text: "A quantum circuit with fixed gates", isCorrect: false },
                        { text: "A quantum circuit with continuously tunable gate angles (\u03b8, \u03c6, \u03bb) that an optimiser updates \u2014 the quantum analogue of neural-network weights", isCorrect: true },
                        { text: "A classical circuit simulating quantum", isCorrect: false },
                        { text: "A type of quantum computer", isCorrect: false }
                    ],
                    explanation: "A PQC has gates parameterised by real numbers (e.g. R_X(\u03b8_1), R_Z(\u03c6_2)) that an optimiser updates to minimise a cost. The parameters are the quantum analogue of neural-network weights. Training a VQC = optimising these parameters via the parameter-shift rule or similar.",
                    difficulty: 3,
                    concept: "VQC"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "A Variational Quantum Classifier (VQC) maps input data into a quantum feature space, then measures a cost. What class of cost is typically minimised?",
                    options: [
                        { text: "An expectation value \u27e8\u03a8(\u03b8)| H |\u03a8(\u03b8)\u27e9 of a problem-Hamiltonian H, where \u03b8 are the trainable circuit parameters", isCorrect: true },
                        { text: "A classical cross-entropy on logs of measured bitstrings only \u2014 no Hamiltonian ever appears", isCorrect: false },
                        { text: "The statevector norm \u27e8\u03a8|\u03a8\u27e9, which is always 1", isCorrect: false },
                        { text: "A constant, since VQCs do not need training", isCorrect: false }
                    ],
                    explanation: "VQC training minimises an expectation value of a cost Hamiltonian H: C(\u03b8) = \u27e8\u03a8(\u03b8)|H|\u03a8(\u03b8)\u27e9. The classical optimiser updates \u03b8 to drive C down \u2014 a hybrid loop. Barren plateaus (L13 q4) hurt here because they make \u2202C/\u2202\u03b8 vanish exponentially.",
                    difficulty: 3,
                    concept: "VQC"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "How does a Quantum Support Vector Machine (QSVM) use quantum hardware?",
                    options: [
                        { text: "It estimates a kernel k(x_i, x_j) = |\u27e8\u03c6(x_i)|\u03c6(x_j)\u27e9| by running the data-encoding circuit on a quantum computer \u2014 the rest (quadratic programming, prediction) is classical", isCorrect: true },
                        { text: "It runs the entire SVM optimisation on a quantum processor", isCorrect: false },
                        { text: "It replaces the SVM with a quantum neural network", isCorrect: false },
                        { text: "It only computes classical dot products faster", isCorrect: false }
                    ],
                    explanation: "QSVM keeps the SVM quadratic program classical; the quantum part computes an expressive kernel k(x_i,x_j) = |\u27e8\u03c6(x_i)|\u03c6(x_j)\u27e9|, often infeasible to compute classically for high-dimensional feature maps. This is the 'quantum kernel' paradigm pivoted by Havlicek et al. (2018).",
                    difficulty: 3,
                    concept: "QSVM"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "A Quantum Boltzmann Machine (QBM) learns a probability distribution P(x) \u221d exp(-E(x)). What does the quantum part model?",
                    options: [
                        { text: "A thermal state of a Hamiltonian H_\u03b8 at temperature T; the model learns H_\u03b8 so that its Gibbs distribution matches the data", isCorrect: true },
                        { text: "A deterministic lookup table of E(x) values", isCorrect: false },
                        { text: "A classical Boltzmann distribution sampled via a classical Gibbs sampler", isCorrect: false },
                        { text: "A neural network with Boltzmann-noise dropout", isCorrect: false }
                    ],
                    explanation: "A QBM represents the model as a thermal/Gibbs state \u03c1 \u221d exp(-H_\u03b8 / T) of a parameterised Hamiltonian H_\u03b8; training adjusts H_\u03b8 so the model distribution matches the data. The quantum advantage comes from preparing \u03c1 natively on hardware (Gibbs state preparation), sidestepping costly classical sampling.",
                    difficulty: 3,
                    concept: "QBM"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "In a Quantum GAN (QGAN), what plays the roles of generator and/or discriminator?",
                    options: [
                        { text: "Either the generator, or the discriminator, or both are parameterised quantum circuits \u2014 the choice defines 'QGAN-G', 'QGAN-D', or fully-quantum variants", isCorrect: true },
                        { text: "Only the discriminator is quantum; the generator is always classical", isCorrect: false },
                        { text: "Only the generator is quantum; the discriminator is always classical", isCorrect: false },
                        { text: "Both generator and discriminator are classical neural networks named after quantum states", isCorrect: false }
                    ],
                    explanation: "QGANs generalise classical GANs by replacing the generator and/or discriminator with PQCs. A 'quantum generator + classical discriminator' (QGAN-G) trains a quantum circuit to match a data distribution; a fully-quantum QGAN trains both adversarially on hardware. The choice depends on the data modality and on available quantum resources.",
                    difficulty: 3,
                    concept: "QGAN"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "Which framework was specifically designed to expose quantum circuits as Keras layers inside classical neural-network models (hybrid QML)?",
                    options: [
                        { text: "TensorFlow Quantum (TFQ) \u2014 integrates Cirq circuits as Keras layers", isCorrect: true },
                        { text: "Qiskit alone, no classical ML integration", isCorrect: false },
                        { text: "PyTorch alone", isCorrect: false },
                        { text: "None exist; hybrid QML is impossible", isCorrect: false }
                    ],
                    explanation: "TensorFlow Quantum (TFQ, Google + University of Waterloo, 2020) integrates Cirq circuits as differentiated layers inside Keras models, exposing backprop through quantum layers. PennyLane also supports hybrid models via its ML interfaces (PyTorch/TensorFlow/JAX); Qiskit ML offers similar but less Keras-native.",
                    difficulty: 2,
                    concept: "TensorFlow Quantum"
                }
            ]
        }
    };
    
    // =========================================================================
    // ADD IMPACT MODULES TO PHD LEVEL
    // =========================================================================
    
    // Lesson 18: Societal Impact
    COURSE_DATA.levels.phd.lessons.quantum_societal_impact = {
        id: "quantum_societal_impact",
        title: "Societal Impact of Quantum Computing",
        subtitle: "Transforming Society and Economy",
        level: "phd",
        number: 18,
        estimatedTime: 75,
        difficulty: 5,
        prerequisites: ["quantum_genai_advanced"],
        unlocked: false,
        
        content: `
            <div class="lesson-section">
                <h3>🌍 The Quantum Revolution's Societal Impact</h3>
                <p>Quantum computing will fundamentally reshape industries, economies, and society. Understanding these impacts is crucial for researchers, policymakers, and business leaders.</p>
            </div>
            
            <div class="lesson-section">
                <h3>\uD83D\uDCB0 Economic Impact <em>(industry projections, not guarantees)</em></h3>
                <p><strong>Market projections</strong> (composite of BCG, McKinsey, Hyperion Research forecasts; ranges deliberately wide because hardware roadmaps are uncertain):</p>
                <ul>
                    <li><strong>2030:</strong> ~$5-10B quantum computing hardware+services market (industry projection)</li>
                    <li><strong>2035:</strong> ~$50-100B quantum computing market (industry projection)</li>
                    <li><strong>2040:</strong> ~$1-2T in quantum<em>enhanced</em> products & services (industry projection; depends on fault-tolerant hardware being available)</li>
                </ul>
                <p><em>Treat these as scenario-planning numbers, not facts: they assume a fault-tolerant device existing by ~2030-2035, which is itself an outstanding engineering bet. They are useful for sizing the opportunity and arguing for investment, not for committing revenue.</em></p>
            </div>
            
            <div class="lesson-section">
                <h3>\uD83C\uDFE2 Industry Transformations <em>(per-sector value-at-stake forecasts; ranges, not point estimates)</em></h3>
                <ul>
                    <li><strong>Pharmaceuticals:</strong> ~$100B+ potential value from drug discovery, protein folding (forecast)</li>
                    <li><strong>Finance:</strong> ~$50-80B from optimisation, risk analysis (forecast)</li>
                    <li><strong>Chemicals:</strong> ~$60-70B from material design, process optimisation (forecast)</li>
                    <li><strong>Logistics:</strong> ~$30-40B from route optimisation, supply chain (forecast)</li>
                </ul>
                <p><em>These per-sector figures are analyst projections, not audited financials; they assume the algorithmic, hardware, and data-loading bottlenecks discussed in L13/L14 are addressed.</em></p>
            </div>
            
            <div class="lesson-section">
                <h3>⚡ Cryptography: Threat & Opportunity</h3>
                <p><strong>Threat:</strong> Shor's algorithm can break RSA, ECC, Diffie-Hellman</p>
                <p><strong>"Harvest Now, Decrypt Later:"</strong> Adversaries collecting encrypted data today to decrypt later</p>
                <p><strong>Opportunity:</strong> Post-quantum cryptography (CRYSTALS-Kyber, CRYSTALS-Dilithium, SPHINCS+)</p>
                <p><strong>Transition Cost:</strong> $10-20B globally over 5-10 years</p>
            </div>
            
            <div class="lesson-section">
                <h3>📅 Timeline of Quantum Impact</h3>
                <ul>
                    <li><strong>2024-2026:</strong> Early adoption, quantum cloud services</li>
                    <li><strong>2026-2030:</strong> Mainstream adoption, 1000+ qubit systems</li>
                    <li><strong>2030-2040:</strong> Quantum transformation, fault-tolerant computers</li>
                    <li><strong>2040+:</strong> Quantum ubiquity, general quantum AI systems</li>
                </ul>
            </div>
            
            <div class="lesson-section">
                <h3>⚖️ Societal Implications</h3>
                <ul>
                    <li><strong>Job Displacement:</strong> Automation of certain work types</li>
                    <li><strong>Job Creation:</strong> New roles in quantum fields</li>
                    <li><strong>Security Concerns:</strong> Encryption breaking, surveillance risks</li>
                    <li><strong>Global Inequality:</strong> Quantum divide between nations</li>
                    <li><strong>Ethical AI:</strong> Bias, explainability, autonomy concerns</li>
                </ul>
            </div>
            
            <div class="lesson-section">
                <h3>🎯 Strategic Recommendations</h3>
                <p><strong>For Companies:</strong> Start quantum readiness, invest in education, partner</p>
                <p><strong>For Governments:</strong> Invest in R&D, develop workforce, regulate responsibly</p>
                <p><strong>For Individuals:</strong> Learn quantum basics, develop skills, prepare for change</p>
            </div>
            
            <div class="lesson-section">
                <h3>🌐 Global Quantum Race</h3>
                <p>Countries investing heavily in quantum computing:</p>
                <ul>
                    <li><strong>US:</strong> $1-2B/year, National Quantum Initiative Act</li>
                    <li><strong>China:</strong> $15B+ (5-year), MEGA Project</li>
                    <li><strong>EU:</strong> €1B+ (10-year), Quantum Flagship</li>
                    <li><strong>UK:</strong> £1B+ (10-year), National Quantum Technologies Programme</li>
                </ul>
            </div>
        `,
        
        concepts: ["Quantum Economic Impact", "Industry Transformation", "Cryptography Impact", "Quantum Timeline", "Societal Implications", "Global Quantum Race"],
        
        quiz: {
            id: "quantum_societal_impact_quiz",
            title: "Societal Impact Quiz",
            passingScore: 90,
            timeLimit: 600,
            
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "According to *industry projections* (BCG, McKinsey) cited in the lesson, which sector is currently forecast to have the largest annual quantum-enabled value by ~2035?",
                    options: [
                        { text: "Pharmaceuticals & Healthcare (~$100B+/yr; drug discovery, protein folding)", isCorrect: true },
                        { text: "Entertainment (gaming, film VFX)", isCorrect: false },
                        { text: "Social media content recommendation", isCorrect: false },
                        { text: "Transportation (autonomous vehicles only)", isCorrect: false }
                    ],
                    explanation: "The lesson cites BCG/McKinsey-style projections placing Pharma at ~$100B/yr by 2035 from quantum-assisted drug discovery and protein folding. Note: these are *projections* \u2014 actual realisation depends on hardware progress, regulatory pathways, and which workflows actually gain a quantum advantage end-to-end. Treat as scenario planning, not fact.",
                    difficulty: 3,
                    concept: "Economic Impact"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "What is 'Harvest Now, Decrypt Later' (HNDL)?",
                    options: [
                        { text: "Adversaries collect and store encrypted traffic today so that future cryptographically-relevant quantum computers can decrypt it later \u2014 a near-term threat to long-lived confidentiality", isCorrect: true },
                        { text: "A farming scheduling algorithm using quantum optimisation", isCorrect: false },
                        { text: "A lossless data-compression scheme proposed by NIST", isCorrect: false },
                        { text: "A method for sharing symmetric keys over an open channel", isCorrect: false }
                    ],
                    explanation: "HNDL is a real, current threat: state-level adversaries are reportedly storing TLS/IPSec sessions now, betting that a cryptographically-relevant quantum computer (CRQC) will eventually break RSA/ECC and expose the stored content. It's the main reason NIST's Post-Quantum Cryptography standardisation (CRYSTALS-Kyber, CRYSTALS-Dilithium, SPHINCS+) is being deployed *now* even though no CRQC exists yet.",
                    difficulty: 3,
                    concept: "Cryptography Impact"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "Which post-quantum cryptographic primitives were NIST standardising as of the lesson's writing to defend against Shor-enabled attackers?",
                    options: [
                        { text: "CRYSTALS-Kyber (KEM), CRYSTALS-Dilithium (signatures), SPHINCS+ (stateless hash-based signatures)", isCorrect: true },
                        { text: "RSA-4096 (just make RSA bigger)", isCorrect: false },
                        { text: "AES-256 alone (sufficient against all quantum attacks)", isCorrect: false },
                        { text: "Triple-DES with quantum random number generation", isCorrect: false }
                    ],
                    explanation: "NIST's Post-Quantum Cryptography standardisation selected lattice-based CRYSTALS-Kyber (key encapsulation) and CRYSTALS-Dilithium (signatures) as primary standards, with SPHINCS+ (stateless hash-based signatures) as a conservative fallback. RSA/ECC cannot be 'made bigger' to resist Shor \u2014 Shor is polynomial in key size. AES-256 is fine for symmetric bulk but does not solve key exchange or signatures.",
                    difficulty: 3,
                    concept: "Cryptography Impact"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "What does the lesson identify as a near-term societal risk from uneven quantum capability between nations?",
                    options: [
                        { text: "A 'quantum divide' \u2014 nations / firms with quantum capability gain economic and security advantages over those without, compounding existing tech disparities", isCorrect: true },
                        { text: "Quantum computers being outlawed by international treaty", isCorrect: false },
                        { text: "Quantum computers being irrelevant to geopolitics", isCorrect: false },
                        { text: "Quantum capability will distribute itself evenly by the free market", isCorrect: false }
                    ],
                    explanation: "The lesson cites the 'global quantum race' \u2014 with US, China, EU, UK each investing multi-billion public programmes \u2014 alongside a 'quantum divide' risk: nations and firms without access to fault-tolerant quantum hardware, post-quantum cryptography, and a quantum-literate workforce may face economic and security disadvantages that compound over time.",
                    difficulty: 3,
                    concept: "Societal Implications"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "A roadmapped transition to post-quantum cryptography (PQC) requires organisations to do what *now*, before a CRQC exists?",
                    options: [
                        { text: "Inventory all crypto-dependent systems, prioritise long-lived-confidentiality data (HNDL exposure), and run PQC-migration pilots on a critical-path system", isCorrect: true },
                        { text: "Wait until a cryptographically-relevant quantum computer is demonstrated, then migrate in the following 6 months", isCorrect: false },
                        { text: "Replace every classical computer with a quantum computer", isCorrect: false },
                        { text: "Outlaw all encryption until the migration is complete", isCorrect: false }
                    ],
                    explanation: "PQC migration is a multi-year programme: cryptographic discovery, vendor coordination, hybrid classic+PQC pilots, format-preservation issues, and crypto-agility. The White House OMB memo + NIST PQC roadmap both recommend starting *now* even though no CRQC exists, because (a) HNDL exposes data already, and (b) waiting until a CRQC is demonstrated gives ~5-10 years less time than the migration actually takes.",
                    difficulty: 4,
                    concept: "Societal Implications"
                }
            ]
        }
    };
    
    // Lesson 19: Economic Impact
    COURSE_DATA.levels.phd.lessons.quantum_economic_impact = {
        id: "quantum_economic_impact",
        title: "Economic Impact of Quantum Technologies",
        subtitle: "Quantifying Value Creation and Market Opportunities",
        level: "phd",
        number: 19,
        estimatedTime: 60,
        difficulty: 4,
        prerequisites: ["quantum_societal_impact"],
        unlocked: false,
        
        content: `
            <div class="lesson-section">
                <h3>💰 Quantifying Quantum's Economic Value</h3>
                <p>Methodologies for estimating quantum computing's economic impact.</p>
            </div>
            
            <div class="lesson-section">
                <h3>📊 Economic Impact Methodologies</h3>
                <ul>
                    <li><strong>Value Chain Analysis:</strong> Cost reduction, revenue growth, productivity gains</li>
                    <li><strong>Total Addressable Market (TAM):</strong> Direct, enabled, enhanced markets</li>
                    <li><strong>ROI Analysis:</strong> Investment vs. returns over time</li>
                </ul>
            </div>
            
            <div class="lesson-section">
                <h3>\uD83C\uDFED Industry-Specific ROI <em>(analyst projections on specific scenarios, not audited figures)</em></h3>
                <p>These come from a small number of vendor / consultancy case studies with strong assumptions (specific portfolios, specific molecules, assumed hardware timeline). Treat as illustrative ranges, not commitments:</p>
                <p><strong>Pharmaceutical:</strong> ~1400% ROI cited (faster drug discovery, higher success rates; projection)</p>
                <p><strong>Finance:</strong> ~2400% annual ROI cited (better portfolio optimisation; projection)</p>
                <p><strong>Chemicals:</strong> ~6900% ROI cited (faster material discovery, better performance; projection)</p>
                <p><em>Any deployment decision should be backed by an in-house pilot that re-derives the ROI for the organisation's own data \u2014 not by parroting these numbers.</em></p>
            </div>
            
            <div class="lesson-section">
                <h3>💼 Market Dynamics</h3>
                <p><strong>Investment Trends:</strong> $5-8B globally (2020-2024), average deal $50-100M</p>
                <p><strong>Business Models:</strong> Quantum Cloud, QaaS, Solutions, Hardware</p>
                <p><strong>Startup Ecosystem:</strong> 200+ quantum startups globally, $5-8B total funding</p>
            </div>
            
            <div class="lesson-section">
                <h3>🎯 Investment Strategies</h3>
                <p><strong>Assess Quantum Relevance:</strong> Determine if quantum provides value</p>
                <p><strong>Identify Use Cases:</strong> Find specific applications</p>
                <p><strong>Evaluate ROI:</strong> Calculate potential returns</p>
                <p><strong>Choose Entry Point:</strong> Build, buy, or partner</p>
            </div>
        `,
        
        concepts: ["Quantum Economic Value", "ROI Analysis", "Market Dynamics", "Business Models", "Investment Strategies"],
        
        quiz: {
            id: "quantum_economic_impact_quiz",
            title: "Economic Impact Quiz",
            passingScore: 90,
            timeLimit: 600,
            
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Which methodology analyses how quantum creates value across the entire value chain \u2014 cost reduction, revenue growth, productivity gains, risk reduction?",
                    options: [
                        { text: "ROI Analysis \u2014 financial return per dollar invested", isCorrect: false },
                        { text: "Value Chain Analysis \u2014 mapping value creation at each stage of the chain", isCorrect: true },
                        { text: "Monte Carlo Simulation \u2014 stochastic sampling of price paths", isCorrect: false },
                        { text: "Direct unit-cost arithmetic \u2014 hardware cost divided by jobs run", isCorrect: false }
                    ],
                    explanation: "Value Chain Analysis estimates economic impact by mapping where quantum creates value *across the chain* (cost reduction, revenue growth, productivity gains, risk reduction), not just at the production step. ROI Analysis computes return-per-dollar but says nothing about where the value arises.",
                    difficulty: 3,
                    concept: "Economic Impact Methodologies"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "If you read a thought-leadership article citing 'a 2400% ROI from quantum portfolio optimisation', what is the most defensible interpretation?",
                    options: [
                        { text: "A vendor/analyst case-study projection on a specific assumed portfolio and cost structure \u2014 not a transferable guarantee and not a basis for budget commitments without an in-house pilot replicating the assumptions", isCorrect: true },
                        { text: "A guaranteed, audited return on every quantum portfolio optimisation deployment", isCorrect: false },
                        { text: "A universally applicable constant: ROI = 2,400% for any quantum finance use case", isCorrect: false },
                        { text: "A misprint; vendor case studies are always wrong", isCorrect: false }
                    ],
                    explanation: "Single-number ROI claims from vendor or analyst case studies are scenario projections, not transferable constants. Honest defense: 'given portfolio X, cost basis Y, and quantum hardware availability at Z date, an internal pilot might improve return by up to ~Q'. Treating such numbers as budgets is the empirical error this lesson warns against.",
                    difficulty: 3,
                    concept: "ROI Analysis"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "The lesson lists Total Addressable Market (TAM) breakdowns as Direct / Enabled / Enhanced. What distinguishes 'Enabled' from 'Enhanced' quantum value?",
                    options: [
                        { text: "Enabled = markets that *become possible* only with a quantum computer (e.g. exact simulation of large molecules); Enhanced = markets where quantum *improves an existing workflow* (e.g. better portfolio optimisation), but a classical baseline already exists", isCorrect: true },
                        { text: "Enabled = classical-only markets that quantum enables through inspiration; Enhanced = markets quantum could replace entirely", isCorrect: false },
                        { text: "They are synonyms; both mean 'made bigger by quantum marketing'", isCorrect: false },
                        { text: "Enabled refers to hardware, Enhanced refers to software", isCorrect: false }
                    ],
                    explanation: "BCG-style TAM split: 'Direct' = quantum hardware + services market itself; 'Enabled' = new capabilities impossible without a quantum computer (e.g. exact 50-qubit chemistry); 'Enhanced' = speed/quality improvements to workflows that already run classically (optimisation, ML). Confusing them inflates projections by counting existing-classical-market size as quantum value.",
                    difficulty: 3,
                    concept: "Economic Impact Methodologies"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Why is summing per-industry value-at-stake projections across pharma + finance + chemicals + logistics a *risk* of double counting when producing a single quantum market total?",
                    options: [
                        { text: "Some workflows sit in multiple sectors and supply the same 'value' to each \u2014 summing per-sector figures counts the same workflow twice", isCorrect: true },
                        { text: "Different industries use different currencies", isCorrect: false },
                        { text: "Quantum computers cannot run for more than one industry at a time", isCorrect: false },
                        { text: "Sector figures cannot be expressed in dollars", isCorrect: false }
                    ],
                    explanation: "Cross-sector value-at-stake projections often overlap (a molecular-simulation workflow counted under 'chemicals' might also be counted under 'pharma'; a portfolio optimisation workflow counted under 'finance' might also be counted under 'insurance'). Aggregating without de-duplication inflates the headline. Honest analysts rectify overlap; marketing decks frequently do not.",
                    difficulty: 4,
                    concept: "Market Dynamics"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "For an organisation assessing 'quantum readiness', the lesson recommends a sequence. Which is the right first step?",
                    options: [
                        { text: "Assess Quantum Relevance: inventory workloads against criteria (structured optimisation, simulation of quantum systems, large linear-algebra) to determine if quantum could provide value *at all* for this organisation", isCorrect: true },
                        { text: "Buy a quantum computer immediately, then assess relevance", isCorrect: false },
                        { text: "Train every employee on quantum mechanics before looking at workflows", isCorrect: false },
                        { text: "Wait for fault-tolerant hardware to exist, then start", isCorrect: false }
                    ],
                    explanation: "The lesson's investment-strategy ladder opens with Assess Quantum Relevance: filter workloads against the small set where quantum is plausibly valuable (structured combinatorial optimisation, quantum simulation, large sparse linear systems, sampling). Most enterprise workloads will not benefit from quantum; identifying the small subset that might is the cheap and correct first step.",
                    difficulty: 3,
                    concept: "Investment Strategies"
                }
            ]
        }
    };
    
    // =========================================================================
    // UPDATE LEVEL DESCRIPTIONS
    // =========================================================================
    COURSE_DATA.levels.expert.description = "Practical quantum algorithms, communication protocols, and GenAI integration";
    COURSE_DATA.levels.phd.description = "Cutting-edge topics including societal impact, economic analysis, and quantum research frontiers";
    
    // =========================================================================
    // LOG SUCCESS
    // =========================================================================
    console.log('✅ SUCCESS: GenAI & Quantum Impact modules added!');
    console.log('   📚 Expert Level (Level 4):');
    console.log('      - Lesson 13: Quantum Meets GenAI');
    console.log('      - Lesson 14: Advanced Quantum GenAI');
    console.log('   🎓 PhD Level (Level 5):');
    console.log('      - Lesson 18: Societal Impact of Quantum Computing');
    console.log('      - Lesson 19: Economic Impact of Quantum Technologies');
    console.log('');
    console.log('🚀 To use: Include this file AFTER course-data.js in your HTML');
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = COURSE_DATA;
}
