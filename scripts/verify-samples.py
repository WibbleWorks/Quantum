#!/usr/bin/env python3
"""Verify the framework code samples shipped in the Dec-2026 course lessons.

Run with the pinned venv (see docs/plans/2026-12-27-phase-2-framework-rebuild.md):
    /tmp/qcourse-venv/bin/python scripts/verify-samples.py

Samples mirror the code blocks in quantum-course/practical-examples.js
(LIBRARY_GUIDES + lesson exercises). tests/frameworks.test.js asserts the lesson
text carries the matching idioms; this script proves the snippets actually run
on Qiskit 2.6.3, qiskit-aer 0.18.4, Cirq 1.8.0, PennyLane 0.45.1 and the
Amazon Braket SDK 1.129.0.

TensorFlow Quantum is community-maintained legacy (TF 2.18.1 + legacy Keras 2)
and is intentionally not installed/executed here; its samples are static-checked
by tests/frameworks.test.js.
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
        print("Bob's outcomes:", dict(Counter(k.split()[0] for k in counts)))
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
        bob_bits = {k.split()[0] for k in counts if " " in k}
        assert bob_bits == {"1"}, f"bob should always be 1, got keys {list(counts)[:5]}"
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

    def braket_bell():
        ns = run_sample("braket-bell")
        counts = ns["result"].measurement_counts
        assert set(counts) <= {"00", "11"}, counts
        assert sum(counts.values()) == 1024, counts

    print("verify-samples (skipping TFQ — legacy, static-checked only):")
    check("qiskit-bell", qiskit_bell)
    check("qiskit-teleport", qiskit_teleport)
    check("cirq-bell", cirq_bell)
    check("pennylane-circuit", pennylane_circuit)
    check("braket-bell", braket_bell)

    if failures:
        print(f"\n{len(failures)} sample(s) FAILED")
        return 1
    print("\nverify-samples: all 5 executable samples passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
