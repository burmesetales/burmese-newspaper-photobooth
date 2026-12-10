import type { RefObject } from 'react';
import type { CameraStatus } from '../../camera/useCamera';
import { useI18n } from '../../i18n';

interface Props {
  videoRef: RefObject<HTMLVideoElement>;
  status: CameraStatus;
  mirrored: boolean;
  countdown: number | null;
  flashKey: number;
  shotLabel: string;
  /** Which frames already hold a photograph, shown as dots beside the counter. */
  taken: boolean[];
  children?: React.ReactNode;
  /** Camera turned off by the reader: show a notice and a way back on. */
  off?: { onTurnOn: () => void };
}

function Corner({ className }: { className: string }) {
  return <span aria-hidden="true" className={`absolute h-6 w-6 border-paper/80 ${className}`} />;
}

/** Live camera preview dressed as a press-camera ground glass. */
export function Viewfinder({ videoRef, status, mirrored, countdown, flashKey, shotLabel, taken, children, off }: Props) {
  const { t, num } = useI18n();
  const live = status === 'live';
  return (
    <div className="relative h-full w-full overflow-hidden bg-ink">
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        aria-label={t.booth.livePreview}
        className={`h-full w-full object-contain transition-opacity duration-500 ${live ? 'opacity-100' : 'opacity-0'}`}
        style={{ transform: mirrored ? 'scaleX(-1)' : undefined }}
      />

      {/* Ground-glass marks */}
      <div className="pointer-events-none absolute inset-3 sm:inset-5">
        <Corner className="top-0 left-0 border-t-2 border-l-2" />
        <Corner className="top-0 right-0 border-t-2 border-r-2" />
        <Corner className="bottom-0 left-0 border-b-2 border-l-2" />
        <Corner className="right-0 bottom-0 border-r-2 border-b-2" />
        <span className="absolute top-1/2 left-1/2 h-px w-8 -translate-x-1/2 bg-paper/50" />
        <span className="absolute top-1/2 left-1/2 h-8 w-px -translate-y-1/2 bg-paper/50" />
      </div>

      {live && (
        <>
          <div className="fade-in pointer-events-none absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-2.5 rounded-full bg-ink/70 px-3 py-0.5 backdrop-blur-sm sm:top-5">
            <span className="text-sm leading-relaxed whitespace-nowrap text-paper">{shotLabel}</span>
            <span className="flex gap-1" aria-hidden="true">
              {taken.map((f, i) => (
                <span key={i} className={`h-1.5 w-1.5 rounded-full border border-paper/80 ${f ? 'bg-paper' : ''}`} />
              ))}
            </span>
          </div>
          {/* Camera status, stated where the eye already is. */}
          <div className="fade-in pointer-events-none absolute bottom-3 left-1/2 flex max-w-[calc(100%-5rem)] -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink/70 px-3 py-0.5 backdrop-blur-sm sm:bottom-5">
            <span className="h-2 w-2 shrink-0 rounded-full bg-stamp ring-1 ring-paper/60" aria-hidden="true" />
            <span className="truncate text-xs leading-relaxed text-paper">{t.booth.onDevice}</span>
          </div>
        </>
      )}

      {off && status === 'idle' ? (
        <div className="fade-in absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-paper">
          <span className="font-display text-lg leading-relaxed">{t.booth.offTitle}</span>
          <span className="max-w-xs text-sm opacity-75">{t.booth.offBody}</span>
          <button type="button" onClick={off.onTurnOn} className="ui-btn mt-1 h-10 border border-paper/60 px-4 text-paper hover:bg-paper/10">
            {t.booth.cameraOn}
          </button>
        </div>
      ) : (
        (status === 'requesting' || status === 'idle') && (
          <div className="fade-in absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-paper">
            <span className="spinner" aria-hidden="true" />
            <span className="font-display text-lg leading-relaxed">{t.booth.starting}</span>
            <span className="text-sm opacity-75">{t.booth.waiting}</span>
            <span className="max-w-xs text-xs opacity-60">{t.booth.why}</span>
          </div>
        )
      )}
      {status === 'paused' && (
        <div className="fade-in absolute inset-0 flex items-center justify-center p-6 text-center text-paper">
          <span>{t.booth.paused}</span>
        </div>
      )}

      <div aria-live="assertive" aria-atomic="true" className="sr-only">
        {countdown !== null && countdown > 0 ? num(countdown) : ''}
      </div>
      {countdown !== null && countdown > 0 && (
        <div key={`count-${countdown}`} className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span
            className="animate-count font-display leading-[1.4] font-black text-paper drop-shadow-[0_4px_16px_rgba(0,0,0,0.55)]"
            style={{ fontSize: 'clamp(6rem, 24vmin, 15rem)' }}
          >
            {num(countdown)}
          </span>
        </div>
      )}
      {flashKey > 0 && <div key={`flash-${flashKey}`} className="animate-flash pointer-events-none absolute inset-0 bg-paper-light" />}

      {children}
    </div>
  );
}
