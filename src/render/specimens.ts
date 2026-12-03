import { mulberry32 } from '../lib/random';
import type { PhotoSource } from './types';

/**
 * Specimen "photographs" for the landing-page layout gallery: simple
 * studio-portrait silhouettes drawn procedurally. Clearly illustrative —
 * they are never used where a real camera photo is expected.
 */
let cached: PhotoSource[] | null = null;

export function specimenPhotos(): PhotoSource[] {
  if (cached) return cached;
  const palettes = [
    ['#c9b48f', '#5e4a33', '#2b2118'],
    ['#b9c2b2', '#4c5a4a', '#1f2620'],
    ['#d8c1a8', '#7a5038', '#2a1c14'],
    ['#c4b9a8', '#4d4438', '#1d1914'],
  ];
  cached = palettes.map((p, i) => {
    const w = 600;
    const h = 760;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    const rand = mulberry32(100 + i);
    // Studio backdrop
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.35, 40, w * 0.5, h * 0.5, h * 0.8);
    bg.addColorStop(0, p[0]);
    bg.addColorStop(1, p[1]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const cx = w * (0.42 + rand() * 0.16);
    const tilt = (rand() - 0.5) * 0.25;
    ctx.save();
    ctx.translate(cx, h * 0.42);
    ctx.rotate(tilt);
    // Shoulders
    ctx.fillStyle = p[2];
    ctx.beginPath();
    ctx.ellipse(0, h * 0.5, w * 0.42, h * 0.3, 0, Math.PI, 0);
    ctx.fill();
    // Neck
    ctx.fillRect(-w * 0.07, h * 0.02, w * 0.14, h * 0.2);
    // Head with soft key light
    const face = ctx.createRadialGradient(-w * 0.05, -h * 0.05, 10, 0, 0, w * 0.2);
    face.addColorStop(0, '#e9d6bd');
    face.addColorStop(1, '#8a6a50');
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.04, w * 0.14, h * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hair
    ctx.fillStyle = p[2];
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.12, w * 0.15, h * 0.09, 0, Math.PI, 0);
    ctx.fill();
    if (i % 2 === 1) {
      // Hair bun, a nod to the traditional sadone
      ctx.beginPath();
      ctx.arc(w * 0.02, -h * 0.22, w * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return { id: `specimen-${i}`, image: c, width: w, height: h };
  });
  return cached;
}
