import { useI18n } from '../../i18n';
import { PAGE } from '../../i18n/page';
import { PUBLICATION } from '../../lib/publication';
import { LANG_LANDMARK } from '../../render/landmarks';
import { EditionInfo } from './EditionInfo';
import { PublisherStamp } from './PublisherStamp';

/** The front-page nameplate: the title set large on the left, the date & weather ear on the right. */
export function Masthead() {
  const { lang, t } = useI18n();
  const landmark = t.landmarks[LANG_LANDMARK[lang]];
  const [name, ...tagline] = PAGE[lang].tagline.split(/\s+·\s+/);
  return (
    <section aria-label={PUBLICATION.nameMy} className="pt-4 md:pt-6">
      {/* Title set flush left; the date & weather ear sits to its right (below it on phones). */}
      <div className="@container grid grid-cols-1 items-center gap-y-3 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:gap-x-6 md:py-5">
        <div className="flex min-w-0 items-center gap-[3cqi] text-left">
          <p className="ink-edge whitespace-nowrap text-ink" lang="my" aria-hidden="true">
            <span
              className="ink-press inline-flex items-baseline justify-start pt-[0.3em] md:pt-[0.1em] text-[min(19cqi,5.75rem)] md:text-[min(9.6cqi,8.5rem)]"
              style={{ ['--d' as string]: '120ms' }}
            >
              <span className="font-display font-black leading-[1.55]">ပုံရိပ်</span>
              <span className="ml-[0.16em] font-latin text-[0.6em] font-bold italic leading-none tracking-[-0.01em]">daily</span>
            </span>
          </p>
          {/* Publisher's seal, centred between the nameplate and the date & weather ear;
              on phones it takes the space to the right of "daily" (sizes follow the container). */}
          <div
            className="stamp-in ml-auto shrink-0 md:ml-0 md:flex md:flex-1 md:justify-center"
            style={{ ['--d' as string]: '900ms' }}
          >
            <PublisherStamp className="w-[min(25cqi,7rem)] md:w-[min(19cqi,12rem)]" />
          </div>
        </div>

        <div
          className="paper-in border-y border-ink py-2 md:w-52 md:justify-self-end md:border-y-0 md:border-l md:py-0 md:pl-5 lg:w-60"
          style={{ ['--d' as string]: '500ms' }}
        >
          <EditionInfo />
        </div>
      </div>

      <div className="paper-in flex items-baseline justify-between gap-4 pb-2" style={{ ['--d' as string]: '600ms' }}>
        <p className="min-w-0 text-left font-latin text-[0.72rem] italic tracking-wide text-ink-soft sm:text-sm">
          {name}
          <span className="hidden sm:inline"> &nbsp;·&nbsp; {tagline.join(' · ')}</span>
        </p>
        {/* City edition: follows the interface language, like the watermark below. */}
        <p className="edition-label shrink-0 text-right text-[0.72rem] text-ink sm:text-sm" title={t.landing.plate(landmark.name, landmark.city)}>
          {landmark.edition}
        </p>
      </div>
      <div className="rule-double rule-draw" style={{ ['--d' as string]: '250ms' }} />
    </section>
  );
}
