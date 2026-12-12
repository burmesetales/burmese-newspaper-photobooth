import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

/**
 * Content Security Policy. Everything is same-origin except the weather
 * request and Google Analytics (cookieless visitor counting, public/analytics.js). 'unsafe-inline' for styles is needed for React `style={{…}}`
 * attributes (layout variables); scripts are never inline: only this site's
 * files and Google's tag script.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.google-analytics.com https://*.googletagmanager.com",
  "font-src 'self' data:",
  "connect-src 'self' https://api.open-meteo.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "worker-src 'none'",
  'upgrade-insecure-requests',
];

/**
 * Response headers the host should send (see SECURITY.md). `vite preview`
 * sends them too, so the production build can be tested with them locally.
 * frame-ancestors only works as a header, never in a <meta> tag.
 */
export const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy': [...CSP, "frame-ancestors 'none'"].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

/** Put the CSP into the built index.html, so it applies on any static host. */
function cspMeta(): Plugin {
  return {
    name: 'csp-meta',
    apply: 'build', // the dev server injects inline scripts for hot reload
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP.join('; ') }, injectTo: 'head-prepend' },
    ],
  };
}

// `npm run dev:phone` serves over HTTPS (self-signed) and listens on the local
// network so phones can use the camera; browsers only allow getUserMedia on
// secure origins. Plain `npm run dev` stays on localhost.
// Production builds are served from GitHub Pages at /ponyeikdaily-photobooth/.
// Set BASE_PATH=/ when building for a custom domain or another host at the root.
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const PAGES_BASE = env.BASE_PATH ?? '/ponyeikdaily-photobooth/';

export default defineConfig(({ command, mode, isPreview }) => ({
  // The dev server stays at /; builds and `vite preview` use the Pages sub-folder.
  base: command === 'build' || isPreview ? PAGES_BASE : '/',
  plugins: [react(), tailwindcss(), cspMeta(), ...(mode === 'phone' ? [basicSsl()] : [])],
  server: { host: mode === 'phone' },
  preview: { headers: SECURITY_HEADERS },
  build: { sourcemap: false },
}));
