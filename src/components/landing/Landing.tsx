import { useEffect } from 'react';
import { useI18n } from '../../i18n';
import type { TemplateId } from '../../render/types';
import { AppHeader } from '../ui/AppHeader';
import { Ornament } from '../ui/Ornament';
import { Footer } from './Footer';
import { LayoutShowcase } from './LayoutShowcase';
import { LANDMARK_IDS, LANDMARK_URL, LANG_LANDMARK, preloadLandmark, type LandmarkId } from '../../render/landmarks';

/** Where each sketch's landmark sits, so the right-half crop keeps it in view. */
const WATERMARK_FOCUS: Record<LandmarkId, string> = {
  bigben: '72% 50%',
  cologne: '14% 50%',
  shibuya: '50% 45%',
  shwedagon: '50% 50%',
};
import { Masthead } from './Masthead';

/** Slightly roughened ink edges, referenced by `.ink-edge` in CSS. */
function InkFilters() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <filter id="ink-edge" x="-4%" y="-25%" width="108%" height="150%">
        <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="1.1" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

function HowItWorks() {
  const { t, num } = useI18n();
  return (
    <aside
      id="how"
      aria-labelledby="how-heading"
      className="scroll-mt-20 border-t-2 border-ink pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8 xl:pl-10"
    >
      <h2 id="how-heading" className="paper-in font-display text-2xl leading-[1.6] font-black" style={{ ['--d' as string]: '900ms' }}>
        {t.landing.howHeading}
      </h2>
      <ol className="mt-3 border-y-2 border-ink">
        {t.landing.steps.map((s, i) => (
          <li
            key={i}
            className="paper-in flex items-start gap-4 border-ink/45 py-4 [&:not(:first-child)]:border-t"
            style={{ ['--d' as string]: `${1000 + i * 120}ms` }}
          >
            <span className="w-10 shrink-0 text-center font-display text-[2.5rem] leading-[1.2] font-black text-ink" aria-hidden="true">
              {num(i + 1)}
            </span>
            <div className="min-w-0 pt-1">
              <p className="sr-only">{t.landing.stepN(i + 1)}</p>
              <p className="text-[1.05rem] leading-[1.5] font-bold text-ink">{s.title}</p>
              <p className="mt-0.5 text-[0.92rem] leading-normal text-ink-soft">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </aside>
  );
}

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

export function Landing({
  onStart,
  onHome,
  onPrivacy,
  onTerms,
  onAbout,
  layout,
  onLayout,
}: {
  onStart: () => void;
  onHome: () => void;
  onPrivacy: () => void;
  onTerms: () => void;
  onAbout: () => void;
  /** The layout the reader's page will start with; chosen here, changeable in the editor. */
  layout: TemplateId;
  onLayout: (id: TemplateId) => void;
}) {
  const { t, lang } = useI18n();
  // Once the page has settled, fetch the other editions' sketches one by one,
  // so switching language shows its landmark straight away.
  useEffect(() => {
    type IdleWindow = { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const idle = (window as IdleWindow).requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    let stopped = false;
    const next = (ids: LandmarkId[]) => {
      if (stopped || !ids.length) return;
      idle(() => !stopped && preloadLandmark(ids[0]).then(() => next(ids.slice(1))), { timeout: 4000 });
    };
    const timer = window.setTimeout(() => next(LANDMARK_IDS), 2500);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, []);
  const [line1, line2] = t.landing.headline;
  return (
    <>
      <AppHeader onHome={onHome}>
        <nav aria-label={t.landing.navHow} className="hidden items-center gap-1 lg:flex">
          <button type="button" className="ui-btn ui-btn-quiet h-9 px-3" onClick={() => scrollToId('how')}>
            {t.landing.navHow}
          </button>
          <button type="button" className="ui-btn ui-btn-quiet h-9 px-3" onClick={() => scrollToId('layouts')}>
            {t.landing.navLayouts}
          </button>
        </nav>
        <button type="button" className="ui-btn ui-btn-primary hidden h-9 px-4 sm:inline-flex" onClick={onStart}>
          {t.landing.navOpen}
        </button>
      </AppHeader>

      <div className="front-page mx-auto max-w-7xl overflow-x-clip px-4 sm:px-8">
        <InkFilters />
        <Masthead />

        <main>
          <div className="grid gap-10 py-7 sm:py-9 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-0 xl:grid-cols-[minmax(0,1fr)_23rem]">
            {/* Lead story: runs from the left edge of the grid, full column width. */}
            <article className="@container relative isolate min-w-0 lg:pr-10 xl:pr-14">
              {/* The edition's landmark, printed faintly into the paper behind the lead story. */}
              <img
                key={lang}
                src={LANDMARK_URL[LANG_LANDMARK[lang]]}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="landmark-watermark"
                style={{ ['--lm-pos' as string]: WATERMARK_FOCUS[LANG_LANDMARK[lang]] }}
              />
              <p className="paper-in kicker mb-2 text-ink-mute" style={{ ['--d' as string]: '550ms' }}>
                {t.landing.kicker}
              </p>
              <h1 className="lead-headline ink-edge font-display font-black text-ink">
                <span className="print-line block" style={{ fontSize: 'clamp(1.85rem, 7.1cqi, 4.75rem)', ['--d' as string]: '650ms' }}>
                  {line1.map((p, i) => (
                    <span key={i}>
                      <span className="phrase">{p}</span>{' '}
                    </span>
                  ))}
                </span>
                <span className="print-line mt-1 block text-ink-soft" style={{ fontSize: 'clamp(1.4rem, 4.6cqi, 2.9rem)', ['--d' as string]: '950ms' }}>
                  {line2.map((p, i) => (
                    <span key={i}>
                      <span className="phrase">{p}</span>{' '}
                    </span>
                  ))}
                </span>
              </h1>
              <p className="paper-in lead-deck mt-4 max-w-[40rem] text-lg text-ink-soft sm:text-[1.35rem]" style={{ ['--d' as string]: '1050ms' }}>
                {t.landing.deck}
              </p>

              <div className="rule-thin rule-draw my-7" style={{ ['--d' as string]: '1100ms' }} />

              <div className="paper-in flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-8" style={{ ['--d' as string]: '1200ms' }}>
                <button type="button" onClick={onStart} className="btn-ink btn-stamp shrink-0 px-7 py-4">
                  <span className="cta-label text-lg font-semibold sm:text-xl">{t.landing.cta}</span>
                  <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" className="ml-1 shrink-0">
                    <path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    <circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                </button>
                <p className="max-w-[21rem] border-l-2 border-ink pl-3 text-sm leading-normal text-ink-soft">
                  <strong className="font-semibold text-ink">{t.landing.noticeTitle}</strong> {t.landing.notice}
                </p>
              </div>
            </article>

            <HowItWorks />
          </div>

          <Ornament className="stamp-in my-2" />
          <LayoutShowcase selected={layout} onSelect={onLayout} onStart={onStart} />
        </main>

        <Footer onPrivacy={onPrivacy} onTerms={onTerms} onAbout={onAbout} />
      </div>
    </>
  );
}
