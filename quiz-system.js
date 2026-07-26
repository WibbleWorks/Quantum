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
        
        this.init();
    }
    
    init() {
        this.quizContainer = document.getElementById('quizContainer');
        if (this.quizContainer) {
            this.quizContainer.innerHTML = '<p style="color: var(--text-secondary);">Select a lesson to begin a quiz...</p>';
        }
    }
    
    startQuiz(quizData) {
        this.stopTimer();
        this.currentQuiz = quizData;
        this.currentQuestionIndex = 0;
        this.userAnswers = [];
        this.score = 0;
        this.completed = false;
        this.weakConcepts = [];
        this.masteredConcepts = [];
        
        this.timeLimit = quizData.timeLimit || 0;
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
        
        let html = `
            <div class="quiz-header">
                <div class="quiz-title">${this.currentQuiz.title}</div>
                <div style="display: flex; justify-content: space-between; margin-top: 0.5rem;">
                    <span style="color: var(--text-secondary);">Question ${this.currentQuestionIndex + 1} of ${totalQuestions}</span>
                    ${this.timeLimit > 0 ? '<span id="quizTimer" style="color: var(--quantum-orange);">' + this.formatTime(this.timeRemaining) + '</span>' : ''}
                </div>
                <div class="progress-bar" style="margin-top: 0.5rem; height: 6px;">
                    <div class="progress-fill" style="width: ${progress}%;"></div>
                </div>
            </div>
            
            <div class="quiz-question">${question.question}</div>
            
            <div class="quiz-options">
        `;
        
        // Add options
        question.options.forEach((option, index) => {
            const letter = ['A', 'B', 'C', 'D'][index];
            const isSelected = this.userAnswers[this.currentQuestionIndex] === index;
            const isCorrect = this.userAnswers[this.currentQuestionIndex] !== undefined && question.options[index].isCorrect;
            const isIncorrect = this.userAnswers[this.currentQuestionIndex] !== undefined && !question.options[index].isCorrect && isSelected;
            
            let classes = 'quiz-option';
            if (isSelected) classes += ' selected';
            if (isCorrect) classes += ' correct';
            if (isIncorrect) classes += ' incorrect';
            
            html += `
                <div class="${classes}" data-index="${index}" data-question="${this.currentQuestionIndex}">
                    <span class="option-letter">${letter}</span>
                    <span>${option.text}</span>
                </div>
            `;
        });
        
        html += `
            </div>
            
            <div class="quiz-feedback" id="quizFeedback">
        `;
        
        // Add feedback if answer selected
        if (this.userAnswers[this.currentQuestionIndex] !== undefined) {
            const selectedOption = question.options[this.userAnswers[this.currentQuestionIndex]];
            const isCorrect = selectedOption.isCorrect;
            const feedbackClass = isCorrect ? 'correct' : 'incorrect';
            
            html += `
                <p><strong>${isCorrect ? '✓ Correct!' : '✗ Incorrect'}</strong></p>
                <p>${question.explanation}</p>
                ${selectedOption.feedback ? `<p><em>${selectedOption.feedback}</em></p>` : ''}
            `;
        }
        
        html += `
            </div>
            
            <div class="quiz-navigation">
        `;
        
        // Add navigation buttons
        if (this.userAnswers[this.currentQuestionIndex] === undefined) {
            // No answer selected - show answer buttons
            html += `
                <button class="btn-quiz primary" onclick="quizSystem.selectAnswer(${this.currentQuestionIndex}, 0)">Answer A</button>
                <button class="btn-quiz primary" onclick="quizSystem.selectAnswer(${this.currentQuestionIndex}, 1)">Answer B</button>
            `;
            if (question.options.length > 2) {
                html += `<button class="btn-quiz primary" onclick="quizSystem.selectAnswer(${this.currentQuestionIndex}, 2)">Answer C</button>`;
            }
            if (question.options.length > 3) {
                html += `<button class="btn-quiz primary" onclick="quizSystem.selectAnswer(${this.currentQuestionIndex}, 3)">Answer D</button>`;
            }
        } else {
            // Answer selected - show navigation
            html += `
                <button class="btn-quiz secondary" onclick="quizSystem.prevQuestion()" ${this.currentQuestionIndex === 0 ? 'disabled' : ''}>Previous</button>
                ${this.currentQuestionIndex < this.currentQuiz.questions.length - 1 ? 
                    `<button class="btn-quiz primary" onclick="quizSystem.nextQuestion()">Next</button>` : 
                    `<button class="btn-quiz primary" onclick="quizSystem.submitQuiz()">Finish Quiz</button>`}
            `;
        }
        
        html += `
            </div>
        `;
        
        this.quizContainer.innerHTML = html;
        
        // Add event listeners to options
        document.querySelectorAll('.quiz-option').forEach(option => {
            option.addEventListener('click', (e) => {
                const index = parseInt(e.currentTarget.dataset.index);
                const questionIndex = parseInt(e.currentTarget.dataset.question);
                this.selectAnswer(questionIndex, index);
            });
        });
        
        // Update document elements
        document.getElementById('currentScore').textContent = this.score;
    }
    
    selectAnswer(questionIndex, optionIndex) {
        if (this.userAnswers[questionIndex] !== undefined) return;
        
        this.userAnswers[questionIndex] = optionIndex;
        
        const question = this.currentQuiz.questions[questionIndex];
        const isCorrect = question.options[optionIndex].isCorrect;
        
        // Update score
        if (isCorrect) {
            this.score += 1;
        }
        
        // Track concept mastery
        const concept = question.concept;
        if (concept) {
            if (!this.conceptStats[concept]) {
                this.conceptStats[concept] = { correct: 0, total: 0 };
            }
            this.conceptStats[concept].total++;
            if (isCorrect) {
                this.conceptStats[concept].correct++;
            }
        }
        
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
        
        // Show results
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
        
        const quiz = this.currentQuiz;
        const totalQuestions = quiz.questions.length;
        const correctAnswers = this.score;
        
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
                    ${correctAnswers}/${totalQuestions} correct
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
        html += `
            <div style="display: flex; gap: 1rem; margin-top: 1rem;">
                <button class="btn-secondary" onclick="quizSystem.restartQuiz()">Try Again</button>
                <button class="btn-primary" onclick="quizSystem.continueLearning(${percentage}, ${JSON.stringify(this.weakConcepts.map(w => w.concept))})">
                    Continue Learning
                </button>
            </div>
        `;
        
        this.quizContainer.innerHTML = html;
        
        // Update course stats
        this.updateCourseStats(percentage, this.weakConcepts.map(w => w.concept));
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
        if (this.currentQuiz) {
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
        // Update global course statistics
        if (window.course && window.course.updateStats) {
            window.course.updateStats(score, weakConcepts);
        }
    }
    
    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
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
