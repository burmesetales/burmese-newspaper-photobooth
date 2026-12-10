import { Fragment } from 'react';
import { useI18n } from '../../i18n';
import { PUBLICATION } from '../../lib/publication';
import { Fleuron } from '../ui/Ornament';

interface Props {
  onPrivacy: () => void;
  onTerms: () => void;
  onAbout: () => void;
}

export function Footer({ onPrivacy, onTerms, onAbout }: Props) {
  const { t } = useI18n();
  const links = [
    { href: '#/privacy', label: t.privacy.kicker, go: onPrivacy },
    { href: '#/terms', label: t.terms.kicker, go: onTerms },
    { href: '#/about', label: t.about.kicker, go: onAbout },
  ];
  return (
    <footer className="mt-10 pb-10">
      <div className="flex h-[9px] flex-col justify-center border-y border-ink" aria-hidden="true">
        <div className="h-[3px] bg-ink" />
      </div>
      <div className="grid gap-4 py-5 text-[0.78rem] leading-relaxed text-ink-soft sm:grid-cols-3">
        <p>
          <span lang="my">{PUBLICATION.nameMy}</span> · {t.landing.folioCity}
          <br />
          {t.landing.footerPublisher}
        </p>
        <p className="flex items-start justify-center gap-2 sm:text-center">
          <Fleuron className="mt-1 shrink-0 text-ink" /> <span>{t.landing.footerNote}</span>
        </p>
        <p className="sm:text-right">
          {t.landing.footerEst}
          <br />
          {t.landing.footerType}
        </p>
      </div>
      {/* Site information gets its own line, so it reads as navigation rather than colophon. */}
      <nav aria-label={t.landing.footerNav} className="border-t border-ink/30 pt-3">
        <ul className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[0.82rem] leading-relaxed">
          {links.map((l, i) => (
            <Fragment key={l.href}>
              {i > 0 && (
                <li aria-hidden="true" className="text-ink-faint">
                  ·
                </li>
              )}
              <li>
                <a
                  href={l.href}
                  onClick={(e) => {
                    e.preventDefault();
                    l.go();
                  }}
                  className="welcome-link text-ink"
                >
                  {l.label}
                </a>
              </li>
            </Fragment>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
