import '@fontsource/noto-sans-myanmar/400.css';
import '@fontsource/noto-sans-myanmar/600.css';
import '@fontsource/noto-serif-myanmar/400.css';
import '@fontsource/noto-serif-myanmar/700.css';
import '@fontsource/noto-serif-myanmar/900.css';
import '@fontsource/old-standard-tt/400.css';
import '@fontsource/old-standard-tt/400-italic.css';
import '@fontsource/old-standard-tt/700.css';

/** Font families used by both the UI and the canvas renderer. */
export const FONT = {
  display: '"Noto Serif Myanmar", "Old Standard TT", serif',
  body: '"Noto Sans Myanmar", "Old Standard TT", serif',
  latin: '"Old Standard TT", "Noto Serif Myanmar", serif',
} as const;

// Sample string covering Myanmar, Latin and Myanmar digits so that every
// unicode-range subset of each face is fetched, not just Latin.
const SAMPLE = 'ပုံရိပ်နေ့စဉ် ကြာသပတေး ၁၂၃ Daily 123';

const FACES = [
  `400 32px "Noto Sans Myanmar"`,
  `600 32px "Noto Sans Myanmar"`,
  `400 32px "Noto Serif Myanmar"`,
  `700 32px "Noto Serif Myanmar"`,
  `900 32px "Noto Serif Myanmar"`,
  `400 32px "Old Standard TT"`,
  `italic 400 32px "Old Standard TT"`,
  `700 32px "Old Standard TT"`,
];

let loading: Promise<void> | null = null;

/**
 * Resolve once every face the canvas renderer needs is decoded. Canvas text
 * silently falls back to a system font if drawn before this resolves, which
 * would break Myanmar shaping in the exported PNG.
 */
export function ensureFontsLoaded(): Promise<void> {
  if (!loading) {
    loading = Promise.all(FACES.map((f) => document.fonts.load(f, SAMPLE)))
      .then(() => document.fonts.ready)
      .then(() => undefined)
      .catch((err) => {
        loading = null;
        throw err;
      });
  }
  return loading;
}
