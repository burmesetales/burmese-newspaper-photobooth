import '@fontsource/noto-sans-myanmar/400.css';
import '@fontsource/noto-sans-myanmar/600.css';
import '@fontsource/noto-serif-myanmar/400.css';
import '@fontsource/noto-serif-myanmar/700.css';
import '@fontsource/noto-serif-myanmar/900.css';
import '@fontsource/old-standard-tt/400.css';
import '@fontsource/old-standard-tt/400-italic.css';
import '@fontsource/old-standard-tt/700.css';
import { scriptsOf, type Script } from './script';

export type Family = 'display' | 'body' | 'latin';

/**
 * Canvas font stacks, chosen per family *and* per dominant script of the
 * string being set. Burmese text puts the Myanmar face first so Latin words
 * inside it share its weight and colour; Japanese text puts Noto JP first so
 * its punctuation (「」。…) is centred the Japanese way; pure Latin is set in
 * Old Standard, the period newspaper face. Every stack still lists the other
 * scripts' faces so mixed strings never hit a system fallback.
 */
const STACKS: Record<Family, Record<Script, string>> = {
  display: {
    myanmar: '"Noto Serif Myanmar", "Old Standard TT", "Noto Serif JP", serif',
    cjk: '"Noto Serif JP", "Noto Serif Myanmar", serif',
    latin: '"Old Standard TT", "Noto Serif Myanmar", "Noto Serif JP", serif',
  },
  body: {
    myanmar: '"Noto Sans Myanmar", "Noto Serif JP", "Old Standard TT", sans-serif',
    cjk: '"Noto Serif JP", "Noto Sans Myanmar", serif',
    latin: '"Old Standard TT", "Noto Sans Myanmar", "Noto Serif JP", serif',
  },
  latin: {
    myanmar: '"Old Standard TT", "Noto Serif Myanmar", "Noto Serif JP", serif',
    cjk: '"Noto Serif JP", "Old Standard TT", "Noto Serif Myanmar", serif',
    latin: '"Old Standard TT", "Noto Serif Myanmar", "Noto Serif JP", serif',
  },
};

export const fontStack = (family: Family, script: Script) => STACKS[family][script];

// Covers Myanmar, Latin (incl. German), Japanese and Myanmar digits so the
// common unicode-range subsets of each face are fetched up front.
// Includes the renderer's metric probe glyphs, which must be measured in the real faces.
const SAMPLE =
  'ပုံရိပ်နေ့စဉ် ကြာသပတေး ၁၂၃ ကြွှေ့ ညှို့ ဤ ဿ ဗုဒ္ဓ ကျွန်ုပ် သင်္ချိုင်း Daily 123 ÄÖÜÅÉäöüßgjpqy …';

const FACES = [
  `400 32px "Noto Sans Myanmar"`,
  `600 32px "Noto Sans Myanmar"`,
  `400 32px "Noto Serif Myanmar"`,
  `700 32px "Noto Serif Myanmar"`,
  `900 32px "Noto Serif Myanmar"`,
  `400 32px "Noto Serif JP"`,
  `700 32px "Noto Serif JP"`,
  `900 32px "Noto Serif JP"`,
  `400 32px "Old Standard TT"`,
  `italic 400 32px "Old Standard TT"`,
  `700 32px "Old Standard TT"`,
];

/**
 * The Japanese faces are declared in ~600 unicode-range @font-face rules
 * (≈170 kB of CSS gzipped). Readers who never see Japanese shouldn't pay for
 * that, so the declarations are fetched on demand: when the interface is
 * Japanese, or when Japanese text appears on the page.
 */
let japanese: Promise<void> | null = null;
export function loadJapaneseFonts(): Promise<void> {
  japanese ??= Promise.all([
    import('@fontsource/noto-sans-jp/400.css'),
    import('@fontsource/noto-sans-jp/600.css'),
    import('@fontsource/noto-serif-jp/400.css'),
    import('@fontsource/noto-serif-jp/700.css'),
    import('@fontsource/noto-serif-jp/900.css'),
  ])
    .then(() => undefined)
    .catch((err) => {
      japanese = null;
      throw err;
    });
  return japanese;
}

let base: Promise<void> | null = null;
const seen = new Set<string>();

/**
 * Resolve once every face the canvas renderer needs for `text` is decoded.
 *
 * Canvas text silently falls back to a system font if drawn before its face
 * has loaded — and the Japanese faces are split into ~120 unicode-range
 * files, so the exact characters on the page must be requested, not just a
 * sample. Characters already requested are skipped.
 */
export function ensureFontsLoaded(text = ''): Promise<void> {
  if (!base) {
    base = Promise.all(FACES.map((f) => document.fonts.load(f, SAMPLE)))
      .then(() => undefined)
      .catch((err) => {
        base = null;
        throw err;
      });
  }
  let fresh = '';
  for (const ch of new Set(text)) {
    if (!seen.has(ch)) {
      seen.add(ch);
      fresh += ch;
    }
  }
  if (!fresh) return base;
  const cjk = scriptsOf(fresh).cjk;
  // With Japanese, also fetch the renderer's CJK metric probe glyphs.
  const request = cjk ? fresh + '国「あ」ア…' : fresh;
  const extra = (cjk ? loadJapaneseFonts() : Promise.resolve())
    .then(() => Promise.all(FACES.map((f) => document.fonts.load(f, request))))
    .catch(() => {
      Array.from(fresh).forEach((c) => seen.delete(c));
    });
  return Promise.all([base, extra]).then(() => undefined);
}
