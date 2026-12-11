import bigbenUrl from '../assets/landmarks/bigben.svg?url';
import cologneUrl from '../assets/landmarks/cologne.svg?url';
import shibuyaUrl from '../assets/landmarks/shibuya.svg?url';
import shwedagonUrl from '../assets/landmarks/shwedagon.svg?url';
import type { Lang } from '../i18n';
import { createCanvas, processPhoto, type FilterId } from '../processing/filters';
import { releaseCanvas } from './photoCaches';

/**
 * Landmark identities and the "landmark background" image layer.
 *
 * The four pen-and-ink sketches are traced from photographs by
 * scripts/landmarks/sketch.mjs and served from this site. The homepage and
 * the newspaper renderer share these assets and the language mapping, but
 * keep independent settings: the homepage always shows the interface
 * language's landmark; pages use the reader's per-layout choices.
 */

export type LandmarkId = 'shwedagon' | 'bigben' | 'cologne' | 'shibuya';
export const LANDMARK_IDS: LandmarkId[] = ['shwedagon', 'bigben', 'cologne', 'shibuya'];
export const LANDMARK_URL: Record<LandmarkId, string> = {
  shwedagon: shwedagonUrl,
  bigben: bigbenUrl,
  cologne: cologneUrl,
  shibuya: shibuyaUrl,
};
/** Each language edition's city and landmark. */
export const LANG_LANDMARK: Record<Lang, LandmarkId> = { my: 'shwedagon', en: 'bigben', de: 'cologne', ja: 'shibuya' };

// Images are kept referenced so the browser keeps them decoded and ready.
const preloaded = new Map<LandmarkId, { img: HTMLImageElement; ready: Promise<void> }>();
/** Downloads and decodes a sketch ahead of time, so it appears at once when shown. */
export function preloadLandmark(id: LandmarkId): Promise<void> {
  let entry = preloaded.get(id);
  if (!entry) {
    const img = new Image();
    img.decoding = 'async';
    img.src = LANDMARK_URL[id];
    entry = { img, ready: img.decode().catch(() => {}) };
    preloaded.set(id, entry);
  }
  return entry.ready;
}

/**
 * The sketch drawn once into a bitmap image, for showing on the page. Each
 * sketch holds thousands of pen strokes, and Safari repaints an SVG image
 * stroke by stroke whenever its part of the page repaints; a bitmap costs
 * nothing to repaint. The canvas renderer keeps using the SVG, so exports
 * stay sharp. Resolves to an object URL, or the SVG's own URL if drawing fails.
 */
const bitmaps = new Map<string, Promise<string>>();
export function landmarkImageUrl(id: LandmarkId, width = 1280): Promise<string> {
  const key = `${id}|${width}`;
  let p = bitmaps.get(key);
  if (!p) {
    p = preloadLandmark(id)
      .then(async () => {
        const img = preloaded.get(id)!.img;
        if (!img.naturalWidth) throw new Error('empty');
        const k = Math.min(1, width / img.naturalWidth);
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k);
        c.height = Math.round(img.naturalHeight * k);
        const ctx = c.getContext('2d')!;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, c.width, c.height);
        // WebP where the browser can encode it, PNG otherwise (Safari).
        const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.85));
        c.width = c.height = 0;
        if (!blob) throw new Error('encode');
        return URL.createObjectURL(blob);
      })
      .catch(() => LANDMARK_URL[id]);
    bitmaps.set(key, p);
  }
  return p;
}

export type BgTreatment = 'mono' | 'sepia' | 'halftone' | 'original';
export const BG_TREATMENTS: BgTreatment[] = ['mono', 'sepia', 'halftone', 'original'];
/** Print treatments reuse the photo filters, so backgrounds print like the portraits. */
const TREATMENT_FILTER: Record<Exclude<BgTreatment, 'original'>, { filter: FilterId; grain: number }> = {
  mono: { filter: 'bw', grain: 0.2 },
  sepia: { filter: 'sepia', grain: 0.25 },
  halftone: { filter: 'newspaper', grain: 0.1 },
};

export interface BackgroundSettings {
  enabled: boolean;
  /** A landmark, the reader's own photo, or null to follow the page language. */
  choice: LandmarkId | 'upload' | null;
  /** 'cover' fills the page; 'contain' shows the whole picture. */
  fit: 'cover' | 'contain';
  /** Pan, 0–1 on each axis (0.5 = centred). */
  x: number;
  y: number;
  /** 1–3, on top of the fit. */
  zoom: number;
  /** 0.05–1 */
  opacity: number;
  /** −1–1 */
  brightness: number;
  /** −1–1 */
  contrast: number;
  /** 0–1 */
  blur: number;
  treatment: BgTreatment;
}

