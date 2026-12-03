import { FONT } from '../lib/fonts';
import { breakUnits, graphemes } from '../lib/myanmar';
import { hashString } from '../lib/random';
import { processPhoto } from '../processing/filters';
import { drawPaper } from '../processing/paper';
import type { PaperStock, PhotoSource, Rect, Treatment } from './types';

export type Family = keyof typeof FONT;

export interface TextStyle {
  family: Family;
  size: number;
  weight?: number;
  italic?: boolean;
  color?: string;
  align?: 'left' | 'center' | 'right';
  /** Multiple of font size. Myanmar needs ~1.7 to keep stacked marks apart. */
  lineHeight?: number;
  maxLines?: number;
}

const INK = '#1b1813';

/** Where the alphabetic baseline sits below the top of a line, as a fraction of size. */
const ASCENT: Record<Family, number> = { display: 1.12, body: 1.08, latin: 0.84 };
const DEFAULT_LH: Record<Family, number> = { display: 1.62, body: 1.72, latin: 1.22 };

/** LRU-ish cache of processed photos so typing a caption doesn't re-run pixel filters. */
const photoCache = new Map<string, HTMLCanvasElement>();
const PHOTO_CACHE_MAX = 48;

/**
 * Thin drawing layer over a 2D context. Everything is specified in layout
 * units; `scale` maps units to device pixels. Templates only talk to this.
 */
