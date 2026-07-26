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

// Bloch Sphere Animation
class BlochSphere {
    constructor(parent) {
        this.parent = parent;
        this.angleX = 0;
        this.angleY = 0;
        this.showSuperposition = true;
        this.showMeasurement = false;
        this.stateVector = [1, 0]; // Start at |0⟩
        this.measurementResult = null;
    }
    
    start(data) {
        this.angleX = data.angleX || 0;
        this.angleY = data.angleY || 0;
        this.showSuperposition = data.showSuperposition !== false;
        
        // Add controls
        this.parent.addControl('Rotate X', () => this.rotateX());
        this.parent.addControl('Rotate Y', () => this.rotateY());
        this.parent.addControl('Toggle Superposition', () => this.toggleSuperposition());
        this.parent.addControl('Measure', () => this.measure());
        this.parent.addControl('Reset', () => this.reset());
        
        this.parent.renderFrame();
    }
    
    rotateX() {
        this.angleX += Math.PI / 4;
    }
    
    rotateY() {
        this.angleY += Math.PI / 4;
    }
    
    toggleSuperposition() {
        this.showSuperposition = !this.showSuperposition;
    }
    
    measure() {
        this.showMeasurement = true;
        // Simulate measurement
        const prob0 = this.stateVector[0] * this.stateVector[0];
        const prob1 = this.stateVector[1] * this.stateVector[1];
        this.measurementResult = Math.random() < prob0 ? 0 : 1;
        
        // Collapse to measured state
        if (this.measurementResult === 0) {
            this.stateVector = [1, 0];
        } else {
            this.stateVector = [0, 1];
        }
    }
    
    reset() {
        this.angleX = 0;
        this.angleY = 0;
        this.stateVector = [1, 0];
        this.showMeasurement = false;
        this.measurementResult = null;
    }
    
    render(time) {
        const ctx = this.parent.ctx;
        const width = this.parent.canvas.width;
        const height = this.parent.canvas.height;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) / 2.5;
        
        // Draw sphere
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
        
        // Draw axes
        const axes = [
            { name: 'X', color: '#ef4444', angle: this.angleX },
            { name: 'Y', color: '#22c55e', angle: this.angleY },
            { name: 'Z', color: '#3b82f6', angle: 0 }
        ];
        
        axes.forEach(axis => {
            ctx.strokeStyle = axis.color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            
            let endX, endY;
            if (axis.name === 'Z') {
                endX = centerX;
                endY = centerY - radius * 1.5;
            } else {
                endX = centerX + Math.cos(axis.angle) * radius * 1.2;
                endY = centerY + Math.sin(axis.angle) * radius * 1.2;
            }
            
            ctx.lineTo(endX, endY);
            ctx.stroke();
            
            // Draw axis label
            ctx.fillStyle = axis.color;
            ctx.font = '14px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(axis.name, endX, endY - 10);
        });
        
        // Draw state vector
        if (this.stateVector) {
            const theta = Math.acos(this.stateVector[0]);
            const phi = Math.atan2(this.stateVector[1], this.stateVector[0]);
            
            const vecX = centerX + Math.sin(theta) * Math.cos(phi + this.angleX) * radius * 0.9;
            const vecY = centerY + Math.sin(theta) * Math.sin(phi + this.angleY) * radius * 0.9;
            
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.lineTo(vecX, vecY);
            ctx.stroke();
            
            // Draw state label
            ctx.fillStyle = '#f59e0b';
            ctx.font = '16px monospace';
            ctx.textAlign = 'center';
            
            if (this.showMeasurement && this.measurementResult !== null) {
                ctx.fillText(this.measurementResult === 0 ? '|0⟩' : '|1⟩', vecX, vecY - 15);
            } else if (this.showSuperposition) {
                ctx.fillText('|ψ⟩', vecX, vecY - 15);
            }
        }
        
        // Draw |0> and |1> points
        const zeroX = centerX;
        const zeroY = centerY - radius;
        const oneX = centerX;
        const oneY = centerY + radius;
        
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(zeroX, zeroY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText('|0⟩', zeroX, zeroY - 15);
        
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(oneX, oneY, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText('|1⟩', oneX, oneY + 15);
        
        // Draw equator (superposition states)
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
        
        // Draw measurement indicators
        if (this.showMeasurement) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius * 1.2, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#fff';
            ctx.font = '18px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('MEASURING...', centerX, centerY);
        }
    }
}

// Double Slit Animation
class DoubleSlit {
    constructor(parent) {
        this.parent = parent;
        this.particles = [];
        this.showInterference = true;
        this.observeSlit = false;
        this.slitWidth = 20;
        this.slitGap = 100;
        this.particleSpeed = 3;
        this.particleSize = 4;
        this.lastParticleTime = 0;
        this.particleRate = 100; // ms between particles
    }
    
