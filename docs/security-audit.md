# Security & privacy audit — ပုံရိပ် daily photobooth

Audit date: 11 December 2026. Scope: source (`src/`), configuration, production bundle (`dist/`),
dependencies, Git history (all 11 commits, all branches), GitHub repository settings, hosting.

This records what was found **before** changes were made. Status of each item after the hardening
work is in the last column.

> **Changed since this audit (12 December 2026):** anonymous daily visitor counting with Google
> Analytics 4 was added (`public/analytics.js`). It loads Google's tag from www.googletagmanager.com
> (allowed in the CSP) and sets the first-party `_ga` cookies; advertising, ad personalisation and
> Google signals are off, and photos and typed text are never sent. Statements below that the site
> sets no cookies and contacts only Open-Meteo describe the site as audited, before this change.
> See [SECURITY.md](../SECURITY.md) and the Privacy & Safety page for the current behaviour.

## Architecture as found

- Static single-page app (React 18, Vite 6, TypeScript). No backend, no serverless functions,
  no database, no accounts.
- Camera frames → `<video>` → captured to in-memory `<canvas>` on shutter press. Filters, layouts and
  PNG export are all Canvas 2D in the page. Thumbnails are in-memory blob URLs.
- One external request: Open-Meteo weather for Yangon's fixed coordinates.
- Fonts are self-hosted (Fontsource packages, bundled into `dist/assets`).
- **Not deployed anywhere** at audit time: no GitHub Pages site, no deployments, no workflows,
  no hosting configuration in the repository.

## Findings

| # | Area | Finding | Severity | Status |
|---|------|---------|----------|--------|
| 1 | Credentials | No API keys, tokens, passwords or private keys in tracked files, any commit, or the bundle. No `import.meta.env` / `VITE_` usage; no `.env` files exist; `.gitignore` excludes `.env*`. | — (clean) | Verified |
| 2 | Bundle | No source maps emitted. Only network origin in JS is `api.open-meteo.com` (other URLs are XML-namespace / React error-decoder string constants, never fetched). | — (clean) | Verified |
| 3 | Image retention | Two module-level caches keep **filtered copies of photos** after a session ends: the renderer's processed-photo cache (up to 48 canvases) and the filter-swatch cache (up to 40). "Start over" / "New session" did not clear them. | Medium (privacy) | Fixed |
| 4 | Camera control | Camera stops when leaving the booth, when the tab is hidden and on page hide, but there is no explicit control to turn it off while staying in the booth. | Low | Fixed |
| 5 | Weather request | `fetch()` used defaults: it sent a `Referer` (the site's origin) and would send credentials if any existed. Response was type-checked but not range-checked. | Low | Fixed |
| 6 | Browser policies | No Content-Security-Policy, Referrer-Policy, Permissions-Policy or frame restrictions. | Medium (defence in depth) | CSP + referrer via `<meta>`; full header set documented & applied to `vite preview` |
| 7 | Error handling | No React error boundary: an unexpected render error would blank the page. Visible error text is limited to short `Error.message` strings (no stack traces). | Low | Fixed |
| 8 | Dev server | `server.host: true` exposed the dev server to the whole local network on every `npm run dev`, not just the phone-testing mode that needs it. | Low (dev only) | Fixed |
| 9 | User text | All user text (headline, captions, story, masthead) is rendered as React text nodes or drawn on canvas. No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, dynamic URLs or redirects anywhere. Inputs have `maxLength`. | — (clean) | Verified |
| 10 | Storage | Only `localStorage["ponyeik.lang"]` (language). No cookies, sessionStorage, IndexedDB, Cache Storage or service worker. | — (clean) | Verified |
| 11 | Export | PNGs are produced by `canvas.toBlob` and saved via a temporary blob URL that is revoked; only on user action. | — | Metadata verified (see report) |
| 12 | Dependencies | `npm audit`: 0 vulnerabilities (all and `--omit=dev`). 161 packages, all from registry.npmjs.org with integrity hashes. One install script (esbuild `postinstall`, expected). Major versions behind: React 18→19, Vite 6→8, TS 5.7→7 — not security-driven; not changed. | Info | Not changed (no fix needed) |
| 13 | GitHub | Public repo, single admin. No branch protection or rulesets on `main`. Dependabot alerts and security updates, secret scanning, push protection and private vulnerability reporting all **disabled**. Actions enabled with `allowed_actions: all` but no workflows; default workflow token is read-only. No secrets, deploy keys or webhooks. A merged branch `readme-and-license` remains. | Medium | Repo files added (Dependabot config, SECURITY.md); **settings changes need the owner's approval** |
| 14 | Hosting | Nothing deployed, so HTTPS, HSTS and response headers cannot be tested in production. | Info | Documented; recommended headers in SECURITY.md |
| 16 | Robustness | Found during testing: the new legal page's `useEffect(() => window.scrollTo(…))` returned the Promise that current Chrome's `scrollTo` returns, which React treated as a cleanup function and crashed (the new error boundary caught it). | Medium (availability) | Fixed |
| 15 | Privacy copy | Welcome notice and policy statements were checked against the code (see #3: the claim "photos disappear" was not fully true for cached filtered copies until fixed). | — | Re-verified |

## Not applicable

- Server-side API proxy: not needed. Open-Meteo is keyless; no private credential exists to protect.
- Cookies: none are set, so cookie flags do not apply.
- Encryption at rest: nothing is stored. Encryption in transit depends on the eventual host (HTTPS);
  the only third-party request already uses HTTPS. No end-to-end encryption exists or is claimed.

## Verification (11 December 2026)

Tested in Chromium (desktop app browser pane) with a synthetic camera stream; real camera
hardware was not available.

| Check | Result |
| --- | --- |
| Network during two full sessions (capture → editor → filters → new session) | Only `api.open-meteo.com` (no request body) besides same-origin assets — **pass** |
| Browser storage after sessions | Only `localStorage["ponyeik.lang"]`; no sessionStorage, cookies, IndexedDB, Cache Storage — **pass** |
| Cached photo copies released on New session / Start over | 23 → 0 each time — **pass** |
| Camera tracks released (leaving booth, camera switch, going home) | 0 live tracks each time — **pass** |
| Exported PNG metadata | Chunks: IHDR, IDAT, IEND only — **pass** |
| Exported A4 PDF metadata | Written by `src/lib/pdf.ts` with no Info dictionary or XMP (no author, software or date); valid xref; opens in Chrome's PDF viewer — **pass** |
| Response headers on `vite preview` | All six present — **pass** |
| CSP: app works under it (fonts incl. lazy Japanese, weather, camera, export) | 0 violations — **pass** |
| CSP blocks injected inline script and disallowed `connect-src` | Blocked — **pass** |
| CSP blocks `eval` | Not conclusive (DevTools evaluation bypasses page CSP); policy has no `'unsafe-eval'` — **not tested** |
| Legal pages in 4 languages, 375 px | Render, no horizontal overflow — **pass** |
| HTTPS / HSTS in production | No deployment exists — **not tested** |
| `npm audit` / `npm audit --omit=dev` | 0 vulnerabilities — **pass** |
