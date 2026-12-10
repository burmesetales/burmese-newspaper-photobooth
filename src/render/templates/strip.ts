import type { Template } from './common';
import { captionText, imprint, INK_SOFT, masthead, textInBox } from './common';

const TOP = 36;
const HEADER = 256;
const PER_PHOTO = 486;
const FOOTER = 252;

/** The photobooth strip, set as a single newspaper column. */
export const strip: Template = {
  id: 'strip',
  size: (n) => ({ w: 640, h: TOP + HEADER + n * PER_PHOTO + FOOTER }),
  draw(r, c) {
    const M = 36;
    const W = r.W;
    const CW = W - M * 2;
    let y = TOP;
    y += masthead(r, c, M, y, CW, { size: 76, tagSize: 12 });
    y += 6;
    r.line(c.text.date, M, y, CW, { family: 'body', size: 17, align: 'center', color: INK_SOFT });
    y = TOP + HEADER - 12;
    r.hrule(M, M + CW, y, 1);
    y = TOP + HEADER;

    const ph = 420;
    c.photos.forEach((_, i) => {
      r.photo(i, { x: M, y, w: CW, h: ph });
      textInBox(r, captionText(c, i), { x: M, y: y + ph + 4, w: CW, h: PER_PHOTO - ph - 14 }, { family: 'body', size: 18, weight: 600, align: 'center', maxLines: 1 }, 0.8);
      y += PER_PHOTO;
    });

    r.ornament(W / 2, y + 4, CW * 0.8, 6);
    y += 20;
    textInBox(r, c.text.headline, { x: M, y, w: CW, h: 132 }, { family: 'display', weight: 900, size: 34, align: 'center', maxLines: 3 }, 0.75);
    y += 140;
    imprint(r, c, M, y, CW, 11, 2);
  },
};
