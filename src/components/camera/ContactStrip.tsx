import { toMyanmarDigits } from '../../lib/myanmar';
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
  return (
    <ol className="grid w-full gap-2" style={{ gridTemplateColumns: `repeat(${shots.length}, minmax(0, 1fr))` }}>
      {shots.map((s, i) => {
        const isTarget = i === target && !s;
        return (
          <li key={i} className="flex min-w-0 flex-col gap-1">
            {s ? (
              <div className={`relative aspect-[4/3] border-2 ${isTarget ? 'border-stamp' : 'border-ink'} bg-ink`}>
                <img src={s.thumbUrl} alt={`Photograph ${i + 1}`} className="h-full w-full object-cover grayscale-[15%]" />
                <span className="absolute top-0 left-0 bg-ink px-1.5 font-display text-xs text-paper">{toMyanmarDigits(i + 1)}</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelect(i)}
                aria-label={`Frame ${i + 1}, empty${isTarget ? ', next to be taken' : ''}`}
                aria-current={isTarget ? 'step' : undefined}
                className={`flex aspect-[4/3] items-center justify-center border-2 border-dashed ${
                  isTarget ? 'border-stamp bg-stamp/5 text-stamp' : 'border-ink/50 text-ink-mute'
                }`}
              >
                <span className="font-display text-2xl font-bold">{toMyanmarDigits(i + 1)}</span>
              </button>
            )}
            <button
              type="button"
              disabled={!s || disabled}
              onClick={() => onRetake(i)}
              className="truncate border border-ink/70 px-1 py-0.5 text-[0.7rem] leading-tight disabled:invisible"
              aria-label={`Retake photograph ${i + 1}`}
            >
              <span className="my">ပြန်ရိုက်</span> <span className="font-latin">· Retake</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
