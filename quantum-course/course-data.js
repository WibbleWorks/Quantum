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
                    
                    content: `
                        <div class="lesson-section">
                            <h3>🌟 Welcome to Quantum Computing!</h3>
                            <p>Quantum computing represents a revolutionary approach to computation that harnesses the principles of quantum mechanics. Unlike classical computers that use bits (0s and 1s), quantum computers use <strong>quantum bits</strong> or <strong>qubits</strong> that can exist in multiple states simultaneously.</p>
                            <p>This course will take you from absolute beginner to PhD-level understanding, with interactive animations, quizzes, and adaptive learning to ensure you master each concept before moving forward.</p>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>🔬 The Quantum Revolution</h3>
                            <p>Classical physics describes the world we see around us - objects with definite positions, velocities, and states. But at the atomic and subatomic scale, the rules change dramatically.</p>
                            <p><strong>Key insights:</strong></p>
                            <ul>
                                <li><strong>Particles can exist in multiple states at once</strong> (superposition)</li>
                                <li><strong>Particles can be instantaneously connected</strong> regardless of distance (entanglement)</li>
                                <li><strong>Observation affects the system</strong> being observed (measurement problem)</li>
                                <li><strong>Information has physical limits</strong> (quantum information theory)</li>
                            </ul>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>🌌 Why Quantum Computing Matters</h3>
                            <p>Quantum computers have the potential to solve certain types of problems that are intractable for classical computers:</p>
                            <ul>
                                <li><strong>Cryptography:</strong> Breaking RSA encryption (Shor's algorithm)</li>
                                <li><strong>Optimization:</strong> Solving complex logistical problems</li>
                                <li><strong>Drug Discovery:</strong> Simulating molecular interactions</li>
                                <li><strong>Machine Learning:</strong> Accelerating AI training</li>
                                <li><strong>Material Science:</strong> Designing new materials</li>
                                <li><strong>Financial Modeling:</strong> Portfolio optimization</li>
                            </ul>
                            <p>However, quantum computers won't replace classical computers - they'll work alongside them as specialized accelerators for specific tasks.</p>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>📊 Classical vs Quantum Bits</h3>
                            <div class="math-display">
                                <p><strong>Classical Bit:</strong> |0⟩ or |1⟩</p>
                                <p><strong>Quantum Bit (Qubit):</strong> α|0⟩ + β|1⟩</p>
                                <p>where |α|<sup>2</sup> + |β|<sup>2</sup> = 1</p>
                            </div>
                            <p>A classical bit is like a light switch - it's either ON (1) or OFF (0). A qubit is like a spinning coin - it can be in a combination of heads and tails until you look at it.</p>
                        </div>
                    `,
                    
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
                        passingScore: 80,
                        timeLimit: 300,
                        
                        questions: [
                            {
                                id: "q1",
                                type: "multiple-choice",
                                question: "What is the main difference between classical bits and qubits?",
                                options: [
                                    { text: "Qubits can only be 0 or 1, just like classical bits", isCorrect: false },
                                    { text: "Qubits can exist in a superposition of 0 and 1 simultaneously", isCorrect: true },
                                    { text: "Classical bits are faster than qubits", isCorrect: false },
                                    { text: "Qubits are larger than classical bits", isCorrect: false }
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
                                    { text: "Running Microsoft Word", isCorrect: true },
                                    { text: "Drug discovery through molecular simulation", isCorrect: false },
                                    { text: "Optimizing financial portfolios", isCorrect: false }
                                ],
                                explanation: "Quantum computers are specialized accelerators for specific types of problems. General computing tasks like running office software are better suited to classical computers.",
                                difficulty: 1,
                                concept: "Why Quantum Computing Matters"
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
                                question: "Which principle allows two particles to be instantaneously connected regardless of distance?",
                                options: [
                                    { text: "Superposition", isCorrect: false },
                                    { text: "Entanglement", isCorrect: true },
                                    { text: "Interference", isCorrect: false },
                                    { text: "Tunneling", isCorrect: false }
                                ],
                                explanation: "Quantum entanglement is the phenomenon where two or more particles become correlated in such a way that the state of one particle instantaneously affects the state of the other, no matter how far apart they are.",
                                difficulty: 1,
                                concept: "Quantum Entanglement"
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
                    
                    content: `
                        <div class="lesson-section">
                            <h3>🌊 The Double-Slit Experiment</h3>
                            <p>One of the most famous experiments in physics demonstrates the wave-particle duality of quantum objects. When particles like electrons or photons are fired at a barrier with two slits:</p>
                            <ul>
                                <li>If you don't observe which slit the particle goes through, you get an <strong>interference pattern</strong> (wave behavior)</li>
                                <li>If you measure which slit the particle goes through, the interference pattern <strong>disappears</strong> (particle behavior)</li>
                            </ul>
                            <p>This experiment shows that quantum objects exhibit both wave-like and particle-like properties, and that <strong>observation affects the outcome</strong>.</p>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>🎯 De Broglie Hypothesis</h3>
                            <div class="math-display">
                                <p>λ = h / p</p>
                                <p><strong>Where:</strong></p>
                                <p>λ = wavelength</p>
                                <p>h = Planck's constant (6.626 × 10<sup>-34</sup> J·s)</p>
                                <p>p = momentum</p>
                            </div>
                            <p>Louis de Broglie proposed that all matter exhibits wave-like properties. Even objects as large as baseballs have a wavelength, but it's so small that we don't notice it in everyday life.</p>
                            <p><strong>Example:</strong> An electron moving at 1% the speed of light has a wavelength of about 0.24 nanometers - comparable to the spacing between atoms in a crystal.</p>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>🌈 Interference Patterns</h3>
                            <p>When waves overlap, they can interfere with each other:</p>
                            <ul>
                                <li><strong>Constructive interference:</strong> Waves add together, creating brighter regions</li>
                                <li><strong>Destructive interference:</strong> Waves cancel each other out, creating darker regions</li>
                            </ul>
                            <p>In the double-slit experiment, each particle appears to interfere with <strong>itself</strong>, as if it goes through both slits simultaneously. This is a direct consequence of superposition.</p>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>💡 Applications in Quantum Computing</h3>
                            <p>The wave nature of quantum objects is crucial for quantum computing:</p>
                            <ul>
                                <li><strong>Quantum gates</strong> manipulate the wave-like properties of qubits</li>
                                <li><strong>Quantum interference</strong> is used to amplify correct answers and cancel out wrong ones in quantum algorithms</li>
                                <li><strong>Quantum parallelism</strong> allows a quantum computer to explore many possibilities simultaneously</li>
                            </ul>
                        </div>
                    `,
                    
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
                        passingScore: 80,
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
                                    { text: "Quantum interference", isCorrect: false },
                                    { text: "Wave interference", isCorrect: false }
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
                                    { text: "The observation forces the particle to 'choose' a specific path", isCorrect: true },
                                    { text: "The slits close when observed", isCorrect: false },
                                    { text: "The measurement device blocks the particles", isCorrect: false }
                                ],
                                explanation: "This is known as the 'observer effect' or 'measurement problem'. The act of measurement collapses the wave function, forcing the particle to take a definite path and lose its wave-like properties.",
                                difficulty: 3,
                                concept: "Observation Effects"
                            },
                            {
                                id: "q5",
                                type: "multiple-choice",
                                question: "How is quantum interference used in quantum computing?",
                                options: [
                                    { text: "To amplify correct answers and cancel wrong ones", isCorrect: true },
                                    { text: "To make qubits faster", isCorrect: false },
                                    { text: "To connect quantum computers to the internet", isCorrect: false },
                                    { text: "To cool down quantum processors", isCorrect: false }
                                ],
                                explanation: "Quantum algorithms like Grover's search and Shor's factoring use quantum interference to amplify the amplitude of correct solutions while destructively interfering with incorrect ones.",
                                difficulty: 2,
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
                    
                    content: `
                        <div class="lesson-section">
                            <h3>⚖️ The Principle of Superposition</h3>
                            <p>Superposition is the fundamental principle that makes quantum computing possible. In classical physics, a system can only be in one definite state at a time. But in quantum mechanics, a system can exist in <strong>multiple states simultaneously</strong> until it is measured.</p>
                            <p><strong>Schrödinger's Cat:</strong> A famous thought experiment that illustrates superposition. In this scenario, a cat in a box is simultaneously alive AND dead until someone opens the box to observe it.</p>
                            <p>While this seems paradoxical, it's a real phenomenon at the quantum scale. Electrons don't have definite positions in an atom until they're measured - they exist as a 'cloud' of probabilities.</p>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>🎲 Mathematical Representation</h3>
                            <p>A classical bit has two possible states: 0 or 1.</p>
                            <div class="math-display">
                                <p><strong>Classical Bit:</strong></p>
                                <p>|0⟩ or |1⟩</p>
                                <p style="margin-top: 1rem;"><strong>Qubit:</strong></p>
                                <p>|ψ⟩ = α|0⟩ + β|1⟩</p>
                                <p style="margin-top: 1rem;">|α|<sup>2</sup> + |β|<sup>2</sup> = 1</p>
                            </div>
                            <p><strong>Interpretation:</strong></p>
                            <ul>
                                <li><strong>|0⟩ and |1⟩</strong> are the basis states (like heads and tails for a coin)</li>
                                <li><strong>α and β</strong> are complex numbers representing the probability amplitudes</li>
                                <li><strong>|α|<sup>2</sup></strong> is the probability of measuring |0⟩</li>
                                <li><strong>|β|<sup>2</sup></strong> is the probability of measuring |1⟩</li>
                                <li>α and β can be any complex numbers as long as |α|<sup>2</sup> + |β|<sup>2</sup> = 1</li>
                            </ul>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>🌐 The Bloch Sphere</h3>
                            <p>While a classical bit can be represented as a point on a line (either at 0 or at 1), a qubit can be represented as a point on a <strong>Bloch sphere</strong>.</p>
                            <p>The Bloch sphere is a 3D representation of all possible states of a single qubit. Every point on the surface of the sphere represents a valid quantum state.</p>
                            <ul>
                                <li><strong>North Pole:</strong> |0⟩ state</li>
                                <li><strong>South Pole:</strong> |1⟩ state</li>
                                <li><strong>Equator:</strong> Equal superposition states (like |+⟩ = (|0⟩ + |1⟩)/√2)</li>
                                <li><strong>Any point on the sphere:</strong> A unique quantum state</li>
                            </ul>
                            <p><strong>Key insight:</strong> The Bloch sphere shows that a qubit has <strong>infinite</strong> possible states, not just 2 like a classical bit.</p>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>🔄 Measurement and Collapse</h3>
                            <p>When you measure a qubit, its state <strong>collapses</strong> to either |0⟩ or |1⟩ with probabilities given by |α|<sup>2</sup> and |β|<sup>2</sup> respectively.</p>
                            <p><strong>Example:</strong> If a qubit is in the state |ψ⟩ = (√3/2)|0⟩ + (1/2)|1⟩, then:</p>
                            <ul>
                                <li>Probability of measuring |0⟩: |√3/2|<sup>2</sup> = 3/4 = 75%</li>
                                <li>Probability of measuring |1⟩: |1/2|<sup>2</sup> = 1/4 = 25%</li>
                            </ul>
                            <p><strong>Important:</strong> After measurement, the qubit is in the measured state. If you measured |0⟩, the qubit is now definitely in state |0⟩ until another operation is performed.</p>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>💪 Quantum Parallelism</h3>
                            <p>Superposition enables <strong>quantum parallelism</strong> - the ability of a quantum computer to process many possibilities simultaneously.</p>
                            <p><strong>Example with 2 qubits:</strong></p>
                            <ul>
                                <li>Classical: 2 bits can represent 1 of 4 possible states (00, 01, 10, 11)</li>
                                <li>Quantum: 2 qubits can be in a superposition of <strong>all 4 states at once</strong></li>
                            </ul>
                            <div class="math-display">
                                <p>|ψ⟩ = α|00⟩ + β|01⟩ + γ|10⟩ + δ|11⟩</p>
                            </div>
                            <p><strong>With n qubits:</strong> A quantum computer can represent 2<sup>n</sup> states simultaneously. With 50 qubits, that's over 1 quadrillion states!</p>
                        </div>
                    `,
                    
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
                        passingScore: 80,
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
                                explanation: "With n qubits, a quantum computer can represent 2^n states simultaneously through superposition. For 3 qubits, that's 2^3 = 8 states.",
                                difficulty: 2,
                                concept: "Quantum Parallelism"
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
                    
                    content: `
                        <div class="lesson-section">
                            <h3>🚪 Introduction to Quantum Gates</h3>
                            <p>Quantum gates are the building blocks of quantum circuits. Unlike classical logic gates (AND, OR, NOT), quantum gates perform <strong>unitary operations</strong> on qubits.</p>
                            <p><strong>Key properties of quantum gates:</strong></p>
                            <ul>
                                <li><strong>Reversible:</strong> Every quantum gate can be 'undone' with another gate</li>
                                <li><strong>Unitary:</strong> They preserve the norm (length) of the quantum state vector</li>
                                <li><strong>Linear:</strong> They operate linearly on the state vector</li>
                            </ul>
                            <p>Classical gates are NOT reversible (you can't unscramble an egg), but quantum gates must be reversible due to the laws of quantum mechanics.</p>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>📊 The Pauli Gates</h3>
                            <p>The Pauli gates (X, Y, Z) are fundamental single-qubit gates that correspond to rotations around different axes on the Bloch sphere.</p>
                            <div class="math-display">
                                <p><strong>Pauli-X Gate (Bit Flip):</strong></p>
                                <p>X|0⟩ = |1⟩, X|1⟩ = |0⟩</p>
                                <p style="margin-top: 1rem;">X = [[0, 1], [1, 0]]</p>
                                <p style="margin-top: 1rem;"><strong>Pauli-Y Gate:</strong></p>
                                <p>Y|0⟩ = i|1⟩, Y|1⟩ = -i|0⟩</p>
                                <p style="margin-top: 1rem;">Y = [[0, -i], [i, 0]]</p>
                                <p style="margin-top: 1rem;"><strong>Pauli-Z Gate (Phase Flip):</strong></p>
                                <p>Z|0⟩ = |0⟩, Z|1⟩ = -|1⟩</p>
                                <p style="margin-top: 1rem;">Z = [[1, 0], [0, -1]]</p>
                            </div>
                            <p><strong>Visualization:</strong></p>
                            <ul>
                                <li><strong>X Gate:</strong> Rotation by π (180°) around the X-axis</li>
                                <li><strong>Y Gate:</strong> Rotation by π (180°) around the Y-axis</li>
                                <li><strong>Z Gate:</strong> Rotation by π (180°) around the Z-axis</li>
                            </ul>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>⚖️ The Hadamard Gate</h3>
                            <p>The Hadamard gate (H) is one of the most important quantum gates. It creates <strong>equal superposition</strong> states.</p>
                            <div class="math-display">
                                <p><strong>Hadamard Gate:</strong></p>
                                <p>H|0⟩ = |+⟩ = (|0⟩ + |1⟩)/√2</p>
                                <p>H|1⟩ = |-⟩ = (|0⟩ - |1⟩)/√2</p>
                                <p style="margin-top: 1rem;">H = (1/√2) * [[1, 1], [1, -1]]</p>
                            </div>
                            <p><strong>Properties:</strong></p>
                            <ul>
                                <li>H is its own inverse: H<sup>2</sup> = I (identity)</li>
                                <li>H creates equal superposition from basis states</li>
                                <li>H is Hermitian: H = H†</li>
                            </ul>
                            <p><strong>Significance:</strong> The Hadamard gate is crucial for creating superposition, which is essential for quantum parallelism and most quantum algorithms.</p>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>🔄 Phase Gates</h3>
                            <p>Phase gates modify the phase (relative sign) of quantum states without changing their probabilities.</p>
                            <div class="math-display">
                                <p><strong>Phase Gate (S):</strong></p>
                                <p>S|0⟩ = |0⟩, S|1⟩ = i|1⟩</p>
                                <p style="margin-top: 1rem;">S = [[1, 0], [0, i]]</p>
                                <p style="margin-top: 1rem;"><strong>π/8 Gate (T):</strong></p>
                                <p>T|0⟩ = |0⟩, T|1⟩ = e<sup>iπ/4</sup>|1⟩</p>
                                <p style="margin-top: 1rem;">T = [[1, 0], [0, e<sup>iπ/4</sup>]]</p>
                            </div>
                            <p><strong>Important:</strong> While the S and T gates only change the phase, this can have significant effects when combined with other gates due to quantum interference.</p>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>🎯 General Single-Qubit Gates</h3>
                            <p>Any single-qubit quantum gate can be represented as a rotation on the Bloch sphere. The most general form is:</p>
                            <div class="math-display">
                                <p>U(θ, φ, λ) = [[cos(θ/2), -e<sup>iλ</sup>sin(θ/2)], 
                                    [e<sup>iφ</sup>sin(θ/2), e<sup>i(φ+λ)</sup>cos(θ/2)]]</p>
                            </div>
                            <p><strong>Where:</strong></p>
                            <ul>
                                <li><strong>θ:</strong> Rotation angle from |0⟩ state</li>
                                <li><strong>φ:</strong> Phase of the |1⟩ component</li>
                                <li><strong>λ:</strong> Overall phase shift</li>
                            </ul>
                            <p><strong>Example:</strong> The Hadamard gate can be written as U(π/2, 0, π).</p>
                        </div>
                        
                        <div class="lesson-section">
                            <h3>🔧 Quantum Gate Properties</h3>
                            <p>All quantum gates share certain mathematical properties:</p>
                            <ol>
                                <li><strong>Unitarity:</strong> UU† = U†U = I (where U† is the conjugate transpose)</li>
                                <li><strong>Reversibility:</strong> Every gate has an inverse that undoes its operation</li>
                                <li><strong>Linearity:</strong> U(a|ψ⟩ + b|φ⟩) = aU|ψ⟩ + bU|φ⟩</li>
                            </ol>
                            <p><strong>Why unitarity matters:</strong> Unitary operations preserve the probability of all outcomes. If you start with a valid quantum state (|α|² + |β|² = 1), you'll end with a valid quantum state after any quantum gate.</p>
                        </div>
                    `,
                    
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
                        passingScore: 80,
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
                                    { text: "Because classical computers are reversible", isCorrect: false },
                                    { text: "Because it's easier to implement", isCorrect: false },
                                    { text: "Because the Hadamard gate requires it", isCorrect: false }
                                ],
                                explanation: "Quantum mechanics requires that the evolution of quantum states be reversible. This is a fundamental principle that distinguishes quantum from classical computation.",
                                difficulty: 3,
                                concept: "Reversibility"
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
