#!/usr/bin/env python3
"""Verify the framework code samples shipped in the Dec-2026 course lessons.

Run with the pinned venv (see docs/plans/2026-12-27-phase-2-framework-rebuild.md):
    /tmp/qcourse-venv/bin/python scripts/verify-samples.py

Samples mirror the code blocks in quantum-course/practical-examples.js
(LIBRARY_GUIDES + lesson exercises). tests/framework-*.test.js / tests/frameworks-all.test.js assert the
lesson text carries the matching idioms; this script proves the snippets actually run
on Qiskit 2.6.3, qiskit-aer 0.18.4, Cirq 1.8.0, PennyLane 0.45.1 and the
Amazon Braket SDK 1.129.0.

TensorFlow Quantum is community-maintained legacy (TF 2.18.1 + legacy Keras 2)
and is intentionally not installed/executed here; its samples are static-checked
by tests/frameworks-all.test.js.
"""
from __future__ import annotations

import contextlib
import io
import math
import textwrap
import traceback

SAMPLES = {
    "qiskit-bell": '''
        from qiskit import QuantumCircuit
        from qiskit.primitives import StatevectorSampler

        qc = QuantumCircuit(2, 2)
        qc.h(0)
        qc.cx(0, 1)
        qc.measure([0, 1], [0, 1])

        sampler = StatevectorSampler()
        job = sampler.run([qc], shots=1024)
        result = job.result()
        print("Bell state results:", result[0].data.c.get_counts())
    ''',
    "qiskit-teleport": '''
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
    ''',
    "cirq-bell": '''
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
    ''',
    "pennylane-circuit": '''
        import pennylane as qp
        from pennylane import numpy as np

        dev = qp.device("default.qubit", wires=2)  # lightning.qubit is faster when wheels exist

        @qp.qnode(dev, interface="autograd")
        def circuit(params):
            qp.RY(params[0], wires=0)
            qp.CNOT(wires=[0, 1])
            return qp.expval(qp.PauliZ(0))

        result = circuit(np.array([0.5], requires_grad=True))
        print("Expectation value:", result)
    ''',
    "cirq-grover": '''
        import cirq

        qubits = cirq.LineQubit.range(2)
        circuit = cirq.Circuit(
            cirq.H(qubits[0]),
            cirq.H(qubits[1]),
            cirq.CZ(qubits[0], qubits[1]),
            cirq.H(qubits[0]),
            cirq.H(qubits[1]),
            cirq.X(qubits[0]),
            cirq.X(qubits[1]),
            cirq.CZ(qubits[0], qubits[1]),
            cirq.X(qubits[0]),
            cirq.X(qubits[1]),
            cirq.H(qubits[0]),
            cirq.H(qubits[1]),
            cirq.measure(*qubits, key="result"),
        )
        result = cirq.Simulator().run(circuit, repetitions=1024)
        print("Grover results:", result.histogram(key="result"))
    ''',
    "pennylane-exercise": '''
        import pennylane as qp
        from pennylane import numpy as np

        dev = qp.device("default.qubit", wires=4)

        @qp.qnode(dev, interface="autograd")
        def circuit(inputs, weights):
            for i in range(2):
                qp.RY(np.pi * inputs[i], wires=i)
            for i in range(2):
                qp.RY(weights[i], wires=i)
            qp.CNOT(wires=[0, 1])
            qp.CNOT(wires=[1, 2])
            return [qp.expval(qp.PauliZ(i)) for i in range(2)]

        weights = np.array([0.1, 0.2], requires_grad=True)
        inputs = np.array([0.3, 0.4])
        result = circuit(inputs, weights)
        print("Circuit expectation values:", result)
    ''',
    "capstone-noise": '''
        from qiskit import QuantumCircuit
        from qiskit.primitives import StatevectorSampler
        from qiskit_aer import AerSimulator
        from qiskit_aer.noise import NoiseModel, depolarizing_error

        def bell_circuit():
            qc = QuantumCircuit(2, 2)
            qc.h(0)
            qc.cx(0, 1)
            qc.measure([0, 1], [0, 1])
            return qc

        qc = bell_circuit()

        # 1. Ideal statevector run (no noise)
        ideal = StatevectorSampler().run([qc], shots=1024).result()[0].data.c.get_counts()

        # 2. Noisy run: depolarizing noise on the H and CX gates
        noise = NoiseModel()
        noise.add_all_qubit_quantum_error(depolarizing_error(0.02, 1), ["h"])
        noise.add_all_qubit_quantum_error(depolarizing_error(0.05, 2), ["cx"])
        noisy_sim = AerSimulator(noise_model=noise)
        noisy = noisy_sim.run(qc, shots=1024).result().get_counts()

        print("ideal:", ideal)
        print("noisy:", noisy)
    ''',
    "braket-bell": '''
        from braket.circuits import Circuit
        from braket.devices import LocalSimulator

        circuit = Circuit().h(0).cnot(0, 1)
        circuit.measure([0, 1])  # target qubits only (no basis=/target= kwargs)

        device = LocalSimulator()
        task = device.run(circuit, shots=1024)
        result = task.result()
        print("Results:", result.measurement_counts)
    ''',
}


