import type { Template } from './common';
import { captionText, folio, imprint, INK_MUTE, INK_SOFT, masthead } from './common';
import type { Rect } from '../types';
import type { Renderer } from '../renderer';

function advert(r: Renderer, b: Rect) {
  r.box(b, 2.5);
  r.box({ x: b.x + 6, y: b.y + 6, w: b.w - 12, h: b.h - 12 }, 0.8);
  const ix = b.x + 24;
  const iw = b.w - 48;
  let y = b.y + Math.max(16, (b.h - 214) / 2);
  r.text('ကြော်ငြာ', ix, y, iw, { family: 'body', size: 14, weight: 600, align: 'center', color: INK_MUTE, maxLines: 1 });
  y += 30;
  y += r.text('ပုံရိပ် ဓာတ်ပုံတိုက်', ix, y, iw, { family: 'display', weight: 900, size: 34, align: 'center', maxLines: 1, lineHeight: 1.5 });
  r.ornament(b.x + b.w / 2, y + 6, iw * 0.7, 5);
  y += 18;
  y += r.text('မင်္ဂလာ ဓာတ်ပုံ · မိသားစု ဓာတ်ပုံ · ကျောင်းသား ဓာတ်ပုံ', ix, y, iw, { family: 'body', size: 17, align: 'center', maxLines: 1 });
  r.text('ယနေ့ပင် လာရောက် ရိုက်ကူးပါ။', ix, y, iw, { family: 'display', weight: 700, size: 20, align: 'center', maxLines: 1 });
}

/** Landscape spread: lead story in the left columns, picture page on the right. */
export const broadsheet: Template = {
  id: 'broadsheet',
  nameEn: 'Broadsheet Spread',
  nameMy: 'သတင်းစာ ဖြန့်ချပ်',
  blurbEn: 'A wide landscape page with the story set in columns beside a picture grid.',
  size: () => ({ w: 1800, h: 1240 }),
  draw(r, c) {
    const M = 56;
    const W = r.W;
    const H = r.H;
    const CW = W - M * 2;
    let y = 36;
    y += folio(r, M, y, CW, c.text.date, 17) + 14;
    y += masthead(r, M, y, CW, c.text.masthead, {
      size: 118,
      ears: ['ယနေ့ ရာသီဥတု\nနေသာမည်', 'ဓာတ်ပုံ အထူးထုတ်\nအမှတ်တရ'],
      earWidth: 250,
    });
    y += 22;
    const bodyTop = y;
    const bodyBottom = H - 76;

    // Left: story columns
    const leftW = 540;
    let ly = bodyTop;
    ly += r.text(c.text.headline, M, ly, leftW, { family: 'display', weight: 900, size: 50, lineHeight: 1.45, maxLines: 3 });
    ly += 6;
    ly += r.text(c.text.subhead, M, ly, leftW, { family: 'body', size: 22, color: INK_SOFT, maxLines: 2 });
    ly += 6;
    r.hrule(M, M + leftW, ly, 1);
    ly += 8;
    r.text('ပုံရိပ် daily သတင်းထောက်', M, ly, leftW, { family: 'body', size: 15, weight: 600, color: INK_MUTE, maxLines: 1 });
    ly += 34;
    const subW = (leftW - 30) / 2;
    const s = { family: 'body' as const, size: 18, lineHeight: 1.75 };
    const storyBottom = bodyBottom - 250 - 24;
    const linesFit = Math.max(1, Math.floor((storyBottom - ly) / r.lineHeight(s)));
    const lines = r.wrap(c.text.story, subW, s);
    const per = Math.min(linesFit, Math.ceil(lines.length / 2));
    // Re-joined with hard breaks so each column keeps exactly the computed lines.
    r.text(lines.slice(0, per).join('\n'), M, ly, subW + 2, { ...s, maxLines: per });
    r.vrule(M + subW + 15, ly, ly + per * r.lineHeight(s), 0.8);
    const second = lines.slice(per, per * 2).join('\n');
    if (second) r.text(second, M + subW + 30, ly, subW + 2, { ...s, maxLines: per });
    const storyEnd = ly + per * r.lineHeight(s);
    r.fleuron(M + leftW / 2, storyEnd + 14, 7);

    // Period classified advertisement fills the foot of the column.
    const adY = Math.max(storyEnd + 44, bodyBottom - 340);
    advert(r, { x: M, y: adY, w: leftW, h: bodyBottom - adY });

    const gx = M + leftW + 26;
    r.vrule(gx, bodyTop, bodyBottom, 1.2);
    r.vrule(gx + 4, bodyTop, bodyBottom, 0.6);

    // Right: picture grid
    const px = gx + 30;
    const pw = M + CW - px;
    const ph = bodyBottom - bodyTop;
    const capH = 40;
    const gap = 26;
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
      r.text(captionText(c, i), rect.x, rect.y + rect.h + 4, rect.w, { family: 'body', size: 17, weight: 600, maxLines: 1 });
    });

    imprint(r, M, H - 58, CW, 15);
  },
};
