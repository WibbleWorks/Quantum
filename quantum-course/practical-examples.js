// Quantum Computing Course - Practical Examples & Interactive Sessions
// ================================================================
// Hands-on quantum library/framework exploration with local and cloud environments
// Include this AFTER course-data.js and genai-extensions.js in your HTML

// Check if COURSE_DATA exists
if (typeof COURSE_DATA === 'undefined') {
    console.error('ERROR: COURSE_DATA not loaded. Please load course-data.js first.');
} else {
    
    // =========================================================================
    // UTILITY: Create code block with syntax highlighting
    // =========================================================================
    function createCodeBlock(code, language = 'python', caption = '') {
        return `
            <div class="code-example" style="margin: 1rem 0; border-left: 4px solid var(--quantum-blue);">
                ${caption ? `<div class="code-caption" style="background: var(--surface-light); padding: 0.5rem; border-radius: 4px 4px 0 0; font-size: 0.875rem; color: var(--text-muted);">${caption}</div>` : ''}
                <pre style="margin: 0; padding: 1rem; background: var(--code-bg); border-radius: 0 4px 4px 0; overflow-x: auto; font-size: 0.875rem;"><code class="language-${language}">${code.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>
            </div>
        `;
    }
    
    // =========================================================================
    // QUANTUM LIBRARY SETUP GUIDES
    // =========================================================================
    const LIBRARY_GUIDES = {
        qiskit: {
            name: 'Qiskit',
            description: 'IBM open-source quantum framework',
            installation: 'pip install qiskit qiskit-aer',
            helloWorld: createCodeBlock(`
from qiskit import QuantumCircuit
from qiskit.primitives import StatevectorSampler

# Bell state circuit
qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure([0, 1], [0, 1])

# Sample 1024 shots with the local statevector Sampler (Qiskit 2.x)
sampler = StatevectorSampler()
job = sampler.run([qc], shots=1024)
result = job.result()
print("Bell state results:", result[0].data.c.get_counts())
            `, 'python', 'Qiskit: Create Bell State')
        },
        cirq: {
            name: 'Cirq',
            description: 'Google quantum framework for NISQ devices',
            installation: 'pip install cirq',
            helloWorld: createCodeBlock(`
import cirq

# Create circuit
q0, q1 = cirq.LineQubit.range(2)
circuit = cirq.Circuit(
    cirq.H(q0),
    cirq.CNOT(q0, q1),
    cirq.measure(q0, q1, key="result")
)

# Simulate (seed=42 makes the histogram reproducible)
simulator = cirq.Simulator(seed=42)
result = simulator.run(circuit, repetitions=1024)
print("Results:", result.histogram(key="result"))
            `, 'python', 'Cirq: Create Entangled State')
        },
        pennylane: {
            name: 'PennyLane',
            description: 'Xanadu quantum machine learning framework',
            installation: 'pip install pennylane pennylane-lightning',
            helloWorld: createCodeBlock(`
import pennylane as qp

dev = qp.device("default.qubit", wires=2)

@qp.qnode(dev)
def circuit(params):
    qp.RY(params[0], wires=0)
    qp.CNOT(wires=[0, 1])
    return qp.expval(qp.PauliZ(0))

result = circuit([0.5])
print("Expectation value:", result)
            `, 'python', 'PennyLane: Parameterized Circuit')
        },
        tfq: {
            name: 'TensorFlow Quantum',
            description: 'Google quantum ML library — community-maintained legacy (not officially supported)',
            installation: 'pip install "tensorflow==2.18.1" "tensorflow-quantum==0.7.6" "cirq-core==1.5.0" sympy # then: export TF_USE_LEGACY_KERAS=1',
            helloWorld: createCodeBlock(`
import os
os.environ.setdefault("TF_USE_LEGACY_KERAS", "1")
import sympy
import cirq
import tensorflow as tf
import tensorflow_quantum as tfq

qubit = cirq.GridQubit(0, 1)
theta = sympy.Symbol("theta")
model_circuit = cirq.Circuit(cirq.ry(theta).on(qubit))
observable = cirq.Z(qubit)

# PQC(model_circuit, operators, ...) — second argument is 'operators'
layer = tfq.layers.PQC(model_circuit, [observable])

# Circuit-string inputs; PQC outputs the expectation value
input_circuits = tfq.convert_to_tensor([cirq.Circuit()])
outputs = layer(input_circuits)
print("Expectation value:", outputs.numpy())
            `, 'python', 'TFQ: Quantum Layer in Keras')
        },
        braket: {
            name: 'Amazon Braket SDK',
            description: 'AWS quantum computing development kit',
            installation: 'pip install amazon-braket-sdk',
            helloWorld: createCodeBlock(`
from braket.circuits import Circuit
from braket.devices import LocalSimulator

# Create circuit: H on q0, CNOT(0 -> 1) = Bell pair
circuit = Circuit().h(0).cnot(0, 1)
circuit.measure([0, 1])   # measure(target_qubits) — no basis=/target= kwargs

# Simulate locally (free, no AWS account needed)
device = LocalSimulator()
task = device.run(circuit, shots=1024)
result = task.result()
print("Results:", result.measurement_counts)
            `, 'python', 'Braket SDK: Local Simulation')
        }
    };
    
    // =========================================================================
    // CLOUD ENVIRONMENT SETUP GUIDES
    // =========================================================================
    const CLOUD_GUIDES = {
        ibm: {
            name: 'IBM Quantum',
            description: 'IBM quantum computing via cloud',
            setup: `
                <h4>IBM Quantum Setup</h4>
                <pre>pip install qiskit qiskit-ibm-runtime
# Save your IBM Quantum API token once:
python -c "from qiskit_ibm_runtime import QiskitRuntimeService; QiskitRuntimeService.save_account(token='YOUR_API_TOKEN', overwrite=True)"</pre>
                <p><strong>Available:</strong> Heron/Eagle-class systems (100+ qubits) plus simulators; list current backends with <code>service.backends()</code>.</p>
            `,
            example: createCodeBlock(`
from qiskit import QuantumCircuit, transpile
from qiskit_ibm_runtime import QiskitRuntimeService, Sampler

service = QiskitRuntimeService()          # uses the saved account token
backend = service.least_busy(operational=True, simulator=False)

qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure([0, 1], [0, 1])
isa_circuit = transpile(qc, backend)      # primitives need ISA circuits

job = Sampler(mode=backend).run([isa_circuit], shots=1024)
result = job.result()
print(result[0].data.c.get_counts())
            `, 'python', 'Run on IBM Quantum')
        },
        aws: {
            name: 'Amazon Braket',
            description: 'AWS quantum computing with multiple providers',
            setup: `
                <h4>AWS Braket Setup</h4>
                <pre>pip install amazon-braket-sdk
# Configure AWS credentials first (aws configure); S3 bucket for results is auto-created if permitted</pre>
                <p><strong>Current fleet (Dec 2026):</strong> IQM (Garnet, Emerald — superconducting), AQT (IBEX-Q1 — trapped ion), QuEra (Aquila — neutral-atom analog), Rigetti (Cepheus-1-108Q — superconducting), IonQ (Forte family — trapped ion), plus Amazon SV1 simulator. D-Wave and Xanadu are no longer directly on Braket; check <code>AwsDevice.get_devices()</code> for the live lineup.</p>
            `,
            example: createCodeBlock(`
from braket.circuits import Circuit
from braket.aws import AwsDevice

circuit = Circuit().h(0).cnot(0, 1)
circuit.measure([0, 1])   # target qubits only
# Start with the managed SV1 simulator; swap in a QPU ARN from AwsDevice.get_devices()
device = AwsDevice("arn:aws:braket:::device/quantum-simulator/amazon/sv1")
task = device.run(circuit, shots=1024)
result = task.result()
print("Results:", result.measurement_counts)
            `, 'python', 'Run on AWS Braket')
        },
        azure: {
            name: 'Azure Quantum',
            description: 'Microsoft quantum computing service',
            setup: `
                <h4>Azure Quantum Setup</h4>
                <pre>pip install azure-quantum qiskit
# Then authenticate with the Azure CLI (az login) or a connection string</pre>
                <p><strong>Providers:</strong> IonQ, Quantinuum, Rigetti, and Pasqal (targets vary by workspace); list live targets with <code>provider.backends()</code>.</p>
            `,
            example: createCodeBlock(`
from azure.quantum import Workspace
from azure.quantum.qiskit import AzureQuantumProvider
from qiskit import QuantumCircuit, transpile

workspace = Workspace(
    subscription_id="YOUR_SUBSCRIPTION_ID",
    resource_group="YOUR_RESOURCE_GROUP",
    name="YOUR_WORKSPACE",
    location="eastus",
)
provider = AzureQuantumProvider(workspace)
backend = provider.backends()[0]        # inspect names with backends()

qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure([0, 1], [0, 1])
isa_circuit = transpile(qc, backend)
job = backend.run(isa_circuit, shots=1024)
result = job.result()
print(result.get_counts())
            `, 'python', 'Run on Azure Quantum')
        },
        google: {
            name: 'Google Quantum AI',
            description: 'Google Cloud quantum computing',
            setup: `
                <h4>Google Quantum AI Setup</h4>
                <pre>pip install cirq-core     # local simulation
# Google QPUs are not self-serve through a public Cirq Engine endpoint;
# access is via Google Quantum AI research partnerships / Cloud programs.
# The optional cirq-google package only works with credentials granted to your project.</pre>
                <p><strong>Hardware:</strong> Willow (105 qubits) and newer systems; for learning, use <code>cirq.Simulator</code> or qsim locally.</p>
            `,
            example: createCodeBlock(`
import cirq

q0, q1 = cirq.LineQubit.range(2)
circuit = cirq.Circuit(
    cirq.H(q0),
    cirq.CNOT(q0, q1),
    cirq.measure(q0, q1, key="result"),
)
simulator = cirq.Simulator(seed=42)  # seed makes runs reproducible
result = simulator.run(circuit, repetitions=1024)
print("Results:", result.histogram(key="result"))
            `, 'python', 'Run locally with Cirq Simulator')
        }
    };
    
    // =========================================================================
    // INTERACTIVE LAB SYSTEM
    // =========================================================================
    class QuantumLab {
        constructor() {
            this.currentEnvironment = 'local';
        }
        
        // Pure preview helper (no timers): every output is explicitly labelled
        // as simulated so a learner never mistakes it for a real interpreter.
        simulateOutput(code) {
            const banner = 'SIMULATED OUTPUT — no Python was executed in your browser. Copy the snippet into a local environment to run it for real.';
            if (code.includes('qiskit')) {
                return {
                    success: true,
                    output: banner + "\n\nIllustrative Qiskit preview: Bell circuit would print ~{'00': 500, '11': 524} (StatevectorSampler, 1024 shots)."
                };
            } else if (code.includes('tensorflow_quantum') || code.includes('tfq')) {
                return {
                    success: true,
                    output: banner + "\n\nIllustrative TensorFlow Quantum preview: legacy TFQ 0.7.6 (Keras 2) — PQC layers return expectation values; nothing was executed."
                };
            } else if (code.includes('cirq')) {
                return {
                    success: true,
                    output: banner + "\n\nIllustrative Cirq preview: Counter({(0, 0): 497, (1, 1): 527}) from cirq.Simulator(seed=42)."
                };
            } else if (code.includes('pennylane')) {
                return {
                    success: true,
                    output: banner + "\n\nIllustrative PennyLane preview: a single-qubit RY(0.5) expectation of PauliZ is ~0.8776."
                };
            }
            return {
                success: true,
                output: banner + "\n\nNo simulated preview is available for this snippet — this lab does not execute Python."
            };
        }

        async runCode(code, language = 'python') {
            await new Promise(resolve => setTimeout(resolve, 1500));
            return this.simulateOutput(code);
        }
        
        createInteractiveLab() {
            // IMPORTANT: do NOT embed a <script> tag here. <script> tags
            // inserted via innerHTML do not execute in any modern browser.
            // The Run button is wired up via event delegation set up once
            // at the bottom of this file (see `attachLabDelegation()`).
            return `
                <div class="quantum-lab" style="margin: 2rem 0; padding: 1.5rem; background: var(--surface-light); border-radius: 8px; border: 1px solid var(--border-color);">
                    <h3 style="color: var(--quantum-blue); margin-bottom: 1rem;">💻 Interactive Quantum Lab</h3>
                    <div class="lab-environment" style="display: flex; gap: 1rem; margin-bottom: 1rem; flex-wrap: wrap;">
                        <select id="labEnvironment" style="padding: 0.5rem; border-radius: 4px; border: 1px solid var(--border-color); background: var(--surface-color); color: var(--text-primary);">
                            <option value="local">💾 Local Simulator</option>
                            <option value="ibm">☁️ IBM Quantum</option>
                            <option value="aws">☁️ AWS Braket</option>
                            <option value="azure">☁️ Azure Quantum</option>
                        </select>
                        <select id="labLibrary" style="padding: 0.5rem; border-radius: 4px; border: 1px solid var(--border-color); background: var(--surface-color); color: var(--text-primary);">
                            <option value="qiskit">🧮 Qiskit</option>
                            <option value="cirq">🎯 Cirq</option>
                            <option value="pennylane">🌿 PennyLane</option>
                            <option value="tfq">🤖 TFQ</option>
                        </select>
                    </div>
                    <div class="lab-editor" style="background: var(--code-bg); border-radius: 4px; overflow: hidden;">
                        <div class="editor-header" style="padding: 0.5rem; background: var(--surface-light); border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between;">
                            <span style="color: var(--text-muted); font-size: 0.875rem;">Code Editor</span>
                            <button type="button" class="btn-small" data-lab-run="1" style="padding: 0.25rem 0.5rem; font-size: 0.875rem;">▶ Run</button>
                        </div>
                        <textarea class="lab-code-editor" style="width: 100%; height: 200px; padding: 1rem; font-family: monospace; font-size: 0.875rem; background: transparent; color: var(--text-primary); border: none; resize: none;" placeholder="Write your quantum code here...">
# Qiskit 2.x Example (simulated preview)
from qiskit import QuantumCircuit
from qiskit.primitives import StatevectorSampler

qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure([0, 1], [0, 1])

sampler = StatevectorSampler()
result = sampler.run([qc], shots=1024).result()
print("Results:", result[0].data.c.get_counts())
                        </textarea>
                    </div>
                    <div class="lab-output" style="margin-top: 1rem; padding: 1rem; background: var(--surface-color); border-radius: 4px; min-height: 100px; font-family: monospace; font-size: 0.875rem; white-space: pre-wrap;">
                        <span style="color: var(--text-muted);">Output will appear here after execution. <strong>Note: this lab simulates output — no Python actually executes in the browser.</strong></span>
                    </div>
                </div>
            `;
        }

        // Runs the code in the lab editor closest to the clicked Run button.
        // Called by the delegated click handler set up in attachLabDelegation().
        async runCurrentCodeFromTrigger(triggerBtn) {
            const lab = triggerBtn && triggerBtn.closest('.quantum-lab');
            if (!lab) return;
            const editor = lab.querySelector('.lab-code-editor');
            const output = lab.querySelector('.lab-output');
            if (!editor || !output) return;
            output.innerHTML = '<span style="color: var(--quantum-orange);">⏳ Running...</span>';
            try {
                const result = await this.runCode(editor.value);
                output.innerHTML = result.success
                    ? '<span style="color: var(--quantum-orange);">Simulated run complete (not executed)</span><br>' + result.output
                    : '<span style="color: var(--quantum-red);">✗ Error:</span><br>' + result.output;
            } catch (error) {
                output.innerHTML = '<span style="color: var(--quantum-red);">✗ Error:</span><br>' + error.message;
            }
        }
    }

    // Expose the lab instance globally and wire up delegated click handling
    // so the Run button works even though the lab DOM is injected via
    // innerHTML (where <script> tags do not execute).
    var quantumLab = new QuantumLab();
    window.quantumLab = quantumLab;

    function attachLabDelegation() {
        document.addEventListener('click', function (e) {
            const btn = e.target.closest && e.target.closest('[data-lab-run]');
            if (btn && window.quantumLab) {
                window.quantumLab.runCurrentCodeFromTrigger(btn);
            }
        });
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', attachLabDelegation);
    } else {
        attachLabDelegation();
    }
    
    // =========================================================================
    // ADD PRACTICAL EXAMPLES TO LEVELS
    // =========================================================================
    
    // Advanced Level (Level 3)
    COURSE_DATA.levels.advanced.lessons.practical_qiskit = {
        id: "practical_qiskit",
        title: "Hands-on Qiskit",
        subtitle: "Building Quantum Circuits with IBM Qiskit",
        level: "advanced",
        number: 9,
        estimatedTime: 60,
        difficulty: 4,
        prerequisites: ["quantum_circuits"],
        lastReviewed: "2026-12",
        sources: ["Qiskit 2.6 docs", "qiskit-aer 0.18 docs", "qiskit-ibm-runtime 0.52 release notes"],
        unlocked: false,
        
        content: `
            <div class="lesson-section">
                <h3>🧮 Qiskit Overview</h3>
                <p><strong>Qiskit</strong> is IBM's open-source quantum computing framework. Key features:</p>
                <ul>
                    <li>Circuit construction and manipulation (Qiskit 2.x unified SDK)</li>
                    <li>High-performance simulators (Aer in the separate <code>qiskit-aer</code> package)</li>
                    <li>Primitives (Sampler / Estimator) for local and IBM Quantum execution</li>
                    <li>Cloud integration with IBM Quantum (Qiskit Runtime)</li>
                    <li>Quantum algorithms and application packages</li>
                </ul>
                <p><strong>Installation:</strong></p>
                <pre style="background: var(--code-bg); padding: 1rem; border-radius: 4px;">pip install qiskit qiskit-aer</pre>
            </div>
            
            <div class="lesson-section">
                <h3>🎯 Basic Circuit Construction</h3>
                <p><strong>Creating your first quantum circuit:</strong></p>
                ${LIBRARY_GUIDES.qiskit.helloWorld}
                <p><strong>Key Methods:</strong> QuantumCircuit(n, m), qc.h(qubit), qc.cx(control, target), qc.measure()</p>
            </div>
            
            <div class="lesson-section">
                <h3>🚀 Practical Exercise: Quantum Teleportation</h3>
                <p>Implement quantum teleportation protocol:</p>
                ${createCodeBlock(`
from collections import Counter
from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister
from qiskit_aer import AerSimulator

qr = QuantumRegister(3, "q")
alice = ClassicalRegister(2, "alice")
bob = ClassicalRegister(1, "bob")
qc = QuantumCircuit(qr, alice, bob)

qc.h(1)
qc.cx(1, 2)                 # Bell pair shared by Alice and Bob
qc.x(0)                     # state to teleport: |1> on q0
qc.cx(0, 1)
qc.h(0)                     # Alice's Bell-basis measurement
qc.measure(qr[0], alice[0])
qc.measure(qr[1], alice[1])

# Bob's corrections depend on the two classical bits (dynamic circuits)
with qc.if_test((alice[1], 1)):
    qc.x(qr[2])
with qc.if_test((alice[0], 1)):
    qc.z(qr[2])
qc.measure(qr[2], bob[0])

counts = AerSimulator().run(qc, shots=1024).result().get_counts()
# Printed key format is "<bob> <alice>": every outcome has bob = 1.
print("Teleportation results (bob alice):", counts)
bob_counts = Counter()
for outcome, shots in counts.items():
    bob_counts[outcome.split()[0]] += shots
print("Bob's outcomes:", dict(bob_counts))
            `, 'python', 'Quantum Teleportation Circuit')}
            </div>
            
            <div class="lesson-section">
                <h3>\u26A0\uFE0F Errors you\u2019ll hit</h3>
                <p>A few minutes saved up front, learning the errors every Qiskit newcomer meets:</p>
                <ul>
                    <li><strong><code>Aer</code> not found:</strong> from Qiskit 1.0 the simulators moved to the separate <code>qiskit-aer</code> package. <code>pip install qiskit-aer</code> then <code>from qiskit_aer import Aer</code>. Importing <code>from qiskit import Aer</code> silently works on <em>old</em> installs and breaks on fresh ones \u2014 always check your installed Qiskit version.</li>
                    <li><strong><code>execute()</code> removed:</strong> <code>execute(qc, backend, shots=...)</code> was deprecated in Qiskit 0.46 (2023) and <strong>removed in Qiskit 1.0</strong> (Dec 2024). Use <code>backend.run(qc, shots=...)</code> for simulators, or primitives: <code>StatevectorSampler</code> locally, and <code>Sampler</code>/<code>Estimator</code> from <code>qiskit_ibm_runtime</code> (v0.50+ moved to client-side primitives; the old server-side <code>SamplerV2</code>/<code>EstimatorV2</code> are deprecated).</li>
                    <li><strong>Endianness / qubit ordering:</strong> Qiskit numbers qubits little-endian (<code>qc.x(0)</code> flips the <em>rightmost</em> bit of the displayed bitstring). A circuit you expect to output <code>|100\u27e9</code> may output <code>|001\u27e9</code> \u2014 not a bug, a convention. Print <code>qc.draw(output='text')</code> before simulating.</li>
                    <li><strong>Forgetting <code>qc.measure(...)</code>:</strong> a circuit with no measurements returns no counts from the <code>qasm_simulator</code>. The statevector simulator <code>save_statevector</code> path is different and won\u2019t flag the omission the way you might expect.</li>
                </ul>
            </div>

            <div class="lesson-section">
                <h3>☁️ IBM Quantum Cloud Integration</h3>
                ${CLOUD_GUIDES.ibm.setup}
                ${CLOUD_GUIDES.ibm.example}
            </div>

            <div class="lesson-section">
                <h3>\uD83E\uDDEA Try It Yourself</h3>
                <p>Use the interactive lab below to write and run a Qiskit circuit. Edit the code and click <strong>Run</strong> to see simulated output.</p>
                ${quantumLab.createInteractiveLab()}
            </div>
        `,
        
        concepts: ["Qiskit", "Quantum Circuit", "Quantum Teleportation", "IBM Quantum Cloud"],
        
        quiz: {
            id: "practical_qiskit_quiz",
            title: "Qiskit Practical Quiz",
            passingScore: 80,
            timeLimit: 400,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "In modern Qiskit (1.0+), which package provides the QuantumCircuit class and circuit operations?",
                    options: [
                        { text: "qiskit (the unified metapackage)", isCorrect: true },
                        { text: "qiskit-aer (the simulator backend)", isCorrect: false },
                        { text: "qiskit-terra (the pre-1.0 circuit package, now merged into qiskit)", isCorrect: false },
                        { text: "qiskit-nature (an application-tapackage)", isCorrect: false }
                    ],
                    explanation: "Since Qiskit 1.0 (2024), the previously separate `qiskit-terra` circuit package was merged into the unified `qiskit` metapackage. `QuantumCircuit` and circuit-building APIs now live in `qiskit`. Older documentation may reference `qiskit-terra`, which was the historical home of these APIs.",
                    difficulty: 1,
                    concept: "Qiskit"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "In quantum teleportation, how many classical bits are needed?",
                    options: [
                        { text: "1", isCorrect: false },
                        { text: "2", isCorrect: true },
                        { text: "3", isCorrect: false },
                        { text: "4", isCorrect: false }
                    ],
                    explanation: "Quantum teleportation requires exactly 2 classical bits of communication (Alice's two measurement outcomes); the qubit itself is not transmitted, only the entangled pair plus 2 classical bits lets Bob apply the right correction.",
                    difficulty: 3,
                    concept: "Quantum Teleportation"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "What does this Qiskit snippet build?\n    qc = QuantumCircuit(2, 2)\n    qc.h(0)\n    qc.cx(0, 1)\n    qc.measure([0,1], [0,1])",
                    options: [
                        { text: "A Bell state on q0, q1 and then measures both into a classical register", isCorrect: true },
                        { text: "Two independent single-qubit states, measured separately", isCorrect: false },
                        { text: "A 2-qubit Grover diffusion operator", isCorrect: false },
                        { text: "A 3-qubit Toffoli gate", isCorrect: false }
                    ],
                    explanation: "H on q0 creates |+\u27e9, then CNOT(q0,q1) entangles \u2192 (|00\u27e9+|11\u27e9)/\u221a2 = |\u03a6\u207a\u27e9. measure([0,1],[0,1]) reads both qubits into the 2-bit classical register. This is the canonical Bell-pair circuit from L6/L7.",
                    difficulty: 2,
                    concept: "Quantum Circuit"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Running `Aer.get_backend('qasm_simulator')` raises ImportError in a fresh install. What is the wrong thing to do, and what is the correct fix?",
                    options: [
                        { text: "Wrong: pin Qiskit to <0.46; Correct: install `qiskit-aer` separately (`pip install qiskit-aer`)", isCorrect: true },
                        { text: "Wrong: switch to Cirq; Correct: switch to Cirq", isCorrect: false },
                        { text: "Wrong: upgrade Python; Correct: downgrade Python", isCorrect: false },
                        { text: "Wrong: also install qiskit-terra; Correct: install qiskit-terra", isCorrect: false }
                    ],
                    explanation: "In Qiskit 1.0+, `Aer` lives in the separate `qiskit-aer` package, not in the `qiskit` metapackage. The fix is `pip install qiskit-aer` (then `from qiskit_aer import Aer`). Pinning Qiskit below 0.46 just delays the inevitable.",
                    difficulty: 2,
                    concept: "Qiskit"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "You run `execute(qc, simulator, shots=1024)` and get `{'00': 500, '11': 524}` from a Bell circuit. About what should `result.get_counts()` look like if you re-run with `shots=100`?",
                    options: [
                        { text: "Roughly {'00': 50, '11': 50} \u2014 probabilities are 1/2, 1/2; small samples are noisy but still split ~50/50 between the correlated outcomes", isCorrect: true },
                        { text: "Exactly {'00': 100} \u2014 the simulator is deterministic", isCorrect: false },
                        { text: "Roughly {'00': 25, '01': 25, '10': 25, '11': 25} \u2014 uniform over all four outcomes", isCorrect: false },
                        { text: "Always {'11': 100} \u2014 the |11\u27e9 amplitude dominates", isCorrect: false }
                    ],
                    explanation: "Bell-pair measurement probabilities are P(00)=P(11)=1/2, P(01)=P(10)=0. With shots=100 you'd expect ~50 outcomes of 00 and ~50 of 11 (sampling noise \u00b15), and zero 01/10. Perfect correlation is the operational signature of entanglement from L7.",
                    difficulty: 2,
                    concept: "Quantum Circuit"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "Why does the teleportation circuit apply `qc.cx(0,1)` then `qc.h(0)` (Bell measurement) AFTER Alice's state-prep, but the classical correction `qc.cx(1,2)` / `qc.cz(0,2)` is applied on Bob's side AFTER measurement?",
                    options: [
                        { text: "Because the Bell measurement projects q0,q1 into a Bell basis, and the measurement outcomes tell Bob which of FOUR corrections to apply on his qubit q2", isCorrect: true },
                        { text: "Because the correction must happen before the entanglement to avoid violating the no-signalling theorem", isCorrect: false },
                        { text: "Because CNOT and CZ are not reversible and can only be applied after measurement", isCorrect: false },
                        { text: "Because Bob's corrections would corrupt Alice's measurement if applied first", isCorrect: false }
                    ],
                    explanation: "Alice's Bell-basis measurement produces 2 classical bits indexing one of {I, X, Z, XZ}. Bob applies the matching correction on his half of the entangled pair (q2), recovering the teleported state. The classical communication is what respects no-signalling (L7) \u2014 without Bob's correction, his qubit is maximally mixed regardless of Alice's outcome.",
                    difficulty: 4,
                    concept: "Quantum Teleportation"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "This Qiskit snippet builds a Bell pair: qc.h(0); qc.cx(0,1). Select all TRUE statements (select all that apply):",
                    options: [
                        { text: "qc.h(0) puts q0 into |+>, then cx entangles to (|00>+|11>)/sqrt2", isCorrect: true },
                        { text: "Reversing order to cx then h produces the same Bell state", isCorrect: false },
                        { text: "Measuring q0 before cx still yields Bell correlations", isCorrect: false },
                        { text: "StatevectorSimulator should show ~0.5 for 00 and 11, ~0 for 01/10", isCorrect: true }
                    ],
                    explanation: "Order matters: H-then-CNOT entangles; CNOT-then-H does not. Early measurement kills interference. Checkpoint your simulator counts before proceeding.",
                    difficulty: 3,
                    concept: "Qiskit"
                }
                ,
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange Qiskit Bell measurement in order:",
                    options: [
                        { text: "Measure q0,q1 -> 2 classical bits", order: 2 },
                        { text: "qc.h(0); qc.cx(0,1) to entangle", order: 0 },
                        { text: "Barrier, then measure in Z", order: 1 }
                    ],
                    explanation: "Entangle, separate, measure. Measuring before cx kills Bell correlations.",
                    difficulty: 2,
                    concept: "Qiskit"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Aer moved out of main qiskit in 1.0. What import works now?",
                    options: [
                        { text: "from qiskit_aer import AerSimulator", isCorrect: true },
                        { text: "from qiskit import Aer", isCorrect: false },
                        { text: "import qiskit.aer as Aer (always)", isCorrect: false },
                        { text: "No simulator needed", isCorrect: false }
                    ],
                    explanation: "Common migration error. Pin qiskit + qiskit-aer versions together.",
                    difficulty: 2,
                    concept: "Qiskit"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Transpile fails with coupling-map error. What first?",
                    options: [
                        { text: "Check backend basis gates + connectivity; let transpile remap or pick matching layout", isCorrect: true },
                        { text: "Add more qubits", isCorrect: false },
                        { text: "Remove measurements", isCorrect: false },
                        { text: "Switch to annealing", isCorrect: false }
                    ],
                    explanation: "Topology + native gates dominate NISQ fidelity. See Errors-you-will-hit box.",
                    difficulty: 3,
                    concept: "Qiskit"
                },
                {
                    id: "q11",
                    type: "code-reading",
                    question: "What does this Qiskit 2.x snippet print?",
                    code: "from qiskit import QuantumCircuit\nfrom qiskit.primitives import StatevectorSampler\n\nqc = QuantumCircuit(1, 1)\nqc.x(0)\nqc.measure([0], [0])\ncounts = StatevectorSampler().run([qc], shots=100).result()[0].data.c.get_counts()\nprint(counts)",
                    options: [
                        { text: "{'1': 100} — the X gate flips |0⟩ to |1⟩ and all 100 shots measure 1", isCorrect: true },
                        { text: "{'0': 100} — the circuit starts in |0⟩ and X has no effect on measurement", isCorrect: false },
                        { text: "{'1': 50, '0': 50} — one qubit gives a 50/50 split", isCorrect: false },
                        { text: "An error — StatevectorSampler cannot measure circuits", isCorrect: false }
                    ],
                    explanation: "X flips |0⟩ to |1⟩, and StatevectorSampler is a local statevector simulator, so all 100 shots return '1'. On real hardware readout errors would be possible; in the ideal simulator they are not.",
                    difficulty: 2,
                    concept: "Qiskit"
                }
            ]
        },
        
        animation: {
            type: "gate-simulator",
            title: "Qiskit Circuit Simulator",
            description: "Build and simulate Qiskit circuits interactively.",
            controls: ["selectGate", "applyGate", "simulate", "reset"]
        }
    };
    
    COURSE_DATA.levels.advanced.lessons.practical_cirq = {
        id: "practical_cirq",
        title: "Hands-on Cirq",
        subtitle: "Google's Framework for NISQ Devices",
        level: "advanced",
        number: 10,
        estimatedTime: 45,
        difficulty: 4,
        prerequisites: ["practical_qiskit"],
        lastReviewed: "2026-12",
        sources: ["Cirq 1.8 docs", "cirq_google docs"],
        unlocked: false,
        
        content: `
            <div class="lesson-section">
                <h3>🎯 Cirq Overview</h3>
                <p><strong>Cirq</strong> is Google's quantum framework focused on NISQ (Noisy Intermediate-Scale Quantum) devices.</p>
                <ul>
                    <li>NISQ-optimized circuit construction</li>
                    <li>Noise modeling and simulation</li>
                    <li>Device-native gates</li>
                    <li>Local simulators (cirq.Simulator / qsim); <code>cirq_google</code> for Google hardware when access is granted</li>
                </ul>
                <p><strong>Installation:</strong></p>
                <pre style="background: var(--code-bg); padding: 1rem; border-radius: 4px;">pip install cirq</pre>
            </div>
            
            <div class="lesson-section">
                <h3>🔧 Basic Circuit Construction</h3>
                <p><strong>Cirq's qubit types and circuit construction:</strong></p>
                ${LIBRARY_GUIDES.cirq.helloWorld}
                <p><strong>Key Features:</strong> GridQubit, LineQubit, noise simulation</p>
            </div>
            
            <div class="lesson-section">
                <h3>🚀 Practical Exercise: Grover's Algorithm</h3>
                <p>Implement Grover's search algorithm:</p>
                ${createCodeBlock(`
import cirq

# Create qubits
qubits = cirq.LineQubit.range(2)

# Create Grover circuit for |11> search
circuit = cirq.Circuit(
    # Initialize superposition
    cirq.H(qubits[0]),
    cirq.H(qubits[1]),
    # Oracle for |11>: marks the target state with a phase flip
    cirq.CZ(qubits[0], qubits[1]),
    # Diffusion (inversion about the mean) operator:
    #   H^n -> (2|0...0><0...0| - I) -> H^n
    # For 2 qubits the central reflection (2|00><00| - I) = X^X · CZ · X^X,
    # so the full diffusion is H-H · X-X · CZ · X-X · H-H.
    cirq.H(qubits[0]),
    cirq.H(qubits[1]),
    cirq.X(qubits[0]),
    cirq.X(qubits[1]),
    cirq.CZ(qubits[0], qubits[1]),
    cirq.X(qubits[0]),
    cirq.X(qubits[1]),
    cirq.H(qubits[0]),
    cirq.H(qubits[1]),

    # Measure
    cirq.measure(*qubits, key="result")
)

# Simulate
simulator = cirq.Simulator()
result = simulator.run(circuit, repetitions=1024)
print("Grover results:", result.histogram(key="result"))
            `, 'python', 'Grover Algorithm Implementation')}
            </div>
            
            <div class="lesson-section">
                <h3>\u26A0\uFE0F Errors you\u2019ll hit</h3>
                <ul>
                    <li><strong>Repeated identical <code>run()</code> samples:</strong> Cirq simulation results depend on a random seed generator (NumPy by default) — <strong>another run can produce different measurement results</strong>. For reproducible runs, pass an explicit seed: <code>cirq.Simulator(seed=42)</code> or <code>seed=np.random.default_rng(42)</code>.</li>
                    <li><strong><code>cirq.Circuit(...)</code> moment ordering:</strong> gates passed positionally are packed into moments greedily left-to-right. Use <code>moment_method=cirq.InsertStrategy.EARLIEST</code> (default) vs <code>NEW</code>/<code>INLINE</code> intentionally; a misplaced gate can land in the same moment as another when you meant sequential.</li>
                    <li><strong>Bitstring-vs-int histogram keys:</strong> Cirq's <code>result.histogram(key='m')</code> returns dict keys as <em>integers</em> (00\u21920, 01\u21921, 10\u21922, 11\u21923), not bitstrings. A common surprise when you print <code>{0: 500, 3: 500}</code> from a Bell circuit.</li>
                    <li><strong>Trial result API:</strong> <code>result.measurements['m']</code> returns a NumPy array of shape <code>(repetitions, n_qubits)</code>; qubit column order matches the order you listed qubits in <code>cirq.measure(...)</code>.</li>
                </ul>
            </div>

            <div class="lesson-section">
                <h3>\u2601\uFE0F Google Quantum AI Integration</h3>
                ${CLOUD_GUIDES.google.setup}
                ${CLOUD_GUIDES.google.example}
            </div>
        `,
        
        concepts: ["Cirq", "NISQ Devices", "Grover Algorithm", "Google Quantum AI"],
        
        quiz: {
            id: "practical_cirq_quiz",
            title: "Cirq Practical Quiz",
            passingScore: 80,
            timeLimit: 360,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Which of the following best describes Cirq?",
                    options: [
                        { text: "Google's open-source framework for designing NISQ quantum circuits", isCorrect: true },
                        { text: "A quantum programming language that compiles to LLVM IR", isCorrect: false },
                        { text: "A classical neural network library with quantum-inspired layers", isCorrect: false },
                        { text: "A classical-only simulator with no path to real quantum hardware", isCorrect: false }
                    ],
                    explanation: "Cirq is Google's open-source Python framework for writing, simulating, and running quantum circuits on NISQ hardware. A common misconception is that it is simulation-only — in practice the same Cirq circuit can target simulators or Google hardware backends.",
                    difficulty: 2,
                    concept: "Cirq"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "What speedup does Grover's algorithm provide over classical unstructured search?",
                    options: [
                        { text: "Linear: O(N) to O(1)", isCorrect: false },
                        { text: "Quadratic: O(N) to O(\u221aN)", isCorrect: true },
                        { text: "Exponential: O(N) to O(log N)", isCorrect: false },
                        { text: "Constant-factor only: O(N) to O(N/2)", isCorrect: false }
                    ],
                    explanation: "Grover gives a quadratic speedup O(N) \u2192 O(\u221aN), which is provably optimal in the quantum query model. It is not exponential, and it is not a constant-factor improvement.",
                    difficulty: 2,
                    concept: "Grover Algorithm"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "What does this Cirq snippet produce?\n    q0, q1 = cirq.LineQubit.range(2)\n    circuit = cirq.Circuit(cirq.H(q0), cirq.CNOT(q0, q1), cirq.measure(q0, q1, key='m'))\n    cirq.Simulator().run(circuit, repetitions=1000).histogram(key='m')",
                    options: [
                        { text: "Roughly {0: 500, 3: 500} \u2014 a maximally entangled Bell pair measured in the computational basis (0=00, 3=11)", isCorrect: true },
                        { text: "Roughly {0: 250, 1: 250, 2: 250, 3: 250} \u2014 a uniform distribution", isCorrect: false },
                        { text: "Roughly {1: 500, 2: 500} \u2014 perfectly anti-correlated outcomes", isCorrect: false },
                        { text: "Always {3: 1000} \u2014 deterministic |11\u27e9", isCorrect: false }
                    ],
                    explanation: "H on q0 then CNOT(q0,q1) prepares |\u03a6\u207a\u27e9 = (|00\u27e9+|11\u27e9)/\u221a2. Measuring in the computational basis yields 00 or 11 with equal probability 1/2. Cirq's histogram key 'm' encodes bitstrings as integers, so 00\u21920 and 11\u21923. The {01,10} entries (1 and 2) never appear \u2014 the operational signature of entanglement from L7.",
                    difficulty: 3,
                    concept: "Cirq"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "You call `simulator.run(circuit, repetitions=10)` twice and get different histograms. How do you make the runs reproducible?",
                    options: [
                        { text: "Pass an explicit seed to the simulator, e.g. `cirq.Simulator(seed=42)` or `seed=np.random.default_rng(42)`", isCorrect: true },
                        { text: "Cirq results are already deterministic without a seed", isCorrect: false },
                        { text: "Cirq caches results between runs, so re-create the simulator", isCorrect: false },
                        { text: "Simulators cannot be made reproducible — only hardware histograms are repeatable", isCorrect: false }
                    ],
                    explanation: "Cirq simulators draw from a NumPy-backed random generator by default, so another run can produce different measurement results. Pass a seed — `cirq.Simulator(seed=42)` or a `numpy.random.Generator`/`RandomState` — for reproducible histograms. (`cirq.value.RNG` is an abstract protocol, not a constructor.)",
                    difficulty: 3,
                    concept: "NISQ Devices"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "In the 2-qubit Grover circuit, the diffusion operator is `H-H \u00b7 X-X \u00b7 CZ \u00b7 X-X \u00b7 H-H`. What is the geometric meaning of this sandwich?",
                    options: [
                        { text: "It is a reflection about the uniform superposition |s\u27e9, paired with the oracle (reflection about the marked subspace) to rotate the state toward the marked item", isCorrect: true },
                        { text: "It is a measurement of both qubits in the X basis", isCorrect: false },
                        { text: "It encodes a classical bit into a quantum phase", isCorrect: false },
                        { text: "It is just a no-op \u2014 the gates cancel pairwise", isCorrect: false }
                    ],
                    explanation: "H\u2297H maps |s\u27e9 to |00\u27e9, X\u2297X flips |0\u27e9 to |1\u27e9 so the central CZ acts as a multi-controlled phase flip about the marked-by-X basis, then X\u22a4X and H\u22a4H undo the basis change. Net effect: 2|s\u27e9\u27e8s| \u2212 I \u2014 a reflection about |s\u27e9. Combined with the oracle's reflection about the marked subspace, the two reflections compose to a rotation toward the target (L8).",
                    difficulty: 4,
                    concept: "Grover Algorithm"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "Which of these is the correct way to construct a 2-qubit CNOT gate in Cirq (control = q0, target = q1)?",
                    options: [
                        { text: "cirq.CNOT(q0, q1) \u2014 the canonical gate form", isCorrect: false },
                        { text: "cirq.cnot(q0, q1) \u2014 a lowercase alias", isCorrect: false },
                        { text: "cirq.X(q1).controlled_by(q0) \u2014 build the NOT then promote it to controlled", isCorrect: false },
                        { text: "Both A and C are valid Cirq syntax for a controlled-NOT (the lowercase cnot alias is not supported)", isCorrect: true }
                    ],
                    explanation: "Cirq supports both `cirq.CNOT(control, target)` directly and the more general `cirq.X(target).controlled_by(control)` (which generalises to any controlled-U). The lowercase `cirq.cnot` is not a valid alias. The controlled-by form is preferred when you need arbitrary controlled gates, not just the standard CNOT.",
                    difficulty: 2,
                    concept: "Cirq"
                },
                {
                    id: "q7",
                    type: "multi-select",
                    question: "This Cirq snippet builds a Bell pair: cirq.H(q0); cirq.CNOT(q0,q1). Select all TRUE statements:",
                    options: [
                        { text: "Histogram over 1000 runs shows ~500 for 0 (00) and ~500 for 3 (11)", isCorrect: true },
                        { text: "Outcomes 1 (01) and 2 (10) should be near zero for an ideal simulator", isCorrect: true },
                        { text: "Adding measurement before CNOT preserves entanglement", isCorrect: false },
                        { text: "cirq.cnot(q0,q1) lowercase is the preferred constructor", isCorrect: false }
                    ],
                    explanation: "Bell statistics: only 00/11 survive. Early measurement or wrong constructor breaks the entangler. Verify histogram before moving to Grover (L8/L10).",
                    difficulty: 3,
                    concept: "Cirq"
                }
                ,
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange Cirq Bell program in order:",
                    options: [
                        { text: "sim.run(circuit, repetitions=1000).histogram(key='m')", order: 2 },
                        { text: "q0,q1 = cirq.LineQubit.range(2)", order: 0 },
                        { text: "circuit = cirq.Circuit(cirq.H(q0), cirq.CNOT(q0,q1), cirq.measure(q0,q1,key='m'))", order: 1 }
                    ],
                    explanation: "Qubits, circuit, sample. Sampling before circuit is empty.",
                    difficulty: 2,
                    concept: "Cirq"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "A colleague wants reproducible Cirq simulator samples. Which approach is correct?",
                    options: [
                        { text: "Use `cirq.Simulator(seed=42)` (or `seed=np.random.default_rng(42)`) — results otherwise vary between runs", isCorrect: true },
                        { text: "Rely on Cirq's deterministic default — no seed is needed", isCorrect: false },
                        { text: "Use the `cirq.value.RNG` abstract class as a seed constructor", isCorrect: false },
                        { text: "Set `repetitions=0` so the simulator fixes the histogram", isCorrect: false }
                    ],
                    explanation: "Cirq simulation draws random measurement outcomes by default; supply an explicit seed for reproducible runs. `cirq.value.RNG` is an abstract protocol class, not a constructible RNG.",
                    difficulty: 3,
                    concept: "NISQ Devices"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "When prefer cirq.X(q1).controlled_by(q0) over cirq.CNOT?",
                    options: [
                        { text: "Need general controlled-U pattern beyond fixed CNOT", isCorrect: true },
                        { text: "Always slower so never", isCorrect: false },
                        { text: "Only for measurement", isCorrect: false },
                        { text: "Never valid syntax", isCorrect: false }
                    ],
                    explanation: "controlled_by generalizes to any U. CNOT is the X special case.",
                    difficulty: 3,
                    concept: "Cirq"
                },
                {
                    id: "q11",
                    type: "code-reading",
                    question: "What does this Cirq 1.x snippet print?",
                    code: "import cirq\nq0, q1 = cirq.LineQubit.range(2)\ncircuit = cirq.Circuit(cirq.X(q0), cirq.CNOT(q0, q1), cirq.measure(q0, q1, key=\"m\"))\nprint(cirq.Simulator().run(circuit, repetitions=100).histogram(key=\"m\"))",
                    options: [
                        { text: "Counter({3: 100}) — both qubits are |1⟩ and '11' in binary is 3", isCorrect: true },
                        { text: "Counter({0: 100}) — the simulator starts in |00⟩ and CNOT undoes the X", isCorrect: false },
                        { text: "Counter({1: 100}) — measuring two qubits returns a single bit", isCorrect: false },
                        { text: "Counter({3: 50, 0: 50}) — the circuit prepares a superposition", isCorrect: false }
                    ],
                    explanation: "X(q0) sets q0 = |1⟩ and CNOT(q0 -> q1) flips q1 to |1⟩, so the final state is |11⟩. Cirq's histogram maps the two-bit measurement string q0q1 = '11' to the integer 3, so all 100 repetitions land on 3.",
                    difficulty: 2,
                    concept: "Cirq"
                }
            ]
        },
        
        animation: {
            type: "gate-simulator",
            title: "Cirq Circuit Builder",
            description: "Build Cirq circuits with GridQubit layouts.",
            controls: ["selectGate", "applyGate", "showNoise", "reset"]
        }
    };
    
    // Expert Level (Level 4)
    COURSE_DATA.levels.expert.lessons.practical_pennylane = {
        id: "practical_pennylane",
        title: "Hands-on PennyLane",
        subtitle: "Quantum Machine Learning with Xanadu",
        level: "expert",
        number: 15,
        estimatedTime: 75,
        difficulty: 4,
        prerequisites: ["quantum_genai_intro"],
        lastReviewed: "2026-12",
        sources: ["PennyLane 0.45 docs", "PennyLane 2.0 beta notes (Dec 2026)"],
        unlocked: false,
        
        content: `
            <p><em>Code verified against PennyLane 0.45.1 (December 2026). PennyLane 2.0 beta (Dec 2026) adds Catalyst/qjit compilation.</em></p>
            <div class="lesson-section">
                <h3>🌿 PennyLane Overview</h3>
                <p><strong>PennyLane</strong> is Xanadu's framework for quantum machine learning.</p>
                <ul>
                    <li>Quantum neural networks</li>
                    <li>Automatic differentiation</li>
                    <li>Multiple backends (Qiskit, Cirq, Braket, etc.)</li>
                    <li>Hybrid quantum-classical models</li>
                    <li>PyTorch, JAX and autograd interfaces (the TensorFlow interface was deprecated in v0.43 and dropped in v0.44, Jan 2026); PennyLane 2.0 beta adds Catalyst/qjit compilation — this lesson targets PennyLane 0.45.x</li>
                </ul>
                <p><strong>Installation:</strong></p>
                <pre style="background: var(--code-bg); padding: 1rem; border-radius: 4px;">pip install pennylane pennylane-lightning</pre>
            </div>
            
            <div class="lesson-section">
                <h3>🧠 Quantum Machine Learning Basics</h3>
                <p><strong>Core concepts:</strong> QNode, Device, Parameterized Quantum Circuit (PQC)</p>
                ${LIBRARY_GUIDES.pennylane.helloWorld}
            </div>
            
            <div class="lesson-section">
                <h3>🚀 Practical Exercise: Parameterized Circuit Evaluation (VQC building block)</h3>
                <p>Evaluate a parameterized circuit and its expectation values. This is the core of a variational quantum classifier; a full VQC adds a labelled dataset, a cost function, and a training loop (see L14/L26).</p>
                ${createCodeBlock(`
import pennylane as qp
from pennylane import numpy as np

# Create device (swap to "lightning.qubit" for larger simulations when wheels exist)
dev = qp.device("default.qubit", wires=4)

# Define circuit
@qp.qnode(dev, interface="autograd")
def circuit(inputs, weights):
    # Data encoding
    for i in range(2):
        qp.RY(np.pi * inputs[i], wires=i)

    # Trainable parameters
    for i in range(2):
        qp.RY(weights[i], wires=i)

    # Entanglement
    qp.CNOT(wires=[0, 1])
    qp.CNOT(wires=[1, 2])

    # Measurement
    return [qp.expval(qp.PauliZ(i)) for i in range(2)]

# Test a forward evaluation
weights = np.array([0.1, 0.2], requires_grad=True)
inputs = np.array([0.3, 0.4])
result = circuit(inputs, weights)
print("Circuit expectation values:", result)
            `, 'python', 'Parameterized Circuit Evaluation')}
            </div>
            
            <div class="lesson-section">
                <h3>\uD83D\uDCA1 Performance Tips</h3>
                <ul>
                    <li>Use <code>lightning.qubit</code> for fastest simulation</li>
                    <li>Limit number of trainable parameters</li>
                    <li>Use batch execution with <code>qp.execute()</code></li>
                    <li>Choose appropriate device for your task</li>
                </ul>
            </div>

            <div class="lesson-section">
                <h3>\u26A0\uFE0F Errors you\u2019ll hit</h3>
                <ul>
                    <li><strong>Weights won\u2019t update under autograd:</strong> you forgot <code>requires_grad=True</code>. Use <code>from pennylane import numpy as np; w = np.array([...], requires_grad=True)</code>.</li>
                    <li><strong><code>WireError</code> at execution:</strong> your <code>qp.device(..., wires=N)</code> was sized for an older ansatz. Resize the device (or use <code>wires=range(N)</code>) to match the new circuit width.</li>
                    <li><strong>Slow with <code>default.qubit</code> at 10+ qubits:</strong> switch to <code>lightning.qubit</code> (C++ simulator) \u2014 often 10\u2013100\u00d7 faster for statevector work.</li>
                    <li><strong>Shot noise drowns gradients:</strong> at low shots, parameter-shift gradients have variance \u2248 1/shots. Average over more shots or more unbiased gradients rather than tuning the optimiser.</li>
                    <li><strong>Interface / autodiff conflicts:</strong> pick one ML interface (autograd <em>or</em> Torch <em>or</em> JAX — the TensorFlow interface was dropped in v0.44) per training run and declare it in <code>@qp.qnode(dev, interface='...')</code>. Mixing produces silent wrong gradients.</li>
                </ul>
            </div>
        `,
        
        concepts: ["PennyLane", "Quantum Machine Learning", "QNode", "Parameterized Quantum Circuit"],
        
        quiz: {
            id: "practical_pennylane_quiz",
            title: "PennyLane Practical Quiz",
            passingScore: 85,
            timeLimit: 480,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "What is a QNode in PennyLane?",
                    options: [
                        { text: "A quantum circuit bound to a device and wrapped to expose its parameters for automatic differentiation (gradient-understandable entry point)", isCorrect: true },
                        { text: "A single forward-pass quantum layer in a Keras Sequential model", isCorrect: false },
                        { text: "An alias for the classical simulator backend", isCorrect: false },
                        { text: "A compiled C-extension that runs circuits faster", isCorrect: false }
                    ],
                    explanation: "A QNode (quantum node) binds a quantum function (the circuit) to a device (simulator or hardware) and declares which parameters are trainable, so PennyLane can compute gradients via parameter-shift or the chosen interface (autograd / Torch / JAX; the TensorFlow interface was dropped in v0.44). It is the bridge from circuit to ML.",
                    difficulty: 2,
                    concept: "QNode"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "What is the parameter-shift rule (used by PennyLane to differentiate parameterised gates)?",
                    options: [
                        { text: "\u2202\u27e8\u0124\u27e9/\u2202\u03b8 = [\u27e8\u0124\u27e9(\u03b8+\u03c0/2) \u2212 \u27e8\u0124\u27e9(\u03b8\u2212\u03c0/2)] / 2 \u2014 exact for gates whose generator has two distinct eigenvalues", isCorrect: true },
                        { text: "A classical finite-difference with tiny \u03b5, giving approximate gradients for any gate", isCorrect: false },
                        { text: "A numerical gradient optimiser like Adam, baked into PennyLane", isCorrect: false },
                        { text: "A heuristic with no formal guarantee \u2014 used only when nothing else works", isCorrect: false }
                    ],
                    explanation: "For a gate exp(-i\u03b8P) where P is a Pauli generator with eigenvalues \u00b11, the gradient of an expectation value satisfies \u2202\u27e8\u0124\u27e9/\u2202\u03b8 = [\u27e8\u0124\u27e9(\u03b8+\u03c0/2) \u2212 \u27e8\u0124\u27e9(\u03b8\u2212\u03c0/2)]/2 \u2014 exactly, independent of shot noise. This is the parameter-shift rule; PennyLane uses it by default for applicable gates (R_x, R_y, R_z, CR_z, ...).",
                    difficulty: 3,
                    concept: "QNode"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "You wrote `dev = qp.device(\"default.qubit\", wires=2)` but your circuit uses `qp.PauliX(wires=3)`. What happens?",
                    options: [
                        { text: "PennyLane raises a WireError / unfilled-wire error at execution \u2014 the device has only wires {0, 1}", isCorrect: true },
                        { text: "PennyLane silently pads the device up to wire 3", isCorrect: false },
                        { text: "PennyLane renumbers wire 3 to wire 0 automatically", isCorrect: false },
                        { text: "Nothing \u2014 PennyLane does not track wire counts", isCorrect: false }
                    ],
                    explanation: "`default.qubit` allocates exactly `wires` wires. Referencing a wire outside that set raises a device error at draw or execution. Common newcomer trap: increasing an ansatz width but forgetting to update the device's `wires=N`. Use `wires=range(N)` or a fresh `qp.device(...)` matching the new circuit.",
                    difficulty: 2,
                    concept: "Parameterized Quantum Circuit"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Which PennyLane device is recommended for fastest classical simulation of moderate-size circuits?",
                    options: [
                        { text: "\"lightning.qubit\" \u2014 a high-performance C++ simulator, the recommended default for >2-3 qubits", isCorrect: true },
                        { text: "\"default.qubit\" \u2014 pure-Python, slower but best for tiny circuits and debugging only", isCorrect: false },
                        { text: "\"default.mixed\" \u2014 density-matrix simulator, fastest for any size", isCorrect: false },
                        { text: "\"qiskit.aer\" \u2014 always faster than native PennyLane simulators", isCorrect: false }
                    ],
                    explanation: "`lightning.qubit` (in `pennylane-lightning`) is a C++ statevector simulator that is the recommended default for moderate-size circuits. `default.qubit` (pure Python) is fine for 1-2 qubits and for debugging but slow at 10+ qubits. `default.mixed` is for density-matrix / mixed-state (noise) work and has a higher memory cost (~4^n).",
                    difficulty: 2,
                    concept: "PennyLane"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "A common PennyLane training gotcha: you wrote `weights = np.array([0.1, 0.2])` and gradient descent doesn't update it. What is the most likely cause and fix?",
                    options: [
                        { text: "You forgot `requires_grad=True` on the trainable parameter. Use `qp.numpy.array([0.1, 0.2], requires_grad=True)` so autograd tracks gradients", isCorrect: true },
                        { text: "PennyLane cannot do gradient descent at all \u2014 use PyTorch", isCorrect: false },
                        { text: "The weights must be Python floats, not numpy arrays", isCorrect: false },
                        { text: "You must call `weights.train()` first", isCorrect: false }
                    ],
                    explanation: "PennyLane's autograd, like PyTorch, needs the trainable flag. The idiomatic PennyLane pattern is `from pennylane import numpy as np; weights = np.array([0.1, 0.2], requires_grad=True)`. Without `requires_grad=True`, autograd treats weights as constants and never updates them \u2014 a silent no-train bug. Use the relevant interface flag in Torch / JAX backends instead (the TensorFlow interface was dropped in v0.44).",
                    difficulty: 3,
                    concept: "QNode"
                },
                {
                    id: "q6",
                    type: "multi-select",
                    question: "Select all TRUE statements about QNodes (select all that apply):",
                    options: [
                        { text: "QNode binds a circuit + device + interface (autograd/Torch/JAX)", isCorrect: true },
                        { text: "Parameters need requires_grad=True to train under autograd", isCorrect: true },
                        { text: "QNode executes without a device", isCorrect: false },
                        { text: "Mixing interfaces in one run gives silently correct gradients", isCorrect: false }
                    ],
                    explanation: "Device + interface are mandatory; mixing gives wrong gradients. See Errors-you-will-hit box.",
                    difficulty: 3,
                    concept: "QNode"
                },
                {
                    id: "q7",
                    type: "ordering",
                    question: "Arrange a PennyLane training step in order:",
                    options: [
                        { text: "Optimizer updates weights", order: 2 },
                        { text: "QNode executes circuit on device", order: 0 },
                        { text: "Estimate cost + parameter-shift gradients", order: 1 }
                    ],
                    explanation: "Execute, estimate, update. Updating before execution has no signal.",
                    difficulty: 2,
                    concept: "Parameterized Quantum Circuit"
                },
                {
                    id: "q8",
                    type: "multiple-choice",
                    question: "WireError at execution usually means?",
                    options: [
                        { text: "Device wires mismatch ansatz width; resize device or wires=range(N)", isCorrect: true },
                        { text: "Quantum hardware is offline", isCorrect: false },
                        { text: "Gradients are too large", isCorrect: false },
                        { text: "PennyLane is not installed", isCorrect: false }
                    ],
                    explanation: "Most common newcomer error. Match device size to circuit width.",
                    difficulty: 2,
                    concept: "PennyLane"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Slow with default.qubit at 10+ qubits. What first?",
                    options: [
                        { text: "Switch to lightning.qubit (C++), often 10-100x for statevector", isCorrect: true },
                        { text: "Add more parameters", isCorrect: false },
                        { text: "Reduce shots to 1", isCorrect: false },
                        { text: "Use more devices", isCorrect: false }
                    ],
                    explanation: "Simulator choice dominates. Then batch with qp.execute and limit parameters.",
                    difficulty: 2,
                    concept: "Quantum Machine Learning"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Shot noise drowns gradients. What helps?",
                    options: [
                        { text: "More shots / more unbiased gradient samples, not optimizer tuning", isCorrect: true },
                        { text: "Larger learning rate", isCorrect: false },
                        { text: "Deeper ansatz", isCorrect: false },
                        { text: "Fewer qubits", isCorrect: false }
                    ],
                    explanation: "Variance ~1/shots. Average it down before blaming the optimizer.",
                    difficulty: 3,
                    concept: "Parameterized Quantum Circuit"
                }
            ]
        },
        
        animation: {
            type: "gate-simulator",
            title: "PennyLane Circuit Designer",
            description: "Build parameterized quantum circuits for ML.",
            controls: ["addParameter", "addLayer", "showGradient", "reset"]
        }
    };
    
    COURSE_DATA.levels.expert.lessons.practical_tfq = {
        id: "practical_tfq",
        title: "Hands-on TensorFlow Quantum",
        subtitle: "Quantum ML with Google's Framework",
        level: "expert",
        number: 16,
        estimatedTime: 60,
        difficulty: 4,
        prerequisites: ["practical_pennylane"],
        lastReviewed: "2026-12",
        sources: ["TensorFlow Quantum 0.7.6 API docs", "TFQ GitHub README (legacy status)", "PyPI tensorflow-quantum 0.7.6 pins"],
        unlocked: false,
        
        content: `
            <div class="lesson-section" style="border-left: 4px solid #f97316; padding: 0.75rem 1rem; background: rgba(249,115,22,0.09);">
                <strong>⚠️ Legacy library notice (verified Dec 2026):</strong> TensorFlow Quantum is <strong>community-maintained</strong> and “not an officially supported Google product”. The current release (0.7.6, Feb 2026) pins TensorFlow 2.18.1, legacy Keras 2 (<code>TF_USE_LEGACY_KERAS=1</code>) and Cirq 1.5.0. For new projects prefer <strong>PennyLane</strong>, <strong>Qiskit Machine Learning</strong>, or <strong>CUDA-Q</strong>; use TFQ only to reproduce legacy TF/Keras research.
            </div>
            <div class="lesson-section">
                <h3>🤖 TensorFlow Quantum Overview</h3>
                <p><strong>TFQ</strong> integrates quantum circuits into TensorFlow models. It pioneered quantum layers in Keras, but it is now a <strong>legacy</strong> stack: community-maintained, pinned to TensorFlow 2.18.1 + legacy Keras 2, and not an officially supported Google product.</p>
                <ul>
                    <li>Quantum layers in Keras models (<code>tfq.layers.PQC</code>, <code>Expectation</code>)</li>
                    <li>Differentiable quantum circuits</li>
                    <li>Quantum data encoded as serialised circuit tensors</li>
                    <li>Cirq 1.5.0 integration (pinned)</li>
                </ul>
                <p><strong>Installation (reproducible pins):</strong></p>
                <pre style="background: var(--code-bg); padding: 1rem; border-radius: 4px;">pip install "tensorflow==2.18.1" "tensorflow-quantum==0.7.6" "cirq-core==1.5.0" sympy
export TF_USE_LEGACY_KERAS=1   # TFQ requires Keras 2, not Keras 3</pre>
            </div>
            
            <div class="lesson-section">
                <h3>🎯 Quantum Layers in TensorFlow</h3>
                ${LIBRARY_GUIDES.tfq.helloWorld}
            </div>
            
            <div class="lesson-section">
                <h3>🚀 Practical Exercise: Hybrid Quantum-Classical Model</h3>
                <p>Circuit-string inputs → trainable PQC layer → classical Keras head. (Classical layers cannot feed floats directly into <code>State()</code>/<code>PQC</code>: the quantum segment consumes serialised circuits — encode data into circuits first, e.g. data re-uploading.)</p>
                ${createCodeBlock(`
import os
os.environ.setdefault("TF_USE_LEGACY_KERAS", "1")
import sympy
import cirq
import tensorflow as tf
import tensorflow_quantum as tfq

qubits = cirq.GridQubit.rect(1, 2)
theta = sympy.Symbol("theta")

# Model circuit: trainable rotation + entangler; operators define the readout
model_circuit = cirq.Circuit(
    cirq.ry(theta).on(qubits[0]),
    cirq.CNOT(qubits[0], qubits[1]),
)
operators = [cirq.Z(qubits[0])]

# Input: serialized circuits (tf.string). PQC: expectation value per operator.
model = tf.keras.Sequential([
    tf.keras.layers.Input(shape=(), dtype=tf.string),
    tfq.layers.PQC(model_circuit, operators=operators),
    tf.keras.layers.Dense(1, activation="sigmoid"),
])

# Example batch: circuits without free parameters = "quantum data"
x = tfq.convert_to_tensor([cirq.Circuit(), cirq.Circuit(cirq.X(qubits[0]))])
print("Forward pass:", model(x).numpy())
            `, 'python', 'Hybrid Quantum-Classical Model')}
            </div>
            
            <div class="lesson-section">
                <h3>\uD83D\uDD04 Migration paths for new QML projects</h3>
                <ul>
                    <li><strong>PennyLane</strong> \u2014 actively developed; PyTorch/JAX/autograd interfaces (see L15).</li>
                    <li><strong>Qiskit Machine Learning</strong> \u2014 VQC/QSVM building blocks on Qiskit 2.x (see L9/L20).</li>
                    <li><strong>CUDA-Q</strong> \u2014 GPU-first hybrid kernels on cuQuantum for larger simulations.</li>
                </ul>
                <p><em>TFQ hardware access is not needed for this lesson: run everything above with <code>backend="noiseless"</code> locally.</em></p>
            </div>

            <div class="lesson-section">
                <h3>\u26A0\uFE0F Errors you\u2019ll hit</h3>
                <ul>
                    <li><strong>Import error <code>undefined symbol: _ZT...</code>:</strong> TF/TFQ version mismatch \u2014 the TFQ wheel is built against a specific TensorFlow ABI. Pin TF 2.18.1 + TFQ 0.7.6 + cirq-core 1.5.0 per the release pins above.</li>
                    <li><strong><code>Input(shape=(), dtype=tf.dtypes.string)</code> surprised you:</strong> TFQ represents Cirq circuits as serialised <code>tf.string</code> tensors, not floats. The data point entering the quantum layer is the circuit itself.</li>
                    <li><strong><code>tfq.layers.State()</code> vs <code>PQC()</code> confusion:</strong> State returns the output state vectors (no measurement); PQC returns expectation values of given operators after parameterised gates.</li>
                    <li><strong>Slow training at scale:</strong> circuit simulation is the bottleneck. Drop to fewer qubits / smaller depth during development; use analytic gradients (<code>differentiator=tfq.differentiators.ParameterShift())</code>) for shot-noise-aware training.</li>
                </ul>
            </div>
        `,
        
        concepts: ["TensorFlow Quantum", "Quantum Layers", "Hybrid Models", "TFQ"],
        
        quiz: {
            id: "practical_tfq_quiz",
            title: "TensorFlow Quantum Quiz",
            passingScore: 85,
            timeLimit: 400,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "What is the main purpose of TensorFlow Quantum (TFQ)?",
                    options: [
                        { text: "Integrate quantum circuits (built in Cirq) as differentiable layers inside TensorFlow / Keras models", isCorrect: true },
                        { text: "Replace TensorFlow with quantum computing for all deep learning", isCorrect: false },
                        { text: "Provide a quantum programming language that compiles directly to hardware", isCorrect: false },
                        { text: "Replace Cirq with a Keras-native circuit builder", isCorrect: false }
                    ],
                    explanation: "TFQ bridges Cirq (for circuit construction/simulation) and TensorFlow (for ML and autodiff). Circuits become Keras layers so classical + quantum parameters train jointly via standard TensorFlow optimisers.",
                    difficulty: 2,
                    concept: "TensorFlow Quantum"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Which TFQ layer converts a batch of Cirq circuits into the corresponding batch of output states (no measurement), enabling a full-state pipeline?",
                    options: [
                        { text: "tfq.layers.State()", isCorrect: true },
                        { text: "tfq.layers.PQC()", isCorrect: false },
                        { text: "tfq.layers.AddCircuit()", isCorrect: false },
                        { text: "tfq.layers.Circuit()", isCorrect: false }
                    ],
                    explanation: "`tfq.layers.State()` returns the output state of each circuit in the batch (before any measurement). Used when the next layer needs the full state vector (e.g. as input to another circuit). `tfq.layers.PQC` returns expectation values of given operators after parameterised gates.",
                    difficulty: 3,
                    concept: "Quantum Layers"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "In TFQ, what does the model input shape look like for a quantum layer? (What dtype and shape do quantum circuits have in the TF graph?)",
                    options: [
                        { text: "tf.string with shape () or (batch,); each element is a serialised Cirq circuit string", isCorrect: true },
                        { text: "tf.float32 with shape (n_qubits,)", isCorrect: false },
                        { text: "tf.int8 with shape (n_gates, 2) \u2014 one row per (gate, qubit) pair", isCorrect: false },
                        { text: "tf.bool with shape (n_qubits) \u2014 the bitstring of measured values", isCorrect: false }
                    ],
                    explanation: "TFQ serialises Cirq circuits as `tf.string` tensors with shape `()` (single circuit) or `(batch,)` (a batch). This often trips newcomers used to float32 tensors. The Input layer is typically `tf.keras.layers.Input(shape=(), dtype=tf.dtypes.string)`.",
                    difficulty: 3,
                    concept: "Hybrid Models"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Why is the hybrid classical-then-quantum example model input layer declared `dtype=tf.dtypes.string` rather than a float?",
                    options: [
                        { text: "Because the quantum PQC layer in TFQ takes serialised Cirq circuits (tf.string) as its input, not raw numerical features; classical pre-processing produces circuit strings as the bridge", isCorrect: true },
                        { text: "Because quantum circuits can only process strings, not numbers", isCorrect: false },
                        { text: "Because TFQ forbids float inputs entirely", isCorrect: false },
                        { text: "For backwards compatibility with Keras 1.x only", isCorrect: false }
                    ],
                    explanation: "The data point that goes into the quantum layer is a Cirq circuit (encoded into the data itself via data-reuploading or feature maps); TFQ represents that circuit as a `tf.string`. A typical hybrid model: classical Dense layers produce floats, a ConvertToPQC-like layer turns them into circuit strings, then PQC layers expect `tf.string`. The string dtype is the boundary marker between the classical and quantum segments of the graph.",
                    difficulty: 3,
                    concept: "Hybrid Models"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "Common TFQ setup error: `pip install tensorflow-quantum` succeeds but `import tensorflow_quantum as tfq` fails with `undefined symbol: _ZT...` on your Linux box. What is the most likely cause and fix?",
                    options: [
                        { text: "TFQ is built against a specific TensorFlow version; install the matching TF wheel (`pip install tensorflow==<tfq-required-version>`) per the TFQ release matrix", isCorrect: true },
                        { text: "Upgrade Python 3.13 \u2014 TFQ only supports latest Python", isCorrect: false },
                        { text: "Switch to Cirq only and drop TFQ \u2014 TFQ cannot run on Linux", isCorrect: false },
                        { text: "Build TFQ from source; there is no release wheel matrix", isCorrect: false }
                    ],
                    explanation: "TFQ is compiled against a specific TensorFlow ABI, so an undefined-symbol import error almost always means a TF-version mismatch. TFQ 0.7.6 (Feb 2026) pins TensorFlow 2.18.1, legacy Keras 2 (TF_USE_LEGACY_KERAS=1) and cirq-core 1.5.0. Pin the whole stack from the release metadata; from-source builds are needed only for unsupported combinations.",
                    difficulty: 2,
                    concept: "TensorFlow Quantum"
                },
                {
                    id: "q6",
                    type: "multi-select",
                    question: "Select all TRUE statements about TFQ inputs (select all that apply):",
                    options: [
                        { text: "Circuits enter as tf.string tensors (serialized Cirq circuits)", isCorrect: true },
                        { text: "tfq.layers.PQC returns expectations; tfq.layers.State returns state vectors", isCorrect: true },
                        { text: "TFQ layers accept raw floats as circuits", isCorrect: false },
                        { text: "State and PQC are interchangeable with no semantic change", isCorrect: false }
                    ],
                    explanation: "String-tensor surprise is the top newcomer error. State vs PQC determines downstream layers.",
                    difficulty: 3,
                    concept: "Quantum Layers"
                },
                {
                    id: "q7",
                    type: "ordering",
                    question: "Arrange a TFQ hybrid model in order:",
                    options: [
                        { text: "Keras dense head + optimizer step", order: 2 },
                        { text: "Encode data as Cirq circuits (tf.string)", order: 0 },
                        { text: "PQC layer + expectation readout", order: 1 }
                    ],
                    explanation: "Circuits in, expectations out, classical head learns. Floats-in bypasses the quantum layer.",
                    difficulty: 3,
                    concept: "Hybrid Models"
                },
                {
                    id: "q8",
                    type: "multiple-choice",
                    question: "Import error undefined symbol _ZT... usually means?",
                    options: [
                        { text: "TF/TFQ ABI mismatch; pin TF to TFQ release matrix", isCorrect: true },
                        { text: "Cirq is missing", isCorrect: false },
                        { text: "GPU is required", isCorrect: false },
                        { text: "Python version is too new for strings", isCorrect: false }
                    ],
                    explanation: "Wheel built against specific TF ABI. Pin versions per release matrix.",
                    difficulty: 2,
                    concept: "TensorFlow Quantum"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Slow TFQ training at scale. What first?",
                    options: [
                        { text: "Shrink qubits/depth for dev; use analytic ParameterShift differentiator", isCorrect: true },
                        { text: "Increase batch to full dataset", isCorrect: false },
                        { text: "Add more observables", isCorrect: false },
                        { text: "Remove differentiator", isCorrect: false }
                    ],
                    explanation: "Simulation is the bottleneck. Develop small, scale cautiously.",
                    difficulty: 3,
                    concept: "Hybrid Models"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "When should you use tfq.layers.State over PQC?",
                    options: [
                        { text: "Next layer needs full state vector (e.g. feed into another circuit)", isCorrect: true },
                        { text: "Always; State is faster", isCorrect: false },
                        { text: "Never; State is deprecated", isCorrect: false },
                        { text: "Only for measurement", isCorrect: false }
                    ],
                    explanation: "State preserves amplitudes; PQC collapses to expectations. Choose by downstream need.",
                    difficulty: 3,
                    concept: "TFQ"
                }
            ]
        },
        
        animation: {
            type: "gate-simulator",
            title: "TFQ Circuit Designer",
            description: "Design quantum circuits as TensorFlow layers.",
            controls: ["addQuantumLayer", "trainModel", "showGradients", "reset"]
        }
    };
    
    COURSE_DATA.levels.expert.lessons.practical_braket = {
        id: "practical_braket",
        title: "Hands-on Amazon Braket",
        subtitle: "Multi-Provider Quantum Computing",
        level: "expert",
        number: 17,
        estimatedTime: 60,
        difficulty: 4,
        prerequisites: ["practical_qiskit"],
        lastReviewed: "2026-12",
        sources: ["Amazon Braket SDK 1.129 docs", "AWS Braket device list (verified 2026-12)"],
        unlocked: false,
        
        content: `
            <div class="lesson-section">
                <h3>☁️ Amazon Braket Overview</h3>
                <p><strong>Amazon Braket</strong> provides one SDK and API across multiple quantum hardware providers. Current fleet (verified Dec 2026):</p>
                <ul>
                    <li><strong>IQM Garnet</strong> and <strong>IQM Emerald:</strong> Superconducting gate-model QPUs (20 / 54 qubits)</li>
                    <li><strong>AQT IBEX-Q1:</strong> Trapped-ion gate-model QPU</li>
                    <li><strong>QuEra Aquila:</strong> Neutral-atom analog quantum processor (Hamiltonian simulation, not a gate-model QPU)</li>
                    <li><strong>Rigetti Cepheus-1-108Q:</strong> Superconducting gate-model QPU (108 qubits)</li>
                    <li><strong>IonQ Forte / Forte-Enterprise:</strong> Trapped-ion gate-model QPUs (36 qubits; all-to-all connectivity)</li>
                    <li><strong>Amazon SV1:</strong> Managed statevector simulator (TN1 retired Jun 2026)</li>
                </ul>
                <p><em>Departed/retired: D-Wave (left Nov 2022), Xanadu (left 2023), OQC Lucy (retired Jun 2024), IonQ Harmony/Aria (retired 2024–26), Rigetti Ankaa-3 (retired Nov 2026). Always call <code>AwsDevice.get_devices()</code> before coding against a device.</em></p>
                <p><strong>Installation:</strong></p>
                <pre style="background: var(--code-bg); padding: 1rem; border-radius: 4px;">pip install amazon-braket-sdk   # verified with 1.129.0 (Dec 2026)</pre>
            </div>
            
            <div class="lesson-section">
                <h3>🎯 Basic Usage</h3>
                ${LIBRARY_GUIDES.braket.helloWorld}
                <p><strong>Key Classes:</strong> Circuit, Device, Task, Result</p>
            </div>
            
            <div class="lesson-section">
                <h3>\u2601\uFE0F AWS Integration</h3>
                ${CLOUD_GUIDES.aws.setup}
                ${CLOUD_GUIDES.aws.example}
            </div>

            <div class="lesson-section">
                <h3>\u26A0\uFE0F Errors you\u2019ll hit</h3>
                <ul>
                    <li><strong>Unexpected Braket bill:</strong> hardware tasks are priced per shot and per task. Set <code>shots=</code> explicitly to the statistical resolution you need and check the device's current pricing/queue before submitting; <code>LocalSimulator</code> is free.</li>
                    <li><strong><code>AccessDeniedException</code> on <code>AwsDevice</code>:</strong> your AWS account lacks <code>braket:Get*</code> / <code>braket:CreateQuantumTask</code> IAM perms and/or the S3 bucket for results isn\u2019t configured. Run <code>aws configure</code> + attach the Braket managed policy.</li>
                    <li><strong><code>LocalSimulator</code> vs <code>AwsDevice</code> mistake:</strong> only <code>AwsDevice</code> bill and queue. Verify which one your code instantiates before committing to a long batch run.</li>
                    <li><strong>Hardware runs gated / cancelled:</strong> hardware queues can be hours long. Use <code>task.cancel()</code> early if you spot a bug; persist <code>task.arn</code> so you can <code>QuantumTask(arn)</code> reload a long-running task across sessions.</li>
                </ul>
            </div>
        `,
        
        concepts: ["Amazon Braket", "Multi-Provider", "AWS Integration"],
        
        quiz: {
            id: "practical_braket_quiz",
            title: "Amazon Braket Quiz",
            passingScore: 85,
            timeLimit: 360,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Which Braket-accessible provider offers a neutral-atom analog quantum processor (rather than a gate-model QPU) as of late 2026?",
                    options: [
                        { text: "QuEra Aquila (neutral-atom analog quantum processor)", isCorrect: true },
                        { text: "IonQ Forte (trapped-ion gate-model)", isCorrect: false },
                        { text: "IQM Garnet (superconducting gate-model)", isCorrect: false },
                        { text: "Rigetti Cepheus-1-108Q (superconducting gate-model)", isCorrect: false }
                    ],
                    explanation: "QuEra's Aquila is a neutral-atom analog Hamiltonian simulator on Braket; IonQ and AQT are trapped-ion gate-model providers, and IQM and Rigetti are superconducting gate-model. D-Wave (annealing) left Braket in Nov 2022 and Xanadu left in 2023.",
                    difficulty: 2,
                    concept: "Amazon Braket"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "What is Amazon Braket's main advantage over a single-provider cloud?",
                    options: [
                        { text: "A unified API surface across multiple hardware technologies (superconducting, trapped ion, neutral-atom analog) and a managed simulator, so you can benchmark the same circuit on different backends", isCorrect: true },
                        { text: "It is the only quantum computing service with hardware", isCorrect: false },
                        { text: "It always has the largest qubit count of any provider", isCorrect: false },
                        { text: "Braket replaces the need for Qiskit and Cirq", isCorrect: false }
                    ],
                    explanation: "Braket's value proposition is multi-provider access (IQM, AQT, QuEra, Rigetti, IonQ, plus Amazon's SV1 simulator) behind one SDK. You keep your circuit and switch `AwsDevice` ARNs to benchmark, with per-shot pricing and no need to maintain five separate provider packages. The lineup changes \u2014 check current devices before coding.",
                    difficulty: 2,
                    concept: "Multi-Provider"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "What does the Braket snippet `device = LocalSimulator(); task = device.run(circuit, shots=1024)` keep locally vs. send to AWS?",
                    options: [
                        { text: "Everything runs locally \u2014 LocalSimulator() uses the bundled simulator; nothing is sent to AWS until you swap to AwsDevice(...)", isCorrect: true },
                        { text: "Circuit execution runs on AWS; only result parsing is local", isCorrect: false },
                        { text: "Shots are local but the circuit text is uploaded for billing", isCorrect: false },
                        { text: "LocalSimulator runs only classical annealing, not gate circuits", isCorrect: false }
                    ],
                    explanation: "`LocalSimulator()` uses the local (in-process) simulator that ships with the Braket SDK \u2014 free, fast, no AWS account needed. Switching to `AwsDevice(\"arn:aws:braket:::device/...\")` sends the circuit to AWS-managed simulators (SV1) or real hardware. Useful pattern: develop on LocalSimulator, swap ARN for production runs.",
                    difficulty: 2,
                    concept: "AWS Integration"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "You call `circuit.measure([0, 1], basis=['Z', 'Z'], target=[0, 1])` in Braket and get a TypeError. What is the correct call?",
                    options: [
                        { text: "circuit.measure([0, 1]) \u2014 measure(target_qubits) takes only target qubits; use a ResultType/expectation for arbitrary-basis readout", isCorrect: true },
                        { text: "circuit.measure(qubits=[0, 1], basis=['Z', 'Z'])", isCorrect: false },
                        { text: "circuit.measure([0, 1], observables=[cirq.Z])", isCorrect: false },
                        { text: "circuit.measure([0, 1], target=[0, 1])", isCorrect: false }
                    ],
                    explanation: "The Braket SDK's `Circuit.measure(target_qubits)` records a computational-basis (Z) measurement on the listed target qubits \u2014 there are no `basis=`/`target=` keyword arguments. For arbitrary-basis expectations attach a result type such as `Expectation(observable=...)` via `circuit.expectation(...)` (or run with result types).",
                    difficulty: 2,
                    concept: "AWS Integration"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "Which Braket device would minimise transpilation loss for a small (2-3 qubit) variational circuit that needs dense (all-to-all) two-qubit connectivity?",
                    options: [
                        { text: "IonQ \u2014 trapped-ion devices have native all-to-all connectivity, so dense 2-3 qubit circuits need no SWAP insertions", isCorrect: true },
                        { text: "D-Wave \u2014 annealers handle any variational gate circuit", isCorrect: false },
                        { text: "Rigetti \u2014 its nearest-neighbour layout handles arbitrary circuits directly", isCorrect: false },
                        { text: "SV1 (the simulator) \u2014 but transpilation cost is irrelevant to hardware runs", isCorrect: false }
                    ],
                    explanation: "IonQ's trapped-ion devices offer all-to-all connectivity between qubits, so dense circuits avoid SWAP-gate insertion overhead (which degrades fidelity). Rigetti's superconducting topology is nearest-neighbour, requiring SWAP routing for arbitrary connectivity. SV1 is a simulator (no transpilation loss, but also no hardware insight). D-Wave is annealing, not gate-model \u2014 wrong tool for VQC circuits.",
                    difficulty: 3,
                    concept: "Multi-Provider"
                },
                {
                    id: "q6",
                    type: "multi-select",
                    question: "Select all TRUE statements about Braket cost/queue hygiene (select all that apply):",
                    options: [
                        { text: "Set shots= explicitly and check device pricing/queue; hardware tasks bill per shot/task", isCorrect: true },
                        { text: "LocalSimulator is free; AwsDevice tasks bill and queue", isCorrect: true },
                        { text: "Hardware queues are always instant", isCorrect: false },
                        { text: "task.arn persistence is useless", isCorrect: false }
                    ],
                    explanation: "Verify device, shots and current pricing before long hardware batches; LocalSimulator is free, and persisting task.arn lets you reload across sessions.",
                    difficulty: 3,
                    concept: "AWS Integration"
                },
                {
                    id: "q7",
                    type: "ordering",
                    question: "Arrange a Braket hardware run in order:",
                    options: [
                        { text: "Poll/reload via arn, fetch results from S3", order: 2 },
                        { text: "Develop + verify on LocalSimulator", order: 0 },
                        { text: "Submit to AwsDevice with explicit shots + IAM/S3 configured", order: 1 }
                    ],
                    explanation: "Local first, then paid queued hardware. Skipping local wastes money and queue time.",
                    difficulty: 2,
                    concept: "Multi-Provider"
                },
                {
                    id: "q8",
                    type: "multiple-choice",
                    question: "AccessDeniedException on AwsDevice usually means?",
                    options: [
                        { text: "Missing braket:Get*/CreateQuantumTask IAM + S3 results bucket", isCorrect: true },
                        { text: "Circuit has too many gates", isCorrect: false },
                        { text: "Shots too low", isCorrect: false },
                        { text: "Region is too cold", isCorrect: false }
                    ],
                    explanation: "IAM + S3 setup via aws configure + Braket managed policy.",
                    difficulty: 2,
                    concept: "AWS Integration"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Which statement about Amazon Braket's device lineup as of late 2026 is correct?",
                    options: [
                        { text: "IonQ Forte and AQT IBEX-Q1 are trapped-ion QPUs; IQM and Rigetti are superconducting; QuEra Aquila is an analog neutral-atom device", isCorrect: true },
                        { text: "D-Wave annealers are available directly through Braket", isCorrect: false },
                        { text: "Xanadu photonic devices are available through Braket", isCorrect: false },
                        { text: "TN1 is Amazon's current cloud simulator", isCorrect: false }
                    ],
                    explanation: "Braket's device lineup changes: D-Wave left in Nov 2022, Xanadu in 2023, and older QPUs/simulators (OQC Lucy, IonQ Harmony/Aria, TN1 (retired Jun 2026)) have been retired. Check current devices via AwsDevice.get_devices() or the Braket console before writing code.",
                    difficulty: 2,
                    concept: "Amazon Braket"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Hardware run gated/cancelled after hours in queue. What now?",
                    options: [
                        { text: "task.cancel() early on bugs; persist arn to resume; prefer simulator for iteration", isCorrect: true },
                        { text: "Resubmit identical job immediately", isCorrect: false },
                        { text: "Increase shots to skip queue", isCorrect: false },
                        { text: "Switch to a different physics (annealing vs gates) mid-run", isCorrect: false }
                    ],
                    explanation: "Queue hygiene saves budget. Iterate locally.",
                    difficulty: 3,
                    concept: "Multi-Provider"
                }
            ]
        },
        
        animation: {
            type: "gate-simulator",
            title: "Braket Circuit Simulator",
            description: "Build circuits for multiple hardware providers.",
            controls: ["selectProvider", "applyGate", "runOnHardware", "reset"]
        }
    };
    
    // PhD Level (Level 5)
    COURSE_DATA.levels.phd.lessons.cloud_comparison = {
        id: "cloud_comparison",
        title: "Cloud Quantum Computing",
        subtitle: "Choosing the Right Quantum Cloud Provider",
        level: "phd",
        number: 20,
        estimatedTime: 90,
        difficulty: 5,
        prerequisites: ["quantum_economic_impact"],
        lastReviewed: "2026-12",
        sources: ["IBM Quantum roadmap (Mar 2026)", "Google Quantum AI blog (Oct 2025/Oct 2026)", "Quantinuum results (Oct 2026)", "AWS Braket docs (Dec 2026)", "Azure Quantum docs"],
        unlocked: false,
        
        content: `
            <div class="lesson-section">
                <h3>🔍 Cloud Quantum Computing Overview</h3>
                <p>Comparison of major quantum cloud providers for different use cases.</p>
                <p><strong>Key Factors:</strong></p>
                <ul>
                    <li><strong>Hardware technology:</strong> Superconducting, trapped-ion, neutral-atom (gate and analog), photonic, annealing</li>
                    <li><strong>Logical qubits &amp; error rates:</strong> the 2026 headline metric — physical qubit counts alone mislead, and vendor logical-qubit definitions differ</li>
                    <li><strong>Gate fidelity, connectivity &amp; coherence</strong></li>
                    <li><strong>Access model &amp; pricing</strong></li>
                    <li><strong>Integration &amp; ecosystem</strong></li>
                </ul>
            </div>
            
            <div class="lesson-section">
                <h3>🏆 Provider Comparison</h3>
                <table style="width: 100%; border-collapse: collapse; margin: 1rem 0; font-size: 0.875rem;">
                    <thead>
                        <tr style="border-bottom: 2px solid var(--border-color);">
                            <th style="text-align: left; padding: 0.5rem;">Provider</th>
                            <th style="text-align: left; padding: 0.5rem;">Technology</th>
                            <th style="text-align: left; padding: 0.5rem;">Physical qubits (Dec 2026 snapshot)</th>
                            <th style="text-align: left; padding: 0.5rem;">Expected status / logical-qubit notes (Dec 2026)</th>
                            <th style="text-align: left; padding: 0.5rem;">Strengths</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr style="border-bottom: 1px solid var(--border-color);">
                            <td style="padding: 0.5rem;"><strong>IBM Quantum</strong></td>
                            <td style="padding: 0.5rem;">Superconducting (Heron; Nighthawk/Loon roadmap)</td>
                            <td style="padding: 0.5rem;">100-150+ class</td>
                            <td style="padding: 0.5rem;">Logical-qubit roadmap: Starling ~200 logical qubits in 2029; qLDPC code + real-time decoder ASIC in development</td>
                            <td style="padding: 0.5rem;">Mature Qiskit ecosystem, enterprise support</td>
                        </tr>
                        <tr style="border-bottom: 1px solid var(--border-color);">
                            <td style="padding: 0.5rem;"><strong>Google Quantum AI</strong></td>
                            <td style="padding: 0.5rem;">Superconducting</td>
                            <td style="padding: 0.5rem;">Willow (105)</td>
                            <td style="padding: 0.5rem;">Below-threshold surface code (Dec 2024); verifiable Quantum Echoes advantage (Oct 2025); 99.99% magic-state cultivation (Oct 2026); hardware not self-serve</td>
                            <td style="padding: 0.5rem;">Leading QEC and quantum-advantage research</td>
                        </tr>
                        <tr style="border-bottom: 1px solid var(--border-color);">
                            <td style="padding: 0.5rem;"><strong>Quantinuum</strong></td>
                            <td style="padding: 0.5rem;">Trapped ion</td>
                            <td style="padding: 0.5rem;">Helios (98)</td>
                            <td style="padding: 0.5rem;">99.9995% logical fidelity on a d=7 colour code (Oct 2026); Sol ~100 logical qubits targeted 2027, Apollo 2029</td>
                            <td style="padding: 0.5rem;">Highest logical fidelity; all-to-all connectivity</td>
                        </tr>
                        <tr style="border-bottom: 1px solid var(--border-color);">
                            <td style="padding: 0.5rem;"><strong>IonQ</strong></td>
                            <td style="padding: 0.5rem;">Trapped ion</td>
                            <td style="padding: 0.5rem;">Forte family (36)</td>
                            <td style="padding: 0.5rem;">Long coherence and all-to-all connectivity; vendor roadmap targets (definitions vary)</td>
                            <td style="padding: 0.5rem;">Connectivity, cloud availability</td>
                        </tr>
                        <tr style="border-bottom: 1px solid var(--border-color);">
                            <td style="padding: 0.5rem;"><strong>QuEra</strong></td>
                            <td style="padding: 0.5rem;">Neutral atom (analog + gate roadmap)</td>
                            <td style="padding: 0.5rem;">Aquila ~256 analog; newer systems scaling</td>
                            <td style="padding: 0.5rem;">Neutral-atom below-threshold QEC with Harvard/MIT (Nov 2025)</td>
                            <td style="padding: 0.5rem;">Neutral-atom scaling; analog Hamiltonian simulation</td>
                        </tr>
                        <tr style="border-bottom: 1px solid var(--border-color);">
                            <td style="padding: 0.5rem;"><strong>D-Wave</strong></td>
                            <td style="padding: 0.5rem;">Quantum annealing</td>
                            <td style="padding: 0.5rem;">5000+ annealer qubits</td>
                            <td style="padding: 0.5rem;">Optimization / QUBO only — not a gate-model computer</td>
                            <td style="padding: 0.5rem;">Specialized annealing optimization</td>
                        </tr>
                        <tr style="border-bottom: 1px solid var(--border-color);">
                            <td style="padding: 0.5rem;"><strong>Amazon Braket</strong></td>
                            <td style="padding: 0.5rem;">Multi-provider</td>
                            <td style="padding: 0.5rem;">IQM, AQT, QuEra, Rigetti, IonQ</td>
                            <td style="padding: 0.5rem;">One SDK across vendors + SV1 simulator; fleet changes frequently</td>
                            <td style="padding: 0.5rem;">Access to many providers</td>
                        </tr>
                        <tr>
                            <td style="padding: 0.5rem;"><strong>Azure Quantum</strong></td>
                            <td style="padding: 0.5rem;">Multi-provider</td>
                            <td style="padding: 0.5rem;">IonQ, Quantinuum, Rigetti, Pasqal</td>
                            <td style="padding: 0.5rem;">QDK + Qiskit provider integration; targets vary by workspace</td>
                            <td style="padding: 0.5rem;">Microsoft ecosystem / multi-provider</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            
            <div class="lesson-section">
                <h3>🎯 Use Case Recommendations</h3>
                <table style="width: 100%; border-collapse: collapse; margin: 1rem 0; font-size: 0.875rem;">
                    <thead>
                        <tr style="border-bottom: 2px solid var(--border-color);">
                            <th style="text-align: left; padding: 0.5rem;">Use Case</th>
                            <th style="text-align: left; padding: 0.5rem;">Best Provider</th>
                            <th style="text-align: left; padding: 0.5rem;">Reason</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr style="border-bottom: 1px solid var(--border-color);">
                            <td style="padding: 0.5rem;">Learning &amp; Education</td>
                            <td style="padding: 0.5rem;">IBM Quantum</td>
                            <td style="padding: 0.5rem;">Free tier, excellent documentation, Qiskit</td>
                        </tr>
                        <tr style="border-bottom: 1px solid var(--border-color);">
                            <td style="padding: 0.5rem;">Quantum Machine Learning</td>
                            <td style="padding: 0.5rem;">PennyLane / Qiskit ML + cloud simulators</td>
                            <td style="padding: 0.5rem;">Active frameworks (PyTorch/JAX interfaces); TFQ is legacy — hardware on IBM/IonQ/Quantinuum</td>
                        </tr>
                        <tr style="border-bottom: 1px solid var(--border-color);">
                            <td style="padding: 0.5rem;">Quantum Chemistry</td>
                            <td style="padding: 0.5rem;">Quantinuum or IonQ</td>
                            <td style="padding: 0.5rem;">High fidelity, long coherence, all-to-all connectivity</td>
                        </tr>
                        <tr style="border-bottom: 1px solid var(--border-color);">
                            <td style="padding: 0.5rem;">Optimization Problems</td>
                            <td style="padding: 0.5rem;">D-Wave</td>
                            <td style="padding: 0.5rem;">Annealing / QUBO (not a gate-model circuit)</td>
                        </tr>
                        <tr>
                            <td style="padding: 0.5rem;">Multi-Provider Access</td>
                            <td style="padding: 0.5rem;">Amazon Braket or Azure Quantum</td>
                            <td style="padding: 0.5rem;">Multiple providers in one API/workspace</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            
            <div class="lesson-section">
                <h3>🚀 Multi-Cloud Strategy</h3>
                <p><strong>Benefits:</strong></p>
                <ul>
                    <li><strong>Redundancy:</strong> If one provider is down, use another</li>
                    <li><strong>Best-of-Breed:</strong> Use the best provider for each task</li>
                    <li><strong>Cost Optimization:</strong> Choose the most cost-effective provider</li>
                    <li><strong>Avoid Lock-in:</strong> Don't get locked into a single provider</li>
                    <li><strong>Benchmarking:</strong> Compare performance across providers</li>
                </ul>
                <p><strong>Implementation:</strong></p>
                ${createCodeBlock(`
# Multi-cloud orchestrator pattern (Qiskit 2.x + Braket SDK 1.129)
from qiskit import QuantumCircuit, transpile
from qiskit_ibm_runtime import QiskitRuntimeService, Sampler

class QuantumOrchestrator:
    def __init__(self):
        self.service = QiskitRuntimeService()   # uses saved IBM account token

    def run_on_ibm(self, circuit, shots=1024):
        backend = self.service.least_busy(operational=True, simulator=False)
        isa_circuit = transpile(circuit, backend)
        job = Sampler(mode=backend).run([isa_circuit], shots=shots)
        return job.result()[0].data.c.get_counts()

    def run_on_braket(self, circuit, device_arn, shots=1024):
        from braket.aws import AwsDevice
        task = AwsDevice(device_arn).run(circuit, shots=shots)
        return task.result().measurement_counts

# Usage: each provider takes its own native circuit type
qc = QuantumCircuit(2, 2)
qc.h(0); qc.cx(0, 1); qc.measure([0, 1], [0, 1])
orchestrator = QuantumOrchestrator()
# ibm_counts = orchestrator.run_on_ibm(qc)
# braket_counts = orchestrator.run_on_braket(braket_circuit, "<device-arn>")
            `, 'python', 'Multi-Cloud Orchestrator Pattern')}
            </div>

            <div class="lesson-section">
                <h3>\uD83D\uDCC5 Provider data freshness</h3>
                <p><em>The provider comparison table is <strong>last-verified December 2026</strong>. Physical and logical qubit counts, fidelities and roadmaps change quickly, and vendors define logical qubits differently — refresh from each provider's official docs before committing to a deployment. Treat this as a dated snapshot, not a constant.</em></p>
            </div>
        `,
        
        concepts: ["Cloud Quantum Computing", "Provider Comparison", "Multi-Cloud Strategy", "Use Case Matching"],
        
        quiz: {
            id: "cloud_comparison_quiz",
            title: "Cloud Quantum Computing Quiz",
            passingScore: 90,
            timeLimit: 600,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Which hardware technology typically offers the longest qubit coherence times (as of the lesson's last-verified date)?",
                    options: [
                        { text: "Superconducting transmons (IBM, Google, Rigetti)", isCorrect: false },
                        { text: "Trapped ions (IonQ, Quantinuum) \u2014 coherence times in seconds to minutes, much longer than superconducting qubits", isCorrect: true },
                        { text: "Photonic qubits (Xanadu) \u2014 by virtue of travelling at light speed", isCorrect: false },
                        { text: "D-Wave's flux qubits \u2014 used as the gold-standard coherence reference", isCorrect: false }
                    ],
                    explanation: "Trapped-ion qubits (IonQ Forte, Quantinuum Helios) have coherence times in the seconds-to-minutes range, far longer than superconducting transmons (~100 microseconds) or photonic qubits. This makes them attractive for deep circuits but the gate rate is slower. The lesson table is last-verified 2026-12 \u2014 check provider docs for current figures.",
                    difficulty: 2,
                    concept: "Provider Comparison"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "A team wants to use D-Wave for their variational quantum classifier (VQC). The plan fails. Why?",
                    options: [
                        { text: "D-Wave is a quantum annealer (continuous-time Ising optimisation), not a universal gate-model computer \u2014 it cannot run parameterised circuits, so VQC circuits cannot be encoded on it", isCorrect: true },
                        { text: "D-Wave lacks the cloud API for ML workloads", isCorrect: false },
                        { text: "D-Wave has too few qubits for VQC", isCorrect: false },
                        { text: "D-Wave only supports nearest-neighbour connectivity, blocking VQC", isCorrect: false }
                    ],
                    explanation: "D-Wave implements quantum annealing, not the gate model. A VQC requires parameterised gates (R_x, R_z) + measurements + classical optimiser updates \u2014 these primitives do not exist on an annealer. To use D-Wave, recast your problem as Ising / QUBO. If you need a VQC, pick a gate-model provider (Qiskit/IonQ/Rigetti/Azure QIO).",
                    difficulty: 2,
                    concept: "Provider Comparison"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "For a new QML project in December 2026, which framework entry point is most defensible?",
                    options: [
                        { text: "PennyLane (or Qiskit Machine Learning) — actively developed with PyTorch/JAX interfaces; TensorFlow Quantum is community-maintained legacy (Keras-2-locked, TF-pinned) and not recommended for new projects", isCorrect: true },
                        { text: "TensorFlow Quantum — it is an officially supported Google product with current Keras 3 support", isCorrect: false },
                        { text: "Google Quantum AI hardware — it has the largest qubit count of every provider", isCorrect: false },
                        { text: "Whichever framework, since all quantum ML frameworks are API-identical", isCorrect: false }
                    ],
                    explanation: "TFQ (0.7.x) is maintained at low activity, is not an officially supported Google product, and pins TensorFlow 2.18.1 with legacy Keras 2; PennyLane and Qiskit ML are actively developed. Framework APIs evolve quickly — verify pins before starting.",
                    difficulty: 2,
                    concept: "Use Case Matching"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Scenario: You need high-fidelity 2-qubit gates for a small 4-qubit VQC with dense (all-to-all) connectivity and you don't want SWAP-decomposition loss. Which provider minimises transpilation overhead?",
                    options: [
                        { text: "IonQ \u2014 trapped-ion devices have native all-to-all connectivity, so dense 4-qubit circuits avoid SWAP insertions that would otherwise degrade gate fidelity", isCorrect: true },
                        { text: "D-Wave \u2014 annealers natively handle VQC primitives", isCorrect: false },
                        { text: "Rigetti \u2014 its nearest-neighbour superconducting layout matches the dense requirement directly", isCorrect: false },
                        { text: "Hardware topology is irrelevant to VQC fidelity", isCorrect: false }
                    ],
                    explanation: "Dense (all-to-all) VQC connectivity on a nearest-neighbour topology (Rigetti, IBM heavy-hex) requires SWAP routing that adds gates you didn't write \u2014 degrading fidelity for shallow budgets. IonQ's trapped ions have native all-to-all connectivity between any pair, so a 4-qubit dense ansatz transpiles unmodified. SV1 simulator would also work but gives no hardware-fidelity data.",
                    difficulty: 3,
                    concept: "Use Case Matching"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "Why is a multi-cloud / multi-provider quantum strategy often recommended rather than locking into one provider?",
                    options: [
                        { text: "Different providers lead on different metrics (qubit count, connectivity, fidelity, cost); no single provider is best across all workloads, and hardware roadmaps change yearly", isCorrect: true },
                        { text: "Because quantum providers never change once launched", isCorrect: false },
                        { text: "Because per-provider cloud credit is unlimited", isCorrect: false },
                        { text: "Because provider APIs are interchangeable and migrations are free", isCorrect: false }
                    ],
                    explanation: "No single cloud provider leads on every metric: IonQ and Quantinuum win on connectivity/fidelity, IBM on ecosystem + logical-qubit roadmap, Google on QEC and verifiable-advantage research, D-Wave on annealing optimization, Braket/Azure on multi-provider access. Roadmaps shift yearly \u2014 a multi-cloud posture (e.g. AWS Braket or Azure Quantum) gives optionality without lock-in. Note APIs are NOT identical; abstraction libraries absorb some but not all divergence.",
                    difficulty: 2,
                    concept: "Multi-Cloud Strategy"
                },
                {
                    id: "q6",
                    type: "multi-select",
                    question: "Select all TRUE statements about provider choice (select all that apply):",
                    options: [
                        { text: "Match use case to primitive: annealing for optimization, gates for chemistry/algorithms", isCorrect: true },
                        { text: "Check qubit count + fidelity + connectivity + queue + cost, not count alone", isCorrect: true },
                        { text: "Longest coherence always wins regardless of gate set", isCorrect: false },
                        { text: "Provider tables are constants needing no refresh", isCorrect: false }
                    ],
                    explanation: "Multi-factor matching + freshness dates (December 2026 snapshot). Single-metric choice misleads.",
                    difficulty: 3,
                    concept: "Use Case Matching"
                },
                {
                    id: "q7",
                    type: "ordering",
                    question: "Arrange cloud selection in order:",
                    options: [
                        { text: "Pilot on simulator, then cheapest capable hardware", order: 2 },
                        { text: "Define workload primitive + scale", order: 0 },
                        { text: "Compare fidelity/connectivity/queue/cost at current snapshot", order: 1 }
                    ],
                    explanation: "Workload first, snapshot comparison, pilot. Hardware-first wastes budget.",
                    difficulty: 3,
                    concept: "Multi-Cloud Strategy"
                },
                {
                    id: "q8",
                    type: "multiple-choice",
                    question: "You need high-fidelity 2-qubit gates for a small VQC. What minimizes transpile loss?",
                    options: [
                        { text: "Provider with native gate set + connectivity matching ansatz entanglement pattern", isCorrect: true },
                        { text: "Provider with most qubits regardless of connectivity", isCorrect: false },
                        { text: "Cheapest per-shot regardless of fidelity", isCorrect: false },
                        { text: "Annealer for gate variational training", isCorrect: false }
                    ],
                    explanation: "Scenario over recall: topology + native gates dominate small-VQC fidelity.",
                    difficulty: 4,
                    concept: "Use Case Matching"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Why does L20 stamp a 'last-verified' date (currently December 2026)?",
                    options: [
                        { text: "Counts/fidelities decay in months; maintainer needs refresh signal", isCorrect: true },
                        { text: "To look academic", isCorrect: false },
                        { text: "Snapshots never change", isCorrect: false },
                        { text: "Providers require it legally", isCorrect: false }
                    ],
                    explanation: "Freshness is the maintenance contract from the remediation plan.",
                    difficulty: 2,
                    concept: "Provider Comparison"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Multi-cloud orchestrator pattern helps when?",
                    options: [
                        { text: "Benchmarking same circuit across providers or failing over queues/costs", isCorrect: true },
                        { text: "Hiding all provider differences", isCorrect: false },
                        { text: "Avoiding all classical code", isCorrect: false },
                        { text: "Guaranteeing advantage", isCorrect: false }
                    ],
                    explanation: "Orchestration compares/fails over; it does not erase physics or pricing.",
                    difficulty: 3,
                    concept: "Multi-Cloud Strategy"
                }
            ]
        },
        
        animation: {
            type: "comparison-chart",
            title: "Cloud Provider Comparison",
            description: "Interactive comparison of quantum cloud providers.",
            controls: ["selectMetric", "compareProviders", "filterByUseCase"]
        }
    };
    
    // =========================================================================
    // UPDATE LEVEL DESCRIPTIONS
    // =========================================================================
    COURSE_DATA.levels.advanced.description = "Advanced quantum concepts, multi-qubit systems, and practical library implementations";
    COURSE_DATA.levels.expert.description = "Practical quantum algorithms, machine learning, and multi-library expertise";
    COURSE_DATA.levels.phd.description = "Cutting-edge topics including quantum cloud computing, societal impact, and research frontiers";
    
    // =========================================================================
    // LOG SUCCESS
    // =========================================================================
    console.log('✅ SUCCESS: Practical Examples & Interactive Sessions loaded!');
    console.log('');
    console.log('📚 New Practical Lessons:');
    console.log('   Level 3 (Advanced):');
    console.log('      - Lesson 9: Hands-on Qiskit');
    console.log('      - Lesson 10: Hands-on Cirq');
    console.log('   Level 4 (Expert):');
    console.log('      - Lesson 15: Hands-on PennyLane');
    console.log('      - Lesson 16: Hands-on TensorFlow Quantum');
    console.log('      - Lesson 17: Hands-on Amazon Braket');
    console.log('   Level 5 (PhD):');
    console.log('      - Lesson 20: Cloud Quantum Computing Comparison');
    console.log('');
    console.log('🚀 Features:');
    console.log('   ✓ Interactive code editors');
    console.log('   ✓ Local environment setup guides');
    console.log('   ✓ Cloud environment guides (IBM, AWS, Azure, Google)');
    console.log('   ✓ Practical exercises and examples');
    console.log('   ✓ Multi-cloud workflow patterns');
    console.log('   ✓ Use case recommendations');
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { COURSE_DATA, QuantumLab, LIBRARY_GUIDES, CLOUD_GUIDES };
}
