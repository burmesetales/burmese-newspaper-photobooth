import type { Template } from './common';
import { captionText, folio, imprint, INK_SOFT, masthead, textInBox } from './common';

/** Classic front page: lead photograph across the page, smaller pictures beneath. */
export const frontPage: Template = {
  id: 'front-page',
  nameEn: 'Front Page',
  nameMy: 'ရှေ့မျက်နှာ',
  blurbEn: 'A commanding lead photograph with the rest in columns below.',
  size: () => ({ w: 1200, h: 1880 }),
  draw(r, c) {
    const M = 60;
    const W = r.W;
    const CW = W - M * 2;
    const n = c.photos.length;
    let y = 40;

    y += folio(r, M, y, CW, c.text.date) + 16;
    y += masthead(r, M, y, CW, c.text.masthead, {
      size: 132,
      ears: ['ဓာတ်ပုံ အထူးထုတ်', `စာမျက်နှာ ၁`],
      earWidth: 190,
    });
    y += 16;

    textInBox(r, c.text.headline, { x: M, y, w: CW, h: 190 }, {
      family: 'display',
      weight: 900,
      size: 64,
      align: 'center',
      lineHeight: 1.45,
      maxLines: 2,
    });
    y += 190;
    textInBox(r, c.text.subhead, { x: M + 60, y, w: CW - 120, h: 50 }, {
      family: 'body',
      size: 25,
      align: 'center',
      color: INK_SOFT,
      maxLines: 1,
    });
    y += 58;
    r.ornament(W / 2, y, CW);
    y += 22;

    // Lead photograph
    const leadH = 590;
    r.photo(0, { x: M, y, w: CW, h: leadH });
    y += leadH + 8;
    r.text(captionText(c, 0), M, y, CW, { family: 'body', size: 20, weight: 600, maxLines: 1 });
    y += 46;
    r.hrule(M, M + CW, y, 1.2);
    y += 22;

    // Lower row — three columns
    const gut = 40;
    const colW = (CW - gut * 2) / 3;
    const ph = 400;
    const top = y;
    const others = n - 1;
    for (let col = 0; col < 3; col++) {
      const x = M + col * (colW + gut);
      if (col > 0) r.vrule(x - gut / 2, top, top + ph + 110, 1);
      if (col < others) {
        const idx = col + 1;
        r.photo(idx, { x, y: top, w: colW, h: ph });
        r.text(captionText(c, idx), x, top + ph + 8, colW, { family: 'body', size: 17, weight: 600, maxLines: 3, lineHeight: 1.65 });
      } else {
        // Story column fills the slot when there are only three photographs.
        r.text('သတင်းထူး', x, top - 4, colW, { family: 'display', weight: 700, size: 26, maxLines: 1 });
        r.hrule(x, x + colW, top + 46, 2);
        const used = r.text(c.text.story, x, top + 60, colW, {
          family: 'body',
          size: 18,
          lineHeight: 1.75,
          maxLines: 12,
        });
        r.fleuron(x + colW / 2, top + 60 + used + 16, 7);
      }
    }
    y = top + ph + 118;
    imprint(r, M, y, CW);
  },
};
