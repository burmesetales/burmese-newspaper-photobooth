import { useCallback, useEffect, useRef, useState } from 'react';
import { captureFrame } from '../../camera/capture';
import { useCamera } from '../../camera/useCamera';
import { toMyanmarDigits } from '../../lib/myanmar';
import { PUBLICATION } from '../../lib/publication';
import type { PhotoSession } from '../../session/usePhotoSession';
import type { ShotCount } from '../../session/types';
import { CameraErrorPanel } from './CameraErrorPanel';
import { ContactStrip } from './ContactStrip';
import { Viewfinder } from './Viewfinder';

const COUNTDOWN = 3;
const AUTO_PAUSE_MS = 1300;

interface Props {
  session: PhotoSession;
  onDone: () => void;
  onHome: () => void;
}

export function Booth({ session, onDone, onHome }: Props) {
  const cam = useCamera();
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [auto, setAuto] = useState(true);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const sequence = useRef(false);
  const autoTimer = useRef<number | undefined>(undefined);

  const live = cam.status === 'live';
  const shooting = countdown !== null;

  const cancel = useCallback(() => {
    sequence.current = false;
    clearTimeout(autoTimer.current);
    setCountdown(null);
  }, []);

  const shoot = useCallback(() => {
    if (!live || shooting || session.complete) return;
    setCaptureError(null);
    sequence.current = true;
    setCountdown(COUNTDOWN);
  }, [live, shooting, session.complete]);

  // Tick the countdown; capture at zero.
  useEffect(() => {
    if (countdown === null) return;
    if (countdown > 0) {
      const t = window.setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
      return () => clearTimeout(t);
    }
    const video = cam.videoRef.current;
    if (!video) return;
    setFlashKey((k) => k + 1);
    captureFrame(video, cam.mirrored)
      .then((shot) => session.capture(shot))
      .catch((e: Error) => {
        sequence.current = false;
        setCaptureError(e.message);
      })
      .finally(() => setCountdown(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown]);

  // Auto-advance through remaining empty frames.
  useEffect(() => {
    if (countdown !== null || !sequence.current) return;
    if (session.complete || !auto || !live) {
      sequence.current = false;
      return;
    }
    autoTimer.current = window.setTimeout(() => setCountdown(COUNTDOWN), AUTO_PAUSE_MS);
    return () => clearTimeout(autoTimer.current);
  }, [countdown, session.complete, auto, live, session.filled]);

  // If the camera drops mid-countdown, stop.
  useEffect(() => {
    if (!live) cancel();
  }, [live, cancel]);

  // Space bar triggers the shutter (when focus isn't on another control).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('button, input, textarea, select, a')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (shooting) cancel();
        else shoot();
      }
      if (e.key === 'Escape' && shooting) cancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shoot, cancel, shooting]);

  const leave = (to: () => void) => {
    cancel();
    cam.stop(); // stop tracks immediately, not just on unmount
    to();
  };

  const n = session.count;
  const shotLabel = session.complete
    ? `ပုံ ${toMyanmarDigits(n)} ပုံ ပြည့်ပြီ · All ${n} taken`
    : `ပုံ ${toMyanmarDigits(session.target + 1)} / ${toMyanmarDigits(n)} · Frame ${session.target + 1} of ${n}`;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b-[3px] border-double border-ink px-3 py-1.5 sm:px-5">
        <button type="button" onClick={() => leave(onHome)} className="btn-line px-2 py-1 text-sm">
          <span aria-hidden="true">←</span> <span className="font-latin">Front page</span>
        </button>
        <div className="min-w-0 text-center">
          <p className="truncate font-display text-lg leading-snug font-black sm:text-2xl">{PUBLICATION.nameMy}</p>
          <p className="kicker hidden text-[0.6rem] text-ink-mute sm:block">The Booth · <span className="my">ဓာတ်ပုံခန်း</span></p>
        </div>
        <div role="radiogroup" aria-label="Number of photographs" className="flex">
          {([3, 4] as ShotCount[]).map((c) => {
            const blocked = shooting || (c < session.filled && !!session.shots[c]);
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={session.count === c}
                disabled={blocked}
                onClick={() => session.setCount(c)}
                className="btn-line -ml-px min-w-11 px-2 py-1 text-sm"
                title={blocked && !shooting ? 'Retake or restart to use fewer frames' : undefined}
              >
                <span className="font-display">{toMyanmarDigits(c)}</span>
                <span className="font-latin text-xs">pics</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col landscape:flex-row">
        {/* Viewfinder */}
        <section aria-label="Camera" className="relative min-h-0 flex-1">
          <Viewfinder
            videoRef={cam.videoRef}
            status={cam.status}
            mirrored={cam.mirrored}
            countdown={countdown}
            flashKey={flashKey}
            shotLabel={shotLabel}
          >
            {cam.status === 'error' && cam.error && (
              <div className="absolute inset-0 flex items-center justify-center overflow-auto p-4">
                <CameraErrorPanel error={cam.error} onRetry={cam.retry} onHome={() => leave(onHome)} />
              </div>
            )}
          </Viewfinder>
        </section>

        {/* Controls */}
        <section
          aria-label="Booth controls"
          className="flex shrink-0 flex-col gap-3 border-ink bg-paper/95 p-3 portrait:border-t-2 landscape:w-72 landscape:overflow-y-auto landscape:border-l-2 sm:p-4 lg:landscape:w-80"
        >
          <ContactStrip
            shots={session.shots}
            target={session.target}
            disabled={shooting}
            onSelect={session.select}
            onRetake={(i) => {
              cancel();
              session.retake(i);
            }}
          />

          <div className="flex items-center justify-between gap-3 landscape:flex-col landscape:items-stretch">
            <button
              type="button"
              onClick={cam.switchCamera}
              disabled={cam.devices.length < 2 || shooting || !live}
              className="btn-line px-3 py-2 text-sm landscape:order-2"
              aria-label="Switch camera"
              title={cam.devices.length < 2 ? 'Only one camera available' : 'Switch camera'}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <path d="M9 13a3 3 0 0 1 5-2.2M15 13a3 3 0 0 1-5 2.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M14 9.5v1.6h-1.6M10 16.5v-1.6h1.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              <span className="hidden font-latin xs:inline landscape:inline">Switch</span>
            </button>

            {/* Shutter */}
            <div className="flex flex-col items-center gap-1 landscape:order-1">
              {session.complete ? (
                <button type="button" onClick={() => leave(onDone)} className="btn-ink px-5 py-3">
                  <span className="flex flex-col text-left leading-tight">
                    <span className="font-latin font-bold tracking-wider">TO THE PRESS →</span>
                    <span className="my text-xs opacity-85">စာမျက်နှာ ပြင်ဆင်ရန်</span>
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={shooting ? cancel : shoot}
                  disabled={!live && !shooting}
                  aria-label={shooting ? 'Cancel countdown' : `Take photograph ${session.target + 1}`}
                  className="group relative flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full border-[3px] border-ink bg-paper-light disabled:opacity-40"
                >
                  <span
                    className={`block rounded-full transition-all ${
                      shooting ? 'h-6 w-6 rounded-none bg-stamp' : 'h-12 w-12 bg-ink group-hover:h-[3.25rem] group-hover:w-[3.25rem]'
                    }`}
                  />
                </button>
              )}
              <span className="font-latin text-[0.7rem] text-ink-mute italic">
                {session.complete ? 'All frames taken' : shooting ? 'Tap to cancel' : 'Shutter · Space bar'}
              </span>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm landscape:order-3">
              <input
                type="checkbox"
                checked={auto}
                onChange={(e) => setAuto(e.target.checked)}
                className="h-4 w-4 accent-ink"
              />
              <span className="font-latin leading-tight">
                Auto
                <span className="hidden xs:inline landscape:inline"> sequence</span>
              </span>
            </label>
          </div>

          {captureError && (
            <p role="alert" className="font-latin text-sm text-stamp">
              Couldn’t capture: {captureError}
            </p>
          )}

          <div className="flex gap-2 landscape:mt-auto">
            <button
              type="button"
              className="btn-line flex-1 px-2 py-1.5 text-sm"
              disabled={session.filled === 0}
              onClick={() => {
                cancel();
                session.reset();
              }}
            >
              <span className="my">အစမှ</span> <span className="font-latin">· Restart</span>
            </button>
          </div>
          <p className="hidden font-latin text-xs leading-snug text-ink-mute landscape:block">
            Photos stay in this tab’s memory. The camera turns off when you leave this screen.
          </p>
        </section>
      </main>
    </div>
  );
}
