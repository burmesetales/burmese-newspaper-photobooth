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
  children?: React.ReactNode;
}

function Corner({ className }: { className: string }) {
  return <span aria-hidden="true" className={`absolute h-6 w-6 border-paper/80 ${className}`} />;
}

/** Live camera preview dressed as a press-camera ground glass. */
export function Viewfinder({ videoRef, status, mirrored, countdown, flashKey, shotLabel, children }: Props) {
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
        <div className="fade-in pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-ink/70 px-3 py-0.5 backdrop-blur-sm sm:top-5">
          <span className="text-sm leading-relaxed whitespace-nowrap text-paper">{shotLabel}</span>
        </div>
      )}

      {(status === 'requesting' || status === 'idle') && (
        <div className="fade-in absolute inset-0 flex flex-col items-center justify-center gap-3 text-paper">
          <span className="spinner" aria-hidden="true" />
          <span className="font-display text-lg leading-relaxed">{t.booth.starting}</span>
          <span className="text-sm opacity-75">{t.booth.waiting}</span>
        </div>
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
