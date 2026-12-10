import { useCallback, useState } from 'react';
import type { Lang } from '../i18n';
import { FILTERS, type FilterId } from '../processing/filters';
import type { EditionText, PaperStock, TemplateId, Treatment } from '../render/types';
import { DEFAULT_PAPER, DEFAULT_TEMPLATE, DEFAULT_TREATMENT, defaultEditionText } from './edition';

export interface Edition {
  templateId: TemplateId;
  text: EditionText;
  treatment: Treatment;
  paper: PaperStock;
  /** Language of the printed page furniture. */
  lang: Lang;
  /**
   * True until the reader edits any text or picks a page language. While
   * pristine, the page follows the interface language; afterwards nothing
   * the reader wrote is ever replaced or translated.
   */
  pristine: boolean;
}

/** Swap default copy for `lang`, keeping any field the reader has changed. */
function relocalise(text: EditionText, from: Lang, to: Lang): EditionText {
  const a = defaultEditionText(from);
  const b = defaultEditionText(to);
  const keep = <K extends keyof EditionText>(k: K) => (text[k] === a[k] ? b[k] : text[k]);
  return {
    masthead: keep('masthead'),
    headline: keep('headline'),
    subhead: keep('subhead'),
    story: keep('story'),
    date: keep('date'),
    captions: text.captions.map((c, i) => (c === a.captions[i] ? b.captions[i] : c)),
  };
}

/** Editor choices (layout, copy, filter, paper, page language). Kept separate from the photos themselves. */
export function useEdition(initialLang: Lang) {
  const [edition, setEdition] = useState<Edition>(() => ({
    templateId: DEFAULT_TEMPLATE,
    text: defaultEditionText(initialLang),
    treatment: DEFAULT_TREATMENT,
    paper: DEFAULT_PAPER,
    lang: initialLang,
    pristine: true,
  }));

  const setTemplate = useCallback((templateId: TemplateId) => setEdition((e) => ({ ...e, templateId })), []);
  const setPaper = useCallback((paper: PaperStock) => setEdition((e) => ({ ...e, paper })), []);
  /** Choosing a filter loads its suggested grain; the slider adjusts from there. */
  const setFilter = useCallback(
    (filter: FilterId) => setEdition((e) => ({ ...e, treatment: { filter, grain: FILTERS[filter].grain } })),
    [],
  );
  const setGrain = useCallback(
    (grain: number) => setEdition((e) => ({ ...e, treatment: { ...e.treatment, grain } })),
    [],
  );
  const setText = useCallback(
    (patch: Partial<EditionText>) => setEdition((e) => ({ ...e, pristine: false, text: { ...e.text, ...patch } })),
    [],
  );
  const setCaption = useCallback(
    (i: number, value: string) =>
      setEdition((e) => {
        const captions = e.text.captions.slice();
        captions[i] = value;
        return { ...e, pristine: false, text: { ...e.text, captions } };
      }),
    [],
  );
  const setPageLang = useCallback(
    (lang: Lang) => setEdition((e) => ({ ...e, lang, pristine: false, text: relocalise(e.text, e.lang, lang) })),
    [],
  );
  /** Called when the interface language changes. */
  const followInterface = useCallback(
    (lang: Lang) =>
      setEdition((e) => (e.pristine && e.lang !== lang ? { ...e, lang, text: relocalise(e.text, e.lang, lang) } : e)),
    [],
  );
  return { edition, setTemplate, setPaper, setFilter, setGrain, setText, setCaption, setPageLang, followInterface };
}

export type EditionApi = ReturnType<typeof useEdition>;