# Cloud snippets that cannot run without accounts/credentials: compile-check only.
CLOUD_SNIPPETS = {
    "ibm-example": """
from qiskit import QuantumCircuit, transpile
from qiskit_ibm_runtime import QiskitRuntimeService, Sampler

service = QiskitRuntimeService()
backend = service.least_busy(operational=True, simulator=False)
qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure([0, 1], [0, 1])
isa_circuit = transpile(qc, backend)
job = Sampler(mode=backend).run([isa_circuit], shots=1024)
result = job.result()
print(result[0].data.c.get_counts())
""",
    "aws-example": """
from braket.circuits import Circuit
from braket.aws import AwsDevice

circuit = Circuit().h(0).cnot(0, 1)
circuit.measure([0, 1])
device = AwsDevice("arn:aws:braket:::device/quantum-simulator/amazon/sv1")
task = device.run(circuit, shots=1024)
result = task.result()
print("Results:", result.measurement_counts)
""",
    "azure-example": """
from azure.quantum import Workspace
from azure.quantum.qiskit import AzureQuantumProvider
from qiskit import QuantumCircuit, transpile

workspace = Workspace(subscription_id="YOUR_SUBSCRIPTION_ID", resource_group="YOUR_RESOURCE_GROUP", name="YOUR_WORKSPACE", location="eastus")
provider = AzureQuantumProvider(workspace)
backend = provider.backends()[0]
qc = QuantumCircuit(2, 2)
qc.h(0)
qc.cx(0, 1)
qc.measure([0, 1], [0, 1])
isa_circuit = transpile(qc, backend)
job = backend.run(isa_circuit, shots=1024)
result = job.result()
print(result.get_counts())
""",
    "orchestrator": """
from qiskit import QuantumCircuit, transpile
from qiskit_ibm_runtime import QiskitRuntimeService, Sampler

class QuantumOrchestrator:
    def __init__(self):
        self.service = QiskitRuntimeService()

    def run_on_ibm(self, circuit, shots=1024):
        backend = self.service.least_busy(operational=True, simulator=False)
        isa_circuit = transpile(circuit, backend)
        job = Sampler(mode=backend).run([isa_circuit], shots=shots)
        return job.result()[0].data.c.get_counts()

    def run_on_braket(self, circuit, device_arn, shots=1024):
        from braket.aws import AwsDevice
        task = AwsDevice(device_arn).run(circuit, shots=shots)
        return task.result().measurement_counts

qc = QuantumCircuit(2, 2)
qc.h(0); qc.cx(0, 1); qc.measure([0, 1], [0, 1])
orchestrator = QuantumOrchestrator()
""",
}


def run_sample(name: str) -> dict:
    code = textwrap.dedent(SAMPLES[name]).strip() + "\n"
    ns: dict = {}
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec(compile(code, f"sample:{name}", "exec"), ns)
    return ns


