// Quantum Computing Course - Core Curriculum (Phase 1)
// =======================================================
// Adds the missing Tier 1 core lessons that close the L4 -> L9 gap:
//   L5 Multi-Qubit Gates, L6 Quantum Circuits,
//   L7 Entanglement & Bell States, L8 Quantum Algorithms I
// Also provides validateCurriculum() - a schema guard that catches the
// classes of bugs found in docs/CRITICAL_REVIEW.md (duplicate lesson
// numbers, 0-question quizzes, missing prerequisites, etc.).
//
// Load order in index.html:
//   <script src="course-data.js"></script>
//   <script src="core-curriculum.js"></script>   <-- THIS FILE
//   <script src="genai-extensions.js"></script>
//   <script src="practical-examples.js"></script>
//   <script src="main.js"></script>

(function () {
    'use strict';

    if (typeof COURSE_DATA === 'undefined') {
        console.error('ERROR: COURSE_DATA not loaded. Load course-data.js before core-curriculum.js.');
        return;
    }

    // =========================================================================
    // CURRICULUM VALIDATOR
    // Runs after all lessons are registered. Logs violations to the console.
    // Catches: duplicate lesson numbers, missing prereq targets, quizzes with
    // <4 questions, questions with !=1 correct option, missing passingScore,
    // empty concepts arrays, and duplicate lesson IDs across levels.
    // =========================================================================
    function validateCurriculum(data) {
        var errors = [];
        var warnings = [];
        var seenNumbers = Object.create(null);      // number -> lessonId
        var seenIds = Object.create(null);
        var prereqsById = Object.create(null);
        var levelOrder = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];
        // Surface registration errors (duplicate ids/numbers rejected by the
        // loader) so the browser console and CI report them as fatal.
        if (typeof CourseRegistry !== 'undefined' && typeof CourseRegistry.getErrors === 'function') {
            var regErrors = CourseRegistry.getErrors() || [];
            for (var re = 0; re < regErrors.length; re++) errors.push(regErrors[re]);
        }

        levelOrder.forEach(function (levelKey) {
            var level = data.levels[levelKey];
            if (!level || !level.lessons) return;
            Object.keys(level.lessons).forEach(function (lessonId) {
                var lesson = level.lessons[lessonId];

                // duplicate lesson id
                if (seenIds[lessonId]) {
                    errors.push('Duplicate lesson id "' + lessonId + '" (also in ' + seenIds[lessonId] + ')');
                } else {
                    seenIds[lessonId] = levelKey;
                }

                // duplicate lesson number
                if (typeof lesson.number !== 'number') {
                    errors.push('Lesson "' + lessonId + '" has no numeric "number" field');
                } else if (seenNumbers[lesson.number] !== undefined) {
                    errors.push('Duplicate lesson number ' + lesson.number + ' ("' + lessonId + '" and "' + seenNumbers[lesson.number] + '")');
                } else {
                    seenNumbers[lesson.number] = lessonId;
                }

                // lesson.level must match its level bucket
                if (lesson.level !== levelKey) {
                    errors.push('Lesson "' + lessonId + '" declares level "' + lesson.level + '" but is in bucket "' + levelKey + '"');
                }

                // content presence: inline content or contentUrl must exist
                var hasInline = typeof lesson.content === 'string' && lesson.content.trim().length > 0;
                var hasUrl = typeof lesson.contentUrl === 'string' && lesson.contentUrl.trim().length > 0;
                if (!hasInline && !hasUrl) {
                    errors.push('Lesson "' + lessonId + '" has neither non-empty `content` nor `contentUrl`');
                }

                // prerequisites reference real lessons; collect graph for cycle check
                prereqsById[lessonId] = (lesson.prerequisites || []).slice();
                (lesson.prerequisites || []).forEach(function (prereq) {
                    if (prereq === lessonId) {
                        errors.push('Lesson "' + lessonId + '" lists itself as a prerequisite');
                    } else if (!seenIds[prereq] && !(anyLessonHasId(data, prereq))) {
                        errors.push('Lesson "' + lessonId + '" prerequisite "' + prereq + '" does not match any lesson id');
                    }
                });

                // concepts non-empty
                if (!lesson.concepts || lesson.concepts.length === 0) {
                    warnings.push('Lesson "' + lessonId + '" has no concepts array');
                }

                // quiz checks
                if (lesson.quiz) {
                    var q = lesson.quiz;
                    if (typeof q.passingScore !== 'number') {
                        warnings.push('Lesson "' + lessonId + '" quiz has no passingScore');
                    }
                    if (!q.questions || q.questions.length < 4) {
                        warnings.push('Lesson "' + lessonId + '" quiz has only ' + (q.questions ? q.questions.length : 0) + ' questions (minimum 4 recommended)');
                    }
                    var seenQuestionIds = Object.create(null);
                    (q.questions || []).forEach(function (question, idx) {
                        var qType = question.type || 'multiple-choice';
                        var knownTypes = ['multiple-choice', 'multi-select', 'ordering', 'code-reading', 'circuit-construction'];
                        if (knownTypes.indexOf(qType) === -1) {
                            errors.push('Lesson "' + lessonId + '" question ' + idx + ' has unknown type "' + qType + '"');
                        }
                        // question-level hygiene
                        if (typeof question.question !== 'string' || !question.question.trim()) {
                            errors.push('Lesson "' + lessonId + '" question ' + idx + ' has no question text');
                        }
                        if (typeof question.explanation !== 'string' || !question.explanation.trim()) {
                            errors.push('Lesson "' + lessonId + '" question ' + idx + ' has no explanation');
                        }
                        if (typeof question.concept !== 'string' || !question.concept.trim()) {
                            errors.push('Lesson "' + lessonId + '" question ' + idx + ' has no concept tag');
                        }
                        if (question.id !== undefined) {
                            if (seenQuestionIds[question.id]) {
                                errors.push('Lesson "' + lessonId + '" has duplicate question id "' + question.id + '"');
                            } else {
                                seenQuestionIds[question.id] = true;
                            }
                        }
                        var optionList = question.options || [];
                        if (qType !== 'circuit-construction') {
                            if (optionList.length < 2) {
                                errors.push('Lesson "' + lessonId + '" question ' + idx + ' needs at least 2 options');
                            }
                            var seenOptionTexts = Object.create(null);
                            optionList.forEach(function (opt, oi) {
                                var text = (opt && typeof opt.text === 'string') ? opt.text.trim() : '';
                                if (!text) {
                                    errors.push('Lesson "' + lessonId + '" question ' + idx + ' option ' + oi + ' has empty text');
                                } else {
                                    var norm = text.toLowerCase().replace(/\s+/g, ' ');
                                    if (seenOptionTexts[norm]) {
                                        errors.push('Lesson "' + lessonId + '" question ' + idx + ' has duplicate option text "' + text + '"');
                                    }
                                    seenOptionTexts[norm] = true;
                                }
                            });
                        }
                        var correctCount = (question.options || []).filter(function (o) { return o.isCorrect; }).length;
                        if (qType === 'multi-select') {
                            // Multi-select is correct iff the user picks EXACTLY
                            // the set of `isCorrect: true` options, so the
                            // schema requires at least 1 correct option.
                            if (correctCount < 1) {
                                errors.push('Lesson "' + lessonId + '" question ' + idx + ' (multi-select) has ' + correctCount + ' correct options (need >= 1)');
                            } else if (correctCount >= optionList.length) {
                                errors.push('Lesson "' + lessonId + '" question ' + idx + ' (multi-select) is degenerate: every option is marked correct');
                            }
                        } else if (qType === 'ordering') {
                            // Ordering questions use a per-option `order` field
                            // (0-based target position); `isCorrect` is ignored.
                            // Schema: every option MUST have an integer `order`
                            // in 0..(n-1) with no repeats.
                            var orders = (question.options || []).map(function (o) { return o.order; });
                            var ordersSorted = orders.slice().sort(function (a, b) { return a - b; });
                            var expected = [];
                            for (var k = 0; k < orders.length; k++) expected.push(k);
                            var ok = orders.length >= 2 && orders.length === expected.length
                                && ordersSorted.every(function (v, k2) { return v === expected[k2]; });
                            if (!ok) {
                                errors.push('Lesson "' + lessonId + '" question ' + idx + ' (ordering) has invalid/missing/duplicate `order` fields on options [' + orders.join(',') + '] (expected a permutation of 0..n-1)');
                            }
                        } else if (qType === 'code-reading') {
                            // Code-reading: a Python snippet + single-choice options
                            // (same option semantics as multiple-choice).
                            if (typeof question.code !== 'string' || !question.code.trim()) {
                                errors.push('Lesson "' + lessonId + '" question ' + idx + ' (code-reading) has no non-empty `code` snippet');
                            }
                            if (!question.options || question.options.length < 2) {
                                errors.push('Lesson "' + lessonId + '" question ' + idx + ' (code-reading) needs at least 2 options');
                            } else if (correctCount !== 1) {
                                errors.push('Lesson "' + lessonId + '" question ' + idx + ' (code-reading) has ' + correctCount + ' correct options (must be exactly 1)');
                            }
                        } else if (qType === 'circuit-construction') {
                            // Circuit-construction: learner builds a circuit graded by
                            // final-state fidelity against a named target in
                            // quantum-sim.js CIRCUIT_TARGETS (e.g. bell, ghz).
                            if (typeof question.qubits !== 'number' || Math.floor(question.qubits) !== question.qubits || question.qubits < 2 || question.qubits > 4) {
                                errors.push('Lesson "' + lessonId + '" question ' + idx + ' (circuit-construction) has invalid `qubits` (' + question.qubits + '); expected integer 2..4');
                            }
                            if (typeof question.target !== 'string' || !question.target) {
                                errors.push('Lesson "' + lessonId + '" question ' + idx + ' (circuit-construction) has no `target` state name');
                            } else if (typeof window !== 'undefined' && window.QS && window.QS.CIRCUIT_TARGETS && !window.QS.CIRCUIT_TARGETS[question.target]) {
                                errors.push('Lesson "' + lessonId + '" question ' + idx + ' (circuit-construction) references unknown target "' + question.target + '"');
                            }
                            if (question.allowedGates !== undefined) {
                                var allowedCircuitGates = ['I', 'X', 'Y', 'Z', 'H', 'S', 'T', 'CNOT', 'CZ', 'SWAP'];
                                var badGates = !Array.isArray(question.allowedGates) || question.allowedGates.some(function (g) { return allowedCircuitGates.indexOf(g) === -1; });
                                if (badGates) {
                                    errors.push('Lesson "' + lessonId + '" question ' + idx + ' (circuit-construction) has invalid `allowedGates` (allowed: ' + allowedCircuitGates.join(', ') + ')');
                                }
                            }
                        } else if (qType === 'multiple-choice') {
                            // multiple-choice: exactly 1 correct option
                            if (correctCount !== 1) {
                                errors.push('Lesson "' + lessonId + '" question ' + idx + ' has ' + correctCount + ' correct options (must be exactly 1)');
                            }
                        }
                    });
                } else {
                    errors.push('Lesson "' + lessonId + '" has no quiz object');
                }
            });
        });

        // prerequisite cycle detection (DFS; self-refs already reported above)
        var visitState = Object.create(null); // id -> 1 visiting, 2 done
        function visit(id, stack) {
            if (visitState[id] === 2) return;
            if (visitState[id] === 1) {
                var at = stack.indexOf(id);
                var cycle = stack.slice(at >= 0 ? at : 0).concat(id);
                errors.push('Prerequisite cycle: ' + cycle.join(' -> '));
                return;
            }
            visitState[id] = 1;
            stack.push(id);
            (prereqsById[id] || []).forEach(function (p) {
                // self-references are already reported above; skip in DFS
                if (p !== id && prereqsById[p] !== undefined) visit(p, stack);
            });
            stack.pop();
            visitState[id] = 2;
        }
        Object.keys(prereqsById).forEach(function (id) { visit(id, []); });

        // lesson numbers must be contiguous 1..N
        var allLessonCount = Object.keys(seenIds).length;
        if (allLessonCount > 0) {
            var missingNumbers = [];
            for (var gn = 1; gn <= allLessonCount; gn++) {
                if (seenNumbers[gn] === undefined) missingNumbers.push(gn);
            }
            if (missingNumbers.length > 0) {
                errors.push('Lesson numbers are not contiguous 1..' + allLessonCount + ' (missing: ' + missingNumbers.join(', ') + ')');
            }
        }

        if (errors.length) {
            console.group('Curriculum validation: ' + errors.length + ' ERROR(S)');
            errors.forEach(function (e) { console.error('  ✗ ' + e); });
            console.groupEnd();
        }
        if (warnings.length) {
            console.group('Curriculum validation: ' + warnings.length + ' warning(s)');
            warnings.forEach(function (w) { console.warn('  ⚠ ' + w); });
            console.groupEnd();
        }
        if (!errors.length && !warnings.length) {
            console.log('✓ Curriculum validation passed (' + Object.keys(seenIds).length + ' lessons)');
        }
        return { errors: errors, warnings: warnings };
    }

    function anyLessonHasId(data, id) {
        var levelOrder = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];
        for (var i = 0; i < levelOrder.length; i++) {
            var level = data.levels[levelOrder[i]];
            if (level && level.lessons && level.lessons[id]) return true;
        }
        return false;
    }

    // Expose validator globally so main.js or tests can re-run it
    window.validateCurriculum = validateCurriculum;

    // =========================================================================
    // LESSON 5: MULTI-QUBIT GATES (Intermediate / Level 2)
    // =========================================================================
    CourseRegistry.registerLesson('intermediate', {
        id: "multi_qubit_gates",
        title: "Multi-Qubit Gates",
        subtitle: "CNOT, SWAP, Controlled-U, and Toffoli \u2014 the gates that entangle",
        level: "intermediate",
        number: 5,
        estimatedTime: 45,
        difficulty: 3,
        prerequisites: ["single_qubit_gates"],
        unlocked: false,

        content: '\
            <div class="lesson-section">\
                <h3>\uD83D\uDD11 What you\u2019ll build in this lesson</h3>\
                <p>By the end of this lesson you\u2019ll understand the four most important multi-qubit gates, why <strong>CNOT</strong> is the single most important gate in quantum computing, and how to predict the output of a multi-qubit circuit on paper. This is the prerequisite for entanglement (L7), every quantum algorithm (L8, L12), and every framework tutorial (L9, L10).</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83E\uDDE9 From one qubit to many: tensor products</h3>\
                <p>Single-qubit gates act on one qubit. To act on an <em>n</em>-qubit register we combine them via the <strong>tensor product</strong> (written \u2297). If gate <em>U</em> acts on qubit 0 and <em>V</em> acts on qubit 1, the combined operation is <em>U \u2297 V</em> \u2014 a 4\u00d74 matrix that acts on the 4-dimensional two-qubit state space spanned by {|0\u27e9|0\u27e9, |0\u27e9|1\u27e9, |1\u27e9|0\u27e9, |1\u27e9|1\u27e9}.</p>\
                <p>For example, applying <strong>X</strong> to qubit 0 and <strong>I</strong> (identity, \u201cdo nothing\u201d) to qubit 1 gives X \u2297 I, which flips qubit 0 and leaves qubit 1 alone:</p>\
                <div class="math-display">\
                    <p>(X \u2297 I)|00\u27e9 = |10\u27e9 &nbsp;&nbsp;&nbsp; (X \u2297 I)|01\u27e9 = |11\u27e9</p>\
                </div>\
                <p>Tensor-product gates are <em>local</em>: each qubit evolves independently. The interesting physics starts when gates <strong>couple</strong> qubits.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDCA7 CNOT: the controlled-NOT gate</h3>\
                <p>The <strong>CNOT</strong> (controlled-X) gate is a two-qubit gate. It has a <strong>control</strong> qubit and a <strong>target</strong> qubit:</p>\
                <ul>\
                    <li>If the control is |0\u27e9, the target is left unchanged.</li>\
                    <li>If the control is |1\u27e9, the target is flipped (X applied).</li>\
                </ul>\
                <div class="math-display">\
                    <p><strong>CNOT matrix</strong> (basis order |00\u27e9, |01\u27e9, |10\u27e9, |11\u27e9):</p>\
                    <p>CNOT = [[1,0,0,0], [0,1,0,0], [0,0,0,1], [0,0,1,0]]</p>\
                </div>\
                <p>Read the matrix: it swaps the |10\u27e9 and |11\u27e9 columns, i.e. it flips the target exactly when the control is 1.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83E\uDC80 Worked example: tracing CNOT on basis states</h3>\
                <p>Let\u2019s apply CNOT (control = qubit 0, target = qubit 1) to each basis state by hand:</p>\
                <ul>\
                    <li>CNOT|00\u27e9 = |00\u27e9 &nbsp; (control = 0, target unchanged)</li>\
                    <li>CNOT|01\u27e9 = |01\u27e9 &nbsp; (control = 0, target unchanged)</li>\
                    <li>CNOT|10\u27e9 = <strong>|11\u27e9</strong> &nbsp; (control = 1, target flips 0\u21921)</li>\
                    <li>CNOT|11\u27e9 = <strong>|01\u27e9</strong> &nbsp; (control = 1, target flips 1\u21920)</li>\
                </ul>\
                <p>The first bit (control) is always preserved; the second bit (target) is XOR\u2019d with the first. This is why CNOT is also written <em>CNOT(control, target) = |0\u27e9\u27e80| \u2297 I + |1\u27e9\u27e81| \u2297 X</em>.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\u26D4 Common misconception: CNOT does not \u201ccopy\u201d a qubit</h3>\
                <p>A frequent mistake is to think CNOT copies the control into the target \u2014 after all, if control = 1 the target becomes 1 too. But consider CNOT on a superposition: <em>CNOT (\u03b1|0\u27e9 + \u03b2|1\u27e9)\u2297|0\u27e9 = \u03b1|00\u27e9 + \u03b2|11\u27e9</em>. The result is entangled \u2014 it canNOT be written as (something)\u2297(something). The two qubits are now correlated in a way that has no classical analogue.</p>\
                <p>This is the <strong>no-cloning theorem</strong> in disguise: there is no unitary that copies an arbitrary unknown quantum state. CNOT clones a <em>classical</em> bit (|0\u27e9 or |1\u27e9) but entangles a superposition. The distinction matters for everything that follows.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDD00 SWAP gate</h3>\
                <p>SWAP exchanges the states of two qubits:</p>\
                <div class="math-display">\
                    <p>SWAP = [[1,0,0,0], [0,0,1,0], [0,1,0,0], [0,0,0,1]]</p>\
                    <p>SWAP|01\u27e9 = |10\u27e9 &nbsp;&nbsp; SWAP|\u03b1\u27e9|\u03b2\u27e9 = |\u03b2\u27e9|\u03b1\u27e9</p>\
                </div>\
                <p>SWAP is useful when hardware connectivity forbids a direct two-qubit gate between distant qubits: you shuttle the state into a neighbour, apply the gate, and shuttle it back. It can be built from three CNOTs: SWAP(a,b) = CNOT(a,b) \u00b7 CNOT(b,a) \u00b7 CNOT(a,b).</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDD11 Controlled-U and the Toffoli gate</h3>\
                <p>CNOT generalises to <strong>controlled-U</strong>: apply single-qubit unitary U to the target only when the control is |1\u27e9. The matrix is block-diagonal: <em>I \u2297 |0\u27e9\u27e80|  +  U \u2297 |1\u27e9\u27e81|</em>.</p>\
                <p>There is one more two-qubit gate you will meet constantly: <strong>CZ</strong> (controlled-Z), the diagonal matrix diag(1, 1, 1, \u22121). It is symmetric in control and target, and it is the <em>native</em> entangling gate of superconducting hardware \u2014 CNOT is just H on the target between two CZs: CNOT = (I\u2297H)\u00b7CZ\u00b7(I\u2297H).</p>\
                <p>A <strong>Toffoli</strong> gate is a doubly-controlled-NOT (CCNOT): flip the target only when both controls are |1\u27e9. It acts on 3 qubits (8\u00d78 matrix). Its action: |110\u27e9 \u2192 |111\u27e9 and |111\u27e9 \u2192 |110\u27e9; every other basis state is unchanged (identity). It is the classical AND/NAND gate made reversible. The Toffoli gate is <strong>universal for classical reversible computation</strong> \u2014 any classical circuit can be built from Toffoli gates alone, which is why it is central to discussions of reversible computing and to quantum error correction. Toffoli (CCX) is the workhorse of fault-tolerant arithmetic: it is built from non-Clifford (T / magic) states, and magic-state resource costs dominate error-corrected designs (see L11).</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDE80 Why this matters</h3>\
                <p>Multi-qubit gates are where quantum computing stops being \u201csingle-particle math\u201d and becomes a genuine multi-particle theory. Every entangling circuit you\u2019ll build in L6, every Bell pair in L7, and every oracle in L8/L12 starts with a CNOT. If you remember only one gate from this course, make it CNOT.</p>\
            </div>\
        ',

        concepts: [
            "Tensor Products",
            "CNOT Gate",
            "SWAP Gate",
            "Controlled-U Gates",
            "Toffoli Gate",
            "No-Cloning Theorem"
        ],

        quiz: {
            id: "multi_qubit_gates_quiz",
            title: "Multi-Qubit Gates Quiz",
            passingScore: 75,
            timeLimit: 360,

            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "What does the CNOT gate do when the control qubit is in state |0\u27e9?",
                    options: [
                        { text: "It flips the target qubit", isCorrect: false },
                        { text: "It leaves the target qubit unchanged", isCorrect: true },
                        { text: "It puts the target into superposition", isCorrect: false },
                        { text: "It swaps control and target", isCorrect: false }
                    ],
                    explanation: "CNOT only acts when the control is |1\u27e9. With control |0\u27e9 the target is left untouched \u2014 the gate is block-diagonal in the control basis.",
                    difficulty: 1,
                    concept: "CNOT Gate"
                }, 
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Apply CNOT (control = qubit 0, target = qubit 1) to the state |10\u27e9. What is the result?",
                    options: [
                        { text: "|00\u27e9", isCorrect: false },
                        { text: "|10\u27e9", isCorrect: false },
                        { text: "|11\u27e9", isCorrect: true },
                        { text: "|01\u27e9", isCorrect: false }
                    ],
                    explanation: "Control = 1, so the target flips: |10\u27e9 \u2192 |11\u27e9. Working: control bit (1) preserved, target bit (0) XOR\u2019d with control (1) gives 1.",
                    difficulty: 2,
                    concept: "CNOT Gate"
                }, 
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "Applying CNOT to (\u03b1|0\u27e9 + \u03b2|1\u27e9) \u2297 |0\u27e9 produces \u03b1|00\u27e9 + \u03b2|11\u27e9. What does this tell us?",
                    options: [
                        { text: "CNOT copied the control qubit into the target", isCorrect: false },
                        { text: "The result is an entangled state that cannot be written as a product of two single-qubit states", isCorrect: true },
                        { text: "The result is a product state \u03b1|0\u27e9 \u2297 \u03b2|0\u27e9", isCorrect: false },
                        { text: "CNOT measured the control qubit", isCorrect: false }
                    ],
                    explanation: "\u03b1|00\u27e9 + \u03b2|11\u27e9 is not separable (cannot be factored as (a|0\u27e9+b|1\u27e9)\u2297(c|0\u27e9+d|1\u27e9) unless \u03b1 or \u03b2 is zero). CNOT entangles \u2014 it does not copy. This is the no-cloning theorem at work.",
                    difficulty: 3,
                    concept: "No-Cloning Theorem"
                }, 
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "The SWAP gate can be decomposed as which sequence of CNOTs?",
                    options: [
                        { text: "CNOT(a,b) then CNOT(b,a)", isCorrect: false },
                        { text: "CNOT(a,b) \u00b7 CNOT(b,a) \u00b7 CNOT(a,b)", isCorrect: true },
                        { text: "CNOT(a,b) \u00b7 CNOT(a,b) \u00b7 CNOT(a,b)", isCorrect: false },
                        { text: "A single CNOT(a,b) is enough", isCorrect: false }
                    ],
                    explanation: "SWAP(a,b) = CNOT(a,b) \u00b7 CNOT(b,a) \u00b7 CNOT(a,b). Three CNOTs are required; two are insufficient because the leftover correlation cannot be removed without a third controlled flip.",
                    difficulty: 3,
                    concept: "SWAP Gate"
                }, 
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "What is the Toffoli gate?",
                    options: [
                        { text: "A two-qubit gate that swaps its inputs", isCorrect: false },
                        { text: "A three-qubit doubly-controlled-NOT (CCNOT) that flips the target only when both controls are |1\u27e9", isCorrect: true },
                        { text: "A single-qubit phase gate", isCorrect: false },
                        { text: "A gate that creates a uniform superposition", isCorrect: false }
                    ],
                    explanation: "The Toffoli (CCNOT) acts on three qubits \u2014 two controls and one target \u2014 and flips the target only when both controls are |1\u27e9. It is universal for classical reversible computation.",
                    difficulty: 2,
                    concept: "Toffoli Gate"
                }, 
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "Applying X to qubit 0 and I to qubit 1 (written X ⊗ I) to |00⟩ gives:",
                    options: [
                        { text: "|01⟩", isCorrect: false },
                        { text: "|10⟩", isCorrect: true },
                        { text: "|11⟩", isCorrect: false },
                        { text: "|00⟩", isCorrect: false }
                    ],
                    explanation: "X flips qubit 0 (0→1) and I leaves qubit 1 untouched (0). The combined result is |10⟩. Tensor products act independently per qubit — no entanglement is created.",
                    difficulty: 2,
                    concept: "Tensor Products"
                }, 
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all statements that are TRUE about CNOT (select all that apply):",
                    options: [
                        { text: "CNOT flips the target qubit iff the control is |1⟩", isCorrect: true },
                        { text: "CNOT with H on the control can create entanglement from a product state", isCorrect: true },
                        { text: "CNOT copies an arbitrary unknown qubit state to the target", isCorrect: false },
                        { text: "CNOT is a single-qubit gate", isCorrect: false }
                    ],
                    explanation: "First two are true: CNOT is a controlled-X, and H+CNOT is the Bell-state entangler. The copy claim violates no-cloning — CNOT copies only computational-basis states, not arbitrary superpositions. CNOT is two-qubit, not single-qubit.",
                    difficulty: 3,
                    concept: "CNOT Gate"
                }, 
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange these steps to prepare (|00⟩+|11⟩)/√2 from |00⟩:",
                    options: [
                        { text: "Measure both qubits", order: 2 },
                        { text: "Apply H to q0", order: 0 },
                        { text: "Apply CNOT(q0→q1)", order: 1 }
                    ],
                    explanation: "H on q0 creates (|00⟩+|10⟩)/√2, then CNOT entangles to (|00⟩+|11⟩)/√2. Measurement comes last — measuring first would collapse to a product state.",
                    difficulty: 3,
                    concept: "CNOT Gate"
                }, 
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "What does a controlled-U gate do?",
                    options: [
                        { text: "Applies U to the target iff the control is |1⟩, otherwise identity", isCorrect: true },
                        { text: "Always applies U to both qubits regardless of the control", isCorrect: false },
                        { text: "Measures the control qubit and applies U only when the measurement is 0", isCorrect: false },
                        { text: "Applies U to the control qubit when the target is |1>", isCorrect: false }
                    ],
                    explanation: "Controlled-U is |0⟩⟨0|⊗I + |1⟩⟨1|⊗U. CZ/CH/CRx are instances. It never measures or swaps.",
                    difficulty: 2,
                    concept: "Controlled-U Gates"
                }, 
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Can CNOT copy an arbitrary unknown state?",
                    options: [
                        { text: "Yes — CNOT is the quantum copier", isCorrect: false },
                        { text: "No — no-cloning forbids it; CNOT copies only basis states and entangles superpositions", isCorrect: true },
                        { text: "Yes, if you add a Hadamard before", isCorrect: false },
                        { text: "No, because CNOT is not unitary", isCorrect: false }
                    ],
                    explanation: "CNOT copies |0⟩/|1⟩ but maps superpositions to entangled states, not copies. Arbitrary copying would violate linearity/no-cloning.",
                    difficulty: 3,
                    concept: "No-Cloning Theorem"
                }
            ]
        },

        animation: {
            type: "gate-simulator",
            title: "Multi-Qubit Gate Simulator",
            description: "Apply CNOT, SWAP, and Toffoli to multi-qubit states and see the result.",
            controls: ["selectGate", "applyGate", "showMatrix", "animate"]
        }
    });

    // =========================================================================
    // LESSON 6: QUANTUM CIRCUITS (Intermediate / Level 2)
    // =========================================================================
    CourseRegistry.registerLesson('intermediate', {
        id: "quantum_circuits",
        title: "Quantum Circuits",
        subtitle: "Wires, gates, time, and how to read a circuit diagram",
        level: "intermediate",
        number: 6,
        estimatedTime: 50,
        difficulty: 3,
        prerequisites: ["multi_qubit_gates"],
        unlocked: false,

        content: '\
            <div class="lesson-section">\
                <h3>\uD83D\uDD11 What you\u2019ll build in this lesson</h3>\
                <p>You\u2019ll learn to read any quantum circuit diagram, predict the output state by tracing through it, and understand the single most common beginner mistake (gate order in the diagram vs. matrix-multiply order). After this, the Bell-state circuit in L7 and every algorithm circuit in L8/L12 will be readable, not mysterious.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDCDA Circuit diagram notation</h3>\
                <p>A quantum circuit is read left-to-right as <strong>time</strong> progresses. Each horizontal line is a <strong>wire</strong> = one qubit. Boxes on a wire are single-qubit gates; vertical connectors between wires are multi-qubit gates (e.g. CNOT drawn as a line from a control dot \u201c\u2022\u201d to a target \u201c\u2295\u201d).</p>\
                <pre style="background: var(--code-bg); padding: 1rem; border-radius: 4px; font-family: monospace; overflow-x: auto;">\
q0: \u2500\u2500[H]\u2500\u2500\u2500\u2500\u2500\u2500\u2022\u2500\u2500\u2500[M]\u2500\n\
               \u2502\n\
q1: \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2295\u2500\u2500\u2500[M]\u2500\
                </pre>\
                <p>This is the Bell-state circuit: H on q0, then CNOT(q0\u2192q1), then measure both. Time flows left-to-right; vertical bars show coupling between wires.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\u26D4 Common misconception: diagram order vs. matrix order</h3>\
                <p>Circuits are drawn <strong>left-to-right</strong> but matrix multiplication is conventionally written <strong>right-to-left</strong>. The circuit <em>H \u2192 CNOT</em> corresponds to the matrix product <em>CNOT \u00b7 (H \u2297 I)</em> (H applied first, then CNOT). Forgetting this is the #1 source of beginner circuit homework errors. If your trace disagrees with the simulator output, check the order first.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83E\uDC80 Worked example: tracing the Bell circuit by hand</h3>\
                <p>Start: |00\u27e9. Apply H to q0: H|0\u27e9 = |+\u27e9 = (|0\u27e9+|1\u27e9)/\u221a2. State is now (|0\u27e9+|1\u27e9)/\u221a2 \u2297 |0\u27e9 = (|00\u27e9+|10\u27e9)/\u221a2.</p>\
                <p>Apply CNOT(q0\u2192q1): control q0. For the |00\u27e9 term, control=0, target unchanged \u2192 |00\u27e9. For the |10\u27e9 term, control=1, target flips \u2192 |11\u27e9.</p>\
                <p>Result: <strong>(|00\u27e9 + |11\u27e9)/\u221a2</strong> \u2014 the maximally entangled Bell state |\u03a6\u207a\u27e9. You just derived entanglement from two gates.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDD03 Circuit identities you should memorise</h3>\
                <p>Some gate sequences are equivalent to single gates. Knowing these saves you from writing long circuits when a short one works:</p>\
                <ul>\
                    <li><strong>H \u00b7 X \u00b7 H = Z</strong> &nbsp; (bit-flip in X-basis = phase-flip in Z-basis)</li>\
                    <li><strong>H \u00b7 Z \u00b7 H = X</strong> &nbsp; (the dual of the above)</li>\
                    <li><strong>H \u00b7 H = I</strong> &nbsp; (H is its own inverse)</li>\
                    <li><strong>CNOT \u00b7 (H \u2297 H) = (H \u2297 H) \u00b7 CNOT</strong> with control/target swapped</li>\
                </ul>\
                <p>The first two are how every framework \u201cimplements\u201d a Z or X by sandwiching in H: Z = HXH. This shows up in the Grover diffusion operator (L8) and in surface-code syndrome extraction (L11).</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDCD0 Measurement in a circuit</h3>\
                <p>Measurement is drawn as a meter icon on a wire. It projects the qubit onto the computational basis {|0\u27e9, |1\u27e9} and yields a classical bit. After measurement the qubit is in the measured state \u2014 superposition is gone. In Qiskit the classical result is stored in a classical register drawn below the quantum wires.</p>\
                <p>For the Bell circuit above, measuring both qubits gives 00 with probability 50% and 11 with probability 50% \u2014 never 01 or 10. That perfect correlation is the operational signature of entanglement, which L7 explores in depth.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDE80 Why this matters</h3>\
                <p>Circuits are the quantum analogue of source code. Every algorithm in this course \u2014 Grover, Shor, VQE \u2014 is expressed as a circuit. L8 will use exactly the reading skills you\u2019ve just practised, so make sure the worked example above is solid before moving on.</p>\
            </div>\
        ',

        concepts: [
            "Circuit Diagrams",
            "Gate Composition",
            "Measurement in Circuits",
            "Circuit Identities",
            "Time Evolution",
            "Diagram vs Matrix Order"
        ],

        quiz: {
            id: "quantum_circuits_quiz",
            title: "Quantum Circuits Quiz",
            passingScore: 75,
            timeLimit: 360,

            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "In a quantum circuit diagram, in which direction does time flow?",
                    options: [
                        { text: "Top to bottom", isCorrect: false },
                        { text: "Right to left", isCorrect: false },
                        { text: "Left to right", isCorrect: true },
                        { text: "Bottom to top", isCorrect: false }
                    ],
                    explanation: "Quantum circuits are read left-to-right: the leftmost gate is applied first, the rightmost last. Each horizontal wire is a qubit, each box is a gate, time progresses left\u2192right.",
                    difficulty: 1,
                    concept: "Circuit Diagrams"
                }, 
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "A circuit shows gates H then CNOT applied to |00\u27e9. What matrix product represents it?",
                    options: [
                        { text: "(H \u2297 I) \u00b7 CNOT", isCorrect: false },
                        { text: "CNOT \u00b7 (H \u2297 I)", isCorrect: true },
                        { text: "H \u00b7 CNOT", isCorrect: false },
                        { text: "CNOT \u00b7 H", isCorrect: false }
                    ],
                    explanation: "Circuits read left-to-right but matrix multiplication is right-to-left. H is applied first so it appears rightmost: CNOT \u00b7 (H \u2297 I). Forgetting this is the #1 beginner error.",
                    difficulty: 3,
                    concept: "Diagram vs Matrix Order"
                }, 
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "Trace the Bell circuit (H on q0, then CNOT q0\u2192q1) starting from |00\u27e9. What is the final state?",
                    options: [
                        { text: "|00\u27e9", isCorrect: false },
                        { text: "(|00\u27e9 + |11\u27e9)/\u221a2", isCorrect: true },
                        { text: "(|01\u27e9 + |10\u27e9)/\u221a2", isCorrect: false },
                        { text: "|++\u27e9 = (|0\u27e9+|1\u27e9)/\u221a2 \u2297 (|0\u27e9+|1\u27e9)/\u221a2", isCorrect: false }
                    ],
                    explanation: "H|0\u27e9 = |+\u27e9 gives (|00\u27e9+|10\u27e9)/\u221a2. CNOT with q0 as control flips q1 only when q0=1, so |10\u27e9\u2192|11\u27e9. Result: (|00\u27e9+|11\u27e9)/\u221a2 \u2014 the Bell state |\u03a6\u207a\u27e9.",
                    difficulty: 3,
                    concept: "Gate Composition"
                }, 
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Which circuit identity is correct?",
                    options: [
                        { text: "H \u00b7 X \u00b7 H = Z", isCorrect: true },
                        { text: "H \u00b7 X \u00b7 H = X", isCorrect: false },
                        { text: "H \u00b7 H = X", isCorrect: false },
                        { text: "H \u00b7 Z \u00b7 H = Z", isCorrect: false }
                    ],
                    explanation: "H conjugation flips between X and Z bases, so H\u00b7X\u00b7H = Z (and dually H\u00b7Z\u00b7H = X). H\u00b7H = I, not X. This identity is the basis of the Grover diffusion operator and surface-code syndrome extraction.",
                    difficulty: 2,
                    concept: "Circuit Identities"
                }, 
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "After measuring both qubits of the Bell state (|00\u27e9+|11\u27e9)/\u221a2, which outcomes can occur?",
                    options: [
                        { text: "00, 01, 10, 11 all equally likely", isCorrect: false },
                        { text: "Only 00 and 11, each with probability 50%, never 01 or 10", isCorrect: true },
                        { text: "Only 01 and 10, each with probability 50%", isCorrect: false },
                        { text: "Always 00", isCorrect: false }
                    ],
                    explanation: "Probabilities come from |amplitude|\u00b2. The |00\u27e9 and |11\u27e9 amplitudes are 1/\u221a2, so each has probability 1/2. The |01\u27e9 and |10\u27e9 amplitudes are 0 \u2014 they never appear. This perfect correlation is the operational signature of entanglement.",
                    difficulty: 2,
                    concept: "Measurement in Circuits"
                }, 
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "What happens to a qubit\u2019s state after it is measured in the computational basis?",
                    options: [
                        { text: "It stays in its previous superposition", isCorrect: false },
                        { text: "It collapses to either |0\u27e9 or |1\u27e9 and the superposition is destroyed", isCorrect: true },
                        { text: "It becomes entangled with all other qubits", isCorrect: false },
                        { text: "It becomes |+\u27e9", isCorrect: false }
                    ],
                    explanation: "Measurement in the computational basis projects onto {|0\u27e9, |1\u27e9}. The qubit collapses to whichever basis state was the outcome; superposition is gone and cannot be recovered without re-applying gates.",
                    difficulty: 1,
                    concept: "Measurement in Circuits"
                }, 
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about the Bell circuit H(q0) then CNOT(q0\u2192q1) (select all that apply):",
                    options: [
                        { text: "After H only, the state is (|00\u27e9+|10\u27e9)/\u221a2 — product, not yet entangled", isCorrect: true },
                        { text: "After CNOT, the state is (|00\u27e9+|11\u27e9)/\u221a2 — entangled", isCorrect: true },
                        { text: "CNOT before H would produce the same Bell state", isCorrect: false },
                        { text: "Measuring q0 before CNOT still yields the Bell correlations", isCorrect: false }
                    ],
                    explanation: "Time order matters: H creates superposition on q0, CNOT converts it to entanglement. Swapping order or measuring early destroys the interference that creates |Φ+⟩.",
                    difficulty: 3,
                    concept: "Time Evolution"
                }, 
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange the Bell-circuit trace in time order:",
                    options: [
                        { text: "Measure: 00 or 11 with 50/50", order: 2 },
                        { text: "H on q0: |00\u27e9 → (|00\u27e9+|10\u27e9)/\u221a2", order: 0 },
                        { text: "CNOT(q0\u2192q1): → (|00\u27e9+|11\u27e9)/\u221a2", order: 1 }
                    ],
                    explanation: "Time flows left-to-right: superposition first, entanglement second, collapse last. Measuring before CNOT gives uncorrelated bits.",
                    difficulty: 2,
                    concept: "Time Evolution"
                }, 
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "You run H(q0), CNOT(q0\u2192q1), then X(q1). Starting from |00\u27e9, what is the final state before measurement?",
                    options: [
                        { text: "(|01\u27e9+|10\u27e9)/\u221a2", isCorrect: true },
                        { text: "(|00\u27e9+|11\u27e9)/\u221a2", isCorrect: false },
                        { text: "|11\u27e9", isCorrect: false },
                        { text: "(|00\u27e9+|01\u27e9+|10\u27e9+|11\u27e9)/2", isCorrect: false }
                    ],
                    explanation: "Bell state (|00⟩+|11⟩)/√2 then X on q1 flips the second bit: |00⟩→|01⟩, |11⟩→|10⟩. Result (|01⟩+|10⟩)/√2 = |Ψ+⟩. Tracing gate-by-gate in time order is the core circuit skill.",
                    difficulty: 3,
                    concept: "Gate Composition"
                }, 
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Which single gate is equivalent to H · Z · H, and why does this identity matter?",
                    options: [
                        { text: "X — it lets hardware/runbooks implement X via Z sandwiched in H, used in Grover diffusion and syndrome extraction", isCorrect: true },
                        { text: "Z — H cancels out so nothing changes", isCorrect: false },
                        { text: "CNOT — any single-qubit sandwich equals a two-qubit gate", isCorrect: false },
                        { text: "I — H·Z·H is always a no-op", isCorrect: false }
                    ],
                    explanation: "H·Z·H = X (basis flip). Frameworks exploit this to synthesize gates from a native set, and L8/L11 reuse it in diffusion and stabilizer circuits.",
                    difficulty: 3,
                    concept: "Circuit Identities"
                },
                {
                    id: "q11",
                    type: "circuit-construction",
                    question: "Build a 2-qubit circuit that prepares the Bell state (|00⟩ + |11⟩)/√2 from |00⟩.",
                    qubits: 2,
                    target: "bell",
                    allowedGates: ["H", "X", "CNOT"],
                    explanation: "Apply H to q0 to create (|0⟩ + |1⟩)/√2, then CNOT with control q0 and target q1 to entangle: (|00⟩ + |11⟩)/√2. Any gate sequence that reaches the target up to global phase is accepted (graded by final-state fidelity).",
                    difficulty: 3,
                    concept: "Gate Composition"
                }
            ]
        },

        animation: {
            type: "quantum-circuit",
            title: "Circuit Builder",
            description: "Build and trace circuits composed of H, X, Z, and CNOT gates.",
            controls: ["selectGate", "applyGate", "showMatrix", "animate"]
        }
    });

    // =========================================================================
    // LESSON 7: ENTANGLEMENT & BELL STATES (Advanced / Level 3)
    // =========================================================================
    CourseRegistry.registerLesson('advanced', {
        id: "entanglement_bell",
        title: "Entanglement & Bell States",
        subtitle: "EPR, Bell inequalities, and why quantum correlations have no classical twin",
        level: "advanced",
        number: 7,
        estimatedTime: 55,
        difficulty: 4,
        prerequisites: ["quantum_circuits"],
        unlocked: false,

        content: '\
            <div class="lesson-section">\
                <h3>\uD83D\uDD11 What you\u2019ll build in this lesson</h3>\
                <p>You\u2019ll create the four Bell states by hand, see why an entangled state is fundamentally different from a classical correlation, and understand the Bell/CHSH inequality that proves quantum mechanics cannot be reproduced by any local hidden-variable theory. This is the conceptual backbone cited by the societal-impact (L18) post-quantum-cryptography section.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDFAF What entanglement is \u2014 and isn\u2019t</h3>\
                <p>A two-qubit state is <strong>entangled</strong> if it cannot be written as a tensor product (something)\u2297(something) \u2014 i.e. it is not <em>separable</em>. Equivalently: a pure state is entangled if and only if it cannot be written as a tensor product of single-qubit states (its Schmidt rank is greater than 1).</p>\
                <p>Compare:</p>\
                <ul>\
                    <li><strong>Separable (mixed):</strong> A classical coin flip over |00\u27e9 and |11\u27e9 is the MIXTURE \u00bd(|00\u27e9\u27e800| + |11\u27e9\u27e811|) \u2014 not a pure product state, and not |\u03c8\u27e9\u27e8\u03c8| of any single state. A separable PURE state like |00\u27e9 has density matrix |00\u27e9\u27e800| (trace 1), no entanglement.</li>\
                    <li><strong>Entangled:</strong> |\u03a6\u207a\u27e9 = (|00\u27e9+|11\u27e9)/\u221a2 \u2014 cannot be factored. Measuring one qubit instantaneously fixes the other\u2019s statistics.</li>\
                </ul>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83C\uDF00 The four Bell states</h3>\
                <p>There is a maximally entangled basis for two qubits, the Bell basis:</p>\
                <div class="math-display">\
                    <p>|\u03a6\u207a\u27e9 = (|00\u27e9 + |11\u27e9) / \u221a2</p>\
                    <p>|\u03a6\u207b\u27e9 = (|00\u27e9 \u2212 |11\u27e9) / \u221a2</p>\
                    <p>|\u03a8\u207a\u27e9 = (|01\u27e9 + |10\u27e9) / \u221a2</p>\
                    <p>|\u03a8\u207b\u27e9 = (|01\u27e9 \u2212 |10\u27e9) / \u221a2</p>\
                </div>\
                <p>All four are produced from |00\u27e9 by H + CNOT and variants; |\u03a6\u207a\u27e9 is the one derived in L6. The other three come from starting in |01\u27e9, |10\u27e9, |11\u27e9 or inserting a Z before the CNOT.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83E\uDC80 Worked example: measuring an entangled pair</h3>\
                <p>Take |\u03a6\u207a\u27e9 = (|00\u27e9+|11\u27e9)/\u221a2. Measure q0 in the Z basis: 0 with probability 1/2, 1 with probability 1/2. <em>Conditioned</em> on q0 = 0, q1 is certainly 0; conditioned on q0 = 1, q1 is certainly 1. The outcomes are perfectly correlated \u2014 joint distribution is (1/2, 0, 0, 1/2) for (00,01,10,11).</p>\
                <p>Now measure both in the <strong>X</strong> basis {|+\u27e9, |\u2212\u27e9}. Because |\u03a6\u207a\u27e9 is also a superposition of |++\u27e9 and |\u2212\u2212\u27e9, the X-basis outcomes are also perfectly correlated. A classical mixture of |00\u27e9 and |11\u27e9 would NOT show X-basis correlations \u2014 this is the correlation Bell exploited.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83C\uDFAD EPR paradox and \u201cspooky action\u201d</h3>\
                <p>Einstein, Podolsky and Rosen (1935) argued that perfect correlations implied pre-existing \u201chidden variables\u201d \u2014 the particles carried their answers with them all along, and measurement just revealed them. If so, no instantaneous influence is needed; the apparent action-at-a-distance is an artefact of ignorance.</p>\
                <p>This view is intuitive and stayed plausible until 1964, when John Bell showed that <em>any</em> local hidden-variable theory must satisfy a numerical bound on certain correlations \u2014 and quantum mechanics predicts correlations that <em>violate</em> that bound.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDCC8 The CHSH game and Bell\u2019s inequality</h3>\
                <p>The CHSH form of Bell\u2019s inequality is the cleanest to state. Two parties (Alice, Bob) each receive a random bit <em>x, y \u2208 {0,1}</em> and produce outputs <em>a, b \u2208 {0,1}</em>. They win if <em>a \u2295 b = x \u00b7 y</em>.</p>\
                <p>Any classical (local hidden-variable) strategy wins with probability at most <strong>3/4</strong>. But sharing a Bell pair and measuring in cleverly chosen bases, Alice and Bob can win with probability <strong>cos\u00b2(\u03c0/8) \u2248 0.85</strong> \u2014 strictly above 0.75. <em>Aspect\u2019s experiments (1982 onward) and the 2015 loophole-free tests confirmed the quantum value, ruling out local hidden variables.</em></p>\
                <p>This is not a contest about \u201cwhich interpretation is prettier.\u201d Local hidden-variable theories are <strong>falsified</strong> as a class \u2014 quantum mechanics and experiment agree, classical locality does not.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\u26D4 Common misconception: entanglement does not allow faster-than-light signalling</h3>\
                <p>The perfect correlations might suggest you could use entanglement to send a message faster than light: measure q0 here, q1 there instantaneously collapses. But Alice cannot <em>choose</em> her outcome \u2014 she gets 0 or 1 with 50/50 probability. Average over many runs, Bob\u2019s marginal distribution is exactly 50/50 regardless of what Alice does. No information travels. This is the <strong>no-signalling theorem</strong>: entanglement + local operations cannot transmit information faster than light. The correlations only become visible when Alice and Bob compare notes over a classical channel \u2014 at or below light speed.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDE80 Why this matters</h3>\
                <p>Entanglement is the resource that powers teleportation, superdense coding, quantum error correction (L11), and the speedup in Shor\u2019s (L12) and Grover\u2019s (L8) algorithms. Without entanglement a quantum computer is just a (slow) classical computer. The Bell/CHSH result is also the bedrock of device-independent quantum cryptography and randomness certification.</p>\
            </div>\
        ',

        concepts: [
            "Quantum Entanglement",
            "Bell States",
            "Separability",
            "EPR Paradox",
            "Bell Inequalities / CHSH",
            "No-Signalling Theorem"
        ],

        quiz: {
            id: "entanglement_bell_quiz",
            title: "Entanglement & Bell States Quiz",
            passingScore: 80,
            timeLimit: 420,

            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Which of the following states is entangled (not separable)?",
                    options: [
                        { text: "\u00bd(|00\u27e9\u27e800| + |11\u27e9\u27e811|) \u2014 a 50/50 classical mixture of |00\u27e9 and |11\u27e9 (separable, not entangled)", isCorrect: false },
                        { text: "(|00\u27e9 + |11\u27e9) / \u221a2", isCorrect: true },
                        { text: "|+\u27e9 \u2297 |0\u27e9 = (|00\u27e9 + |10\u27e9) / \u221a2", isCorrect: false },
                        { text: "|1\u27e9 \u2297 |1\u27e9 = |11\u27e9", isCorrect: false }
                    ],
                    explanation: "(|00\u27e9+|11\u27e9)/\u221a2 cannot be factored as (a|0\u27e9+b|1\u27e9)\u2297(c|0\u27e9+d|1\u27e9) \u2014 solving gives a contradiction. The mixed state and the two product states are all separable.",
                    difficulty: 2,
                    concept: "Separability"
                }, 
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "Which circuit produces |\u03a6\u207a\u27e9 = (|00\u27e9+|11\u27e9)/\u221a2 from |00\u27e9?",
                    options: [
                        { text: "H on q0 then CNOT(q0\u2192q1)", isCorrect: true },
                        { text: "X on q0 then CNOT(q0\u2192q1)", isCorrect: false },
                        { text: "Z on q0 then CNOT(q1\u2192q0)", isCorrect: false },
                        { text: "Just a single H on each qubit", isCorrect: false }
                    ],
                    explanation: "H|0\u27e9 = |+\u27e9 gives (|00\u27e9+|10\u27e9)/\u221a2, then CNOT(q0\u2192q1) flips the second bit whenever q0=1, mapping |10\u27e9\u2192|11\u27e9. Result: (|00\u27e9+|11\u27e9)/\u221a2 = |\u03a6\u207a\u27e9.",
                    difficulty: 2,
                    concept: "Bell States"
                }, 
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "Measure both qubits of |\u03a6\u207a\u27e9 in the Z basis many times. What joint distribution do you observe?",
                    options: [
                        { text: "(1/4, 1/4, 1/4, 1/4) for 00,01,10,11", isCorrect: false },
                        { text: "(1/2, 0, 0, 1/2) for 00,01,10,11 \u2014 only 00 and 11 occur", isCorrect: true },
                        { text: "(0, 1/2, 1/2, 0) \u2014 only 01 and 10 occur", isCorrect: false },
                        { text: "Always 00", isCorrect: false }
                    ],
                    explanation: "Amplitudes of |00\u27e9 and |11\u27e9 are 1/\u221a2, of |01\u27e9 and |10\u27e9 are 0. Probabilities are |amp|\u00b2: P(00)=P(11)=1/2, P(01)=P(10)=0. The pair is perfectly correlated.",
                    difficulty: 2,
                    concept: "Bell States"
                }, 
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "In the CHSH game, what is the maximum classical (local hidden-variable) win probability, and what probability does quantum mechanics achieve with a Bell pair?",
                    options: [
                        { text: "Classical max 1/2; quantum 2/3", isCorrect: false },
                        { text: "Classical max 3/4; quantum cos\u00b2(\u03c0/8) \u2248 0.85", isCorrect: true },
                        { text: "Classical max 5/6; quantum 1", isCorrect: false },
                        { text: "Both classical and quantum are bounded by 1/2", isCorrect: false }
                    ],
                    explanation: "Bell\u2019s theorem / CHSH: any local hidden-variable strategy wins \u2264 3/4 of the time; sharing a Bell pair and choosing measurement bases optimally wins cos\u00b2(\u03c0/8) \u2248 0.85. Aspect\u2019s experiments and the 2015 loophole-free tests confirmed the quantum value.",
                    difficulty: 3,
                    concept: "Bell Inequalities / CHSH"
                }, 
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "Why can\u2019t entanglement be used to send a message faster than light?",
                    options: [
                        { text: "It can \u2014 this is the basis of quantum teleportation", isCorrect: false },
                        { text: "Alice cannot choose her measurement outcome, so Bob\u2019s marginal distribution is unchanged by anything Alice does \u2014 no information travels (no-signalling theorem)", isCorrect: true },
                        { text: "Entangled states decay too fast over long distances", isCorrect: false },
                        { text: "Light is faster than the collapse propagates", isCorrect: false }
                    ],
                    explanation: "The no-signalling theorem: Alice\u2019s outcomes are random (50/50), so Bob\u2019s reduced state is exactly maximally mixed regardless of Alice\u2019s choice. Correlations only become visible when Alice and Bob compare notes over a classical (light-speed) channel.",
                    difficulty: 3,
                    concept: "No-Signalling Theorem"
                }, 
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "What was Einstein\u2019s objection ( jointly with Podolsky and Rosen) to entanglement, and what resolved it?",
                    options: [
                        { text: "EPR accepted the perfect correlations but argued quantum mechanics was incomplete \u2014 local hidden variables must exist", isCorrect: true },
                        { text: "EPR argued entanglement was too powerful; resolved by no-cloning", isCorrect: false },
                        { text: "EPR argued Bell states violate unitarity; resolved by the no-signalling theorem", isCorrect: false },
                        { text: "EPR argued entanglement enables FTL signalling; resolved by Aspect\u2019s 2015 experiment", isCorrect: false }
                    ],
                    explanation: "EPR (1935) argued perfect correlations implied local hidden variables; if so QM was incomplete. Bell (1964) derived an inequality any local hidden-variable theory must obey; QM violates it. Aspect (1982) and the 2015 loophole-free tests confirmed the violation \u2014 falsifying local hidden variables as a class.",
                    difficulty: 3,
                    concept: "EPR Paradox"
                }, 
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Which states are maximally entangled Bell states (select all that apply)?",
                    options: [
                        { text: "(|00\u27e9+|11\u27e9)/\u221a2", isCorrect: true },
                        { text: "(|00\u27e9-|11\u27e9)/\u221a2", isCorrect: true },
                        { text: "|00\u27e9 (product state)", isCorrect: false },
                        { text: "(|00\u27e9+|01\u27e9)/\u221a2 (product state)", isCorrect: false }
                    ],
                    explanation: "The first two are Bell states with Schmidt rank 2 and maximal CHSH violation. The last two factorise so they are product states with zero entanglement.",
                    difficulty: 3,
                    concept: "Bell States"
                }, 
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange the EPR to Bell logic chain in causal order:",
                    options: [
                        { text: "Loophole-free Bell tests violate the inequality", order: 2 },
                        { text: "EPR argue perfect correlations need local hidden variables", order: 0 },
                        { text: "Bell derives an inequality all local theories must obey", order: 1 }
                    ],
                    explanation: "EPR (1935) pose the challenge, Bell (1964) makes it testable, loophole-free tests (2015) falsify local hidden variables.",
                    difficulty: 3,
                    concept: "Bell Inequalities / CHSH"
                }, 
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Alice and Bob share |Φ+⟩. Alice measures in Z and gets 0. What does Bob observe, and can Alice use this to signal?",
                    options: [
                        { text: "Bob gets 0 with certainty, but Alice cannot choose her outcome so no message travels", isCorrect: true },
                        { text: "Bob gets 0 or 1 randomly; Alice can force 0 by measuring harder", isCorrect: false },
                        { text: "Bob instantly receives one classical bit chosen by Alice", isCorrect: false },
                        { text: "Bob sees nothing until Alice phones him", isCorrect: false }
                    ],
                    explanation: "Correlations are perfect but outcomes random. No-signalling: Bob marginal is maximally mixed regardless of Alice basis/choice.",
                    difficulty: 3,
                    concept: "No-Signalling Theorem"
                }, 
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Which CHSH value falsifies local hidden variables?",
                    options: [
                        { text: "S ≤ 2 classical; QM reaches 2√2 ≈ 2.83 with a Bell pair", isCorrect: true },
                        { text: "S ≤ 1 classical; QM reaches 1.5", isCorrect: false },
                        { text: "S ≤ 3 classical; QM reaches 3", isCorrect: false },
                        { text: "Any S > 0 falsifies locality", isCorrect: false }
                    ],
                    explanation: "CHSH: local theories obey |S|≤2. QM violates up to 2√2 (Tsirelson bound). Loophole-free tests observed S≈2.4+, ruling out local hidden variables.",
                    difficulty: 4,
                    concept: "Bell Inequalities / CHSH"
                }
            ]
        },

        animation: {
            type: "gate-simulator",
            title: "Bell State Builder",
            description: "Build each of the four Bell states and measure correlations in Z and X bases.",
            controls: ["selectState", "applyGates", "measure", "showCorrelations"]
        }
    });

    // =========================================================================
    // LESSON 8: QUANTUM ALGORITHMS I (Advanced / Level 3)
    // =========================================================================
    CourseRegistry.registerLesson('advanced', {
        id: "quantum_algorithms_1",
        title: "Quantum Algorithms I",
        subtitle: "Deutsch-Jozsa and Grover \u2014 oracles, interference, and the first provable speedups",
        level: "advanced",
        number: 8,
        estimatedTime: 60,
        difficulty: 4,
        prerequisites: ["entanglement_bell"],
        unlocked: false,

        content: '\
            <div class="lesson-section">\
                <h3>\uD83D\uDD11 What you\u2019ll build in this lesson</h3>\
                <p>You\u2019ll understand why quantum speedups come from <strong>interference</strong> (not \u201cchecking all answers at once\u201d), trace the Deutsch-Jozsa algorithm end-to-end, and see how Grover\u2019s search amplifies the right answer via the oracle-plus-diffusion pair you\u2019ll see implemented in Cirq (L10). This is the bridge from \u201ccircuit literacy\u201d (L6) to \u201cactual algorithm design.\u201d</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\u26D4 Common misconception: quantum computers do not \u201ctry all answers at once\u201d</h3>\
                <p>Superposition means the state encodes many computational paths simultaneously, but when you measure you only see one outcome \u2014 you cannot read off \u201call the answers.\u201d A naive quantum search that just prepares a uniform superposition and measures gives a uniformly random answer (probability 1/N each) \u2014 no better than random guessing.</p>\
                <p>The art of quantum algorithms is to arrange <strong>interference</strong> so that wrong answers cancel (destructive interference) and the right answer adds up (constructive interference). <em>That</em>, not superposition alone, is the source of every quantum speedup.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83C\uDFAE Oracles: the interface to the problem</h3>\
                <p>Most quantum-query algorithms access the input only through a black-box unitary <em>U_f</em> called an <strong>oracle</strong>. For a function <em>f : {0,1}^n \u2192 {0,1}</em>, the standard phase oracle is</p>\
                <div class="math-display">\
                    <p>U_f |x\u27e9 = (\u22121)^f(x) |x\u27e9</p>\
                </div>\
                <p>It flips the phase of |x\u27e9 exactly when f(x)=1. We count queries to U_f as the cost; the rest of the circuit is free. This abstraction lets us compare quantum and classical query complexity cleanly.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83E\uDDE9 Deutsch-Jozsa: the first quantum speedup</h3>\
                <p>Promise: f : {0,1}^n \u2192 {0,1} is either <strong>constant</strong> (same output for all inputs) or <strong>balanced</strong> (0 on exactly half the inputs, 1 on the other half). Distinguish the two with as few queries as possible.</p>\
                <ul>\
                    <li><strong>Classical deterministic:</strong> worst case 2^(n\u22121)+1 queries.</li>\
                    <li><strong>Classical randomized:</strong> O(1) queries with bounded error, but never certain.</li>\
                    <li><strong>Deutsch-Jozsa (quantum):</strong> exactly <strong>1 query</strong>, zero error.</li>\
                </ul>\
                <p>The circuit (for n input qubits + 1 ancilla in |\u2212\u27e9): apply H to all, call U_f, apply H to the input register, measure. Algebraically the amplitude of |0\u27e9^{\u2297n} is (1/2^n) \u03a3_x (\u22121)^f(x). If f is constant this is \u00b11; if balanced it is 0. So measuring all-zeros means \u201cconstant\u201d, anything else means \u201cbalanced\u201d \u2014 in one query.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83E\uDC80 Worked example: Deutsch-Jozsa on one bit (the Deutsch algorithm)</h3>\
                <p>For n=1, start: |0\u27e9|1\u27e9. Apply H\u2297H: (|0\u27e9+|1\u27e9)/\u221a2 \u2297 (|0\u27e9\u2212|1\u27e9)/\u221a2. Call U_f (phase-kickback form): \u2192 (\u00b1|0\u27e9 \u00b1 |1\u27e9)/\u221a2 \u2297 (|0\u27e9\u2212|1\u27e9)/\u221a2, where the top signs are (\u22121)^f(0) and (\u22121)^f(1). Apply H to q0: \u2192 [(\u22121)^f(0)+( \u22121)^f(1)]/2 |0\u27e9 + [\u2026] |1\u27e9.</p>\
                <p>If f is constant (f(0)=f(1)): the |0\u27e9 amplitude is \u00b11, |1\u27e9 amplitude 0 \u2192 measure 0. If balanced (f(0)\u2260f(1)): amplitude of |0\u27e9 is 0 \u2192 measure 1. One query, deterministic answer.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDD0D Grover\u2019s algorithm: quadratic search speedup</h3>\
                <p>Search an unsorted list of N = 2^n items for one of M \u201cmarked\u201d entries. Classically this needs \u03a9(N/M) queries (you might get lucky once, but worst-case you check almost everything). Grover does it in <strong>O(\u221a(N/M))</strong> queries \u2014 a <em>provable, optimal</em> quadratic speedup.</p>\
                <p>The algorithm is two operators applied repeatedly:</p>\
                <ol>\
                    <li><strong>Oracle</strong> O_f: flip the phase of every marked item: O_f |x\u27e9 = (\u22121)^f(x) |x\u27e9.</li>\
                    <li><strong>Diffusion</strong> D = 2|s\u27e9\u27e8s| \u2212 I, where |s\u27e9 = (1/\u221aN)\u03a3_x|x\u27e9 is the uniform superposition. This \u201cinverts about the mean\u201d, amplifying the marked amplitude.</li>\
                </ol>\
                <p>Each (Oracle \u00b7 Diffusion) pair rotates the state vector by 2\u03b8 towards the marked subspace, with sin\u00b2(\u03b8) = M/N. After <em>r = \u230a(\u03c0/4)\u221a(N/M)\u230b</em> iterations the marked amplitude is close to 1. Measure \u2192 marked item with high probability.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDD03 The diffusion operator, demystified</h3>\
                <p>The diffusion operator D = 2|s\u27e9\u27e8s| \u2212 I is reflection about |s\u27e9. Concretely, in the computational basis it equals H^{\u2297n} \u00b7 (2|0\u27e9^{\u2297n}\u27e80|^{\u2297n} \u2212 I) \u00b7 H^{\u2297n}, and the middle reflection can be built as X^{\u2297n} \u00b7 (multi-controlled-Z) \u00b7 X^{\u2297n}. For n=2 this is exactly the H-H \u00b7 X-X \u00b7 CZ \u00b7 X-X \u00b7 H-H pattern you\u2019ll see in the Cirq lesson\u2019s Grover example (L10).</p>\
                <p>Each iteration: oracle marks the target, diffusion \u201cboosts the marked amplitude by reflecting the state back toward the target.\u201d After ~(\u03c0/4) \u00b7 \u221aN steps, the rotation overshoots \u2014 more iterations make the success probability <em>oscillate</em>. So Grover is <em>not</em> \u201cmore iterations = better.\u201d You must stop near \u221aN iterations.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\u26D4 Common misconception: Grover searches \u201call items at once\u201d</h3>\
                <p>It does not. A superposition over all |x\u27e9 with a single oracle query gives each marked amplitude 1/\u221aN \u2014 measurement picks a random item, marked with probability M/N. Useless for large N. Grover\u2019s repeated oracle+diffusion rotates the state so the marked amplitude grows from 1/\u221aN to \u2248 1. The oracle is queried <em>multiple</em> times, just \u221aN of them \u2014 not once, and not N times.</p>\
            </div>\
            \
            <div class="lesson-section">\
                <h3>\uD83D\uDE80 Why this matters</h3>\
                <p>Deutsch-Jozsa is the cleanest \u201c1 query vs exponentially many\u201d separation \u2014 it teaches the interference idea with no complications. Grover is the prototypical algorithm with a <em>provable, optimal</em> speedup, and it generalises to amplitude amplification: any classical randomised search that succeeds with probability p can be boosted to \u03a9(1) using Grover-like iterations in O(1/\u221ap) calls. Most quantum algorithms built today (QAOA, VQE, quantum-walk search) are descendants.</p>\
            </div>\
        ',

        concepts: [
            "Quantum Interference",
            "Query Complexity",
            "Oracles",
            "Deutsch-Jozsa Algorithm",
            "Grover's Algorithm",
            "Amplitude Amplification"
        ],

        quiz: {
            id: "quantum_algorithms_1_quiz",
            title: "Quantum Algorithms I Quiz",
            passingScore: 80,
            timeLimit: 480,

            questions: [
                {
                    id: "q1",
                    type: "multiple-choice",
                    question: "Why does simply preparing a uniform superposition over all answers and measuring NOT solve search?",
                    options: [
                        { text: "It does solve search \u2014 this is the basis of Grover\u2019s algorithm", isCorrect: false },
                        { text: "Each outcome has probability 1/N, so you\u2019d just pick a random item; no speedup without interference", isCorrect: true },
                        { text: "Superpositions cannot represent more than one state at a time", isCorrect: false },
                        { text: "Measurement always collapses to |0\u27e9", isCorrect: false }
                    ],
                    explanation: "Superposition alone is useless: measuring a uniform superposition gives a uniformly random index, marked with probability M/N. The speedup comes from interference (oracle + diffusion), not from superposition by itself.",
                    difficulty: 2,
                    concept: "Quantum Interference"
                }, 
                {
                    id: "q2",
                    type: "multiple-choice",
                    question: "In the standard phase-oracle convention, what does U_f do to |x\u27e9?",
                    options: [
                        { text: "It copies f(x) into an extra register", isCorrect: false },
                        { text: "It multiplies |x\u27e9 by (\u22121)^f(x) \u2014 flips the phase if f(x) = 1", isCorrect: true },
                        { text: "It applies a Hadamard to |x\u27e9", isCorrect: false },
                        { text: "It measures |x\u27e9 in the computational basis", isCorrect: false }
                    ],
                    explanation: "The phase oracle encodes f by phase: U_f |x\u27e9 = (\u22121)^f(x)|x\u27e9. It marks \u2018yes\u2019 inputs with a phase flip, leaving \u2018no\u2019 inputs unchanged. Note: oracle queries are the only thing we count as cost; the rest of the circuit is free.",
                    difficulty: 1,
                    concept: "Oracles"
                }, 
                {
                    id: "q3",
                    type: "multiple-choice",
                    question: "Deutsch-Jozsa distinguishes a constant from a balanced Boolean function. Roughly how many oracle queries does each approach need?",
                    options: [
                        { text: "Classical deterministic: 2^n \u2212 1; Quantum: n", isCorrect: false },
                        { text: "Classical deterministic (worst case): 2^(n\u22121) + 1; Quantum: 1", isCorrect: true },
                        { text: "Classical: \u221aN; Quantum: \u221aN", isCorrect: false },
                        { text: "Both need 2^n queries", isCorrect: false }
                    ],
                    explanation: "Deterministic classical worst case must keep querying until it sees a mismatch or exhausts half the inputs: 2^(n\u22121)+1. Deutsch-Jozsa answers with exactly 1 query and 0 error, exploiting interference via Hadamards-on-both-sides of the oracle.",
                    difficulty: 2,
                    concept: "Deutsch-Jozsa Algorithm"
                }, 
                {
                    id: "q4",
                    type: "multiple-choice",
                    question: "Grover\u2019s algorithm searches an unsorted list of N items. Roughly how many oracle queries does it need, and what is the classical lower bound?",
                    options: [
                        { text: "Grover O(\u221aN); classical \u03a9(N) \u2014 a quadratic speedup", isCorrect: true },
                        { text: "Grover O(log N); classical \u03a9(N) \u2014 an exponential speedup", isCorrect: false },
                        { text: "Grover O(1); classical \u03a9(N) \u2014 a constant-time search", isCorrect: false },
                        { text: "Grover O(N); classical \u03a9(N) \u2014 no speedup", isCorrect: false }
                    ],
                    explanation: "Grover finds a marked item in O(\u221a(N/M)) queries (M = number of marked items); for M=1 that is O(\u221aN). The classical worst case is \u03a9(N) queries. The quadratic speedup is provably optimal for unstructured search \u2014 no quantum algorithm can do better in the query model.",
                    difficulty: 2,
                    concept: "Grover's Algorithm"
                }, 
                {
                    id: "q5",
                    type: "multiple-choice",
                    question: "What happens if you run MORE Grover iterations than the optimal \u2248\u03c0/4 \u00b7 \u221aN count?",
                    options: [
                        { text: "The success probability keeps increasing toward 1", isCorrect: false },
                        { text: "The success probability oscillates \u2014 oversampling rotates the state past the target and reduces the win probability", isCorrect: true },
                        { text: "The algorithm becomes exponential", isCorrect: false },
                        { text: "Nothing \u2014 extra iterations are free", isCorrect: false }
                    ],
                    explanation: "Each Oracle\u00b7Diffusion iteration rotates the state by a fixed angle 2\u03b8 towards the marked subspace. Past \u2248(\u03c0/4)\u221aN iterations the rotation overshoots the target and the marked amplitude starts decreasing. The success probability is periodic in the iteration count \u2014 stop near the optimum.",
                    difficulty: 3,
                    concept: "Amplitude Amplification"
                }, 
                {
                    id: "q6",
                    type: "multiple-choice",
                    question: "The Grover diffusion operator D = 2|s\u27e9\u27e8s| \u2212 I is reflection about the uniform superposition |s\u27e9. Why is this the right operator to pair with the oracle?",
                    options: [
                        { text: "Because the oracle alone already solves search, diffusion just cleans up noise", isCorrect: false },
                        { text: "Oracle = reflection about the marked subspace; Diffusion = reflection about |s\u27e9. Two reflections compose to a rotation that sweeps the state from |s\u27e9 toward the marked subspace", isCorrect: true },
                        { text: "Because D is a single-qubit gate and so cheaper than the oracle", isCorrect: false },
                        { text: "D cancels the oracle, leaving the state unchanged \u2014 it\u2019s needed only to satisfy unitarity", isCorrect: false }
                    ],
                    explanation: "Geometrically: O_f reflects the state about the marked subspace, D reflects it about |s\u27e9. Two reflections in a 2D plane compose to a rotation by twice the angle between the subspaces. Repeating iteratively sweeps the state from |s\u27e9 toward the marked subspace. This is the cleanest way to see why Grover works and is optimal.",
                    difficulty: 3,
                    concept: "Amplitude Amplification"
                }, 
                {
                    id: "q7",
                    type: "multi-select",
                    question: "Select all TRUE statements about Grover vs classical search (select all that apply):",
                    options: [
                        { text: "Grover needs O(\u221a(N/M)) oracle queries vs \u03a9(N/M) classical", isCorrect: true },
                        { text: "Grover's speedup is provably optimal for unstructured search", isCorrect: true },
                        { text: "Grover checks all N items in one query and reads out the answer", isCorrect: false },
                        { text: "Grover gives exponential speedup O(log N) for unstructured search", isCorrect: false }
                    ],
                    explanation: "First two are the honest claims: quadratic, optimal. The last two are the classic misconceptions — superposition alone gives random sampling, and unstructured search has no exponential quantum speedup.",
                    difficulty: 3,
                    concept: "Grover's Algorithm"
                }, 
                {
                    id: "q8",
                    type: "ordering",
                    question: "Arrange one Grover iteration plus readout in order:",
                    options: [
                        { text: "Measure in computational basis", order: 2 },
                        { text: "Apply phase oracle O_f (flip marked phase)", order: 0 },
                        { text: "Apply diffusion D = 2|s\u27e9\u27e8s|-I (invert about mean)", order: 1 }
                    ],
                    explanation: "Oracle marks, diffusion amplifies, measurement reads. Swapping oracle/diffusion still rotates but the standard presentation is oracle-first; measuring before diffusion yields a random guess.",
                    difficulty: 2,
                    concept: "Grover's Algorithm"
                }, 
                {
                    id: "q9",
                    type: "multiple-choice",
                    question: "Deutsch-Jozsa uses 1 query while deterministic classical needs 2^(n-1)+1. What complexity classes does this separate?",
                    options: [
                        { text: "It proves BQP ≠ P", isCorrect: false },
                        { text: "It separates exact quantum query complexity from deterministic classical query complexity on a promise problem — not a BQP vs P proof", isCorrect: true },
                        { text: "It proves P = NP", isCorrect: false },
                        { text: "It shows randomized classical needs exponential queries too", isCorrect: false }
                    ],
                    explanation: "DJ is an oracle separation for exact query complexity on a promise (constant vs balanced). Randomized classical does it in O(1) with bounded error, and it says nothing about BQP vs P in the non-oracle world.",
                    difficulty: 4,
                    concept: "Query Complexity"
                }, 
                {
                    id: "q10",
                    type: "multiple-choice",
                    question: "Classical randomized search succeeds with probability p per trial. How many Grover-like amplitude-amplification rounds boost it to Ω(1)?",
                    options: [
                        { text: "O(1/p) — same as classical repetition", isCorrect: false },
                        { text: "O(1/√p) — quadratic boost, the generalization behind QAOA/VQE speedups", isCorrect: true },
                        { text: "O(log 1/p) — exponential boost", isCorrect: false },
                        { text: "O(1) — one round always suffices", isCorrect: false }
                    ],
                    explanation: "Amplitude amplification is Grover generalized: O(1/√p) oracle calls vs O(1/p) classical repetitions. This is why L12/L26 cite it as the template for quantum-enhanced optimization and ML subroutines.",
                    difficulty: 4,
                    concept: "Amplitude Amplification"
                }
            ]
        },

        animation: {
            type: "gate-simulator",
            title: "Grover Step Visualizer",
            description: "Watch each Oracle + Diffusion iteration rotate the state vector toward the marked item.",
            controls: ["initUniform", "applyOracle", "applyDiffusion", "measure"]
        }
    });

    // =========================================================================
    // L9 (practical_qiskit) prerequisite is updated in practical-examples.js
    // itself (source of truth), where the lesson is defined, rather than here,
    // because practical-examples.js loads AFTER this file and would otherwise
    // overwrite any change. The new prereq is ["quantum_circuits"], enforcing
    // the roadmap's "Prereq soundness" metric: no Hands-on Qiskit without the
    // circuit-composition lesson.
    // =========================================================================

    // =========================================================================
    // Run the validator once everyone (course-data + this file) has registered.
    // genai-extensions.js and practical-examples.js run AFTER this file and
    // mutate COURSE_DATA further; main.js re-validates at the end of its init
    // by calling window.validateCurriculum(COURSE_DATA) again to catch them too.
    // =========================================================================
    console.log('\u2705 Core curriculum registered: L5 Multi-Qubit Gates, L6 Quantum Circuits, L7 Entanglement, L8 Quantum Algorithms I.');

})();