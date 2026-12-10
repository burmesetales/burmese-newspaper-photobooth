import { makeValueNoise, mulberry32 } from '../lib/random';
import type { PhotoSource, Treatment } from '../render/types';

/**
 * Photo filters, all done locally with the Canvas API.
 *
 * Every effect is defined in *layout units* rather than device pixels
 * (`unitPx` = pixels per layout unit), so a low-resolution editor preview
 * and the full-resolution export produce the same image — just sharper.
 */

export type FilterCategory = 'film' | 'colour' | 'classic' | 'print';

export type FilterId =
  | 'portra'
  | 'fuji'
  | 'vintage-film'
  | 'disposable'
  | 'retro-90s'
  | 'grainy'
  | 'faded'
  | 'cinematic'
  | 'warm-vintage'
  | 'cool'
  | 'dreamy'
  | 'high-contrast'
  | 'bw'
  | 'classic-mono'
  | 'sepia'
  | 'newspaper'
  | 'vintage-newspaper'
  | 'halftone';

type RGB = [number, number, number];

interface Recipe {
  category: FilterCategory;
  /** Suggested grain amount when the filter is chosen (the slider can change it). */
  grain: number;
  /** Add dust specks and scratches along with grain. */
  dust?: boolean;
  /** Per-channel gain before anything else (white balance / cast). */
  gains?: RGB;
  exposure?: number;
  /** Saturation multiplier (colour filters). */
  sat?: number;
  /** Additive tint in shadows and highlights (split toning). */
  split?: { shadows: RGB; highlights: RGB };
  /** Convert to monochrome with these channel weights, then map through `ramp`. */
  mono?: RGB;
  /** Shadow → mid → highlight colours for monochrome tones. */
  ramp?: [RGB, RGB, RGB];
  /** S-curve strength: negative flattens, 1 is a hard curve. */
  contrast?: number;
  /** Output black and white points (faded film never reaches true black). */
  black?: number;
  white?: number;
  vignette?: number;
  vignetteColor?: RGB;
  /** Bloom: a blurred copy screened over the image. */
  glow?: number;
  /** Red/blue channel offset in layout units (cheap-lens fringing). */
  chroma?: number;
  /** Orange light leak bleeding in from one edge. */
  leak?: number;
  /** Orange LED date imprint in the corner. */
  dateStamp?: boolean;
  /** Print screen. */
  screen?: { kind: 'dots' | 'lines' | 'cmyk'; units: number; ink?: RGB; mottle?: boolean };
}

const NEUTRAL_RAMP: [RGB, RGB, RGB] = [
  [22, 20, 17],
  [128, 126, 121],
  [240, 237, 229],
];

