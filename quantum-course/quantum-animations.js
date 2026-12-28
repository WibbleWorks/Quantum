// Quantum Computing Animations
// Interactive visualizations for quantum concepts

class QuantumAnimations {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.animationType = null;
        this.animationData = {};
        this.isAnimating = false;
        this.animationId = null;
        this.time = 0;
        
        this.blochSphere = null;
        this.doubleSlit = null;
        this.quantumCircuit = null;
        
        this.init();
    }
    
    init() {
        // Initialize canvas
        this.canvas = document.getElementById('quantumCanvas');
        if (this.canvas) {
            this.ctx = this.canvas.getContext('2d');
            this.resize();
            window.addEventListener('resize', () => this.resize());
        }
        
        // Dec 2026 review Phase 1: honor prefers-reduced-motion. When set,
        // renderFrame() draws exactly one frame per state mutation (controls
        // call renderFrame explicitly) instead of running a continuous rAF
        // loop. Canvas content stays correct; only continuous motion stops.
        this._reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

        // Initialize animation types
        this.blochSphere = new BlochSphere(this);
        this.doubleSlit = new DoubleSlit(this);
        this.quantumCircuit = new QuantumCircuit(this);
    }
    
    resize() {
        if (this.canvas) {
            const container = this.canvas.parentElement;
            this.canvas.width = container.clientWidth;
            this.canvas.height = container.clientHeight || 400;
            // Resizing clears the canvas; redraw so reduced-motion mode
            // (which has no rAF loop) does not stay blank until the next click.
            if (this.isAnimating) this.renderFrame();
        }
    }
    
    startAnimation(type, data = {}) {
        this.stopAnimation();
        this.animationType = type;
        this.animationData = data;
        this.isAnimating = true;
        this.time = 0;
        
        // Clear controls
        const controls = document.getElementById('animationControls');
        if (controls) {
            controls.innerHTML = '';
        }
        
        // Set up based on animation type
        switch (type) {
            case 'bloch-sphere':
            case 'bloch-sphere-interactive':
                this.blochSphere.start(data);
                break;
            case 'double-slit':
                this.doubleSlit.start(data);
                break;
            case 'gate-simulator':
            case 'quantum-circuit':
                this.quantumCircuit.start(data);
                break;
            case 'comparison-chart':
                this.renderFrame();
                break;
            default:
                this.renderFrame();
        }
    }
    
    stopAnimation() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        this.isAnimating = false;
    }
    
    renderFrame() {
        if (!this.isAnimating) return;

        this.time += 16; // ~60fps step for time-based visuals

        // Clear canvas
        this.ctx.fillStyle = '#0d1117';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Render based on type
        switch (this.animationType) {
            case 'bloch-sphere':
            case 'bloch-sphere-interactive':
                this.blochSphere.render(this.time);
                break;
            case 'double-slit':
                this.doubleSlit.render(this.time);
                break;
            case 'gate-simulator':
            case 'quantum-circuit':
                this.quantumCircuit.render(this.time);
                break;
            case 'comparison-chart':
                this.drawComparisonChart();
                break;
            default:
                this.drawDefault();
        }

        if (this._reduced) return; // one static frame per mutation; no loop
        if (!this.animationId) {
            var self = this;
            this.animationId = requestAnimationFrame(function () {
                self.animationId = null;
                self.renderFrame();
            });
        }
    }
    
    // Minimal static chart for the Cloud Quantum Computing lesson's
    // "comparison-chart" animation (Dec 2026 review fix: previously unrouted).
    drawComparisonChart() {
        var ctx = this.ctx;
        var w = this.canvas.width, h = this.canvas.height;
        ctx.fillStyle = '#0d1117';
        ctx.fillRect(0, 0, w, h);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 15px monospace';
        ctx.fillText('Cloud quantum comparison', 16, 28);
        var rows = [
            ['IBM Quantum', 'gate / superconducting', 'Qiskit ecosystem; logical-qubit roadmap'],
            ['Google Quantum AI', 'gate / superconducting', 'Willow QEC + research demos'],
            ['IonQ', 'gate / trapped-ion', 'all-to-all connectivity'],
            ['Quantinuum', 'gate / trapped-ion', 'Helios logical qubits'],
            ['Amazon Braket', 'multi-provider', 'one SDK across vendors (SV1 simulator)'],
            ['D-Wave', 'annealing', 'QUBO / Ising optimization']
        ];
        ctx.font = '12px monospace';
        for (var i = 0; i < rows.length; i++) {
            var y = 58 + i * 24;
            var baseline = 112 + i * 54;
            y = baseline;
            ctx.fillStyle = '#6366f1';
            ctx.fillRect(16, y - 14, 6, 16);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillText(rows[i][0], 30, y);
            ctx.fillStyle = '#94a3b8';
            ctx.fillText(rows[i][1], 150, y);
            ctx.fillStyle = '#64748b';
            ctx.font = '11px monospace';
            ctx.fillText(rows[i][2], 30, y + 14);
            ctx.font = '12px monospace';
        }
        ctx.fillStyle = '#64748b';
        ctx.font = '11px monospace';
        ctx.fillText('lineups + qubit counts change \u2014 verify provider docs', 16, h - 12);
    }

    drawDefault() {
        // Default quantum animation
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const radius = Math.min(this.canvas.width, this.canvas.height) / 3;
        
        // Draw a pulsing quantum symbol
        this.ctx.strokeStyle = '#6366f1';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        this.ctx.stroke();
        
        // Draw |0> and |1> labels
        this.ctx.fillStyle = '#22c55e';
        this.ctx.font = '16px monospace';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('|0⟩', centerX, centerY - radius - 20);
        
        this.ctx.fillStyle = '#ef4444';
        this.ctx.fillText('|1⟩', centerX, centerY + radius + 20);
        
        // Draw superposition indicator
        const angle = (this.time / 1000) * Math.PI * 2;
        const x = centerX + Math.cos(angle) * radius * 0.7;
        const y = centerY + Math.sin(angle) * radius * 0.7;
        
        this.ctx.fillStyle = '#f59e0b';
        this.ctx.beginPath();
        this.ctx.arc(x, y, 8, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '12px monospace';
        this.ctx.fillText('ψ', x, y + 4);
    }
    
    addControl(label, callback) {
        const controls = document.getElementById('animationControls');
        if (controls) {
            const btn = document.createElement('button');
            btn.className = 'animation-btn';
            btn.textContent = label;
            btn.addEventListener('click', callback);
            controls.appendChild(btn);
        }
    }
    
    addSlider(label, min, max, value, callback) {
        const controls = document.getElementById('animationControls');
        if (controls) {
            const container = document.createElement('div');
            container.style.display = 'flex';
            container.style.alignItems = 'center';
            container.style.gap = '10px';
            
            const labelEl = document.createElement('label');
            labelEl.textContent = label;
            // Phase 6 Lighthouse fix: text-secondary contrast on surface-light
            // (AA 6.97:1) + a real label/input association for the range control.
            labelEl.style.color = '#cbd5e1';
            labelEl.style.fontSize = '0.875rem';
            
            const slider = document.createElement('input');
            slider.type = 'range';
            const sliderId = 'anim-slider-' + (this._sliderSeq = (this._sliderSeq || 0) + 1);
            slider.id = sliderId;
            slider.setAttribute('aria-label', label);
            labelEl.htmlFor = sliderId;
            slider.min = min;
            slider.max = max;
            // Range inputs default to step=1, which snaps a 0..0.2 slider to 0
            // on every change. Use a fine step for fractional ranges.
            slider.step = (max - min) < 10 ? '0.01' : '1';
            slider.value = value;
            slider.style.flex = '1';
            const valueDisplay = document.createElement('span');
            valueDisplay.textContent = value.toFixed(2);
            valueDisplay.style.color = '#f8fafc';
            valueDisplay.style.fontWeight = '600';
            slider._valueDisplay = valueDisplay;

            slider.addEventListener('input', (e) => {
                const v = parseFloat(e.target.value);
                valueDisplay.textContent = v.toFixed(2);
                callback(v);
            });
            
            container.appendChild(labelEl);
            container.appendChild(slider);
            container.appendChild(valueDisplay);
            controls.appendChild(container);
            
            return slider;
        }
    }
}

