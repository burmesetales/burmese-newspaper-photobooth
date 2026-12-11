import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { loadJapaneseFonts } from '../lib/fonts';
import { toMyanmarDigits } from '../lib/myanmar';
import { leaveCrease } from '../lib/paperCrease';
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
    // A gentle fold down the middle of the screen, like a newspaper folded
    // over and opened out again: the sheet tips a little about the crease,
    // the new edition shows as it opens.
    root.style.transformOrigin = `50% ${Math.round(window.scrollY + window.innerHeight / 2)}px`;
    const crease = document.createElement('div');
    crease.className = 'fold-crease';
    crease.setAttribute('aria-hidden', 'true');
    document.body.append(crease);
    const sheet = (deg: number, scale: number, o: number, b: number) => ({
      transform: `perspective(1800px) rotateY(${deg}deg) scaleX(${scale})`,
      opacity: o,
      filter: `brightness(${b})`,
    });
    const soft = 'cubic-bezier(0.45, 0, 0.55, 1)';
    const fold = root.animate([sheet(0, 1, 1, 1), sheet(10, 0.97, 0.45, 0.95)], { duration: 300, easing: soft, fill: 'forwards' });
    crease.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: soft, fill: 'forwards' });
    const cleanup = () => crease.remove();
    fold.finished
      .then(() => Promise.race([sketch, new Promise((r) => setTimeout(r, 300))]))
      .then(() => {
        flushSync(() => setLangState(l));
        fold.cancel();
        // The fold leaves its crease in the paper for the rest of the visit.
        leaveCrease();
        crease.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: soft, fill: 'forwards' });
        return root.animate([sheet(-8, 0.97, 0.45, 0.95), sheet(0, 1, 1, 1)], { duration: 420, easing: 'cubic-bezier(0.25, 0.1, 0.25, 1)' })
          .finished;
      })
      .finally(cleanup)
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
