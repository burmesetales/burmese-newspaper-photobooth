import { mulberry32 } from '../lib/random';
import type { PhotoSource, Tone, Treatment } from '../render/types';

/**
 * Photo treatments, all done locally with the Canvas API.
 *
 * Every effect is defined in *layout units* rather than device pixels
 * (`unitPx` = pixels per layout unit), so a low-resolution editor preview
 * and the full-resolution export produce the same image — just sharper.
 */

export function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function ctx2d(c: HTMLCanvasElement, willRead = false) {
  const ctx = c.getContext('2d', { willReadFrequently: willRead });
  if (!ctx) throw new Error('Canvas 2D is not available in this browser');
  return ctx;
}

/** Draw `src` into the destination box, cropping to fill (object-fit: cover). */
export function drawCover(
  ctx: CanvasRenderingContext2D,
  src: PhotoSource,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const sr = src.width / src.height;
  const dr = dw / dh;
  let sw = src.width;
  let sh = src.height;
  if (sr > dr) sw = sh * dr;
  else sh = sw / dr;
  // Bias crops slightly upward — faces sit in the upper third of a selfie.
  const sx = (src.width - sw) / 2;
  const sy = Math.max(0, (src.height - sh) * 0.38);
  ctx.drawImage(src.image, sx, sy, sw, sh, dx, dy, dw, dh);
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Gentle S-curve; newsprint never reaches true black or white. */
function printCurve(l: number): number {
  const x = l / 255;
  const s = x * x * (3 - 2 * x);
  const y = x + (s - x) * 0.55;
  return 20 + y * 216;
}

export function applyTone(ctx: CanvasRenderingContext2D, w: number, h: number, tone: Tone) {
  if (tone === 'original') return;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const l = printCurve(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    if (tone === 'bw') {
      d[i] = clamp(l + 3);
      d[i + 1] = clamp(l + 1);
      d[i + 2] = clamp(l - 3);
    } else {
      d[i] = clamp(l * 1.04 + 22);
      d[i + 1] = clamp(l * 0.9 + 9);
      d[i + 2] = clamp(l * 0.7 - 2);
    }
  }
  ctx.putImageData(img, 0, 0);
}

const INK: Record<Tone, string> = {
  original: '#1b1813',
  bw: '#1d1a15',
  sepia: '#3a2615',
};

/**
 * Amplitude-modulated halftone on a 45° screen, like a newspaper
 * photo-engraving. Dots are spaced in layout units so the screen ruling
 * looks the same at any export scale.
 */
export function applyHalftone(
  base: HTMLCanvasElement,
  tone: Tone,
  unitPx: number,
  dotUnits = 5,
): HTMLCanvasElement {
  const w = base.width;
  const h = base.height;
  const spacing = Math.max(2.2, dotUnits * unitPx);
  // Downsample: each pixel of `small` is the average colour of one screen cell.
  const sw = Math.max(1, Math.ceil(w / spacing) + 2);
  const sh = Math.max(1, Math.ceil(h / spacing) + 2);
  const small = createCanvas(sw, sh);
  const sctx = ctx2d(small, true);
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(base, 0, 0, sw, sh);
  const sd = sctx.getImageData(0, 0, sw, sh).data;

  const out = createCanvas(w, h);
  const o = ctx2d(out);
  // A faint continuous-tone underlay keeps faces legible at small sizes.
  o.globalAlpha = tone === 'original' ? 0.38 : 0.14;
  o.drawImage(base, 0, 0);
  o.globalAlpha = 1;

  const angle = Math.PI / 4;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const diag = Math.hypot(w, h);
  const cx = w / 2;
  const cy = h / 2;
  const maxR = spacing * 0.62;
  const ink = INK[tone];
  if (tone !== 'original') o.fillStyle = ink;

  for (let gy = -diag / 2; gy <= diag / 2; gy += spacing) {
    for (let gx = -diag / 2; gx <= diag / 2; gx += spacing) {
      const x = cx + gx * cos - gy * sin;
      const y = cy + gx * sin + gy * cos;
      if (x < -spacing || y < -spacing || x > w + spacing || y > h + spacing) continue;
      const si = Math.min(sw - 1, Math.max(0, Math.floor((x / w) * (sw - 2))));
      const sj = Math.min(sh - 1, Math.max(0, Math.floor((y / h) * (sh - 2))));
      const k = (sj * sw + si) * 4;
      const r = sd[k];
      const g = sd[k + 1];
      const b = sd[k + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const dark = 1 - lum;
      if (dark < 0.04) continue;
      const rad = maxR * Math.sqrt(dark);
      if (tone === 'original') {
        o.fillStyle = `rgb(${r * 0.7},${g * 0.7},${b * 0.7})`;
      }
      o.beginPath();
      o.arc(x, y, rad, 0, Math.PI * 2);
      o.fill();
    }
  }
  return out;
}

/**
 * Film grain + dust. The noise field is generated at a fixed density in
 * layout units from a seed, then scaled to the target, so preview and
 * export share the same grain pattern.
 */
export function applyGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  amount: number,
  unitPx: number,
  seed: number,
) {
  if (amount <= 0) return;
  const rand = mulberry32(seed);
  const gw = Math.max(1, Math.ceil(w / unitPx / 1.1));
  const gh = Math.max(1, Math.ceil(h / unitPx / 1.1));
  const noise = createCanvas(gw, gh);
  const nctx = ctx2d(noise);
  const img = nctx.createImageData(gw, gh);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    // Approximate gaussian by summing uniforms.
    const n = (rand() + rand() + rand() - 1.5) / 1.5;
    const v = 128 + n * 127;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  nctx.putImageData(img, 0, 0);

  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = Math.min(1, 0.25 + amount * 0.7);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(noise, 0, 0, w, h);
  ctx.restore();

  // Dust, hairs and scratches scale with the grain amount.
  ctx.save();
  const specks = Math.round(amount * (w * h) / (unitPx * unitPx) / 2600);
  for (let i = 0; i < specks; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const light = rand() > 0.45;
    ctx.fillStyle = light ? 'rgba(250,244,228,0.75)' : 'rgba(20,16,10,0.55)';
    const r = (0.35 + rand() * 1.1) * unitPx;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const scratches = Math.round(amount * 3);
  ctx.lineWidth = Math.max(0.5, 0.5 * unitPx);
  for (let i = 0; i < scratches; i++) {
    const x = rand() * w;
    ctx.strokeStyle = 'rgba(250,244,228,0.35)';
    ctx.beginPath();
    ctx.moveTo(x, rand() * h * 0.3);
    ctx.bezierCurveTo(x + (rand() - 0.5) * 8 * unitPx, h * 0.4, x + (rand() - 0.5) * 8 * unitPx, h * 0.6, x + (rand() - 0.5) * 12 * unitPx, h * (0.7 + rand() * 0.3));
    ctx.stroke();
  }
  ctx.restore();
}

/** Darken the corners like an old lens; subtle on colour, stronger on monochrome. */
function applyVignette(ctx: CanvasRenderingContext2D, w: number, h: number, strength: number) {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.62);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(25,15,5,${strength})`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Produce the fully treated photograph at exactly `pw × ph` device pixels.
 */
export function processPhoto(
  src: PhotoSource,
  pw: number,
  ph: number,
  t: Treatment,
  unitPx: number,
  seed: number,
): HTMLCanvasElement {
  const base = createCanvas(pw, ph);
  const ctx = ctx2d(base, true);
  ctx.imageSmoothingQuality = 'high';
  drawCover(ctx, src, 0, 0, base.width, base.height);
  applyTone(ctx, base.width, base.height, t.tone);
  applyVignette(ctx, base.width, base.height, t.tone === 'original' ? 0.12 : 0.28);

  let out = base;
  if (t.halftone) out = applyHalftone(base, t.tone, unitPx);
  const octx = ctx2d(out);
  applyGrain(octx, out.width, out.height, t.grain, unitPx, seed);
  return out;
}

/** A single photo at its native resolution with the chosen treatment — for individual downloads. */
export function processFullPhoto(src: PhotoSource, t: Treatment, seed: number): HTMLCanvasElement {
  // Treat the long edge as ~900 layout units so grain/halftone look as in the editor.
  const unitPx = Math.max(src.width, src.height) / 900;
  return processPhoto(src, src.width, src.height, t, unitPx, seed);
}
