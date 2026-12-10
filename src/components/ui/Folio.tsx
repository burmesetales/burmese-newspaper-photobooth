import { useI18n } from '../../i18n';

/** Volume · edition · city & price strip at the very top of the front page. */
export function Folio() {
  const { t } = useI18n();
  return (
    <div className="border-b border-ink">
      <div className="flex items-center justify-between gap-3 px-1 py-1 text-xs text-ink-soft sm:text-[0.8rem]">
        <span className="whitespace-nowrap">{t.landing.folioVolume}</span>
        <span className="hidden truncate text-ink sm:block">{t.landing.folioSpecial}</span>
        <span className="whitespace-nowrap">
          {t.landing.folioCity} · {t.landing.folioPrice}
        </span>
      </div>
    </div>
  );
}
