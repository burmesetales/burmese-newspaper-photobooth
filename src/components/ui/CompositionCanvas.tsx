import { useEffect, useRef, useState } from 'react';
import { ensureFontsLoaded } from '../../lib/fonts';
import { compositionSize, drawComposition } from '../../render/compose';
import type { Composition } from '../../render/types';

interface Props {
  composition: Composition;
  /** Accessible description of the rendered page. */
  label: string;
  /** Upper bound on backing-store width in CSS px (× devicePixelRatio). */
  maxWidth?: number;
  className?: string;
  debounceMs?: number;
}

/**
 * Renders a composition with the exact same code path as the PNG export,
 * sized to its container. Rendering is debounced so typing stays smooth.
 */
export function CompositionCanvas({ composition, label, maxWidth = 1400, className = '', debounceMs = 90 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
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
    const t = setTimeout(async () => {
      try {
        await ensureFontsLoaded();
      } catch {
        /* fall through: draw with whatever fonts are available */
      }
      if (cancelled || !canvasRef.current) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const px = Math.min(cssWidth, maxWidth) * dpr;
      drawComposition(canvasRef.current, composition, px / w);
      setReady(true);
    }, ready ? debounceMs : 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composition, cssWidth, maxWidth, w, debounceMs]);

  return (
    <div ref={wrapRef} className={`relative w-full ${className}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <canvas ref={canvasRef} role="img" aria-label={label} className="block h-full w-full" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center bg-paper-light/70">
          <span className="kicker text-ink-mute">Setting type…</span>
        </div>
      )}
    </div>
  );
}
