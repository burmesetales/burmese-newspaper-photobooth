import { useCallback, useState } from 'react';
import type { EditionText, PaperStock, TemplateId, Treatment } from '../render/types';
import { DEFAULT_PAPER, DEFAULT_TEMPLATE, DEFAULT_TREATMENT, defaultEditionText } from './edition';

export interface Edition {
  templateId: TemplateId;
  text: EditionText;
  treatment: Treatment;
  paper: PaperStock;
}

/** Editor choices (layout, copy, print treatment). Kept separate from the photos themselves. */
export function useEdition() {
  const [edition, setEdition] = useState<Edition>(() => ({
    templateId: DEFAULT_TEMPLATE,
    text: defaultEditionText(),
    treatment: DEFAULT_TREATMENT,
    paper: DEFAULT_PAPER,
  }));

  const setTemplate = useCallback((templateId: TemplateId) => setEdition((e) => ({ ...e, templateId })), []);
  const setPaper = useCallback((paper: PaperStock) => setEdition((e) => ({ ...e, paper })), []);
  const setTreatment = useCallback(
    (patch: Partial<Treatment>) => setEdition((e) => ({ ...e, treatment: { ...e.treatment, ...patch } })),
    [],
  );
  const setText = useCallback(
    (patch: Partial<EditionText>) => setEdition((e) => ({ ...e, text: { ...e.text, ...patch } })),
    [],
  );
  const setCaption = useCallback(
    (i: number, value: string) =>
      setEdition((e) => {
        const captions = e.text.captions.slice();
        captions[i] = value;
        return { ...e, text: { ...e.text, captions } };
      }),
    [],
  );
  return { edition, setTemplate, setPaper, setTreatment, setText, setCaption };
}

export type EditionApi = ReturnType<typeof useEdition>;
