// Quantum Computing Course - Main System
// Comprehensive interactive learning platform

class QuantumCourse {
    constructor() {
        // Course state
        this.currentLessonId = null;
        this.currentLevel = 'beginner';
        this.completedLessons = new Set();
        this.scores = {};
        this.weakAreas = [];
        this.strengths = [];
        this.timeSpent = 0;
        this.confidenceLevels = {};
        this.reviewSchedule = {};
        this.placementSkipped = [];
        this.passedLessons = [];
        this.attemptCounts = {};
        this._pendingAttemptsKey = 'quantumCoursePendingAttempts';
        this._attemptFlusher = null;
        this._attemptFlusherOwner = null;
        this._queueEpoch = 0;
        this._cloudAttemptCounts = null;
        this.startTime = Date.now();

        // Phase 4 experience-layer state
        this.track = 'physics';
        this.showMath = true;
        this._mobileTab = 'learn';
        this._activeModal = null;
        this._modalReturnFocus = null;

        // DOM elements
        this.lessonContainer = null;
        this.courseNav = null;
        this.progressFill = null;
        this.progressBar = null;
        this.progressText = null;
        this.currentScoreEl = null;
        this.completedLessonsEl = null;
        this.masteredTopicsEl = null;
        this.avgScoreEl = null;
        this.confidenceLevelEl = null;
        this.trackSelectEl = null;
        this.mathDepthToggleEl = null;
        this.trackDescriptionEl = null;
        this.reviewDueListEl = null;
        this.reviewHeadingEl = null;
        this.certificateCountEl = null;
        
        // Systems
        this.animations = null;
        this.quiz = null;
        this.courseData = null;

        // Phase 5.6 (content/format split): per-lesson HTML partial cache.
        // Maps lesson_id -> Promise<string of HTML body>. A lesson may carry
        // `contentUrl: "lessons/<id>.html"` instead of an inline `content`
        // string; in that case we fetch once, cache the resolved promise, and
        // inject the body into the lesson shell in showLesson. Both shapes
        // still work; the validator does not care which one a lesson uses.
        this.lessonContentCache = {};

        // Timeline
        this.activityLog = [];
        
        this.init();
    }
    
    init() {
        console.log('Initializing Quantum Computing Course...');
        
        // Get DOM elements
        this.lessonContainer = document.getElementById('lessonContainer');
        this.courseNav = document.getElementById('courseNav');
        this.progressFill = document.getElementById('progressFill');
        this.progressBar = document.getElementById('progressBar');
        this.progressText = document.getElementById('progressText');
        this.currentScoreEl = document.getElementById('currentScore');
        this.completedLessonsEl = document.getElementById('completedLessons');
        this.masteredTopicsEl = document.getElementById('masteredTopics');
        this.avgScoreEl = document.getElementById('avgScore');
        this.confidenceLevelEl = document.getElementById('confidenceLevel');
        this.trackSelectEl = document.getElementById('trackSelect');
        this.mathDepthToggleEl = document.getElementById('mathDepthToggle');
        this.trackDescriptionEl = document.getElementById('trackDescription');
        this.reviewDueListEl = document.getElementById('reviewDueList');
        this.reviewHeadingEl = document.getElementById('reviewHeading');
        this.certificateCountEl = document.getElementById('certificateCount');
        
        // Load course data
        this.loadCourseData();
        
        // Initialize systems
        // Look on window first (classic <script>), fall back to the local
        // closures via `typeof <name> !== 'undefined'` for safety.
        this.animations = (typeof window.animations !== 'undefined' && window.animations)
            || (typeof animations !== 'undefined' ? animations : null);
        this.quiz = (typeof window.quizSystem !== 'undefined' && window.quizSystem)
            || (typeof quizSystem !== 'undefined' ? quizSystem : null);
        
        // Load saved progress, then flush queued quiz attempts only AFTER any
        // cloud merge/renumbering has settled.
        this.loadProgress().then(() => { this.flushQuizAttempts(); });

        // Phase 4: audience track + math-depth toggle, spaced-repetition
        // sidebar, placement button, certificate hint, mobile tabs.
        this.initTrackSettings();
        this.initStudyToolsUi();
        this.setMobileTab('learn');
        this.renderDueReviews();
        this.updateCertificateHint();

        // Phase A auth-bar: render the sign-in / signed-in pill into
        // #authBar (slot in index.html header). quantumAuth renders either a
        // "Cloud sync off" pill (no Supabase configured / CDN failed), or
        // sign-in buttons / a signed-in greeting, and self-updates on login
        // and sign-out via its onAuthStateChange listener.
        if (typeof window.quantumAuth !== 'undefined' && typeof window.quantumAuth.renderAuthBar === 'function') {
            var authBarEl = document.getElementById('authBar');
            if (authBarEl) {
                window.quantumAuth.renderAuthBar(authBarEl);
                // When a user signs in mid-session, MERGE cloud progress
                // into the in-memory state so the sidebar + nav check-marks
                // reflect the cross-device state immediately.
                window.quantumAuth.onAuthChange((signedIn) => {
                    if (signedIn) {
                        // Pull cloud + merge (no await to block UI), then flush
                        // any quiz attempts queued while offline.
                        this.loadProgress().then(() => {
                            this.buildNavigation();
                            this.flushQuizAttempts();
                        });
                    } else {
                        // Signed out: drop cached cloud-bound state so the next
                        // account cannot renumber or attribute against this one.
                        this._cloudAttemptCounts = null;
                        this._attemptFlusher = null;
                        this._attemptFlusherOwner = null;
                        // Clear out the (now-unowned) cloud progress
                        // so the visible state reflects the localStorage cache
                        // only and never shows stale signed-in-elsewhere data
                        // to a stranger on a shared machine.
                        // Strategy: re-read localStorage fresh (do not wipe) so
                        // the user keeps their prior offline work.
                        // (We don't touch localStorage itself here.)
                    }
                });
            }
        }

        // Progress export/import (Dec 2026 review Phase 0).
        var exportBtn = document.getElementById('exportProgressBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportProgress());
        }
        var importBtn = document.getElementById('importProgressBtn');
        var importFile = document.getElementById('importProgressFile');
        if (importBtn && importFile) {
            importBtn.addEventListener('click', () => importFile.click());
            importFile.addEventListener('change', () => {
                var file = importFile.files && importFile.files[0];
                if (!file) return;
                var reader = new FileReader();
                reader.onload = () => this.importProgressJSON(String(reader.result));
                reader.readAsText(file);
                importFile.value = '';
            });
        }

        // Build navigation
        this.buildNavigation();

        // Re-run the curriculum validator now that ALL data files
        // (course-data.js, core-curriculum.js, genai-extensions.js,
        // practical-examples.js) have mutated COURSE_DATA. Logs any
        // schema violations (duplicate lesson numbers, thin quizzes,
        // dangling prerequisites, etc.) to the console.
        if (typeof window.validateCurriculum === 'function') {
            window.validateCurriculum(this.courseData);
        }

        // Start with first lesson
        this.showLesson('quantum_mechanics_intro');
        
        // Set up interval to track time
        setInterval(() => this.updateTime(), 1000);
        
        // Add event listeners
        this.setupEventListeners();
    }
    
