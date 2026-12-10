import type { Template } from './common';
import { captionText, folio, imprint, INK_MUTE, INK_SOFT, masthead, page, textInBox } from './common';
import type { Composition, Rect } from '../types';
import type { Renderer } from '../renderer';

/** Period classified advertisement in a double-ruled box. */
function advert(r: Renderer, c: Composition, b: Rect) {
  const a = page(c).advert;
  r.box(b, 2.5);
  r.box({ x: b.x + 6, y: b.y + 6, w: b.w - 12, h: b.h - 12 }, 0.8);
  const ix = b.x + 24;
  const iw = b.w - 48;
  const inner = { x: ix, y: b.y + 18, w: iw, h: b.h - 36 };
  // Four stacked bands, each fitted, so no language can push one into the next.
  const bands = [0.16, 0.32, 0.1, 0.22, 0.2];
  let y = inner.y;
  const band = (k: number) => {
    const h = inner.h * bands[k];
    const top = y;
    y += h;
    return { x: ix, y: top, w: iw, h };
  };
  textInBox(r, a.label, band(0), { family: 'body', size: 14, weight: 600, align: 'center', color: INK_MUTE, maxLines: 1 });
  textInBox(r, a.name, band(1), { family: 'display', weight: 900, size: 34, align: 'center', maxLines: 1 }, 0.6);
  const orn = band(2);
  r.ornament(b.x + b.w / 2, orn.y + orn.h / 2, iw * 0.7, 5);
  textInBox(r, a.services, band(3), { family: 'body', size: 17, align: 'center', maxLines: 2 }, 0.75);
  textInBox(r, a.cta, band(4), { family: 'display', weight: 700, size: 20, align: 'center', maxLines: 1 }, 0.75);
}

/** Landscape spread: lead story in the left columns, picture page on the right. */
export const broadsheet: Template = {
  id: 'broadsheet',
  size: () => ({ w: 1800, h: 1240 }),
  draw(r, c) {
    const p = page(c);
    const M = 56;
    const W = r.W;
    const H = r.H;
    const CW = W - M * 2;
    let y = 36;
    y += folio(r, c, M, y, CW, 17) + 14;
    y += masthead(r, c, M, y, CW, { size: 118, ears: [p.earWeather, p.earKeepsake], earWidth: 250 });
    y += 22;
    const bodyTop = y;
    const bodyBottom = H - 76;

    // Left: story columns
    const leftW = 540;
    let ly = bodyTop;
    const head = { family: 'display' as const, weight: 900, size: 50, maxLines: 3 };
    const headBox = 3 * r.lineHeight(head, c.text.headline);
    textInBox(r, c.text.headline, { x: M, y: ly, w: leftW, h: headBox }, head);
    ly += headBox + 4;
    ly += r.text(c.text.subhead, M, ly, leftW, { family: 'body', size: 22, color: INK_SOFT, maxLines: 2 });
    ly += 6;
    r.hrule(M, M + leftW, ly, 1);
    ly += 6;
    ly += r.text(p.byline, M, ly, leftW, { family: 'body', size: 15, weight: 600, color: INK_MUTE, maxLines: 1 });
    ly += 8;

    const subW = (leftW - 30) / 2;
    const s = { family: 'body' as const, size: 18 };
    const lh = r.lineHeight(s, c.text.story);
    const adH = 290;
    const storyBottom = bodyBottom - adH - 40;
    const linesFit = Math.max(1, Math.floor((storyBottom - ly) / lh));
    const lines = r.wrap(c.text.story, subW, s);
    const per = Math.min(linesFit, Math.ceil(lines.length / 2));
    // Re-joined with hard breaks so each column keeps exactly the computed lines.
    r.text(lines.slice(0, per).join('\n'), M, ly, subW + 2, { ...s, maxLines: per });
    r.vrule(M + subW + 15, ly, ly + per * lh, 0.8);
    const second = lines.slice(per, per * 2).join('\n');
    if (second) r.text(second, M + subW + 30, ly, subW + 2, { ...s, maxLines: per });
    const storyEnd = ly + per * lh;
    r.fleuron(M + leftW / 2, storyEnd + 16, 7);

    // Period classified advertisement fills the foot of the column.
    const adY = Math.max(storyEnd + 40, bodyBottom - adH);
    advert(r, c, { x: M, y: adY, w: leftW, h: bodyBottom - adY });

    const gx = M + leftW + 26;
    r.vrule(gx, bodyTop, bodyBottom, 1.2);
    r.vrule(gx + 4, bodyTop, bodyBottom, 0.6);

    // Right: picture grid
    const px = gx + 30;
    const pw = M + CW - px;
    const ph = bodyBottom - bodyTop;
    const capH = 44;
    const gap = 22;
    const n = c.photos.length;
    const slots: Rect[] = [];
    if (n === 3) {
      const bigW = Math.round(pw * 0.62);
      const smallW = pw - bigW - gap;
      const smallH = (ph - gap - capH * 2) / 2;
      slots.push({ x: px, y: bodyTop, w: bigW, h: ph - capH });
      slots.push({ x: px + bigW + gap, y: bodyTop, w: smallW, h: smallH });
      slots.push({ x: px + bigW + gap, y: bodyTop + smallH + capH + gap, w: smallW, h: smallH });
    } else {
      const cw = (pw - gap) / 2;
      const chh = (ph - gap - capH * 2) / 2;
      for (let i = 0; i < 4; i++) {
        slots.push({ x: px + (i % 2) * (cw + gap), y: bodyTop + Math.floor(i / 2) * (chh + capH + gap), w: cw, h: chh });
      }
    }
    slots.forEach((rect, i) => {
      r.photo(i, rect);
      textInBox(r, captionText(c, i), { x: rect.x, y: rect.y + rect.h + 2, w: rect.w, h: capH - 2 }, { family: 'body', size: 17, weight: 600, maxLines: 1 }, 0.8);
    });

    imprint(r, c, M, H - 58, CW, 15);
  },
};
