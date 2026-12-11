import { useCallback, useEffect, useRef, useState } from "react";
import { captureFrame } from "../../camera/capture";
import { useCamera } from "../../camera/useCamera";
import { useI18n } from "../../i18n";
import type { PhotoSession } from "../../session/usePhotoSession";
import type { ShotCount } from "../../session/types";
import { AppHeader } from "../ui/AppHeader";
import { Checkbox, GroupLabel, Segmented } from "../ui/Controls";
import { CameraErrorPanel } from "./CameraErrorPanel";
import { ContactStrip } from "./ContactStrip";
import { Viewfinder } from "./Viewfinder";

const TIMERS = [3, 5, 10] as const;
type Timer = (typeof TIMERS)[number];
const AUTO_PAUSE_MS = 1300;

interface Props {
  session: PhotoSession;
  onDone: () => void;
  onHome: () => void;
  onPrivacy: () => void;
}

export function Booth({ session, onDone, onHome, onPrivacy }: Props) {
  const { t, num } = useI18n();
  const cam = useCamera();
  const [countdown, setCountdown] = useState<number | null>(null);
  const [timer, setTimer] = useState<Timer>(3);
  const [flashKey, setFlashKey] = useState(0);
  const [auto, setAuto] = useState(true);
  const [captureError, setCaptureError] = useState(false);
  const sequence = useRef(false);
  const autoTimer = useRef<number | undefined>(undefined);

  const live = cam.status === "live";
  const shooting = countdown !== null;

  const cancel = useCallback(() => {
    sequence.current = false;
    clearTimeout(autoTimer.current);
    setCountdown(null);
  }, []);

  const shoot = useCallback(() => {
    if (!live || shooting || session.complete) return;
    setCaptureError(false);
    sequence.current = true;
    setCountdown(timer);
  }, [live, shooting, session.complete, timer]);

  // Tick the countdown; capture at zero.
  useEffect(() => {
    if (countdown === null) return;
    if (countdown > 0) {
      const id = window.setTimeout(
        () => setCountdown((c) => (c === null ? null : c - 1)),
        1000,
      );
      return () => clearTimeout(id);
    }
    const video = cam.videoRef.current;
    if (!video) return;
    setFlashKey((k) => k + 1);
    captureFrame(video, cam.mirrored)
      .then((shot) => session.capture(shot))
      .catch((e: Error) => {
        sequence.current = false;
        if (import.meta.env.DEV) console.error(e);
        setCaptureError(true);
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
    autoTimer.current = window.setTimeout(
      () => setCountdown(timer),
      AUTO_PAUSE_MS,
    );
    return () => clearTimeout(autoTimer.current);
  }, [countdown, session.complete, auto, live, session.filled, timer]);

  // If the camera drops mid-countdown, stop.
  useEffect(() => {
    if (!live) cancel();
  }, [live, cancel]);

  // Space bar triggers the shutter (when focus isn't on another control).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('button, input, textarea, select, a, [role="menu"]'))
        return;
      if (e.code === "Space") {
        e.preventDefault();
        if (shooting) cancel();
        else shoot();
      }
      if (e.key === "Escape" && shooting) cancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shoot, cancel, shooting]);

  // An explicit off switch, so the reader can stop the camera without leaving.
  const [camOff, setCamOff] = useState(false);
  const turnOff = () => {
    cancel();
    cam.stop();
    setCamOff(true);
  };
  const turnOn = () => {
    setCamOff(false);
    cam.retry();
  };

  const leave = (to: () => void) => {
    cancel();
    cam.stop(); // stop tracks immediately, not just on unmount
    to();
  };

  const n = session.count;
  const shotLabel = session.complete
    ? t.booth.allTakenCount(n)
    : t.booth.frameOf(session.target + 1, n);
  const oneCamera = cam.devices.length < 2;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <AppHeader onHome={() => leave(onHome)} step="shoot" />

      <main className="flex min-h-0 flex-1 flex-col landscape:flex-row">
        {/* Viewfinder: the focus of the screen */}
        <section
          aria-label={t.booth.cameraRegion}
          className="relative min-h-0 flex-1"
        >
          <Viewfinder
            videoRef={cam.videoRef}
            status={cam.status}
            mirrored={cam.mirrored}
            countdown={countdown}
            flashKey={flashKey}
            shotLabel={shotLabel}
            taken={session.shots.map(Boolean)}
            off={camOff ? { onTurnOn: turnOn } : undefined}
          >
            {cam.status === "error" && cam.error && (
              <div className="absolute inset-0 flex items-center justify-center overflow-auto p-4">
                <CameraErrorPanel
                  error={cam.error}
                  onRetry={cam.retry}
                  onHome={() => leave(onHome)}
                />
              </div>
            )}
          </Viewfinder>
        </section>

        {/* Controls */}
        <section
          aria-label={t.booth.controlsRegion}
          className="panel flex shrink-0 flex-col gap-3 p-3 portrait:border-t landscape:w-80 landscape:overflow-y-auto landscape:border-l sm:gap-4 sm:p-4 lg:landscape:w-[22rem]"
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

          {/* Primary action row: camera · shutter · start over */}
          <div className="grid grid-cols-[4.75rem_minmax(0,1fr)_4.75rem] items-center gap-2">
            <button
              type="button"
              onClick={cam.switchCamera}
              disabled={oneCamera || shooting || !live}
              className="ui-btn ui-btn-ghost side-action justify-self-start"
              aria-label={t.booth.switchCamera}
              title={oneCamera ? t.booth.onlyOneCamera : t.booth.switchCamera}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M4 8h3l2-3h6l2 3h3v11H4z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M9 13a3 3 0 0 1 5-2.2M15 13a3 3 0 0 1-5 2.2"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                />
                <path
                  d="M14 9.5v1.6h-1.6M10 16.5v-1.6h1.6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                />
              </svg>
              <span className="side-action-label">{t.booth.switchCamera}</span>
            </button>

            <div className="flex min-w-0 flex-col items-center gap-1">
              {session.complete ? (
                <button
                  type="button"
                  onClick={() => leave(onDone)}
                  className="ui-btn ui-btn-primary pop-in min-h-14 max-w-full px-4 py-2 text-center text-[0.95rem] whitespace-normal"
                >
                  {t.booth.continue}
                  <span aria-hidden="true">→</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={shooting ? cancel : shoot}
                  disabled={!live && !shooting}
                  aria-label={
                    shooting
                      ? t.booth.cancel
                      : t.booth.shutter(session.target + 1)
                  }
                  className="shutter group"
                  data-shooting={shooting}
                >
                  <span className="shutter-core" />
                </button>
              )}
            </div>

            <button
              type="button"
              className="ui-btn ui-btn-ghost side-action justify-self-end"
              disabled={session.filled === 0}
              onClick={() => {
                cancel();
                session.reset();
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M3 8a5 5 0 1 0 1.5-3.6M3 2.5V5h2.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
              <span className="side-action-label">{t.booth.restart}</span>
            </button>
          </div>
          <p
            className="-mt-1 text-center text-[0.72rem] text-ink-mute"
            aria-hidden="true"
          >
            {session.complete
              ? t.booth.allTaken
              : shooting
                ? t.booth.cancelHint
                : t.booth.shutterHint}
          </p>

          {captureError && (
            <p role="alert" className="text-sm text-stamp">
              {t.booth.captureError}
            </p>
          )}

          {/* Session settings */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-3 border-t border-ink/15 pt-3 landscape:grid-cols-1">
            <div>
              <GroupLabel id="frames-l">{t.booth.frames}</GroupLabel>
              <Segmented<ShotCount>
                label={t.booth.frames}
                size="sm"
                value={session.count}
                onChange={session.setCount}
                options={([3, 4] as ShotCount[]).map((c) => {
                  const blocked =
                    shooting || (c < session.filled && !!session.shots[c]);
                  return {
                    value: c,
                    // Just the numeral in the compact portrait bar; "4 photos" in the side panel.
                    label: (
                      <>
                        <span className="landscape:hidden">{num(c)}</span>
                        <span className="hidden landscape:inline">
                          {t.booth.framesOption(c)}
                        </span>
                      </>
                    ),
                    disabled: blocked,
                    title:
                      blocked && !shooting ? t.booth.framesBlocked : undefined,
                  };
                })}
              />
            </div>
            <div>
              <GroupLabel>{t.booth.timer}</GroupLabel>
              <Segmented<Timer>
                label={t.booth.timer}
                size="sm"
                value={timer}
                onChange={setTimer}
                options={TIMERS.map((s) => ({
                  value: s,
                  label: t.booth.timerOption(s),
                  disabled: shooting,
                }))}
              />
            </div>
            <div className="col-span-2 landscape:col-span-1">
              <Checkbox
                checked={auto}
                onChange={setAuto}
                label={t.booth.auto}
                hint={t.booth.autoHint}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 border-t border-ink/15 pt-3 landscape:mt-auto">
            {/* Portrait phones: switch and consent share a row, to keep the preview tall. */}
            <div className="flex items-center gap-3 landscape:flex-col landscape:items-start landscape:gap-2">
              <button
                type="button"
                onClick={camOff ? turnOn : turnOff}
                disabled={!camOff && cam.status === "error"}
                aria-pressed={camOff}
                className="ui-btn ui-btn-ghost h-9 shrink-0 justify-start gap-2 px-2 text-[0.8rem]"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  aria-hidden="true"
                >
                  <path d="M3 7h3l2-2h8l2 2h3v12H3z" />
                  <circle cx="12" cy="13" r="3.5" />
                  {!camOff && <path d="M3 3l18 18" />}
                </svg>
                {camOff ? t.booth.cameraOn : t.booth.cameraOff}
              </button>
              <p className="min-w-0 text-xs leading-snug text-ink-soft landscape:px-2">
                {t.booth.consent}
              </p>
            </div>
            <p className="hidden text-xs leading-normal text-ink-mute landscape:block">
              {t.booth.privacy}{" "}
              <a
                href="#/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  leave(onPrivacy);
                }}
                className="welcome-link whitespace-nowrap text-ink-soft"
              >
                {t.privacy.kicker}
              </a>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
