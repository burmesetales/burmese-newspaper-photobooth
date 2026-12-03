import { PUBLICATION } from '../../lib/publication';
import { toMyanmarDigits } from '../../lib/myanmar';
import type { Renderer, TextStyle } from '../renderer';
import type { Composition, Rect, TemplateId } from '../types';

export const INK = '#1b1813';
export const INK_SOFT = '#3d372e';
export const INK_MUTE = '#6b6252';

export interface Template {
  id: TemplateId;
  nameEn: string;
  nameMy: string;
  blurbEn: string;
  size(photoCount: number): { w: number; h: number };
  draw(r: Renderer, c: Composition): void;
}

/** Vertically centre wrapped text within a reserved box. */
export function textInBox(r: Renderer, text: string, box: Rect, s: TextStyle) {
  const lh = r.lineHeight(s);
  const maxLines = s.maxLines ?? Math.max(1, Math.floor(box.h / lh));
  const h = r.textHeight(text, box.w, { ...s, maxLines });
  r.text(text, box.x, box.y + Math.max(0, (box.h - h) / 2), box.w, { ...s, maxLines });
}

/** Volume / date / price strip between hairlines. Returns height. */
export function folio(r: Renderer, x: number, y: number, w: number, date: string, size = 16) {
  const h = size * 2.5;
  r.hrule(x, x + w, y, 1);
  r.hrule(x, x + w, y + h, 1);
  const s: TextStyle = { family: 'body', size, color: INK_SOFT, maxLines: 1 };
  const ty = y + (h - size * 1.72) / 2;
  const third = w / 3;
  r.text(`${PUBLICATION.volume} · ${PUBLICATION.issue}`, x + 4, ty, third, s);
  r.line(date, x + third * 0.5, ty, third * 2, { ...s, align: 'center', color: INK });
  r.text(PUBLICATION.price, x + third * 2, ty, third - 4, { ...s, align: 'right' });
  return h;
}

/** The nameplate: big Myanmar title, Latin tagline, thick-thin rule. Returns height. */
export function masthead(
  r: Renderer,
  x: number,
  y: number,
  w: number,
  title: string,
  opts: { size: number; ears?: [string, string]; earWidth?: number; tagSize?: number },
) {
  const earW = opts.ears ? opts.earWidth ?? 200 : 0;
  const titleW = w - earW * 2 - (opts.ears ? 40 : 0);
  const size = r.fitSize(title, titleW, { family: 'display', weight: 900 }, opts.size, 24);
  // Myanmar needs room above (stacked vowels) and below (ု ူ ့ marks) the baseline.
  const titleH = opts.size * 1.72;
  r.text(title, x + (w - titleW) / 2, y + (titleH - size * 1.62) / 2, titleW, {
    family: 'display',
    weight: 900,
    size,
    align: 'center',
    maxLines: 1,
    lineHeight: 1.5,
  });

  if (opts.ears) {
    const eh = titleH * 0.72;
    const ey = y + (titleH - eh) / 2;
    opts.ears.forEach((t, i) => {
      const ex = i === 0 ? x : x + w - earW;
      r.box({ x: ex, y: ey, w: earW, h: eh }, 1.2);
      r.box({ x: ex + 4, y: ey + 4, w: earW - 8, h: eh - 8 }, 0.6);
      textInBox(r, t, { x: ex + 14, y: ey + 8, w: earW - 28, h: eh - 16 }, {
        family: 'body',
        size: Math.max(13, Math.round(earW / 12.5)),
        weight: 600,
        align: 'center',
        lineHeight: 1.6,
        maxLines: 3,
      });
    });
  }

  let yy = y + titleH;
  const tag = opts.tagSize ?? 17;
  r.line(`${PUBLICATION.nameEn.toUpperCase()}  ·  ${PUBLICATION.taglineEn}`, x, yy, w, {
    family: 'latin',
    size: tag,
    italic: true,
    align: 'center',
    color: INK_SOFT,
  });
  yy += tag * 1.7;
  yy += r.doubleRule(x, x + w, yy);
  return yy - y;
}

export function captionText(c: Composition, i: number) {
  const t = c.text.captions[i]?.trim();
  return `(${toMyanmarDigits(i + 1)}) ${t || ''}`.trim();
}

/** Closing rule with an imprint line. Returns height. */
export function imprint(r: Renderer, x: number, y: number, w: number, size = 14) {
  const h = r.tripleRule(x, x + w, y);
  r.line(
    `${PUBLICATION.nameMy} ဓာတ်ပုံခန်း  ·  Printed & published in your browser  ·  No photographs left this device`,
    x,
    y + h + 8,
    w,
    { family: 'latin', size, italic: true, align: 'center', color: INK_MUTE },
  );
  return h + 8 + size * 1.6;
}
