import { ensureFontsLoaded } from '../lib/fonts';
import { Renderer } from './renderer';
import { getTemplate } from './templates';
import type { Composition } from './types';

export function compositionSize(c: Composition) {
  return getTemplate(c.templateId).size(c.photos.length);
}

/**
 * Draw a composition at `scale` device pixels per layout unit. Preview and
 * export both go through here, so what you see is what you download.
 * Callers must have awaited `ensureFontsLoaded()` first.
 */
export function drawComposition(canvas: HTMLCanvasElement, c: Composition, scale: number) {
  const t = getTemplate(c.templateId);
  const { w, h } = t.size(c.photos.length);
  const pw = Math.round(w * scale);
  const ph = Math.round(h * scale);
  if (canvas.width !== pw) canvas.width = pw;
  if (canvas.height !== ph) canvas.height = ph;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available in this browser');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, pw, ph);
  const r = new Renderer(ctx, scale, w, h, c.treatment, c.photos);
  r.paper(c.paper);
  t.draw(r, c);
}

/** Full-resolution render for download. Long edge ≈ 3200px by default. */
export async function renderForExport(c: Composition, longEdge = 3200): Promise<HTMLCanvasElement> {
  await ensureFontsLoaded();
  const { w, h } = compositionSize(c);
  const scale = longEdge / Math.max(w, h);
  const canvas = document.createElement('canvas');
  drawComposition(canvas, c, scale);
  return canvas;
}
