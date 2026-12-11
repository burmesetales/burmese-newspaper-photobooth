import { ensureFontsLoaded } from '../lib/fonts';
import { drawBackground, prepareBackground } from './landmarks';
import { Renderer } from './renderer';
import { getTemplate } from './templates';
import { PAGE } from '../i18n/page';
import type { Composition } from './types';

/** Every string that may be drawn on the page, so its glyphs can be loaded first. */
export function compositionText(c: Composition): string {
  const t = c.text;
  const p = PAGE[c.lang];
  return [
    t.masthead, t.headline, t.subhead, t.story, t.date, ...t.captions,
    p.volume, p.price, p.tagline, p.earSpecial, p.earPhrase, p.earWeather, p.earKeepsake, p.storyKicker,
    p.byline, p.societyBanner, p.sideHeading, p.imprint, ...Object.values(p.advert), '0123456789()「」“”…',
  ].join('');
}

/** Load the faces (and unicode-range subsets) this composition needs. */
export const prepareFonts = (c: Composition) => ensureFontsLoaded(compositionText(c));

/** Everything that must be ready before a first draw: fonts and the background image. */
export const prepareComposition = (c: Composition) => Promise.all([prepareFonts(c), prepareBackground(c.background)]);

/** Long edge of the processed background in live previews; exports use full resolution. */
const PREVIEW_BACKGROUND_PX = 1800;

export function compositionSize(c: Composition) {
  return getTemplate(c.templateId).size(c.photos.length);
}

/**
 * Draw a composition at `scale` device pixels per layout unit. Preview and
 * export both go through here, so what you see is what you download.
 * Callers must have awaited `prepareComposition(c)` first.
 */
export function drawComposition(canvas: HTMLCanvasElement, c: Composition, scale: number, backgroundPx = PREVIEW_BACKGROUND_PX) {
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
  // The background is its own layer: on the paper, beneath every template element.
  if (c.background) drawBackground(ctx, w, h, scale, c.background, backgroundPx);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  t.draw(r, c);
}

/** Full-resolution render for download. Long edge ≈ 3200px by default. */
export async function renderForExport(c: Composition, longEdge = 3200): Promise<HTMLCanvasElement> {
  await prepareComposition(c);
  const { w, h } = compositionSize(c);
  const scale = longEdge / Math.max(w, h);
  const canvas = document.createElement('canvas');
  drawComposition(canvas, c, scale, longEdge);
  return canvas;
}
