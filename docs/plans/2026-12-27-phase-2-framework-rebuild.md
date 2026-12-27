# Phase 2 — Framework Lesson Rebuild & Freshness Pass — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Rebuild the five outdated framework/cloud lessons (L9, L10, L16, L17, L20) and update L15, L11/L12, L21–L26 against the December 2026 fact base, make every code sample executable against the pinned Dec-2026 libraries, and remove the Phase-0 rebuild banners so the course no longer carries stale/broken hands-on content.

**Architecture:** All lesson bodies and `LIBRARY_GUIDES`/`CLOUD_GUIDES` live in `quantum-course/practical-examples.js` (template literals); QEC/Shor/QFT/QPE/QAOA/QML live in `quantum-course/phase3-curriculum.js`. A new static content-regression test (`tests/frameworks.test.js`) pins the verified facts and blocks regressions of the stale patterns. A Python verification script (`scripts/verify-samples.py`) extracts the Python sample blocks from `LIBRARY_GUIDES`/lesson code and executes the runnable ones against a temporary venv (Qiskit 2.6.3, qiskit-aer 0.18.4, Cirq 1.8.0, PennyLane 0.45.1, amazon-braket-sdk 1.129.0). TFQ remains an honest legacy lesson (not installed — samples are API-correct per TFQ 0.7.6 docs and not executed).

**Tech Stack:** Vanilla JS, Node `node:test` harness (`tests/`), Python 3.15 venv at `/tmp/qcourse-venv` for sample verification, `scripts/verify-samples.py` stdlib only.

**Spec:** `docs/REVIEW_2026-12.md` §4.6 (Dec 2026 frameworks), §5.1 (practical-examples rebuild bullets), §5.2; prior plan `docs/plans/2026-12-20-quantum-course-remediation.md` Phase 2 outline. Verified facts: Qiskit 2.6.3 (`StatevectorSampler`, `AerSimulator` from `qiskit_aer`, dynamic `qc.if_test((clbit, 1))`, `QiskitRuntimeService.save_account(token=...)`, client-side `Sampler`/`Estimator` in qiskit-ibm-runtime 0.52+); Cirq 1.8.0 (`cirq.Simulator(seed=...)`, `cirq.measure(q, key=...)`; no `cirq.google.Engine`/`QuantumEngineProcessor` self-serve API); PennyLane 0.45.1 (`import pennylane as qp` recommended, TensorFlow interface dropped in 0.44, 2.0 beta adds Catalyst/qjit); TFQ 0.7.6 legacy (`tfq.layers.PQC(model_circuit, operators)`, `tfq.layers.State()` consumes circuit-string tensors, TF 2.18.1 + legacy Keras 2 via `TF_USE_LEGACY_KERAS=1`, not officially supported Google product); Amazon Braket SDK 1.129.0 (fleet: IQM Garnet/Emerald, AQT IBEX-Q1, QuEra Aquila analog, Rigetti Cepheus-1-108Q, IonQ Forte family, SV1 simulator; `Circuit.measure([0,1])` only target-qubit argument).

---

## Ground rules

1. Branch is `remediation/2026-12-phase2` in worktree `../Quantum-phase2` (already created from main `dfea837`). Never commit to `main`.
2. After every task: `cd Quantum-phase2 && npm test` → must stay green (starts at 37/37); `node --check quantum-course/practical-examples.js` etc.
3. Content edits are exact string surgery in `quantum-course/practical-examples.js` / `phase3-curriculum.js`. Grep the quoted anchor first — line numbers shift.
4. Library samples written in this phase must run in `/tmp/qcourse-venv/bin/python` (except clearly marked TFQ legacy blocks, which are static-checked only). Run `scripts/verify-samples.py` after touching samples.
5. One task = one commit. Record a line per task in the Phase 2 ledger (`.superpowers/sdd/2026-12-27-phase-2-framework-rebuild/progress.md` created via the same `sdd-workspace` script).
6. Scope: Phase 2 only. No new modules (Phase 3), no experience-layer features (Phase 4). Minor simulator polish deferred from PR #1 stays deferred unless it blocks this phase.
7. Do not reintroduce the review-doc errata already fixed in PR #1 (Fibonacci single-qubit universality; QAOA 0.6924 → Farhi–Goldstone–Gutmann 2014; Station Q vs Azure wording).

---

## Task 2.1: Framework content guard + sample verification script

**Files:**
- Create: `tests/frameworks.test.js`
- Create: `scripts/verify-samples.py`
- Create: `docs/plans/2026-12-27-phase-2-framework-rebuild.md` (this file)

**Step 1: Create the static regression test** — `tests/frameworks.test.js` asserting on loaded `COURSE_DATA` content:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadCourse, evalJSON } = require('./helpers/load-course');

function content(ctx, level, id) {
    return evalJSON(ctx, `COURSE_DATA.levels.${level}.lessons.${id}.content`);
}
function fullText(ctx) {
    return evalJSON(ctx, `(function () {
        var out = [];
        ['beginner','intermediate','advanced','expert','phd'].forEach(function (k) {
            var lv = COURSE_DATA.levels[k]; if (!lv || !lv.lessons) return;
            Object.keys(lv.lessons).forEach(function (id) {
                var l = lv.lessons[id];
                if (l.content) out.push(l.content);
                if (l.quiz) out.push(JSON.stringify(l.quiz));
            });
        });
        return out.join('\\n');
    })()`);
}