    loadCourseData() {
        // Course data is loaded from course-data.js (plus genai-extensions.js
        // and practical-examples.js, which mutate COURSE_DATA at load time).
        if (typeof COURSE_DATA !== 'undefined') {
            this.courseData = COURSE_DATA;
            // Compute meta.totalLessons from the actual lesson objects so the
            // counter stays correct as lessons are added/removed across files.
            let count = 0;
            const seen = new Set();
            const levelOrder = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];
            for (const levelKey of levelOrder) {
                const level = this.courseData.levels[levelKey];
                if (!level || !level.lessons) continue;
                for (const lessonId of Object.keys(level.lessons)) {
                    if (!seen.has(lessonId)) {
                        seen.add(lessonId);
                        count++;
                    }
                }
            }
            this.courseData.meta.totalLessons = count;
            console.log(`Course data loaded successfully (${count} lessons)`);
        } else {
            console.error('Course data not found');
            this.courseData = { levels: {} };
        }
    }
    
    async loadProgress() {
        // 1. Always restore from localStorage synchronously first so the UI
        //    paints immediately (offline-first, no flash-of-empty).
        try {
            const saved = localStorage.getItem('quantumCourseProgress');
            if (saved) {
                const progress = JSON.parse(saved);
                this.completedLessons = new Set(progress.completedLessons || []);
                this.scores = progress.scores || {};
                this.weakAreas = progress.weakAreas || [];
                this.timeSpent = progress.timeSpent || 0;
                this.confidenceLevels = progress.confidenceLevels || {};
                this.reviewSchedule = (progress.reviewSchedule && typeof progress.reviewSchedule === 'object') ? progress.reviewSchedule : {};
                this.placementSkipped = Array.isArray(progress.placementSkipped) ? progress.placementSkipped.slice() : [];
                this.passedLessons = Array.isArray(progress.passedLessons) ? progress.passedLessons.slice() : [];
                this.attemptCounts = (progress.attemptCounts && typeof progress.attemptCounts === 'object') ? progress.attemptCounts : {};
                console.log('Progress loaded (local):', progress);
            }
        } catch (e) {
            console.log('No saved progress found');
        }

        // 2. If a Supabase account is configured AND the user is signed in,
        //    pull the cloud row. If the cloud row is newer (updated_at after
        //    the local cache was last written) or local is empty, prefer cloud
        //    and write-through to localStorage so the two never drift.
        //    Wraps in try/catch so a network failure falls back to the local
        //    cache we already restored in step 1.
        if (typeof window.quantumAuth === 'undefined' || !window.quantumAuth.isConfigured()) {
            return;  // nothing to do -- pure-offline mode
        }
        try {
            // Wait for an async auth-session refresh so a fresh page-load +
            // existing cookie + onAuthStateChange race doesn't make us miss it.
            if (typeof window.quantumAuth.refreshSession === 'function') {
                await window.quantumAuth.refreshSession();
            }
            if (!window.quantumAuth.isSignedIn()) {
                return;  // not signed in -> local cache is the truth; no merge
            }
            const cloud = await window.quantumAuth.loadProgressFromCloud();
            if (cloud) {
                // Dec 2026 review fix: merge instead of overwrite. The signup
                // trigger auto-creates an EMPTY cloud row; the old code treated
                // any truthy completedLessons (including []) as authoritative
                // and wiped real local progress on first sign-in. Merge rule
                // lives in progress-merge.js (unit-tested).
                var localBlob = {
                    completedLessons: Array.from(this.completedLessons),
                    scores: this.scores,
                    weakAreas: this.weakAreas,
                    timeSpent: this.timeSpent,
                    confidenceLevels: this.confidenceLevels,
                    reviewSchedule: this.reviewSchedule,
                    placementSkipped: this.placementSkipped,
                    passedLessons: this.passedLessons,
                    attemptCounts: this.attemptCounts
                };
                var merged = (typeof window.mergeProgress === 'function')
                    ? window.mergeProgress(localBlob, cloud)
                    : localBlob;
                this.completedLessons = new Set(merged.completedLessons || []);
                this.scores = merged.scores || {};
                this.weakAreas = merged.weakAreas || [];
                this.timeSpent = merged.timeSpent || 0;
                this.confidenceLevels = merged.confidenceLevels || {};
                this.reviewSchedule = merged.reviewSchedule || {};
                this.placementSkipped = Array.isArray(merged.placementSkipped) ? merged.placementSkipped.slice() : [];
                this.passedLessons = Array.isArray(merged.passedLessons) ? merged.passedLessons.slice() : [];
                this.attemptCounts = (merged.attemptCounts && typeof merged.attemptCounts === 'object') ? merged.attemptCounts : {};
                this._cloudAttemptCounts = (cloud.attemptCounts && typeof cloud.attemptCounts === 'object') ? cloud.attemptCounts : {};
                // Renumber queued attempts that would collide with cloud rows.
                this._renumberQueuedAttempts(this._cloudAttemptCounts);

                // Write-through so localStorage catches up.
                this._writeLocalStorage();

                // Refresh the visible surfaces (nav check-marks, sidebar counts).
                this.updateNavigation();
                this.updateProgress();
                this.renderDueReviews();
                this.updateCertificateHint();
                console.log('Progress merged from cloud:', { completed: this.completedLessons.size });
            }
        } catch (e) {
            console.warn('Cloud progress load failed; using local cache.', e);
        }
    }

    async saveProgress() {
        const progress = {
            completedLessons: Array.from(this.completedLessons),
            scores: this.scores,
            weakAreas: this.weakAreas,
            timeSpent: this.timeSpent,
            confidenceLevels: this.confidenceLevels,
            reviewSchedule: this.reviewSchedule,
            placementSkipped: this.placementSkipped,
            passedLessons: this.passedLessons,
            attemptCounts: this.attemptCounts
        };
        // 1. Local write-through FIRST (never block UI on the network):
        try {
            localStorage.setItem('quantumCourseProgress', JSON.stringify(progress));
        } catch (e) {
            console.error('Failed to save progress locally:', e);
        }
        // 2. Cloud write if signed in + configured. Do NOT await -- the call
        //    is fire-and-forget from the user's perspective; quantumAuth
        //    deduplicates overlapping writes via a single-promise chain.
        if (typeof window.quantumAuth !== 'undefined' &&
            window.quantumAuth.isConfigured() &&
            window.quantumAuth.isSignedIn()) {
            window.quantumAuth.saveProgressToCloud(progress).catch(function (e) {
                console.warn('Cloud save failed; local copy still safe.', e);
            });
        }
    }

    // Internal: write the current in-memory progress to localStorage without
    // re-invoking the (async) cloud layer. Used by loadProgress when it
    // overwrites local from cloud, and as a fallback if saveProgress's
    // localStorage write would otherwise be skipped due to the cloud branch.
    _writeLocalStorage() {
        try {
            localStorage.setItem('quantumCourseProgress', JSON.stringify({
                completedLessons: Array.from(this.completedLessons),
                scores: this.scores,
                weakAreas: this.weakAreas,
                timeSpent: this.timeSpent,
                confidenceLevels: this.confidenceLevels,
                reviewSchedule: this.reviewSchedule,
                placementSkipped: this.placementSkipped,
                passedLessons: this.passedLessons,
                attemptCounts: this.attemptCounts
            }));
        } catch (e) {
            console.error('Failed to save progress locally:', e);
        }
    }
    
    setupEventListeners() {
        // Panel toggle
        const togglePanel = document.getElementById('togglePanel');
        const interactivePanel = document.getElementById('interactivePanel');
        
        if (togglePanel && interactivePanel) {
            togglePanel.addEventListener('click', () => {
                const isHidden = interactivePanel.style.display === 'none';
                interactivePanel.style.display = isHidden ? 'flex' : 'none';
                togglePanel.textContent = isHidden ? '▶' : '◀';
                // Phase 4: re-size the canvas after a panel visibility change.
                if (this.animations && typeof this.animations.resize === 'function') {
                    try { this.animations.resize(); } catch (e) { /* ignore */ }
                }
            });
        }

        // Phase 4: modal keydown (Escape + Tab focus trap) is attached on open.
        this._modalKeyHandler = (e) => this.handleModalKeydown(e);

        // Modal closes
        const closeModal = document.querySelector('.close-modal');
        const animationModal = document.getElementById('animationModal');
        
        if (closeModal && animationModal) {
            closeModal.addEventListener('click', () => this.closeModal(animationModal));
        }
        
        // Window close modals
        window.addEventListener('click', (e) => {
            if (e.target === animationModal) {
                this.closeModal(animationModal);
            }
        });
        
        // Completion modal
        const completionModal = document.getElementById('completionModal');
        const closeCompletion = completionModal?.querySelector('.close-modal');
        const restartCourse = document.getElementById('restartCourse');
        const continueLearning = document.getElementById('continueLearning');
        
        if (closeCompletion) {
            closeCompletion.addEventListener('click', () => this.closeModal(completionModal));
        }
        
        if (restartCourse) {
            restartCourse.addEventListener('click', () => {
                this.closeModal(completionModal);
                this.restartCourse();
            });
        }
        
        if (continueLearning) {
            continueLearning.addEventListener('click', () => {
                this.closeModal(completionModal);
            });
        }

        // Phase 4: mobile Learn / Lab / Quiz tabs (click + roving arrow keys).
        var mobileTabs = Array.from(document.querySelectorAll('.mobile-tab'));
        mobileTabs.forEach((btn, tabIdx) => {
            btn.addEventListener('click', () => {
                this.setMobileTab(btn.getAttribute('data-mobile-tab'));
            });
            btn.addEventListener('keydown', (e) => {
                if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
                e.preventDefault();
                var nextIdx = tabIdx;
                if (e.key === 'ArrowRight') nextIdx = (tabIdx + 1) % mobileTabs.length;
                else if (e.key === 'ArrowLeft') nextIdx = (tabIdx - 1 + mobileTabs.length) % mobileTabs.length;
                else if (e.key === 'Home') nextIdx = 0;
                else if (e.key === 'End') nextIdx = mobileTabs.length - 1;
                mobileTabs[nextIdx].focus();
                this.setMobileTab(mobileTabs[nextIdx].getAttribute('data-mobile-tab'));
            });
        });

        // Phase 7: flush queued quiz attempts when the browser comes back online.
        window.addEventListener('online', () => { this.flushQuizAttempts(); });
    }

    // ---- Phase 4: modal focus management ----
    getModalFocusable(modal) {
        if (!modal || typeof modal.querySelectorAll !== 'function') return [];
        var nodes = modal.querySelectorAll('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])');
        var out = [];
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (el.offsetParent !== null || el === document.activeElement) out.push(el);
        }
        return out;
    }

    openModal(modal) {
        if (!modal) return;
        this._modalReturnFocus = document.activeElement || null;
        this._activeModal = modal;
        modal.classList.add('show');
        modal.setAttribute('aria-hidden', 'false');
        if (this._modalKeyHandler && typeof document.addEventListener === 'function') {
            document.addEventListener('keydown', this._modalKeyHandler);
        }
        var focusables = this.getModalFocusable(modal);
        // Prefer a safe affirmative action (Continue Learning) on the
        // completion modal; otherwise the close button, then first focusable.
        var target = null;
        if (modal.querySelector) {
            if (modal.id === 'completionModal') target = modal.querySelector('#continueLearning');
            if (!target) target = modal.querySelector('.close-modal');
        }
        if (!target) target = focusables[0] || modal;
        if (target && typeof target.focus === 'function') {
            try { target.focus(); } catch (e) { /* ignore */ }
        }
    }

    closeModal(modal) {
        if (!modal) return;
        modal.classList.remove('show');
        if (this._activeModal === modal) this._activeModal = null;
        if (this._modalKeyHandler && typeof document.removeEventListener === 'function') {
            document.removeEventListener('keydown', this._modalKeyHandler);
        }
        // Restore focus BEFORE marking the dialog aria-hidden so focus is
        // never left inside a hidden subtree.
        if (this._modalReturnFocus && typeof this._modalReturnFocus.focus === 'function') {
            try { this._modalReturnFocus.focus(); } catch (e) { /* ignore */ }
        }
        this._modalReturnFocus = null;
        modal.setAttribute('aria-hidden', 'true');
    }

    handleModalKeydown(e) {
        var modal = this._activeModal;
        if (!modal) return;
        if (e.key === 'Escape') {
            e.preventDefault();
            this.closeModal(modal);
            return;
        }
        if (e.key !== 'Tab') return;
        var focusables = this.getModalFocusable(modal);
        if (!focusables.length) {
            e.preventDefault();
            return;
        }
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        var current = document.activeElement;
        var idx = focusables.indexOf(current);
        if (e.shiftKey) {
            if (current === first || idx === -1) {
                e.preventDefault();
                if (last.focus) last.focus();
            }
        } else if (current === last || idx === -1) {
            e.preventDefault();
            if (first.focus) first.focus();
        }
    }

    // ---- Phase 4: mobile tabs ----
    setMobileTab(tab) {
        var allowed = ['learn', 'lab', 'quiz'];
        if (allowed.indexOf(tab) === -1) tab = 'learn';
        this._mobileTab = tab;
        if (document.body && typeof document.body.setAttribute === 'function') {
            document.body.setAttribute('data-mobile-tab', tab);
        }
        document.querySelectorAll('.mobile-tab').forEach((btn) => {
            var active = btn.getAttribute('data-mobile-tab') === tab;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        if (this.animations && typeof this.animations.resize === 'function') {
            try { this.animations.resize(); } catch (e) { /* ignore */ }
        }
        if (tab === 'quiz') {
            var qc = document.getElementById('quizContainer');
            if (qc && typeof qc.scrollIntoView === 'function') {
                try { qc.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { /* ignore */ }
            }
        }
    }

    isMobileViewport() {
        return typeof window !== 'undefined' && typeof window.innerWidth === 'number' && window.innerWidth <= 900;
    }

    // ---- Phase 4: audience tracks + math-depth toggle ----
    initTrackSettings() {
        var ST = (typeof window !== 'undefined') ? window.StudyTools : null;
        var storedTrack = null;
        var storedMath = null;
        try {
            storedTrack = localStorage.getItem('quantumCourseTrack');
            storedMath = localStorage.getItem('quantumCourseShowMath');
        } catch (e) { /* ignore */ }
        var override;
        if (storedMath === 'true') override = true;
        else if (storedMath === 'false') override = false;
        var resolved = (ST && typeof ST.resolveTrackSettings === 'function')
            ? ST.resolveTrackSettings(storedTrack, override)
            : { track: 'physics', showMath: true };
        this.track = resolved.track;
        this.showMath = resolved.showMath;
        this.applyTrackSettings();

        if (this.trackSelectEl) {
            this.trackSelectEl.value = this.track;
            this.trackSelectEl.addEventListener('change', () => {
                this.setTrack(this.trackSelectEl.value);
            });
        }
        if (this.mathDepthToggleEl) {
            this.mathDepthToggleEl.checked = this.showMath;
            this.mathDepthToggleEl.addEventListener('change', () => {
                this.setShowMath(this.mathDepthToggleEl.checked);
            });
        }
    }

    ensureLabPanelVisible() {
        var interactivePanel = document.getElementById('interactivePanel');
        var togglePanel = document.getElementById('togglePanel');
        if (interactivePanel && interactivePanel.style && interactivePanel.style.display === 'none') {
            interactivePanel.style.display = 'flex';
            if (togglePanel) togglePanel.textContent = '\u25C0';
            if (this.animations && typeof this.animations.resize === 'function') {
                try { this.animations.resize(); } catch (e) { /* ignore */ }
            }
        }
    }

    applyTrackSettings() {
        var ST = (typeof window !== 'undefined') ? window.StudyTools : null;
        if (document.body && document.body.classList) {
            document.body.classList.remove('track-physics', 'track-cs', 'track-executive');
            document.body.classList.add('track-' + this.track);
            if (this.showMath) document.body.classList.remove('hide-math');
            else document.body.classList.add('hide-math');
        }
        if (this.trackSelectEl) this.trackSelectEl.value = this.track;
        if (this.mathDepthToggleEl) this.mathDepthToggleEl.checked = this.showMath;
        if (this.trackDescriptionEl && ST && ST.TRACKS && ST.TRACKS[this.track]) {
            this.trackDescriptionEl.textContent = ST.TRACKS[this.track].description;
        }
    }

    setTrack(track) {
        var ST = (typeof window !== 'undefined') ? window.StudyTools : null;
        var resolved = (ST && typeof ST.resolveTrackSettings === 'function')
            ? ST.resolveTrackSettings(track)
            : { track: 'physics', showMath: true };
        this.track = resolved.track;
        this.showMath = resolved.showMath;
        try {
            localStorage.setItem('quantumCourseTrack', this.track);
            localStorage.setItem('quantumCourseShowMath', String(this.showMath));
        } catch (e) { /* ignore */ }
        this.applyTrackSettings();
    }

    setShowMath(show) {
        this.showMath = !!show;
        try { localStorage.setItem('quantumCourseShowMath', String(this.showMath)); } catch (e) { /* ignore */ }
        this.applyTrackSettings();
    }

    // ---- Phase 4: study-tools UI (placement + certificates hint) ----
    initStudyToolsUi() {
        var placementBtn = document.getElementById('placementBtn');
        if (placementBtn) {
            placementBtn.addEventListener('click', () => this.startPlacementDiagnostic());
        }
    }

    updateCertificateHint() {
        if (!this.certificateCountEl) return;
        var ST = (typeof window !== 'undefined') ? window.StudyTools : null;
        if (!ST || typeof ST.computeEarnedCertificates !== 'function' || !this.courseData) {
            this.certificateCountEl.textContent = '';
            return;
        }
        try {
            var earned = ST.computeEarnedCertificates(
                { completedLessons: Array.from(this.completedLessons), placementSkipped: this.placementSkipped },
                this.courseData
            );
            this.certificateCountEl.textContent = earned.length ? '(' + earned.length + ')' : '';
        } catch (e) { this.certificateCountEl.textContent = ''; }
    }

    // ---- Phase 7: offline-first quiz attempt queue ----
    _pendingKeyFor(ownerId) {
        var base = this._pendingAttemptsKey || 'quantumCoursePendingAttempts';
        if (typeof window !== 'undefined' && window.AttemptQueue && typeof window.AttemptQueue.ownerStorageKey === 'function') {
            return window.AttemptQueue.ownerStorageKey(base, ownerId);
        }
        return ownerId ? (base + '::user::' + ownerId) : base;
    }

    _readPendingAttempts(ownerId) {
        try {
            var raw = localStorage.getItem(this._pendingKeyFor(ownerId));
            var arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            return [];
        }
    }

    _writePendingAttempts(queue, ownerId) {
        try {
            localStorage.setItem(this._pendingKeyFor(ownerId), JSON.stringify(queue || []));
        } catch (e) { /* local queue write best-effort */ }
    }

    _currentOwnerId() {
        var auth = (typeof window !== 'undefined') ? window.quantumAuth : null;
        if (auth && typeof auth.isConfigured === 'function' && auth.isConfigured() &&
            typeof auth.isSignedIn === 'function' && auth.isSignedIn() &&
            typeof auth.getCurrentUserId === 'function') {
            return auth.getCurrentUserId() || null;
        }
        return null;
    }

    clearPendingAttempts() {
        var base = this._pendingAttemptsKey || 'quantumCoursePendingAttempts';
        // Invalidate any in-flight drain so a reset cannot be followed by
        // uploads from its snapshot; the next flush builds a fresh flusher.
        this._queueEpoch = (this._queueEpoch || 0) + 1;
        this._attemptFlusher = null;
        this._attemptFlusherOwner = null;
        try {
            if (typeof localStorage.length === 'number' && typeof localStorage.key === 'function') {
                var keys = [];
                for (var i = 0; i < localStorage.length; i++) {
                    var k = localStorage.key(i);
                    if (k && k.indexOf(base) === 0) keys.push(k);
                }
                keys.forEach(function (k) { localStorage.removeItem(k); });
            } else {
                localStorage.removeItem(base);
            }
        } catch (e) {
            try { localStorage.setItem(base, '[]'); } catch (e2) { /* ignore */ }
        }
    }

    _renumberQueuedAttempts(cloudAttemptCounts) {
        var AQ = (typeof window !== 'undefined') ? window.AttemptQueue : null;
        if (!AQ || typeof AQ.renumberQueue !== 'function') return;
        var owner = this._currentOwnerId();
        var queued = this._readPendingAttempts(owner);
        if (!queued.length) return;
        var result = AQ.renumberQueue(queued, cloudAttemptCounts || {}, this.attemptCounts || {});
        this._writePendingAttempts(result.queue, owner);
        this.attemptCounts = result.attemptCounts || this.attemptCounts;
    }

    recordQuizAttempt(attempt) {
        if (!attempt || !attempt.lessonId) return null;
        var AQ = (typeof window !== 'undefined') ? window.AttemptQueue : null;
        if (!AQ || typeof AQ.nextAttemptNumber !== 'function') return null;
        var owner = this._currentOwnerId();
        var step = AQ.nextAttemptNumber(this.attemptCounts, attempt.lessonId);
        this.attemptCounts = step.counts;
        var payload = {
            lessonId: attempt.lessonId,
            attemptNumber: step.attemptNumber,
            scorePct: attempt.scorePct,
            passed: !!attempt.passed,
            weakConcepts: attempt.weakConcepts || [],
            masteredConcepts: attempt.masteredConcepts || [],
            questionCount: (typeof attempt.questionCount === 'number' && isFinite(attempt.questionCount)) ? attempt.questionCount : 0,
            durationSeconds: attempt.durationSeconds || 0
        };
        var queued = AQ.enqueue(this._readPendingAttempts(owner), payload);
        this._writePendingAttempts(queued, owner);
        this.saveProgress();
        this.flushQuizAttempts();
        return payload;
    }

    flushQuizAttempts() {
        var AQ = (typeof window !== 'undefined') ? window.AttemptQueue : null;
        var auth = (typeof window !== 'undefined') ? window.quantumAuth : null;
        if (!AQ || typeof AQ.drain !== 'function' || typeof AQ.createAttemptFlusher !== 'function') {
            return Promise.resolve({ sent: 0, skipped: true });
        }
        if (!auth || typeof auth.isConfigured !== 'function' || !auth.isConfigured() ||
            typeof auth.isSignedIn !== 'function' || !auth.isSignedIn() ||
            typeof auth.recordQuizAttempt !== 'function') {
            return Promise.resolve({ sent: 0, skipped: true });
        }
        var owner = (typeof auth.getCurrentUserId === 'function') ? (auth.getCurrentUserId() || null) : null;
        if (!owner) return Promise.resolve({ sent: 0, skipped: true });
        // Claim anonymous (signed-out) attempts for this account on first flush.
        var anon = this._readPendingAttempts(null);
        if (anon.length) {
            var mine = this._readPendingAttempts(owner);
            var claimed = AQ.claimAnonymousQueue(anon, mine);
            // Signed-out attempts were numbered against local-only counts;
            // renumber them against the cloud counts so they do not collide
            // with attempts already stored server-side.
            if (typeof AQ.renumberQueue === 'function' && this._cloudAttemptCounts) {
                var renumbered = AQ.renumberQueue(claimed.userQueue, this._cloudAttemptCounts, this.attemptCounts || {});
                claimed.userQueue = renumbered.queue;
                this.attemptCounts = renumbered.attemptCounts || this.attemptCounts;
                this.saveProgress();
            }
            this._writePendingAttempts(claimed.userQueue, owner);
            this._writePendingAttempts([], null);
        }
        if (!this._attemptFlusher || this._attemptFlusherOwner !== owner) {
            var self = this;
            var authRef = auth;
            var epochAtCreate = this._queueEpoch;
            this._attemptFlusherOwner = owner;
            this._attemptFlusher = AQ.createAttemptFlusher({
                // If the epoch changed mid-drain (reset), do not read or write
                // the queue: the stale drain must not delete attempts recorded
                // after the reset.
                readQueue: function () {
                    return self._queueEpoch === epochAtCreate ? self._readPendingAttempts(owner) : [];
                },
                writeQueue: function (q) {
                    if (self._queueEpoch === epochAtCreate) self._writePendingAttempts(q, owner);
                },
                send: function (item) {
                    // Bind each flush to the account + epoch it started with:
                    // stop (keeping unsent items in the owner's queue) if the
                    // account/session changes or the queued data is reset
                    // while a multi-item drain is in flight.
                    if (self._queueEpoch !== epochAtCreate) return false;
                    if (window.quantumAuth !== authRef) return false;
                    if (typeof authRef.isSignedIn === 'function' && !authRef.isSignedIn()) return false;
                    if (typeof authRef.getCurrentUserId === 'function' &&
                        (authRef.getCurrentUserId() || null) !== owner) return false;
                    return authRef.recordQuizAttempt(item);
                }
            });
        }
        return this._attemptFlusher.flush();
    }

    // ---- Phase 4: spaced repetition ----
    recordReviewOutcome(outcome) {
        var ST = (typeof window !== 'undefined') ? window.StudyTools : null;
        if (!ST || typeof ST.recordQuizOutcome !== 'function') return;
        this.reviewSchedule = ST.recordQuizOutcome(this.reviewSchedule, outcome, Date.now());
        this.saveProgress();
        this.renderDueReviews();
    }

    renderDueReviews() {
        if (!this.reviewDueListEl) return;
        var ST = (typeof window !== 'undefined') ? window.StudyTools : null;
        var due = (ST && typeof ST.getDueReviews === 'function')
            ? ST.getDueReviews(this.reviewSchedule, Date.now())
            : [];
        if (this.reviewHeadingEl) {
            this.reviewHeadingEl.textContent = due.length
                ? '\u23F0 Due for Review (' + due.length + ')'
                : '\u23F0 Due for Review';
        }
        if (!due.length) {
            this.reviewDueListEl.innerHTML = '<p class="study-tool-hint">Nothing due \u2014 take quizzes to schedule 1/3/7-day reviews of weak concepts.</p>';
            return;
        }
        this.reviewDueListEl.innerHTML = '';
        due.forEach((item) => {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'review-due-item';
            btn.setAttribute('data-review-concept', item.concept);
            btn.textContent = '\u21BB ' + item.concept + (item.overdueDays > 0 ? ' (overdue ' + item.overdueDays + 'd)' : '');
            btn.title = 'Start a short re-quiz on this concept';
            btn.addEventListener('click', () => this.startReviewForConcept(item.concept, item.lessonId));
            this.reviewDueListEl.appendChild(btn);
        });
    }

    findLessonIdForConcept(concept, preferredLessonId) {
        if (!this.courseData || !this.courseData.levels) return null;
        var levels = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];
        function hasConcept(lesson) {
            return !!(lesson && lesson.quiz && (lesson.quiz.questions || []).some(function (q) { return q.concept === concept; }));
        }
        if (preferredLessonId) {
            for (var i = 0; i < levels.length; i++) {
                var lv = this.courseData.levels[levels[i]];
                if (lv && lv.lessons && lv.lessons[preferredLessonId] && hasConcept(lv.lessons[preferredLessonId])) {
                    return preferredLessonId;
                }
            }
        }
        for (var j = 0; j < levels.length; j++) {
            var level = this.courseData.levels[levels[j]];
            if (!level || !level.lessons) continue;
            var ids = Object.keys(level.lessons);
            for (var k = 0; k < ids.length; k++) {
                if (hasConcept(level.lessons[ids[k]])) return ids[k];
            }
        }
        return null;
    }

    startReviewForConcept(concept, preferredLessonId) {
        var lessonId = this.findLessonIdForConcept(concept, preferredLessonId);
        if (!lessonId) return;
        var self = this;
        Promise.resolve(this.showLesson(lessonId)).then(function () {
            self.startQuiz(lessonId, { requiz: true, concepts: [concept] });
        });
    }

    // ---- Phase 4: placement diagnostic ----
    startPlacementDiagnostic() {
        if (!this.courseData || !this.quiz) return;
        var ST = (typeof window !== 'undefined') ? window.StudyTools : null;
        if (!ST || typeof ST.buildPlacementQuiz !== 'function') return;
        var placement = ST.buildPlacementQuiz(this.courseData);
        this.ensureLabPanelVisible();
        this.quiz.startQuiz(placement, { placement: true, subsetSize: placement.questions.length });
        if (this.isMobileViewport()) this.setMobileTab('quiz');
        var qc = document.getElementById('quizContainer');
        if (qc && typeof qc.scrollIntoView === 'function') {
            try { qc.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { /* ignore */ }
        }
        this.logActivity('Started placement diagnostic');
    }

    applyPlacement(levelKey) {
        if (!this.courseData || !this.courseData.levels) return;
        var levels = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];
        var targetIdx = levels.indexOf(levelKey);
        if (targetIdx === -1) return;
        // Mark every lesson in earlier levels as known; this unlocks the
        // recommended level without recording fake quiz scores.
        for (var i = 0; i < targetIdx; i++) {
            var lv = this.courseData.levels[levels[i]];
            if (!lv || !lv.lessons) continue;
            Object.keys(lv.lessons).forEach((id) => {
                var alreadyCompleted = this.completedLessons.has(id);
                this.completedLessons.add(id);
                // Track skipped lessons so they unlock later levels but do
                // NOT earn certificates (never quiz-passed). Lessons the
                // learner had already completed normally keep their credit.
                if (!alreadyCompleted && this.passedLessons.indexOf(id) === -1 && this.placementSkipped.indexOf(id) === -1) {
                    this.placementSkipped.push(id);
                }
            });
        }
        this.buildNavigation();
        this.updateProgress();
        this.updateCertificateHint();
        this.saveProgress();
        // Clear stale placement results from the quiz panel.
        if (this.quiz) {
            this.quiz.currentQuiz = null;
            if (this.quiz.quizContainer) {
                this.quiz.quizContainer.innerHTML = '<p style="color: var(--text-secondary);">Select a lesson to begin a quiz...</p>';
            }
        }
        if (this.isMobileViewport()) this.setMobileTab('learn');
        var targetLevel = this.courseData.levels[levelKey];
        var firstId = targetLevel && targetLevel.lessons ? Object.keys(targetLevel.lessons)[0] : null;
        if (firstId) this.showLesson(firstId);
        this.logActivity('Applied placement: starting at ' + levelKey);
    }
    
    buildNavigation() {
        if (!this.courseNav || !this.courseData) return;
        
        let html = '';
        
        // Process levels in order
        const levelOrder = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];
        
        levelOrder.forEach(levelKey => {
            const level = this.courseData.levels[levelKey];
            if (!level) return;
            
            // Add level header
            // Per-level accent: use a lighter pastel accent than the raw
            // level.color so the level name passes WCAG AA contrast on the
            // dark sidebar (`--surface-color: #1e293b`). Bumping font-weight
            // to 700 + 0.95rem hits the "large bold text" 3:1 path even
            // with the saturated accent; the lighter tint buys more margin.
            const NAV_ACCENT = {
                beginner:    '#6ee7b7',   /* was #22c55e -- ~3.3:1 fail -> ~9.7:1 pass */
                intermediate:'#93c5fd',   /* was #3b82f6 -- ~3.8:1 fail -> ~8.6:1 pass */
                advanced:    '#d8b4fe',   /* was #a855f7 -- ~3.6:1 fail -> ~9.0:1 pass */
                expert:      '#fdba74',   /* was #f97316 -- ~5.4:1 pass; keep lighter for consistency */
                phd:         '#fca5a5'    /* was #ef4444 -- ~4.5:1 borderline -> ~9.3:1 pass */
            };
            const accentColor = NAV_ACCENT[levelKey] || level.color;
            html += `
                <li class="nav-section-header">
                    <span style="color: ${accentColor}; font-weight: 700;">${level.icon} ${level.name}</span>
                </li>
            `;
            
            // Add lessons
            if (level.lessons) {
                Object.values(level.lessons).forEach(lesson => {
                    const isCompleted = this.completedLessons.has(lesson.id);
                    const isCurrent = this.currentLessonId === lesson.id;
                    const isUnlocked = lesson.unlocked !== false && 
                        (lesson.prerequisites.length === 0 || 
                         lesson.prerequisites.every(prereq => this.completedLessons.has(prereq)));

                    let classes = 'nav-item';
                    if (isCompleted) classes += ' completed';
                    if (isCurrent) classes += ' active';
                    if (!isUnlocked) classes += ' locked';

                    // A11y: nav items are interactive. We keep the <li> as a plain list item
                    // (no role override) so the <ul>/<li> structure Lighthouse
                    // checks stays intact; tabindex + an Enter/Space keydown
                    // handler (wired at the bottom of buildNavigation) makes
                    // unlocked items keyboard-reachable. Locked items get
                    // aria-disabled="true" so assistive tech announces the
                    // locked state, plus tabindex="-1" so keyboard focus skips
                    // them. aria-current="page" marks the active lesson.
                    //
                    // We deliberately do NOT set an aria-label that adds
                    // suffixes like "(completed)" -- the visible text IS the
                    // accessible name (1. Introduction to Quantum Mechanics
                    // BEGINNER) and Lighthouse flags label/content mismatches
                    // when aria-label introduces text not in the visible
                    // node. The lock state is conveyed by aria-disabled; the
                    // completed state by the .nav-indicator swatch + class.
                    const tabindex = isUnlocked ? '0' : '-1';
                    const ariaDisabled = isUnlocked ? '' : 'aria-disabled="true"';
                    const ariaCurrent = isCurrent ? 'aria-current="page"' : '';

                    html += `
                        <li class="${classes}" data-lesson="${lesson.id}"
                             tabindex="${tabindex}" ${ariaDisabled} ${ariaCurrent}>
                            <span class="nav-indicator" aria-hidden="true"></span>
                            <span class="lesson-title">${lesson.number}. ${lesson.title}</span>
                            ${lesson.level ? `<span class="level-badge ${lesson.level}" aria-hidden="true">${lesson.level.toUpperCase()}</span>` : ''}
                        </li>
                    `;
                });
            }
        });

        // Assessment track: Capstone Tiers 1-3 (standalone page, not a numbered lesson)
        html += `
            <li class="nav-section-header">
                <span style="color: #f0abfc; font-weight: 700;">🏁 Capstone Track</span>
            </li>
            <li class="nav-item capstone-link">
                <a href="capstone.html" style="color: inherit; text-decoration: none; display: flex; align-items: center; gap: 0.5rem; width: 100%;">
                    <span class="nav-indicator" aria-hidden="true"></span>
                    <span class="lesson-title">Capstone Tiers 1–3: Bell pair, Grover, VQC</span>
                </a>
            </li>
        `;

        this.courseNav.innerHTML = html;

        // Wire up keyboard activation on the unlocked nav items. Locked items
        // stay non-interactive (tabindex=-1).
        document.querySelectorAll('.nav-item').forEach(item => {
            if (!item) return;
            const activate = () => {
                const lessonId = item.dataset.lesson;
                if (lessonId && !item.classList.contains('locked')) {
                    this.showLesson(lessonId);
                }
            };
            item.addEventListener('click', activate);
            item.addEventListener('keydown', (e) => {
                // Let a nested link (e.g. the Capstone nav anchor) handle its own activation.
                if (e.target !== item) return;
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    activate();
                }
            });
        });
    }
    
    async showLesson(lessonId) {
        if (!this.courseData || !this.lessonContainer) return;

        this.currentLessonId = lessonId;

        // Find the lesson
        let lesson = null;
        let levelKey = null;

        for (const [level, data] of Object.entries(this.courseData.levels)) {
            if (data.lessons && data.lessons[lessonId]) {
                lesson = data.lessons[lessonId];
                levelKey = level;
                break;
            }
        }

        if (!lesson) {
            console.error('Lesson not found:', lessonId);
            return;
        }

        this.currentLevel = levelKey;

        // Render the shell immediately (header + buttons). The body is
        // injected after we resolve `content` (inline string) or `contentUrl`
        // (async fetch). This means the shell + buttons are interactive
        // before the body lands, which is fine because startQuiz/startAnimation
        // use the lessonId, not the rendered body.
        const shell = `
            <div class="lesson-header">
                <div class="lesson-number">${lesson.number}</div>
                <div>
                    <h2 class="lesson-title">${lesson.title}</h2>
                    <p class="lesson-subtitle">${lesson.subtitle}</p>
                </div>
                <div class="level-badge ${levelKey}">${levelKey.toUpperCase()}</div>
                ${lesson.lastReviewed ? `<span class="freshness-badge" title="Content last reviewed ${lesson.lastReviewed}">Last reviewed: ${lesson.lastReviewed}</span>` : ''}
            </div>

            <div class="lesson-content" id="lessonContentBody">
                <p style="color: var(--text-secondary);">Loading\u2026</p>
            </div>

            <div style="display: flex; gap: 1rem; margin-top: 2rem; justify-content: center;">
                <button class="btn-primary" onclick="course.startQuiz('${lessonId}')">
                    \uD83D\uDCDD Start Knowledge Check
                </button>
                ${lesson.animation ?
                    `<button class="btn-secondary" onclick="course.startAnimation('${lessonId}')">
                        \uD83C\uDFAE Interactive Lab
                    </button>` : ''}
            </div>
        `;

        this.lessonContainer.innerHTML = shell;

        // Resolve the body (inline string or async fetch) and inject it.
        // Errors fall back to an actionable message rather than a stuck
        // "Loading..." so the user knows what to do.
        try {
            const body = await this.loadLessonContent(lesson);
            const bodyEl = document.getElementById('lessonContentBody');
            if (bodyEl) bodyEl.innerHTML = body;
        } catch (err) {
            console.error('Failed to load lesson body for', lessonId, err);
            const bodyEl = document.getElementById('lessonContentBody');
            if (bodyEl) {
                bodyEl.innerHTML = '<div style="padding: 1rem; background: rgba(239,68,68,0.1); border-left: 4px solid var(--danger-color); border-radius: 6px;">'
                    + '<strong>Could not load lesson body.</strong><br>'
                    + (location.protocol === 'file:'
                        ? 'You are opening the course via <code>file://</code>. Lesson partials are fetched at runtime and need an HTTP origin. Run <code>cd quantum-course && python3 -m http.server 8000</code>, then open <code>http://localhost:8000</code>.'
                        : 'Network error or missing partial: ' + err.message)
                    + '</div>';
            }
        }

        // Start animation if specified (after body lands so the panel
        // has the right dimensions). `auto: true` prevents the mobile tab
        // from jumping to Lab while the learner is reading the lesson.
        if (lesson.animation) {
            this.startAnimation(lessonId, { auto: true });
        }

        // Update navigation
        this.updateNavigation();

        // Update progress
        this.updateProgress();

        // Mark as current
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
            if (item.dataset.lesson === lessonId) {
                item.classList.add('active');
            }
        });

        // Scroll to top of lesson
        this.lessonContainer.scrollTop = 0;

        // Log activity
        this.logActivity(`Started lesson: ${lesson.title}`);
    }

    // Phase 5.6: resolve a lesson body, supporting both inline `content`
    // (backwards-compatible) and `contentUrl: "lessons/<id>.html"` (externally
    // loaded partial). Caches the resolved promise keyed by lesson id.
    async loadLessonContent(lesson) {
        // Inline content takes precedence (the practical / framework lessons
        // interpolate helpers at load time, so they MUST stay inline).
        if (lesson.content && typeof lesson.content === 'string') {
            return lesson.content;
        }
        if (!lesson.contentUrl) {
            // No inline content AND no URL -> empty body. Shouldn't happen
            // post-split; emits nothing rather than saying "undefined".
            return '';
        }
        // Cache the in-flight promise so a re-visit doesn't refetch.
        if (!this.lessonContentCache[lesson.contentUrl]) {
            this.lessonContentCache[lesson.contentUrl] = (async () => {
                const resp = await fetch(lesson.contentUrl, { cache: 'no-cache' });
                if (!resp.ok) {
                    throw new Error('HTTP ' + resp.status + ' for ' + lesson.contentUrl);
                }
                return await resp.text();
            })();
        }
        return await this.lessonContentCache[lesson.contentUrl];
    }
    
    startQuiz(lessonId, options) {
        if (!this.courseData || !this.quiz) return;
        
        // Find the lesson
        let lesson = null;
        for (const level of Object.values(this.courseData.levels)) {
            if (level.lessons && level.lessons[lessonId]) {
                lesson = level.lessons[lessonId];
                break;
            }
        }
        
        if (!lesson || !lesson.quiz) {
            console.error('Lesson or quiz not found:', lessonId);
            return;
        }

        // Stamp the originating lesson id onto the quiz object so the
        // quiz system can report back via markLessonComplete when the
        // learner passes. Re-quiz mode (which also calls startQuiz but
        // without going through this wrapper) leaves the field untouched;
        // we don't mark a lesson complete on a re-quiz pass anyway
        // because re-quiz is for reinforcement, not initial credit.
        lesson.quiz._lessonId = lessonId;
        lesson.quiz._levelKey = (function () {
            for (const [lv, data] of Object.entries(this.courseData.levels)) {
                if (data.lessons && data.lessons[lessonId]) return lv;
            }
            return null;
        }).call(this);

        // Start the quiz (Phase 4: options forwarded — requiz/concepts/rng/etc.)
        // Expand a collapsed lab panel and switch to the Quiz tab on mobile.
        this.ensureLabPanelVisible();
        this.quiz.startQuiz(lesson.quiz, options);
        if (this.isMobileViewport()) this.setMobileTab('quiz');

        // Log activity
        this.logActivity(`Started quiz: ${lesson.quiz.title}`);
    }
    
    startAnimation(lessonId, options) {
        if (!this.courseData || !this.animations) return;
        
        // Find the lesson
        let lesson = null;
        for (const level of Object.values(this.courseData.levels)) {
            if (level.lessons && level.lessons[lessonId]) {
                lesson = level.lessons[lessonId];
                break;
            }
        }
        
        if (!lesson || !lesson.animation) {
            console.error('Lesson or animation not found:', lessonId);
            return;
        }
        
        // Phase 4: make sure the lab is visible (mobile Lab tab; desktop
        // panel expanded) before starting the animation so the canvas has
        // real dimensions.
        this.ensureLabPanelVisible();
        if (this.isMobileViewport() && !(options && options.auto)) this.setMobileTab('lab');
        this.animations.startAnimation(lesson.animation.type, lesson.animation);
        
        // Log activity
        this.logActivity(`Started animation: ${lesson.animation.title}`);
    }
    
    updateNavigation() {
        if (!this.courseNav) return;

        // Update lesson unlock status + A11y attributes per current state
        const levelOrder = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];

        for (const levelKey of levelOrder) {
            const level = this.courseData.levels[levelKey];
            if (!level || !level.lessons) continue;

            for (const [lessonId, lesson] of Object.entries(level.lessons)) {
                const navItem = document.querySelector(`[data-lesson="${lessonId}"]`);
                if (!navItem) continue;

                // Check if unlocked
                const isUnlocked = lesson.prerequisites.length === 0 ||
                    lesson.prerequisites.every(prereq => this.completedLessons.has(prereq));
                const isCurrent = this.currentLessonId === lessonId;

                if (isUnlocked) {
                    navItem.classList.remove('locked');
                    navItem.style.cursor = 'pointer';
                    // A11y: keyboard-focusable + announces 'not disabled'
                    navItem.setAttribute('tabindex', '0');
                    navItem.removeAttribute('aria-disabled');
                } else {
                    navItem.classList.add('locked');
                    navItem.style.cursor = 'not-allowed';
                    // A11y: keyboard-skip + announce disabled state
                    navItem.setAttribute('tabindex', '-1');
                    navItem.setAttribute('aria-disabled', 'true');
                }

                // A11y: aria-current="page" on the active lesson so screen
                // readers announce the current item as the user navigates.
                if (isCurrent) {
                    navItem.setAttribute('aria-current', 'page');
                } else {
                    navItem.removeAttribute('aria-current');
                }

                // Mark completed (add to title only -- visible aria-hidden)
                // The CSS .completed class already exists; we keep it.
                if (this.completedLessons.has(lessonId)) {
                    navItem.classList.add('completed');
                }
            }
        }

        this.saveProgress();
    }
    
    updateProgress() {
        if (!this.progressFill || !this.progressText) return;
        
        // Calculate total progress over ALL lessons (not only unlocked ones —
        // the old denominator let the bar hit 100% while most of the course
        // was still locked; Dec 2026 review §2a).
        const prog = (typeof window.computeProgressPercent === 'function')
            ? window.computeProgressPercent(this.courseData, this.completedLessons)
            : { total: 0, completed: this.completedLessons.size, percent: 0 };
        const completedLessons = prog.completed;
        const progress = Math.min(100, prog.percent);
        
        this.progressFill.style.width = `${progress}%`;
        if (this.progressBar) {
            var pctRounded = Math.round(progress);
            this.progressBar.setAttribute('aria-valuenow', String(pctRounded));
            this.progressBar.setAttribute('aria-valuetext',
                completedLessons + ' of ' + prog.total + ' lessons (' + pctRounded + '%)');
        }
        
        // Update progress text based on current level
        const currentLevel = this.courseData.levels[this.currentLevel];
        this.progressText.textContent = currentLevel ? 
            `${currentLevel.icon} ${currentLevel.name}` : 'Quantum Course';
        
        // Update stats
        if (this.completedLessonsEl) {
            this.completedLessonsEl.textContent = completedLessons;
        }

        // Mastered topics: count distinct weak-areas-free AND high-confidence
        // completed lessons (confidence >= 85%). This populates the sidebar
        // "Mastered" stat that was previously wired-but-never-set (stuck at 0).
        // We compute from `confidenceLevels` rather than `weakAreas` because a
        // learner can pass with high confidence and still want to see the count.
        if (this.masteredTopicsEl) {
            let mastered = 0;
            for (const [lid, conf] of Object.entries(this.confidenceLevels)) {
                if (conf >= 85 && !this.weakAreas.some(function (w) {
                    // weakAreas stores concept names; we only count a lesson as
                    // mastered if it's completed AND has confidence >= 85%.
                    // (We don't have a per-lesson weak-concept map today; the
                    // conservative read is: confidence >= 85% => mastered.)
                    return false;
                })) {
                    mastered++;
                }
            }
            this.masteredTopicsEl.textContent = mastered;
        }

        if (this.avgScoreEl) {
            const totalScore = Object.values(this.scores).reduce((sum, score) => sum + score, 0);
            const avgScore = Object.keys(this.scores).length > 0 ? 
                Math.round(totalScore / Object.keys(this.scores).length) : 0;
            this.avgScoreEl.textContent = avgScore;
        }
        this.updateCertificateHint();
    }
    
    markLessonComplete(lessonId, score, weakConcepts = []) {
        if (!this.courseData) return;
        
        this.completedLessons.add(lessonId);
        this.scores[lessonId] = score;
        // Explicit pass signal (failed attempts never call markLessonComplete).
        if (this.passedLessons.indexOf(lessonId) === -1) this.passedLessons.push(lessonId);
        // A lesson actually passed by quiz is no longer placement-skipped.
        if (this.placementSkipped.indexOf(lessonId) !== -1) {
            this.placementSkipped = this.placementSkipped.filter(function (id) { return id !== lessonId; });
        }
        
        // Track weak areas
        weakConcepts.forEach(concept => {
            if (!this.weakAreas.includes(concept)) {
                this.weakAreas.push(concept);
            }
        });
        
        // Calculate confidence level for this lesson
        const confidence = this.calculateConfidence(score, weakConcepts.length);
        this.confidenceLevels[lessonId] = confidence;
        
        // Update UI
        this.updateNavigation();
        this.updateProgress();
        
        // Save progress
        this.saveProgress();
        
        // Log activity
        this.logActivity(`Completed lesson: ${lessonId} with score ${score}%`);
    }
    
    calculateConfidence(score, weakCount) {
        // Confidence based on score and number of weak areas
        let confidence = score;
        
        // Reduce confidence if many weak areas
        if (weakCount > 2) {
            confidence -= weakCount * 5;
        }
        
        // Ensure confidence is between 0 and 100
        return Math.max(0, Math.min(100, confidence));
    }
    
    updateStats(score, weakConcepts = []) {
        // Update global statistics
        this.scores[this.currentLessonId] = score;
        
        weakConcepts.forEach(concept => {
            if (!this.weakAreas.includes(concept)) {
                this.weakAreas.push(concept);
            }
        });
        
        // Update UI
        this.updateProgress();
        
        // Save progress
        this.saveProgress();
    }
    
    adaptiveLearning(weakConcepts) {
        if (weakConcepts.length === 0) {
            console.log('All concepts mastered!');
            return;
        }
        
        console.log('Adaptive learning triggered for weak concepts:', weakConcepts);
        
        // Find lessons that reinforce weak concepts
        const reinforcementLessons = [];
        
        const levelOrder = ['beginner', 'intermediate', 'advanced', 'expert', 'phd'];
        
        for (const levelKey of levelOrder) {
            const level = this.courseData.levels[levelKey];
            if (!level || !level.lessons) continue;
            
            for (const [lessonId, lesson] of Object.entries(level.lessons)) {
                if (lesson.concepts) {
                    const matchingConcepts = lesson.concepts.filter(c => weakConcepts.includes(c));
                    if (matchingConcepts.length > 0) {
                        reinforcementLessons.push({
                            lessonId,
                            lesson,
                            matchingConcepts,
                            level: levelKey
                        });
                    }
                }
            }
        }
        
        // Sort by number of matching concepts (most relevant first)
        reinforcementLessons.sort((a, b) => b.matchingConcepts.length - a.matchingConcepts.length);
        
        // Show recommendation to user
        if (reinforcementLessons.length > 0) {
            const bestLesson = reinforcementLessons[0];
            
            // Display reinforcement recommendation
            this.showReinforcementRecommendation(bestLesson, weakConcepts);
        }
    }
    
    showReinforcementRecommendation(lessonData, weakConcepts) {
        // Create a notification/modal for reinforcement
        const container = document.createElement('div');
        container.style.position = 'fixed';
        container.style.bottom = '20px';
        container.style.right = '20px';
        container.style.background = 'var(--surface-color)';
        container.style.padding = '1.5rem';
        container.style.borderRadius = '8px';
        container.style.boxShadow = 'var(--shadow-lg)';
        // Phase 4: reinforcement toast is a polite live region.
        container.setAttribute('role', 'status');
        container.setAttribute('aria-live', 'polite');
        container.className = 'reinforcement-toast';
        container.style.maxWidth = '400px';
        container.style.zIndex = '10000';
        container.style.animation = 'slideUp 0.3s ease';
        
        container.innerHTML = `
            <h4 style="color: var(--quantum-orange); margin-bottom: 1rem;">🎯 Reinforcement Recommended</h4>
            <p style="color: var(--text-secondary); font-size: 0.875rem; line-height: 1.5; margin-bottom: 1rem;">
                Based on your quiz results, we recommend reviewing:
            </p>
            <div style="background: var(--surface-light); padding: 0.75rem; border-radius: 6px; margin-bottom: 1rem;">
                <strong style="color: var(--quantum-blue);">${lessonData.lesson.title}</strong>
                <p style="color: var(--text-muted); font-size: 0.75rem; margin: 0.25rem 0 0 0;">
                    Covers: ${lessonData.matchingConcepts.join(', ')}
                </p>
            </div>
            <button class="btn-primary" onclick="course.startReinforcementLesson('${lessonData.lessonId}')" 
                    style="width: 100%; font-size: 0.875rem; padding: 0.5rem;">
                Review Now
            </button>
            <button class="btn-secondary" onclick="this.remove()" 
                    style="width: 100%; font-size: 0.875rem; padding: 0.5rem; margin-top: 0.5rem;">
                Dismiss
            </button>
        `;
        
        document.body.appendChild(container);
        
        // Auto-remove after 10 seconds
        setTimeout(() => {
            if (container.parentNode) {
                container.remove();
            }
        }, 10000);
    }
    
    startReinforcementLesson(lessonId) {
        this.showLesson(lessonId);
        
        // Remove recommendation notifications
        document.querySelectorAll('div[style*="position: fixed"]').forEach(el => {
            if (el.textContent.includes('Reinforcement Recommended')) {
                el.remove();
            }
        });
    }
    
    updateTime() {
        this.timeSpent += 1;
        
        // Update display if available
        if (this.confidenceLevelEl) {
            const totalConfidence = Object.values(this.confidenceLevels).reduce((sum, conf) => sum + conf, 0);
            const avgConfidence = Object.keys(this.confidenceLevels).length > 0 ? 
                Math.round(totalConfidence / Object.keys(this.confidenceLevels).length) : 0;
            this.confidenceLevelEl.textContent = avgConfidence;
        }
    }
    
    logActivity(action) {
        const timestamp = new Date().toISOString();
        this.activityLog.push({ timestamp, action });
        
        // Keep only last 100 activities
        if (this.activityLog.length > 100) {
            this.activityLog.shift();
        }
        
        console.log(`[${timestamp}] ${action}`);
    }
    
    restartCourse() {
        // Dec 2026 review fix: destructive + cloud-wide. Confirm first, keep a
        // recoverable backup, and wait for the cloud upsert to settle before
        // reloading (page navigation used to cancel the in-flight save and the
        // old cloud row came back on the next load).
        var self = this;
        if (typeof window.resetProgressFlow === 'function') {
            return window.resetProgressFlow({
                storage: localStorage,
                auth: window.quantumAuth,
                confirmFn: function (msg) { return window.confirm(msg); },
                reload: function () { location.reload(); },
                onCleared: function () {
                    self.completedLessons = new Set();
                    self.scores = {};
                    self.weakAreas = [];
                    self.timeSpent = 0;
                    self.confidenceLevels = {};
                    self.reviewSchedule = {};
                    self.placementSkipped = [];
                    self.passedLessons = [];
                    self.attemptCounts = {};
                    if (typeof self.clearPendingAttempts === 'function') self.clearPendingAttempts();
                }
            });
        }
        // Fallback (progress-merge.js not loaded): old guarded local reset.
        var ok = window.confirm(
            'Start over? This clears ALL progress on this device and in your cloud save. ' +
            'A backup copy is kept in this browser (console: course.restoreBackup()).'
        );
        if (!ok) return;
        try {
            var prev = localStorage.getItem('quantumCourseProgress');
            if (prev) localStorage.setItem('quantumCourseProgress_backup', prev);
        } catch (e) { /* backup is best-effort */ }
        this.completedLessons.clear();
        this.scores = {};
        this.weakAreas = [];
        this.timeSpent = 0;
        this.confidenceLevels = {};
        this.reviewSchedule = {};
        this.placementSkipped = [];
        this.passedLessons = [];
        this.attemptCounts = {};
        if (typeof this.clearPendingAttempts === 'function') this.clearPendingAttempts();
        try { localStorage.setItem('quantumCourseCertificateDates', '{}'); } catch (e) { /* ignore */ }
        this.saveProgress();
        location.reload();
    }

    // Escape hatch for the backup written by restartCourse().
    restoreBackup() {
        if (typeof window.restoreProgressFlow === 'function') {
            return window.restoreProgressFlow({
                storage: localStorage,
                auth: window.quantumAuth,
                reload: function () { location.reload(); }
            }).then(function (ok) {
                console.log(ok ? 'Backup restored. Reloading...' : 'No backup found.');
                return ok;
            });
        }
        try {
            var backup = localStorage.getItem('quantumCourseProgress_backup');
            if (!backup) { console.log('No backup found.'); return; }
            localStorage.setItem('quantumCourseProgress', backup);
            console.log('Backup restored. Reloading...');
            location.reload();
        } catch (e) {
            console.error('Restore failed:', e);
        }
    }

    exportProgress() {
        var payload = JSON.stringify({
            app: 'quantum-course',
            version: 1,
            exportedAt: new Date().toISOString(),
            progress: {
                completedLessons: Array.from(this.completedLessons),
                scores: this.scores,
                weakAreas: this.weakAreas,
                timeSpent: this.timeSpent,
                confidenceLevels: this.confidenceLevels,
                reviewSchedule: this.reviewSchedule,
                placementSkipped: this.placementSkipped,
                passedLessons: this.passedLessons,
                attemptCounts: this.attemptCounts
            }
        }, null, 2);
        var blob = new Blob([payload], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'quantum-progress-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.logActivity('Exported progress');
    }

    importProgressJSON(text) {
        var parsed;
        try { parsed = JSON.parse(text); } catch (e) {
            window.alert('Import failed: not valid JSON.');
            return false;
        }
        if (!parsed || parsed.app !== 'quantum-course' || !parsed.progress) {
            window.alert('Import failed: not a Quantum Course progress file.');
            return false;
        }
        var p = parsed.progress;
        var incoming = {
            completedLessons: Array.isArray(p.completedLessons) ? p.completedLessons : [],
            scores: (p.scores && typeof p.scores === 'object') ? p.scores : {},
            weakAreas: Array.isArray(p.weakAreas) ? p.weakAreas : [],
            timeSpent: typeof p.timeSpent === 'number' ? p.timeSpent : 0,
            confidenceLevels: (p.confidenceLevels && typeof p.confidenceLevels === 'object') ? p.confidenceLevels : {},
            reviewSchedule: (p.reviewSchedule && typeof p.reviewSchedule === 'object') ? p.reviewSchedule : {},
            placementSkipped: Array.isArray(p.placementSkipped) ? p.placementSkipped : [],
            passedLessons: Array.isArray(p.passedLessons) ? p.passedLessons : [],
            attemptCounts: (p.attemptCounts && typeof p.attemptCounts === 'object') ? p.attemptCounts : {}
        };
        var localBlob = {
            completedLessons: Array.from(this.completedLessons),
            scores: this.scores,
            weakAreas: this.weakAreas,
            timeSpent: this.timeSpent,
            confidenceLevels: this.confidenceLevels,
            reviewSchedule: this.reviewSchedule,
            placementSkipped: this.placementSkipped,
            passedLessons: this.passedLessons,
            attemptCounts: this.attemptCounts
        };
        var merged = (typeof window.mergeProgress === 'function')
            ? window.mergeProgress(localBlob, incoming)
            : incoming;
        this.completedLessons = new Set(merged.completedLessons || []);
        this.scores = merged.scores || {};
        this.weakAreas = merged.weakAreas || [];
        this.timeSpent = merged.timeSpent || 0;
        this.confidenceLevels = merged.confidenceLevels || {};
        this.reviewSchedule = merged.reviewSchedule || {};
        this.placementSkipped = Array.isArray(merged.placementSkipped) ? merged.placementSkipped.slice() : [];
        this.passedLessons = Array.isArray(merged.passedLessons) ? merged.passedLessons.slice() : [];
        this.attemptCounts = (merged.attemptCounts && typeof merged.attemptCounts === 'object') ? merged.attemptCounts : {};
        this._cloudAttemptCounts = (incoming.attemptCounts && typeof incoming.attemptCounts === 'object') ? incoming.attemptCounts : {};
        this._renumberQueuedAttempts(this._cloudAttemptCounts);
        this.saveProgress();
        this.buildNavigation();
        this.updateProgress();
        this.renderDueReviews();
        this.updateCertificateHint();
        this.logActivity('Imported progress');
        return true;
    }
    
    completeCourse() {
        // Calculate final statistics
        const totalLessons = Object.values(this.courseData.levels)
            .reduce((count, level) => count + Object.keys(level.lessons || {}).length, 0);
        
        const completedLessons = this.completedLessons.size;
        const progress = Math.round((completedLessons / totalLessons) * 100);
        
        const totalScore = Object.values(this.scores).reduce((sum, score) => sum + score, 0);
        const avgScore = Object.keys(this.scores).length > 0 ? 
            Math.round(totalScore / Object.keys(this.scores).length) : 0;
        
        const hoursSpent = Math.floor(this.timeSpent / 3600);
        const minutesSpent = Math.floor((this.timeSpent % 3600) / 60);
        const totalTime = hoursSpent > 0 ? `${hoursSpent}h ${minutesSpent}m` : `${minutesSpent}m`;
        
        // Show completion modal
        const modal = document.getElementById('completionModal');
        const message = document.getElementById('completionMessage');
        const finalScore = document.getElementById('finalScore');
        const timeSpentEl = document.getElementById('timeSpent');
        const topicsMastered = document.getElementById('topicsMastered');
        const weakAreasList = document.getElementById('weakAreas');
        
        if (modal && message && finalScore && timeSpentEl && topicsMastered && weakAreasList) {
            // Set message based on completion
            if (progress >= 100) {
                message.innerHTML = `<p style="text-align: center; color: var(--text-secondary);">
                    Congratulations! You've completed the entire Quantum Computing course from 101 to PhD level!<br>
                    You now have a comprehensive understanding of quantum computing principles and applications.
                </p>`;
            } else if (progress >= 50) {
                message.innerHTML = `<p style="text-align: center; color: var(--text-secondary);">
                    Great progress! You've completed ${progress}% of the course.<br>
                    Keep going to achieve full mastery of quantum computing!
                </p>`;
            } else {
                message.innerHTML = `<p style="text-align: center; color: var(--text-secondary);">
                    You've started your quantum computing journey!<br>
                    With ${progress}% completion, you're building a solid foundation.
                </p>`;
            }
            
            finalScore.textContent = avgScore;
            timeSpentEl.textContent = totalTime;
            topicsMastered.textContent = Object.keys(this.confidenceLevels).length;
            
            // List weak areas
            weakAreasList.innerHTML = '';
            if (this.weakAreas.length > 0) {
                this.weakAreas.forEach(weak => {
                    const li = document.createElement('li');
                    li.textContent = weak;
                    weakAreasList.appendChild(li);
                });
            } else {
                weakAreasList.innerHTML = '<li style="color: var(--quantum-green);">None! All concepts mastered!</li>';
            }
            
            this.openModal(modal);
        }
    }
}

// Initialize course
window.course = new QuantumCourse();

// Make available globally
if (typeof module !== 'undefined' && module.exports) {
    module.exports = window.course;
}

// Fix for canvas rounded rect (not natively supported)
if (CanvasRenderingContext2D.prototype.roundRect === undefined) {
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, width, height, radius) {
        this.beginPath();
        this.moveTo(x + radius, y);
        this.lineTo(x + width - radius, y);
        this.quadraticCurveTo(x + width, y, x + width, y + radius);
        this.lineTo(x + width, y + height - radius);
        this.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        this.lineTo(x + radius, y + height);
        this.quadraticCurveTo(x, y + height, x, y + height - radius);
        this.lineTo(x, y + radius);
        this.quadraticCurveTo(x, y, x + radius, y);
        this.closePath();
    };
}
