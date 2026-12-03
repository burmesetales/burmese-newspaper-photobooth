import { makeValueNoise, mulberry32 } from '../lib/random';
import type { PaperStock } from '../render/types';
import { createCanvas } from './filters';

/**
 * Procedural newsprint. The texture is generated in layout units (at half
 * density) and cached per page size, then scaled onto the target canvas.
 */

const STOCK: Record<PaperStock, { base: [number, number, number]; mottle: number; fibre: number; burn: number; foxing: number; crease: boolean }> = {
  ivory: { base: [242, 234, 214], mottle: 10, fibre: 9, burn: 0.16, foxing: 5, crease: false },
  aged: { base: [232, 216, 180], mottle: 22, fibre: 12, burn: 0.34, foxing: 16, crease: true },
};

const cache = new Map<string, HTMLCanvasElement>();

function buildTexture(w: number, h: number, stock: PaperStock): HTMLCanvasElement {
  const s = STOCK[stock];
  const tw = Math.ceil(w / 2);
  const th = Math.ceil(h / 2);
  const c = createCanvas(tw, th);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(tw, th);
  const d = img.data;
  const rand = mulberry32(stock === 'aged' ? 77 : 41);
  const n1 = makeValueNoise(11);
  const n2 = makeValueNoise(23);
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const blot = n1(x / 90, y / 90) * 0.6 + n1(x / 30, y / 30) * 0.4; // large mottling
      const fibre = n2(x / 3, y / 14); // vertical paper grain
      const speck = rand();
      let v = (blot - 0.5) * s.mottle + (fibre - 0.5) * s.fibre + (speck - 0.5) * 7;
      if (speck > 0.9985) v -= 40; // occasional inclusion
      const i = (y * tw + x) * 4;
      d[i] = s.base[0] + v;
      d[i + 1] = s.base[1] + v * 0.95;
      d[i + 2] = s.base[2] + v * 0.85 - Math.max(0, blot - 0.55) * s.mottle;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function drawPaper(ctx: CanvasRenderingContext2D, w: number, h: number, stock: PaperStock) {
  const key = `${w}x${h}:${stock}`;
  let tex = cache.get(key);
  if (!tex) {
    tex = buildTexture(w, h, stock);
    cache.set(key, tex);
  }
  const s = STOCK[stock];
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(tex, 0, 0, w, h);

  // Foxing — small age spots.
  const rand = mulberry32(stock === 'aged' ? 909 : 303);
  for (let i = 0; i < s.foxing; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 4 + rand() * 22;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(150,100,40,${0.05 + rand() * 0.09})`);
    g.addColorStop(1, 'rgba(150,100,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Edge burn / yellowing towards the borders.
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.6);
  g.addColorStop(0, 'rgba(120,80,20,0)');
  g.addColorStop(1, `rgba(120,80,20,${s.burn})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // A fold crease across the middle on aged stock.
  if (s.crease) {
    const y = h * 0.5;
    const lg = ctx.createLinearGradient(0, y - 6, 0, y + 6);
    lg.addColorStop(0, 'rgba(255,250,235,0)');
    lg.addColorStop(0.45, 'rgba(255,250,235,0.35)');
    lg.addColorStop(0.55, 'rgba(90,60,20,0.18)');
    lg.addColorStop(1, 'rgba(90,60,20,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, y - 6, w, 12);
  }
  ctx.restore();
}