    start(data) {
        this.particles = [];
        this.showInterference = data.showInterference !== false;
        this.observeSlit = data.observeSlit || false;
        
        // Add controls
        this.parent.addControl('Fire Particles', () => this.fireParticles());
        this.parent.addControl('Toggle Observation', () => this.toggleObserve());
        this.parent.addControl('Toggle Interference', () => this.toggleInterference());
        this.parent.addControl('Clear', () => this.clear());
        
        this.parent.renderFrame();
    }
    
    fireParticles() {
        // Fire a burst of particles
        for (let i = 0; i < 20; i++) {
            this.addParticle();
        }
    }
    
    toggleObserve() {
        this.observeSlit = !this.observeSlit;
    }
    
    toggleInterference() {
        this.showInterference = !this.showInterference;
    }
    
    clear() {
        this.particles = [];
    }
    
    addParticle() {
        const canvas = this.parent.canvas;
        const x = 50;
        const y = canvas.height / 2 + (Math.random() - 0.5) * 200;
        
        this.particles.push({
            x: x,
            y: y,
            vx: this.particleSpeed,
            vy: 0,
            size: this.particleSize,
            slit: null, // 0, 1, or null (both)
            color: '#6366f1',
            history: []
        });
    }
    
    render(time) {
        const ctx = this.parent.ctx;
        const width = this.parent.canvas.width;
        const height = this.parent.canvas.height;
        
        // Clear to black
        ctx.fillStyle = '#0d1117';
        ctx.fillRect(0, 0, width, height);
        
        // Draw barrier
        ctx.fillStyle = '#475569';
        ctx.fillRect(width / 3, 0, 10, height);
        
        // Draw slits
        const slit1Y = height / 2 - this.slitGap / 2;
        const slit2Y = height / 2 + this.slitGap / 2;
        
        ctx.fillStyle = '#0d1117';
        ctx.fillRect(width / 3, slit1Y - this.slitWidth / 2, 10, this.slitWidth);
        ctx.fillRect(width / 3, slit2Y - this.slitWidth / 2, 10, this.slitWidth);
        
        // Draw screen
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(width * 2 / 3, 0);
        ctx.lineTo(width * 2 / 3, height);
        ctx.stroke();
        
        // Draw interference pattern if showing
        if (this.showInterference && !this.observeSlit) {
            this.drawInterferencePattern(width, height);
        }
        
        // Update and draw particles
        const newParticles = [];
        for (const p of this.particles) {
            // Move particle
            p.x += p.vx;
            
            // If particle reaches barrier
            if (p.x >= width / 3 - 5 && p.x < width / 3 + 5) {
                // Determine which slit it goes through
                if (p.y >= slit1Y - this.slitWidth / 2 && p.y <= slit1Y + this.slitWidth / 2) {
                    p.slit = 0;
                } else if (p.y >= slit2Y - this.slitWidth / 2 && p.y <= slit2Y + this.slitWidth / 2) {
                    p.slit = 1;
                } else {
                    p.slit = -1; // blocked
                    continue;
                }
                
                // If observing, force particle behavior
                if (this.observeSlit) {
                    // Continue straight
                    p.vy = 0;
                } else {
                    // Apply interference behavior
                    if (p.slit === 0) {
                        p.vy = 0.5;
                    } else {
                        p.vy = -0.5;
                    }
                }
            }
            
            // Draw particle
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            
            // Keep particle if still on screen
            if (p.x < width) {
                newParticles.push(p);
            }
        }
        
        this.particles = newParticles;
        
        // Add new particles periodically
        if (time - this.lastParticleTime > this.particleRate) {
            this.addParticle();
            this.lastParticleTime = time;
        }
        
        // Draw labels
        ctx.fillStyle = '#94a3b8';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Barrier', width / 3, 20);
        ctx.fillText('Slit 1', width / 3, slit1Y - this.slitWidth / 2 - 5);
        ctx.fillText('Slit 2', width / 3, slit2Y - this.slitWidth / 2 - 5);
        ctx.fillText('Screen', width * 2 / 3, 20);
        
        // Draw observation indicator
        if (this.observeSlit) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
            ctx.font = '14px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('OBSERVING SLITS', width / 2, height - 30);
        }
    }
    
    drawInterferencePattern(width, height) {
        const ctx = this.parent.ctx;
        const screenX = width * 2 / 3;
        
        // Draw interference pattern
        for (let y = 0; y < height; y += 5) {
            // Calculate intensity based on interference
            const slit1Y = height / 2 - this.slitGap / 2;
            const slit2Y = height / 2 + this.slitGap / 2;
            
            const d1 = Math.abs(y - slit1Y);
            const d2 = Math.abs(y - slit2Y);
            const pathDiff = Math.abs(d1 - d2);
            
            // Simplified interference pattern
            const intensity = Math.cos(pathDiff / 50) * 0.5 + 0.5;
            
            ctx.fillStyle = `rgba(100, 100, 255, ${intensity * 0.3})`;
            ctx.fillRect(screenX - 5, y, 10, 5);
        }
        
        // Draw intensity label
        ctx.fillStyle = '#6366f1';
        ctx.font = '14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Interference Pattern', screenX, height - 20);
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
