// Quantum Computing Course — Phase 8 content extension (Dec 2026 remediation)
// Registers M9 Quantum Sensing Primer (L34) via CourseRegistry.
// Loaded after phase5-modules.js and before genai-extensions.js.
(function () {
    'use strict';
    if (typeof COURSE_DATA === 'undefined') {
        console.error('ERROR: COURSE_DATA not loaded. Load course-data.js before phase8-modules.js.');
        return;
    }
    if (typeof CourseRegistry === 'undefined') {
        console.error('ERROR: CourseRegistry not loaded. Load course-registry.js before phase8-modules.js.');
        return;
    }

    // =====================================================================
    // LESSON 34 — M9: Quantum Sensing Primer (Expert)
    // =====================================================================
    CourseRegistry.registerLesson('expert', {
        id: "quantum_sensing",
        title: "Quantum Sensing: The Third Pillar",
        subtitle: "Atomic clocks, atom interferometers, gravimeters, magnetometers, quantum limits, and networked sensing",
        level: "expert",
        number: 34,
        estimatedTime: 55,
        difficulty: 4,
        prerequisites: ["quantum_mechanics_intro"],
        unlocked: false,
        lastReviewed: "2026-12",
        sources: [
            "QED-C 2026 roadmap: ten quantum-network applications; networked sensing and clock synchronization among the closest-to-commercial use cases",
            "NIST/JILA optical lattice clock reviews (2024-2026): Sr/Yb clocks reaching ~1e-18 fractional uncertainty; relativistic geodesy at the centimetre height scale",
            "Atom-interferometry gravimetry reviews (2020-2026): light-pulse Mach-Zehnder phase shift Δφ = k_eff g T²; portable cold-atom gravimeters",
            "NV-centre diamond magnetometry and SQUID/optically-pumped magnetometer reviews (2020-2026): nanoscale and bio-magnetic sensing",
            "LIGO/Virgo squeezed-vacuum upgrades (2020-2026): frequency-dependent squeezing beating the shot-noise standard quantum limit"
        ],

        content: `
            <div class="lesson-section">
                <h3>🔑 What you'll build in this lesson</h3>
                <p>You will build a working model of <strong>quantum sensing</strong> — the third pillar of quantum technology alongside computing and communication (M6). You will see how atomic clocks, atom interferometers, gravimeters and magnetometers actually work, derive the two headline numbers (a clock's gravitational redshift and an interferometer's phase shift), and separate real advantages from hype about entanglement. It pairs with M6 (quantum networking) and L28 (PQC/QKD reality check), and it completes the computing / sensing / communication trifecta.</p>
            </div>

            <div class="lesson-section">
                <h3>🧭 Why sensing is the closest-to-commercial pillar</h3>
                <p>Quantum computers need error correction and gain; quantum networks need memories and repeaters. Quantum sensors need a controllable quantum system and a readout — and they already ship. The <strong>QED-C 2026 roadmap</strong> lists networked sensing (including clock synchronization) among the quantum-network applications closest to commercial deployment, and laboratory optical clocks are the most precise instruments humans have built. The key idea is not "a smaller classical sensor": it is that a quantum system's phase accumulates predictably and can be read out with high contrast.</p>
            </div>

            <div class="lesson-section">
                <h3>⏰ Atomic clocks: turning a frequency into a ruler for time and gravity</h3>
                <p>An atomic clock locks an oscillator to an atomic transition between two long-lived states. In an <strong>optical lattice clock</strong> (Sr or Yb), thousands of neutral atoms are held in a "pancake" of laser standing waves so they barely move, then interrogated by a narrow optical transition around 429-518 THz. Today's best lattice clocks reach a fractional uncertainty of about <strong>1e-18</strong> — a second lost or gained only after about 30 billion years (roughly twice the age of the universe), and fine enough to see a height change of about a centimetre through gravitational redshift.</p>
                <p><strong>Ramsey interferometry</strong> is the workhorse sequence: prepare a superposition, let the "clock" state accumulate phase for a free-evolution time T, then apply a second pulse to convert that phase into a measurable population difference. Detuning Δf from resonance shows up as a fringe whose slope gives a frequency measurement.</p>
            </div>

            <div class="lesson-section">
                <h3>📐 Atom interferometers and gravimeters</h3>
                <p>A light-pulse atom interferometer uses laser pulses as mirrors and beam splitters on a cold atom wavepacket. In a <strong>Mach-Zehnder</strong> geometry, a π/2 pulse splits the wavepacket into two paths with different momenta, a π pulse reverses them after time T, and a final π/2 pulse recombines them. The phase difference between arms is</p>
                <div class="math-display"><p>Δφ = k<sub>eff</sub> · g · T², where k<sub>eff</sub> ≈ 4π/λ for counter-propagating laser pulses.</p></div>
                <p>Both arms are freely falling in the same gravitational field; the accumulated phase difference comes from the laser pulses each path records, so the signal measures <strong>g</strong> directly. It is a gravimeter: portable cold-atom instruments reach roughly the 1e-8 g level (about 1e-7 m/s²), good enough to detect tunnels, aquifers and volcanic mass changes; laboratory versions do better. The same idea with different laser geometries gives gravity gradiometers and gyroscopes.</p>
            </div>

            <div class="lesson-section">
                <h3>🧲 Magnetometry: defects, loops and atoms</h3>
                <ul>
                    <li><strong>NV centres in diamond:</strong> a nitrogen-vacancy defect behaves as an isolated electron spin in a solid. Its spin state shifts with a local magnetic field (Zeeman effect) and can be initialised and read out optically through spin-dependent fluorescence — <em>optically detected magnetic resonance</em>. A single NV centre senses microtesla-scale fields on a nanometre scale; ensembles reach much better sensitivity. NV magnetometers are used for nanoscale materials and even biological samples, and they can operate at room temperature.</li>
                    <li><strong>SQUIDs:</strong> superconducting quantum interference devices measure magnetic flux in a loop with Josephson junctions. They are among the most sensitive magnetometers — femtotesla per root-hertz or better — and are a workhorse for brain-imaging MEG, but need superconducting cryogenics.</li>
                    <li><strong>Optically pumped magnetometers (OPMs):</strong> measure the spin precession of warm atomic vapour with light. Their sensitivity depends on configuration and operating regime — lab-grade SERF OPMs can rival or exceed typical SQUID sensitivities, while wearable devices trade peak sensitivity for cryogen-free operation, which is why wearable OPM-MEG has become practical.</li>
                </ul>
            </div>

            <div class="lesson-section">
                <h3>🧮 Let's compute it by hand: clock redshift and gravimeter phase</h3>
                <p><strong>1. A clock-based height measurement.</strong> A change in height Δh changes the gravitational potential by g·Δh, and the fractional frequency shift is</p>
                <div class="math-display"><p>Δf / f = g · Δh / c².</p></div>
                <ul>
                    <li>For Δh = 1 m: 9.81 × 1 / (2.998 × 10<sup>8</sup>)² ≈ <strong>1.1 × 10<sup>-16</sup></strong>.</li>
                    <li>With a fractional uncertainty of <strong>1e-18</strong>, the smallest resolvable height shift is about 1e-18 / 1.1e-16 ≈ 0.009 m — roughly <strong>1 cm</strong>.</li>
                    <li>For the old cesium microwave standard at ~1e-15, 1 m would be far below its floor; optical lattice clocks make relativistic geodesy possible.</li>
                </ul>
                <p><strong>2. An atom gravimeter.</strong> Take λ = 780 nm (rubidium D2) and T = 0.1 s. Then k<sub>eff</sub> = 4π / (780 × 10<sup>-9</sup> m) ≈ 1.61 × 10<sup>7</sup> rad/m.</p>
                <div class="math-display"><p>Δφ = (1.61 × 10<sup>7</sup>) × 9.81 × (0.1)² ≈ <strong>1.58 × 10<sup>6</sup> rad</strong> ≈ 2.5 × 10<sup>5</sup> full fringes.</p></div>
                <p>That huge phase is why a tiny fractional phase readout translates into a precise g: a 1e-3 rad noise floor corresponds to Δg = 10<sup>-3</sup> / (k<sub>eff</sub> T²) ≈ 6.2 × 10<sup>-9</sup> m/s². It also explains why atom interferometers must be cold and in vacuum: stray light, vibrations and collisions wash out fringes over a long T.</p>
            </div>

            <div class="lesson-section">
                <h3>⚖️ Quantum limits: shot noise, squeezing and entanglement</h3>
                <p>Most quantum sensors use <em>N</em> independent atoms or photons. Their measurement uncertainty is limited by the <strong>standard quantum limit (shot noise)</strong>, which scales as 1/√N: more particles means less noise, but only slowly. Quantum mechanics offers two ways forward:</p>
                <ul>
                    <li><strong>Squeezing:</strong> reduce uncertainty in the measured quadrature at the cost of increasing it in the conjugate one. LIGO uses squeezed vacuum light to beat the shot-noise limit at high frequencies (and frequency-dependent squeezing across its band). This needs no entanglement between distant systems and is deployed today.</li>
                    <li><strong>Entanglement / Heisenberg limit:</strong> entangled states such as GHZ or NOON states can theoretically reach 1/N (Heisenberg) scaling, while spin-squeezed ensembles can reduce noise below the standard quantum limit without generally reaching 1/N; both are fragile, hard to prepare at scale, and lose their advantage under particle loss and decoherence. Entanglement-enhanced sensing is a real research frontier, not a feature of every commercial sensor.</li>
                </ul>
                <p>Entanglement also enables <strong>distributed sensing</strong>: shared entangled probes can combine measurements across sites or achieve clock synchronization beyond independent-node limits. Networked clock networks and relativistic geodesy are the near-term applications flagged by QED-C. Quantum illumination can in principle retain a target-detection advantage even after entanglement with the return is lost, but proposed implementations still face severe loss, noise and background challenges, and no practical advantage over classical radar has been demonstrated.</p>
            </div>

            <div class="lesson-section">
                <h3>🕸️ Networked sensing and clock networks</h3>
                <p>Connect several clocks or sensors over optical fibre and you get more than the sum of the parts: comparing optical clocks across sites measures height differences (relativistic geodesy), synchronises time for finance/telecom/navigation, and distributes a shared phase reference for interferometry. Quantum networking adds entanglement distribution (M6), which could improve clock comparison and enable distributed sensing protocols — but no-cloning forbids copying an arbitrary unknown state, so entanglement cannot simply be amplified down a lossy link; repeaters must extend range with swapping and purification. Entanglement does <em>not</em> remove the need for stable local oscillators, fibre links, loss budgets and classical timing. This is why QED-C ranks <strong>networked sensing</strong> near the top of near-term network applications: the classical fibre and clock infrastructure is already valuable, and quantum enhancements are incremental.</p>
            </div>

            <div class="lesson-section">
                <h3>⛔ Common misconception: "quantum sensors just mean entanglement makes every measurement better"</h3>
                <p>No. Almost all deployed quantum sensors — atomic clocks, atom gravimeters, NV magnetometers, SQUIDs, OPMs — exploit <strong>superposition, interference and spin/energy-level structure</strong>, not entanglement between separate systems. Squeezing is a quantum-noise technique that can help without multi-party entanglement, and entanglement-enhanced metrology is promising but loss-limited and not a blanket upgrade. A second trap is confusing sensing with communication: QKD (M6) distributes keys and is complementary to PQC; a quantum sensor measures a physical quantity. And "quantum" does not mean "magic": every instrument still needs calibration, shielding and honest error bars.</p>
            </div>

            <div class="lesson-section">
                <h3>🚀 Why this matters</h3>
                <p>Quantum sensing is where quantum technology earns money and improves measurements today: time standards, navigation, geophysics, medical imaging and materials characterisation. Knowing what each instrument measures, which quantum resource it uses and where noise really comes from lets you read vendor claims critically and connect the computing and networking tracks (M6, L28, M8 careers) into the full quantum-technology trifecta.</p>
            </div>
        `,

        concepts: [
            "Atomic Clocks",
            "Ramsey Interferometry",
            "Atom Interferometry",
            "Magnetometry",
            "Quantum Limits & Squeezing",
            "Distributed Quantum Sensing",
            "Quantum Sensing Landscape"
        ],

        quiz: {
            id: "quantum_sensing_quiz",
            title: "Quantum Sensing Primer Quiz",
            passingScore: 85,
            timeLimit: 480,
            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Why do optical lattice clocks reach fractional uncertainties around 1e-18?",
                    options: [
                        { text: "They hold many atoms in a laser lattice so they barely move, and lock an oscillator to a very narrow optical transition over a long interrogation", isCorrect: true },
                        { text: "They measure the atom's mass directly with a mechanical scale", isCorrect: false },
                        { text: "They use entanglement between millions of atoms to beat the Heisenberg limit", isCorrect: false },
                        { text: "They count individual microwave photons emitted by a cesium beam", isCorrect: false }
                    ],
                    explanation: "Optical lattice clocks confine thousands of atoms in a standing-wave laser so Doppler and collision shifts are suppressed; interrogating a narrow optical transition for a long time yields ~1e-18 fractional uncertainty. Entanglement is not required for today's best clocks.",
                    difficulty: 2,
                    concept: "Atomic Clocks"
                },
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "What is the role of the two π/2 pulses in a Ramsey sequence?",
                    options: [
                        { text: "The first creates a superposition; free evolution accumulates a phase set by detuning; the second converts that phase into a measurable population difference", isCorrect: true },
                        { text: "The first cools the atoms and the second measures their temperature", isCorrect: false },
                        { text: "They reverse the atom's velocity so it returns to the source", isCorrect: false },
                        { text: "They apply a magnetic field that cancels gravity", isCorrect: false }
                    ],
                    explanation: "Ramsey interferometry maps a frequency detuning into phase during free evolution T, then the second π/2 pulse maps phase into population — the fringe slope gives a precise frequency measurement.",
                    difficulty: 2,
                    concept: "Ramsey Interferometry"
                },
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "A clock sits 1 m higher than its neighbour. Using Δf/f = g·Δh/c², what fractional frequency shift separates them?",
                    options: [
                        { text: "About 1.1 × 10^-16", isCorrect: true },
                        { text: "About 1.1 × 10^-9", isCorrect: false },
                        { text: "About 1.1 × 10^-6", isCorrect: false },
                        { text: "Zero — gravitational redshift only matters near black holes", isCorrect: false }
                    ],
                    explanation: "Δf/f = 9.81 × 1 / (2.998e8)² ≈ 1.1e-16. Optical clocks at ~1e-18 can resolve this over heights of about a centimetre, enabling relativistic geodesy.",
                    difficulty: 3,
                    concept: "Atomic Clocks"
                },
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "For a light-pulse atom-interferometer gravimeter, how does the phase shift Δφ scale with free-evolution time T?",
                    options: [
                        { text: "As T², because Δφ = k_eff g T²", isCorrect: true },
                        { text: "As T, because gravity is a constant acceleration", isCorrect: false },
                        { text: "As 1/T, because longer times average out gravity", isCorrect: false },
                        { text: "As T³, because the atoms fall a distance ½gT² and the laser phase depends on position", isCorrect: false }
                    ],
                    explanation: "The two arms acquire a relative phase from the laser pulses and the gravitational trajectory; for a Mach-Zehnder sequence Δφ = k_eff g T². Longer T gives quadratic sensitivity gain but increases vulnerability to vibrations and decoherence.",
                    difficulty: 3,
                    concept: "Atom Interferometry"
                },
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "Why are cold atoms in ultra-high vacuum used for precision atom interferometry?",
                    options: [
                        { text: "Cold, isolated atoms stay coherent over long interaction times T without collisions or thermal motion washing out the fringes", isCorrect: true },
                        { text: "Vacuum increases gravity so the phase is larger", isCorrect: false },
                        { text: "Cold atoms emit laser light that is easier to detect", isCorrect: false },
                        { text: "Ultra-high vacuum removes the need for laser pulses", isCorrect: false }
                    ],
                    explanation: "Long T is needed for a large Δφ = k_eff g T²; collisions and thermal spread destroy coherence, so atoms are laser-cooled and interrogated in vacuum.",
                    difficulty: 2,
                    concept: "Atom Interferometry"
                },
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "How does an NV-centre magnetometer read out a magnetic field?",
                    options: [
                        { text: "The defect's electron spin shifts with the local field (Zeeman effect); optically detected magnetic resonance reads the spin state through spin-dependent fluorescence", isCorrect: true },
                        { text: "The defect acts as a tiny superconducting loop whose critical current changes with flux", isCorrect: false },
                        { text: "It measures the colour of light reflected from the diamond surface", isCorrect: false },
                        { text: "It converts the field directly into a voltage via the Hall effect", isCorrect: false }
                    ],
                    explanation: "NV centres are atomic-scale spins in diamond; their energy levels split with local magnetic field, and spin state is read optically. That gives nanoscale, room-temperature magnetometry.",
                    difficulty: 2,
                    concept: "Magnetometry"
                },
                {
                    id: "q7",
                    type: "multiple-choice",
                    question: "Which statement best distinguishes SQUIDs from optically pumped magnetometers (OPMs)?",
                    options: [
                        { text: "SQUIDs use superconducting loops and Josephson junctions (requiring cryogenics); OPMs use warm atomic vapour and optical readout (no cryogenics)", isCorrect: true },
                        { text: "SQUIDs are room-temperature optical devices; OPMs require liquid helium", isCorrect: false },
                        { text: "Both require entanglement between atoms to reach femtotesla sensitivity", isCorrect: false },
                        { text: "OPMs measure electric fields while SQUIDs measure gravity", isCorrect: false }
                    ],
                    explanation: "SQUIDs are among the most sensitive magnetometers but need superconducting temperatures; OPMs use warm atomic vapour and trade cryogenics for configuration-dependent sensitivity (lab SERF OPMs can rival SQUIDs, while wearable devices trade peak sensitivity for cryogen-free operation in MEG and other bio-magnetic uses).",
                    difficulty: 2,
                    concept: "Magnetometry"
                },
                {
                    id: "q8",
                    type: "multiple-choice",
                    question: "What is the standard quantum limit, and how does squeezing relate to it?",
                    options: [
                        { text: "With N independent particles, shot noise limits uncertainty as 1/√N; squeezing reduces noise in one quadrature at the expense of the other, beating that limit for the measured quantity", isCorrect: true },
                        { text: "It is the maximum possible precision allowed by the Heisenberg uncertainty principle, which squeezing reaches exactly", isCorrect: false },
                        { text: "It is a classical electronics limit that quantum sensors cannot beat at all", isCorrect: false },
                        { text: "It says entanglement always gives 1/N scaling in any lab", isCorrect: false }
                    ],
                    explanation: "The standard quantum limit (shot noise) scales as 1/√N for independent particles. Squeezing redistributes quantum noise to beat the SQL in the relevant quadrature (as LIGO does); reaching 1/N (Heisenberg scaling) generally needs fragile entangled states.",
                    difficulty: 3,
                    concept: "Quantum Limits & Squeezing"
                },
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Which is the most accurate statement about entanglement in commercial quantum sensors?",
                    options: [
                        { text: "Most deployed clocks, gravimeters and magnetometers exploit superposition/interference in ensembles, not entanglement; entanglement-enhanced sensing is promising but loss-limited and not a blanket upgrade", isCorrect: true },
                        { text: "Every commercial quantum sensor uses multi-qubit entanglement to beat the standard quantum limit", isCorrect: false },
                        { text: "Entanglement is irrelevant to all future quantum sensing", isCorrect: false },
                        { text: "Entanglement-based quantum radar already outperforms classical radar in every lossy environment", isCorrect: false }
                    ],
                    explanation: "Deployed sensors mostly use interference, atomic structure and squeezing (which is not necessarily multi-party entanglement). Entanglement can help distributed sensing and clock synchronization, but loss and decoherence limit practical advantage; quantum radar/illumination remains largely theoretical.",
                    difficulty: 3,
                    concept: "Quantum Limits & Squeezing"
                },
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Why does the QED-C 2026 roadmap place networked sensing and clock synchronization among the closest-to-commercial network applications?",
                    options: [
                        { text: "Because optical clock networks and linked sensors already deliver value (geodesy, timing, metrology) with incremental quantum-linked upgrades, rather than needing a full quantum repeater or computer", isCorrect: true },
                        { text: "Because quantum sensing requires no classical fibre, timing or calibration infrastructure", isCorrect: false },
                        { text: "Because entangled distributed sensing is already a mass-market consumer product", isCorrect: false },
                        { text: "Because clock networks can replace all classical communication networks", isCorrect: false }
                    ],
                    explanation: "QED-C flags networked sensing/clock sync as near-term because the classical infrastructure (fibre, stable local oscillators, timing) is already useful and entanglement-enhanced protocols can be added incrementally. Full repeaters/distributed QC are further out.",
                    difficulty: 2,
                    concept: "Distributed Quantum Sensing"
                },
                {
                    id: "q11",
                    type: "multi-select",
                    question: "Select all TRUE statements about quantum sensing (select all that apply):",
                    options: [
                        { text: "Optical lattice clocks compare an oscillator to a narrow atomic transition to measure time and gravitational potential", isCorrect: true },
                        { text: "NV centres in diamond can sense magnetic fields at the nanometre scale and operate at room temperature", isCorrect: true },
                        { text: "Squeezed light can reduce noise in one quadrature and has been deployed in gravitational-wave detectors", isCorrect: true },
                        { text: "A quantum computer is required to read out a quantum sensor", isCorrect: false },
                        { text: "Entanglement guarantees better sensitivity for every sensor regardless of loss", isCorrect: false }
                    ],
                    explanation: "Clocks, NV magnetometers and squeezed-light interferometers are real quantum technologies; sensors are read out with lasers/electronics, not quantum computers, and entanglement's advantage is fragile under loss, so it is not guaranteed.",
                    difficulty: 3,
                    concept: "Quantum Sensing Landscape"
                },
                {
                    id: "q12",
                    type: "ordering",
                    question: "Order the steps of a light-pulse atom-interferometer Mach-Zehnder gravimeter measurement:",
                    options: [
                        { text: "Apply a π pulse to reverse the arms", order: 3 },
                        { text: "Prepare cold atoms in vacuum (e.g. launch or hold in a trap)", order: 0 },
                        { text: "Apply a final π/2 pulse to recombine the arms and read out the population vs phase to infer g", order: 5 },
                        { text: "Let the arms evolve freely for time T under gravity", order: 2 },
                        { text: "Apply a π/2 laser pulse to split the wavepacket into two momentum arms", order: 1 },
                        { text: "Evolve for time T again", order: 4 }
                    ],
                    explanation: "Mach-Zehnder geometry: split with π/2, evolve T, mirror with π, evolve T, recombine with π/2, read population. The accumulated phase Δφ = k_eff g T² encodes the gravitational acceleration.",
                    difficulty: 3,
                    concept: "Atom Interferometry"
                }
            ]
        }
    });
})();