export const FILTERS: Record<FilterId, Recipe> = {
  // ---- Film & camera ------------------------------------------------
  portra: {
    category: 'film',
    grain: 0.18,
    gains: [1.05, 1.0, 0.93],
    exposure: 1.05,
    sat: 0.86,
    split: { shadows: [-2, 6, 10], highlights: [14, 6, -6] },
    contrast: 0.12,
    black: 16,
    white: 250,
    vignette: 0.12,
  },
  fuji: {
    category: 'film',
    grain: 0.2,
    gains: [0.96, 1.04, 1.0],
    sat: 1.14,
    split: { shadows: [-10, 10, 6], highlights: [8, 0, 10] },
    contrast: 0.32,
    black: 8,
    vignette: 0.16,
  },
  'vintage-film': {
    category: 'film',
    grain: 0.38,
    dust: true,
    gains: [1.08, 1.0, 0.8],
    sat: 0.72,
    split: { shadows: [14, 6, -4], highlights: [16, 10, -16] },
    contrast: -0.05,
    black: 40,
    white: 232,
    vignette: 0.32,
  },
  disposable: {
    category: 'film',
    grain: 0.3,
    gains: [1.02, 1.05, 0.88],
    exposure: 1.14,
    sat: 1.32,
    contrast: 0.5,
    black: 10,
    vignette: 0.5,
    leak: 0.55,
    dateStamp: true,
  },
  'retro-90s': {
    category: 'film',
    grain: 0.24,
    gains: [1.06, 0.95, 1.05],
    sat: 1.06,
    split: { shadows: [-6, 0, 18], highlights: [16, 6, -6] },
    contrast: 0.08,
    black: 24,
    chroma: 1.4,
    glow: 0.18,
    vignette: 0.2,
  },
  grainy: {
    category: 'film',
    grain: 0.9,
    dust: true,
    gains: [1.0, 1.03, 0.96],
    sat: 0.62,
    contrast: 0.6,
    black: 4,
    vignette: 0.28,
  },
  faded: {
    category: 'film',
    grain: 0.12,
    gains: [0.98, 1.0, 1.04],
    sat: 0.58,
    split: { shadows: [0, 4, 10], highlights: [2, 4, 10] },
    contrast: -0.28,
    black: 66,
    white: 222,
  },
  // ---- Cinematic & colour ------------------------------------------
  cinematic: {
    category: 'colour',
    grain: 0.12,
    sat: 1.04,
    split: { shadows: [-22, 8, 26], highlights: [26, 8, -20] },
    contrast: 0.42,
    black: 6,
    vignette: 0.38,
    vignetteColor: [4, 10, 14],
  },
  'warm-vintage': {
    category: 'colour',
    grain: 0.2,
    gains: [1.15, 1.0, 0.74],
    exposure: 1.03,
    sat: 1.05,
    split: { shadows: [10, 2, -6], highlights: [10, 4, -10] },
    contrast: 0.3,
    black: 18,
    vignette: 0.42,
    vignetteColor: [60, 30, 8],
  },
  cool: {
    category: 'colour',
    grain: 0.08,
    gains: [0.87, 1.0, 1.15],
    exposure: 1.06,
    sat: 0.84,
    split: { shadows: [-4, 2, 10], highlights: [-8, 4, 14] },
    contrast: 0.12,
    black: 10,
    vignetteColor: [0, 10, 25],
    vignette: 0.14,
  },
  dreamy: {
    category: 'colour',
    grain: 0.05,
    exposure: 1.12,
    sat: 0.8,
    split: { shadows: [12, 0, 16], highlights: [14, 6, 10] },
    contrast: -0.22,
    black: 42,
    white: 252,
    glow: 0.6,
  },
  'high-contrast': {
    category: 'colour',
    grain: 0.1,
    sat: 1.38,
    contrast: 1,
    black: 0,
    white: 255,
    vignette: 0.22,
  },
  // ---- Classic photography -----------------------------------------
  bw: {
    category: 'classic',
    grain: 0.28,
    dust: true,
    mono: [0.299, 0.587, 0.114],
    ramp: NEUTRAL_RAMP,
    contrast: 0.32,
    vignette: 0.26,
  },
  'classic-mono': {
    category: 'classic',
    grain: 0.32,
    // Red-filter mix: smooth skin, deep skies — the silver-gelatin portrait look.
    mono: [0.62, 0.33, 0.05],
    ramp: [
      [6, 7, 10],
      [116, 119, 124],
      [246, 247, 249],
    ],
    contrast: 0.9,
    vignette: 0.55,
    vignetteColor: [0, 0, 0],
  },
  sepia: {
    category: 'classic',
    grain: 0.32,
    dust: true,
    mono: [0.299, 0.587, 0.114],
    ramp: [
      [50, 29, 14],
      [152, 112, 72],
      [240, 224, 192],
    ],
    contrast: 0.26,
    vignette: 0.32,
  },
  // ---- Newspaper & print -------------------------------------------
  newspaper: {
    category: 'print',
    grain: 0.1,
    mono: [0.299, 0.587, 0.114],
    ramp: NEUTRAL_RAMP,
    contrast: 0.5,
    screen: { kind: 'dots', units: 4.6, ink: [21, 19, 15] },
  },
  'vintage-newspaper': {
    category: 'print',
    grain: 0.3,
    dust: true,
    mono: [0.299, 0.587, 0.114],
    ramp: NEUTRAL_RAMP,
    contrast: 0.36,
    screen: { kind: 'lines', units: 3.6, ink: [58, 36, 18], mottle: true },
  },
  halftone: {
    category: 'print',
    grain: 0,
    sat: 1.25,
    contrast: 0.2,
    screen: { kind: 'cmyk', units: 5.4 },
  },
};

export const FILTER_IDS = Object.keys(FILTERS) as FilterId[];
export const FILTER_CATEGORIES: FilterCategory[] = ['film', 'colour', 'classic', 'print'];
export const filtersIn = (cat: FilterCategory) => FILTER_IDS.filter((id) => FILTERS[id].category === cat);
export const isFilterId = (v: unknown): v is FilterId => typeof v === 'string' && v in FILTERS;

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
  // A photo released after leaving the session has a 0×0 canvas: draw nothing
  // rather than throw if a late render still holds it.
  if (src.image instanceof HTMLCanvasElement && (src.image.width === 0 || src.image.height === 0)) return;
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

