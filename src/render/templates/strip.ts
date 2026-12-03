import type { Template } from './common';
import { captionText, imprint, INK_SOFT, masthead, textInBox } from './common';

const TOP = 36;
const HEADER = 250;
const PER_PHOTO = 486;
const FOOTER = 236;

/** The photobooth strip, set as a single newspaper column. */
export const strip: Template = {
  id: 'strip',
  nameEn: 'Booth Strip',
  nameMy: 'ဓာတ်ပုံတန်း',
  blurbEn: 'One narrow column of frames — the classic booth strip in newsprint.',
  size: (n) => ({ w: 640, h: TOP + HEADER + n * PER_PHOTO + FOOTER }),
  draw(r, c) {
    const M = 36;
    const W = r.W;
    const CW = W - M * 2;
    let y = TOP;
    y += masthead(r, M, y, CW, c.text.masthead, { size: 76, tagSize: 12 });
    y += 10;
    r.line(c.text.date, M, y, CW, { family: 'body', size: 17, align: 'center', color: INK_SOFT });
    y += 38;
    r.hrule(M, M + CW, y, 1);
    y = TOP + HEADER;

    const ph = 426;
    c.photos.forEach((_, i) => {
      r.photo(i, { x: M, y, w: CW, h: ph });
      r.text(captionText(c, i), M, y + ph + 6, CW, { family: 'body', size: 18, weight: 600, align: 'center', maxLines: 1 });
      y += PER_PHOTO;
    });

    r.ornament(W / 2, y + 4, CW * 0.8, 6);
    y += 22;
    textInBox(r, c.text.headline, { x: M, y, w: CW, h: 118 }, {
      family: 'display',
      weight: 900,
      size: 34,
      align: 'center',
      lineHeight: 1.5,
      maxLines: 2,
    });
    y += 128;
    imprint(r, M, y, CW, 9);
  },
};
