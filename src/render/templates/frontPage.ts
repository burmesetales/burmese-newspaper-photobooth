import type { Template } from './common';
import { captionText, folio, imprint, INK_SOFT, masthead, page, textInBox, textUntil } from './common';

/** Classic front page: lead photograph across the page, smaller pictures beneath. */
export const frontPage: Template = {
  id: 'front-page',
  size: () => ({ w: 1200, h: 1880 }),
  draw(r, c) {
    const p = page(c);
    const M = 60;
    const W = r.W;
    const CW = W - M * 2;
    const n = c.photos.length;
    let y = 40;

    y += folio(r, c, M, y, CW) + 16;
    y += masthead(r, c, M, y, CW, { size: 132, ears: [p.earSpecial, p.earPhrase], earWidth: 190 });
    y += 14;

    // Headline: up to two lines, fitted to its band; deck beneath.
    textInBox(r, c.text.headline, { x: M, y, w: CW, h: 184 }, { family: 'display', weight: 900, size: 64, align: 'center', maxLines: 2 });
    y += 188;
    textInBox(r, c.text.subhead, { x: M + 60, y, w: CW - 120, h: 52 }, { family: 'body', size: 25, align: 'center', color: INK_SOFT, maxLines: 1 }, 0.8);
    y += 62;
    r.ornament(W / 2, y, CW);
    y += 20;

    // Lead photograph
    const leadH = 586;
    r.photo(0, { x: M, y, w: CW, h: leadH });
    y += leadH + 6;
    r.text(captionText(c, 0), M, y, CW, { family: 'body', size: 20, weight: 600, maxLines: 1 });
    y += 44;
    r.hrule(M, M + CW, y, 1.2);
    y += 22;

    // Lower row — three columns
    const gut = 40;
    const colW = (CW - gut * 2) / 3;
    const top = y;
    const bottom = r.H - 62;
    // Photos fill the column, leaving room for a three-line caption.
    const ph = bottom - top - 120;
    const others = n - 1;
    for (let col = 0; col < 3; col++) {
      const x = M + col * (colW + gut);
      if (col > 0) r.vrule(x - gut / 2, top, bottom - 14, 1);
      if (col < others) {
        const idx = col + 1;
        r.photo(idx, { x, y: top, w: colW, h: ph });
        textUntil(r, captionText(c, idx), x, top + ph + 6, colW, bottom - 16, { family: 'body', size: 17, weight: 600, maxLines: 3 });
      } else {
        // Story column fills the slot when there are only three photographs.
        const kh = r.text(p.storyKicker, x, top - 6, colW, { family: 'display', weight: 700, size: 26, maxLines: 1 });
        r.hrule(x, x + colW, top - 6 + kh + 2, 2);
        const sy = top + kh + 8;
        const used = textUntil(r, c.text.story, x, sy, colW, bottom - 40, { family: 'body', size: 18 });
        r.fleuron(x + colW / 2, sy + used + 16, 7);
      }
    }
    imprint(r, c, M, bottom, CW);
  },
};
