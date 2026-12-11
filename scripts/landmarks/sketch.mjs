#!/usr/bin/env node
/**
 * Turns landmark photographs into pen-and-ink sketches for the homepage and
 * the newspaper "Landmark background" layer:
 *
 *   scripts/landmarks/source/<name>.jpg  →  src/assets/landmarks/<name>.svg
 *
 * The look follows a fineliner sketchbook drawing: quick contour strokes that
 * follow the edges in the photo, then layers of hatching that build up with
 * the shadows (one direction for mid-tones, crossed for darks, dense for the
 * deepest shade), the sky left as bare paper, and the edges of the sheet
 * fading out unfinished. Output is vector, so the lines stay crisp at print
 * size even when the source photo is small.
 *
 * Usage: node scripts/landmarks/sketch.mjs [name …]
 * Photos are decoded with macOS `sips`. Output is deterministic (seeded).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, 'source');
const OUT = join(HERE, '../../src/assets/landmarks');
const INK = '#1b1813';
const WORK = 900; // long edge of the analysis grid
const SHEET = 1400; // long edge of the output drawing

/**
 * Per-photo tuning. `lift` leaves light tones as bare paper, `edge` sets how
 * much detail becomes contour lines, and `focus` (fractions of the frame) is
 * where the sketch is worked up; away from it the drawing gets looser and
 * lighter, as a sketcher concentrates on the subject. `invert` swaps light and
 * dark, for night photographs where the subject is the bright part; `crop`
 * (fractions of the frame) trims empty sky before drawing.
 */
const PHOTOS = {
  bigben: { seed: 23, gamma: 1.2, lift: 0.3, edge: 0.3, focus: { x: 0.66, y: 0.6, rx: 0.5, ry: 0.55 } },
  cologne: { seed: 37, gamma: 1.7, lift: 0.32, edge: 0.3, focus: { x: 0.35, y: 0.42, rx: 0.5, ry: 0.45 } },
  shibuya: { seed: 51, gamma: 1.5, lift: 0.34, edge: 0.42, focus: { x: 0.5, y: 0.32, rx: 0.55, ry: 0.4 } },
  // A night shot: light and dark are swapped, so the lit pagoda is drawn and the dark sky stays bare.
  shwedagon: { seed: 11, gamma: 2.2, lift: 0.3, edge: 0.16, invert: true, crop: { x: 0.1, y: 0.3, w: 0.8, h: 0.42 }, focus: { x: 0.5, y: 0.55, rx: 0.4, ry: 0.6 } },
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = Math.random;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---- Reading and preparing the photo ---------------------------------- */

function readPhoto(path) {
  const tmp = join(tmpdir(), `landmark-${process.pid}-${Date.now()}.bmp`);
  execFileSync('sips', ['-s', 'format', 'bmp', path, '--out', tmp], { stdio: 'ignore' });
  const b = readFileSync(tmp);
  unlinkSync(tmp);
  const offset = b.readUInt32LE(10);
  const w = b.readInt32LE(18);
  const hRaw = b.readInt32LE(22);
  const bpp = b.readUInt16LE(28);
  const h = Math.abs(hRaw);
  const topDown = hRaw < 0;
  const row = Math.ceil((bpp * w) / 32) * 4;
  const px = bpp / 8;
  const rgb = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const base = offset + (topDown ? y : h - 1 - y) * row;
    for (let x = 0; x < w; x++) {
      const i = base + x * px;
      const o = (y * w + x) * 3;
      rgb[o] = b[i + 2] / 255;
      rgb[o + 1] = b[i + 1] / 255;
      rgb[o + 2] = b[i] / 255;
    }
  }
  return { w, h, rgb };
}

/** Crop to a window given in fractions of the frame: { x, y, w, h }. */
function crop({ w, h, rgb }, c) {
  const x0 = Math.round(c.x * w);
  const y0 = Math.round(c.y * h);
  const W = Math.round(c.w * w);
  const H = Math.round(c.h * h);
  const out = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) out.set(rgb.subarray(((y0 + y) * w + x0) * 3, ((y0 + y) * w + x0 + W) * 3), y * W * 3);
  return { w: W, h: H, rgb: out };
}

/** Bilinear resample of a 3-channel image. */
function resize({ w, h, rgb }, W, H) {
  const out = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) {
    const sy = clamp(((y + 0.5) * h) / H - 0.5, 0, h - 1);
    const y0 = Math.floor(sy);
    const y1 = Math.min(h - 1, y0 + 1);
    const fy = sy - y0;
    for (let x = 0; x < W; x++) {
      const sx = clamp(((x + 0.5) * w) / W - 0.5, 0, w - 1);
      const x0 = Math.floor(sx);
      const x1 = Math.min(w - 1, x0 + 1);
      const fx = sx - x0;
      for (let c = 0; c < 3; c++) {
        const a = rgb[(y0 * w + x0) * 3 + c] * (1 - fx) + rgb[(y0 * w + x1) * 3 + c] * fx;
        const d = rgb[(y1 * w + x0) * 3 + c] * (1 - fx) + rgb[(y1 * w + x1) * 3 + c] * fx;
        out[(y * W + x) * 3 + c] = a * (1 - fy) + d * fy;
      }
    }
  }
  return { w: W, h: H, rgb: out };
}

