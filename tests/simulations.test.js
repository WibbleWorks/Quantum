'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadScripts } = require('./helpers/load-course');

function sim() {
    const ctx = loadScripts(['quantum-sim.js']);
    return ctx.QS;
}
const near = (a, b, eps) => assert.ok(Math.abs(a - b) < (eps || 1e-9), `${a} !~ ${b}`);
const re = (z) => z.re, im = (z) => z.im;

test('zeros: |0..0> normalized', () => {
    const QS = sim();
    const sv = QS.zeros(2);
    assert.strictEqual(sv.length, 4);
    near(re(sv[0]), 1); near(im(sv[0]), 0);
    near(re(sv[1]), 0); near(re(sv[2]), 0); near(re(sv[3]), 0);
});

test('H on |0> -> equal superposition; X on |0> -> |1>; Y on |0> -> i|1>', () => {
    const QS = sim();
    let sv = QS.apply1(QS.zeros(1), 1, QS.GATES.H, 0);
    near(re(sv[0]), Math.SQRT1_2); near(re(sv[1]), Math.SQRT1_2);
    sv = QS.apply1(QS.zeros(1), 1, QS.GATES.X, 0);
    near(re(sv[0]), 0); near(re(sv[1]), 1);
    sv = QS.apply1(QS.zeros(1), 1, QS.GATES.Y, 0);
    near(re(sv[1]), 0); near(im(sv[1]), 1);
});

test('H on |1> -> (|0> - |1>)/sqrt2; H*H = I (second column must be ±)', () => {
    const QS = sim();
    const one = [{ re: 0, im: 0 }, { re: 1, im: 0 }];
    const h1 = QS.apply1(one, 1, QS.GATES.H, 0);
    near(re(h1[0]), Math.SQRT1_2); near(re(h1[1]), -Math.SQRT1_2);
    // H is its own inverse on a generic state
    const sv2 = QS.fromBloch(1.1, 0.3);
    const back = QS.apply1(QS.apply1(sv2, 1, QS.GATES.H, 0), 1, QS.GATES.H, 0);
    near(re(back[0]), re(sv2[0]), 1e-9); near(im(back[0]), im(sv2[0]), 1e-9);
    near(re(back[1]), re(sv2[1]), 1e-9); near(im(back[1]), im(sv2[1]), 1e-9);
    // H X H = Z: HXH|0> = |0>; HXH|1> = |1>
    let z0 = QS.apply1(QS.zeros(1), 1, QS.GATES.H, 0);
    z0 = QS.apply1(z0, 1, QS.GATES.X, 0);
    z0 = QS.apply1(z0, 1, QS.GATES.H, 0);
    near(re(z0[0]), 1); near(re(z0[1]), 0);
});

test('RX(pi/2)|0> = [1/sqrt2, -i/sqrt2]; RX matrix exact', () => {
    const QS = sim();
    const sv = QS.apply1(QS.zeros(1), 1, QS.GATES.RX(Math.PI / 2), 0);
    near(re(sv[0]), Math.SQRT1_2); near(im(sv[0]), 0);
    near(re(sv[1]), 0); near(im(sv[1]), -Math.SQRT1_2);
});

test('T on |+> = [1/sqrt2, e^{i pi/4}/sqrt2]', () => {
    const QS = sim();
    let sv = QS.apply1(QS.zeros(1), 1, QS.GATES.H, 0);
    sv = QS.apply1(sv, 1, QS.GATES.T, 0);
    near(re(sv[0]), Math.SQRT1_2);
    near(re(sv[1]), Math.SQRT1_2 * Math.SQRT1_2);
    near(im(sv[1]), Math.SQRT1_2 * Math.SQRT1_2);
});

test('RX(pi) on |0> -> |1> up to phase; probabilities correct', () => {
    const QS = sim();
    const sv = QS.apply1(QS.zeros(1), 1, QS.GATES.RX(Math.PI), 0);
    const p = QS.probs(sv);
    near(p[0], 0); near(p[1], 1);
});

test('CNOT(0,1): |10> -> |11>; CNOT(1,0): |01> -> |11>; |+>|0> -> Bell', () => {
    const QS = sim();
    // |10> = index 2 with q0 = MSB
    let sv = QS.zeros(2); sv[2] = { re: 1, im: 0 };
    sv = QS.apply2(sv, 2, QS.GATE4.CNOT, 0, 1);
    near(re(sv[3]), 1); near(re(sv[2]), 0);
    // CNOT(1,0) maps |01> (idx 1) -> |11> (idx 3)
    sv = QS.zeros(2); sv[1] = { re: 1, im: 0 };
    sv = QS.apply2(sv, 2, QS.GATE4.CNOT, 1, 0);
    near(re(sv[3]), 1); near(re(sv[1]), 0);
    // Bell
    sv = QS.apply1(QS.zeros(2), 2, QS.GATES.H, 0);
    sv = QS.apply2(sv, 2, QS.GATE4.CNOT, 0, 1);
    const p = QS.probs(sv);
    near(p[0], 0.5); near(p[3], 0.5);
    near(p[1], 0); near(p[2], 0);
    // amplitudes both +1/sqrt2 (Bell state Phi+)
    near(re(sv[0]), Math.SQRT1_2); near(re(sv[3]), Math.SQRT1_2);
});

