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
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Renders a composition with the exact same code path as the PNG export,
 * sized to its container. Rendering is debounced so typing stays smooth.
 */
export function CompositionCanvas({ composition, label, maxWidth = 1400, className = '', debounceMs = 90, transitionKey }: Props) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const lastKey = useRef(transitionKey);
  const [cssWidth, setCssWidth] = useState(0);
  const [ready, setReady] = useState(false);
  const { w, h } = compositionSize(composition);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setCssWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!cssWidth) return;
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
        drawComposition(canvas, composition, px / w);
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
  }, [composition, cssWidth, maxWidth, w, debounceMs]);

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