/** Separable box blur, applied `passes` times (≈ Gaussian). Single channel. */
function blur(src, w, h, r, passes = 3) {
  let a = Float32Array.from(src);
  let b = new Float32Array(a.length);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      let acc = 0;
      for (let x = -r; x <= r; x++) acc += a[y * w + clamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++) {
        b[y * w + x] = acc / (2 * r + 1);
        acc += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += b[clamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc / (2 * r + 1);
        acc += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}
function percentile(arr, p) {
  const s = Float32Array.from(arr).sort();
  return s[Math.floor(clamp(p) * (s.length - 1))];
}

/**
 * The sky: a smooth region joined to the top edge. It is left as bare paper,
 * the way a sketcher leaves the sky white.
 */
function findSky(img, grad, w, h) {
  const sky = new Uint8Array(w * h);
  const gLimit = percentile(grad, 0.35);
  const queue = [];
  let mr = 0;
  let mg = 0;
  let mb = 0;
  let n = 0;
  for (let x = 0; x < w; x++) {
    const i = x;
    if (grad[i] <= gLimit) {
      sky[i] = 1;
      queue.push(i);
      mr += img[i * 3];
      mg += img[i * 3 + 1];
      mb += img[i * 3 + 2];
      n++;
    }
  }
  if (n < w * 0.25) return sky; // no clear sky along the top: draw everything
  mr /= n;
  mg /= n;
  mb /= n;
  while (queue.length) {
    const i = queue.pop();
    const x = i % w;
    const y = (i - x) / w;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (sky[j] || grad[j] > gLimit * 1.4) continue;
      const step = Math.hypot(img[j * 3] - img[i * 3], img[j * 3 + 1] - img[i * 3 + 1], img[j * 3 + 2] - img[i * 3 + 2]);
      const far = Math.hypot(img[j * 3] - mr, img[j * 3 + 1] - mg, img[j * 3 + 2] - mb);
      if (step > 0.035 || far > 0.3) continue;
      sky[j] = 1;
      queue.push(j);
    }
  }
  // Soften: grow the sky by a pixel and drop specks.
  return blur(sky, w, h, 2, 1).map((v) => (v > 0.5 ? 1 : 0));
}

/* ---- The pen ------------------------------------------------------------ */

const paths = []; // [d, width, opacity]
let K = 1; // work grid → sheet scale
const n1 = (v) => Math.round(v * K);

/** A contour stroke: a polyline in work coordinates, drawn with a small wobble. */
function penLine(pts, w, op) {
  if (pts.length < 2) return;
  let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) d += `L${n1(pts[i][0] + (R() - 0.5) * 0.5)} ${n1(pts[i][1] + (R() - 0.5) * 0.5)}`;
  paths.push([d, w, op]);
}
/** Hatching strokes: many short, slightly bowed straight lines in one path. */
function hatchPath(segs, w, op) {
  if (!segs.length) return;
  let d = '';
  for (const [x0, y0, x1, y1] of segs) {
    const mx = (x0 + x1) / 2 + (R() - 0.5) * 1.2;
    const my = (y0 + y1) / 2 + (R() - 0.5) * 1.2;
    d += `M${n1(x0)} ${n1(y0)}Q${n1(mx)} ${n1(my)} ${n1(x1)} ${n1(y1)}`;
  }
  paths.push([d, w, op]);
}

