import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { compositionSize, drawComposition, prepareComposition } from '../../render/compose';
import type { Composition } from '../../render/types';

interface Props {
  composition: Composition;
  /** Accessible description of the rendered page. */
  label: string;
  /** Upper bound on backing-store width in CSS px (× devicePixelRatio). */
  maxWidth?: number;
  className?: string;
  debounceMs?: number;
  /** When this changes (layout, filter, paper), the redraw "develops" in rather than snapping. */
  transitionKey?: string;
  /**
   * Hold the first drawing until the canvas is near the screen and the browser
   * is idle, one deferred canvas at a time. For pages that aren't the main
   * thing on screen, so their drawing never stalls the opening animations.
   */
  deferFirstDraw?: boolean;
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

type IdleWindow = { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
// Deferred first drawings run one after another, each in its own idle period.
let idleQueue: Promise<void> = Promise.resolve();
function whenIdle<T>(job: () => Promise<T> | T): Promise<T> {
  const run = idleQueue.then(
    () =>
      new Promise<T>((resolve, reject) => {
        const go = () => Promise.resolve().then(job).then(resolve, reject);
        const idle = (window as IdleWindow).requestIdleCallback;
        if (idle) idle(go, { timeout: 1500 });
        else setTimeout(go, 60);
      }),
  );
  idleQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

/**
 * Renders a composition with the exact same code path as the PNG export,
 * sized to its container. Rendering is debounced so typing stays smooth.
 */
export function CompositionCanvas({
  composition,
  label,
  maxWidth = 1400,
  className = '',
  debounceMs = 90,
  transitionKey,
  deferFirstDraw = false,
}: Props) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const lastKey = useRef(transitionKey);
  const [cssWidth, setCssWidth] = useState(0);
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState(!deferFirstDraw);
  const { w, h } = compositionSize(composition);

  // Deferred canvases wait until they're within a screen or so of view.
  useEffect(() => {
    if (near) return;
    const el = wrapRef.current;
    if (!el || !('IntersectionObserver' in window)) return setNear(true);
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), {
      rootMargin: '600px 0px',
    });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setCssWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!cssWidth || !near) return;
    let cancelled = false;
    const id = setTimeout(
      async () => {
        try {
          // Loads the exact glyphs on this page (Japanese faces come in ~120 subsets)
          // and the background image, so the first frame is complete.
          await prepareComposition(composition);
        } catch {
          /* fall through: draw with whatever fonts are available */
        }
        const canvas = canvasRef.current;
        if (cancelled || !canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const px = Math.min(cssWidth, maxWidth) * dpr;
        const draw = () => {
          if (!cancelled) drawComposition(canvas, composition, px / w);
        };
        if (deferFirstDraw && !ready) await whenIdle(draw);
        else draw();
        if (cancelled) return;
        if (ready && transitionKey !== lastKey.current && !reducedMotion()) {
          canvas.animate([{ opacity: 0.25, filter: 'blur(1.5px)' }, { opacity: 1, filter: 'blur(0)' }], {
            duration: 320,
            easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
          });
        }
        lastKey.current = transitionKey;
        setReady(true);
      },
      ready ? debounceMs : 0,
    );
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composition, cssWidth, maxWidth, w, debounceMs, near]);

  return (
    <div ref={wrapRef} className={`relative w-full ${className}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <canvas ref={canvasRef} role="img" aria-label={label} className="block h-full w-full" />
      <div
        aria-hidden={ready}
        className={`shimmer absolute inset-0 flex items-center justify-center transition-opacity duration-300 ${ready ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
      >
        <span className="text-xs tracking-wide text-ink-mute">{t.editor.settingType}</span>
      </div>
    </div>
  );
}
