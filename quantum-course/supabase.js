// =============================================================================
// Quantum Computing Course - Supabase auth + cloud sync layer (Phase A)
// =============================================================================
//
// Provides:
//   - window.quantumAuth.isConfigured()           -> bool  (have supabase URL/key)
//   - window.quantumAuth.isSignedIn()              -> bool  (any session, locally cached)
//   - window.quantumAuth.getCurrentUserId()        -> string|null
//   - window.quantumAuth.getCurrentUserEmail()     -> string|null
//   - window.quantumAuth.getCurrentUserMetadata()  -> {email, name, avatar_url, provider}
//   - window.quantumAuth.signInGoogle()            -> Promise<void> (OAuth redirect)
//   - window.quantumAuth.signInGithub()            -> Promise<void> (OAuth redirect)
//   - window.quantumAuth.signInEmail(email)        -> Promise<void> (magic link)
//   - window.quantumAuth.signOut()                 -> Promise<void>
//   - window.quantumAuth.loadProgressFromCloud()   -> Promise<object|null> (includes reviewSchedule, placementSkipped, passedLessons, attemptCounts)
//   - window.quantumAuth.saveProgressToCloud(p)    -> Promise<void>
//   - window.quantumAuth.recordQuizAttempt(a)      -> Promise<boolean> (true if inserted; false otherwise)
//   - window.quantumAuth.isAdmin()                 -> bool (app_metadata.role.course_admin === true)
//   - window.quantumAuth.listCohortProgress()      -> Promise<{rows, error}> (progress_admin_view)
//   - window.quantumAuth.getCohortPassRate(id)     -> Promise<{rows, error}> (cohort_pass_rate RPC)
//   - window.quantumAuth.onAuthChange(cb)          -> unsubscribe() (listener pattern)
//   - window.quantumAuth.renderAuthBar(container)  -> injects sign-in / signed-in UI
//
// Designed to be OFFLINE-FIRST and degrade gracefully:
//   - If window.QUANTUM_SUPABASE_CONFIG is blank (no Supabase project configured),
//     all methods return false / null / no-ops + isConfigured() = false, so the
//     course keeps working with localStorage alone.
//   - If the supabase-js CDN fails to load (offline), same: isConfigured()==true
//     but the actual client is null; all cloud calls no-op and main.js falls
//     back to localStorage.
//   - localStorage remains the PRIMARY store the client reads/writes on every
//     quiz pass; the cloud sync is a write-through + cross-device read layer.
//
// Load order (index.html):
//   <script src="supabase-config.js"></script>      -- window.QUANTUM_SUPABASE_CONFIG
//   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
//   ... the rest of the course ...
//   <script src="supabase.js"></script>             -- this file, before main.js
//   <script src="main.js"></script>
// =============================================================================

