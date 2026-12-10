import type { Template } from './common';
import { captionText, folio, imprint, INK_SOFT, masthead, page, textInBox, textUntil } from './common';
import type { Renderer } from '../renderer';
import type { Rect } from '../types';

const OVAL_W = 400;
const OVAL_H = 500;
const ROW = OVAL_H + 100;
const HEADER = 620;
const STORY = 200;
const FOOT = 100;

function cameo(r: Renderer, i: number, rect: Rect, caption: string) {
  // Double ring frame like a studio cabinet card.
  r.ctx.save();
  r.ctx.strokeStyle = '#1b1813';
  r.ctx.lineWidth = 1;
  r.ctx.beginPath();
  r.ctx.ellipse(rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w / 2 + 10, rect.h / 2 + 10, 0, 0, Math.PI * 2);
  r.ctx.stroke();
  r.ctx.restore();
  r.photo(i, rect, { shape: 'oval', border: 3 });
  r.fleuron(rect.x + rect.w / 2, rect.y + rect.h + 24, 6);
  textInBox(r, caption, { x: rect.x - 50, y: rect.y + rect.h + 34, w: rect.w + 100, h: 58 }, {
    family: 'display',
    weight: 700,
    size: 22,
    align: 'center',
    maxLines: 1,
  }, 0.75);
}

/** Society page: oval cameo portraits, the way studio portraits ran in old weeklies. */
export const society: Template = {
  id: 'society',
  size: (n) => ({ w: 1400, h: HEADER + ROW * 2 + (n === 4 ? STORY : 0) + FOOT }),
  draw(r, c) {
    const p = page(c);
    const M = 70;
    const W = r.W;
    const CW = W - M * 2;
    const n = c.photos.length;
    let y = 40;
    y += folio(r, c, M, y, CW) + 14;
    y += masthead(r, c, M, y, CW, { size: 112 });
    y += 16;

    // Reversed section banner
    r.fillRect({ x: M, y, w: CW, h: 56 }, '#1b1813');
    r.line(p.societyBanner, M + 20, y, CW - 40, { family: 'display', weight: 700, size: 22, align: 'center', color: '#f2ead6', lineHeight: 56 / 22 });
    y += 70;
    textInBox(r, c.text.headline, { x: M, y, w: CW, h: HEADER - 50 - y }, { family: 'display', weight: 900, size: 52, align: 'center', maxLines: 2 });
    r.ornament(W / 2, HEADER - 32, CW * 0.6);
    y = HEADER;

    const colX = (k: number, of: number) => M + (CW * (k + 0.5)) / of - OVAL_W / 2;
    if (n === 4) {
      for (let i = 0; i < 4; i++) {
        const rect = { x: colX(i % 2, 2), y: y + Math.floor(i / 2) * ROW, w: OVAL_W, h: OVAL_H };
        cameo(r, i, rect, captionText(c, i));
      }
      y += ROW * 2;
      // Story in three columns
      r.hrule(M, M + CW, y, 1);
      const gut = 36;
      const colW = (CW - gut * 2) / 3;
      const s = { family: 'body' as const, size: 17 };
      const per = Math.max(1, Math.floor((STORY - 30) / r.lineHeight(s, c.text.story)));
      const lines = r.wrap(c.text.story, colW, s);
      for (let k = 0; k < 3; k++) {
        const x = M + k * (colW + gut);
        if (k > 0) r.vrule(x - gut / 2, y + 16, y + STORY - 10, 0.8);
        const chunk = lines.slice(k * per, (k + 1) * per).join('\n');
        if (chunk) r.text(chunk, x, y + 14, colW + 2, { ...s, maxLines: per });
      }
      y += STORY;
    } else {
      // Top: one cameo flanked by the story and a pull-quote; bottom: two cameos.
      const rect = { x: colX(0, 1), y, w: OVAL_W, h: OVAL_H };
      cameo(r, 0, rect, captionText(c, 0));
      const sideW = rect.x - M - 50;
      const kh = r.text(p.sideHeading, M, y, sideW, { family: 'display', weight: 700, size: 24, maxLines: 1 });
      r.hrule(M, M + sideW, y + kh + 2, 1.5);
      textUntil(r, c.text.story, M, y + kh + 12, sideW, y + OVAL_H, { family: 'body', size: 18 });
      const rx = rect.x + OVAL_W + 50;
      // Pull-quote between heavy rules
      r.hrule(rx, rx + sideW, y + 60, 3);
      const quote = /[　-鿿]/.test(c.text.subhead) ? `「${c.text.subhead}」` : `“${c.text.subhead}”`;
      const qh = textUntil(r, quote, rx, y + 76, sideW, y + OVAL_H - 70, { family: 'display', weight: 700, size: 27, color: INK_SOFT, maxLines: 5 });
      r.hrule(rx, rx + sideW, y + 90 + qh, 1);
      r.fleuron(rx + sideW / 2, y + 120 + qh, 9);
      for (let i = 1; i < 3; i++) {
        cameo(r, i, { x: colX(i - 1, 2), y: y + ROW, w: OVAL_W, h: OVAL_H }, captionText(c, i));
      }
      y += ROW * 2;
    }
    imprint(r, c, M, y + 20, CW);
  },
};
