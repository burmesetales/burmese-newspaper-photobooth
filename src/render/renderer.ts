import { fontStack, type Family } from '../lib/fonts';
import { registerPhotoCache, releaseCanvas } from './photoCaches';
import { hashString } from '../lib/random';
import { breakUnits, clusters, dominantScript, type Script } from '../lib/script';
import { processPhoto } from '../processing/filters';
import { drawPaper } from '../processing/paper';
import type { PaperStock, PhotoSource, Rect, Treatment } from './types';

export type { Family };

export interface TextStyle {
  family: Family;
  size: number;
  weight?: number;
  italic?: boolean;
  color?: string;
  align?: 'left' | 'center' | 'right';
  /**
   * Leading as a multiple of size. Optional: by default it is chosen from
   * the script of the text, and it is never allowed below the measured ink
   * height of that script, so stacked Burmese marks cannot collide.
   */
  lineHeight?: number;
  maxLines?: number;
}

const INK = '#1b1813';

/** Comfortable leading per script and family (multiples of font size). */
const LEADING: Record<Script, Record<Family, number>> = {
  myanmar: { display: 1.55, body: 1.78, latin: 1.7 },
  cjk: { display: 1.38, body: 1.72, latin: 1.5 },
  latin: { display: 1.14, body: 1.42, latin: 1.24 },
};

/**
 * Probe strings holding each script's tallest and deepest marks: stacked
 * consonants, medials and lower vowels for Burmese; accents and descenders
 * for Latin (incl. German capitals with umlauts); brackets for Japanese.
 */
const PROBE: Record<Script, string> = {
  myanmar: 'ကြွှေ့ ညှို့ ဤ ဿ ဗုဒ္ဓ ကျွန်ုပ် သင်္ချိုင်း ÄÉgjpq',
  cjk: '国「あ」アjgÄ',
  latin: 'ÄÉÖÅgjpqyß',
};

/** LRU-ish cache of processed photos so typing a caption doesn't re-run pixel filters. */
const photoCache = registerPhotoCache(new Map<string, HTMLCanvasElement>());
const PHOTO_CACHE_MAX = 48;

const MYANMAR = /[\u1000-\u109f\uaa60-\uaa7f\ua9e0-\ua9ff]/;
const MYANMAR_PROBE = 'ပုံရိပ်နေ့စဉ် အထူးသတင်း';

/**
 * Some Safari installs report Burmese canvas text as far narrower than it
 * draws, so nothing is fitted and centred lines start at the middle. Each
 * font is checked once against the page's own text layout; where the canvas
 * is wrong, Burmese widths are taken from the page layout instead.
 */
const canvasMyanmarOk = new Map<string, boolean>();
let domRuler: HTMLSpanElement | null = null;
const domWidths = new Map<string, number>();

function domWidth(font: string, text: string) {
  const key = font + '\u0000' + text;
  let w = domWidths.get(key);
  if (w === undefined) {
    if (!domRuler) {
      domRuler = document.createElement('span');
      domRuler.setAttribute('aria-hidden', 'true');
      domRuler.style.cssText =
        'position:absolute;left:-99999px;top:0;visibility:hidden;white-space:pre;letter-spacing:0;word-spacing:0;font-kerning:normal;padding:0;border:0;contain:layout style';
      document.body.appendChild(domRuler);
    }
    domRuler.style.font = font;
    domRuler.textContent = text;
    w = domRuler.getBoundingClientRect().width;
    if (domWidths.size > 4000) domWidths.clear();
    domWidths.set(key, w);
  }
  return w;
}