// Bloch Sphere — single-qubit playground (Dec 2026 review Phase 1).
// Real complex statevector via QS core; gates move the arrow; measurement
// uses Born probabilities; orthographic projection with depth shading.
class BlochSphere {
    constructor(parent) {
        this.parent = parent;
        this.sv = [{ re: 1, im: 0 }, { re: 0, im: 0 }]; // |0>
        this.lastMeasurement = null;
        this.thetaSlider = null;
        this.phiSlider = null;
    }

    start(data) {
        var self = this;
        this.sv = [{ re: 1, im: 0 }, { re: 0, im: 0 }];
        this.lastMeasurement = null;

        // Sliders set the state directly (theta/phi in degrees).
        this.thetaSlider = this.parent.addSlider('\u03b8 (polar)', 0, 180, 0,
            function (deg) { self.setStateAngles(deg, self.phiValue()); });
        this.phiSlider = this.parent.addSlider('\u03c6 (azimuth)', 0, 360, 0,
            function (deg) { self.setStateAngles(self.thetaValue(), deg); });

        // Gate buttons apply real matrices — the state vector moves.
        ['X', 'Y', 'Z', 'H', 'S', 'T'].forEach(function (g) {
            self.parent.addControl(g, function () { self.applyGate(g); });
        });
        this.parent.addControl('Measure', function () { self.measure(); });
        this.parent.addControl('Reset', function () { self.resetState(); });

        this.syncSliders();
        this.updateReadout();
        this.parent.renderFrame();
    }