/** Tone curve + output levels as one 256-entry table. */
function toneLUT(contrast: number, black: number, white: number): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    const x = i / 255;
    const s = x * x * (3 - 2 * x);
    const y = Math.min(1, Math.max(0, x + (s - x) * contrast));
    lut[i] = black + y * (white - black);
  }
  return lut;
}

/** The colour pipeline: cast → exposure → (mono ramp | saturation + split tone) → curve. */
function applyColour(ctx: CanvasRenderingContext2D, w: number, h: number, r: Recipe, unitPx: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const src = r.chroma ? new Uint8ClampedArray(d) : d;
  const shift = r.chroma ? Math.max(1, Math.round(r.chroma * unitPx)) : 0;
  const [gr, gg, gb] = r.gains ?? [1, 1, 1];
  const ex = r.exposure ?? 1;
  const kr = gr * ex;
  const kg = gg * ex;
  const kb = gb * ex;
  const lut = toneLUT(r.contrast ?? 0, r.black ?? 0, r.white ?? 255);
  const sat = r.sat ?? 1;
  const sp = r.split;
  const mono = r.mono;
  const ramp = r.ramp;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let R: number;
      let B: number;
      if (shift) {
        R = src[(y * w + Math.min(w - 1, x + shift)) * 4];
        B = src[(y * w + Math.max(0, x - shift)) * 4 + 2];
      } else {
        R = src[i];
        B = src[i + 2];
      }
      R *= kr;
      let G = src[i + 1] * kg;
      B *= kb;

      if (mono && ramp) {
        const l = Math.min(255, mono[0] * R + mono[1] * G + mono[2] * B);
        const t = lut[l | 0] / 255;
        const [a, b] = t < 0.5 ? [ramp[0], ramp[1]] : [ramp[1], ramp[2]];
        const u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
        d[i] = a[0] + (b[0] - a[0]) * u;
        d[i + 1] = a[1] + (b[1] - a[1]) * u;
        d[i + 2] = a[2] + (b[2] - a[2]) * u;
        continue;
      }

      const l = 0.299 * R + 0.587 * G + 0.114 * B;
      if (sat !== 1) {
        R = l + (R - l) * sat;
        G = l + (G - l) * sat;
        B = l + (B - l) * sat;
      }
      if (sp) {
        const t = Math.min(1, l / 255);
        const s = (1 - t) * (1 - t);
        const hgl = t * t;
        R += sp.shadows[0] * s + sp.highlights[0] * hgl;
        G += sp.shadows[1] * s + sp.highlights[1] * hgl;
        B += sp.shadows[2] * s + sp.highlights[2] * hgl;
      }
      d[i] = lut[clamp(R) | 0];
      d[i + 1] = lut[clamp(G) | 0];
      d[i + 2] = lut[clamp(B) | 0];
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** Darken the corners like an old lens. */
function applyVignette(ctx: CanvasRenderingContext2D, w: number, h: number, strength: number, color: RGB = [25, 15, 5]) {
  if (strength <= 0) return;
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.hypot(w, h) * 0.62);
  g.addColorStop(0, `rgba(${color},0)`);
  g.addColorStop(1, `rgba(${color},${strength})`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** Bloom: downsample (a cheap, scale-independent blur), then screen it back. */
function applyGlow(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, amount: number, unitPx: number) {
  const k = Math.max(4, 14 * unitPx);
  const small = createCanvas(canvas.width / k, canvas.height / k);
  const s = ctx2d(small);
  s.imageSmoothingQuality = 'high';
  s.drawImage(canvas, 0, 0, small.width, small.height);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = amount;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
  ctx.restore();
}

/** Warm light leak from a seeded edge, as when a disposable's back was opened too soon. */
function applyLeak(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, seed: number) {
  const rand = mulberry32(seed ^ 0x1eaf);
  const left = rand() > 0.5;
  const cy = h * (0.2 + rand() * 0.6);
  const x = left ? -w * 0.1 : w * 1.1;
  const g = ctx.createRadialGradient(x, cy, 0, x, cy, Math.max(w, h) * 0.75);
  g.addColorStop(0, `rgba(255,120,40,${amount})`);
  g.addColorStop(0.35, `rgba(255,70,30,${amount * 0.45})`);
  g.addColorStop(1, 'rgba(255,60,20,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** Orange LED date imprint, bottom right. */
function applyDateStamp(ctx: CanvasRenderingContext2D, w: number, h: number, unitPx: number, when: number) {
  const d = new Date(when);
  const p = (n: number) => String(n).padStart(2, '0');
  const text = `'${String(d.getFullYear()).slice(2)}  ${p(d.getMonth() + 1)}  ${p(d.getDate())}`;
  const size = Math.max(7, Math.min(w, h) * 0.065);
  ctx.save();
  ctx.font = `700 ${size}px "Courier New", Courier, monospace`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(255,110,20,0.9)';
  ctx.shadowBlur = Math.max(1, 2.5 * unitPx);
  ctx.fillStyle = 'rgb(255,150,50)';
  ctx.fillText(text, w - size * 0.9, h - size * 0.8);
  ctx.restore();
}

/** Average colour per screen cell, sampled from a downscaled copy. */
function sampler(base: HTMLCanvasElement, spacing: number) {
  const w = base.width;
  const h = base.height;
  const sw = Math.max(1, Math.ceil(w / spacing) + 2);
  const sh = Math.max(1, Math.ceil(h / spacing) + 2);
  const small = createCanvas(sw, sh);
  const sctx = ctx2d(small, true);
  sctx.imageSmoothingQuality = 'high';
  sctx.drawImage(base, 0, 0, sw, sh);
  const sd = sctx.getImageData(0, 0, sw, sh).data;
  return (x: number, y: number) => {
    const si = Math.min(sw - 1, Math.max(0, Math.floor((x / w) * (sw - 2))));
    const sj = Math.min(sh - 1, Math.max(0, Math.floor((y / h) * (sh - 2))));
    const k = (sj * sw + si) * 4;
    return [sd[k], sd[k + 1], sd[k + 2]] as RGB;
  };
}

/** Visit the centres of a screen rotated by `angle`, covering the whole image. */
function forScreen(w: number, h: number, spacing: number, angle: number, fn: (x: number, y: number) => void) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const half = Math.hypot(w, h) / 2;
  const cx = w / 2;
  const cy = h / 2;
  for (let gy = -half; gy <= half; gy += spacing) {
    for (let gx = -half; gx <= half; gx += spacing) {
      const x = cx + gx * cos - gy * sin;
      const y = cy + gx * sin + gy * cos;
      if (x < -spacing || y < -spacing || x > w + spacing || y > h + spacing) continue;
      fn(x, y);
    }
  }
}

const PAPER_WHITE = '#fbf7ee';

/**
 * Print screens, spaced in layout units so the ruling looks the same at any
 * export scale: a 45° dot screen (newspaper), an engraved line screen in
 * brown ink (old gravure), and four-colour process dots (CMYK).
 */
function applyScreen(base: HTMLCanvasElement, screen: NonNullable<Recipe['screen']>, unitPx: number, seed: number) {
  const w = base.width;
  const h = base.height;
  const spacing = Math.max(2.2, screen.units * unitPx);
  const sample = sampler(base, spacing);
  const out = createCanvas(w, h);
  const o = ctx2d(out);
  o.fillStyle = PAPER_WHITE;
  o.fillRect(0, 0, w, h);
  const lum = (c: RGB) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;

  if (screen.kind === 'dots') {
    o.fillStyle = `rgb(${screen.ink})`;
    const maxR = spacing * 0.64;
    forScreen(w, h, spacing, Math.PI / 4, (x, y) => {
      const dark = 1 - lum(sample(x, y));
      if (dark < 0.05) return;
      o.beginPath();
      o.arc(x, y, maxR * Math.sqrt(dark), 0, Math.PI * 2);
      o.fill();
    });
  } else if (screen.kind === 'lines') {
    const noise = makeValueNoise(seed);
    const ink = screen.ink ?? [30, 20, 10];
    const step = spacing / 2;
    for (let y = spacing / 2; y < h + spacing; y += spacing) {
      for (let x = 0; x < w; x += step) {
        const dark = 1 - lum(sample(x, y));
        if (dark < 0.04) continue;
        // Uneven inking across the plate.
        const m = screen.mottle ? 0.72 + 0.5 * noise(x / (40 * unitPx), y / (40 * unitPx)) : 1;
        o.fillStyle = `rgba(${ink},${Math.min(1, m)})`;
        const th = Math.min(spacing, spacing * dark * 1.08);
        o.fillRect(x, y - th / 2, step + 0.6, th);
      }
    }
  } else {
    // CMYK: grey-component replacement, one screen per ink at classic angles.
    const inks: { angle: number; color: string; pick: (c: number, m: number, y: number, k: number) => number }[] = [
      { angle: (15 * Math.PI) / 180, color: 'rgb(0,158,224)', pick: (c) => c },
      { angle: (75 * Math.PI) / 180, color: 'rgb(226,0,122)', pick: (_c, m) => m },
      { angle: 0, color: 'rgb(255,226,0)', pick: (_c, _m, y) => y },
      { angle: Math.PI / 4, color: 'rgb(24,22,20)', pick: (_c, _m, _y, k) => k },
    ];
    const maxR = spacing * 0.6;
    o.globalCompositeOperation = 'multiply';
    for (const ink of inks) {
      o.fillStyle = ink.color;
      forScreen(w, h, spacing, ink.angle, (x, y) => {
        const [r, g, b] = sample(x, y);
        const R = r / 255;
        const G = g / 255;
        const B = b / 255;
        const k = (1 - Math.max(R, G, B)) * 0.85;
        const den = 1 - k || 1;
        const v = ink.pick((1 - R - k) / den, (1 - G - k) / den, (1 - B - k) / den, k);
        if (v < 0.06) return;
        o.beginPath();
        o.arc(x, y, maxR * Math.sqrt(Math.min(1, v)), 0, Math.PI * 2);
        o.fill();
      });
    }
    o.globalCompositeOperation = 'source-over';
  }
  return out;
}

/**
 * Film grain (+ optional dust). The noise field is generated at a fixed
 * density in layout units from a seed, then scaled to the target, so preview
 * and export share the same grain pattern.
 */
export function applyGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  amount: number,
  unitPx: number,
  seed: number,
  dust: boolean,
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
  ctx.globalAlpha = Math.min(1, 0.2 + amount * 0.75);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(noise, 0, 0, w, h);
  ctx.restore();
  if (!dust) return;

  // Dust, hairs and scratches scale with the grain amount.
  ctx.save();
  const specks = Math.round((amount * (w * h)) / (unitPx * unitPx) / 2600);
  for (let i = 0; i < specks; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(250,244,228,0.75)' : 'rgba(20,16,10,0.55)';
    const r = (0.35 + rand() * 1.1) * unitPx;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const scratches = Math.round(amount * 3);
  ctx.lineWidth = Math.max(0.5, 0.5 * unitPx);
  ctx.strokeStyle = 'rgba(250,244,228,0.35)';
  for (let i = 0; i < scratches; i++) {
    const x = rand() * w;
    ctx.beginPath();
    ctx.moveTo(x, rand() * h * 0.3);
    ctx.bezierCurveTo(
      x + (rand() - 0.5) * 8 * unitPx,
      h * 0.4,
      x + (rand() - 0.5) * 8 * unitPx,
      h * 0.6,
      x + (rand() - 0.5) * 12 * unitPx,
      h * (0.7 + rand() * 0.3),
    );
    ctx.stroke();
  }
  ctx.restore();
}

/** Produce the fully treated photograph at exactly `pw × ph` device pixels. */
export function processPhoto(
  src: PhotoSource,
  pw: number,
  ph: number,
  t: Treatment,
  unitPx: number,
  seed: number,
): HTMLCanvasElement {
  const r = FILTERS[t.filter] ?? FILTERS.bw;
  const base = createCanvas(pw, ph);
  const ctx = ctx2d(base, true);
  ctx.imageSmoothingQuality = 'high';
  drawCover(ctx, src, 0, 0, base.width, base.height);
  const w = base.width;
  const h = base.height;

  applyColour(ctx, w, h, r, unitPx);
  if (r.glow) applyGlow(ctx, base, r.glow, unitPx);
  if (r.leak) applyLeak(ctx, w, h, r.leak, seed);
  applyVignette(ctx, w, h, r.vignette ?? 0, r.vignetteColor);

  let out = base;
  if (r.screen) out = applyScreen(base, r.screen, unitPx, seed);
  const octx = ctx2d(out);
  applyGrain(octx, w, h, t.grain, unitPx, seed, !!r.dust);
  if (r.dateStamp) applyDateStamp(octx, w, h, unitPx, src.takenAt ?? Date.now());
  return out;
}

/** A single photo at its native resolution with the chosen treatment — for individual downloads. */
export function processFullPhoto(src: PhotoSource, t: Treatment, seed: number): HTMLCanvasElement {
  // Treat the long edge as ~900 layout units so grain and screens look as in the editor.
  const unitPx = Math.max(src.width, src.height) / 900;
  return processPhoto(src, src.width, src.height, t, unitPx, seed);
}
