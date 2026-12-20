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
                this.quantumCircuit.start(data);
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
        
        this.time += 16; // ~60fps
        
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
                this.quantumCircuit.render(this.time);
                break;
            default:
                this.drawDefault();
        }
        
        this.animationId = requestAnimationFrame(() => this.renderFrame());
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
            
            const labelEl = document.createElement('span');
            labelEl.textContent = label;
            labelEl.style.color = '#94a3b8';
            labelEl.style.fontSize = '0.875rem';
            
            const slider = document.createElement('input');
            slider.type = 'range';
            slider.min = min;
            slider.max = max;
            slider.value = value;
            slider.style.flex = '1';
            slider.addEventListener('input', (e) => callback(parseFloat(e.target.value)));
            
            const valueDisplay = document.createElement('span');
            valueDisplay.textContent = value.toFixed(2);
            valueDisplay.style.color = '#f8fafc';
            valueDisplay.style.fontWeight = '600';
            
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

// Quantum Circuit Animation
class QuantumCircuit {
    constructor(parent) {
        this.parent = parent;
        this.numQubits = 3;
        this.gates = [];
        this.currentGate = 'H';
        this.showMatrix = false;
    }
    
    start(data) {
        this.numQubits = data.numQubits || 3;
        this.gates = data.gates || [];
        
        // Add controls
        this.parent.addControl('Add H Gate', () => this.addGate('H'));
        this.parent.addControl('Add X Gate', () => this.addGate('X'));
        this.parent.addControl('Add Z Gate', () => this.addGate('Z'));
        this.parent.addControl('Add CNOT', () => this.addGate('CNOT'));
        this.parent.addControl('Clear Circuit', () => this.clear());
        this.parent.addControl('Show Matrix', () => this.toggleMatrix());
        
        this.parent.renderFrame();
    }
    
    addGate(type) {
        this.gates.push({
            type: type,
            qubit: Math.floor(Math.random() * this.numQubits),
            control: type === 'CNOT' ? Math.floor(Math.random() * this.numQubits) : null
        });
    }
    
    clear() {
        this.gates = [];
    }
    
    toggleMatrix() {
        this.showMatrix = !this.showMatrix;
    }
    
    render(time) {
        const ctx = this.parent.ctx;
        const width = this.parent.canvas.width;
        const height = this.parent.canvas.height;
        
        // Clear to dark
        ctx.fillStyle = '#0d1117';
        ctx.fillRect(0, 0, width, height);
        
        // Draw circuit wires
        const wireHeight = height / this.numQubits;
        
        for (let i = 0; i < this.numQubits; i++) {
            const y = i * wireHeight + wireHeight / 2;
            
            // Draw wire
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(30, y);
            ctx.lineTo(width - 30, y);
            ctx.stroke();
            
            // Draw qubit label
            ctx.fillStyle = '#94a3b8';
            ctx.font = '12px monospace';
            ctx.textAlign = 'right';
            ctx.fillText(`|q${i}⟩`, 25, y + 4);
        }
        
        // Draw gates
        let x = 100;
        const gateWidth = 40;
        const gateMargin = 20;
        
        for (const gate of this.gates) {
            const y = gate.qubit * wireHeight + wireHeight / 2;
            
            // Draw gate box
            ctx.fillStyle = this.getGateColor(gate.type);
            ctx.beginPath();
            ctx.roundRect(x, y - gateWidth / 2, gateWidth, gateWidth, 5);
            ctx.fill();
            
            // Draw gate label
            ctx.fillStyle = '#fff';
            ctx.font = '12px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(gate.type, x + gateWidth / 2, y);
            
            // Draw control dot for CNOT
            if (gate.type === 'CNOT' && gate.control !== null) {
                const controlY = gate.control * wireHeight + wireHeight / 2;
                ctx.fillStyle = '#22c55e';
                ctx.beginPath();
                ctx.arc(x + gateWidth / 2, controlY, 4, 0, Math.PI * 2);
                ctx.fill();
                
                // Draw connecting line
                ctx.strokeStyle = '#22c55e';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(x + gateWidth / 2, controlY);
                ctx.lineTo(x + gateWidth / 2, y - gateWidth / 2);
                ctx.stroke();
            }
            
            x += gateWidth + gateMargin;
        }
        
        // Draw measurement at end
        x = width - 80;
        for (let i = 0; i < this.numQubits; i++) {
            const y = i * wireHeight + wireHeight / 2;
            
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(x, y, 8, 0, Math.PI * 2);
            ctx.stroke();
            
            ctx.fillStyle = '#f59e0b';
            ctx.font = '10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('M', x, y + 4);
        }
        
        // Draw matrix if showing
        if (this.showMatrix && this.gates.length > 0) {
            this.drawMatrix(width, height);
        }
    }
    
    getGateColor(type) {
        switch (type) {
            case 'H': return '#a855f7';
            case 'X': return '#ef4444';
            case 'Y': return '#f59e0b';
            case 'Z': return '#22c55e';
            case 'CNOT': return '#3b82f6';
            default: return '#6366f1';
        }
    }
    
    drawMatrix(width, height) {
        const ctx = this.parent.ctx;
        const gates = this.gates;
        
        // Simple matrix display
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(width / 2 - 100, height / 2 - 50, 200, 100);
        
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2;
        ctx.strokeRect(width / 2 - 100, height / 2 - 50, 200, 100);
        
        ctx.fillStyle = '#fff';
        ctx.font = '14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`Gate: ${gates[0]?.type || 'None'}`, width / 2, height / 2 - 20);
        ctx.fillText('Matrix:', width / 2, height / 2 + 10);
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
