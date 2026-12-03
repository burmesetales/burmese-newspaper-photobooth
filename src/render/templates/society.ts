import type { Template } from './common';
import { captionText, folio, imprint, INK_SOFT, masthead, textInBox } from './common';
import type { Renderer } from '../renderer';
import type { Rect } from '../types';

const OVAL_W = 400;
const OVAL_H = 500;
const ROW = OVAL_H + 96;
const HEADER = 600;
const STORY = 190;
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
  r.fleuron(rect.x + rect.w / 2, rect.y + rect.h + 22, 6);
  r.text(caption, rect.x - 40, rect.y + rect.h + 34, rect.w + 80, {
    family: 'display',
    weight: 700,
    size: 22,
    align: 'center',
    maxLines: 1,
  });
}

/** Society page: oval cameo portraits, the way studio portraits ran in old weeklies. */
export const society: Template = {
  id: 'society',
  nameEn: 'Society Page',
  nameMy: 'လူမှုရေး စာမျက်နှာ',
  blurbEn: 'Oval cameo portraits with ornamental frames, like a studio society column.',
  size: (n) => ({ w: 1400, h: HEADER + ROW * 2 + (n === 4 ? STORY : 0) + FOOT }),
  draw(r, c) {
    const M = 70;
    const W = r.W;
    const CW = W - M * 2;
    const n = c.photos.length;
    let y = 40;
    y += folio(r, M, y, CW, c.text.date) + 14;
    y += masthead(r, M, y, CW, c.text.masthead, { size: 112 });
    y += 16;

    // Reversed section banner
    r.fillRect({ x: M, y, w: CW, h: 54 }, '#1b1813');
    r.line('လူမှုရေး ကဏ္ဍ  ·  SOCIETY & PORTRAITS', M, y + 9, CW, {
      family: 'display',
      weight: 700,
      size: 22,
      align: 'center',
      color: '#f2ead6',
    });
    y += 72;
    textInBox(r, c.text.headline, { x: M, y, w: CW, h: 110 }, {
      family: 'display',
      weight: 900,
      size: 52,
      align: 'center',
      lineHeight: 1.45,
      maxLines: 1,
    });
    y = HEADER - 30;
    r.ornament(W / 2, y, CW * 0.6);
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
      const s = { family: 'body' as const, size: 17, lineHeight: 1.72 };
      const per = Math.floor((STORY - 30) / r.lineHeight(s));
      const lines = r.wrap(c.text.story, colW, s);
      for (let k = 0; k < 3; k++) {
        const x = M + k * (colW + gut);
        if (k > 0) r.vrule(x - gut / 2, y + 16, y + STORY - 10, 0.8);
        const chunk = lines.slice(k * per, (k + 1) * per).join('\n');
        if (chunk) r.text(chunk, x, y + 16, colW + 2, { ...s, maxLines: per });
      }
      y += STORY;
    } else {
      // Top: one cameo flanked by the story; bottom: two cameos.
      const rect = { x: colX(0, 1), y, w: OVAL_W, h: OVAL_H };
      cameo(r, 0, rect, captionText(c, 0));
      const sideW = rect.x - M - 50;
      const s = { family: 'body' as const, size: 18, lineHeight: 1.75 };
      const per = Math.floor((OVAL_H - 40) / r.lineHeight(s));
      const lines = r.wrap(c.text.story, sideW, s);
      r.text('အမှတ်တရ', M, y, sideW, { family: 'display', weight: 700, size: 24, maxLines: 1 });
      r.hrule(M, M + sideW, y + 44, 1.5);
      r.text(lines.slice(0, per).join('\n'), M, y + 56, sideW + 2, { ...s, maxLines: per });
      const rx = rect.x + OVAL_W + 50;
      // Pull-quote between heavy rules
      r.hrule(rx, rx + sideW, y + 60, 3);
      const qh = r.text(`“${c.text.subhead}”`, rx, y + 80, sideW, { family: 'display', weight: 700, size: 27, color: INK_SOFT, maxLines: 5, lineHeight: 1.6 });
      r.hrule(rx, rx + sideW, y + 96 + qh, 1);
      r.fleuron(rx + sideW / 2, y + 126 + qh, 9);
      for (let i = 1; i < 3; i++) {
        cameo(r, i, { x: colX(i - 1, 2), y: y + ROW, w: OVAL_W, h: OVAL_H }, captionText(c, i));
      }
      y += ROW * 2;
    }
    imprint(r, M, y + 20, CW);
  },
};
