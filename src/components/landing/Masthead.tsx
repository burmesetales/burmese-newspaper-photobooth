import { PUBLICATION } from '../../lib/publication';
import { Folio } from '../ui/Folio';
import { EditionInfo } from './EditionInfo';

export function Masthead() {
  return (
    <header>
      <div className="paper-in" style={{ ['--d' as string]: '0ms' }}>
        <Folio />
      </div>

      {/* Title centred on the page; the date & weather ear sits to its right (below it on phones). */}
      <div className="@container grid grid-cols-1 items-center gap-y-3 py-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-x-6 md:py-5">
        <div className="min-w-0 text-center md:col-start-2">
          <h1 className="ink-edge whitespace-nowrap text-ink" aria-label={PUBLICATION.nameMy}>
            <span
              aria-hidden="true"
              className="ink-press inline-flex items-baseline justify-center pt-[0.1em] text-[min(19cqi,5.75rem)] md:text-[min(9.6cqi,8.5rem)]"
              style={{ ['--d' as string]: '120ms' }}
            >
              <span className="font-display font-black leading-[1.55]">ပုံရိပ်</span>
              <span className="ml-[0.16em] font-latin text-[0.6em] font-bold italic leading-none tracking-[-0.01em]">
                daily
              </span>
            </span>
          </h1>
        </div>

        <div
          className="paper-in border-y border-ink py-2 md:w-52 md:justify-self-end md:border-y-0 md:border-l md:py-0 md:pl-5 lg:w-60"
          style={{ ['--d' as string]: '500ms' }}
        >
          <EditionInfo />
        </div>
      </div>

      <p
        className="paper-in pb-2 text-center font-latin text-[0.72rem] italic tracking-wide text-ink-soft sm:text-sm"
        style={{ ['--d' as string]: '600ms' }}
      >
        {PUBLICATION.nameEn.toUpperCase()}
        <span className="hidden sm:inline"> &nbsp;·&nbsp; {PUBLICATION.taglineEn}</span>
      </p>
      <div className="rule-double rule-draw" style={{ ['--d' as string]: '250ms' }} />
    </header>
  );
}