/** Ink extents per font+script, measured once (as a fraction of size). */
const metricCache = new Map<string, { ascent: number; descent: number }>();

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

  /** CSS font for `text`: the stack follows the text's script; Burmese and Japanese are never slanted. */
  font(s: TextStyle, text: string) {
    const script = dominantScript(text);
    const italic = s.italic && script === 'latin';
    return `${italic ? 'italic ' : ''}${s.weight ?? 400} ${s.size}px ${fontStack(s.family, script)}`;
  }

  measure(text: string, s: TextStyle) {
    this.ctx.font = this.font(s, text);
    return this.width(text);
  }

  /** Advance width of `text` in the context's current font. */
  private width(text: string) {
    const ctx = this.ctx;
    const w = ctx.measureText(text).width;
    if (!MYANMAR.test(text) || typeof document === 'undefined') return w;
    const font = ctx.font;
    let ok = canvasMyanmarOk.get(font);
    if (ok === undefined) {
      const dom = domWidth(font, MYANMAR_PROBE);
      ok = !(dom > 0) || ctx.measureText(MYANMAR_PROBE).width > dom * 0.85;
      // Decide for good only once the real face is in use; until then a fallback is measured.
      if (document.fonts?.check(font, MYANMAR_PROBE) !== false) canvasMyanmarOk.set(font, ok);
    }
    return ok ? w : Math.max(w, domWidth(font, text));
  }

  /** Measured ascent/descent for this style and script, in layout units. */
  metrics(s: TextStyle, script: Script) {
    const key = `${s.family}|${s.weight ?? 400}|${s.italic ? 'i' : ''}|${script}`;
    let m = metricCache.get(key);
    if (!m) {
      const ctx = this.ctx;
      ctx.save();
      ctx.font = `${s.italic && script === 'latin' ? 'italic ' : ''}${s.weight ?? 400} 100px ${fontStack(s.family, script)}`;
      const tm = ctx.measureText(PROBE[script]);
      ctx.restore();
      // Older engines lack bounding boxes; fall back to generous constants.
      const asc = tm.actualBoundingBoxAscent || (script === 'myanmar' ? 112 : 90);
      const desc = tm.actualBoundingBoxDescent || (script === 'myanmar' ? 50 : 24);
      m = { ascent: asc / 100, descent: desc / 100 };
      // Only cache once the faces are really in use (a fallback font measures differently).
      if (tm.actualBoundingBoxAscent) metricCache.set(key, m);
    }
    return { ascent: m.ascent * s.size, descent: m.descent * s.size };
  }

  /** Line box height for `text` in this style: script leading, floored at the measured ink height. */
  lineHeight(s: TextStyle, text = '') {
    const script = dominantScript(text);
    const { ascent, descent } = this.metrics(s, script);
    const wanted = (s.lineHeight ?? LEADING[script][s.family]) * s.size;
    return Math.max(wanted, (ascent + descent) * 1.04);
  }

  /** Wrap text to lines no wider than `maxWidth`, breaking at word boundaries and never inside a syllable. */
  wrap(text: string, maxWidth: number, s: TextStyle): string[] {
    this.ctx.font = this.font(s, text);
    const m = (t: string) => this.width(t);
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
        // A single unit wider than the column: split by syllable clusters.
        if (m(line) > maxWidth) {
          let chunk = '';
          for (const g of clusters(line)) {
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

  /** Wrap, then cut to `maxLines` with an ellipsis that never splits a cluster. */
  private layout(text: string, maxWidth: number, s: TextStyle) {
    let lines = this.wrap(text, maxWidth, s);
    if (s.maxLines && lines.length > s.maxLines) {
      lines = lines.slice(0, s.maxLines);
      let last = clusters(lines[s.maxLines - 1]);
      while (last.length && this.measure(last.join('') + '…', s) > maxWidth) last = last.slice(0, -1);
      lines[s.maxLines - 1] = last.join('').trimEnd() + '…';
    }
    return lines;
  }

  /** Draw wrapped text with its first line box's top at `y`. Returns the height consumed. */
  text(text: string, x: number, y: number, maxWidth: number, s: TextStyle): number {
    const ctx = this.ctx;
    const lines = this.layout(text, maxWidth, s);
    const script = dominantScript(text);
    const lh = this.lineHeight(s, text);
    const { ascent, descent } = this.metrics(s, script);
    // Centre the ink inside each line box so mixed scripts share one optical baseline grid.
    const baseline = (lh - (ascent + descent)) / 2 + ascent;
    ctx.font = this.font(s, text);
    ctx.fillStyle = s.color ?? INK;
    const align = s.align ?? 'left';
    // Aligned by our own measure, not the canvas's, so it agrees with the fitting above.
    ctx.textAlign = 'left';
    lines.forEach((line, i) => {
      const free = align === 'left' ? 0 : maxWidth - this.width(line);
      ctx.fillText(line, x + (align === 'center' ? free / 2 : free), y + baseline + i * lh);
    });
    return lines.length * lh;
  }

  /** Height `text()` would use, without drawing. */
  textHeight(text: string, maxWidth: number, s: TextStyle) {
    const n = Math.min(this.wrap(text, maxWidth, s).length, s.maxLines ?? Infinity);
    return n * this.lineHeight(s, text);
  }

  /**
   * Largest size (≤ s.size, ≥ s.size × minScale) at which `text` sets in at
   * most `maxLines` lines and within `maxHeight`. Headlines are set to fit
   * the way a compositor would — but only within a modest range, so long
   * copy is never shrunk into illegibility; past that it is truncated.
   */
  fitBlock(text: string, maxWidth: number, maxHeight: number, s: TextStyle, minScale = 0.7): TextStyle {
    const min = Math.max(8, Math.floor(s.size * minScale));
    for (let size = s.size; size >= min; size -= Math.max(1, Math.round(s.size / 40))) {
      const st = { ...s, size };
      const n = this.wrap(text, maxWidth, st).length;
      if ((!s.maxLines || n <= s.maxLines) && n * this.lineHeight(st, text) <= maxHeight + 0.5) return st;
    }
    const st = { ...s, size: min };
    const fitLines = Math.max(1, Math.floor(maxHeight / this.lineHeight(st, text)));
    return { ...st, maxLines: Math.min(s.maxLines ?? fitLines, fitLines) };
  }

  /** Largest size (≤ max) at which `text` fits on one line in `maxWidth`. */
  fitSize(text: string, maxWidth: number, s: Omit<TextStyle, 'size'>, max: number, min = 8) {
    let size = max;
    while (size > min && this.measure(text, { ...s, size }) > maxWidth) size -= 1;
    return size;
  }

  /** Text that must stay on a single line (folios, labels): shrinks to fit. */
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
    const key = `${src.id}|${pw}x${ph}|${t.filter}|${t.grain.toFixed(2)}|${index}`;
    let img = photoCache.get(key);
    if (!img) {
      img = processPhoto(src, pw, ph, t, this.scale, hashString(src.id) ^ (index * 7919));
      photoCache.set(key, img);
      if (photoCache.size > PHOTO_CACHE_MAX) {
        const oldest = photoCache.keys().next().value!;
        releaseCanvas(photoCache.get(oldest)!);
        photoCache.delete(oldest);
      }
    } else {
      // Refresh recency.
      photoCache.delete(key);
      photoCache.set(key, img);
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