export const DEFAULT_BACKGROUND: BackgroundSettings = {
  enabled: false,
  choice: null,
  fit: 'cover',
  x: 0.5,
  y: 0.5,
  zoom: 1,
  opacity: 0.3,
  brightness: 0,
  contrast: 0,
  blur: 0,
  treatment: 'mono',
};

/** The adjustable look and placement, i.e. everything a reset puts back. */
export const ADJUSTMENT_KEYS = ['fit', 'x', 'y', 'zoom', 'opacity', 'brightness', 'contrast', 'blur', 'treatment'] as const;

/** What a composition carries: which image, and how to print it. */
export interface BackgroundLayer {
  sourceId: string;
  settings: BackgroundSettings;
}

/* ---- Sources --------------------------------------------------------- */

interface Source {
  image: CanvasImageSource;
  width: number;
  height: number;
}
const sources = new Map<string, Source>();
const loading = new Map<string, Promise<void>>();

export const landmarkSourceId = (id: LandmarkId) => `landmark:${id}`;

/** Load a landmark illustration (once). Rejects if the file cannot be decoded. */
export function loadLandmark(id: LandmarkId): Promise<void> {
  const key = landmarkSourceId(id);
  let p = loading.get(key);
  if (!p) {
    p = new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        sources.set(key, { image: img, width: img.naturalWidth || 1400, height: img.naturalHeight || 1400 });
        resolve();
      };
      img.onerror = () => {
        loading.delete(key);
        reject(new Error(`Could not load landmark ${id}`));
      };
      img.src = LANDMARK_URL[id];
    });
    loading.set(key, p);
  }
  return p;
}

/** Make sure the layer's image is decoded before drawing (no half-drawn first frame). */
export async function prepareBackground(layer: BackgroundLayer | null | undefined) {
  if (!layer || !layer.settings.enabled) return;
  const m = /^landmark:(.+)$/.exec(layer.sourceId);
  if (m) await loadLandmark(m[1] as LandmarkId);
}

/* ---- Reader uploads (never leave the device) -------------------------- */

/** Anything the browser can open as an image; iOS hands HEIC over as JPEG. */
export const UPLOAD_ACCEPT = 'image/*,.heic,.heif,.avif';
/** A sanity limit only: well above any camera or phone photo. */
export const UPLOAD_MAX_BYTES = 200 * 1024 * 1024;
const UPLOAD_MAX_SIDE = 2400;
/** Small photos are smoothly enlarged to at least this long edge. */
const UPLOAD_MIN_LONG = 1600;
/** Below this long edge the reader is told the photo may print soft. */
const UPLOAD_SOFT_BELOW = 1000;
export type UploadError = 'type' | 'size' | 'read';
const IMAGE_EXT = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif|tiff?|ico|jfif)$/i;
let uploadCount = 0;

/** Decode with createImageBitmap, falling back to <img> (e.g. Safari with HEIC). */
async function decodeImage(file: File): Promise<{ image: CanvasImageSource; width: number; height: number; done: () => void }> {
  try {
    const bitmap = await createImageBitmap(file);
    return { image: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      await img.decode();
      if (!img.naturalWidth || !img.naturalHeight) throw new Error('empty');
      return { image: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
    } catch (err) {
      URL.revokeObjectURL(url);
      throw err;
    }
  }
}

/**
 * Read a background photo from the reader's device into memory. Any size is
 * accepted: large photos are scaled down to 2400 px, small ones smoothly
 * enlarged so they print without blocky pixels. Throws an UploadError code.
 */
export async function readUpload(file: File): Promise<{ id: string; soft: boolean }> {
  const looksLikeImage = file.type ? file.type.startsWith('image/') : IMAGE_EXT.test(file.name);
  // SVG is a drawing format rather than a photo, and has no reliable pixel size.
  if (!looksLikeImage || file.type === 'image/svg+xml') throw 'type' satisfies UploadError;
  if (file.size > UPLOAD_MAX_BYTES) throw 'size' satisfies UploadError;
  let decoded: Awaited<ReturnType<typeof decodeImage>>;
  try {
    decoded = await decodeImage(file);
  } catch {
    throw 'read' satisfies UploadError;
  }
  try {
    const long = Math.max(decoded.width, decoded.height);
    let c: HTMLCanvasElement;
    if (long >= UPLOAD_MIN_LONG) {
      const k = Math.min(1, UPLOAD_MAX_SIDE / long);
      c = createCanvas(decoded.width * k, decoded.height * k);
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(decoded.image, 0, 0, c.width, c.height);
    } else {
      // Enlarge in 2× steps: each smoothed step keeps edges soft instead of blocky.
      let w = decoded.width;
      let h = decoded.height;
      c = createCanvas(w, h);
      c.getContext('2d')!.drawImage(decoded.image, 0, 0);
      while (Math.max(w, h) < UPLOAD_MIN_LONG) {
        const k = Math.min(2, UPLOAD_MIN_LONG / Math.max(w, h));
        w *= k;
        h *= k;
        const next = createCanvas(w, h);
        const ctx = next.getContext('2d')!;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(c, 0, 0, next.width, next.height);
        releaseCanvas(c);
        c = next;
      }
    }
    const id = `upload:${++uploadCount}`;
    sources.set(id, { image: c, width: c.width, height: c.height });
    return { id, soft: long < UPLOAD_SOFT_BELOW };
  } finally {
    decoded.done();
  }
}

/** Drop an uploaded photo and every processed copy of it. */
export function forgetUpload(id: string) {
  const s = sources.get(id);
  if (s?.image instanceof HTMLCanvasElement) releaseCanvas(s.image);
  sources.delete(id);
  for (const [k, c] of processed) {
    if (k.startsWith(`${id}|`)) {
      releaseCanvas(c);
      processed.delete(k);
    }
  }
}

/* ---- Placement & drawing --------------------------------------------- */

/** Where the image lands on a W×H page, in layout units. Shared by renderer and drag handling. */
export function placement(W: number, H: number, iw: number, ih: number, s: Pick<BackgroundSettings, 'fit' | 'x' | 'y' | 'zoom'>) {
  const base = s.fit === 'cover' ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih);
  const k = base * s.zoom;
  const w = iw * k;
  const h = ih * k;
  return { x: (W - w) * s.x, y: (H - h) * s.y, w, h };
}

