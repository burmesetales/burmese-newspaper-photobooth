import type { Lang } from '../i18n';
import { PAGE } from '../i18n/page';
import { PUBLICATION } from '../lib/publication';
import type { EditionText, PaperStock, TemplateId, Treatment } from '../render/types';

/** Default page copy in a page language (used until the reader writes their own). */
export function defaultEditionText(lang: Lang, date = new Date()): EditionText {
  const d = PAGE[lang].defaults;
  return {
    masthead: PUBLICATION.nameMy,
    headline: d.headline,
    subhead: d.subhead,
    story: d.story,
    date: PAGE[lang].formatDate(date),
    captions: [...d.captions],
  };
}

export const DEFAULT_TREATMENT: Treatment = { filter: 'bw', grain: 0.28 };
export const DEFAULT_PAPER: PaperStock = 'ivory';
export const DEFAULT_TEMPLATE: TemplateId = 'front-page';
