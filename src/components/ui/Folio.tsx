import { formatMyanmarDate } from '../../lib/myanmar';
import { PUBLICATION } from '../../lib/publication';

/** Volume · date · price strip at the very top of the page. */
export function Folio({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rule-thin border-b border-ink">
      <div className={`my flex items-center justify-between gap-3 px-1 ${compact ? 'py-0.5 text-[0.7rem]' : 'py-1 text-xs sm:text-[0.8rem]'} text-ink-soft`}>
        <span className="whitespace-nowrap">
          {PUBLICATION.volume} · {PUBLICATION.issue}
        </span>
        <span className="hidden truncate text-ink sm:block">{formatMyanmarDate()}</span>
        <span className="whitespace-nowrap">
          {PUBLICATION.city} · {PUBLICATION.price}
        </span>
      </div>
    </div>
  );
}
