# Lighthouse Audit — December 2026 Remediation (post-Phase 5)

**Date:** 2026-12-28
**Target:** `quantum-course/index.html` served over local HTTP (`python3 -m http.server` on `127.0.0.1`)
**Tooling:** Lighthouse 13.9.1 (`npx lighthouse`) with Playwright's cached Chromium (`chrome-mac-arm64` "Google Chrome for Testing", headless `--no-sandbox`), categories: Performance, Accessibility, Best Practices, SEO. No throttling customization beyond Lighthouse defaults; desktop run via `--preset=desktop`.

## Final scores (after fixes)

| Category | Mobile | Desktop |
|---|---:|---:|
| Accessibility | **100** | **100** |
| Best Practices | **100** | **100** |
| SEO | **100** | **100** |
| Performance | 55–62 (varies run-to-run) | 70 |

Accessibility is the gate from the review ("Lighthouse accessibility 100") and now passes on both form factors after the Phase 6 fix below. Best Practices and SEO are 100.

## Issues found on the first Phase 6 run and fixed

Desktop Accessibility initially scored **91** with two failing audits; mobile (Learn tab, lab panel hidden) did not surface them:

1. **`color-contrast` (4.03:1, below AA 4.5:1)** — the Bloch sphere slider labels in `quantum-animations.js` used `#94a3b8` (`--text-muted`) on the `#334155` panel surface. Fixed in `addSlider`: label colour changed to `#cbd5e1` (`--text-secondary`, 6.97:1 on `#334155`).
2. **`label`** — the two range inputs (θ polar, φ azimuth) had only a sibling `<span>` label, no programmatic association. Fixed in `addSlider`: labels are now `<label for="anim-slider-N">` elements and inputs also carry `aria-label`. The same helper builds the circuit noise slider, so all slider controls are covered.

After the fix, both mobile and desktop runs report Accessibility 100.

## Performance notes (not a regression gate)

Performance scores around 55–70 in this local harness because:

- the page loads many unminified local JS/CSS files (no bundling/minification) and the Python dev server sends no compression or cache headers;
- Lighthouse mobile emulation adds CPU/network throttling, so run-to-run variance is expected (mobile 55–62 observed across runs).

Hosting recommendations (future work, not blocking): minify/bundle scripts behind a build step, enable brotli/gzip + long-lived cache headers, and serve from a CDN. The async Supabase CDN script is optional and offline-first degradation is unchanged.

## Reproduce

```bash
cd quantum-course && python3 -m http.server 8790 --bind 127.0.0.1 &
export CHROME_PATH="/path/to/Google Chrome for Testing"
npx --yes lighthouse@13.9.1 "http://127.0.0.1:8790/index.html" \
  --output=json --output-path=lh-mobile.json \
  --chrome-flags="--headless=new --no-sandbox" \
  --only-categories=performance,accessibility,best-practices,seo
npx --yes lighthouse@13.9.1 "http://127.0.0.1:8790/index.html" --preset=desktop \
  --output=json --output-path=lh-desktop.json \
  --chrome-flags="--headless=new --no-sandbox" \
  --only-categories=performance,accessibility,best-practices,seo
```
