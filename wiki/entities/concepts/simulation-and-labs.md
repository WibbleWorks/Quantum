# Simulation and Labs

## Pure simulation core

`quantum-course/quantum-sim.js` is a DOM-free statevector simulation core: complex statevectors, single- and two-qubit gates, Born-rule measurement, Bloch-vector math, depolarizing noise, and the named circuit target states used by `circuit-construction` quiz grading (`QS.CIRCUIT_TARGETS`: `bell`, `plus0`, `flip0`, `ghz`). Because it has no DOM dependency it is unit-tested directly in Node (`tests/simulations.test.js`, `tests/study-tools.test.js`).

## Interactive visualizations

`quantum-course/quantum-animations.js` drives the interactive widgets:

- **Bloch sphere playground** — a 2D interactive playground (not 3D) driven by a real statevector: θ/φ sliders, X/Y/Z/H/S/T gates moving the state arrow, Born-rule measurement collapse, orthographic projection with depth-shaded great circles, and a live text readout for screen readers.
- **Double-slit histogram** — fires 100 or 1000 particles sampled from |ψ|² and accumulates a landing histogram; an observation toggle collapses fringes to an envelope.
- **Quantum circuit simulator** — wire-click target selection (not drag-and-drop), H/X/Y/Z/S/T/CNOT/CZ/SWAP/Measure gates on 1–4 qubits, real 2ⁿ statevector probability chart, and an optional stochastic depolarizing-noise slider.

The historical claim of "drag-and-drop gates" or "60 FPS" is not shipped; the modern docs deliberately retract those promises.

## Framework labs

`practical-examples.js` holds the hands-on framework lessons (Qiskit L9, Cirq L10, PennyLane L15, TensorFlow Quantum L16, Braket L17, cloud L20) with pinned library guides, runnable code blocks, and the simulated `QuantumLab` interactive lab. Framework content was refreshed in December 2026 against Qiskit 2.6.3/Aer 0.18.4, Cirq 1.8.0, PennyLane 0.45.1, and Braket SDK 1.129.0; TensorFlow Quantum is presented as a community-maintained legacy framework with a legacy notice. Executable samples are verified by `scripts/verify-samples.py` against `requirements-verify.txt`.

See [Question Types and Assessment](question-types-and-assessment.md), [Curriculum Registry](curriculum-registry.md), and [Validation and Build Tooling](../tools/validation-and-build-tooling.md).

Last updated: 2027-01-01 | Sources: quantum-course/quantum-sim.js, quantum-course/quantum-animations.js, quantum-course/README.md, docs/AUTHORING_GUIDE.md, docs/REVIEW_2026-12.md, requirements-verify.txt
