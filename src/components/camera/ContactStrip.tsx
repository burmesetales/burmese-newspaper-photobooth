import { useI18n } from '../../i18n';
import type { Shot } from '../../session/types';

interface Props {
  shots: (Shot | null)[];
  target: number;
  disabled: boolean;
  onSelect: (i: number) => void;
  onRetake: (i: number) => void;
}

/** Contact sheet of the session's frames; tap an empty frame to aim at it, or retake a filled one. */
export function ContactStrip({ shots, target, disabled, onSelect, onRetake }: Props) {
  const { t, num } = useI18n();
  return (
    <ol className="grid w-full gap-2" style={{ gridTemplateColumns: `repeat(${shots.length}, minmax(0, 1fr))` }}>
      {shots.map((s, i) => {
        const isTarget = i === target && !s;
        return (
          <li key={i} className="@container flex min-w-0 flex-col gap-1">
            {s ? (
              <div className="frame-filled relative aspect-[4/3] overflow-hidden border border-ink bg-ink">
                <img key={s.id} src={s.thumbUrl} alt={t.booth.photoAlt(i + 1)} className="develop h-full w-full object-cover" />
                <span className="absolute top-0 left-0 bg-ink px-1.5 text-[0.7rem] leading-5 text-paper">{num(i + 1)}</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelect(i)}
                aria-label={t.booth.frameEmpty(i + 1, isTarget)}
                aria-current={isTarget ? 'step' : undefined}
                className={`frame-empty flex aspect-[4/3] items-center justify-center border border-dashed ${
                  isTarget ? 'is-target border-ink bg-ink/[0.06] text-ink' : 'border-ink/40 text-ink-mute'
                }`}
              >
                <span className="font-display text-xl font-bold">{num(i + 1)}</span>
              </button>
            )}
            <button
              type="button"
              disabled={!s || disabled}
              onClick={() => onRetake(i)}
              className="ui-btn ui-btn-ghost h-7 truncate px-1 text-[0.72rem] disabled:invisible"
              aria-label={t.booth.retakeN(i + 1)}
              title={t.booth.retake}
            >
              <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
                <path d="M3 8a5 5 0 1 0 1.5-3.6M3 2.5V5h2.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              {/* Icon only when the frame is too narrow for the word (e.g. German "Wiederholen"). */}
              <span className="hidden truncate @[6.5rem]:inline">{t.booth.retake}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
