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
                <h3>⚠️ Challenges</h3>
                <ul>
                    <li><strong>Hardware:</strong> Too few qubits (50-1000) with high error rates</li>
                    <li><strong>Algorithms:</strong> Many QML algorithms are still theoretical</li>
                    <li><strong>Data Loading:</strong> Quantum RAM bottleneck for large datasets</li>
                    <li><strong>Integration:</strong> Combining quantum and classical systems is complex</li>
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
                        { text: "Quantum can provide exponential speedup for specific AI operations", isCorrect: true, feedback: "Correct! Quantum excels at optimization, linear algebra, and sampling." },
                        { text: "GenAI can make quantum computers unnecessary", isCorrect: false, feedback: "They solve different problems." },
                        { text: "It makes AI more expensive and slower", isCorrect: false, feedback: "The goal is to make AI faster." }
                    ],
                    explanation: "Quantum computing can provide exponential speedups for specific mathematical operations that are common in AI tasks, while GenAI provides learning and adaptation capabilities.",
                    difficulty: 2,
                    concept: "Quantum GenAI"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Which quantum algorithm could speed up LLM training?",
                    options: [
                        { text: "Shor's algorithm", isCorrect: false, feedback: "For factoring, not matrix operations." },
                        { text: "Grover's algorithm", isCorrect: false, feedback: "Quadratic speedup for search, not exponential." },
                        { text: "HHL algorithm", isCorrect: true, feedback: "Correct! HHL solves linear systems exponentially faster." },
                        { text: "Deutsch-Jozsa", isCorrect: false, feedback: "For function classification." }
                    ],
                    explanation: "The HHL algorithm can solve systems of linear equations in O(log N) time, compared to classical O(N³), crucial for LLM training operations.",
                    difficulty: 3,
                    concept: "Quantum Algorithms for AI"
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
                <h3>💻 Frameworks</h3>
                <ul>
                    <li><strong>TensorFlow Quantum (TFQ):</strong> Google's framework, quantum layers in Keras</li>
                    <li><strong>PennyLane:</strong> Xanadu's framework, supports multiple backends</li>
                    <li><strong>Qiskit Machine Learning:</strong> IBM's framework, built on Qiskit</li>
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
                        { text: "A quantum circuit with trainable parameters", isCorrect: true },
                        { text: "A classical circuit simulating quantum", isCorrect: false },
                        { text: "A type of quantum computer", isCorrect: false }
                    ],
                    explanation: "A Parameterized Quantum Circuit (PQC) is a quantum circuit with gates that have parameters that can be trained/optimized, similar to weights in classical neural networks.",
                    difficulty: 3,
                    concept: "VQC"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Which framework supports quantum layers in classical neural networks?",
                    options: [
                        { text: "Qiskit only", isCorrect: false },
                        { text: "TensorFlow Quantum", isCorrect: true },
                        { text: "PyTorch only", isCorrect: false },
                        { text: "None", isCorrect: false }
                    ],
                    explanation: "TensorFlow Quantum (TFQ) specifically integrates quantum circuits as layers within Keras neural networks.",
                    difficulty: 2,
                    concept: "TensorFlow Quantum"
                }
            ]
        }
    };
    
    // =========================================================================
    // ADD IMPACT MODULES TO PHD LEVEL
    // =========================================================================
    
    // Lesson 17: Societal Impact
    COURSE_DATA.levels.phd.lessons.quantum_societal_impact = {
        id: "quantum_societal_impact",
        title: "Societal Impact of Quantum Computing",
        subtitle: "Transforming Society and Economy",
        level: "phd",
        number: 17,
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
                <h3>💰 Economic Impact</h3>
                <p><strong>Market Projections:</strong></p>
                <ul>
                    <li><strong>2030:</strong> $5-10B quantum computing market</li>
                    <li><strong>2035:</strong> $50-100B quantum computing market</li>
                    <li><strong>2040:</strong> $1-2T in quantum-enhanced products & services</li>
                </ul>
            </div>
            
            <div class="lesson-section">
                <h3>🏢 Industry Transformations</h3>
                <ul>
                    <li><strong>Pharmaceuticals:</strong> $100B+ from drug discovery, protein folding</li>
                    <li><strong>Finance:</strong> $50-80B from optimization, risk analysis</li>
                    <li><strong>Chemicals:</strong> $60-70B from material design, process optimization</li>
                    <li><strong>Logistics:</strong> $30-40B from route optimization, supply chain</li>
                </ul>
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
                    question: "Which industry has the GREATEST projected economic impact from quantum by 2035?",
                    options: [
                        { text: "Technology", isCorrect: false },
                        { text: "Finance", isCorrect: false },
                        { text: "Pharmaceuticals & Healthcare", isCorrect: true },
                        { text: "Entertainment", isCorrect: false }
                    ],
                    explanation: "Pharmaceuticals is projected to see over $100B in annual value from quantum computing by 2035.",
                    difficulty: 3,
                    concept: "Economic Impact"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "What is 'Harvest Now, Decrypt Later'?",
                    options: [
                        { text: "A farming technique", isCorrect: false },
                        { text: "Collecting encrypted data today to decrypt with future quantum computers", isCorrect: true },
                        { text: "A data compression technique", isCorrect: false }
                    ],
                    explanation: "Adversaries collect encrypted data today with the intention of decrypting it once quantum computers are powerful enough to break the encryption.",
                    difficulty: 3,
                    concept: "Cryptography Impact"
                }
            ]
        }
    };
    
    // Lesson 18: Economic Impact
    COURSE_DATA.levels.phd.lessons.quantum_economic_impact = {
        id: "quantum_economic_impact",
        title: "Economic Impact of Quantum Technologies",
        subtitle: "Quantifying Value Creation and Market Opportunities",
        level: "phd",
        number: 18,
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
                <h3>🏭 Industry-Specific ROI</h3>
                <p><strong>Pharmaceutical:</strong> 1400% ROI (faster drug discovery, higher success rates)</p>
                <p><strong>Finance:</strong> 2400% annual ROI (better portfolio optimization)</p>
                <p><strong>Chemicals:</strong> 6900% ROI (faster material discovery, better performance)</p>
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
                    question: "Which methodology analyzes how quantum creates value across the entire value chain?",
                    options: [
                        { text: "ROI Analysis", isCorrect: false },
                        { text: "Value Chain Analysis", isCorrect: true },
                        { text: "Monte Carlo Simulation", isCorrect: false },
                        { text: "Machine Learning", isCorrect: false }
                    ],
                    explanation: "Value Chain Analysis examines how quantum creates value at each stage: cost reduction, revenue growth, productivity gains, and risk reduction.",
                    difficulty: 3,
                    concept: "Economic Impact Methodologies"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "What is the ROI for quantum portfolio optimization from the case study?",
                    options: [
                        { text: "500%", isCorrect: false },
                        { text: "1400%", isCorrect: false },
                        { text: "2400%", isCorrect: true },
                        { text: "6900%", isCorrect: false }
                    ],
                    explanation: "Quantum portfolio optimization showed $48M net value from $2M investment = 2400% annual ROI.",
                    difficulty: 4,
                    concept: "ROI Analysis"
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
    console.log('      - Lesson 17: Societal Impact of Quantum Computing');
    console.log('      - Lesson 18: Economic Impact of Quantum Technologies');
    console.log('');
    console.log('🚀 To use: Include this file AFTER course-data.js in your HTML');
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = COURSE_DATA;
}