test('no removed/broken framework API or provider patterns remain', () => {
    const ctx = loadCourse();
    const all = fullText(ctx);
    const forbidden = [
        'from qiskit import QuantumCircuit, Aer, execute',
        'from qiskit import execute',
        'Aer.get_backend',
        'ibm-quantum login',
        'readout_operators',
        'cirq.google import Engine',
        'QuantumEngineProcessor',
        'processor_id="rainbow"',
        'basis=["Z", "Z"], target=',
        'qiskit-providers-azure',
        'azure.quantum.providers',
        'azure.quantum.workspaces',
        'ionq-aria-1',
        'SV1 / TN1 simulators',
        'D-Wave:</strong> Quantum annealing',
        'Xanadu:</strong> Photonic'
    ];
    const hits = forbidden.filter(f => all.includes(f));
    assert.deepStrictEqual(hits, [], 'stale patterns still present: ' + hits.join(' | '));
});

test('Qiskit lesson uses Qiskit 2.x idioms and conditional teleportation', () => {
    const ctx = loadCourse();
    const html = content(ctx, 'advanced', 'practical_qiskit');
    assert.ok(html.includes('from qiskit_aer import AerSimulator'), 'missing qiskit_aer import');
    assert.ok(html.includes('from qiskit.primitives import StatevectorSampler'), 'missing StatevectorSampler');
    assert.ok(html.includes('if_test'), 'teleportation must use dynamic if_test corrections');
    assert.ok(html.includes('save_account'), 'IBM setup must use QiskitRuntimeService.save_account');
    assert.ok(!/always be \|1/.test(html), 'false always-|1> teleportation claim must be gone');
    assert.ok(/deprecated in 0\.46|removed in 1\.0/i.test(html), 'version history must be corrected');
    assert.ok(/0\.46/.test(html) && /1\.0/.test(html), 'missing 0.46/1.0 version history');
});