export class Renderer {
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly scale: number,
    readonly W: number,
    readonly H: number,
    readonly treatment: Treatment,
    readonly photos: PhotoSource[],
  ) {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.textBaseline = 'alphabetic';
    ctx.imageSmoothingQuality = 'high';
  }

  paper(stock: PaperStock) {
    drawPaper(this.ctx, this.W, this.H, stock);
  }

  font(s: TextStyle) {
    return `${s.italic ? 'italic ' : ''}${s.weight ?? 400} ${s.size}px ${FONT[s.family]}`;
  }

  measure(text: string, s: TextStyle) {
    this.ctx.font = this.font(s);
    return this.ctx.measureText(text).width;
  }

  /** Wrap text to lines no wider than `maxWidth`, breaking at word/grapheme boundaries. */
  wrap(text: string, maxWidth: number, s: TextStyle): string[] {
    this.ctx.font = this.font(s);
    const m = (t: string) => this.ctx.measureText(t).width;
    const lines: string[] = [];
    for (const para of text.split('\n')) {
      let line = '';
      for (const unit of breakUnits(para)) {
        const test = line + unit;
        if (m(test) <= maxWidth) {
          line = test;
          continue;
        }
        if (line.trim()) lines.push(line.trimEnd());
        line = unit.trimStart();
        // A single unit wider than the column: split by grapheme clusters.
        if (m(line) > maxWidth) {
          let chunk = '';
          for (const g of graphemes(line)) {
            if (m(chunk + g) > maxWidth && chunk) {
              lines.push(chunk);
              chunk = g;
            } else chunk += g;
          }
          line = chunk;
        }
      }
      lines.push(line.trimEnd());
    }
    return lines;
  }

  lineHeight(s: TextStyle) {
    return (s.lineHeight ?? DEFAULT_LH[s.family]) * s.size;
  }

  /** Draw wrapped text with its first line's top at `y`. Returns the height consumed. */
  text(text: string, x: number, y: number, maxWidth: number, s: TextStyle): number {
    const ctx = this.ctx;
    let lines = this.wrap(text, maxWidth, s);
    if (s.maxLines && lines.length > s.maxLines) {
      lines = lines.slice(0, s.maxLines);
      let last = lines[s.maxLines - 1];
      while (last && this.measure(last + '…', s) > maxWidth) last = graphemes(last).slice(0, -1).join('');
      lines[s.maxLines - 1] = last + '…';
    }
    ctx.font = this.font(s);
    ctx.fillStyle = s.color ?? INK;
    const align = s.align ?? 'left';
    ctx.textAlign = align;
    const ax = align === 'center' ? x + maxWidth / 2 : align === 'right' ? x + maxWidth : x;
    const lh = this.lineHeight(s);
    lines.forEach((line, i) => ctx.fillText(line, ax, y + ASCENT[s.family] * s.size + i * lh));
    ctx.textAlign = 'left';
    return lines.length * lh;
  }

  /** Height `text()` would use, without drawing. */
  textHeight(text: string, maxWidth: number, s: TextStyle) {
    const n = Math.min(this.wrap(text, maxWidth, s).length, s.maxLines ?? Infinity);
    return n * this.lineHeight(s);
  }

  /** Largest size (≤ max) at which `text` fits on one line in `maxWidth`. */
  fitSize(text: string, maxWidth: number, s: Omit<TextStyle, 'size'>, max: number, min = 8) {
    let size = max;
    while (size > min && this.measure(text, { ...s, size }) > maxWidth) size -= 1;
    return size;
  }

  /** Text that must stay on a single line: shrinks to fit. */
  line(text: string, x: number, y: number, maxWidth: number, s: TextStyle) {
    const size = this.fitSize(text, maxWidth, s, s.size);
    return this.text(text, x, y, maxWidth + 1, { ...s, size, maxLines: 1 });
  }

  hrule(x1: number, x2: number, y: number, weight = 1, color = INK) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x1, y, x2 - x1, weight);
  }

  vrule(x: number, y1: number, y2: number, weight = 1, color = INK) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y1, weight, y2 - y1);
  }

  /** Thick-over-thin rule, the classic masthead underline. Returns its height. */
  doubleRule(x1: number, x2: number, y: number, thick = 4, thin = 1.2, gap = 3) {
    this.hrule(x1, x2, y, thick);
    this.hrule(x1, x2, y + thick + gap, thin);
    return thick + gap + thin;
  }

  /** Thin-thick-thin "Oxford" rule used to close a page. */
  tripleRule(x1: number, x2: number, y: number) {
    this.hrule(x1, x2, y, 1);
    this.hrule(x1, x2, y + 3, 3);
    this.hrule(x1, x2, y + 8, 1);
    return 9;
  }

  /** Centred ornamental divider: rules, a lozenge, and pearls. */
  ornament(cx: number, cy: number, width: number, size = 7) {
    const ctx = this.ctx;
    const half = width / 2;
    ctx.fillStyle = INK;
    this.hrule(cx - half, cx - size * 3.2, cy - 0.6, 1.2);
    this.hrule(cx + size * 3.2, cx + half, cy - 0.6, 1.2);
    // Central lozenge
    ctx.beginPath();
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx + size, cy);
    ctx.lineTo(cx, cy + size);
    ctx.lineTo(cx - size, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2ead6';
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    // Pearls
    for (const dx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + dx * size * 1.85, cy, size * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + dx * size * 2.6, cy, size * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** Small four-petal flower used as a column-end or section mark. */
  fleuron(cx: number, cy: number, r = 6) {
    const ctx = this.ctx;
    ctx.fillStyle = INK;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6, r * 0.55, r * 0.28, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = '#f2ead6';
    ctx.fill();
  }

  box(r: Rect, weight = 1, color = INK) {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = weight;
    this.ctx.strokeRect(r.x + weight / 2, r.y + weight / 2, r.w - weight, r.h - weight);
  }

  fillRect(r: Rect, color: string) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(r.x, r.y, r.w, r.h);
  }

  /**
   * Draw photo `index` into `r` with the current treatment.
   * `shape: 'oval'` gives a society-page cameo.
   */
  photo(index: number, r: Rect, opts: { shape?: 'rect' | 'oval'; border?: number } = {}) {
    const src = this.photos[index];
    const ctx = this.ctx;
    const shape = opts.shape ?? 'rect';
    if (!src) {
      this.fillRect(r, 'rgba(27,24,19,0.08)');
      return;
    }
    const pw = Math.max(1, Math.round(r.w * this.scale));
    const ph = Math.max(1, Math.round(r.h * this.scale));
    const t = this.treatment;
    const key = `${src.id}|${pw}x${ph}|${t.tone}|${t.grain.toFixed(2)}|${t.halftone}|${index}`;
    let img = photoCache.get(key);
    if (!img) {
      img = processPhoto(src, pw, ph, t, this.scale, hashString(src.id) ^ (index * 7919));
      photoCache.set(key, img);
      if (photoCache.size > PHOTO_CACHE_MAX) photoCache.delete(photoCache.keys().next().value!);
    }
    ctx.save();
    if (shape === 'oval') {
      ctx.beginPath();
      ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, Math.PI * 2);
      ctx.clip();
    }
    ctx.drawImage(img, r.x, r.y, r.w, r.h);
    // Let paper show through the ink a little, as on real newsprint.
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(240,228,200,0.35)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.restore();

    const b = opts.border ?? 1.5;
    if (b > 0) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = b;
      if (shape === 'oval') {
        ctx.beginPath();
        ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2 - b / 2, r.h / 2 - b / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeRect(r.x + b / 2, r.y + b / 2, r.w - b, r.h - b);
      }
    }
  }
}
