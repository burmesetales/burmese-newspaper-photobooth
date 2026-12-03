import type { RefObject } from 'react';
import type { CameraStatus } from '../../camera/useCamera';
import { toMyanmarDigits } from '../../lib/myanmar';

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
  return (
    <div className="relative h-full w-full overflow-hidden bg-ink">
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        aria-label="Live camera preview"
        className="h-full w-full object-contain"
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

      {status === 'live' && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-ink/70 px-3 py-0.5 sm:top-5">
          <span className="my text-sm text-paper">{shotLabel}</span>
        </div>
      )}

      {(status === 'requesting' || status === 'idle') && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-paper">
          <span className="my font-display text-xl">ကင်မရာ ဖွင့်နေသည်…</span>
          <span className="font-latin text-sm italic opacity-80">Waiting for camera permission</span>
        </div>
      )}
      {status === 'paused' && (
        <div className="absolute inset-0 flex items-center justify-center text-paper">
          <span className="font-latin italic">Camera paused while this tab was hidden.</span>
        </div>
      )}

      <div aria-live="assertive" aria-atomic="true" className="sr-only">
        {countdown !== null && countdown > 0 ? `${countdown}` : ''}
      </div>
      {countdown !== null && countdown > 0 && (
        <div key={`count-${countdown}`} className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="animate-count flex flex-col items-center text-paper drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]">
            <span className="font-display font-black leading-none" style={{ fontSize: 'clamp(6rem, 22vmin, 14rem)' }}>
              {toMyanmarDigits(countdown)}
            </span>
            <span className="font-latin text-2xl italic">{countdown}</span>
          </div>
        </div>
      )}
      {flashKey > 0 && <div key={`flash-${flashKey}`} className="animate-flash pointer-events-none absolute inset-0 bg-paper-light" />}

      {children}
    </div>
  );
}