function sketch(name) {
  const cfg = PHOTOS[name];
  R = mulberry32(cfg.seed);
  paths.length = 0;
  const raw = readPhoto(join(SRC, `${name}.jpg`));
  const photo = cfg.crop ? crop(raw, cfg.crop) : raw;
  const s = WORK / Math.max(photo.w, photo.h);
  const W = Math.round(photo.w * s);
  const H = Math.round(photo.h * s);
  K = SHEET / WORK;
  const img = resize(photo, W, H).rgb;

  // Luminance, lightly blurred, contrast-stretched.
  const lum0 = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) lum0[i] = 0.299 * img[i * 3] + 0.587 * img[i * 3 + 1] + 0.114 * img[i * 3 + 2];
  const lum = blur(lum0, W, H, 1, 2);
  const lo = percentile(lum, 0.02);
  const hi = percentile(lum, 0.98);
  for (let i = 0; i < lum.length; i++) lum[i] = clamp((lum[i] - lo) / (hi - lo || 1));
  if (cfg.invert) for (let i = 0; i < lum.length; i++) lum[i] = 1 - lum[i];

  // Gradients for contours (on a softer copy, so photo noise doesn't scribble).
  const soft = blur(lum, W, H, 1, 3);
  const gx = new Float32Array(W * H);
  const gy = new Float32Array(W * H);
  const mag = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const a = soft[i - W - 1];
      const b = soft[i - W];
      const c = soft[i - W + 1];
      const d = soft[i - 1];
      const e = soft[i + 1];
      const f = soft[i + W - 1];
      const g = soft[i + W];
      const h = soft[i + W + 1];
      gx[i] = c + 2 * e + h - a - 2 * d - f;
      gy[i] = f + 2 * g + h - a - 2 * b - c;
      mag[i] = Math.hypot(gx[i], gy[i]);
    }
  }
  const mMax = percentile(mag, 0.985) || 1;
  for (let i = 0; i < mag.length; i++) mag[i] = clamp(mag[i] / mMax);
  const sky = findSky(img, mag, W, H);

  // Focus: 1 on the subject, falling towards 0 at the margins.
  const focus = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = (x / W - cfg.focus.x) / cfg.focus.rx;
      const dy = (y / H - cfg.focus.y) / cfg.focus.ry;
      focus[y * W + x] = Math.exp(-(dx * dx + dy * dy) * 1.2);
    }
  }
  // Tone: how much ink each spot wants (0 = bare paper).
  const tone = new Float32Array(W * H);
  for (let i = 0; i < tone.length; i++) {
    if (sky[i]) continue;
    const t = Math.pow(clamp((1 - lum[i] - cfg.lift) / (1 - cfg.lift)), cfg.gamma);
    tone[i] = clamp(t * (0.3 + 0.75 * focus[i]));
  }
  const toneAt = (x, y) => tone[clamp(Math.round(y), 0, H - 1) * W + clamp(Math.round(x), 0, W - 1)];
  const at = (arr, x, y) => arr[clamp(Math.round(y), 0, H - 1) * W + clamp(Math.round(x), 0, W - 1)];
  // Organic wobble of the hatch boundaries, so tone areas don't look stencilled.
  const ph = [R() * 6, R() * 6, R() * 6];
  const wob = (x, y) => 0.05 * Math.sin(x * 0.045 + ph[0]) * Math.cos(y * 0.05 + ph[1]) + 0.03 * Math.sin((x + y) * 0.13 + ph[2]);

  /* Hatching, lightest layer first. Directions vary a little per layer. */
  const layers = [
    { t: 0.24, ang: 55, gap: 5, w: 1.05, op: 0.72 },
    { t: 0.44, ang: -35, gap: 4.2, w: 1.05, op: 0.74 },
    { t: 0.62, ang: 75, gap: 3.3, w: 1.1, op: 0.78 },
    { t: 0.78, ang: 10, gap: 2.6, w: 1.2, op: 0.82 },
  ];
  for (const L of layers) {
    const a = ((L.ang + (R() - 0.5) * 6) * Math.PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const nx = -uy;
    const ny = ux;
    const corners = [[0, 0], [W, 0], [0, H], [W, H]];
    const ns = corners.map(([x, y]) => x * nx + y * ny);
    const us = corners.map(([x, y]) => x * ux + y * uy);
    const segs = [];
    for (let sN = Math.min(...ns); sN < Math.max(...ns); sN += L.gap * (0.75 + R() * 0.5)) {
      let start = null;
      let last = null;
      const uMin = Math.min(...us);
      const uMax = Math.max(...us);
      for (let u = uMin; u <= uMax; u += 1.5) {
        const x = nx * sN + ux * u;
        const y = ny * sN + uy * u;
        const inside = x >= 0 && y >= 0 && x < W && y < H && toneAt(x, y) + wob(x, y) > L.t;
        // Pen lifts: long runs get broken, as a hand re-sets every few centimetres.
        const lift = start && u - start[2] > 30 + R() * 60;
        if (inside && !lift) {
          if (!start) start = [x, y, u];
          last = [x, y, u];
        } else if (start) {
          if (last[2] - start[2] > 3) {
            const jx = (R() - 0.5) * 2;
            const jy = (R() - 0.5) * 2;
            segs.push([start[0] + jx, start[1] + jy, last[0] - jx * 0.5, last[1] - jy * 0.5]);
          }
          start = inside ? [x, y, u + 2.5] : null;
          last = start;
        }
      }
    }
    hatchPath(segs, L.w, L.op);
  }

  /* Contours: strokes that follow the edges, traced from strong to weak. */
  const cell = 2.4;
  const CW = Math.ceil(W / cell);
  const occ = new Uint8Array(CW * Math.ceil(H / cell));
  const occAt = (x, y) => Math.floor(y / cell) * CW + Math.floor(x / cell);
  const seeds = [];
  for (let y = 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      const i = y * W + x;
      if (mag[i] < cfg.edge * (1.7 - 0.7 * focus[i]) || sky[i]) continue;
      // Keep only ridge pixels (thin edges).
      const dx = gx[i] / (mag[i] * mMax || 1);
      const dy = gy[i] / (mag[i] * mMax || 1);
      const ahead = at(mag, x + dx, y + dy);
      const behind = at(mag, x - dx, y - dy);
      if (mag[i] >= ahead && mag[i] >= behind) seeds.push(i);
    }
  }
  seeds.sort((p, q) => mag[q] - mag[p] + (R() - 0.5) * 0.15);
  const tangent = (x, y, prev) => {
    const i = clamp(Math.round(y), 0, H - 1) * W + clamp(Math.round(x), 0, W - 1);
    let tx = -gy[i];
    let ty = gx[i];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    if (prev && tx * prev[0] + ty * prev[1] < 0) {
      tx = -tx;
      ty = -ty;
    }
    return [tx, ty];
  };
  for (const i of seeds) {
    const x0 = i % W;
    const y0 = (i - x0) / W;
    if (occ[occAt(x0, y0)]) continue;
    const trace = (dir) => {
      const pts = [];
      let x = x0;
      let y = y0;
      let t = tangent(x, y);
      if (dir < 0) t = [-t[0], -t[1]];
      for (let k = 0; k < 26; k++) {
        const nt = tangent(x, y, t);
        t = [t[0] * 0.55 + nt[0] * 0.45, t[1] * 0.55 + nt[1] * 0.45];
        const l = Math.hypot(t[0], t[1]) || 1;
        t = [t[0] / l, t[1] / l];
        x += t[0] * 1.6;
        y += t[1] * 1.6;
        if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) break;
        if (at(mag, x, y) < cfg.edge * 0.6 || at(sky, x, y)) break;
        if (occ[occAt(x, y)] && k > 1) break;
        pts.push([x, y]);
      }
      return pts;
    };
    const back = trace(-1).reverse();
    const fwd = trace(1);
    const pts = [...back, [x0, y0], ...fwd];
    if (pts.length < 6) continue;
    for (const [x, y] of pts) occ[occAt(x, y)] = 1;
    // Overshoot a touch at both ends, like a quick pen.
    const [ax, ay] = pts[0];
    const [bx, by] = pts[1];
    const [cx, cy] = pts[pts.length - 1];
    const [dx, dy] = pts[pts.length - 2];
    pts.unshift([ax + (ax - bx) * R() * 1.5, ay + (ay - by) * R() * 1.5]);
    pts.push([cx + (cx - dx) * R() * 1.5, cy + (cy - dy) * R() * 1.5]);
    const strength = pts.reduce((s2, [x, y]) => s2 + at(mag, x, y), 0) / pts.length;
    // Thin out the polyline (every other point) to keep files small.
    const thin = pts.filter((_, k) => k % 2 === 0 || k === pts.length - 1);
    const fo = at(focus, x0, y0);
    penLine(thin, +(0.9 + strength * 1.3 * (0.5 + fo)).toFixed(1), +(0.6 + strength * 0.35 * (0.6 + fo * 0.6)).toFixed(2));
  }

  /* Assemble: group strokes by width/opacity; fade the sheet's edges. */
  const groups = new Map();
  for (const [d, w, op] of paths) {
    const k = `${w}|${op}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(d);
  }
  // Pencil pressure: every stroke a little heavier and darker than drawn.
  const PRESSURE = { width: 1.3, opacity: 1.12 };
  let ink = '';
  for (const [k, ds] of groups) {
    const w = +(Number(k.split('|')[0]) * PRESSURE.width).toFixed(2);
    const op = +Math.min(0.95, Number(k.split('|')[1]) * PRESSURE.opacity).toFixed(2);
    ink += `<g stroke-width="${w}" stroke-opacity="${op}">${ds.map((d) => `<path d="${d}"/>`).join('')}</g>`;
  }
  const OW = Math.round(W * K);
  const OH = Math.round(H * K);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${OW} ${OH}" width="${OW}" height="${OH}">
<defs><radialGradient id="v" cx="50%" cy="50%" r="72%"><stop offset=".66" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="m"><rect width="${OW}" height="${OH}" fill="url(#v)"/></mask></defs>
<g mask="url(#m)" fill="none" stroke="${INK}" stroke-linecap="round" stroke-linejoin="round">${ink}</g></svg>\n`;
}

mkdirSync(OUT, { recursive: true });
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PHOTOS);
for (const name of names) {
  const svg = sketch(name);
  writeFileSync(join(OUT, `${name}.svg`), svg);
  console.log(`${name}.svg  ${(svg.length / 1024).toFixed(0)} KB`);
}
