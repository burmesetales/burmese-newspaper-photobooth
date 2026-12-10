import { PAGE, type PageStrings } from '../../i18n/page';
import type { Renderer, TextStyle } from '../renderer';
import type { Composition, Rect, TemplateId } from '../types';

export const INK = '#1b1813';
export const INK_SOFT = '#3d372e';
export const INK_MUTE = '#6b6252';

export interface Template {
  id: TemplateId;
  size(photoCount: number): { w: number; h: number };
  draw(r: Renderer, c: Composition): void;
}

export const page = (c: Composition): PageStrings => PAGE[c.lang] ?? PAGE.my;

/**
 * Set text inside a reserved box, vertically centred. The size is fitted
 * (within limits) so the block never spills out of its box; whatever still
 * does not fit is truncated rather than drawn over its neighbours.
 */
export function textInBox(r: Renderer, text: string, box: Rect, s: TextStyle, minScale = 0.7) {
  const st = r.fitBlock(text, box.w, box.h, s, minScale);
  const h = r.textHeight(text, box.w, st);
  r.text(text, box.x, box.y + Math.max(0, (box.h - h) / 2), box.w, st);
}

/** Wrapped text that must end above `bottom`: as many lines as fit, ellipsis after. */
export function textUntil(r: Renderer, text: string, x: number, y: number, w: number, bottom: number, s: TextStyle) {
  const fit = Math.max(0, Math.floor((bottom - y) / r.lineHeight(s, text)));
  if (!fit) return 0;
  return r.text(text, x, y, w, { ...s, maxLines: Math.min(fit, s.maxLines ?? fit) });
}

/** Volume / date / price strip between hairlines. Returns height. */
export function folio(r: Renderer, c: Composition, x: number, y: number, w: number, size = 16) {
  const p = page(c);
  const h = size * 2.6;
  r.hrule(x, x + w, y, 1);
  r.hrule(x, x + w, y + h, 1);
  const s: TextStyle = { family: 'body', size, color: INK_SOFT, maxLines: 1, lineHeight: 2.6 };
  const quarter = w / 4;
  r.line(p.volume, x + 4, y, quarter, s);
  r.line(c.text.date, x + quarter, y, quarter * 2, { ...s, align: 'center', color: INK });
  r.line(p.price, x + quarter * 3, y, quarter - 4, { ...s, align: 'right' });
  return h;
}

/** The nameplate: big title, tagline, thick-thin rule. Returns height. */
export function masthead(
  r: Renderer,
  c: Composition,
  x: number,
  y: number,
  w: number,
  opts: { size: number; ears?: [string, string]; earWidth?: number; tagSize?: number },
) {
  const title = c.text.masthead;
  const earW = opts.ears ? (opts.earWidth ?? 200) : 0;
  const titleW = w - earW * 2 - (opts.ears ? 40 : 0);
  const size = r.fitSize(title, titleW, { family: 'display', weight: 900 }, opts.size, 24);
  // A fixed band, whatever the fitted size: Burmese needs room above (stacked
  // vowels) and below (ု ူ ့) the baseline; the renderer centres the ink in it.
  const titleH = opts.size * 1.72;
  r.text(title, x + (w - titleW) / 2, y, titleW, {
    family: 'display',
    weight: 900,
    size,
    align: 'center',
    maxLines: 1,
    lineHeight: titleH / size,
  });

  if (opts.ears) {
    const eh = titleH * 0.72;
    const ey = y + (titleH - eh) / 2;
    opts.ears.forEach((t, i) => {
      const ex = i === 0 ? x : x + w - earW;
      r.box({ x: ex, y: ey, w: earW, h: eh }, 1.2);
      r.box({ x: ex + 4, y: ey + 4, w: earW - 8, h: eh - 8 }, 0.6);
      textInBox(
        r,
        t,
        { x: ex + 14, y: ey + 10, w: earW - 28, h: eh - 20 },
        { family: 'body', size: Math.max(14, Math.round(earW / 9)), weight: 600, align: 'center', maxLines: 6 },
        0.6,
      );
    });
  }

  let yy = y + titleH + 4;
  const tag = opts.tagSize ?? 17;
  yy += r.line(page(c).tagline, x, yy, w, { family: 'latin', size: tag, italic: true, align: 'center', color: INK_SOFT });
  yy += 4;
  yy += r.doubleRule(x, x + w, yy);
  return yy - y;
}

export function captionText(c: Composition, i: number) {
  const t = c.text.captions[i]?.trim();
  return `(${page(c).number(i + 1)}) ${t || ''}`.trim();
}

/** Closing rule with an imprint line. Returns height. */
export function imprint(r: Renderer, c: Composition, x: number, y: number, w: number, size = 14, lines = 1) {
  const h = r.tripleRule(x, x + w, y);
  const s: TextStyle = { family: 'latin', size, italic: true, align: 'center', color: INK_MUTE };
  const used =
    lines === 1
      ? r.line(page(c).imprint, x, y + h + 6, w, s)
      : r.text(page(c).imprint.replace(/ {2}· {2}/g, ' · '), x, y + h + 6, w, { ...s, maxLines: lines });
  return h + 6 + used;
}
