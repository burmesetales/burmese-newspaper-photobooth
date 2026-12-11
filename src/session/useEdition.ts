import { useCallback, useState } from 'react';
import type { Lang } from '../i18n';
import { FILTERS, type FilterId } from '../processing/filters';
import {
  ADJUSTMENT_KEYS,
  DEFAULT_BACKGROUND,
  forgetUpload,
  LANG_LANDMARK,
  landmarkSourceId,
  type BackgroundLayer,
  type BackgroundSettings,
} from '../render/landmarks';
import { TEMPLATES } from '../render/templates';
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
  /** Landmark background settings, kept separately for every layout. */
  backgrounds: Record<TemplateId, BackgroundSettings>;
  /** The reader's own background photo (in memory only), if any. */
  upload: string | null;
}

const freshBackgrounds = () =>
  Object.fromEntries(TEMPLATES.map((t) => [t.id, { ...DEFAULT_BACKGROUND }])) as Record<TemplateId, BackgroundSettings>;

/**
 * The background layer for one layout. With no explicit choice the landmark
 * follows the page language, so changing language swaps the picture but keeps
 * the reader's position, crop and appearance settings.
 */
export function backgroundLayer(e: Edition, id: TemplateId = e.templateId): BackgroundLayer | null {
  const s = e.backgrounds[id];
  if (!s.enabled) return null;
  if (s.choice === 'upload' && e.upload) return { sourceId: e.upload, settings: s };
  const landmark = s.choice && s.choice !== 'upload' ? s.choice : LANG_LANDMARK[e.lang];
  return { sourceId: landmarkSourceId(landmark), settings: s };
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
    backgrounds: freshBackgrounds(),
    upload: null,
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

  /** Change the current layout's background settings only. */
  const setBackground = useCallback(
    (patch: Partial<BackgroundSettings>) =>
      setEdition((e) => ({ ...e, backgrounds: { ...e.backgrounds, [e.templateId]: { ...e.backgrounds[e.templateId], ...patch } } })),
    [],
  );
  /** Copy the current layout's background settings to every layout. */
  const applyBackgroundToAll = useCallback(
    () =>
      setEdition((e) => {
        const cur = e.backgrounds[e.templateId];
        return { ...e, backgrounds: Object.fromEntries(TEMPLATES.map((t) => [t.id, { ...cur }])) as Edition['backgrounds'] };
      }),
    [],
  );
  /** Put position, size and appearance back to the defaults (keeps on/off and the landmark). */
  const resetBackground = useCallback(
    () =>
      setEdition((e) => {
        const reset = Object.fromEntries(ADJUSTMENT_KEYS.map((k) => [k, DEFAULT_BACKGROUND[k]]));
        return { ...e, backgrounds: { ...e.backgrounds, [e.templateId]: { ...e.backgrounds[e.templateId], ...reset } } };
      }),
    [],
  );
  /** Use a freshly read upload as the current layout's background. */
  const setUpload = useCallback(
    (id: string) =>
      setEdition((e) => {
        if (e.upload && e.upload !== id) forgetUpload(e.upload);
        return { ...e, upload: id, backgrounds: { ...e.backgrounds, [e.templateId]: { ...e.backgrounds[e.templateId], choice: 'upload', enabled: true } } };
      }),
    [],
  );
  /** Forget the uploaded photo (new session); layouts using it fall back to their language landmark. */
  const clearUpload = useCallback(
    () =>
      setEdition((e) => {
        if (!e.upload) return e;
        forgetUpload(e.upload);
        const backgrounds = Object.fromEntries(
          Object.entries(e.backgrounds).map(([k, v]) => [k, v.choice === 'upload' ? { ...v, choice: null } : v]),
        ) as Edition['backgrounds'];
        return { ...e, upload: null, backgrounds };
      }),
    [],
  );

  return {
    edition,
    setTemplate,
    setPaper,
    setFilter,
    setGrain,
    setText,
    setCaption,
    setPageLang,
    followInterface,
    setBackground,
    applyBackgroundToAll,
    resetBackground,
    setUpload,
    clearUpload,
  };
}

export type EditionApi = ReturnType<typeof useEdition>;