(function () {
    'use strict';

    var cfg = (typeof window.QUANTUM_SUPABASE_CONFIG !== 'undefined')
        ? window.QUANTUM_SUPABASE_CONFIG
        : { url: '', anonKey: '', providers: {} };

    var configured = !!(cfg && cfg.url && cfg.anonKey);
    var supabaseLibAvailable = !!(typeof window !== 'undefined' && window.supabase && typeof window.supabase.createClient === 'function');
    var client = null;
    if (configured && supabaseLibAvailable) {
        try {
            client = window.supabase.createClient(cfg.url, cfg.anonKey, {
                auth: {
                    // Persist the session in localStorage so a refresh keeps
                    // the user signed in. Default is `browser` storage anyway.
                    persistSession: true,
                    autoRefreshToken: true,
                    detectSessionInUrl: true   // <-- auto-handles OAuth callback URL
                }
            });
        } catch (e) {
            console.error('Supabase init failed:', e);
            client = null;
        }
    } else if (configured && !supabaseLibAvailable) {
        // Config is set but the CDN script didn't load (offline / ad-blocker).
        // Course keeps working on localStorage; cloud sync silently no-ops.
        console.warn('QUANTUM_SUPABASE_CONFIG set but @supabase/supabase-js did not load. Cloud sync disabled; running on localStorage only.');
    }

    // ---- internal state ----
    var currentSession = null;
    var authListeners = [];
    var lastSaveInFlight = null;  // promise chain for dedup of overlapping save requests

    // ---- helpers ----
    function emitAuthChange(session) {
        currentSession = session;
        authListeners.forEach(function (cb) {
            try { cb(!!session); } catch (e) { console.warn('auth listener threw', e); }
        });
    }

    // Async: get the current session (promisified version of getSession).
    // Caches to currentSession on resolve.
    async function refreshSession() {
        if (!client) return null;
        try {
            var r = await client.auth.getSession();
            currentSession = (r && r.data && r.data.session) || null;
            return currentSession;
        } catch (e) {
            console.warn('getSession failed', e);
            return null;
        }
    }

    // Subscribe to supabase onAuthStateChange if client is up.
    if (client) {
        client.auth.onAuthStateChange(function (_event, session) {
            emitAuthChange(session);
        });
        // Best-effort initial sync (don't block course init on it).
        refreshSession().then(function (s) { emitAuthChange(s); });
    }

    // =============================================================================
    // Public API surface
    // =============================================================================
    var quantumAuth = {
        // -------- configuration & availability --------
        isConfigured: function () {
            return !!(configured && client);
        },

        // -------- session getters (sync; returns cached state) --------
        isSignedIn: function () {
            return !!(currentSession && currentSession.user);
        },
        getCurrentUserId: function () {
            return (currentSession && currentSession.user && currentSession.user.id) || null;
        },
        getCurrentUserEmail: function () {
            var u = currentSession && currentSession.user;
            return u && (u.email || (u.user_metadata && u.user_metadata.email)) || null;
        },
        getCurrentUserMetadata: function () {
            var u = currentSession && currentSession.user;
            if (!u) return null;
            var meta = u.user_metadata || {};
            var providerName = u.app_metadata && u.app_metadata.provider;
            return {
                id: u.id,
                email: u.email || meta.email || null,
                name: meta.full_name || meta.name || meta.user_name || null,
                avatar_url: meta.avatar_url || meta.picture || null,
                provider: providerName || null
            };
        },

        // Admin claim check (JWT app_metadata.role.course_admin === true).
        // This is a UX gate only: progress_admin_view and cohort_pass_rate
        // enforce the same claim server-side (see supabase/schema.sql).
        isAdmin: function () {
            var u = currentSession && currentSession.user;
            return !!(u && u.app_metadata && u.app_metadata.role && u.app_metadata.role.course_admin === true);
        },

        // -------- sign-in (all redirect / async) --------
        async signInGoogle() {
            if (!client) return;
            var opts = (cfg.oauthOptions && cfg.oauthOptions.google) || {};
            return client.auth.signInWithOAuth({
                provider: 'google',
                options: { redirectTo: window.location.origin + window.location.pathname, scopes: opts.scopes }
            });
        },
        async signInGithub() {
            if (!client) return;
            var opts = (cfg.oauthOptions && cfg.oauthOptions.github) || {};
            return client.auth.signInWithOAuth({
                provider: 'github',
                options: { redirectTo: window.location.origin + window.location.pathname, scopes: opts.scopes }
            });
        },
        async signInEmail(email) {
            if (!client) return;
            return client.auth.signInWithOtp({
                email: email,
                options: { emailRedirectTo: window.location.origin + window.location.pathname }
            });
        },
        async signOut() {
            if (!client) return;
            try {
                await client.auth.signOut();
                emitAuthChange(null);
            } catch (e) {
                console.error('signOut failed', e);
            }
        },

        // -------- listener pattern --------
        onAuthChange: function (cb) {
            authListeners.push(cb);
            // Fire once immediately with current state so callers don't need
            // a separate "now" check; this is the common subscribe-and-init
            // pattern.
            try { cb(!!currentSession); } catch (e) {}
            return function unsubscribe() {
                authListeners = authListeners.filter(function (fn) { return fn !== cb; });
            };
        },

        // -------- cloud progress save / load --------
        //
        // buildProgressRow(blob) -> the row the SQL schema expects, populated
        // from the localStorage-shaped blob main.js already produces.
        // Keep the shape in sync with main.js saveProgress().
        buildProgressRow: function (blob) {
            blob = blob || {};
            return {
                user_id: this.getCurrentUserId(),
                completed_lessons: blob.completedLessons || [],
                scores: blob.scores || {},
                weak_areas: blob.weakAreas || [],
                time_spent_seconds: blob.timeSpent || 0,
                confidence_levels: blob.confidenceLevels || {},
                blob: blob       // verbatim envelope for forensics / migrations
            };
        },

        async loadProgressFromCloud() {
            if (!client || !this.isSignedIn()) return null;
            var uid = this.getCurrentUserId();
            try {
                // RLS guarantees we only see our own row; use a single() that
                // tolerates "no row yet" (user just signed in via OAuth, trigger
                // may not have run if they used OAuth-not-email-inserted path).
                var res = await client
                    .from('progress')
                    .select('*')
                    .eq('user_id', uid)
                    .limit(1)
                    .maybeSingle();
                if (res.error) {
                    console.warn('loadProgressFromCloud error', res.error);
                    return null;
                }
                if (!res.data) return null;
                var blob = (res.data.blob && typeof res.data.blob === 'object') ? res.data.blob : {};
                // Translate back to the shape localStorage uses.
                return {
                    completedLessons: res.data.completed_lessons || [],
                    scores:           res.data.scores || {},
                    weakAreas:        res.data.weak_areas || [],
                    timeSpent:        res.data.time_spent_seconds || 0,
                    confidenceLevels: res.data.confidence_levels || {},
                    // Phase 4: newer fields live in the verbatim blob envelope.
                    reviewSchedule: (blob.reviewSchedule && typeof blob.reviewSchedule === 'object') ? blob.reviewSchedule : {},
                    placementSkipped: Array.isArray(blob.placementSkipped) ? blob.placementSkipped : [],
                    passedLessons: Array.isArray(blob.passedLessons) ? blob.passedLessons : [],
                    attemptCounts: (blob.attemptCounts && typeof blob.attemptCounts === 'object') ? blob.attemptCounts : {}
                };
            } catch (e) {
                console.warn('loadProgressFromCloud failed', e);
                return null;
            }
        },

        async saveProgressToCloud(blob) {
            if (!client || !this.isSignedIn()) return;
            var row = this.buildProgressRow(blob);
            if (!row.user_id) return;
            // Dedup overlapping writes: if a save is already in flight, chain
            // the next one to fire after it (avoids ThrottledError spam).
            var self = this;
            var doSave = async function () {
                try {
                    var res = await client
                        .from('progress')
                        .upsert(row, { onConflict: 'user_id' });
                    if (res.error) {
                        // 409 / unicity violation should not happen with RLS +
                        // onConflict; surface as a soft warning so the user is
                        // never blocked.
                        console.warn('saveProgressToCloud error', res.error);
                    }
                } catch (e) {
                    console.warn('saveProgressToCloud failed', e);
                }
            };
            if (lastSaveInFlight) {
                lastSaveInFlight = lastSaveInFlight.then(doSave, doSave);
            } else {
                lastSaveInFlight = doSave().finally(function () {
                    lastSaveInFlight = null;
                });
            }
            return lastSaveInFlight;
        },

        // Audit-trail write. See supabase/schema.sql `quiz_attempts` table.
        // attempt = { lessonId, attemptNumber, scorePct, passed, weakConcepts,
        //             masteredConcepts, questionCount, durationSeconds }
        // Returns true when the row was written, false otherwise (so the
        // offline attempt queue knows whether to keep the item).
        async recordQuizAttempt(attempt) {
            if (!client || !this.isSignedIn()) return false;
            var uid = this.getCurrentUserId();
            try {
                var res = await client.from('quiz_attempts').insert({
                    user_id: uid,
                    lesson_id: attempt.lessonId,
                    attempt_number: attempt.attemptNumber || 1,
                    score_pct: attempt.scorePct,
                    passed: !!attempt.passed,
                    weak_concepts: attempt.weakConcepts || [],
                    mastered_concepts: attempt.masteredConcepts || [],
                    question_count: attempt.questionCount,
                    duration_seconds: attempt.durationSeconds || 0
                });
                if (res && res.error) {
                    console.warn('recordQuizAttempt error', res.error);
                    return false;
                }
                return true;
            } catch (e) {
                console.warn('recordQuizAttempt failed', e);
                return false;
            }
        },

        // -------- instructor / cohort dashboard (admin claim required server-side) --------
        async listCohortProgress() {
            if (!client || !this.isSignedIn()) return { rows: [], error: 'not signed in' };
            try {
                var res = await client
                    .from('progress_admin_view')
                    .select('*')
                    .order('completed_count', { ascending: false })
                    .limit(500);
                if (res.error) return { rows: [], error: res.error.message || String(res.error) };
                return { rows: res.data || [], error: null };
            } catch (e) {
                return { rows: [], error: e && e.message ? e.message : String(e) };
            }
        },

        async getCohortPassRate(lessonId) {
            if (!client || !this.isSignedIn()) return { rows: [], error: 'not signed in' };
            try {
                var res = await client.rpc('cohort_pass_rate', { target_lesson: lessonId });
                if (res.error) return { rows: [], error: res.error.message || String(res.error) };
                return { rows: res.data || [], error: null };
            } catch (e) {
                return { rows: [], error: e && e.message ? e.message : String(e) };
            }
        },

        // -------- UI: render the auth-bar into a container --------
        // Pure DOM construction, no framework. The container is expected to
        // be a small element in the header; we populate it with either
        // sign-in buttons (when signed out) or a signed-in pill (when signed in),
        // plus a tiny "cloud-sync" status indicator.
        renderAuthBar: function (container) {
            if (!container) return;
            var self = this;
            var unsubscribe = this.onAuthChange(function (signedIn) {
                self._renderAuthBarInto(container, signedIn);
            });
            // Initial paint; onAuthChange fires once for us immediately.
            this._renderAuthBarInto(container, this.isSignedIn());
            // Stash unsubscribe on the container for cleanup if needed.
            container._qaUnsub = unsubscribe;
        },

        _renderAuthBarInto: function (container, signedIn) {
            // Common inline styles so we don't need a CSS rule for this.
            var baseButton = 'background: var(--primary-color); color: white; border: none; padding: 0.4rem 0.75rem; border-radius: 6px; cursor: pointer; font-size: 0.8rem; font-weight: 600; display: inline-flex; align-items: center; gap: 0.4rem;';
            var baseInput   = 'background: var(--surface-light); color: var(--text-primary); border: 1px solid var(--border-color); padding: 0.4rem 0.6rem; border-radius: 6px; font-size: 0.8rem;';
            var basePill    = 'background: var(--surface-light); color: var(--text-primary); border: 1px solid var(--border-color); padding: 0.4rem 0.75rem; border-radius: 18px; font-size: 0.8rem; display: inline-flex; align-items: center; gap: 0.5rem;';
            var dotOnStyle  = 'width: 8px; height: 8px; border-radius: 50%; background: var(--quantum-green); display: inline-block;';
            var dotOffStyle = 'width: 8px; height: 8px; border-radius: 50%; background: var(--text-muted);  display: inline-block;';

            container.innerHTML = '';

            if (!this.isConfigured()) {
                // Config not set / supabase CDN didn't load: show a small
                // "cloud sync off" pill so a deployer running the static
                // site offline can tell the cloud layer is inert (without
                // it being a scary error).
                var offPill = document.createElement('span');
                offPill.style.cssText = basePill;
                offPill.title = 'Configure SUPABASE url+anonKey in supabase-config.js to enable social login and cross-device progress sync. The course still works offline on this browser.';
                offPill.innerHTML = '<span style="' + dotOffStyle + '"></span> Cloud sync off';
                container.appendChild(offPill);
                return;
            }

            if (signedIn) {
                var meta = this.getCurrentUserMetadata() || {};
                var pill = document.createElement('span');
                pill.style.cssText = basePill;
                pill.title = 'Signed in as ' + (meta.email || '(unknown)') + '. Progress saves to your account.';
                var greeting = meta.name || meta.email || 'Signed in';
                pill.innerHTML = '<span style="' + dotOnStyle + '"></span> '
                    + escapeHtml(greeting);
                container.appendChild(pill);

                var signOutBtn = document.createElement('button');
                signOutBtn.type = 'button';
                signOutBtn.textContent = 'Sign out';
                signOutBtn.style.cssText = 'margin-left: 0.5rem; background: var(--surface-color); color: var(--text-primary); border: 1px solid var(--border-color); padding: 0.3rem 0.6rem; border-radius: 6px; cursor: pointer; font-size: 0.8rem;';
                signOutBtn.addEventListener('click', function () { self.signOut(); });
                container.appendChild(signOutBtn);
            } else {
                // Not signed in: show sign-in buttons for the enabled providers.
                // Wrap them in a dropdown-style row.
                var row = document.createElement('span');
                row.style.cssText = 'display: inline-flex; gap: 0.4rem; align-items: center;';

                var label = document.createElement('span');
                label.style.cssText = 'color: var(--text-secondary); font-size: 0.8rem; margin-right: 0.25rem;';
                label.textContent = 'Sign in to sync';
                row.appendChild(label);

                if (cfg.providers && cfg.providers.google) {
                    var gBtn = makeProviderButton('G', 'Google', baseButton, '#4285f4', function () { self.signInGoogle(); });
                    row.appendChild(gBtn);
                }
                if (cfg.providers && cfg.providers.github) {
                    var ghBtn = makeProviderButton('⌥', 'GitHub', baseButton, '#24292e', function () { self.signInGithub(); });
                    row.appendChild(ghBtn);
                }
                if (cfg.providers && cfg.providers.email) {
                    var emailInputWrap = document.createElement('span');
                    emailInputWrap.style.cssText = 'display: inline-flex; gap: 0.25rem;';
                    var emailInput = document.createElement('input');
                    emailInput.type = 'email';
                    emailInput.placeholder = 'email';
                    emailInput.setAttribute('aria-label', 'Email for magic-link sign-in');
                    emailInput.style.cssText = baseInput;
                    var sendBtn = document.createElement('button');
                    sendBtn.type = 'button';
                    sendBtn.textContent = 'Send magic link';
                    sendBtn.style.cssText = baseButton;
                    sendBtn.addEventListener('click', async function () {
                        var v = (emailInput.value || '').trim();
                        if (!v) {
                            emailInput.style.outline = '2px solid var(--danger-color)';
                            return;
                        }
                        emailInput.style.outline = '';
                        sendBtn.disabled = true;
                        sendBtn.textContent = 'Sending...';
                        try {
                            await self.signInEmail(v);
                            sendBtn.textContent = 'Check your email';
                        } catch (e) {
                            sendBtn.textContent = 'Try again';
                            console.warn('magic link failed', e);
                        } finally {
                            setTimeout(function () {
                                sendBtn.disabled = false;
                                sendBtn.textContent = 'Send magic link';
                            }, 3000);
                        }
                    });
                    emailInputWrap.appendChild(emailInput);
                    emailInputWrap.appendChild(sendBtn);
                    row.appendChild(emailInputWrap);
                }
                container.appendChild(row);
            }
        }
    };

    function makeProviderButton(letter, label, base, color, onClick) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', 'Sign in with ' + label);
        btn.title = 'Sign in with ' + label;
        btn.style.cssText = base + ' background: ' + color + ';';
        btn.innerHTML = '<span style="font-weight: 700;">' + letter + '</span> ' + escapeHtml(label);
        btn.addEventListener('click', onClick);
        return btn;
    }

    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
        });
    }

    // Expose on window so main.js / index.html can reach it.
    window.quantumAuth = quantumAuth;

    // When the CDN eventually loads AFTER this script ran (race order edge
    // case), re-attempt init so the "configured but lib not yet available"
    // failure mode self-heals. Use a poll rather than an event listener
    // because there's no global "cdn ready" event.
    if (configured && !supabaseLibAvailable) {
        var tries = 0;
        var poll = setInterval(function () {
            if (window.supabase && window.supabase.createClient) {
                clearInterval(poll);
                try {
                    client = window.supabase.createClient(cfg.url, cfg.anonKey, {
                        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
                    });
                    client.auth.onAuthStateChange(function (_evt, session) { emitAuthChange(session); });
                    refreshSession().then(function (s) { emitAuthChange(s); });
                    console.info('Quantum Supabase client initialised after CDN poll.');
                    // Trigger an auth-bar re-render so any auth-bar containers
                    // flip from "Cloud sync off" to the actual sign-in UI.
                    authListeners.forEach(function (cb) { try { cb(!!currentSession); } catch (e) {} });
                } catch (e) {
                    console.error('Quantum Supabase retry-init failed', e);
                }
            } else if (++tries > 40) {
                // ~20 seconds. Give up.
                clearInterval(poll);
            }
        }, 500);
    }
})();