    thetaValue() { return this.thetaSlider ? parseFloat(this.thetaSlider.value) : 0; }
    phiValue() { return this.phiSlider ? parseFloat(this.phiSlider.value) : 0; }

    setStateAngles(thetaDeg, phiDeg) {
        this.sv = QS.fromBloch(thetaDeg * Math.PI / 180, phiDeg * Math.PI / 180);
        this.lastMeasurement = null;
        this.syncSliders();
        this.updateReadout();
        this.parent.renderFrame();
    }

    applyGate(name) {
        this.sv = QS.apply1(this.sv, 1, QS.GATES[name], 0);
        this.lastMeasurement = null;
        this.syncSliders();
        this.updateReadout();
        this.parent.renderFrame();
    }

    measure() {
        var m = QS.measure(this.sv);
        this.sv = m.state;
        this.lastMeasurement = m.outcome;
        this.syncSliders();
        this.updateReadout();
        this.parent.renderFrame();
    }

    // Reset only resets state — it must NOT re-add controls/sliders
    // (start() already built them; adding again would duplicate the UI).
    resetState() {
        this.sv = [{ re: 1, im: 0 }, { re: 0, im: 0 }];
        this.lastMeasurement = null;
        this.syncSliders();
        this.updateReadout();
        this.parent.renderFrame();
    }

    syncSliders() {
        var ang = QS.blochAngles(this.sv);
        if (this.thetaSlider) this.thetaSlider.value = (ang.theta * 180 / Math.PI).toFixed(1);
        if (this.phiSlider) {
            var phiDeg = ((ang.phi * 180 / Math.PI) % 360 + 360) % 360;
            this.phiSlider.value = phiDeg.toFixed(1);
        }
    }

    updateReadout() {
        var ang = QS.blochAngles(this.sv);
        var p = QS.probs(this.sv);
        var txt = '\u03b8=' + (ang.theta * 180 / Math.PI).toFixed(0) +
                  '\u00b0  \u03c6=' + (ang.phi * 180 / Math.PI).toFixed(0) +
                  '\u00b0   P(0)=' + (p[0] * 100).toFixed(1) + '%' +
                  '   P(1)=' + (p[1] * 100).toFixed(1) + '%';
        if (this.lastMeasurement !== null) {
            txt += '   last measurement: |' + this.lastMeasurement + '\u27e9';
        }
        var el = document.getElementById('simReadout');
        if (el) el.textContent = txt;
    }

