import { useEffect } from 'react';
import { useI18n } from '../../i18n';
import { REPO_URL } from '../../lib/publication';
import type { DocRoute } from '../../lib/useHashRoute';
import { AppHeader } from '../ui/AppHeader';
import { Logo } from '../ui/Logo';
import { ShieldIcon } from './ShieldIcon';

interface Props {
  doc: DocRoute;
  onBack: () => void;
  onHome: () => void;
  onOpen: (doc: DocRoute) => void;
}

const DOCS: DocRoute[] = ['privacy', 'terms', 'about'];

/**
 * Privacy & Safety, Terms of Use and About. Every statement in the privacy copy
 * is checked against the code (see docs/security-audit.md); update both together.
 */
export function LegalPage({ doc, onBack, onHome, onOpen }: Props) {
  const { t, num } = useI18n();
  const p = t[doc];
  // Braces matter: scrollTo returns a Promise in current Chrome, and an effect
  // must return nothing or a cleanup function.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [doc]);

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader onHome={onHome}>
        <button type="button" onClick={onBack} className="ui-btn ui-btn-ghost h-10 px-3 text-[0.85rem]">
          <span aria-hidden="true">←</span> {p.back}
        </button>
      </AppHeader>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <article className="paper-in">
          <div className="flex items-center gap-3 text-ink">
            {doc === 'about' ? <Logo className="h-8 w-8 shrink-0" /> : <ShieldIcon className="h-8 w-8 shrink-0" />}
            <p className="kicker text-ink-mute">{p.kicker}</p>
          </div>
          <h1 className="welcome-title mt-4 font-display font-black text-ink">{p.title}</h1>
          <p className="ui-hint mt-2">{p.updated}</p>
          <p className="welcome-lead mt-4 text-ink-soft">{p.intro}</p>
          <div className="rule-double mt-7" />
          {p.sections.map((s, i) => (
            <section key={i} className="policy-section border-b border-ink/20 py-6">
              <h2 className="flex items-baseline gap-3 font-display text-[1.25rem] font-bold text-ink">
                <span aria-hidden="true" className="text-ink-mute">
                  {num(i + 1)}
                </span>
                {s.heading}
              </h2>
              <div className="mt-3 space-y-3">
                {s.body.map((para, j) => (
                  <p key={j} className="policy-body text-ink-soft">
                    {para}
                  </p>
                ))}
              </div>
            </section>
          ))}
          <section className="policy-section py-6">
            <h2 className="font-display text-[1.25rem] font-bold text-ink">{p.contact.heading}</h2>
            <p className="policy-body mt-3 text-ink-soft">{p.contact.body}</p>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="welcome-link mt-2 inline-block text-ink">
              {p.contact.link} <span aria-hidden="true">↗</span>
            </a>
          </section>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button type="button" onClick={onBack} className="ui-btn ui-btn-primary min-h-12 px-6">
              <span aria-hidden="true">←</span> {p.back}
            </button>
            {DOCS.filter((d) => d !== doc).map((d) => (
              <a
                key={d}
                href={`#/${d}`}
                onClick={(e) => {
                  e.preventDefault();
                  onOpen(d);
                }}
                className="welcome-link text-ink"
              >
                {t[d].kicker}
              </a>
            ))}
          </div>
        </article>
      </main>
    </div>
  );
}
