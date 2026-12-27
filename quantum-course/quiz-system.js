// Quantum Computing Quiz System
// Adaptive learning with reinforcement for weak areas

class QuizSystem {
    constructor() {
        this.currentQuiz = null;
        this.currentQuestionIndex = 0;
        this.userAnswers = [];
        this.quizContainer = null;
        this.score = 0;
        this.completed = false;
        this.timer = null;
        this.timeRemaining = 0;
        this.timeLimit = 0;
        this.startTime = 0;
        
        this.weakConcepts = [];
        this.masteredConcepts = [];
        this.conceptStats = {};
        this.levelStats = {};
        this._pendingCircuit = null;
        this._circuitTargetQubit = 0;
        
        // Phase 4 additions:
        // - subsetQuestionCount: how many questions to draw from a pool per attempt
        // - requizMode: when true, only questions whose concept is in selectedConcepts are used
        // - selectedConcepts: array of concept names to filter by in re-quiz mode (null = all)
        this.subsetQuestionCount = 6;
        this.requizMode = false;
        this.selectedConcepts = null;
        
        this.init();
    }
    
    init() {
        this.quizContainer = document.getElementById('quizContainer');
        if (this.quizContainer) {
            this.quizContainer.innerHTML = '<p style="color: var(--text-secondary);">Select a lesson to begin a quiz...</p>';
        }
    }
    
    startQuiz(quizData, options) {
        this.stopTimer();

        // ---- Phase 4: question pool + subsetting + re-quiz mode ----
        // options: { concepts: [..], subsetSize: N, requiz: bool }
        // - Pool: quizData.questions may contain >=10 questions. We sample
        //   `subsetSize` (default 6) per attempt so re-takes test different
        //   facets. With <10 questions in the pool, we just use them all
        //   (works for every existing 5-6 question quiz without change).
        // - Re-quiz mode: filter the pool to only questions whose `concept`
        //   is in options.concepts before sampling.
        // - We never mutate the original quizData.questions array; we make
        //   a sampled copy on `this.currentQuiz` so the source of truth
        //   (in course-data.js etc.) is untouched for the next attempt.
        var opts = options || {};
        var requiz = !!opts.requiz;
        var selectedConcepts = opts.concepts || null;
        var subsetSize = opts.subsetSize
            || (quizData._placement ? (quizData.questions || []).length : 0)
            || this.subsetQuestionCount || 6;

        // Save the original (full-pool) quizData so a later re-quiz of weak
        // areas can re-sample from the FULL pool, not from the subset we are
        // about to lock into `this.currentQuiz`.
        this.requizSource = quizData;

        var pool = (quizData.questions || []).slice();
        if (requiz && selectedConcepts) {
            pool = pool.filter(function (q) {
                return q.concept && selectedConcepts.indexOf(q.concept) > -1;
            });
        }
        // Shuffle (Fisher-Yates) then take the first `subsetSize`.
        // Phase 4: difficulty-weighted selection + option-order shuffling via
        // StudyTools (pure, unit-tested in tests/study-tools.test.js).
        var rng = (typeof opts.rng === 'function') ? opts.rng : Math.random;
        var ST = (typeof window !== 'undefined' && window.StudyTools) ? window.StudyTools : null;
        var sampled;
        if (ST && typeof ST.selectQuestions === 'function') {
            sampled = ST.selectQuestions(pool, subsetSize, rng);
        } else {
            for (var i = pool.length - 1; i > 0; i--) {
                var j = Math.floor(rng() * (i + 1));
                var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
            }
            sampled = pool.length > subsetSize ? pool.slice(0, subsetSize) : pool;
        }
        // Option-order shuffling (MC / code-reading / multi-select); ordering
        // questions keep their authored order. `shuffle:false` disables it.
        if (opts.shuffle !== false && ST && typeof ST.shuffleQuestionOptions === 'function') {
            var shuffleRng = (typeof opts.rng === 'function') ? opts.rng : Math.random;
            sampled = sampled.map(function (q) { return ST.shuffleQuestionOptions(q, shuffleRng); });
        }

        // Build a quiz-shaped object with the sampled questions so the
        // rest of the renderer doesn't need to know about pools.
        // Preserve the _lessonId / _levelKey stamps set by course.startQuiz
        // so updateCourseStats can call markLessonComplete(lessonId, ...)
        // when the quiz is passed.
        this.currentQuiz = {
            id: quizData.id,
            title: quizData.title + (requiz && selectedConcepts ? ' (re-quiz: ' + selectedConcepts.length + ' concept' + (selectedConcepts.length === 1 ? '' : 's') + ')' : ''),
            passingScore: quizData.passingScore || 70,
            timeLimit: quizData.timeLimit || 0,
            questions: sampled,
            _lessonId: quizData._lessonId || null,
            _levelKey: quizData._levelKey || null,
            _placement: !!(opts.placement || quizData._placement)
        };

        this.requizMode = requiz;
        this.selectedConcepts = selectedConcepts;
        this.currentQuestionIndex = 0;
        this.userAnswers = [];
        this.score = 0;
        this.completed = false;
        this.weakConcepts = [];
        this.masteredConcepts = [];
        // Phase 4: clear per-concept / per-level stats from any prior attempt
        // so the results screen only reflects the current attempt's weak areas.
        this.conceptStats = {};
        this.levelStats = {};
        // Clear any in-progress pending multi-select / ordering / circuit state.
        this._pendingMultiSelect = null;
        this._pendingOrder = null;
        this._pendingCircuit = null;
        this._circuitTargetQubit = 0;
        
        this.timeLimit = this.currentQuiz.timeLimit || 0;
        this.timeRemaining = this.timeLimit;
        
        if (this.timeLimit > 0) {
            this.startTimer();
        }
        
        this.renderQuestion();
    }
    