    render() {
        var ctx = this.parent.ctx;
        var w = this.parent.canvas.width, h = this.parent.canvas.height;
        var cx = w / 2, cy = h / 2;
        var r = Math.min(w, h) / 2.6;
        var TAU = 0.35; // fixed view tilt (~20 deg) so the equator reads as an ellipse

        function project(x, y, z) {
            var yr = y * Math.cos(TAU) - z * Math.sin(TAU);
            var zr = y * Math.sin(TAU) + z * Math.cos(TAU);
            return { sx: cx + x * r, sy: cy - yr * r, depth: zr };
        }

        // Sphere outline
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        // Great circles (equator + two meridians), depth-shaded
        function drawGreatCircle(pointAt, color) {
            var prev = null;
            for (var i = 0; i <= 64; i++) {
                var t = (i / 64) * Math.PI * 2;
                var p = pointAt(t);
                if (prev) {
                    ctx.strokeStyle = color;
                    ctx.globalAlpha = 0.18 + 0.6 * (((p.depth + prev.depth) / 2) + 1) / 2;
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(prev.sx, prev.sy);
                    ctx.lineTo(p.sx, p.sy);
                    ctx.stroke();
                }
                prev = p;
            }
            ctx.globalAlpha = 1;
        }
        drawGreatCircle(function (t) { return project(Math.cos(t), Math.sin(t), 0); }, '#a855f7');
        drawGreatCircle(function (t) { return project(0, Math.cos(t), Math.sin(t)); }, '#334155');
        drawGreatCircle(function (t) { return project(Math.cos(t), 0, Math.sin(t)); }, '#334155');

        // Axes
        var axes = [
            { name: 'X', color: '#ef4444', v: [1, 0, 0] },
            { name: 'Y', color: '#22c55e', v: [0, 1, 0] },
            { name: 'Z', color: '#3b82f6', v: [0, 0, 1] }
        ];
        ctx.font = '14px monospace';
        ctx.textAlign = 'center';
        axes.forEach(function (axis) {
            var tip = project(axis.v[0] * 1.15, axis.v[1] * 1.15, axis.v[2] * 1.15);
            ctx.strokeStyle = axis.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(tip.sx, tip.sy);
            ctx.stroke();
            ctx.fillStyle = axis.color;
            ctx.fillText(axis.name, tip.sx, tip.sy - 8);
        });

        // Poles
        var p0 = project(0, 0, 1), p1 = project(0, 0, -1);
        ctx.fillStyle = '#22c55e';
        ctx.beginPath(); ctx.arc(p0.sx, p0.sy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('|0\u27e9', p0.sx, p0.sy - 12);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(p1.sx, p1.sy, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('|1\u27e9', p1.sx, p1.sy + 18);

        // State arrow — derived from the REAL statevector
        var ang = QS.blochAngles(this.sv);
        var st = project(
            Math.sin(ang.theta) * Math.cos(ang.phi),
            Math.sin(ang.theta) * Math.sin(ang.phi),
            Math.cos(ang.theta)
        );
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(st.sx, st.sy);
        ctx.stroke();
        // Arrowhead
        var dx = st.sx - cx, dy = st.sy - cy;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var ux = dx / len, uy = dy / len;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(st.sx, st.sy);
        ctx.lineTo(st.sx - 10 * ux + 5 * uy, st.sy - 10 * uy - 5 * ux);
        ctx.lineTo(st.sx - 10 * ux - 5 * uy, st.sy - 10 * uy + 5 * ux);
        ctx.closePath();
        ctx.fill();
        ctx.font = '15px monospace';
        ctx.fillText(this.lastMeasurement !== null ? '|' + this.lastMeasurement + '\u27e9' : '|\u03c8\u27e9',
            st.sx + 16, st.sy - 8);
    }
}

// Double Slit — emergent-histogram simulation (Dec 2026 review Phase 1).
// Each particle's landing position is sampled from the correct distribution
// (QS.sampleDoubleSlit: fringes x envelope unobserved; envelope only when
// observed). The pattern on the screen IS the accumulated histogram.
// The drawn particle PATH is illustrative (quantum mechanics does not assign
// one); the landing STATISTICS are the physics. The readout says so.
class DoubleSlit {
    constructor(parent) {
        this.parent = parent;
        this.particles = [];
        this.numBins = 120;
        this.bins = new Array(this.numBins).fill(0);
        this.observe = false;
        this.firedTotal = 0;
        this._lastReadoutCount = -1;
        this._reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    start(data) {
        this.particles = [];
        this.bins = new Array(this.numBins).fill(0);
        this.observe = false;
        this.firedTotal = 250;
        this._lastReadoutCount = -1;
        // Seed an initial visible fringe pattern so the lesson opens with
        // something meaningful (reduced-motion users get it instantly).
        for (var i = 0; i < 250; i++) {
            this.bins[this.binFor(QS.sampleDoubleSlit(false, Math.random))]++;
        }
        var self = this;
        this.parent.addControl('Fire 100', function () { self.fireBurst(100); });
        this.parent.addControl('Fire 1000', function () { self.fireBurst(1000); });
        this.parent.addControl('Toggle Observation', function () {
            self.observe = !self.observe;
            self.updateReadout();
            self.parent.renderFrame();
        });
        this.parent.addControl('Clear', function () {
            self.particles = [];
            self.bins = new Array(self.numBins).fill(0);
            self.firedTotal = 0;
            self._lastReadoutCount = -1;
            self.updateReadout();
            self.parent.renderFrame();
        });
        this.updateReadout();
        this.parent.renderFrame();
    }

    fireBurst(n) {
        if (this._reduced) {
            // Reduced motion: no travel animation — land everything immediately.
            for (var i = 0; i < n; i++) {
                this.bins[this.binFor(QS.sampleDoubleSlit(this.observe, Math.random))]++;
                this.firedTotal++;
            }
        } else {
            for (var j = 0; j < n; j++) this.addParticle();
        }
        this.updateReadout();
        this.parent.renderFrame();
    }

    addParticle() {
        var targetY = QS.sampleDoubleSlit(this.observe, Math.random);
        this.particles.push({
            x: 0, y: 0,
            slit: Math.random() < 0.5 ? -1 : 1, // illustrative path choice only
            targetY: targetY,
            progress: 0,
            speed: 0.008 + Math.random() * 0.006
        });
    }

    binFor(yNorm) {
        var idx = Math.floor(((yNorm + 1) / 2) * this.numBins);
        return Math.min(this.numBins - 1, Math.max(0, idx));
    }

    pathPoint(q, t) {
        var w = this.parent.canvas.width, h = this.parent.canvas.height;
        var barrierX = w / 3, screenX = (w * 2) / 3, midY = h / 2;
        var slitOffset = h * 0.12;
        var srcX = w * 0.06 + 10;
        var slitY = midY + q.slit * slitOffset;
        var landY = midY + q.targetY * (h / 2) * 0.92;
        if (t < 0.5) {
            var u = t / 0.5;
            return { x: srcX + (barrierX - srcX) * u, y: midY + (slitY - midY) * u };
        }
        var v = (t - 0.5) / 0.5;
        return { x: barrierX + (screenX - barrierX) * v, y: slitY + (landY - slitY) * v };
    }

    updateReadout() {
        var el = document.getElementById('simReadout');
        if (!el) return;
        var txt = this.firedTotal + ' particles landed' +
            (this.firedTotal > 50 ? ' \u2014 pattern emerging from individual hits' : '') +
            (this.observe ? '  |  OBSERVING which-path: interference destroyed' : '');
        el.textContent = txt;
    }

    render() {
        var ctx = this.parent.ctx;
        var w = this.parent.canvas.width, h = this.parent.canvas.height;
        ctx.fillStyle = '#0d1117';
        ctx.fillRect(0, 0, w, h);

        var barrierX = w / 3, screenX = (w * 2) / 3;
        var midY = h / 2;
        var slitOffset = h * 0.12;
        var slitH = h * 0.06;

        // Source
        ctx.fillStyle = '#64748b';
        ctx.fillRect(w * 0.06, midY - 12, 10, 24);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('source', w * 0.06 + 5, midY + 32);

        // Barrier with two slits
        ctx.fillStyle = '#475569';
        ctx.fillRect(barrierX - 5, 0, 10, midY - slitOffset - slitH / 2);
        ctx.fillRect(barrierX - 5, midY - slitOffset + slitH / 2, 10, 2 * slitOffset - slitH);
        ctx.fillRect(barrierX - 5, midY + slitOffset + slitH / 2, 10, h - (midY + slitOffset + slitH / 2));

        // Screen line
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(screenX, 0);
        ctx.lineTo(screenX, h);
        ctx.stroke();

        // Advance particles; land them into the histogram
        if (!this._reduced) {
            var inFlight = [];
            for (var j = 0; j < this.particles.length; j++) {
                var q = this.particles[j];
                q.progress += q.speed;
                if (q.progress >= 1) {
                    this.bins[this.binFor(q.targetY)]++;
                    this.firedTotal++;
                    continue;
                }
                var pos = this.pathPoint(q, q.progress);
                q.x = pos.x; q.y = pos.y;
                inFlight.push(q);
            }
            this.particles = inFlight;
            // Gentle auto-stream so the pattern builds without clicking
            if (this.particles.length < 20 && this.firedTotal < 4000) this.addParticle();
            if (this.firedTotal !== this._lastReadoutCount) {
                this._lastReadoutCount = this.firedTotal;
                this.updateReadout();
            }
        }

        // Histogram — drawn FROM THE DATA, growing left from the screen
        var maxCount = 0;
        for (var b = 0; b < this.bins.length; b++) {
            if (this.bins[b] > maxCount) maxCount = this.bins[b];
        }
        if (maxCount > 0) {
            ctx.fillStyle = 'rgba(99, 102, 241, 0.85)';
            var binH = h / this.bins.length;
            for (var b2 = 0; b2 < this.bins.length; b2++) {
                if (!this.bins[b2]) continue;
                var barLen = (this.bins[b2] / maxCount) * (screenX - barrierX) * 0.9;
                ctx.fillRect(screenX - barLen, b2 * binH + 1, barLen, Math.max(1, binH - 2));
            }
        }

        // Particles in flight
        ctx.fillStyle = '#f59e0b';
        for (var i = 0; i < this.particles.length; i++) {
            var p = this.particles[i];
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        // Labels
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '13px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(this.firedTotal + ' particles', 12, 20);
        if (this.observe) {
            ctx.fillStyle = '#f97316';
            ctx.fillText('OBSERVING (which-path): no interference', 12, 38);
        }
        ctx.fillStyle = '#64748b';
        ctx.font = '11px monospace';
        ctx.fillText('pattern = accumulated landing histogram', 12, h - 10);
    }
}

// Quantum Circuit — true simulator (Dec 2026 review Phase 1).
// Click a wire to select the target qubit; palette buttons add gates;
// Run computes a real 2^n statevector (QS core) and draws Born-rule
// probabilities. Noise slider applies a stochastic depolarizing channel
// after each gate (pedagogical approximation, see quantum-sim.js).
class QuantumCircuit {
    constructor(parent) {
        this.parent = parent;
        this.nQubits = 2;
        this.gates = [];        // {type, target} or {type, control, target} or {type:'M', q}
        this.selected = 0;
        this.sv = null;
        this.probsOut = null;
        this.noiseP = 0;
        this.noiseSlider = null;
        this._layout = null;
        var self = this;
        this._onClick = function (e) {
            if (self.parent.animationType !== 'gate-simulator' && self.parent.animationType !== 'quantum-circuit') return;
            var rect = self.parent.canvas.getBoundingClientRect();
            var scaleY = self.parent.canvas.height / (rect.height || 1);
            var y = (e.clientY - rect.top) * scaleY;
            var best = -1, bestDist = 1e9;
            for (var i = 0; i < self.nQubits; i++) {
                var d = Math.abs(y - self.wireY(i));
                if (d < bestDist) { bestDist = d; best = i; }
            }
            if (best >= 0 && bestDist < 26) {
                self.selected = best;
                self.updateReadout();
                self.parent.renderFrame();
            }
        };
        if (this.parent.canvas) this.parent.canvas.addEventListener('click', this._onClick);
    }

    start(data) {
        this.nQubits = (data && data.qubits) || 2;
        this.gates = [];
        this.sv = QS.zeros(this.nQubits);
        this.probsOut = null;
        this.noiseP = 0;
        this.selected = 0;

        var self = this;
        ['H', 'X', 'Y', 'Z', 'S', 'T'].forEach(function (g) {
            self.parent.addControl(g, function () { self.addGate1(g); });
        });
        self.parent.addControl('CNOT', function () { self.addGate2('CNOT'); });
        self.parent.addControl('CZ', function () { self.addGate2('CZ'); });
        self.parent.addControl('SWAP', function () { self.addGate2('SWAP'); });
        self.parent.addControl('Measure', function () { self.addMeasure(); });
        this.noiseSlider = this.parent.addSlider('Noise p', 0, 0.2, 0, function (p) {
            self.noiseP = p;
            self.updateReadout();
        });
        this.parent.addControl('Run', function () { self.run(); });
        this.parent.addControl('Clear', function () { self.clearCircuit(); });
        this.parent.addControl('+ Qubit', function () { self.resize(1); });
        this.parent.addControl('\u2212 Qubit', function () { self.resize(-1); });

        this.updateReadout();
        this.parent.renderFrame();
    }

    // Clear the circuit WITHOUT rebuilding the control palette (calling
    // start() from the Clear button would duplicate every control button).
    clearCircuit() {
        this.gates = [];
        this.sv = QS.zeros(this.nQubits);
        this.probsOut = null;
        this.noiseP = 0;
        if (this.noiseSlider) {
            this.noiseSlider.value = 0;
            if (this.noiseSlider._valueDisplay) this.noiseSlider._valueDisplay.textContent = (0).toFixed(2);
        }
        this.updateReadout();
        this.parent.renderFrame();
    }

    wireY(i) {
        var L = this._layout;
        if (!L) return 0;
        return L.wireTop + (i + 0.5) * (L.wireBottom - L.wireTop) / this.nQubits;
    }

    resize(delta) {
        var n = Math.max(1, Math.min(4, this.nQubits + delta));
        if (n === this.nQubits) return;
        this.nQubits = n;
        this.gates = this.gates.filter(function (g) {
            var maxQ = g.type === 'M' ? g.q : Math.max(g.target, g.control === undefined || g.control === null ? -1 : g.control);
            return maxQ < n;
        });
        this.selected = Math.min(this.selected, n - 1);
        this.sv = QS.zeros(n);
        this.probsOut = null;
        this.updateReadout();
        this.parent.renderFrame();
    }

    addGate1(g) {
        this.gates.push({ type: g, target: this.selected });
        this.updateReadout();
        this.parent.renderFrame();
    }

    addGate2(g) {
        if (this.nQubits < 2) {
            this.updateReadout('Need \u2265 2 qubits for ' + g + ' (use + Qubit).');
            return;
        }
        var control = this.selected === 0 ? 1 : 0; // control = the other wire, for a sane default
        this.gates.push({ type: g, control: control, target: this.selected });
        this.updateReadout(g + ' added: control q' + control + ' \u2192 target q' + this.selected +
            ' (gates apply in insertion order left-to-right).');
        this.parent.renderFrame();
    }

    addMeasure() {
        this.gates.push({ type: 'M', q: this.selected });
        this.updateReadout();
        this.parent.renderFrame();
    }

    run() {
        var sv = QS.zeros(this.nQubits);
        var rng = Math.random;
        for (var s = 0; s < this.gates.length; s++) {
            var step = this.gates[s];
            if (step.type === 'M') {
                var m = QS.measure(sv, rng);
                sv = m.state;
                step.result = m.outcome;
            } else if (step.control !== undefined && step.control !== null) {
                sv = QS.apply2(sv, this.nQubits, QS.GATE4[step.type], step.control, step.target);
            } else {
                sv = QS.apply1(sv, this.nQubits, QS.GATES[step.type], step.target);
            }
            if (this.noiseP > 0) sv = QS.applyNoise(sv, this.nQubits, this.noiseP, rng);
        }
        this.sv = sv;
        this.probsOut = QS.probs(sv);
        this.updateReadout();
        this.parent.renderFrame();
    }

    updateReadout(msg) {
        var el = document.getElementById('simReadout');
        if (!el) return;
        if (msg) { el.textContent = msg; return; }
        var parts = [this.nQubits + ' qubits, ' + this.gates.length + ' ops, target q' + this.selected +
            ' (click a wire to retarget)'];
        if (this.probsOut) {
            var n = this.nQubits;
            var top = this.probsOut
                .map(function (p, k) { return { k: k, p: p }; })
                .sort(function (a, b) { return b.p - a.p; })
                .slice(0, 3)
                .map(function (e) {
                    return '|' + e.k.toString(2).padStart(n, '0') + '\u27e9:' + (e.p * 100).toFixed(1) + '%';
                });
            parts.push('top outcomes ' + top.join(' '));
        }
        if (this.noiseP > 0) parts.push('noise p=' + this.noiseP.toFixed(2));
        el.textContent = parts.join('  |  ');
    }

    drawTargetBox(ctx, x, y, label, fill) {
        ctx.fillStyle = fill || '#6366f1';
        ctx.fillRect(x - 14, y - 14, 28, 28);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, x, y + 5);
    }

    drawMeasureSymbol(ctx, x, y) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 13, Math.PI, 2 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 11, y - 11);
        ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('M', x, y + 24);
    }

    render() {
        var ctx = this.parent.ctx;
        var w = this.parent.canvas.width, h = this.parent.canvas.height;
        ctx.fillStyle = '#0d1117';
        ctx.fillRect(0, 0, w, h);

        var leftPad = 46, rightPad = 20;
        var wireTop = 30, wireBottom = h * 0.52;
        this._layout = { wireTop: wireTop, wireBottom: wireBottom };
        var n = this.nQubits;
        var self = this;

        function wy(i) { return wireTop + (i + 0.5) * (wireBottom - wireTop) / n; }

        // Wires
        ctx.font = '13px monospace';
        for (var i = 0; i < n; i++) {
            var y = wy(i);
            ctx.strokeStyle = (i === self.selected) ? '#f59e0b' : '#475569';
            ctx.lineWidth = (i === self.selected) ? 3 : 2;
            ctx.beginPath();
            ctx.moveTo(leftPad, y);
            ctx.lineTo(w - rightPad, y);
            ctx.stroke();
            ctx.fillStyle = (i === self.selected) ? '#f59e0b' : '#94a3b8';
            ctx.textAlign = 'left';
            ctx.fillText('q' + i, 8, y + 4);
        }

        // Gates, spaced by insertion order
        var gateX0 = leftPad + 34, gateX1 = w - rightPad - 34;
        var slotW = this.gates.length ? (gateX1 - gateX0) / this.gates.length : 0;
        for (var g = 0; g < this.gates.length; g++) {
            var gate = this.gates[g];
            var gx = gateX0 + slotW * (g + 0.5);
            if (gate.type === 'M') {
                this.drawMeasureSymbol(ctx, gx, wy(gate.q));
            } else if (gate.control !== undefined && gate.control !== null && gate.control !== gate.target) {
                var yc = wy(gate.control), yt = wy(gate.target);
                ctx.fillStyle = '#e2e8f0';
                ctx.beginPath(); ctx.arc(gx, yc, 5, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#e2e8f0';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(gx, yc); ctx.lineTo(gx, yt); ctx.stroke();
                var isX = gate.type === 'CNOT';
                this.drawTargetBox(ctx, gx, yt, isX ? '\u2295' : gate.type,
                    isX ? '#6366f1' : '#8b5cf6');
            } else {
                this.drawTargetBox(ctx, gx, wy(gate.target), gate.type);
            }
        }

        // Probability chart
        if (this.probsOut) {
            var chartTop = wireBottom + 46, chartH = h - chartTop - 34;
            var dim = this.probsOut.length;
            var slot = (w - leftPad - rightPad) / dim;
            var barW = Math.min(44, slot - 8);
            ctx.font = '11px monospace';
            for (var k = 0; k < dim; k++) {
                var bh = this.probsOut[k] * chartH;
                var bx = leftPad + k * slot + (slot - barW) / 2;
                ctx.fillStyle = 'rgba(34, 197, 94, 0.8)';
                ctx.fillRect(bx, chartTop + chartH - bh, barW, bh);
                ctx.fillStyle = '#94a3b8';
                ctx.textAlign = 'center';
                ctx.fillText('|' + k.toString(2).padStart(n, '0') + '\u27e9', bx + barW / 2, chartTop + chartH + 15);
                if (this.probsOut[k] > 0.005) {
                    ctx.fillStyle = '#e2e8f0';
                    ctx.fillText((this.probsOut[k] * 100).toFixed(1) + '%', bx + barW / 2, chartTop + chartH - bh - 4);
                }
            }
            ctx.fillStyle = '#64748b';
            ctx.textAlign = 'left';
            ctx.fillText('measurement probabilities' +
                (this.noiseP > 0 ? '  (stochastic depolarizing noise p=' + this.noiseP.toFixed(2) + ')' : ''),
                leftPad, chartTop - 10);
        } else {
            ctx.fillStyle = '#64748b';
            ctx.font = '12px monospace';
            ctx.textAlign = 'left';
            ctx.fillText('add gates, then press Run', leftPad, wireBottom + 40);
        }
    }
}

// Initialize animations and expose on window for non-module loaders.
// NOTE: `const` at the top level of a classic <script> does NOT create a
// property on `window` in modern browsers, so main.js (which looks up
// `window.animations`) would otherwise see `undefined`. Use `var` here.
var animations = new QuantumAnimations();
window.animations = animations;

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = animations;
}