export function sourceSize(id: string) {
  const s = sources.get(id);
  return s ? { width: s.width, height: s.height } : null;
}

/** Processed images, keyed without the pan so dragging only re-composites. */
const processed = new Map<string, HTMLCanvasElement>();
const PROCESSED_MAX = 8;

function process(id: string, src: Source, pw: number, ph: number, unitPx: number, s: BackgroundSettings) {
  const key = `${id}|${pw}x${ph}|${s.treatment}|${s.brightness.toFixed(2)}|${s.contrast.toFixed(2)}|${s.blur.toFixed(2)}`;
  const hit = processed.get(key);
  if (hit) {
    processed.delete(key);
    processed.set(key, hit);
    return hit;
  }
  const base = createCanvas(pw, ph);
  const ctx = base.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff'; // transparent uploads print as paper, not black
  ctx.fillRect(0, 0, pw, ph);
  ctx.imageSmoothingQuality = 'high';
  if (s.blur > 0) {
    // Cheap, portable blur: down-sample, then smooth back up.
    const d = 1 + s.blur * 14;
    const small = createCanvas(pw / d, ph / d);
    small.getContext('2d')!.drawImage(src.image, 0, 0, small.width, small.height);
    ctx.drawImage(small, 0, 0, pw, ph);
    releaseCanvas(small);
  } else {
    ctx.drawImage(src.image, 0, 0, pw, ph);
  }
  if (s.brightness || s.contrast) {
    const img = ctx.getImageData(0, 0, pw, ph);
    const d = img.data;
    const c = 1 + s.contrast;
    const b = s.brightness * 110;
    for (let i = 0; i < d.length; i += 4) {
      d[i] = (d[i] - 128) * c + 128 + b;
      d[i + 1] = (d[i + 1] - 128) * c + 128 + b;
      d[i + 2] = (d[i + 2] - 128) * c + 128 + b;
    }
    ctx.putImageData(img, 0, 0);
  }
  let out = base;
  if (s.treatment !== 'original') {
    const t = TREATMENT_FILTER[s.treatment];
    out = processPhoto({ id, image: base, width: pw, height: ph }, pw, ph, t, unitPx, 0x51ed);
    releaseCanvas(base);
  }
  processed.set(key, out);
  if (processed.size > PROCESSED_MAX) {
    const oldest = processed.keys().next().value!;
    releaseCanvas(processed.get(oldest)!);
    processed.delete(oldest);
  }
  return out;
}

/**
 * Print the background onto the paper, beneath everything else on the page.
 * Multiplied, so the paper colour and texture show through like ink.
 * `maxPx` caps the processed image's long edge (smaller for live previews).
 */
export function drawBackground(ctx: CanvasRenderingContext2D, W: number, H: number, scale: number, layer: BackgroundLayer, maxPx: number) {
  const s = layer.settings;
  const src = sources.get(layer.sourceId);
  if (!s.enabled || !src) return;
  const pl = placement(W, H, src.width, src.height, s);
  const k = Math.min(scale, maxPx / Math.max(pl.w, pl.h));
  const pw = Math.max(1, Math.round(pl.w * k));
  const ph = Math.max(1, Math.round(pl.h * k));
  const img = process(layer.sourceId, src, pw, ph, k, s);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
  ctx.globalAlpha = Math.min(1, Math.max(0.05, s.opacity));
  ctx.globalCompositeOperation = 'multiply';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, pl.x, pl.y, pl.w, pl.h);
  ctx.restore();
}