    startTimer() {
        this.stopTimer();
        this.startTime = Date.now();
        
        this.timer = setInterval(() => {
            this.timeRemaining = Math.max(0, this.timeLimit - (Date.now() - this.startTime) / 1000);
            this.updateTimerDisplay();
            
            if (this.timeRemaining <= 0) {
                this.endQuiz();
            }
        }, 1000);
    }
    
    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }
    
    updateTimerDisplay() {
        if (!this.currentQuiz) return;
        
        const timerEl = document.getElementById('quizTimer');
        if (timerEl) {
            const minutes = Math.floor(this.timeRemaining / 60);
            const seconds = Math.floor(this.timeRemaining % 60);
            timerEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
        }
    }
    
    renderQuestion() {
        if (!this.currentQuiz || !this.quizContainer) return;

        const question = this.currentQuiz.questions[this.currentQuestionIndex];
        const totalQuestions = this.currentQuiz.questions.length;
        const progress = ((this.currentQuestionIndex) / totalQuestions * 100).toFixed(0);
        var qType = question.type || 'multiple-choice';
        // Unknown/misspelled types fall back to the multiple-choice renderer
        // (the validator also flags unknown types as errors).
        var KNOWN_Q_TYPES = ['multiple-choice', 'multi-select', 'ordering', 'code-reading', 'circuit-construction'];
        if (KNOWN_Q_TYPES.indexOf(qType) === -1) qType = 'multiple-choice';
        var focusSpec = this._captureQuizFocus();
        var self = this;
        // A11y: maps each option to its correct aria role + checked state so
        // screen readers + keyboard users can navigate the question. Multiple-
        // choice + code-reading present a single-selection pattern -> radio;
        // multi-select is genuinely multi -> checkbox; ordering items are
        // chosen/un-chosen checkboxes with a numbered position in the label.
        function optionRole(t) { return (t === 'multi-select' || t === 'ordering') ? 'checkbox' : 'radio'; }
        function optionAriaChecked(t, isSelected) { return isSelected ? 'true' : 'false'; }
        var letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
        function esc(s) {
            return String(s).replace(/[&<>"']/g, function (c) {
                return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
            });
        }

        // ---- header + question text (shared across all types) ----
        var html = `
            <div class="quiz-header">
                <div class="quiz-title">${this.currentQuiz.title}</div>
                <div style="display: flex; justify-content: space-between; margin-top: 0.5rem;">
                    <span style="color: var(--text-secondary);">Question ${this.currentQuestionIndex + 1} of ${totalQuestions}${qType !== 'multiple-choice' ? ' (' + qType + ')' : ''}</span>
                    ${this.timeLimit > 0 ? '<span id="quizTimer" role="timer" aria-live="off" style="color: var(--quantum-orange);">' + this.formatTime(this.timeRemaining) + '</span>' : ''}
                </div>
                <div class="progress-bar" style="margin-top: 0.5rem; height: 6px;">
                    <div class="progress-fill" style="width: ${progress}%;"></div>
                </div>
            </div>

            <div class="quiz-question">${question.question}</div>
        `;

        // ---- option area: dispatch by question type ----
        if (qType === 'multi-select') {
            // userAnswers[i] is an array of selected indices; correct iff set
            // matches the set of options with isCorrect === true.
            var ans = this.userAnswers[this.currentQuestionIndex];
            var answered = Array.isArray(ans);
            var selectedSet = answered ? ans.slice() : (this._pendingMultiSelect || []);
            html += '<div class="quiz-options">';
            question.options.forEach(function (opt, idx) {
                var letter = letters[idx] || String(idx);
                var isSelected = selectedSet.indexOf(idx) > -1;
                var isCorrectOpt = answered && opt.isCorrect;
                var isWrongSel = answered && isSelected && !opt.isCorrect;
                var isMissing = answered && !isSelected && opt.isCorrect;
                var classes = 'quiz-option';
                if (isSelected) classes += ' selected';
                if (isCorrectOpt) classes += ' correct';
                if (isWrongSel || isMissing) classes += ' incorrect';
                html += '<div class="' + classes + '" data-index="' + idx + '" data-question="' + self.currentQuestionIndex + '"'
                    + ' role="checkbox" tabindex="0" aria-checked="' + optionAriaChecked('multi-select', isSelected) + '"'
                    + ' aria-label="Option ' + letter + ': ' + esc(opt.text) + '">'
                    + '<span class="option-letter">' + letter + '</span>'
                    + '<span>' + opt.text + '</span>'
                    + (isSelected ? ' <span style="color: var(--quantum-green);">\u2713</span>' : '')
                    + '</div>';
            });
            html += '</div>';
            if (answered) {
                html += '<div class="quiz-feedback show" role="status" aria-live="polite"><p><strong>' + (this._isMultiSelectCorrect(question, ans) ? '\u2713 Correct!' : '\u2717 Incorrect') + '</strong></p><p>' + (question.explanation || '') + '</p></div>';
            } else {
                var msDisabled = selectedSet.length === 0 ? ' disabled' : '';
                html += '<div style="margin-top: 0.75rem; color: var(--text-muted); font-size: 0.85rem;">Select all that apply, then click Submit.</div>'
                    + '<button class="btn-quiz primary" id="msSubmit" style="margin-top: 0.5rem;"' + msDisabled + '>Submit answer</button>';
            }
        } else if (qType === 'ordering') {
            // userAnswers[i] is an array of indices in the user-chosen order;
            // correct iff the chosen order matches question.options[i].order
            // (ascending). Partial credit = fraction of correct positions.
            var oAns = this.userAnswers[this.currentQuestionIndex];
            var oAnswered = Array.isArray(oAns);
            var chosenOrder = oAnswered ? oAns.slice() : (this._pendingOrder || []);
            html += '<div class="quiz-options">';
            var remaining = [];
            for (var k = 0; k < question.options.length; k++) {
                if (chosenOrder.indexOf(k) === -1) remaining.push(k);
            }
            if (remaining.length > 0 && !oAnswered) {
                html += '<div style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 0.4rem;">Click items in the correct order:</div>';
                remaining.forEach(function (idx) {
                    html += '<div class="quiz-option" data-index="' + idx + '" data-question="' + self.currentQuestionIndex + '"'
                        + ' role="checkbox" tabindex="0" aria-checked="false"'
                        + ' aria-label="' + esc(question.options[idx].text) + '">'
                        + '<span>' + question.options[idx].text + '</span></div>';
                });
            }
            if (chosenOrder.length > 0) {
                html += '<div style="color: var(--text-muted); font-size: 0.85rem; margin: 0.75rem 0 0.4rem;">Your order:</div>';
                chosenOrder.forEach(function (idx, slot) {
                    var correctPos = question.options[idx].order === slot;
                    var classes = 'quiz-option' + (oAnswered ? (correctPos ? ' correct' : ' incorrect') : ' selected');
                    html += '<div class="' + classes + '" data-index="' + idx + '" data-question="' + self.currentQuestionIndex + '"'
                        + ' role="checkbox" tabindex="0" aria-checked="true"'
                        + ' aria-label="Position ' + (slot + 1) + ': ' + esc(question.options[idx].text) + (oAnswered ? '' : ' (press Enter to remove)') + '">'
                        + '<span class="option-letter">' + (slot + 1) + '.</span><span>' + question.options[idx].text + '</span>'
                        + (oAnswered ? (correctPos ? ' <span style="color: var(--quantum-green);">\u2713</span>' : ' <span style="color: var(--quantum-red);">\u2717</span>') : ' <span style="color: var(--text-muted); font-size: 0.8rem;">[click to remove]</span>')
                        + '</div>';
                });
            }
            html += '</div>';
            if (oAnswered) {
                var orderResult = (typeof window !== 'undefined' && window.StudyTools && window.StudyTools.gradeOrdering)
                    ? window.StudyTools.gradeOrdering(question, oAns) : null;
                var orderCorrect = orderResult ? orderResult.correct : this._isOrderingCorrect(question, oAns);
                var partialText = (orderResult && !orderCorrect)
                    ? ' <span style="color: var(--text-secondary);">(' + Math.round(orderResult.credit * 100) + '% partial credit)</span>'
                    : '';
                html += '<div class="quiz-feedback show" role="status" aria-live="polite"><p><strong>' + (orderCorrect ? '\u2713 Correct!' : '\u2717 Incorrect' + partialText) + '</strong></p><p>' + (question.explanation || '') + '</p></div>';
            } else {
                var allPlaced = chosenOrder.length === question.options.length;
                html += '<div style="margin-top: 0.5rem; color: var(--text-muted); font-size: 0.85rem;">'
                    + (allPlaced ? 'All items placed \u2014 submit your order.' : 'Place all ' + question.options.length + ' items to enable Submit.')
                    + '</div>'
                    + '<button class="btn-quiz primary" id="ordSubmit" style="margin-top: 0.5rem;"' + (allPlaced ? '' : ' disabled') + '>Submit order</button>';
            }
        } else if (qType === 'multiple-choice' || qType === 'code-reading') {
            // ---- single-choice options (shared by multiple-choice + code-reading) ----
            if (qType === 'code-reading') {
                html += '<pre class="quiz-code"><code>' + esc(question.code || '') + '</code></pre>';
            }
            html += '<div class="quiz-options" role="group" aria-label="Answer choices">';
            question.options.forEach((option, index) => {
                const letter = letters[index] || String(index);
                const isSelected = this.userAnswers[this.currentQuestionIndex] === index;
                const isCorrect = this.userAnswers[this.currentQuestionIndex] !== undefined && question.options[index].isCorrect;
                const isIncorrect = this.userAnswers[this.currentQuestionIndex] !== undefined && !question.options[index].isCorrect && isSelected;

                let classes = 'quiz-option';
                if (isSelected) classes += ' selected';
                if (isCorrect) classes += ' correct';
                if (isIncorrect) classes += ' incorrect';

                const ariaChecked = optionAriaChecked(qType, isSelected);
                html += `
                    <div class="${classes}" data-index="${index}" data-question="${this.currentQuestionIndex}"
                         role="radio" tabindex="0"
                         aria-checked="${ariaChecked}"
                         aria-label="Option ${letter}: ${esc(option.text)}">
                        <span class="option-letter">${letter}</span>
                        <span>${option.text}</span>
                    </div>
                `;
            });
            html += `</div>
                <div class="quiz-feedback${this.userAnswers[this.currentQuestionIndex] !== undefined ? ' show' : ''}" id="quizFeedback" role="status" aria-live="polite">`;

            if (this.userAnswers[this.currentQuestionIndex] !== undefined) {
                const selectedOption = question.options[this.userAnswers[this.currentQuestionIndex]];
                const isCorrect = selectedOption.isCorrect;
                html += `
                    <p><strong>${isCorrect ? '\u2713 Correct!' : '\u2717 Incorrect'}</strong></p>
                    <p>${question.explanation}</p>
                    ${selectedOption.feedback ? `<p><em>${selectedOption.feedback}</em></p>` : ''}
                `;
            }
            html += `</div>`;
        } else if (qType === 'circuit-construction') {
            // ---- circuit builder graded by final statevector (StudyTools.gradeCircuit) ----
            var cAns = this.userAnswers[this.currentQuestionIndex];
            var cAnswered = !!cAns;
            var cGates = cAnswered ? (cAns.gates || []) : (this._pendingCircuit || []);
            var nQubits = question.qubits || 2;
            if (typeof self._circuitTargetQubit !== 'number' || self._circuitTargetQubit < 0 || self._circuitTargetQubit >= nQubits) {
                self._circuitTargetQubit = 0;
            }
            var allowed = (question.allowedGates || ['H', 'X', 'Y', 'Z', 'S', 'T', 'CNOT']).slice();
            var twoQ = ['CNOT', 'CZ', 'SWAP'];
            html += '<div class="quiz-circuit-builder" role="group" aria-label="Circuit builder">';
            if (nQubits > 1) {
                html += '<div class="circuit-target-row" role="group" aria-label="Target qubit">Target qubit: ';
                for (var tq = 0; tq < nQubits; tq++) {
                    var targetActive = (self._circuitTargetQubit || 0) === tq;
                    html += '<button type="button" class="btn-quiz secondary circuit-target-btn' + (targetActive ? ' active' : '') + '" data-circuit-target="' + tq + '" aria-pressed="' + (targetActive ? 'true' : 'false') + '">q' + tq + '</button>';
                }
                html += '</div>';
            }
            html += '<div class="circuit-palette" role="group" aria-label="Gates">';
            allowed.forEach(function (g) {
                if (twoQ.indexOf(g) === -1) {
                    html += '<button type="button" class="btn-quiz secondary circuit-gate-btn" data-circuit-gate="' + g + '">' + g + '</button>';
                }
            });
            allowed.forEach(function (g) {
                if (twoQ.indexOf(g) !== -1) {
                    for (var c = 0; c < nQubits; c++) {
                        for (var t = 0; t < nQubits; t++) {
                            if (c === t) continue;
                            html += '<button type="button" class="btn-quiz secondary circuit-gate-btn" data-circuit-gate="' + g + '" data-circuit-two="' + c + ',' + t + '">' + g + ' q' + c + '\u2192q' + t + '</button>';
                        }
                    }
                }
            });
            html += '</div>';
            if (cGates.length > 0) {
                html += '<div class="circuit-gate-list" role="list" aria-label="Placed gates">';
                cGates.forEach(function (g, gi) {
                    var label = (g.control !== undefined && g.control !== null)
                        ? g.type + ' q' + g.control + '\u2192q' + g.target
                        : g.type + ' q' + g.qubit;
                    html += '<span class="circuit-gate-chip" role="listitem">' + label
                        + (cAnswered ? '' : ' <button type="button" class="circuit-remove-btn" data-circuit-remove="' + gi + '" aria-label="Remove ' + label + '">\u00d7</button>')
                        + '</span>';
                });
                html += '</div>';
            }
            html += '<div class="circuit-actions">'
                + '<button type="button" class="btn-quiz secondary" id="circuitClear"' + (cAnswered ? ' disabled' : '') + '>Clear</button>'
                + '<button type="button" class="btn-quiz primary" id="circuitSubmit"' + (cAnswered || cGates.length === 0 ? ' disabled' : '') + '>Submit circuit</button>'
                + '</div></div>';
            if (cAnswered) {
                var fidPct = (typeof cAns.fidelity === 'number') ? (cAns.fidelity * 100).toFixed(1) + '% fidelity' : '';
                html += '<div class="quiz-feedback show" role="status" aria-live="polite"><p><strong>'
                    + (cAns.correct ? '\u2713 Correct!' : '\u2717 Incorrect')
                    + '</strong>' + (fidPct ? ' <span style="color: var(--text-secondary);">(' + fidPct + ')</span>' : '') + '</p><p>'
                    + (question.explanation || '') + '</p></div>';
            }
        }

        // ---- navigation (shared) ----
        html += '<div class="quiz-navigation">';
        var isAnswered = qType === 'circuit-construction'
            ? !!this.userAnswers[this.currentQuestionIndex]
            : ((qType === 'multi-select' || qType === 'ordering')
                ? Array.isArray(this.userAnswers[this.currentQuestionIndex])
                : this.userAnswers[this.currentQuestionIndex] !== undefined);

        if (!isAnswered) {
            if (qType === 'multiple-choice' || qType === 'code-reading') {
                for (var bi = 0; bi < question.options.length; bi++) {
                    html += `<button class="btn-quiz primary" id="answerBtn${bi}" onclick="quizSystem.selectAnswer(${this.currentQuestionIndex}, ${bi})">Answer ${letters[bi] || bi}</button>`;
                }
            }
            // For multi-select / ordering / circuit the Submit action is rendered inline above.
        } else {
            html += `
                <button class="btn-quiz secondary" onclick="quizSystem.prevQuestion()" ${this.currentQuestionIndex === 0 ? 'disabled' : ''}>Previous</button>
                ${this.currentQuestionIndex < this.currentQuiz.questions.length - 1 ?
                    `<button class="btn-quiz primary" onclick="quizSystem.nextQuestion()">Next</button>` :
                    `<button class="btn-quiz primary" onclick="quizSystem.submitQuiz()">Finish Quiz</button>`}
            `;
        }
        html += '</div>';

        this.quizContainer.innerHTML = html;

        // ---- wire click handlers by type ----
        if (qType === 'multi-select') {
            document.querySelectorAll('.quiz-option').forEach(option => {
                option.addEventListener('click', (e) => {
                    if (Array.isArray(this.userAnswers[this.currentQuestionIndex])) return; // locked after submit
                    const index = parseInt(e.currentTarget.dataset.index);
                    if (!Array.isArray(this._pendingMultiSelect)) this._pendingMultiSelect = [];
                    var pos = this._pendingMultiSelect.indexOf(index);
                    if (pos > -1) this._pendingMultiSelect.splice(pos, 1);
                    else this._pendingMultiSelect.push(index);
                    this.renderQuestion();
                });
            });
            var msBtn = document.getElementById('msSubmit');
            if (msBtn) msBtn.addEventListener('click', () => this.commitMultiSelect(this.currentQuestionIndex));
        } else if (qType === 'ordering') {
            document.querySelectorAll('.quiz-option').forEach(option => {
                option.addEventListener('click', (e) => {
                    if (Array.isArray(this.userAnswers[this.currentQuestionIndex])) return; // locked after submit
                    const index = parseInt(e.currentTarget.dataset.index);
                    if (!Array.isArray(this._pendingOrder)) this._pendingOrder = [];
                    var pos = this._pendingOrder.indexOf(index);
                    if (pos > -1) {
                        // clicking an already-chosen item removes it (re-order)
                        this._pendingOrder.splice(pos, 1);
                    } else {
                        this._pendingOrder.push(index);
                    }
                    this.renderQuestion();
                });
            });
            var ordBtn = document.getElementById('ordSubmit');
            if (ordBtn) ordBtn.addEventListener('click', () => this.commitOrdering(this.currentQuestionIndex));
        } else if (qType === 'circuit-construction') {
            document.querySelectorAll('[data-circuit-gate]').forEach(function (btn) {
                btn.addEventListener('click', function (e) {
                    if (self.userAnswers[self.currentQuestionIndex]) return;
                    if (!Array.isArray(self._pendingCircuit)) self._pendingCircuit = [];
                    var g = e.currentTarget.getAttribute('data-circuit-gate');
                    var two = e.currentTarget.getAttribute('data-circuit-two');
                    if (two) {
                        var parts = two.split(',');
                        self._pendingCircuit.push({ type: g, control: parseInt(parts[0], 10), target: parseInt(parts[1], 10) });
                    } else {
                        self._pendingCircuit.push({ type: g, qubit: self._circuitTargetQubit || 0 });
                    }
                    self.renderQuestion();
                });
            });
            document.querySelectorAll('[data-circuit-target]').forEach(function (btn) {
                btn.addEventListener('click', function (e) {
                    if (self.userAnswers[self.currentQuestionIndex]) return;
                    self._circuitTargetQubit = parseInt(e.currentTarget.getAttribute('data-circuit-target'), 10);
                    self.renderQuestion();
                });
            });
            document.querySelectorAll('[data-circuit-remove]').forEach(function (btn) {
                btn.addEventListener('click', function (e) {
                    if (self.userAnswers[self.currentQuestionIndex]) return;
                    var idx = parseInt(e.currentTarget.getAttribute('data-circuit-remove'), 10);
                    if (Array.isArray(self._pendingCircuit)) self._pendingCircuit.splice(idx, 1);
                    self.renderQuestion();
                });
            });
            var clearBtn = document.getElementById('circuitClear');
            if (clearBtn) clearBtn.addEventListener('click', function () {
                if (self.userAnswers[self.currentQuestionIndex]) return;
                self._pendingCircuit = [];
                self.renderQuestion();
            });
            var circuitSubmit = document.getElementById('circuitSubmit');
            if (circuitSubmit) circuitSubmit.addEventListener('click', function () {
                self.commitCircuit(self.currentQuestionIndex);
            });
        } else {
            // multiple-choice / code-reading : option click -> selectAnswer
            document.querySelectorAll('.quiz-option').forEach(option => {
                option.addEventListener('click', (e) => {
                    const index = parseInt(e.currentTarget.dataset.index);
                    const questionIndex = parseInt(e.currentTarget.dataset.question);
                    this.selectAnswer(questionIndex, index);
                });
            });
        }

        // A11y: keyboard activation (Enter / Space / Arrow keys) on the same
        // option set. Once-per-render, after the click handlers.
        this.attachKeyboardNavToOptions();

        // Phase 4 a11y: re-rendering replaces the DOM, so restore focus to the
        // equivalent control (option / gate / submit) for keyboard users.
        this._restoreQuizFocus(focusSpec);

        // Header logo "Score: X%" — show PERCENTAGE, not raw correct-answer
        // count. The display is labelled "Score: X%" so showing the raw
        // count (e.g. 5) read as "5%". Convert to percentage of the
        // questions answered so far in this attempt so the value stays
        // meaningful while the quiz is in progress.
        var answeredSoFar = this.userAnswers.filter(function (a) {
            return a !== undefined && (!Array.isArray(a) || a.length > 0);
        }).length;
        var pct = (this.currentQuiz && this.currentQuiz.questions.length > 0 && answeredSoFar > 0)
            ? Math.round((this.score / this.currentQuiz.questions.length) * 100)
            : 0;
        var scoreEl = document.getElementById('currentScore');
        if (scoreEl) scoreEl.textContent = String(pct);
    }

    // ---- Phase 4 a11y: focus retention across full re-renders ----
    _captureQuizFocus() {
        if (typeof document === 'undefined' || !document.activeElement) return null;
        var ae = document.activeElement;
        if (!ae || ae === document.body) return null;
        if (!this.quizContainer || typeof this.quizContainer.contains !== 'function') return null;
        try { if (!this.quizContainer.contains(ae)) return null; } catch (e) { return null; }
        function attr(name) { return (ae.getAttribute && ae.getAttribute(name) !== null) ? ae.getAttribute(name) : null; }
        var gate = attr('data-circuit-gate');
        if (gate) return { type: 'gate', gate: gate, two: attr('data-circuit-two') };
        if (attr('data-circuit-target') !== null) return { type: 'target', value: attr('data-circuit-target') };
        if (attr('data-circuit-remove') !== null) return { type: 'remove' };
        if (attr('data-index') !== null) return { type: 'option', index: attr('data-index'), question: attr('data-question') };
        if (ae.id) return { type: 'id', id: ae.id };
        return null;
    }

    _restoreQuizFocus(spec) {
        if (!spec || typeof document === 'undefined') return;
        var container = this.quizContainer;
        function q(sel) {
            if (container && typeof container.querySelector === 'function') return container.querySelector(sel);
            if (typeof document.querySelector === 'function') return document.querySelector(sel);
            return null;
        }
        var target = null;
        if (spec.type === 'id') {
            target = document.getElementById(spec.id);
        } else if (spec.type === 'option') {
            target = q('.quiz-option[data-index="' + spec.index + '"][data-question="' + spec.question + '"]');
        } else if (spec.type === 'gate') {
            target = spec.two
                ? q('[data-circuit-gate="' + spec.gate + '"][data-circuit-two="' + spec.two + '"]')
                : q('[data-circuit-gate="' + spec.gate + '"]:not([data-circuit-two])');
        } else if (spec.type === 'target') {
            target = q('[data-circuit-target="' + spec.value + '"]');
        } else if (spec.type === 'remove') {
            target = q('.circuit-gate-list') || q('[data-circuit-gate="H"]');
        }
        if (!target && spec.type === 'id' && (spec.id === 'msSubmit' || spec.id === 'ordSubmit' || spec.id === 'circuitSubmit' || /^answerBtn/.test(spec.id))) {
            var fb = q('.quiz-feedback');
            if (fb) {
                try { fb.setAttribute('tabindex', '-1'); } catch (e) { /* ignore */ }
                target = fb;
            }
        }
        if (target && typeof target.focus === 'function') {
            try { target.focus(); } catch (e) { /* ignore */ }
        }
    }

    // ---- multi-select + ordering commit / scoring hooks ----
    commitMultiSelect(questionIndex) {
        if (Array.isArray(this.userAnswers[questionIndex])) return;
        var pending = this._pendingMultiSelect || [];
        var question = this.currentQuiz.questions[questionIndex];
        var isCorrect = this._isMultiSelectCorrect(question, pending);
        this.userAnswers[questionIndex] = pending.slice();
        this._pendingMultiSelect = null;
        if (isCorrect) this.score += 1;
        this._tallyConcept(question, isCorrect ? 1 : 0);
        this.renderQuestion();
    }

    commitOrdering(questionIndex) {
        if (Array.isArray(this.userAnswers[questionIndex])) return;
        var pending = (this._pendingOrder || []).slice();
        var question = this.currentQuiz.questions[questionIndex];
        var ST = (typeof window !== 'undefined' && window.StudyTools) ? window.StudyTools : null;
        var result = (ST && typeof ST.gradeOrdering === 'function')
            ? ST.gradeOrdering(question, pending)
            : { correct: this._isOrderingCorrect(question, pending), credit: this._isOrderingCorrect(question, pending) ? 1 : 0 };
        this.userAnswers[questionIndex] = pending.slice();
        this._pendingOrder = null;
        if (result.correct) {
            this.score += 1;
        } else {
            this.score += Number(result.credit) || 0;
        }
        this._tallyConcept(question, Number(result.credit) || 0);
        this.renderQuestion();
    }

    _gradeCircuit(question, gates) {
        var ST = (typeof window !== 'undefined' && window.StudyTools) ? window.StudyTools : null;
        if (ST && typeof ST.gradeCircuit === 'function') {
            return ST.gradeCircuit(question.qubits || 2, gates || [], question.target);
        }
        return { correct: false, fidelity: 0 };
    }

    _isCircuitCorrect(question, gates) {
        return !!this._gradeCircuit(question, gates).correct;
    }

    commitCircuit(questionIndex) {
        if (this.userAnswers[questionIndex]) return;
        var gates = (this._pendingCircuit || []).slice();
        var question = this.currentQuiz.questions[questionIndex];
        if (gates.length === 0) return;
        var res = this._gradeCircuit(question, gates);
        this.userAnswers[questionIndex] = { gates: gates, fidelity: res.fidelity, correct: !!res.correct };
        this._pendingCircuit = null;
        if (res.correct) this.score += 1;
        this._tallyConcept(question, res.correct ? 1 : 0);
        this.renderQuestion();
    }

    _isMultiSelectCorrect(question, selectedIndices) {
        // Correct iff the set of selected indices exactly matches the set of
        // options marked isCorrect. (Both empty is treated as wrong: a quiz
        // author should not write a multi-select with no correct options.)
        var correctIdx = [];
        question.options.forEach(function (o, i) { if (o.isCorrect) correctIdx.push(i); });
        if (selectedIndices.length !== correctIdx.length) return false;
        var sortedSel = selectedIndices.slice().sort(function (a, b) { return a - b; });
        var sortedCor = correctIdx.slice().sort(function (a, b) { return a - b; });
        for (var i = 0; i < sortedSel.length; i++) {
            if (sortedSel[i] !== sortedCor[i]) return false;
        }
        return true;
    }

    _isOrderingCorrect(question, orderedIndices) {
        // Each option carries an `order` field = its target 0-based position.
        // Correct iff the user-chosen order matches options sorted by `order`.
        if (orderedIndices.length !== question.options.length) return false;
        for (var i = 0; i < orderedIndices.length; i++) {
            if (question.options[orderedIndices[i]].order !== i) return false;
        }
        return true;
    }

    _tallyConcept(question, credit) {
        var value = (typeof credit === 'number') ? credit : (credit ? 1 : 0);
        var concept = question.concept;
        if (concept) {
            if (!this.conceptStats[concept]) this.conceptStats[concept] = { correct: 0, total: 0 };
            this.conceptStats[concept].total++;
            this.conceptStats[concept].correct += value;
        }
        if (question._level) {
            if (!this.levelStats[question._level]) this.levelStats[question._level] = { correct: 0, total: 0 };
            this.levelStats[question._level].total++;
            this.levelStats[question._level].correct += value;
        }
    }

    startRequizWeakAreas() {
        // Re-launch the current quiz in re-quiz mode using the weak concepts
        // identified at the previous attempt's end. Re-uses the original
        // (unenriched) quiz data via `this.requizSource` saved at endQuiz.
        if (!this.requizSource || !this.weakConcepts || this.weakConcepts.length === 0) {
            // No source saved or nothing to re-quiz on; fall back to full retry.
            if (this.requizSource) this.startQuiz(this.requizSource);
            return;
        }
        var weakNames = this.weakConcepts.map(function (w) { return w.concept; });
        this.startQuiz(this.requizSource, { requiz: true, concepts: weakNames });
    }

    selectAnswer(questionIndex, optionIndex) {
        // Multiple-choice path only. Kept for backwards compatibility; do not
        // call this for multi-select / ordering (use commit{MultiSelect,Ordering}).
        if (this.userAnswers[questionIndex] !== undefined && !Array.isArray(this.userAnswers[questionIndex])) return;

        this.userAnswers[questionIndex] = optionIndex;

        const question = this.currentQuiz.questions[questionIndex];
        const isCorrect = question.options[optionIndex].isCorrect;

        if (isCorrect) {
            this.score += 1;
        }

        this._tallyConcept(question, isCorrect);

        this.renderQuestion();
    }
    
    prevQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.renderQuestion();
        }
    }
    
    nextQuestion() {
        if (this.currentQuestionIndex < this.currentQuiz.questions.length - 1) {
            this.currentQuestionIndex++;
            this.renderQuestion();
        }
    }
    
    submitQuiz() {
        this.endQuiz();
    }
    
    endQuiz() {
        this.stopTimer();
        this.completed = true;

        // Calculate final score
        const totalQuestions = this.currentQuiz.questions.length;
        const percentage = Math.round((this.score / totalQuestions) * 100);

        // Identify weak areas
        this.identifyWeakAreas();

        // Determine if passed
        const passed = percentage >= (this.currentQuiz.passingScore || 70);

        // Stash so updateCourseStats (called from showResults) can decide
        // whether to mark the lesson complete (passed) vs just record the
        // score (failed).
        this.lastPercentage = percentage;
        this.lastPassed = passed;

        // Show results (showResults calls this.updateCourseStats which
        // decides markLessonComplete vs updateStats based on passed).
        this.showResults(percentage, passed);
    }
    
    identifyWeakAreas() {
        this.weakConcepts = [];
        this.masteredConcepts = [];
        
        for (const concept in this.conceptStats) {
            const stats = this.conceptStats[concept];
            const mastery = (stats.correct / stats.total) * 100;
            
            if (mastery < 60) {
                this.weakConcepts.push({ concept, mastery });
            } else if (mastery >= 85) {
                this.masteredConcepts.push({ concept, mastery });
            }
        }
        
        // Sort by mastery (weakest first)
        this.weakConcepts.sort((a, b) => a.mastery - b.mastery);
    }
    
    showResults(percentage, passed) {
        if (!this.quizContainer) return;

        // Phase 4: placement diagnostic gets its own results screen.
        if (this.currentQuiz && this.currentQuiz._placement) {
            this.showPlacementResults(percentage, passed);
            return;
        }
        
        const quiz = this.currentQuiz;
        const totalQuestions = quiz.questions.length;
        const correctAnswers = this.score;
        const correctDisplay = Number.isInteger(correctAnswers) ? String(correctAnswers) : correctAnswers.toFixed(1);
        
        let html = `
            <div class="quiz-header">
                <div class="quiz-title" style="color: ${passed ? 'var(--quantum-green)' : 'var(--danger-color)'};">
                    ${passed ? '🎉 Quiz Complete!' : '📚 Quiz Results'}
                </div>
            </div>
            
            <div style="text-align: center; margin: 2rem 0;">
                <div style="font-size: 4rem; font-weight: 700; color: ${passed ? 'var(--quantum-green)' : 'var(--danger-color)'};">
                    ${percentage}%
                </div>
                <div style="font-size: 1.25rem; color: var(--text-secondary); margin-top: 0.5rem;">
                    ${correctDisplay}/${totalQuestions} correct
                </div>
            </div>
        `;
        
        // Add progress bar
        html += `
            <div style="background: var(--surface-light); padding: 1rem; border-radius: 8px; margin-bottom: 1.5rem;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                    <span style="color: var(--text-muted);">Score</span>
                    <span style="color: ${passed ? 'var(--quantum-green)' : 'var(--danger-color)'}; font-weight: 600;">
                        ${percentage}%
                    </span>
                </div>
                <div class="progress-bar" style="height: 8px;">
                    <div class="progress-fill" style="width: ${percentage}%; background: ${passed ? 'linear-gradient(90deg, var(--quantum-green), #22c55e)' : 'linear-gradient(90deg, var(--danger-color), #dc2626)'};"></div>
                </div>
                <div style="display: flex; justify-content: space-between; margin-top: 0.5rem;">
                    <span style="color: var(--text-muted);">Passing</span>
                    <span style="color: var(--text-muted);">${quiz.passingScore || 70}%</span>
                </div>
            </div>
        `;
        
        // Add weak areas if any
        if (this.weakConcepts.length > 0) {
            html += `
                <div style="background: rgba(239, 68, 68, 0.1); border-left: 4px solid var(--danger-color); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
                    <h4 style="color: var(--danger-color); margin-bottom: 0.5rem;">📉 Areas for Improvement</h4>
                    <ul style="list-style: none; padding: 0; margin: 0;">
            `;
            
            this.weakConcepts.forEach(weak => {
                html += `
                    <li style="padding: 0.5rem 0; border-bottom: 1px solid var(--border-color); color: var(--text-secondary);">
                        <strong style="color: var(--text-primary);">${weak.concept}</strong> - ${weak.mastery.toFixed(0)}% mastery
                    </li>
                `;
            });
            
            html += `
                    </ul>
                </div>
                <button class="btn-primary" style="width: 100%;" onclick="quizSystem.reviewWeakAreas()">
                    📖 Review Weak Areas
                </button>
            `;
        }
        
        // Add mastered concepts if any
        if (this.masteredConcepts.length > 0) {
            html += `
                <div style="background: rgba(16, 185, 129, 0.1); border-left: 4px solid var(--quantum-green); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
                    <h4 style="color: var(--quantum-green); margin-bottom: 0.5rem;">✅ Mastered Concepts</h4>
                    <ul style="list-style: none; padding: 0; margin: 0;">
            `;
            
            this.masteredConcepts.forEach(mastered => {
                html += `
                    <li style="padding: 0.5rem 0; border-bottom: 1px solid var(--border-color); color: var(--text-secondary);">
                        <strong style="color: var(--text-primary);">${mastered.concept}</strong> - ${mastered.mastery.toFixed(0)}% mastery
                    </li>
                `;
            });
            
            html += `
                    </ul>
                </div>
            `;
        }
        
        // Add buttons
        // Phase 4: include a "Re-quiz weak areas" button WHEN there are weak
        // concepts to retest. Otherwise (perfect score) just Try Again + Continue.
        var hasWeak = this.weakConcepts && this.weakConcepts.length > 0;
        html += `
            <div style="display: flex; gap: 1rem; margin-top: 1rem; flex-wrap: wrap;">
                <button class="btn-secondary" onclick="quizSystem.restartQuiz()">Try Again (full)</button>
                ${hasWeak ? `<button class="btn-primary" onclick="quizSystem.startRequizWeakAreas()">Re-quiz weak areas (${this.weakConcepts.length})</button>` : ''}
                <button class="btn-primary" data-action="continue-learning">
                    Continue Learning
                </button>
            </div>
        `;

        // If no weak areas, surface a small "perfect score" acknowledgement so
        // the results screen doesn't look barren without the weak-areas section.
        if (!hasWeak) {
            html += '<div style="margin-top: 1rem; padding: 0.75rem; background: rgba(16, 185, 129, 0.1); border-left: 4px solid var(--quantum-green); border-radius: 8px; color: var(--quantum-green);">All concepts mastered on this attempt \u2014 try another lesson or re-take this one for fresh questions from the pool.</div>';
        }

        this.quizContainer.innerHTML = html;

        // Dec 2026 review fix: the old inline onclick embedded JSON with double
        // quotes inside a double-quoted attribute -> SyntaxError whenever weak
        // areas existed. data-action + addEventListener instead. (this.lastPercentage
        // is set in endQuiz; weakConcepts is instance state.)
        var continueBtn = (typeof this.quizContainer.querySelector === 'function')
            ? this.quizContainer.querySelector('[data-action="continue-learning"]')
            : null;
        if (continueBtn) {
            continueBtn.addEventListener('click', () => {
                this.continueLearning(this.lastPercentage, this.weakConcepts.map(w => w.concept));
            });
        }

        // Update course stats
        this.updateCourseStats(percentage, this.weakConcepts.map(w => w.concept));
    }

    // ---- Phase 4: placement diagnostic results ----
    showPlacementResults(percentage, passed) {
        if (!this.quizContainer) return;
        var ST = (typeof window !== 'undefined' && window.StudyTools) ? window.StudyTools : null;
        var rec = (ST && typeof ST.recommendPlacement === 'function')
            ? ST.recommendPlacement(this.levelStats)
            : { recommendedLevel: 'beginner', scores: {} };
        var levelKey = rec.recommendedLevel;
        var courseData = (window.course && window.course.courseData) ? window.course.courseData : null;
        var levelInfo = (courseData && courseData.levels) ? courseData.levels[levelKey] : null;
        var levelName = (levelInfo && levelInfo.name) ? levelInfo.name : levelKey;
        var levels = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];
        var rows = levels.map(function (lk) {
            var li = (courseData && courseData.levels) ? courseData.levels[lk] : null;
            var name = (li && li.name) ? li.name : lk;
            var pct = (typeof rec.scores[lk] === 'number') ? rec.scores[lk] + '%' : '\u2014';
            return '<li style="padding: 0.4rem 0; border-bottom: 1px solid var(--border-color); color: var(--text-secondary);">'
                + name + ': <strong>' + pct + '</strong></li>';
        }).join('');
        var html = `
            <div class="quiz-header">
                <div class="quiz-title">\uD83E\uDDED Placement Diagnostic</div>
            </div>
            <p style="color: var(--text-secondary); margin-top: 1rem;">Here is how you did by level. You can start right at the recommended level &mdash; earlier lessons will be marked as known so they no longer block you.</p>
            <ul style="list-style: none; padding: 0; margin: 1rem 0;">${rows}</ul>
            <div style="background: var(--surface-light); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
                <strong style="color: var(--text-primary);">Recommended starting point:</strong>
                <span style="color: var(--quantum-green); font-weight: 600;"> ${levelName}</span>
                <p style="color: var(--text-muted); font-size: 0.85rem; margin-top: 0.35rem;">This is a placement suggestion, not a grade &mdash; you can always start earlier or skip ahead.</p>
            </div>
            <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
                <button class="btn-primary" data-action="apply-placement" data-level="${levelKey}">Start at ${levelName} (mark earlier levels as known)</button>
                <button class="btn-secondary" data-action="skip-placement">Start from the beginning instead</button>
            </div>
        `;
        this.quizContainer.innerHTML = html;
        if (typeof this.quizContainer.querySelector === 'function') {
            var applyBtn = this.quizContainer.querySelector('[data-action="apply-placement"]');
            if (applyBtn) {
                applyBtn.addEventListener('click', () => {
                    this.applyPlacementFromResults(applyBtn.getAttribute('data-level') || levelKey);
                });
            }
            var skipBtn = this.quizContainer.querySelector('[data-action="skip-placement"]');
            if (skipBtn) {
                skipBtn.addEventListener('click', () => this.skipPlacement());
            }
        }
    }

    applyPlacementFromResults(levelKey) {
        if (window.course && typeof window.course.applyPlacement === 'function') {
            window.course.applyPlacement(levelKey);
        }
    }

    skipPlacement() {
        if (this.quizContainer) {
            this.quizContainer.innerHTML = '<p style="color: var(--text-secondary);">Select a lesson to begin a quiz...</p>';
        }
        this.currentQuiz = null;
        if (window.course && typeof window.course.showLesson === 'function') {
            if (typeof window.course.isMobileViewport === 'function' && window.course.isMobileViewport() &&
                typeof window.course.setMobileTab === 'function') {
                window.course.setMobileTab('learn');
            }
            window.course.showLesson('quantum_mechanics_intro');
        }
    }
    
    reviewWeakAreas() {
        if (!this.weakConcepts || this.weakConcepts.length === 0) return;

        // Hand off to the course's adaptive-learning recommendation system
        // rather than showing a blocking browser alert() dialog.
        const weakConceptNames = this.weakConcepts.map(w => w.concept);
        if (window.course && typeof window.course.adaptiveLearning === 'function') {
            window.course.adaptiveLearning(weakConceptNames);
        } else {
            // Fallback: render an inline notice in the quiz container.
            const notice = document.createElement('div');
            notice.style.cssText = 'background: rgba(239,68,68,0.1); border-left: 4px solid var(--danger-color); padding: 1rem; border-radius: 8px; margin-top: 1rem;';
            notice.innerHTML = '<strong style="color: var(--danger-color);">Areas to review:</strong> '
                + weakConceptNames.map(c => `<span style="color: var(--text-secondary);">${c}</span>`).join(', ');
            if (this.quizContainer) this.quizContainer.appendChild(notice);
        }
    }
    
    restartQuiz() {
        // Dec 2026 review fix: re-sample from the FULL pool (requizSource),
        // not from the subset locked into currentQuiz — otherwise re-takes
        // show the same 6 questions forever once pools exceed the subset.
        if (this.requizSource) {
            this.startQuiz(this.requizSource);
        } else if (this.currentQuiz) {
            this.startQuiz(this.currentQuiz);
        }
    }
    
    continueLearning(percentage, weakConcepts) {
        // Return to course with weak concepts identified
        // The main course system will handle this
        this.quizContainer.innerHTML = '<p style="color: var(--text-secondary);">Select a lesson to begin a quiz...</p>';
        
        // Trigger adaptive learning
        if (window.course && window.course.adaptiveLearning) {
            window.course.adaptiveLearning(weakConcepts);
        }
    }
    
    updateCourseStats(score, weakConcepts) {
        // Wire the quiz outcome back to the course controller.
        // Phase 4: the placement diagnostic is not a lesson attempt — it
        // never marks lessons complete or records a quiz_attempts row.
        if (this.currentQuiz && this.currentQuiz._placement) return;
        // - PASSED: mark the lesson complete (adds to completedLessons,
        //   unlocks downstream prerequisites, updates the sidebar
        //   "Completed" count, persists via localStorage).
        // - FAILED: just record the score so the header "Score" updates but
        //   don't unlock anything; the learner can re-take via "Try Again".
        // - Re-quiz mode is for reinforcement only; we deliberately do NOT
        //   mark a lesson complete on a re-quiz pass (the original attempt
        //   already credited the lesson).
        if (!window.course) return;
        var passed = this.lastPassed === true;
        var requizMode = this.requizMode === true;
        var lessonId = this.currentQuiz && this.currentQuiz._lessonId
            ? this.currentQuiz._lessonId
            : null;

        if (passed && lessonId && !requizMode) {
            // Mark the lesson complete; this also updates the sidebar
            // "Completed" count, advances the nav checkmark, unlocks
            // downstream prereqs, and saves to localStorage.
            window.course.markLessonComplete(lessonId, score, weakConcepts);
        } else if (window.course.updateStats) {
            // Path for failed attempts (or unscored / untimed legacy paths):
            // update score + weak areas display but DO NOT mark complete.
            window.course.updateStats(score, weakConcepts);
        }

        // Phase A audit-trail write: every quiz attempt (pass OR fail OR
        // re-quiz) goes to the cloud `quiz_attempts` table for cohort
        // analytics. Fire-and-forget: a network failure doesn't block
        // the user; offline / unconfigured installs skip via isConfigured().
        if (typeof window.quantumAuth !== 'undefined' &&
            window.quantumAuth.isConfigured() &&
            window.quantumAuth.isSignedIn() &&
            lessonId) {
            var attemptNum = 1;
            // Compute attempt number cheaply by reading the lesson's score
            // history the course object keeps (if any) -- left as 1 if no
            // history. Better: query quiz_attempts.select(count) for an
            // exact number; we choose 1 to keep this fire-and-forget.
            window.quantumAuth.recordQuizAttempt({
                lessonId: lessonId,
                attemptNumber: attemptNum,
                scorePct: score,
                passed: !!passed,
                weakConcepts: weakConcepts || [],
                masteredConcepts: (this.masteredConcepts || []).map(function (m) { return m.concept; }),
                questionCount: this.currentQuiz.questions.length,
                durationSeconds: this.startTime ? Math.round((Date.now() - this.startTime) / 1000) : 0
            }).catch(function (e) { /* swallow audit failures */ });
        }

        // Phase 4: spaced-repetition hook — the course schedules weak
        // concepts (1/3/7-day reviews) and advances mastered due reviews.
        if (typeof window.course.recordReviewOutcome === 'function') {
            try {
                window.course.recordReviewOutcome({
                    lessonId: lessonId,
                    weakConcepts: weakConcepts || [],
                    masteredConcepts: (this.masteredConcepts || []).map(function (m) { return m.concept; }),
                    concepts: Object.keys(this.conceptStats || {})
                });
            } catch (e) { /* review scheduling must never block results */ }
        }

        // If the entire course is now complete (every known lesson in
        // completedLessons), trigger the completion modal so the learner
        // gets an end-state summary. completeCourse is idempotent: it
        // builds the summary from current state, so calling it on every
        // pass is safe; the gating is whether all lessons are complete.
        if (passed && !requizMode && lessonId && window.course.completeCourse) {
            // Fast-path: only invoke if we MIGHT have just completed the
            // course (compare completedLessons set size to total lessons).
            // Avoids running the modal HTML build on every pass.
            try {
                var data = window.course.courseData;
                if (data) {
                    var levelOrder = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];
                    var totalLessons = 0;
                    levelOrder.forEach(function (lv) {
                        var level = data.levels[lv];
                        if (level && level.lessons) totalLessons += Object.keys(level.lessons).length;
                    });
                    if (window.course.completedLessons.size >= totalLessons) {
                        window.course.completeCourse();
                    }
                }
            } catch (e) {
                console.warn('completeCourse check failed', e);
            }
        }
    }
    
    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    // A11y: wire up keyboard activation on every option for the current
    // question. Enter and Space both activate a focused quiz option. Arrow
    // Left/Right moves focus between options on multiple-choice + multi-select
    // (single-line radio-group semantics); Up/Down also move focus for those
    // using vertical layouts. This is a no-op if no options are rendered.
    //
    // Called once per renderQuestion() after the click listeners.
    attachKeyboardNavToOptions() {
        var self = this;
        var options = document.querySelectorAll('.quiz-option');
        if (!options.length) return;
        options.forEach(function (optionEl, listIdx) {
            optionEl.addEventListener('keydown', function (e) {
                var key = e.key;
                if (key === 'Enter' || key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    var idx = parseInt(optionEl.dataset.index);
                    var qIdx = parseInt(optionEl.dataset.question);
                    // Simulate click: each render branch's click handler does
                    // the right thing per type.
                    self._dispatchOptionClick(qIdx, idx);
                    return;
                }
                // Arrow-key roving focus (simple sibling nav within .quiz-options)
                if (key === 'ArrowDown' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowLeft') {
                    e.preventDefault();
                    var dir = (key === 'ArrowDown' || key === 'ArrowRight') ? 1 : -1;
                    var target = listIdx + dir;
                    if (target < 0) target = options.length - 1;
                    if (target >= options.length) target = 0;
                    options[target].focus();
                }
            });
        });
    }

    // Single dispatch point for option selection by type. Each render branch
    // already wires its own click handler; this consolidates keyboard-driven
    // activation so arrow/Enter/Space and click all use the same path.
    _dispatchOptionClick(questionIndex, optionIndex) {
        var question = this.currentQuiz ? this.currentQuiz.questions[questionIndex] : null;
        if (!question) return;
        var qType = question.type || 'multiple-choice';
        if (qType === 'multiple-choice' || qType === 'code-reading') {
            this.selectAnswer(questionIndex, optionIndex);
        } else if (qType === 'multi-select') {
            // Toggle the pending selection then re-render
            if (Array.isArray(this.userAnswers[questionIndex])) return; // locked
            if (!Array.isArray(this._pendingMultiSelect)) this._pendingMultiSelect = [];
            var pos = this._pendingMultiSelect.indexOf(optionIndex);
            if (pos > -1) this._pendingMultiSelect.splice(pos, 1);
            else this._pendingMultiSelect.push(optionIndex);
            this.renderQuestion();
        } else if (qType === 'ordering') {
            if (Array.isArray(this.userAnswers[questionIndex])) return; // locked
            if (!Array.isArray(this._pendingOrder)) this._pendingOrder = [];
            var opos = this._pendingOrder.indexOf(optionIndex);
            if (opos > -1) this._pendingOrder.splice(opos, 1);
            else this._pendingOrder.push(optionIndex);
            this.renderQuestion();
        }
    }
}

// Initialize quiz system and expose on window for non-module loaders.
// NOTE: `const` at the top level of a classic <script> does NOT create a
// property on `window` in modern browsers, so main.js (which looks up
// `window.quizSystem`) would otherwise see `undefined`. Use `var` here.
var quizSystem = new QuizSystem();
window.quizSystem = quizSystem;

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = quizSystem;
}
