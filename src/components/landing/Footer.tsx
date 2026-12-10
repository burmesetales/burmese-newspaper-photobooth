import { useI18n } from '../../i18n';
import { PUBLICATION } from '../../lib/publication';
import { Fleuron } from '../ui/Ornament';

export function Footer({ onPrivacy, onTerms }: { onPrivacy: () => void; onTerms: () => void }) {
  const { t } = useI18n();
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
          <br />
          <a
            href="#/privacy"
            onClick={(e) => {
              e.preventDefault();
              onPrivacy();
            }}
            className="welcome-link text-ink"
          >
            {t.privacy.kicker}
          </a>
          {' · '}
          <a
            href="#/terms"
            onClick={(e) => {
              e.preventDefault();
              onTerms();
            }}
            className="welcome-link text-ink"
          >
            {t.terms.kicker}
          </a>
        </p>
      </div>
    </footer>
  );
}
