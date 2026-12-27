// quantum-sim.js — pure quantum simulation core. NO DOM access.
// Loaded before quantum-animations.js in index.html; loaded directly in
// Node tests via tests/helpers/load-course.js.
//
// Statevector: Array of {re, im} amplitudes, length 2^n.
// Indexing: qubit 0 is the MOST significant bit (matches the course lessons'
// |q0 q1 ...> notation and the L5 CNOT matrix: CNOT(0,1) maps |10> (idx 2)
// to |11> (idx 3)). Bit position of qubit q is (n - 1 - q).
(function (global) {
    'use strict';

    function c(re, im) { return { re: re, im: im || 0 }; }
    function cmul(z, w) { return { re: z.re * w.re - z.im * w.im, im: z.re * w.im + z.im * w.re }; }
    function cadd(z, w) { return { re: z.re + w.re, im: z.im + w.im }; }
    function cabs2(z) { return z.re * z.re + z.im * z.im; }
    function carg(z) { return Math.atan2(z.im, z.re); }

    function zeros(n) {
        var sv = new Array(Math.pow(2, n));
        for (var i = 0; i < sv.length; i++) sv[i] = { re: 0, im: 0 };
        sv[0] = { re: 1, im: 0 };
        return sv;
    }

    function clone(sv) {
        return sv.map(function (a) { return { re: a.re, im: a.im }; });
    }

    // ---- 2x2 gates (complex entries) ----
    var GATES = {
        I: [[c(1), c(0)], [c(0), c(1)]],
        X: [[c(0), c(1)], [c(1), c(0)]],
        Y: [[c(0), c(0, -1)], [c(0, 1), c(0)]],
        Z: [[c(1), c(0)], [c(0), c(-1)]],
        H: [[c(Math.SQRT1_2), c(Math.SQRT1_2)], [c(Math.SQRT1_2), c(-Math.SQRT1_2)]],
        S: [[c(1), c(0)], [c(0), c(0, 1)]],
        T: [[c(1), c(0)], [c(0), { re: Math.SQRT1_2, im: Math.SQRT1_2 }]],
        RX: function (t) {
            var cs = Math.cos(t / 2), sn = Math.sin(t / 2);
            // RX(t) = cos(t/2) I - i sin(t/2) X  (both off-diagonals -i sin)
            return [[{ re: cs, im: 0 }, c(0, -sn)], [c(0, -sn), { re: cs, im: 0 }]];
        },
        RY: function (t) {
            var cs = Math.cos(t / 2), sn = Math.sin(t / 2);
            return [[{ re: cs, im: 0 }, c(-sn, 0)], [c(sn, 0), { re: cs, im: 0 }]];
        },
        RZ: function (t) {
            return [[{ re: Math.cos(t / 2), im: -Math.sin(t / 2) }, c(0)],
                    [c(0), { re: Math.cos(t / 2), im: Math.sin(t / 2) }]];
        }
    };

    // ---- 4x4 two-qubit gates, basis order |c t> = 00,01,10,11 ----
    var GATE4 = {
        CNOT: [[c(1), c(0), c(0), c(0)], [c(0), c(1), c(0), c(0)],
               [c(0), c(0), c(0), c(1)], [c(0), c(0), c(1), c(0)]],
        CZ:   [[c(1), c(0), c(0), c(0)], [c(0), c(1), c(0), c(0)],
               [c(0), c(0), c(1), c(0)], [c(0), c(0), c(0), c(-1)]],
        SWAP: [[c(1), c(0), c(0), c(0)], [c(0), c(0), c(1), c(0)],
               [c(0), c(1), c(0), c(0)], [c(0), c(0), c(0), c(1)]]
    };

    // Qubit q is bit position (n - 1 - q): qubit 0 is the MOST significant bit.
    function bitOf(n, q) { return 1 << (n - 1 - q); }

    // Apply a 2x2 gate to qubit q.
    function apply1(sv, n, gate, q) {
        var bit = bitOf(n, q);
        var out = clone(sv);
        var g00 = gate[0][0], g01 = gate[0][1], g10 = gate[1][0], g11 = gate[1][1];
        for (var i = 0; i < sv.length; i++) {
            if ((i & bit) !== 0) continue;      // process each (q=0,q=1) pair once
            var j = i | bit;
            var a = sv[i], b = sv[j];
            out[i] = cadd(cmul(g00, a), cmul(g01, b));
            out[j] = cadd(cmul(g10, a), cmul(g11, b));
        }
        return out;
    }

    function blockSum(row, vec) {
        var re = 0, im = 0;
        for (var k = 0; k < 4; k++) {
            var m = row[k];
            if (m.re === 0 && m.im === 0) continue;
            re += m.re * vec[k].re - m.im * vec[k].im;
            im += m.re * vec[k].im + m.im * vec[k].re;
        }
        return { re: re, im: im };
    }

    // Apply a 4x4 gate to (control, target). For each assignment of the other
    // qubits (a "base" index with both bits clear), the four amplitudes
    // (c,t) in {00,01,10,11} form a 4-vector the gate acts on.
    function apply2(sv, n, gate4, control, target) {
        if (control === target) throw new Error('control and target must differ');
        var out = clone(sv);
        var cMask = bitOf(n, control), tMask = bitOf(n, target);
        var both = cMask | tMask;
        for (var base = 0; base < sv.length; base++) {
            if ((base & both) !== 0) continue;   // only bases with c=0, t=0
            // vec ordering matches the gate matrix basis |c t> = 00, 01, 10, 11
            var vec = [sv[base], sv[base | tMask], sv[base | cMask], sv[base | both]];
            out[base] = blockSum(gate4[0], vec);
            out[base | tMask] = blockSum(gate4[1], vec);
            out[base | cMask] = blockSum(gate4[2], vec);
            out[base | both] = blockSum(gate4[3], vec);
        }
        return out;
    }

    function probs(sv) { return sv.map(cabs2); }

    // Projective measurement. rng: () => [0,1). The collapsed state is
    // renormalized so its probabilities sum to 1.
    // Returns {outcome, state, probabilities}.
    function measure(sv, rng) {
        rng = rng || Math.random;
        var p = probs(sv);
        var r = rng(), acc = 0, outcome = sv.length - 1;
        for (var i = 0; i < p.length; i++) {
            acc += p[i];
            if (r < acc) { outcome = i; break; }
        }
        var norm = Math.sqrt(p[outcome]) || 1;
        var state = new Array(sv.length);
        for (var k = 0; k < sv.length; k++) {
            state[k] = (k === outcome)
                ? { re: sv[k].re / norm, im: sv[k].im / norm }
                : { re: 0, im: 0 };
        }
        return { outcome: outcome, state: state, probabilities: p };
    }

    // ---- Bloch sphere (single qubit) ----
    // |psi> = cos(theta/2)|0> + e^{i phi} sin(theta/2)|1>
    // theta = 2*acos(|alpha|); phi = arg(beta) - arg(alpha).
    function blochAngles(sv) {
        var a = sv[0], b = sv[1];
        var norm = Math.sqrt(cabs2(a) + cabs2(b)) || 1;
        var alpha = { re: a.re / norm, im: a.im / norm };
        var cosHalf = Math.min(1, Math.sqrt(cabs2(alpha)));
        var theta = 2 * Math.acos(cosHalf);
        var phi = carg(b) - carg(alpha);
        return { theta: theta, phi: phi };
    }

    function fromBloch(theta, phi) {
        return [
            { re: Math.cos(theta / 2), im: 0 },
            { re: Math.sin(theta / 2) * Math.cos(phi), im: Math.sin(theta / 2) * Math.sin(phi) }
        ];
    }

    // ---- Noise (pedagogical depolarizing approximation) ----
    // With probability p, apply a uniformly random Pauli (X, Y, or Z) to each
    // qubit; otherwise identity. Stochastic sampling of the channel — correct
    // for measurement-statistics demos; not a density-matrix evolution.
    function applyNoise(sv, n, p, rng) {
        rng = rng || Math.random;
        if (p <= 0) return sv;
        var out = clone(sv);
        for (var q = 0; q < n; q++) {
            if (rng() < p) {
                var pick = rng();
                var g = pick < 1 / 3 ? GATES.X : (pick < 2 / 3 ? GATES.Y : GATES.Z);
                out = apply1(out, n, g, q);
            }
        }
        return out;
    }

    // ---- Double-slit landing distribution ----
    // Unobserved: I(y) ∝ sinc²(π a y / λ) · cos²(π d y / λ)  (envelope × fringes)
    // Observed (which-path): envelope only — no fringes.
    // Returns y in normalized units [-1, 1]. Constants chosen so ~8-9 fringes
    // fit under the envelope on [-1, 1].
    var DS = { d: 0.25, a: 0.06, lam: 0.05, N: 2001 };
    var _dsCache = { observed: null, ys: null, cdf: null };

    function singleSlitEnvelope(y) {
        var u = Math.PI * DS.a * y / DS.lam;
        if (Math.abs(u) < 1e-9) return 1;
        var s = Math.sin(u) / u;
        return s * s;
    }

    function sampleDoubleSlit(observed, rng) {
        rng = rng || Math.random;
        observed = !!observed;
        if (_dsCache.observed !== observed) {
            var ys = new Float64Array(DS.N), cdf = new Float64Array(DS.N), cum = 0;
            for (var i = 0; i < DS.N; i++) {
                var y = -1 + 2 * i / (DS.N - 1);
                var env = singleSlitEnvelope(y);
                var I = observed ? env
                    : env * Math.pow(Math.cos(Math.PI * DS.d * y / DS.lam), 2);
                ys[i] = y;
                cum += I;
                cdf[i] = cum;
            }
            for (var j = 0; j < DS.N; j++) cdf[j] /= cum;
            _dsCache = { observed: observed, ys: ys, cdf: cdf };
        }
        var r = rng();
        var lo = 0, hi = DS.N - 1;
        while (lo < hi) {
            var mid = (lo + hi) >> 1;
            if (_dsCache.cdf[mid] < r) lo = mid + 1; else hi = mid;
        }
        return _dsCache.ys[lo];
    }

    // ---- Circuit evolution + target-state grading (Phase 4) ----
    // gates: [{type:'H', qubit:0}, {type:'CNOT', control:0, target:1}, ...]
    function evolveCircuit(n, gates) {
        var sv = zeros(n);
        (gates || []).forEach(function (g) {
            if (!g || !g.type) return;
            if (GATE4[g.type]) {
                sv = apply2(sv, n, GATE4[g.type], g.control, g.target);
            } else if (GATES[g.type] && typeof GATES[g.type] !== 'function') {
                var q = (g.qubit !== undefined && g.qubit !== null) ? g.qubit : g.target;
                sv = apply1(sv, n, GATES[g.type], q);
            } else {
                throw new Error('Unknown circuit gate: ' + g.type);
            }
        });
        return sv;
    }

    // |<a|b>|^2 — invariant under global phase, 1 for identical states.
    function fidelity(svA, svB) {
        if (!svA || !svB || svA.length !== svB.length) return 0;
        var re = 0, im = 0;
        for (var i = 0; i < svA.length; i++) {
            // conj(a) * b
            re += svA[i].re * svB[i].re + svA[i].im * svB[i].im;
            im += svA[i].re * svB[i].im - svA[i].im * svB[i].re;
        }
        return re * re + im * im;
    }

    // Named target states for circuit-construction questions.
    function _basisAmp(n, entries) {
        var sv = new Array(1 << n);
        for (var i = 0; i < sv.length; i++) sv[i] = { re: 0, im: 0 };
        entries.forEach(function (e) { sv[e[0]] = { re: e[1], im: e[2] || 0 }; });
        return sv;
    }
    var S2 = Math.SQRT1_2;
    var CIRCUIT_TARGETS = {
        // (|00> + |11>)/sqrt(2)  — H(0) then CNOT(0 -> 1)
        bell: { qubits: 2, label: '(|00> + |11>)/sqrt(2)', sv: _basisAmp(2, [[0, S2], [3, S2]]) },
        // |10>: qubit 0 = 1, qubit 1 = 0 (X on q0)
        flip0: { qubits: 2, label: '|10>', sv: _basisAmp(2, [[2, 1]]) },
        // |+>|0> = (|00> + |10>)/sqrt(2) (H on q0)
        plus0: { qubits: 2, label: '|+>|0>', sv: _basisAmp(2, [[0, S2], [2, S2]]) },
        // (|000> + |111>)/sqrt(2) — H(0), CNOT(0->1), CNOT(1->2)
        ghz: { qubits: 3, label: '(|000> + |111>)/sqrt(2)', sv: _basisAmp(3, [[0, S2], [7, S2]]) }
    };

    // Returns null when the target is unknown or its qubit count differs.
    function circuitFidelity(n, gates, targetName) {
        var target = CIRCUIT_TARGETS[targetName];
        if (!target || target.qubits !== n) return null;
        return fidelity(evolveCircuit(n, gates), target.sv);
    }

    var QS = {
        zeros: zeros, clone: clone, probs: probs,
        apply1: apply1, apply2: apply2,
        measure: measure,
        blochAngles: blochAngles, fromBloch: fromBloch,
        applyNoise: applyNoise,
        sampleDoubleSlit: sampleDoubleSlit,
        evolveCircuit: evolveCircuit,
        fidelity: fidelity,
        circuitFidelity: circuitFidelity,
        CIRCUIT_TARGETS: CIRCUIT_TARGETS,
        GATES: GATES, GATE4: GATE4
    };

    global.QS = QS;
})(typeof window !== 'undefined' ? window : this);