def main() -> int:
    failures = []

    def check(name, fn):
        try:
            fn()
            print(f"  PASS {name}")
        except Exception as exc:  # noqa: BLE001
            failures.append((name, exc))
            print(f"  FAIL {name}: {exc}")
            traceback.print_exc(limit=2)

    def qiskit_bell():
        ns = run_sample("qiskit-bell")
        counts = ns["result"][0].data.c.get_counts()
        assert set(counts) <= {"00", "11"}, counts
        assert sum(counts.values()) == 1024, counts
        assert counts.get("00", 0) > 350 and counts.get("11", 0) > 350, counts

    def qiskit_teleport():
        ns = run_sample("qiskit-teleport")
        counts = ns["counts"]
        assert sum(counts.values()) == 1024, counts
        bob_bits = {k.split()[0] for k in counts if " " in k}
        assert bob_bits == {"1"}, f"bob should always be 1, got keys {list(counts)[:5]}"
        assert dict(ns["bob_counts"]) == {"1": 1024}, ns["bob_counts"]
        alice_patterns = {k.split()[1] for k in counts if " " in k}
        assert len(alice_patterns) >= 3, f"alice outcomes should be random, got {alice_patterns}"

    def cirq_bell():
        ns1 = run_sample("cirq-bell")
        h1 = dict(ns1["result"].histogram(key="result"))
        assert set(h1) <= {0, 3}, h1
        assert sum(h1.values()) == 1024, h1
        ns2 = run_sample("cirq-bell")
        h2 = dict(ns2["result"].histogram(key="result"))
        assert h1 == h2, f"seeded runs differ: {h1} vs {h2}"

    def pennylane_circuit():
        ns = run_sample("pennylane-circuit")
        val = float(ns["result"])
        assert abs(val - math.cos(0.5)) < 1e-6, val

    def cirq_grover():
        ns = run_sample("cirq-grover")
        h = dict(ns["result"].histogram(key="result"))
        assert set(h) == {3}, f"2-qubit Grover should mark |11> (3), got {h}"
        assert sum(h.values()) == 1024

    def pennylane_exercise():
        ns = run_sample("pennylane-exercise")
        vals = [float(x) for x in ns["result"]]
        assert len(vals) == 2 and all(math.isfinite(v) and -1.0 <= v <= 1.0 for v in vals), vals

    def capstone_noise():
        ns = run_sample("capstone-noise")
        ideal = ns["ideal"]
        noisy = ns["noisy"]
        assert set(ideal) <= {"00", "11"}, f"ideal Bell should only yield 00/11, got {ideal}"
        assert sum(ideal.values()) == 1024, ideal
        assert sum(noisy.values()) == 1024, noisy
        assert any(k in noisy for k in ("01", "10")), f"noisy run should show 01/10 leakage, got {noisy}"

    def braket_bell():
        ns = run_sample("braket-bell")
        counts = ns["result"].measurement_counts
        assert set(counts) <= {"00", "11"}, counts
        assert sum(counts.values()) == 1024, counts

    print("verify-samples (skipping TFQ — legacy, static-checked only):")
    check("qiskit-bell", qiskit_bell)
    check("qiskit-teleport", qiskit_teleport)
    check("cirq-bell", cirq_bell)
    check("cirq-grover", cirq_grover)
    check("pennylane-circuit", pennylane_circuit)
    check("pennylane-exercise", pennylane_exercise)
    check("capstone-noise", capstone_noise)
    check("braket-bell", braket_bell)
    for name, code in CLOUD_SNIPPETS.items():
        try:
            compile(textwrap.dedent(code), f"cloud:{name}", "exec")
            print(f"  PASS cloud-syntax {name}")
        except SyntaxError as exc:
            failures.append((f"cloud-syntax-{name}", exc))
            print(f"  FAIL cloud-syntax {name}: {exc}")

    if failures:
        print(f"\n{len(failures)} sample(s) FAILED")
        return 1
    print(f"\nverify-samples: all 8 executable samples + {len(CLOUD_SNIPPETS)} cloud syntax checks passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
