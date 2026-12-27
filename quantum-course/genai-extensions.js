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
        lastReviewed: "2026-09",
        sources: ["Nielsen & Chuang Ch.1-2 (framework)", "Qiskit Machine Learning docs (hybrid loops)", "HHL original paper caveats (Aaronson reading guide)"],
        unlocked: false,
        
        contentUrl: 'lessons/quantum_genai_intro.html',
        concepts: ["Quantum GenAI", "Quantum Machine Learning", "Quantum Neural Networks", "Hybrid Quantum-Classical AI", "Hybrid Architectures", "Quantum Algorithms for AI"],
        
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
                        { text: "Quantum processors run an entire LLM end-to-end with no classical hardware or data movement", isCorrect: false, feedback: "Realistic systems are hybrid — quantum handles a bottleneck subroutine, classical handles data, control, and I/O." }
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
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about hybrid quantum-classical pipelines (select all that apply):",
                    options: [
                        { text: "Quantum handles bottleneck subroutines (optimization, linear algebra, sampling)", isCorrect: true },
                        { text: "Classical handles data, control, I/O and optimization loop", isCorrect: true },
                        { text: "Quantum replaces all classical AI hardware end-to-end", isCorrect: false },
                        { text: "Hybrid loops need no QRAM/readout analysis", isCorrect: false }
                    ],
                    explanation: "Complement, not replacement. End-to-end costs include loading and readout.",
                    difficulty: 3,
                    concept: "Hybrid Quantum-Classical AI"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange a hybrid VQC training step in order:",
                    options: [
                        { text: "Classical optimizer updates parameters", order: 2 },
                        { text: "Run parameterized circuit on quantum device", order: 0 },
                        { text: "Estimate cost from measurement shots", order: 1 }
                    ],
                    explanation: "Execute, estimate, update. Updating before measuring has no signal.",
                    difficulty: 2,
                    concept: "Hybrid Quantum-Classical AI"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "What is a quantum neural network (QNN) layer in practice?",
                    options: [
                        { text: "Parameterized gates + entanglement + measurement, trained via parameter-shift gradients in a hybrid loop", isCorrect: true },
                        { text: "A classical perceptron with quantum branding", isCorrect: false },
                        { text: "A circuit with no parameters", isCorrect: false },
                        { text: "A device that trains without measurements", isCorrect: false }
                    ],
                    explanation: "QNN = PQC ansatz + observable cost + classical optimizer. No measurement, no learning signal.",
                    difficulty: 3,
                    concept: "Quantum Neural Networks"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "When does combining quantum with GenAI help?",
                    options: [
                        { text: "Bottleneck subroutines with proven speedups under stated assumptions (sparse/well-conditioned, oracle access)", isCorrect: true },
                        { text: "All LLM training runs uniformly", isCorrect: false },
                        { text: "Inference with no data loading", isCorrect: false },
                        { text: "Never — quantum never helps AI", isCorrect: false }
                    ],
                    explanation: "Specific subroutines, not wholesale replacement. Check assumptions before claiming speedup.",
                    difficulty: 3,
                    concept: "Quantum Machine Learning"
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
        lastReviewed: "2026-09",
        sources: ["Schuld & Petruccione Supervised Learning with Quantum Computers", "PennyLane QML demos (barren plateaus)", "Qiskit Machine Learning 2026 docs"],
        unlocked: false,
        
        contentUrl: 'lessons/quantum_genai_advanced.html',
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
                    explanation: "TensorFlow Quantum (TFQ, Google + University of Waterloo, 2020) integrates Cirq circuits as differentiated layers inside Keras models, but is now community-maintained legacy (Keras-2-locked, not an officially supported Google product). PennyLane supports hybrid models via PyTorch/JAX/autograd interfaces (TensorFlow interface deprecated v0.43, dropped v0.44 in Jan 2026); Qiskit ML offers similar but less Keras-native.",
                    difficulty: 2,
                    concept: "TensorFlow Quantum"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about VQC/QSVM/QBM/QGAN coverage (select all that apply):",
                    options: [
                        { text: "VQC: PQC + observable cost + classical optimizer", isCorrect: true },
                        { text: "QSVM: quantum kernel + classical SVM", isCorrect: true },
                        { text: "QGAN trains without any measurements", isCorrect: false },
                        { text: "QBM requires no sampling", isCorrect: false }
                    ],
                    explanation: "All four need measurement/sampling + classical outer loop. No-measurement training is impossible.",
                    difficulty: 3,
                    concept: "VQC"
                },
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange QSVM training in order:",
                    options: [
                        { text: "Classical SVM on kernel matrix", order: 2 },
                        { text: "Choose feature map |phi(x)>", order: 0 },
                        { text: "Estimate overlaps K(x,x') on quantum device", order: 1 }
                    ],
                    explanation: "Map, overlap, SVM. SVM before overlaps has no kernel.",
                    difficulty: 3,
                    concept: "QSVM"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "What distinguishes QBM from classical BM?",
                    options: [
                        { text: "Quantum sampling of Gibbs-like distributions via transverse-field Hamiltonians; training still needs gradient estimation", isCorrect: true },
                        { text: "QBM needs no data", isCorrect: false },
                        { text: "QBM is always faster", isCorrect: false },
                        { text: "QBM uses no parameters", isCorrect: false }
                    ],
                    explanation: "Quantum proposal distribution, classical learning rule. Speedup depends on mixing advantages, not guaranteed.",
                    difficulty: 4,
                    concept: "QBM"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "What versioning discipline do framework lists need?",
                    options: [
                        { text: "As-of dates + API pins (TFQ/PennyLane/Qiskit ML change fast); re-verify quarterly", isCorrect: true },
                        { text: "No versions needed; APIs are stable forever", isCorrect: false },
                        { text: "Only major versions matter", isCorrect: false },
                        { text: "Version info confuses learners", isCorrect: false }
                    ],
                    explanation: "QML APIs churn. Undated instructions rot within months.",
                    difficulty: 2,
                    concept: "PennyLane"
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
        lastReviewed: "2026-09",
        sources: ["NIST PQC standards (Kyber/Dilithium/SPHINCS+)", "National quantum strategies (US/EU/UK/CN overviews)"],
        unlocked: false,
        
        contentUrl: 'lessons/quantum_societal_impact.html',
        concepts: ["Quantum Economic Impact", "Economic Impact", "Industry Transformation", "Cryptography Impact", "Quantum Timeline", "Societal Implications", "Global Quantum Race"],
        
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
                        { text: "A NIST hash-based signature scheme (like SPHINCS+) used to replace RSA signatures", isCorrect: false },
                        { text: "A lossless data-compression scheme proposed by NIST", isCorrect: false },
                        { text: "A method for sharing symmetric keys over an open channel", isCorrect: false }
                    ],
                    explanation: "HNDL is a real, current threat: state-level adversaries are reportedly storing TLS/IPSec sessions now, betting that a cryptographically-relevant quantum computer (CRQC) will eventually break RSA/ECC and expose the stored content. It's the main reason NIST's Post-Quantum Cryptography standards (ML-KEM / FIPS 203, ML-DSA / FIPS 204, SLH-DSA / FIPS 205 — standardized Aug 2024; HQC selected 2025 as backup KEM) are being deployed *now* even though no CRQC exists yet.",
                    difficulty: 3,
                    concept: "Cryptography Impact"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "Which post-quantum cryptographic primitives are NIST standards to defend against Shor-enabled attackers?",
                    options: [
                        { text: "ML-KEM / FIPS 203 (formerly CRYSTALS-Kyber, KEM), ML-DSA / FIPS 204 (formerly CRYSTALS-Dilithium, signatures), SLH-DSA / FIPS 205 (formerly SPHINCS+, stateless hash-based signatures)", isCorrect: true },
                        { text: "RSA-4096 (just make RSA bigger)", isCorrect: false },
                        { text: "AES-256 alone (sufficient against all quantum attacks)", isCorrect: false },
                        { text: "Triple-DES with quantum random number generation", isCorrect: false }
                    ],
                    explanation: "NIST's Post-Quantum Cryptography standardisation selected lattice-based CRYSTALS-Kyber and CRYSTALS-Dilithium as primary standards, with SPHINCS+ as a conservative fallback. These became final standards in August 2024 as FIPS 203 (ML-KEM), FIPS 204 (ML-DSA) and FIPS 205 (SLH-DSA); HQC was selected in 2025 as a backup KEM. RSA/ECC cannot be 'made bigger' to resist Shor \u2014 Shor is polynomial in key size. AES-256 is fine for symmetric bulk but does not solve key exchange or signatures.",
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
                },
                {
                    id: "q6",
                    type: "multi-select",
                    question: "Select all TRUE statements about HNDL and PQC migration (select all that apply):",
                    options: [
                        { text: "Adversaries may store encrypted traffic now for later CRQC decryption", isCorrect: true },
                        { text: "Migration takes years, so deployment starts before CRQC exists", isCorrect: true },
                        { text: "HNDL affects only symmetric AES with 256-bit keys", isCorrect: false },
                        { text: "PQC migration can wait until CRQC is announced", isCorrect: false }
                    ],
                    explanation: "Long-lived RSA/ECC confidentiality is at risk now. AES-256 is less affected; waiting is the failure mode.",
                    difficulty: 3,
                    concept: "Cryptography Impact"
                },
                {
                    id: "q7",
                    type: "ordering",
                    question: "Arrange PQC migration in order:",
                    options: [
                        { text: "Deploy hybrid classical+PQC, then deprecate legacy", order: 2 },
                        { text: "Inventory RSA/ECC usage + data lifetimes", order: 0 },
                        { text: "Pilot Kyber/Dilithium in TLS/VPN stacks", order: 1 }
                    ],
                    explanation: "Inventory, pilot, migrate. Deploying before inventory misses shadow crypto.",
                    difficulty: 3,
                    concept: "Quantum Timeline"
                },
                {
                    id: "q8",
                    type: "multiple-choice",
                    question: "What is the quantum divide?",
                    options: [
                        { text: "Uneven capability concentration compounding economic/security gaps absent access + workforce + PQC", isCorrect: true },
                        { text: "A treaty banning quantum computers", isCorrect: false },
                        { text: "Quantum irrelevance to geopolitics", isCorrect: false },
                        { text: "Automatic even distribution via markets", isCorrect: false }
                    ],
                    explanation: "Access, talent, and standards concentrate. Policy response is workforce + infrastructure + PQC readiness.",
                    difficulty: 3,
                    concept: "Global Quantum Race"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Which NIST PQC picks map to KEM vs signatures?",
                    options: [
                        { text: "Kyber = KEM; Dilithium/SPHINCS+ = signatures", isCorrect: true },
                        { text: "Dilithium = KEM; Kyber = signatures", isCorrect: false },
                        { text: "SPHINCS+ = KEM only", isCorrect: false },
                        { text: "RSA-4096 = PQC KEM", isCorrect: false }
                    ],
                    explanation: "Kyber (ML-KEM) encapsulates keys; Dilithium (ML-DSA) + SPHINCS+ sign. RSA cannot be sized past Shor.",
                    difficulty: 3,
                    concept: "Cryptography Impact"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "What methodology question should you ask of any quantum-societal projection?",
                    options: [
                        { text: "What value-chain scope, time horizon, and hardware assumptions produce this number?", isCorrect: true },
                        { text: "What is the exact ROI percentage to memorize?", isCorrect: false },
                        { text: "Which vendor logo appears?", isCorrect: false },
                        { text: "Is the number large?", isCorrect: false }
                    ],
                    explanation: "Method over memorization. Scope + horizon + assumptions determine whether a projection informs decisions.",
                    difficulty: 3,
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
        lastReviewed: "2026-09",
        sources: ["BCG quantum value estimates (projection)", "McKinsey quantum outlook (projection)"],
        unlocked: false,
        
        contentUrl: 'lessons/quantum_economic_impact.html',
        concepts: ["Quantum Economic Value", "ROI Analysis", "Market Dynamics", "Business Models", "Investment Strategies", "Economic Impact Methodologies"],
        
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
                },
                {
                    id: "q6",
                    type: "multi-select",
                    question: "Select all TRUE statements about reading quantum market projections (select all that apply):",
                    options: [
                        { text: "Value-enabled ≠ revenue; scope + horizon + hardware assumptions drive the number", isCorrect: true },
                        { text: "BCG/McKinsey figures are scenarios, not audited financials", isCorrect: true },
                        { text: "A single ROI % (e.g. 2400%) is a fact to memorize", isCorrect: false },
                        { text: "Projections need no source or date", isCorrect: false }
                    ],
                    explanation: "Method over memorization. Cite source + date + scope or do not cite.",
                    difficulty: 3,
                    concept: "ROI Analysis"
                },
                {
                    id: "q7",
                    type: "ordering",
                    question: "Arrange investment diligence in order:",
                    options: [
                        { text: "Size value-chain + technical de-risking milestones", order: 2 },
                        { text: "Map use case to quantum primitive (optimization, simulation, linear algebra)", order: 0 },
                        { text: "Check fault-tolerance + I/O overheads end-to-end", order: 1 }
                    ],
                    explanation: "Primitive fit, overheads, then sizing. Sizing before fit is hype.",
                    difficulty: 3,
                    concept: "Investment Strategies"
                },
                {
                    id: "q8",
                    type: "multiple-choice",
                    question: "What business-model question matters most for quantum cloud offerings?",
                    options: [
                        { text: "Which bottleneck subroutine justifies premium access vs best classical pipeline at same scale?", isCorrect: true },
                        { text: "How many qubits are advertised?", isCorrect: false },
                        { text: "What is the vendor logo?", isCorrect: false },
                        { text: "Is the demo video impressive?", isCorrect: false }
                    ],
                    explanation: "Willingness to pay tracks end-to-end advantage on a workload, not qubit counts.",
                    difficulty: 3,
                    concept: "Business Models"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Why mark every L19 number as industry projection?",
                    options: [
                        { text: "Realization depends on hardware, regulation, and adoption that have not happened", isCorrect: true },
                        { text: "Numbers are always wrong", isCorrect: false },
                        { text: "Projections are peer-reviewed facts", isCorrect: false },
                        { text: "Dates do not matter", isCorrect: false }
                    ],
                    explanation: "Snapshot, not constant. Last-verified dates let maintainers refresh.",
                    difficulty: 2,
                    concept: "Market Dynamics"
                },
                {
                    id: "q10",
                    type: "multi-select",
                    question: "Select all defensible uses of a 2035 value estimate (select all that apply):",
                    options: [
                        { text: "Scenario planning across value chain", isCorrect: true },
                        { text: "Workforce + PQC readiness prioritization", isCorrect: true },
                        { text: "Grading learners on exact billions", isCorrect: false },
                        { text: "Guaranteeing investor returns", isCorrect: false }
                    ],
                    explanation: "Projections guide preparation, not promises. Quiz grades method (L19 q10), not memorized billions.",
                    difficulty: 3,
                    concept: "Quantum Economic Value"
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
