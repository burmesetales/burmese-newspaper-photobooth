# Security

## Reporting a problem

Please report security or privacy issues privately through GitHub's
**Report a vulnerability** form on this repository (Security tab),
rather than in a public issue. Do not include anyone's photographs in a report.

## Security model

- Static single-page app. No backend, accounts or database.
- Anonymous visitor counting with Google Analytics 4 (`public/analytics.js`,
  loaded from www.googletagmanager.com, allowed in the CSP). Advertising, ad
  personalisation and Google signals are off. It sets the first-party `_ga`
  cookies and nothing else; it never sees photos or typed text.
- Photos are captured, filtered, laid out and exported **in the browser**. No image
  data is ever sent over the network. Photos live only in memory and are released
  when they leave the session (retake, start over, new session, reload, close).
- Besides Google Analytics, the only third-party request is Open-Meteo (keyless) for Yangon's fixed
  coordinates, sent without credentials or referrer.
- The app itself stores only `localStorage["ponyeik.lang"]`.
- No secrets exist. The app uses no environment variables. Anything prefixed
  `VITE_` would be public; never add a private credential to the frontend.

The audit behind these statements is in [docs/security-audit.md](docs/security-audit.md).
The user-facing Privacy & Safety page must stay consistent with it.

## Browser policies

The production `index.html` carries a Content-Security-Policy `<meta>` tag
(added at build time by `vite.config.ts`) and `<meta name="referrer" content="no-referrer">`.
These work on any static host.

Some protections only work as **HTTP response headers**. The full set is in
`SECURITY_HEADERS` in `vite.config.ts` and is applied by `npm run preview`:

| Header | Value |
| --- | --- |
| Content-Security-Policy | as in the meta tag, plus `frame-ancestors 'none'` |
| Strict-Transport-Security | `max-age=31536000; includeSubDomains` (HTTPS only) |
| X-Content-Type-Options | `nosniff` |
| Referrer-Policy | `no-referrer` |
| Permissions-Policy | `camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()` |
| X-Frame-Options | `DENY` |
| Cross-Origin-Opener-Policy | `same-origin` |

**Hosting notes.** The site is not deployed yet.

- **GitHub Pages** enforces HTTPS (enable "Enforce HTTPS") and sends HSTS on
  `github.io`, but **cannot set custom headers**: `frame-ancestors`,
  `Permissions-Policy`, `X-Frame-Options` and `COOP` would be missing (the CSP meta
  tag still applies).
- **Cloudflare Pages or Netlify** can send every header above via a `_headers` file;
  prefer one of these if the full set matters.

## Maintenance

- Dependabot (`.github/dependabot.yml`) proposes weekly updates. Review majors
  (React, Vite, TypeScript) by hand; do not force-fix.
- Run `npm audit` and `npm run build` before each release.
- When adding any network request, third-party script or storage, update the CSP,
  `docs/security-audit.md`, and the Privacy & Safety page in all four languages.
- If a credential is ever committed: revoke it first, then remove it; deleting the
  file does not remove it from Git history.

## Known limitations

- The browser decides when released memory is actually reclaimed.
- `style-src 'unsafe-inline'` is required for React inline style attributes.
- Downloaded files are outside the site's control.
