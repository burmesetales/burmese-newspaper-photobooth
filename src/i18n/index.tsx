import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { loadJapaneseFonts } from '../lib/fonts';
import { toMyanmarDigits } from '../lib/myanmar';
import { LANG_LANDMARK, preloadLandmark } from '../render/landmarks';
import { de } from './messages/de';
import { en, type Messages } from './messages/en';
import { ja } from './messages/ja';
import { my } from './messages/my';

export type Lang = 'en' | 'my' | 'de' | 'ja';

/** Order shown in the language menu; endonyms so everyone can find their own. */
export const LANGS: { code: Lang; endonym: string; short: string }[] = [
  { code: 'en', endonym: 'English', short: 'EN' },
  { code: 'my', endonym: 'မြန်မာ', short: 'MY' },
  { code: 'de', endonym: 'Deutsch', short: 'DE' },
  { code: 'ja', endonym: '日本語', short: 'JA' },
];

const MESSAGES: Record<Lang, Messages> = { en, my, de, ja };
const STORAGE_KEY = 'ponyeik.lang';

export const isLang = (v: unknown): v is Lang => v === 'en' || v === 'my' || v === 'de' || v === 'ja';

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    /* storage may be disabled; fall through */
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag?.toLowerCase().split('-')[0];
    if (isLang(base)) return base;
  }
  return 'en';
}

/** Digits in the reader's numerals (Myanmar digits for Burmese). */
export function localDigits(lang: Lang, v: string | number) {
  return lang === 'my' ? toMyanmarDigits(v) : String(v);
}

interface I18n {
  lang: Lang;
  t: Messages;
  setLang: (l: Lang) => void;
  num: (v: string | number) => string;
}

const Ctx = createContext<I18n | null>(null);

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang === 'ja') loadJapaneseFonts().catch(() => {});
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const current = useRef(lang);
  current.current = lang;
  const turning = useRef(false);

  const setLang = useCallback((l: Lang) => {
    const root = document.getElementById('root');
    if (l === current.current) return;
    // Mid-turn, or no motion wanted: switch straight away. Nothing is remounted
    // either way, so the camera and the reader's edits are untouched.
    if (turning.current || reducedMotion() || !root?.animate) return setLangState(l);
    turning.current = true;
    // The next edition's sketch starts loading while the page turns.
    const sketch = preloadLandmark(LANG_LANDMARK[l]);
    const html = document.documentElement;
    html.classList.add('page-turning');
    // Turn about the left edge of the page, level with the middle of the screen.
    root.style.transformOrigin = `0 ${Math.round(window.scrollY + window.innerHeight / 2)}px`;
    const shade = (deg: number, b: number) => ({ transform: `perspective(2400px) rotateY(${deg}deg)`, filter: `brightness(${b})` });
    const away = root.animate([shade(0, 1), shade(-88, 0.82)], { duration: 260, easing: 'cubic-bezier(0.55, 0, 0.8, 0.4)', fill: 'forwards' });
    away.finished
      .then(() => Promise.race([sketch, new Promise((r) => setTimeout(r, 350))]))
      .then(() => {
        // The new edition is printed on the far side of the sheet.
        flushSync(() => setLangState(l));
        away.cancel();
        return root.animate([shade(88, 0.82), shade(0, 1)], { duration: 340, easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)' }).finished;
      })
      .catch(() => setLangState(l))
      .finally(() => {
        root.style.transformOrigin = '';
        html.classList.remove('page-turning');
        turning.current = false;
      });
  }, []);

  const value = useMemo<I18n>(
    () => ({ lang, t: MESSAGES[lang], setLang, num: (v) => localDigits(lang, v) }),
    [lang, setLang],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error('useI18n must be used inside <I18nProvider>');
  return v;
}
