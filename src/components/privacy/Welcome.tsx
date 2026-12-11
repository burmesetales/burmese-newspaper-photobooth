import { useEffect, useRef } from 'react';
import { useI18n } from '../../i18n';
import { LANG_LANDMARK, landmarkImageUrl } from '../../render/landmarks';
import { AppHeader } from '../ui/AppHeader';
import { ShieldIcon } from './ShieldIcon';

interface Props {
  onContinue: () => void;
  onPolicy: () => void;
  onTerms: () => void;
}

/**
 * The first thing a reader sees in each visit: what happens to their photos.
 * It never touches the camera; the booth asks for that only when opened.
 */
export function Welcome({ onContinue, onPolicy, onTerms }: Props) {
  const { t, num, lang } = useI18n();
  const w = t.welcome;
  const cta = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // Start at the top (browsers restore the old scroll position on reload), with Continue focused.
    window.scrollTo({ top: 0 });
    cta.current?.focus({ preventScroll: true });
  }, []);

  // Fetch the front page's sketch while the notice is read, so it's there on Continue.
  useEffect(() => {
    landmarkImageUrl(LANG_LANDMARK[lang]);
  }, [lang]);

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader onHome={() => {}} />
      <main className="flex flex-1 items-start justify-center px-4 py-8 sm:items-center sm:px-6 sm:py-12">
        <section aria-labelledby="welcome-title" className="welcome-sheet paper-in w-full max-w-3xl" style={{ ['--d' as string]: '60ms' }}>
          <div className="welcome-inner px-5 py-7 sm:px-10 sm:py-10">
            <div className="flex items-center gap-3 text-ink">
              <ShieldIcon className="welcome-shield h-9 w-9 shrink-0 sm:h-10 sm:w-10" />
              <p className="kicker text-ink-mute">{w.kicker}</p>
            </div>
            <h1 id="welcome-title" className="welcome-title mt-4 font-display font-black text-ink">
              {w.title}
            </h1>
            <p className="welcome-lead mt-3 max-w-[38rem] text-ink-soft">{w.lead}</p>

            <div className="rule-thin my-6 sm:my-7" />

            <ol className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
              {w.points.map((p, i) => (
                <li key={i} className="welcome-point paper-in flex gap-3" style={{ ['--d' as string]: `${200 + i * 90}ms` }}>
                  <span aria-hidden="true" className="welcome-num font-display font-black text-ink">
                    {num(i + 1)}
                  </span>
                  <div className="min-w-0">
                    <h2 className="welcome-point-title font-semibold text-ink">{p.title}</h2>
                    <p className="welcome-point-body mt-1 text-ink-soft">{p.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="rule-thin my-6 sm:my-7" />

            <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
              <button ref={cta} type="button" onClick={onContinue} className="ui-btn ui-btn-primary min-h-12 px-8 text-[1rem]">
                {w.continue}
                <span aria-hidden="true">→</span>
              </button>
              <a
                href="#/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onPolicy();
                }}
                className="welcome-link text-center text-[0.9rem] text-ink sm:text-right"
              >
                {w.policy}
              </a>
            </div>
            <p className="ui-hint mt-5 text-center sm:text-left">
              {w.note}{' '}
              <a
                href="#/terms"
                onClick={(e) => {
                  e.preventDefault();
                  onTerms();
                }}
                className="welcome-link"
              >
                {w.terms}
              </a>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
