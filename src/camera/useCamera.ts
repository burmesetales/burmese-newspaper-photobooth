import { useCallback, useEffect, useRef, useState } from 'react';

export type CameraStatus = 'idle' | 'requesting' | 'live' | 'paused' | 'error';
export type CameraErrorKind = 'unsupported' | 'insecure' | 'denied' | 'notfound' | 'busy' | 'ended' | 'unknown';

export interface CameraError {
  kind: CameraErrorKind;
  detail?: string;
}

function classify(err: unknown): CameraError {
  const name = (err as { name?: string })?.name ?? '';
  const detail = (err as { message?: string })?.message;
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
    case 'PermissionDeniedError':
      return { kind: 'denied', detail };
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
      return { kind: 'notfound', detail };
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return { kind: 'busy', detail };
    default:
      return { kind: 'unknown', detail };
  }
}

const IDEAL = { width: { ideal: 1920 }, height: { ideal: 1080 } };

/**
 * Owns a single camera MediaStream bound to a <video> element.
 * - Starts on mount, and always stops every track on unmount, page hide,
 *   or when the tab goes to the background (restarted on return).
 * - Ignores stale getUserMedia results when the user switches quickly.
 */
export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestId = useRef(0);
  const wantedDevice = useRef<string | undefined>(undefined);

  const [status, setStatus] = useState<CameraStatus>('idle');
  const [error, setError] = useState<CameraError | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState<string | undefined>();
  const [mirrored, setMirrored] = useState(true);
  const [resolution, setResolution] = useState<{ w: number; h: number } | null>(null);
  const deviceIdRef = useRef(deviceId);
  deviceIdRef.current = deviceId;
  const statusRef = useRef(status);
  statusRef.current = status;

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const all = await navigator.mediaDevices.enumerateDevices();
    setDevices(all.filter((d) => d.kind === 'videoinput'));
  }, []);

  const start = useCallback(
    async (id?: string) => {
      if (!window.isSecureContext) {
        setError({ kind: 'insecure' });
        setStatus('error');
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setError({ kind: 'unsupported' });
        setStatus('error');
        return;
      }
      const req = ++requestId.current;
      wantedDevice.current = id;
      stopTracks();
      setStatus('requesting');
      setError(null);

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: id ? { deviceId: { exact: id }, ...IDEAL } : { facingMode: 'user', ...IDEAL },
        });
      } catch (err) {
        if (req !== requestId.current) return;
        // A remembered device may have been unplugged — fall back to any camera.
        if (id && classify(err).kind === 'notfound') return start(undefined);
        setError(classify(err));
        setStatus('error');
        return;
      }
      if (req !== requestId.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      const settings = track.getSettings();
      setDeviceId(settings.deviceId);
      // Front / unknown (laptop) cameras are mirrored like a looking-glass.
      setMirrored(settings.facingMode !== 'environment');
      track.addEventListener('ended', () => {
        if (streamRef.current === stream) {
          setError({ kind: 'ended' });
          setStatus('error');
        }
      });

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        try {
          await video.play();
        } catch {
          /* autoplay is allowed for muted inline video; ignore benign aborts */
        }
        const onMeta = () => setResolution({ w: video.videoWidth, h: video.videoHeight });
        if (video.readyState >= 1) onMeta();
        else video.addEventListener('loadedmetadata', onMeta, { once: true });
        // Phones swap the frame's width and height when turned.
        video.onresize = onMeta;
      }
      setStatus('live');
      // Labels are only exposed after permission is granted.
      refreshDevices();
    },
    [refreshDevices, stopTracks],
  );

  const stop = useCallback(() => {
    requestId.current++;
    stopTracks();
    setStatus('idle');
  }, [stopTracks]);

  const switchCamera = useCallback(() => {
    if (devices.length < 2) return;
    const i = devices.findIndex((d) => d.deviceId === deviceId);
    const next = devices[(i + 1) % devices.length];
    start(next.deviceId);
  }, [devices, deviceId, start]);

  useEffect(() => {
    start();
    const onDeviceChange = () => refreshDevices();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (streamRef.current) {
          requestId.current++;
          stopTracks();
          setStatus('paused');
        }
      } else {
        if (statusRef.current === 'paused') start(wantedDevice.current ?? deviceIdRef.current);
      }
    };
    const onPageHide = () => stopTracks();
    navigator.mediaDevices?.addEventListener?.('devicechange', onDeviceChange);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      navigator.mediaDevices?.removeEventListener?.('devicechange', onDeviceChange);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      requestId.current++;
      stopTracks();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  return {
    videoRef,
    status,
    error,
    devices,
    deviceId,
    mirrored,
    resolution,
    retry: () => start(deviceIdRef.current),
    switchCamera,
    selectDevice: start,
    stop,
  };
}
