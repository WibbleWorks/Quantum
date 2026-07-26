// =============================================================================
// Quantum Computing Course - Supabase configuration
// =============================================================================
//
// This is the ONE file to edit when you set up cloud sync + social login.
// Paste your Supabase project URL + anon (publishable) key below. Until you
// do, the course runs purely offline (local-storage-backed) — useful for
// development or a single-user install.
//
// To get these values:
//   1. Create a project at https://supabase.com/dashboard (free tier is fine).
//   2. Project Settings -> API -> "Project URL" -> copy.
//   3. Project Settings -> API -> "Project API keys" -> "anon public"
//      (called "publishable" on newer projects) -> copy. NEVER paste the
//      "service_role" key here — that bypasses RLS and must stay server-side.
//   4. Run supabase/schema.sql in the SQL editor (Dashboard > SQL Editor).
//   5. Enable the auth providers you want under Authentication > Providers:
//        - Google: needs a Google OAuth client (see docs/SUPABASE_SETUP.md)
//        - GitHub: needs a GitHub OAuth app
//        - Email  : enabled by default (magic-link) — confirm under Providers
//   6. Authentication > URL configuration: add this site's origin to the
//      "Site URL" + "Redirect URLs" lists so OAuth callbacks land here.
//   7. Refill the two values below.
//
// SECURITY NOTE: the `anon public` key is DESIGNED to ship to browsers —
// RLS in schema.sql restricts each signed-in learner to their own row.
// You can commit this file with the values populated, but doing so reveals
// the project URL (mild spam surface). Safer: leave it committed-blank and
// set the values per-environment (e.g. a small build step, or just paste on
// deploy).
//
// =============================================================================

window.QUANTUM_SUPABASE_CONFIG = {
    // Replace the empty strings with your project's URL and anon key.
    // Example URL:    'https://abcd1234.supabase.co'
    // Example anon:   'sb_publishable_xxxxxxxxxxxxxxxx'  (or 'eyJhbGciOi...' on older projects)
    url: '',
    anonKey: '',

    // Provider list shown in the auth-bar. Toggle to fit your course.
    providers: {
        google:  true,    // sign in with Google
        github:  true,    // sign in with GitHub
        email:   true     // magic-link email sign-in (passwordless)
    },

    // Optional: extra OAuth options. The browser client sets redirectTo
    // automatically to `window.location.origin` so the provider bounces
    // back here. Add queryParams / scopes here if needed.
    oauthOptions: {
        // Example: ask GitHub for user:email
        // github: { scopes: 'user:email' }
    }
};

// Re-export the config via window if not already there (so test scripts
// can also reach it from globalThis).
if (typeof window.QUANTUM_SUPABASE_CONFIG === 'undefined') {
    window.QUANTUM_SUPABASE_CONFIG = { url: '', anonKey: '', providers: {} };
}