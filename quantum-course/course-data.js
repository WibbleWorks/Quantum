// Quantum Computing Course Data - From 101 to PhD

const COURSE_DATA = {
    meta: {
        title: "Quantum Computing Mastery",
        description: "A comprehensive interactive course covering quantum computing from basics to PhD-level knowledge",
        version: "1.0.0",
        totalLessons: 0, // Will be calculated
        levels: ["beginner", "intermediate", "advanced", "expert", "phd"]
    },
    
    levels: {
        // LEVEL 1: QUANTUM COMPUTING 101 (Basics)
        beginner: {
            name: "Quantum Computing 101",
            description: "Foundational concepts of quantum mechanics and quantum computing",
            color: "#22c55e",
            icon: "🎓",
            lessons: {
                // Lesson 1: Introduction to Quantum Mechanics
                "quantum_mechanics_intro": {
                    id: "quantum_mechanics_intro",
                    title: "Introduction to Quantum Mechanics",
                    subtitle: "The Fundamental Principles That Power Quantum Computing",
                    level: "beginner",
                    number: 1,
                    estimatedTime: 30,
                    difficulty: 1,
                    prerequisites: [],
                    
                    contentUrl: 'lessons/quantum_mechanics_intro.html',
                    concepts: [
                        "Classical vs Quantum Computing",
                        "Quantum Superposition",
                        "Quantum Entanglement",
                        "Quantum Measurement",
                        "Qubits vs Classical Bits"
                    ],
                    
                    quiz: {
                        id: "quantum_mechanics_intro_quiz",
                        title: "Quantum Mechanics Introduction Quiz",
                        passingScore: 70,
                        timeLimit: 300,
                        
                        questions: [
                            {
                                id: "q1",
                                type: "multiple-choice",
                                question: "What is the main difference between classical bits and qubits?",
                                options: [
                                    { text: "Qubits can only be 0 or 1, just like classical bits", isCorrect: false },
                                    { text: "Qubits can exist in a superposition of 0 and 1 simultaneously", isCorrect: true },
                                    { text: "Qubits are just smaller bits that store more information", isCorrect: false },
                                    { text: "A qubit is in state 0 or 1 — we just don't know which, like a hidden card", isCorrect: false }
                                ],
                                explanation: "Qubits leverage the principle of superposition, allowing them to be in a combination of |0⟩ and |1⟩ states until measured. This is what gives quantum computers their power.",
                                difficulty: 1,
                                concept: "Qubits vs Classical Bits"
                            },
                            {
                                id: "q2",
                                type: "multiple-choice",
                                question: "Which of these is NOT a potential application of quantum computing?",
                                options: [
                                    { text: "Breaking RSA encryption", isCorrect: false },
                                    { text: "Accelerating all classical software uniformly with no algorithm redesign", isCorrect: true },
                                    { text: "Drug discovery through molecular simulation", isCorrect: false },
                                    { text: "Optimizing financial portfolios", isCorrect: false }
                                ],
                                explanation: "Quantum computers are specialized accelerators for specific types of problems. A common misconception is that they uniformly speed up all classical code — in reality each speedup needs a quantum algorithm (e.g. Shor, Grover, simulation) and most everyday software gains nothing.",
                                difficulty: 1,
                                concept: "Classical vs Quantum Computing"
                            },
                            {
                                id: "q3",
                                type: "multiple-choice",
                                question: "What principle allows particles to exist in multiple states at once?",
                                options: [
                                    { text: "Superposition", isCorrect: true },
                                    { text: "Entanglement", isCorrect: false },
                                    { text: "Interference", isCorrect: false },
                                    { text: "Decoherence", isCorrect: false }
                                ],
                                explanation: "Superposition is the quantum mechanical principle that allows a system to be in multiple states simultaneously until measured.",
                                difficulty: 1,
                                concept: "Quantum Superposition"
                            },
                            {
                                id: "q4",
                                type: "multiple-choice",
                                question: "If |α|² + |β|² = 1 for a qubit state α|0⟩ + β|1⟩, what does this represent?",
                                options: [
                                    { text: "The energy of the qubit", isCorrect: false },
                                    { text: "The probability of measuring 0 or 1 must sum to 1", isCorrect: true },
                                    { text: "The speed of quantum computation", isCorrect: false },
                                    { text: "The temperature of the quantum system", isCorrect: false }
                                ],
                                explanation: "This is the normalization condition for quantum states. |α|² gives the probability of measuring |0⟩, and |β|² gives the probability of measuring |1⟩. Together they must sum to 1 (100%).",
                                difficulty: 2,
                                concept: "Quantum Measurement"
                            },
                            {
                                id: "q5",
                                type: "multiple-choice",
                                question: "Entangled particles show correlations regardless of distance. Why can't this be used to send messages faster than light?",
                                options: [
                                    { text: "Because measurement outcomes are random — the correlations only become visible when the two parties compare results over a classical channel (no-communication theorem)", isCorrect: true },
                                    { text: "Because entanglement is only a mathematical coincidence with no observed effect", isCorrect: false },
                                    { text: "Because interference between the two paths cancels any signal before it leaves the source", isCorrect: false },
                                    { text: "Because any signal would have to pass through the barrier by tunnelling, which is too slow", isCorrect: false }
                                ],
                                explanation: "Entanglement gives perfect correlations, not signalling: each individual measurement outcome is random, and the correlation only appears when both parties compare results over a classical channel. The no-communication theorem forbids faster-than-light messaging (see L7).",
                                difficulty: 1,
                                concept: "Quantum Entanglement"
                            },
                            {
                                id: "q6",
                                type: "multi-select",
                                question: "Select all TRUE statements about qubits vs classical bits (select all that apply):",
                                options: [
                                    { text: "Qubit state α|0⟩+β|1⟩ needs |α|²+|β|²=1", isCorrect: true },
                                    { text: "Measuring a qubit yields 0/1 with probabilities |α|²/|β|² and collapses superposition", isCorrect: true },
                                    { text: "A qubit stores two classical bits simultaneously", isCorrect: false },
                                    { text: "Classical bits can be in superposition", isCorrect: false }
                                ],
                                explanation: "Normalization + Born rule + collapse are the trio. Storing two bits is the persistent misconception.",
                                difficulty: 2,
                                concept: "Qubits vs Classical Bits"
                            },
                            {
                                id: "q7",
                                type: "ordering",
                                question: "Arrange measurement of α|0⟩+β|1⟩ in logical order:",
                                options: [
                                    { text: "Collapse to outcome state", order: 2 },
                                    { text: "State has amplitudes α,β with |α|²+|β|²=1", order: 0 },
                                    { text: "Sample 0/1 with probabilities |α|²/|β|²", order: 1 }
                                ],
                                explanation: "Amplitudes, Born sampling, collapse. Collapsing before sampling reverses causality.",
                                difficulty: 2,
                                concept: "Quantum Measurement"
                            },
                            {
                                id: "q8",
                                type: "multiple-choice",
                                question: "Why can't entanglement send messages faster than light?",
                                options: [
                                    { text: "Outcomes are random; Bob's marginal is unchanged by Alice's choice (no-signalling)", isCorrect: true },
                                    { text: "Entanglement is too weak over distance", isCorrect: false },
                                    { text: "It can — teleportation proves FTL signalling", isCorrect: false },
                                    { text: "Light is faster than collapse", isCorrect: false }
                                ],
                                explanation: "Preview of L7: correlations need classical comparison. Randomness blocks signalling.",
                                difficulty: 3,
                                concept: "Quantum Entanglement"
                            },
                            {
                                id: "q9",
                                type: "multiple-choice",
                                question: "What does superposition enable that classical bits lack?",
                                options: [
                                    { text: "Interference across amplitudes, later exploited by algorithms (L8)", isCorrect: true },
                                    { text: "Doubled storage per qubit", isCorrect: false },
                                    { text: "Faster clock speed", isCorrect: false },
                                    { text: "Longer coherence for free", isCorrect: false }
                                ],
                                explanation: "Superposition alone is random sampling; interference is the resource.",
                                difficulty: 2,
                                concept: "Quantum Superposition"
                            },
                            {
                                id: "q10",
                                type: "multiple-choice",
                                question: "Which workload justifies a quantum accelerator over classical?",
                                options: [
                                    { text: "Bottleneck subroutines with quantum algorithms (factoring, search, simulation)", isCorrect: true },
                                    { text: "Any classical program run unchanged on a quantum accelerator", isCorrect: false },
                                    { text: "Rendering film VFX made mostly of simple matrix multiplication", isCorrect: false },
                                    { text: "Database lookups where a classical algorithm is already fast enough", isCorrect: false }
                                ],
                                explanation: "Specialized speedups, not general-purpose replacement — the course thesis from L1 to L26.",
                                difficulty: 1,
                                concept: "Classical vs Quantum Computing"
                            }
                        ]
                    },
                    
                    animation: {
                        type: "bloch-sphere",
                        title: "Classical vs Quantum State Space",
                        description: "Visualize how a classical bit has 2 possible states, while a qubit has infinite possible states on the Bloch sphere.",
                        controls: ["rotate", "toggleSuperposition", "showMeasurement"]
                    }
                },
                
                // Lesson 2: Wave-Particle Duality
                "wave_particle_duality": {
                    id: "wave_particle_duality",
                    title: "Wave-Particle Duality",
                    subtitle: "The Dual Nature of Quantum Objects",
                    level: "beginner",
                    number: 2,
                    estimatedTime: 25,
                    difficulty: 2,
                    prerequisites: ["quantum_mechanics_intro"],
                    
                    contentUrl: 'lessons/wave_particle_duality.html',
                    concepts: [
                        "Wave-Particle Duality",
                        "Double-Slit Experiment",
                        "De Broglie Hypothesis",
                        "Quantum Interference",
                        "Observation Effects"
                    ],
                    
                    quiz: {
                        id: "wave_particle_duality_quiz",
                        title: "Wave-Particle Duality Quiz",
                        passingScore: 70,
                        timeLimit: 240,
                        
                        questions: [
                            {
                                id: "q1",
                                type: "multiple-choice",
                                question: "What happens in the double-slit experiment when you don't observe which slit the particle goes through?",
                                options: [
                                    { text: "You see particles going through one slit or the other", isCorrect: false },
                                    { text: "You get an interference pattern as if the particle went through both slits", isCorrect: true },
                                    { text: "All particles are absorbed by the barrier", isCorrect: false },
                                    { text: "The particles move in straight lines", isCorrect: false }
                                ],
                                explanation: "When not observed, quantum particles exhibit wave-like behavior, creating interference patterns as if each particle went through both slits simultaneously.",
                                difficulty: 2,
                                concept: "Double-Slit Experiment"
                            },
                            {
                                id: "q2",
                                type: "multiple-choice",
                                question: "According to the de Broglie hypothesis, what determines the wavelength of a particle?",
                                options: [
                                    { text: "The particle's mass", isCorrect: false },
                                    { text: "The particle's momentum (mass × velocity)", isCorrect: true },
                                    { text: "The particle's charge", isCorrect: false },
                                    { text: "The particle's temperature", isCorrect: false }
                                ],
                                explanation: "The de Broglie wavelength λ = h/p, where p is the momentum (p = mv for non-relativistic particles). Faster-moving or more massive particles have shorter wavelengths.",
                                difficulty: 2,
                                concept: "De Broglie Hypothesis"
                            },
                            {
                                id: "q3",
                                type: "multiple-choice",
                                question: "What type of interference creates brighter regions in an interference pattern?",
                                options: [
                                    { text: "Destructive interference", isCorrect: false },
                                    { text: "Constructive interference", isCorrect: true },
                                    { text: "Diffraction from the edges of the slits alone", isCorrect: false },
                                    { text: "Collisions between particles in the beam", isCorrect: false }
                                ],
                                explanation: "Constructive interference occurs when wave crests align, causing the amplitudes to add together and creating brighter regions.",
                                difficulty: 1,
                                concept: "Quantum Interference"
                            },
                            {
                                id: "q4",
                                type: "multiple-choice",
                                question: "Why does the interference pattern disappear when you observe which slit the particle goes through?",
                                options: [
                                    { text: "The particles stop moving", isCorrect: false },
                                    { text: "Which-path information — from the detector entangling with the particle — destroys the coherence between the two paths", isCorrect: true },
                                    { text: "The slits close when observed", isCorrect: false },
                                    { text: "The measurement device blocks the particles", isCorrect: false }
                                ],
                                explanation: "Measurement entangles the particle's path with the detector, destroying the coherence between paths — the which-path information (however obtained, even without a human 'looking') removes the interference. This is decoherence via entanglement, not a mysterious 'observer effect'. Note L2 q9 tests the same idea correctly.",
                                difficulty: 3,
                                concept: "Observation Effects"
                            },
                            {
                                id: "q5",
                                type: "multiple-choice",
                                question: "How is quantum interference used in quantum computing?",
                                options: [
                                    { text: "To amplify correct answers and cancel wrong ones", isCorrect: true },
                                    { text: "To increase qubit coherence time by stabilising the device", isCorrect: false },
                                    { text: "To transmit classical data between quantum chips", isCorrect: false },
                                    { text: "To cool the dilution refrigerator below its operating temperature", isCorrect: false }
                                ],
                                explanation: "Quantum algorithms like Grover's search and Shor's factoring use quantum interference to amplify the amplitude of correct solutions while destructively interfering with incorrect ones.",
                                difficulty: 2,
                                concept: "Quantum Interference"
                            }
                            ,
                            {
                                id: "q6",
                                type: "multi-select",
                                question: "Select all TRUE statements about the double-slit (select all that apply):",
                                options: [
                                    { text: "Unobserved: single hits build interference fringes", isCorrect: true },
                                    { text: "Which-path measurement destroys interference", isCorrect: true },
                                    { text: "Each particle secretly goes through one slit when unobserved", isCorrect: false },
                                    { text: "Fringes appear with one particle and no accumulation", isCorrect: false }
                                ],
                                explanation: "Self-interference + measurement back-action. Single hits look random; statistics reveal waves.",
                                difficulty: 3,
                                concept: "Double-Slit Experiment"
                            },
                            {
                                id: "q7",
                                type: "ordering",
                                question: "Arrange the interference logic in order:",
                                options: [
                                    { text: "Fringes emerge from many hits", order: 2 },
                                    { text: "Fire particles one by one, no which-path info", order: 0 },
                                    { text: "Amplitudes via both slits interfere", order: 1 }
                                ],
                                explanation: "Source, superposition, statistics. Which-path info first kills the effect.",
                                difficulty: 2,
                                concept: "Quantum Interference"
                            },
                            {
                                id: "q8",
                                type: "multiple-choice",
                                question: "Electron at 1% c has λ≈0.24 nm. Why does this matter?",
                                options: [
                                    { text: "Matches atomic spacing, so crystals diffract electrons", isCorrect: true },
                                    { text: "Proves electrons are classical balls", isCorrect: false },
                                    { text: "Makes quantum effects visible at baseball scale", isCorrect: false },
                                    { text: "Disproves de Broglie", isCorrect: false }
                                ],
                                explanation: "λ=h/p scaling puts matter waves at atomic scale for electrons, negligible for macro objects.",
                                difficulty: 3,
                                concept: "De Broglie Hypothesis"
                            },
                            {
                                id: "q9",
                                type: "multiple-choice",
                                question: "What kills double-slit interference?",
                                options: [
                                    { text: "Reliable which-path information (measurement entangling path to detector)", isCorrect: true },
                                    { text: "Firing particles slowly, one at a time", isCorrect: false },
                                    { text: "Using electrons instead of photons", isCorrect: false },
                                    { text: "Detecting the particles on the screen after they arrive", isCorrect: false }
                                ],
                                explanation: "Observation effects: path info decoheres superposition.",
                                difficulty: 2,
                                concept: "Observation Effects"
                            },
                            {
                                id: "q10",
                                type: "multiple-choice",
                                question: "How does double-slit connect to Grover (L8)?",
                                options: [
                                    { text: "Both amplify right answers / cancel wrong ones via interference", isCorrect: true },
                                    { text: "Both rely on entangling pairs of qubits rather than single-qubit phases", isCorrect: false },
                                    { text: "They are unrelated: interference is a physics demo, not used in algorithms", isCorrect: false },
                                    { text: "Grover amplifies answers by measurement collapse alone, without interference", isCorrect: false }
                                ],
                                explanation: "Physics preview: algorithm design is engineered interference.",
                                difficulty: 3,
                                concept: "Quantum Interference"
                            }
                        ]
                    },
                    
                    animation: {
                        type: "double-slit",
                        title: "Double-Slit Experiment Simulation",
                        description: "See how particles create interference patterns and how observation affects the outcome.",
                        controls: ["fireParticles", "observeSlit", "showInterference", "reset"]
                    }
                },
                
                // Lesson 3: Superposition and Qubits
                "superposition_qubits": {
                    id: "superposition_qubits",
                    title: "Quantum Superposition and Qubits",
                    subtitle: "The Building Blocks of Quantum Computing",
                    level: "beginner",
                    number: 3,
                    estimatedTime: 35,
                    difficulty: 2,
                    prerequisites: ["quantum_mechanics_intro", "wave_particle_duality"],
                    
                    contentUrl: 'lessons/superposition_qubits.html',
                    concepts: [
                        "Quantum Superposition",
                        "Qubit States",
                        "Bloch Sphere",
                        "Probability Amplitudes",
                        "Measurement Collapse",
                        "Quantum Parallelism"
                    ],
                    
                    quiz: {
                        id: "superposition_qubits_quiz",
                        title: "Superposition and Qubits Quiz",
                        passingScore: 70,
                        timeLimit: 300,
                        
                        questions: [
                            {
                                id: "q1",
                                type: "multiple-choice",
                                question: "What is the key principle that allows qubits to be in multiple states at once?",
                                options: [
                                    { text: "Entanglement", isCorrect: false },
                                    { text: "Superposition", isCorrect: true },
                                    { text: "Interference", isCorrect: false },
                                    { text: "Decoherence", isCorrect: false }
                                ],
                                explanation: "Superposition is the fundamental principle that allows quantum systems to exist in multiple states simultaneously until measured.",
                                difficulty: 1,
                                concept: "Quantum Superposition"
                            },
                            {
                                id: "q2",
                                type: "multiple-choice",
                                question: "For a qubit state |ψ⟩ = α|0⟩ + β|1⟩, what must be true about α and β?",
                                options: [
                                    { text: "α + β = 1", isCorrect: false },
                                    { text: "|α|² + |β|² = 1", isCorrect: true },
                                    { text: "α = β", isCorrect: false },
                                    { text: "α² + β² = 1", isCorrect: false }
                                ],
                                explanation: "The probability amplitudes must satisfy the normalization condition |α|² + |β|² = 1, where |α|² is the probability of measuring |0⟩ and |β|² is the probability of measuring |1⟩.",
                                difficulty: 2,
                                concept: "Probability Amplitudes"
                            },
                            {
                                id: "q3",
                                type: "multiple-choice",
                                question: "On the Bloch sphere, where is the |0⟩ state located?",
                                options: [
                                    { text: "North Pole", isCorrect: true },
                                    { text: "South Pole", isCorrect: false },
                                    { text: "Equator", isCorrect: false },
                                    { text: "Center", isCorrect: false }
                                ],
                                explanation: "On the Bloch sphere, the |0⟩ state is represented at the North Pole, and the |1⟩ state at the South Pole.",
                                difficulty: 1,
                                concept: "Bloch Sphere"
                            },
                            {
                                id: "q4",
                                type: "multiple-choice",
                                question: "If a qubit is in state |ψ⟩ = (1/√2)|0⟩ + (1/√2)|1⟩, what is the probability of measuring |1⟩?",
                                options: [
                                    { text: "25%", isCorrect: false },
                                    { text: "50%", isCorrect: true },
                                    { text: "75%", isCorrect: false },
                                    { text: "100%", isCorrect: false }
                                ],
                                explanation: "The probability of measuring |1⟩ is |β|² = |1/√2|² = (1/√2)(1/√2) = 1/2 = 50%. This is called an equal superposition state.",
                                difficulty: 2,
                                concept: "Probability Amplitudes"
                            },
                            {
                                id: "q5",
                                type: "multiple-choice",
                                question: "What happens to a qubit's state when it is measured?",
                                options: [
                                    { text: "It stays in its superposition state", isCorrect: false },
                                    { text: "It collapses to either |0⟩ or |1⟩ with probabilities |α|² and |β|²", isCorrect: true },
                                    { text: "It becomes entangled with other qubits", isCorrect: false },
                                    { text: "It resets to |0⟩", isCorrect: false }
                                ],
                                explanation: "Measurement causes the wave function to collapse. The qubit randomly assumes one of its basis states (|0⟩ or |1⟩) with probabilities determined by its state before measurement.",
                                difficulty: 2,
                                concept: "Measurement Collapse"
                            },
                            {
                                id: "q6",
                                type: "multiple-choice",
                                question: "How many states can 3 qubits represent simultaneously through superposition?",
                                options: [
                                    { text: "3", isCorrect: false },
                                    { text: "6", isCorrect: false },
                                    { text: "8", isCorrect: true },
                                    { text: "16", isCorrect: false }
                                ],
                                explanation: "With n qubits, a quantum computer can represent 2^n states simultaneously through superposition. For 3 qubits, that's 2^3 = 8 states — a true statement about the Hilbert space, but not a computational advantage by itself (L8).",
                                difficulty: 2,
                                concept: "Quantum Parallelism"
                            }
                            ,
                            {
                                id: "q7",
                                type: "multi-select",
                                question: "Select all TRUE statements about qubit states (select all that apply):",
                                options: [
                                    { text: "|+> = (|0>+|1>)/sqrt2 measures 50/50 in Z but is +1 eigenstate of X", isCorrect: true },
                                    { text: "Relative phase matters: |+> vs |-> interfere oppositely", isCorrect: true },
                                    { text: "Superposition means storing two bits", isCorrect: false },
                                    { text: "Global phase is physically observable", isCorrect: false }
                                ],
                                explanation: "Phase + basis dependence are the exam traps. Global phase is unphysical.",
                                difficulty: 3,
                                concept: "Qubit States"
                            },
                            {
                                id: "q8",
                                type: "ordering",
                                question: "Arrange Bloch mapping in order:",
                                options: [
                                    { text: "Plot (theta,phi) on sphere", order: 2 },
                                    { text: "Write |psi>=cos(theta/2)|0>+e^{iphi}sin(theta/2)|1>", order: 0 },
                                    { text: "Read probabilities |alpha|^2/|beta|^2 + phase phi", order: 1 }
                                ],
                                explanation: "Parametrize, extract Born + phase, visualize. Plotting first skips physics.",
                                difficulty: 3,
                                concept: "Bloch Sphere"
                            },
                            {
                                id: "q9",
                                type: "multiple-choice",
                                question: "H|0> gives?",
                                options: [
                                    { text: "|+> with 50/50 Z statistics and +1 X eigenvalue", isCorrect: true },
                                    { text: "|0>, because H only acts on |1>", isCorrect: false },
                                    { text: "|1>, because H is equivalent to a bit flip", isCorrect: false },
                                    { text: "A classical mixture of |0> and |1> with equal probabilities", isCorrect: false }
                                ],
                                explanation: "Core gate-state link into L4/L6 Bell circuits.",
                                difficulty: 2,
                                concept: "Probability Amplitudes"
                            },
                            {
                                id: "q10",
                                type: "multiple-choice",
                                question: "After measuring |psi>=(sqrt3/2)|0>+(1/2)|1> as 0, what next?",
                                options: [
                                    { text: "State is |0>; repeat gives 0 until further gates", isCorrect: true },
                                    { text: "State returns to |psi>", isCorrect: false },
                                    { text: "State becomes |+> with equal 50/50 amplitudes", isCorrect: false },
                                    { text: "Amplitudes remain unchanged; only our classical knowledge is updated", isCorrect: false }
                                ],
                                explanation: "Collapse is irreversible without new unitaries.",
                                difficulty: 2,
                                concept: "Measurement Collapse"
                            }
                        ]
                    },
                    
                    animation: {
                        type: "bloch-sphere-interactive",
                        title: "Explore the Bloch Sphere",
                        description: "Rotate the Bloch sphere and see how qubit states are represented in 3D space.",
                        controls: ["rotateX", "rotateY", "showState", "animateSuperposition"]
                    }
                }
            }
        },
        
        // LEVEL 2: QUANTUM GATES AND CIRCUITS
        intermediate: {
            name: "Quantum Gates and Circuits",
            description: "Building quantum circuits with gates and understanding quantum operations",
            color: "#3b82f6",
            icon: "🔧",
            lessons: {
                // Lesson 4: Single Qubit Gates
                "single_qubit_gates": {
                    id: "single_qubit_gates",
                    title: "Single Qubit Gates",
                    subtitle: "Manipulating Qubits with Quantum Gates",
                    level: "intermediate",
                    number: 4,
                    estimatedTime: 40,
                    difficulty: 3,
                    prerequisites: ["superposition_qubits"],
                    
                    contentUrl: 'lessons/single_qubit_gates.html',
                    concepts: [
                        "Quantum Gates",
                        "Pauli Gates (X, Y, Z)",
                        "Hadamard Gate",
                        "Phase Gates (S, T)",
                        "General Single-Qubit Gates",
                        "Unitary Operations",
                        "Reversibility"
                    ],
                    
                    quiz: {
                        id: "single_qubit_gates_quiz",
                        title: "Single Qubit Gates Quiz",
                        passingScore: 75,
                        timeLimit: 360,
                        
                        questions: [
                            {
                                id: "q1",
                                type: "multiple-choice",
                                question: "Which property must all quantum gates satisfy?",
                                options: [
                                    { text: "They must be non-reversible", isCorrect: false },
                                    { text: "They must be unitary", isCorrect: true },
                                    { text: "They must only use real numbers", isCorrect: false },
                                    { text: "They must change |0⟩ to |1⟩", isCorrect: false }
                                ],
                                explanation: "Quantum gates must be unitary (UU† = I) to preserve the norm of quantum states and ensure that probabilities sum to 1.",
                                difficulty: 2,
                                concept: "Unitary Operations"
                            },
                            {
                                id: "q2",
                                type: "multiple-choice",
                                question: "What does the X gate do to |0⟩?",
                                options: [
                                    { text: "Leaves it unchanged", isCorrect: false },
                                    { text: "Changes it to |1⟩", isCorrect: true },
                                    { text: "Creates superposition", isCorrect: false },
                                    { text: "Changes it to |+⟩", isCorrect: false }
                                ],
                                explanation: "The Pauli-X gate (also called the bit-flip gate) flips |0⟩ to |1⟩ and |1⟩ to |0⟩, similar to a classical NOT gate.",
                                difficulty: 1,
                                concept: "Pauli Gates (X, Y, Z)"
                            },
                            {
                                id: "q3",
                                type: "multiple-choice",
                                question: "What state does H|0⟩ produce?",
                                options: [
                                    { text: "|0⟩", isCorrect: false },
                                    { text: "|1⟩", isCorrect: false },
                                    { text: "(|0⟩ + |1⟩)/√2", isCorrect: true },
                                    { text: "(|0⟩ - |1⟩)/√2", isCorrect: false }
                                ],
                                explanation: "The Hadamard gate applied to |0⟩ creates the equal superposition state |+⟩ = (|0⟩ + |1⟩)/√2.",
                                difficulty: 2,
                                concept: "Hadamard Gate"
                            },
                            {
                                id: "q4",
                                type: "multiple-choice",
                                question: "What is the inverse of the Hadamard gate?",
                                options: [
                                    { text: "The X gate", isCorrect: false },
                                    { text: "The Hadamard gate itself", isCorrect: true },
                                    { text: "The Z gate", isCorrect: false },
                                    { text: "The S gate", isCorrect: false }
                                ],
                                explanation: "The Hadamard gate is its own inverse: H² = I. Applying H twice returns the original state.",
                                difficulty: 2,
                                concept: "Hadamard Gate"
                            },
                            {
                                id: "q5",
                                type: "multiple-choice",
                                question: "Which gate applies a phase of i to the |1⟩ state?",
                                options: [
                                    { text: "X gate", isCorrect: false },
                                    { text: "Y gate", isCorrect: false },
                                    { text: "S gate", isCorrect: true },
                                    { text: "T gate", isCorrect: false }
                                ],
                                explanation: "The S (phase) gate applies a phase of i to |1⟩: S|1⟩ = i|1⟩, while leaving |0⟩ unchanged.",
                                difficulty: 2,
                                concept: "Phase Gates (S, T)"
                            },
                            {
                                id: "q6",
                                type: "multiple-choice",
                                question: "Why must quantum gates be reversible?",
                                options: [
                                    { text: "Because quantum mechanics requires it", isCorrect: true },
                                    { text: "Because otherwise copying a qubit would violate the no-cloning theorem", isCorrect: false },
                                    { text: "Because classical computers are reversible too, so quantum gates must follow", isCorrect: false },
                                    { text: "Because non-reversible gates would need too many physical qubits to implement", isCorrect: false }
                                ],
                                explanation: "Quantum mechanics requires that the evolution of quantum states be reversible. Reversibility (unitarity) is a defining structural feature of quantum gates — every quantum gate is invertible, which is what makes interference and algorithm design possible.",
                                difficulty: 3,
                                concept: "Reversibility"
                            }
                            ,
                            {
                                id: "q7",
                                type: "multi-select",
                                question: "Select all TRUE statements about single-qubit gates (select all that apply):",
                                options: [
                                    { text: "X flips |0><->|1>; Z flips phase of |1>; H creates superposition", isCorrect: true },
                                    { text: "All single-qubit gates are unitary + reversible", isCorrect: true },
                                    { text: "X creates superposition from basis states", isCorrect: false },
                                    { text: "Measurement is a unitary gate", isCorrect: false }
                                ],
                                explanation: "X vs H confusion and measurement-as-gate are the top L4 errors.",
                                difficulty: 3,
                                concept: "Pauli Gates (X, Y, Z)"
                            },
                            {
                                id: "q8",
                                type: "ordering",
                                question: "Arrange H-X-H on |0> in time order:",
                                options: [
                                    { text: "H again -> |0> (equals Z|0>)", order: 2 },
                                    { text: "H|0> = |+>", order: 0 },
                                    { text: "X|+> = |+> (phase symmetry)", order: 1 }
                                ],
                                explanation: "Trace stepwise; HXH=Z is the identity to memorize into L6/L8.",
                                difficulty: 3,
                                concept: "Hadamard Gate"
                            },
                            {
                                id: "q9",
                                type: "multiple-choice",
                                question: "S and T gates do what?",
                                options: [
                                    { text: "Phase shifts diag(1,i) and diag(1,e^{ipi/4}); T^2=S, S^2=Z", isCorrect: true },
                                    { text: "They rotate the Bloch vector about the X axis, changing bit probabilities", isCorrect: false },
                                    { text: "They create superposition from |0> in a single step like H", isCorrect: false },
                                    { text: "They apply a global phase to both |0> and |1>, which is unobservable", isCorrect: false }
                                ],
                                explanation: "Phase ladder Z-S-T underpins universality with H + CNOT.",
                                difficulty: 3,
                                concept: "Phase Gates (S, T)"
                            },
                            {
                                id: "q10",
                                type: "multiple-choice",
                                question: "Why must gates be unitary?",
                                options: [
                                    { text: "Preserve |alpha|^2+|beta|^2=1 and reversibility; non-unitary would leak/lose probability", isCorrect: true },
                                    { text: "To keep gate counts low so circuits fit inside coherence time", isCorrect: false },
                                    { text: "To make all amplitudes real-valued and easier to simulate", isCorrect: false },
                                    { text: "Because classical gates are unitary too, so quantum gates must match them", isCorrect: false }
                                ],
                                explanation: "Norm + reversibility are quantum postulates. Measurement is the non-unitary exception.",
                                difficulty: 3,
                                concept: "Unitary Operations"
                            }
                        ]
                    },
                    
                    animation: {
                        type: "gate-simulator",
                        title: "Single Qubit Gate Simulator",
                        description: "Apply different gates to a qubit and see how its state changes on the Bloch sphere.",
                        controls: ["selectGate", "applyGate", "showMatrix", "animate"]
                    }
                }
            }
        },
        
        // LEVEL 3: ADVANCED QUANTUM CONCEPTS
        advanced: {
            name: "Advanced Quantum Concepts",
            description: "Multi-qubit systems, entanglement, and quantum algorithms",
            color: "#a855f7",
            icon: "🔬",
            lessons: {}
        },
        
        // LEVEL 4: QUANTUM ALGORITHMS AND PROTOCOLS
        expert: {
            name: "Quantum Algorithms and Protocols",
            description: "Practical quantum algorithms and communication protocols",
            color: "#f97316",
            icon: "🚀",
            lessons: {}
        },
        
        // LEVEL 5: PhD-LEVEL TOPICS
        phd: {
            name: "Research Frontiers",
            description: "Cutting-edge topics in quantum computing research",
            color: "#ef4444",
            icon: "🎓",
            lessons: {}
        }
    }
};

// This will be populated with the full course data
// The file continues with Levels 3, 4, and 5...

// Export the course data
if (typeof module !== 'undefined' && module.exports) {
    module.exports = COURSE_DATA;
}