test('CZ on |11> -> phase -1; SWAP exchanges |01> and |10>', () => {
    const QS = sim();
    let sv = QS.zeros(2); sv[3] = { re: 1, im: 0 };
    sv = QS.apply2(sv, 2, QS.GATE4.CZ, 0, 1);
    near(re(sv[3]), -1);
    sv = QS.zeros(2); sv[1] = { re: 1, im: 0 }; // |01>
    sv = QS.apply2(sv, 2, QS.GATE4.SWAP, 0, 1);
    near(re(sv[2]), 1); near(re(sv[1]), 0);
});

test('GHZ-3 (H, CNOT(0,1), CNOT(1,2)): only |000> and |111> at 50% each; probs sum to 1', () => {
    const QS = sim();
    let sv = QS.zeros(3);
    sv = QS.apply1(sv, 3, QS.GATES.H, 0);
    sv = QS.apply2(sv, 3, QS.GATE4.CNOT, 0, 1);
    sv = QS.apply2(sv, 3, QS.GATE4.CNOT, 1, 2);
    const p = QS.probs(sv);
    near(p[0], 0.5); near(p[7], 0.5);
    for (let k = 1; k < 7; k++) near(p[k], 0);
    near(p.reduce((a, b) => a + b, 0), 1);
    // X on qubit 2 (LSB) of |000> -> |001> (index 1)
    const x = QS.apply1(QS.zeros(3), 3, QS.GATES.X, 2);
    near(re(x[1]), 1);
});

test('measure: deterministic rng -> expected outcome; state collapses and is renormalized', () => {
    const QS = sim();
    const sv = QS.apply1(QS.zeros(1), 1, QS.GATES.H, 0); // |+>
    let m = QS.measure(sv, () => 0.0);
    assert.strictEqual(m.outcome, 0);
    near(re(m.state[0]), 1); near(re(m.state[1]), 0);
    near(m.state.reduce((s, z) => s + re(z) * re(z) + im(z) * im(z), 0), 1);
    m = QS.measure(sv, () => 0.999);
    assert.strictEqual(m.outcome, 1);
    near(re(m.state[1]), 1);
    near(m.state.reduce((s, z) => s + re(z) * re(z) + im(z) * im(z), 0), 1);
});

test('blochAngles/fromBloch: |0> -> theta 0; |+> -> theta pi/2; round-trip', () => {
    const QS = sim();
    let a = QS.blochAngles(QS.zeros(1));
    near(a.theta, 0);
    let sv = QS.apply1(QS.zeros(1), 1, QS.GATES.H, 0);
    a = QS.blochAngles(sv);
    near(a.theta, Math.PI / 2); near(a.phi, 0);
    const sv2 = QS.fromBloch(Math.PI / 3, Math.PI / 4);
    const a2 = QS.blochAngles(sv2);
    near(a2.theta, Math.PI / 3, 1e-6); near(a2.phi, Math.PI / 4, 1e-6);
    // |1> -> theta pi
    a = QS.blochAngles([{ re: 0, im: 0 }, { re: 1, im: 0 }]);
    near(a.theta, Math.PI);
    // Z on |+> -> theta pi/2, |phi| = pi
    const az = QS.blochAngles(QS.apply1(sv, 1, QS.GATES.Z, 0));
    near(az.theta, Math.PI / 2); near(Math.abs(az.phi), Math.PI);
});

test('depolarizing noise: p=1 randomizes |0> toward 1/3 zeros; p=0 leaves |0> intact', () => {
    const QS = sim();
    const N = 6000;
    let zeros = 0;
    for (let i = 0; i < N; i++) {
        const noisy = QS.applyNoise(QS.zeros(1), 1, 1.0, Math.random);
        if (QS.measure(noisy, Math.random).outcome === 0) zeros++;
    }
    const frac = zeros / N;
    // With p=1 a random Pauli is applied: X, Y flip |0>; Z does not -> P(0) = 1/3.
    assert.ok(frac > 0.28 && frac < 0.39, `p=1 should give ~1/3 zeros, got ${frac}`);
    let det = 0;
    for (let i = 0; i < 50; i++) {
        if (QS.measure(QS.applyNoise(QS.zeros(1), 1, 0.0, Math.random), Math.random).outcome === 0) det++;
    }
    assert.strictEqual(det, 50);
});

test('double-slit: unobserved shows fringes; observed does not', () => {
    const QS = sim();
    const N = 20000;
    function bandCount(observed, center, halfWidth) {
        let c = 0;
        for (let i = 0; i < N; i++) {
            const y = QS.sampleDoubleSlit(observed, Math.random);
            if (Math.abs(y - center) < halfWidth) c++;
        }
        return c;
    }
    // Fringe maxima at y = m/5 (m integer); anti-fringes at y = 0.1 + m/5.
    const fringe = bandCount(false, 0.0, 0.02);
    const antifringe = bandCount(false, 0.1, 0.02);
    assert.ok(fringe > 3 * antifringe, `no fringes: fringe=${fringe} antifringe=${antifringe}`);
    const oFringe = bandCount(true, 0.0, 0.02);
    const oAnti = bandCount(true, 0.1, 0.02);
    assert.ok(oFringe < 1.5 * oAnti, `observed mode still interferes: ${oFringe} vs ${oAnti}`);
});