test('L10 Cirq / L15 PennyLane / L16 TFQ / L17 Braket / L20 cloud content is current', () => {
    const ctx = loadCourse();
    const cirq = content(ctx, 'advanced', 'practical_cirq');
    assert.ok(/cirq\.Simulator\(seed=/.test(cirq), 'Cirq sample should demonstrate seeded simulator');
    assert.ok(!cirq.includes('Sycamore processor'), 'stale Sycamore hardware line');
    assert.ok(/not.*self-serve|research partnership|not publicly accessible|no public self-serve/i.test(cirq), 'Google hardware access must be stated honestly');

    const pl = content(ctx, 'expert', 'practical_pennylane');
    assert.ok(pl.includes('import pennylane as qp'), 'PennyLane sample should use qp alias');
    assert.ok(/0\.45/.test(pl), 'PennyLane version note missing');

    const tfq = content(ctx, 'expert', 'practical_tfq');
    assert.ok(/community-maintained|legacy/i.test(tfq), 'TFQ legacy status missing');
    assert.ok(/tfq\.layers\.PQC\([^)]*\boperators\b|tfq\.layers\.PQC\(circuit,\s*\[/.test(tfq), 'PQC must pass operators positionally/by operators= not readout_operators');
    assert.ok(tfq.includes('import sympy'), 'TFQ sample must import sympy');
    assert.ok(!/Dense\(4[^]*tfq\.layers\.State\(\)/.test(tfq), 'incoherent Dense -> State -> PQC chain must be gone');

    const braket = content(ctx, 'expert', 'practical_braket');
    assert.ok(braket.includes('IQM Garnet') && braket.includes('QuEra Aquila') && braket.includes('AQT IBEX-Q1'), 'Braket fleet not updated');
    assert.ok(!/measure\(\[0, 1\], basis=/.test(braket), 'invalid measure kwargs remain');

    const cloud = content(ctx, 'phd', 'cloud_comparison');
    assert.ok(/last-verified.*2026-12|verified.*2026-12/i.test(cloud), 'cloud freshness stamp must be 2026-12');
    assert.ok(/logical\s*(qubit|qubits)/i.test(cloud), 'cloud table must discuss logical qubits');
    assert.ok(!cloud.includes('53-72+'), 'stale Google qubit count row');
    assert.ok(!cloud.includes('5-127'), 'stale IBM qubit count row');
});
```

**Step 2: Run — expect FAIL** (`npm test`) on the new assertions (content not yet rebuilt).

**Step 3: Create `scripts/verify-samples.py`** (stdlib only; executable or run with python3). It should export/run executable samples matching the rebuilt lessons:
- Qiskit: Bell Bell via `StatevectorSampler` on a measured 2-qubit circuit → keys only 00/11, total shots; teleportation with `AerSimulator` + `if_test` → bob register bit is always '1'; must import `qiskit_aer` and `qiskit.primitives`.
- Cirq: seeded `cirq.Simulator(seed=42)` Bell circuit → histogram key counts only 0/3 and deterministic repeat.
- PennyLane: `import pennylane as qp`, `lightning.qubit`, qnode returns expectation.
- Braket: `LocalSimulator`, `Circuit.measure([0,1])` (no basis kwargs), counts only 00/11.
Use the exact code strings from the lesson (copy them into the script as constants synced with test expectations). Structure with `main()` running each snippet in its own namespace and asserting outputs; exit non-zero on failure. Print `verify-samples: all N samples passed`.
Note: `scripts/verify-samples.py` is the runnable regression for the code blocks; `tests/frameworks.test.js` asserts the lesson text contains matching idioms.

**Step 4: Run `scripts/verify-samples.py`** against `/tmp/qcourse-venv/bin/python` → fails until snippets match; then commit when tasks below make it pass (script can initially target final code).

**Step 5: Commit** `test: add framework content guards and sample verification script`.

---

## Task 2.2: Rebuild L9 Qiskit (and `LIBRARY_GUIDES.qiskit` + `CLOUD_GUIDES.ibm`)

**Files:** `quantum-course/practical-examples.js`

**Edits:**
1. `LIBRARY_GUIDES.qiskit.installation`: keep `pip install qiskit qiskit-aer`; add comment `# Dec 2026: qiskit 2.6.x + qiskit-aer 0.18.x`.
2. `LIBRARY_GUIDES.qiskit.helloWorld` replace with Qiskit 2.x:
```python
from qiskit import QuantumCircuit
from qiskit.primitives import StatevectorSampler

# Bell state circuit
qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure([0, 1], [0, 1])

# Sample 1024 shots with the local statevector Sampler (no Aer needed)
sampler = StatevectorSampler()
result = sampler.run([qc], shots=1024).result()
print("Bell state results:", result[0].data.c.get_counts())
```
3. L9 overview list: add "Qiskit 2.x unified SDK; primitives (Sampler/Estimator) V2".
4. L9 teleportation exercise replace the broken code block with dynamic-circuit teleportation:
```python
from qiskit import QuantumCircuit, QuantumRegister, ClassicalRegister
from qiskit_aer import AerSimulator
from collections import Counter

qr = QuantumRegister(3, "q")
alice = ClassicalRegister(2, "alice")
bob = ClassicalRegister(1, "bob")
qc = QuantumCircuit(qr, alice, bob)

qc.h(1); qc.cx(1, 2)          # Bell pair shared by Alice (q1) and Bob (q2)
qc.x(0)                        # state to teleport: |1> on q0
qc.cx(0, 1); qc.h(0)           # Alice's Bell-basis measurement
qc.measure(qr[0], alice[0])
qc.measure(qr[1], alice[1])

# Bob's classically-conditioned corrections (dynamic circuits, Qiskit 2.x)
with qc.if_test((alice[1], 1)):
    qc.x(qr[2])
with qc.if_test((alice[0], 1)):
    qc.z(qr[2])
qc.measure(qr[2], bob[0])

counts = AerSimulator().run(qc, shots=1024).result().get_counts()
bob_bits = Counter(k.split()[-1] if " " in k else k[-1] for k in counts.elements()) ...
```
Better simple display: `print("Teleportation results (bob + alice):", counts)` and comment: "Every outcome has bob = 1 (in the printed 'bob alice' format the first character is bob); the |1> state was teleported. The alice bits are uniformly random — that is the no-signalling part." Ensure block executes with venv and bob bit assertion via `k.split()[0] == '1'`.
5. Errors box:
   - `execute()` bullet: correct history — deprecated in 0.46 (2023), removed in 1.0 (Dec 2024); use `backend.run(...)` or primitives; note `qiskit-ibm-runtime` 0.50+ moves to client-side `Sampler`/`Estimator` (the old server-side `SamplerV2`/`EstimatorV2` are deprecated); don't recommend deprecated V2.
   - Aer bullet: keep `from qiskit_aer import AerSimulator` guidance.
   - Qubit endianness etc keep.
6. `CLOUD_GUIDES.ibm.setup`: replace `ibm-quantum login --token` with `QiskitRuntimeService.save_account(channel="ibm_quantum_platform", token="YOUR_API_TOKEN", overwrite=True)` (verify exact channel name; if uncertain use generic `QiskitRuntimeService.save_account(token="YOUR_API_TOKEN", overwrite=True)` which is documented). Change "Available: 5-127 qubit systems" to "Heron/Eagle-class systems (100+ qubits); check current backends with `service.backends()`". Example: use current client-side `Sampler` from `qiskit_ibm_runtime` (v0.52+), transpile to backend, extract counts via `result[0].data.meas.get_counts()`; avoid `Sampler(backend).run(qc)` without transpile:
```python
from qiskit import QuantumCircuit, transpile
from qiskit_ibm_runtime import QiskitRuntimeService, Sampler

service = QiskitRuntimeService()
backend = service.least_busy(operational=True, simulator=False)
qc = QuantumCircuit(2, 2)
qc.h(0); qc.cx(0, 1); qc.measure([0, 1], [0, 1])
isa_circuit = transpile(qc, backend)
job = Sampler(mode=backend).run([isa_circuit], shots=1024)
result = job.result()
print(result[0].data.c.get_counts())
```
(Need verify constructor signature client-side `Sampler(mode=backend)` from runtime 0.52? Earlier docs said `Sampler(backend)` in old; new client-side? The migration doc said same API largely; `Sampler(mode=backend)` is standard Qiskit Runtime V2 syntax; use `Sampler(mode=backend)`. Script only syntax-check cloud samples; not execute against IBM.)
7. `sources` → `["Qiskit 2.6 docs", "qiskit-aer 0.18 docs", "qiskit-ibm-runtime 0.52 release notes"]`, `lastReviewed: "2026-12"`.
8. Remove the orange Phase-0 rebuild banner from L9.

**Verification:** `verify-samples.py` runs Qiskit block; tests frameworks; `npm test`.

**Commit** `fix(content): rebuild L9 Qiskit on Qiskit 2.6 APIs (dynamic teleportation, StatevectorSampler, runtime setup)`.

---

## Task 2.3: Rebuild L10 Cirq (and `CLOUD_GUIDES.google`)

**Files:** `quantum-course/practical-examples.js`

1. `LIBRARY_GUIDES.cirq.helloWorld`: use `simulator = cirq.Simulator(seed=42)` and comment reproducibility; keep Bell circuit.
2. `CLOUD_GUIDES.google` (used by L10 and L16): replace the fabricated `cirq.google.Engine`/`QuantumEngineProcessor("rainbow")` example with an honest note + local `cirq_google` statement. New setup:
```
<h4>Google Quantum AI Setup</h4>
<pre>pip install cirq-core   # local simulation
# Google QPUs are not self-serve via a public Cirq Engine endpoint;
# access is via Google Quantum AI research partnerships/Cloud programs.</pre>
<p><strong>Hardware:</strong> Willow (105 qubits) and newer; use
<code>cirq_google</code> only with credentials granted to your project. For
learning, use <code>cirq.Simulator</code>/<code>qsimcirq</code> locally.</p>
```
And example: seeded simulator Bell run:
```python
import cirq
q0, q1 = cirq.LineQubit.range(2)
circuit = cirq.Circuit(cirq.H(q0), cirq.CNOT(q0, q1), cirq.measure(q0, q1, key="result"))
result = cirq.Simulator(seed=42).run(circuit, repetitions=1024)
print(result.histogram(key="result"))
```
3. L10 overview list: replace "Google Quantum AI integration" bullet with "Runs on simulators; `cirq_google` for Google hardware when granted access".
4. Replace any remaining stale references in L10 body/errors (none after Phase 0).
5. `sources`: `["Cirq 1.8 docs", "cirq_google docs"]`; `lastReviewed: "2026-12"`; remove orange banner.

**Verification:** verify-samples Cirq runs; `npm test`.

**Commit** `fix(content): rebuild L10 Cirq with seeded simulator and honest Google hardware access`.

---

## Task 2.4: Update L15 PennyLane

**Files:** `quantum-course/practical-examples.js`

1. `LIBRARY_GUIDES.pennylane.helloWorld` use `import pennylane as qp` and `qp.device`/`@qp.qnode`/`qp.RY` etc.
2. L15 body:
   - Big list bullet "PyTorch, TensorFlow, JAX integration" → "PyTorch, JAX and autograd interfaces (TensorFlow interface deprecated in v0.43, dropped in v0.44, Jan 2026); PennyLane 2.0 beta (Dec 2026) adds Catalyst/qjit compilation — pin `pennylane==0.45.x` for this lesson".
   - Replace `qml` with `qp` in exercise and text references (`qml.device`, `qml.qnode`, `qml.RY`, `qml.CNOT`, `qml.expval`, `qml.numpy`, `qml.execute`, `qml.PauliZ`).
   - Relabel "Practical Exercise: Variational Quantum Classifier" → "Practical Exercise: Parameterized Circuit Evaluation (VQC building block)" and caption same; add sentence "This evaluates a parameterized circuit; a full VQC adds a labelled dataset, a cost function, and a training loop (see L14/L26)."
   - Errors box: mention TensorFlow interface removed (use `interface='torch'` or `'jax'` or autograd); "interface / autodiff conflicts" drop `TF` from examples.
   - Update green banner text: replace with a concise verified note or remove; use `<p><em>Code verified against PennyLane 0.45.1 (2026-12).</em></p>` (no colored warning banner). Actually plan 2.8 removes banners; do remove.
3. `sources`: `["PennyLane 0.45 docs", "PennyLane 2.0 beta notes (Dec 2026)"]`; `lastReviewed: "2026-12"`.

**Verification:** verify-samples PennyLane block runs; `npm test`.

**Commit** `fix(content): update L15 PennyLane to 0.45 qp alias and TF-interface removal`.

---

## Task 2.5: Rebuild L16 TensorFlow Quantum (legacy)

**Files:** `quantum-course/practical-examples.js`

1. Add prominent **legacy status** section at top (replacing banner): community-maintained, "not an officially supported Google product", pins TF 2.18.1 + Keras 2 (`TF_USE_LEGACY_KERAS=1`), last release 0.7.6 (Feb 2026); new projects should use PennyLane/Qiskit ML/CUDA-Q.
2. Update `LIBRARY_GUIDES.tfq.installation`: `pip install "tensorflow==2.18.1" "tensorflow-quantum==0.7.6" cirq-core==1.5.0 sympy` + `export TF_USE_LEGACY_KERAS=1`.
3. `LIBRARY_GUIDES.tfq.helloWorld`: correct PQC signature + coherent minimal sample:
```python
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

# PQC(model_circuit, operators, repetitions=...) — second arg is `operators`
layer = tfq.layers.PQC(model_circuit, [observable])
inputs = tfq.convert_to_tensor([cirq.Circuit()])
outputs = layer(inputs)
print("Expectation value:", outputs.numpy())
```
Wait `tfq.layers.PQC(model_circuit, operators)` takes `operators` as `cirq.PauliSum` or list of `cirq.PauliString`; passing `[cirq.Z(qubit)]` likely accepted? API docs `tfq.layers.PQC(model_circuit, operators, ...)` where `operators` is `cirq.PauliSum` or list of `cirq.PauliString`? `cirq.Z(qubit)` is Gate not PauliString; should use `cirq.Z(qubit)`? Hmm TFQ docs example: `tfq.layers.PQC(expectation_circuit, cirq.Z(qubit))`? Let me recall TFQ PQC API: `tfq.layers.PQC(model_circuit, operators, repetitions=None, backend='noiseless', differentiator=None)` where `operators`: `cirq.PauliSum` or list of `cirq.PauliSum`. `cirq.Z(qubit)` returns `Gate`; `cirq.Z(qubit)` maybe accepted? Earlier Context7? We didn't query TFQ. Could check PyPI docs? We can pip install `tensorflow-quantum`? Linux only wheels? On macOS probably not available. Let's check PyPI? We can use websearch? Maybe network; but we can query tensorflow.org docs via webfetch or Context7. Let's use Context7 resolve/query for TensorFlow Quantum docs before writing PQC sample. Later during Task 2.5.
Likely correct usage:
```
observable = cirq.Z(qubit)
layer = tfq.layers.PQC(model_circuit, observable)
```
Docs example from TFQ README: `expectation_layer = tfq.layers.Expectation()`; `tfq.layers.PQC(model_circuit, readout_operators)`? Wait the audit said signature `PQC(model_circuit, operators, ...)`. In TFQ source `class PQC(keras.layers.Layer): def __init__(self, model_circuit, operators, *, repetitions=None, backend='noiseless', differentiator=None, **kwargs)`. And `operators` property maybe `PauliSum` list. Typically `tfq.layers.PQC(circuit, cirq.Z(q))` works? We'll confirm with docs search.
4. L16 hybrid exercise: replace incoherent model with coherent classical+Keras pipeline or TFQ-only training loop:
```python
# Labels -> expectation values: build a tf.data pipeline that maps
# bitstrings to input circuits, then append a trainable PQC layer.
```
Simpler: show a Keras model with Input dtype string fed circuit tensors, PQC layer, Dense(1) head (no State layer):
```python
model = tf.keras.Sequential([
    tf.keras.layers.Input(shape=(), dtype=tf.string),
    tfq.layers.PQC(model_circuit, observables),  # operators=...
    tf.keras.layers.Dense(1, activation="sigmoid"),
])
```
This is coherent: input serialized circuits -> PQC -> expectation -> Dense. `tfq.convert_to_tensor` for circuits. Add comments that data must be circuits and classical preprocessing happens before encoding (or via controlled encodings). Good.
5. Replace CLOUD_GUIDES.google references in L16 with `<h4>Legacy / migration note</h4>` paragraph pointing to PennyLane/Qiskit ML/CUDA-Q (since Google Cloud hardware guide no longer applies); do not include Google setup block. But L10 still uses CLOUD_GUIDES.google. Remove `${CLOUD_GUIDES.google.setup}` and `.example` from L16 body only, insert migration note.
6. Errors box: update missing `import sympy` note; version pin note TFQ 0.7.6 requires TF 2.18.1, cirq-core==1.5.0, Keras 2; q5 explanation update from "e.g. TFQ 0.7 may require TF 2.11" to "TFQ 0.7.6 pins TensorFlow 2.18.1 and legacy Keras 2"; q10 "State is deprecated" distractor keep (false). Add one quiz? not needed; 10 Qs already.
7. Sources: `["TensorFlow Quantum 0.7.6 pyproject", "TFQ API docs (PQC/State)", "TensorFlow Quantum GitHub README"]`; `lastReviewed: "2026-12"`.
8. Banner: replace orange "Being rebuilt" with a legacy status box (not "being rebuilt").

**Verification:** static tests; no live execution (TFQ not installed on this platform); note in script skip TFQ with reason. `npm test`.

**Commit** `fix(content): rebuild L16 TFQ as honest legacy lesson with corrected PQC/State samples`.

---

## Task 2.6: Rebuild L17 Amazon Braket (and `LIBRARY_GUIDES.braket` + `CLOUD_GUIDES.aws`)

**Files:** `quantum-course/practical-examples.js`

1. `LIBRARY_GUIDES.braket.helloWorld`: fix measure + seeded? Braket no seed; use LocalSimulator:
```python
from braket.circuits import Circuit
from braket.devices import LocalSimulator

circuit = Circuit().h(0).cnot(0, 1)
circuit.measure([0, 1])   # measure(target_qubits) — no basis=/target= kwargs

result = LocalSimulator().run(circuit, shots=1024).result()
print("Results:", result.measurement_counts)
```
2. `CLOUD_GUIDES.aws.setup`: current providers line: `<p><strong>Current fleet (Dec 2026):</strong> IQM (Garnet, Emerald), AQT (IBEX-Q1), QuEra (Aquila, analog), Rigetti (Cepheus-1-108Q), IonQ (Forte family), plus Amazon SV1 simulator. D-Wave and Xanadu are not on Braket.</p>`; example fix measure call; maybe use `AwsDevice("arn:aws:braket:us-east-1::device/qpu/ionq/Forte-1")`? Device ARN can vary; better use `AwsDevice("arn:aws:braket:us-east-1::device/qpu/iqm/Garnet")` or placeholder `AwsDevice("<your-device-arn>")` with comment; keep generic `AwsDevice("arn:aws:braket:us-east-1::device/qpu/ionq/Forte-1")` maybe platform; to avoid stale exact ARN use `AwsDevice("arn:aws:braket:::device/quantum-simulator/amazon/sv1")` known SV1 ARN and mention swap ARN for hardware. Good.
3. L17 overview provider list replace with current fleet table/list; installation add `pip install amazon-braket-sdk`.
4. Errors box billing bullet: remove "bigger bill because default 1024" claim; replace with accurate: "Shots and device billing: `device.run(circuit, shots=...)` requires shots explicitly in current SDK? Actually `shots` is required? In Braket `device.run(task_specification, shots=...)` default? I think shots is optional default 1000? Hmm plan review says "manufactured default 1024 shots billing scare". We can say: "Unexpected Braket bill: hardware tasks are priced per shot and per task; check `shots=`, device pricing and queue before submitting; LocalSimulator is free." Keep accurate general.
   Keep IAM/S3, LocalSimulator vs AwsDevice (fix "bill" wording "only AwsDevice tasks bill and queue"), queues bullet.
5. Quiz: q4 currently billing "~1000x more shots" based on default 1024; plan says drop manufactured scare? Task 2.6 plan says "drop billing scare" in review? Wait review §5.1 L17 bullet: "drop the manufactured 'default 1024 shots' billing scare." Need rewrite q4 and q6 options that mention default 1024. Replace q4 with a real Braket scenario: e.g. "You call `circuit.measure([0,1], basis=['Z','Z'], target=[0,1])` and get TypeError. What's the fix?" correct: `circuit.measure([0,1])` only takes target qubits; arbitrary bases via ResultType expectation. q6 multi-select replace default shots option with "Hardware tasks are priced per shot/task; check device pricing and queue before submitting". Explanation update. Ensure concepts valid; pass validator.
   q1/q9 already rewritten in Phase 0; q2/q3 fine. q5 explanation mentions D-Wave as wrong tool; fine D-Wave exists but not on Braket; okay. q5 option "IonQ — trapped-ion all-to-all" correct.
6. Sources: `["Amazon Braket SDK 1.129 docs", "AWS Braket device list (verified 2026-12)"]`; `lastReviewed: "2026-12"`; remove orange banner.

**Verification:** verify-samples Braket runs; `npm test`. Also `lastReviewed` check.

**Commit** `fix(content): rewrite L17 Braket for Dec-2026 fleet and current SDK measure API`.

---

## Task 2.7: Refresh L20 Cloud comparison (and `CLOUD_GUIDES.azure` + orchestrator)

**Files:** `quantum-course/practical-examples.js`

1. L20 overview bullets: Hardware technologies → "superconducting, trapped-ion, neutral-atom (gate + analog), photonic, annealing"; add "logical qubits & error rates now the headline metric".
2. Provider comparison table rewrite (4 cols maybe add "Logical-qubit / 2026 status" column). Rows:
   - IBM Quantum | Superconducting (Heron; Nighthawk/Loon roadmap) | 100–150+ physical; logical-qubit roadmap | Starling FTQC planned 2029 (~200 LQ); Qiskit ecosystem, qLDPC decoder ASIC.
   - Google Quantum AI | Superconducting | Willow 105 | Below-threshold surface code (Dec 2024); Quantum Echoes verifiable advantage (Oct 2025); magic-state cultivation 99.99% (Oct 2026); hardware access not self-serve.
   - Quantinuum | Trapped-ion (Helios 98) | 98 physical | 99.9995% logical fidelity d=7 colour code (Oct 2026); Sol 2027/Apollo 2029 roadmaps.
   - IonQ | Trapped-ion | Forte 36; roadmap | all-to-all connectivity; Forte-Enterprise.
   - D-Wave | Annealing (Advantage2) | 5000+ annealer qubits | optimization/QUBO, not gate model.
   - Amazon Braket | Multi-provider | — | IQM/AQT/QuEra/Rigetti/IonQ + SV1.
   - Azure Quantum | Multi-provider | — | IonQ/Quantinuum/Rigetti/Pasqal; QDK/qiskit integration.
   - Neutral-atom (QuEra, Pasqal, Atom Computing) maybe included under Braket/Azure rows; a separate row "QuEra (via Braket/Azure)"? Table could list "QuEra" row.
   Note qubit counts are snapshot, vendor definitions differ.
3. Use-case table update: QML → "PennyLane/Qiskit ML + simulator; IBM/IonQ/Quantinuum hardware" (remove TFQ); Chemistry → Quantinuum/IonQ; Optimization → D-Wave; Learning → IBM Quantum; multi-provider → Braket/Azure.
4. Multi-cloud orchestrator code replace removed `from qiskit import execute` and undefined ibm_provider:
```python
from qiskit import QuantumCircuit, transpile
from qiskit_ibm_runtime import QiskitRuntimeService, Sampler

class QuantumOrchestrator:
    def __init__(self):
        self.service = QiskitRuntimeService()

    def run_on_ibm(self, circuit, shots=1024):
        backend = self.service.least_busy(operational=True, simulator=False)
        isa = transpile(circuit, backend)
        job = Sampler(mode=backend).run([isa], shots=shots)
        return job.result()[0].data.c.get_counts()

    def run_on_braket(self, circuit, device_arn, shots=1024):
        from braket.aws import AwsDevice
        task = AwsDevice(device_arn).run(circuit, shots=shots)
        return task.result().measurement_counts
```
(Check `.data.c` requires classical register named c / measure_all uses `meas`; sample circuit to create `QuantumCircuit(2,2)` measures to classical register `c` if `qc = QuantumCircuit(2, 2)`? In Qiskit 2.x `QuantumCircuit(2,2)` classical register is named `c`? default name `c`? In hello we used `qc.measure` and `result[0].data.c.get_counts()` earlier and it worked! Yes `QuantumCircuit(2,2)` names register 'c'. Good.)
5. Freshness section update: "last-verified as of **December 2026** (see dated provider table); note qubit counts are a snapshot and logical-qubit definitions differ across vendors; refresh quarterly." Keep honesty.
6. `CLOUD_GUIDES.azure` replace invalid package/module/backend with current:
```
pip install azure-quantum qiskit
# azure-quantum provider via Qiskit: from azure.quantum.qiskit import AzureQuantumProvider
```
Real API per review: `from azure.quantum import Workspace`; `from azure.quantum.qiskit import AzureQuantumProvider`; backend target `ionq.qpu.aria-1`? Audit said real target `ionq.qpu.aria-1` (though Aria retired 2025-26 per Braket; on Azure maybe Aria also retired? Could use `ionq.qpu.forte-1`? Risk; safer use `<provider>.qpu.<target>` placeholder e.g. `"ionq.qpu.<target>"` comment "inspect provider.get_backends()". Or `provider.get_backend("ionq.qpu.forte-1")` may be valid; we can't verify Azure. Use generic `provider.get_backend("ionq.qpu.<target>")`? Code then not runnable literally; better `backends = provider.get_backends(); print([b.name for b in backends]); backend = provider.get_backend(next(b.name for b in backends))`? Hmm `get_backends` returns backend objects; could do `backend = provider.get_backends()[0]` with comment. Keep illustrative. Use package `pip install azure-quantum qiskit`. Azure guide not used in any lesson currently? Check usage `CLOUD_GUIDES.azure` maybe none; fix anyway.
7. Quiz updates:
   - q1 explanation Quantinuum H2 → Helios (98) maybe; change "last-verified 2026-07" → 2026-12.
   - q4 explanation "IBM heavy-hex" fine; no issue.
   - q5 explanation update stale "IonQ wins on connectivity, IBM on ecosystem + qubit count, Google on ML integration..." → "IonQ/Quantinuum on connectivity/fidelity, IBM on ecosystem + logical-qubit roadmap, Google on QEC/verifiable-advantage research, D-Wave on annealing optimization, Braket/Azure on multi-provider access."
   - q6 explanation "(July 2026 snapshot)" → December 2026 snapshot.
   - q9 stem "Why does L20 stamp last-verified July 2026?" → "Why does L20 stamp a 'last verified' date (currently December 2026)?"; explanation update freshness.
   - q3 already updated.
   - q7/q8 fine.
8. `sources`: `["IBM Quantum roadmap (Mar 2026)", "Google Quantum AI blog (Oct 2025/Oct 2026)", "Quantinuum press (Oct 2026)", "AWS Braket docs (Dec 2026)", "Azure Quantum docs"]`; `lastReviewed: "2026-12"`.
9. Remove orange banner from L20.

**Verification:** `tests/frameworks.test.js`; `npm test`; verify no stale strings.

**Commit** `fix(content): refresh L20 cloud comparison to Dec-2026 logical-qubit snapshot and Azure guide`.

---

## Task 2.8: Interactive Lab honesty pass

**Files:** `quantum-course/practical-examples.js`

1. Default lab editor text → valid Qiskit 2.x Bell sample (`from qiskit import QuantumCircuit; from qiskit.primitives import StatevectorSampler; ...`).
2. `runCode`: prefix every returned output with a clear `"SIMULATED OUTPUT — no Python was executed in your browser.\n\n"`; fix Qiskit/Cirq outputs; also handle `pennylane`/`tfq`/`braket` strings with plausible simulated outputs (or generic "no preview available for this library"). Update `runCurrentCodeFromTrigger` success header from `✓ Success!` to `Simulated run complete (not executed)` so it doesn't pretend real execution.
3. Test in frameworks test: `quantumLab` content includes "simulates output"; test not needed for runtime; grep.

**Commit** `fix(content): label interactive lab outputs as simulated and refresh default snippet`.

---

## Task 2.9: L11 QEC restructure + L12/L21–L26 polish + passing-score normalization

**Files:** `quantum-course/phase3-curriculum.js`, `tests/validate.test.js`

1. **L11 QEC** — ensure the body follows "threshold → fault tolerance" narrative per review §4.1:
   - Keep bit-flip/Shor/Steane/surface-code fundamentals.
   - Add/README-position subsections: below-threshold on three experiments/two modalities (already added); **logical vs physical qubits** (what logical fidelity means, logical gate vs memory); **magic states & cultivation** (T-state resource; Google Oct 2026 99.99%, ~8% retention; distillation vs cultivation); **lattice surgery & real-time decoding** (why T-gate teleportation needs ~1µs decoding; Relay-BP; 2nm ASIC); **qLDPC codes** (IBM 6→5 connections, ~5000→2000 junctions; Bravyi et al.); **2029–2030 roadmaps** (IBM Starling 2029 ~200 LQ, Quantinuum Sol 2027 / Apollo 2029, IonQ 800 LQ 2027, DARPA QBI 2033; vendor logical counts not comparable).
   - Keep concepts; no quiz count change required; maybe add one quiz item? 10 already; just ensure explanations aligned.
2. **L12 Shor** — already Gidney 2025 updated; add one sentence linking resource estimate to logical qubits/surface code (magic-state cultivation; ~1600 logical qubits, ~1M physical). Ensure no contradictions remain (grep multi-billion etc).
3. **L21–L26 polish:**
   - Fix passing scores per level per AUTHORING_GUIDE §5.2: beginner 70, intermediate 75, advanced 80, expert 85, phd 90. Check current scores: run script to list per lesson; patch deviants (e.g. L11 advanced? currently maybe 80; L21/QFT expert 85; L22 85; L12 expert 85; L23-26 phd 90). Fix any mismatch.
   - Dedupe near-duplicate questions Q9/Q10 in L22–L26? Audit noted Q9/Q10 re-ask Q3/Q4 with thinner explanations across phase3. Need inspect each lesson's questions; rewrite Q9/Q10 to distinct facets or remove duplicates if exact. Could automate check for high similarity? We'll inspect per lesson later; at minimum L21 already fixed; check L22-L26. Add content test asserting no two questions in a lesson share normalized question text and passing scores match level map. Hmm text differs; add test for passing scores and simple duplicate-token Jaccard threshold? Better test exact normalized question stems uniqueness only; plus passing scores.
   - Add test in validate.test.js: per-level passingScore expected → catches deviations.
4. Update `lastReviewed`/`sources` for phase3 lessons? Add for framework/cloud only already in genai; conceptual lessons could add sources per review §5.2; add `sources`/`lastReviewed: "2026-12"` to all phase3 lessons maybe not necessary; add to L11/L12/L21-L26 sources list. This is content metadata; good.

**Verification:** `npm test`; grep checks; browser validator 0/0.

**Commit** `fix(content): restructure L11 fault-tolerance narrative; polish L12/L21–L26 and normalize passing scores`.

---

## Task 2.10: Remove banners, sync README/docs, final verification

**Files:** `quantum-course/practical-examples.js`, `quantum-course/README.md`, `tests/frameworks.test.js`

1. Remove the orange "Being rebuilt (Dec 2026 review)" banner from L9, L10, L17, L20; keep an updated "Legacy status" notice in L16; remove green banner from L15 (replaced by verified note).
2. Add `lastReviewed: "2026-12"` to all framework/cloud lessons (L9,L10,L15,L16,L17,L20) and sources updated.
3. README: update "several are being rebuilt" qualifier → "code samples refreshed against Qiskit 2.6, Cirq 1.8, PennyLane 0.45, Braket SDK 1.129 (Dec 2026); TFQ lesson kept as legacy notice"; maybe list framework lessons.
4. `tests/frameworks.test.js` assert no "Being rebuilt" strings remain and all 6 framework lessons have lastReviewed 2026-12.
5. Run `npm test` (expect ≥41), `node scripts/verify-samples.py` with `/tmp/qcourse-venv/bin/python`, browser validator smoke (optional local server), `git diff --check`.

**Commit** `docs/content: close Phase 2 — remove rebuild banners, sync README, final verification`.

---

## Verification matrix (end of Phase 2)

- `npm test` green with new framework/content invariants + passing-score test.
- `/tmp/qcourse-venv/bin/python scripts/verify-samples.py` passes Qiskit (Bell + teleportation), Cirq, PennyLane, Braket snippets; TFQ marked skipped-legacy.
- `grep` sweep clean for stale APIs/provider names/banners.
- Browser validator `validateCurriculum(COURSE_DATA)` → 0 errors / 0 warnings.

*Plan authored 2026-12-27 for Phase 2 of the Dec 2026 remediation.*
