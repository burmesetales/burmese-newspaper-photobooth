/**
 * The page's crumpled-newsprint background, generated once in the browser.
 *
 * Layers, faintest first: a broad, smooth relief (the sheet never lies quite
 * flat), finer wrinkling, uneven yellowing, a network of pressed-flat fold lines (each a soft
 * shadow with a highlight beside it), and loose paper fibres.
 *
 * The SVG layers are rasterised natively into one fixed-size canvas, so memory
 * stays ~8 MB whatever the screen density. The tile is seamless (stitched
 * noise; folds and fibres wrap at the edges) and large enough that its repeat
 * isn't noticeable.
 *
 * Not run when the site loads: drawing it blocks the page for ~0.4 s, which
 * made the opening animations stutter. Its output is shipped as
 * src/assets/paper.webp instead. To regenerate after changing it, run
 * `(await import('/src/lib/paperTexture.ts')).installPaperTexture()` in the
 * dev server's console and save the image the --paper-texture variable points to.
 */
import { mulberry32 } from './random';

const TILE = 1400;

const svg = (body: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}">${body}</svg>`,
  )}`;

/** Broad undulation of a sheet pressed flat again, lit from the top left. */
const RELIEF = svg(`
  <filter id="f" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.0022 0.0028" numOctaves="3" seed="11" stitchTiles="stitch"/>
    <feDiffuseLighting surfaceScale="7" diffuseConstant="1.05" lighting-color="#fff">
      <feDistantLight azimuth="235" elevation="50"/>
    </feDiffuseLighting>
  </filter>
  <rect width="100%" height="100%" filter="url(#f)"/>`);

/** Finer, tighter wrinkling from being crumpled in the hand. */
const WRINKLE = svg(`
  <filter id="w" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.0075 0.009" numOctaves="4" seed="27" stitchTiles="stitch"/>
    <feDiffuseLighting surfaceScale="3.2" diffuseConstant="1" lighting-color="#fff">
      <feDistantLight azimuth="235" elevation="48"/>
    </feDiffuseLighting>
  </filter>
  <rect width="100%" height="100%" filter="url(#w)"/>`);

/** Uneven yellowing of the stock. */
const MOTTLE = svg(`
  <filter id="m" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.0016" numOctaves="3" seed="4" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 0.62  0 0 0 0 0.47  0 0 0 0 0.22  0 0 0 1.1 -0.45"/>
  </filter>
  <rect width="100%" height="100%" filter="url(#m)"/>`);

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

const OFFSETS = [-TILE, 0, TILE];

/** Stroke a polyline at every wrapped offset it could touch, so the tile stays seamless. */
function strokeWrapped(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  for (const ox of OFFSETS)
    for (const oy of OFFSETS) {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + ox, y + oy) : ctx.moveTo(x + ox, y + oy)));
      ctx.stroke();
    }
}

/** Fold lines: mostly straight runs with small kinks, some branching, as crumpled paper leaves them. */
function drawFolds(ctx: CanvasRenderingContext2D) {
  const rnd = mulberry32(1388);
  const folds: [number, number][][] = [];

  const walk = (x: number, y: number, a: number, len: number) => {
    const pts: [number, number][] = [[x, y]];
    let travelled = 0;
    while (travelled < len) {
      const seg = 30 + rnd() * 90;
      a += (rnd() - 0.5) * 0.55;
      x += Math.cos(a) * seg;
      y += Math.sin(a) * seg;
      travelled += seg;
      pts.push([x, y]);
      if (rnd() < 0.16 && folds.length < 170) folds.push(walkBranch(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.6 + rnd() * 0.7)));
    }
    return pts;
  };
  const walkBranch = (x: number, y: number, a: number) => walk(x, y, a, 60 + rnd() * 180);

  for (let i = 0; i < 38; i++) folds.push(walk(rnd() * TILE, rnd() * TILE, rnd() * Math.PI * 2, 260 + rnd() * 620));

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const pts of folds) {
    const depth = 0.5 + rnd() * 0.5;
    // Broad shade on one face of the fold…
    ctx.save();
    ctx.filter = 'blur(6px)';
    ctx.strokeStyle = `rgba(105,78,38,${0.06 * depth})`;
    ctx.lineWidth = 14;
    ctx.translate(4, 5);
    strokeWrapped(ctx, pts);
    ctx.restore();
    // …the crease itself…
    ctx.save();
    ctx.filter = 'blur(0.6px)';
    ctx.strokeStyle = `rgba(95,70,34,${0.19 * depth})`;
    ctx.lineWidth = 1.1;
    strokeWrapped(ctx, pts);
    // …and the lit edge beside it.
    ctx.strokeStyle = `rgba(255,251,240,${0.45 * depth})`;
    ctx.lineWidth = 1.2;
    ctx.translate(-1.3, -1.3);
    strokeWrapped(ctx, pts);
    ctx.restore();
  }
}

function drawFibres(ctx: CanvasRenderingContext2D) {
  const rnd = mulberry32(2026);
  ctx.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const x = rnd() * TILE;
    const y = rnd() * TILE;
    const len = 6 + rnd() * 22;
    const a = rnd() * Math.PI * 2;
    const bend = (rnd() - 0.5) * len * 0.8;
    const dark = rnd() < 0.7;
    ctx.strokeStyle = dark ? `rgba(110,82,40,${0.05 + rnd() * 0.07})` : `rgba(255,250,236,${0.18 + rnd() * 0.2})`;
    ctx.lineWidth = 0.4 + rnd() * 0.6;
    const ex = Math.cos(a) * len;
    const ey = Math.sin(a) * len;
    for (const ox of OFFSETS)
      for (const oy of OFFSETS) {
        if ((ox && Math.abs(x + ox - TILE / 2) > TILE / 2 + len) || (oy && Math.abs(y + oy - TILE / 2) > TILE / 2 + len)) continue;
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.quadraticCurveTo(x + ox + ex / 2 - Math.sin(a) * bend, y + oy + ey / 2 + Math.cos(a) * bend, x + ox + ex, y + oy + ey);
        ctx.stroke();
      }
  }
}

async function build(): Promise<string> {
  const [relief, wrinkle, mottle] = await Promise.all([loadImage(RELIEF), loadImage(WRINKLE), loadImage(MOTTLE)]);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TILE;
  // Drawn on the CPU: the many blurred folds can exhaust a GPU canvas, which then comes out blank.
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('No 2D context');

  ctx.fillStyle = '#efe5cf';
  ctx.fillRect(0, 0, TILE, TILE);

  // Relief: shadows darken (multiply), lit faces lift slightly (screen). Both kept faint.
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.16;
  ctx.drawImage(relief, 0, 0);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.06;
  ctx.drawImage(relief, 0, 0);

  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.1;
  ctx.drawImage(wrinkle, 0, 0);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.05;
  ctx.drawImage(wrinkle, 0, 0);

  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.28;
  ctx.drawImage(mottle, 0, 0);

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  drawFolds(ctx);
  drawFibres(ctx);

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.86));
  if (!blob) throw new Error('Encoding failed');
  return URL.createObjectURL(blob);
}

/** Generate the texture after first paint and hand it to CSS. */
export function installPaperTexture() {
  const run = () =>
    build()
      .then((url) => {
        const root = document.documentElement;
        root.style.setProperty('--paper-texture', `url("${url}")`);
        root.dataset.paper = 'ready';
      })
      .catch(() => {
        /* keep the flat paper */
      });
  const idle = (window as { requestIdleCallback?: (cb: () => void, o?: object) => number }).requestIdleCallback;
  if (idle) idle(run, { timeout: 1200 });
  else window.setTimeout(run, 200);
}
