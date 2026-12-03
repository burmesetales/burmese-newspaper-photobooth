import { useMemo } from 'react';
import { defaultEditionText, DEFAULT_PAPER } from '../../session/edition';
import { specimenPhotos } from '../../render/specimens';
import { TEMPLATES } from '../../render/templates';
import { compositionSize } from '../../render/compose';
import type { Composition } from '../../render/types';
import { CompositionCanvas } from '../ui/CompositionCanvas';

const aspect = (c: Composition) => {
  const { w, h } = compositionSize(c);
  return (w / h).toFixed(4);
};

/** Gallery of the real templates, rendered live by the canvas engine with specimen portraits. */
export function LayoutShowcase() {
  const comps = useMemo(() => {
    const photos = specimenPhotos();
    const text = defaultEditionText();
    return TEMPLATES.map<Composition>((t, i) => ({
      templateId: t.id,
      photos: t.id === 'strip' || t.id === 'society' ? photos.slice(0, i % 2 ? 4 : 3) : photos.slice(0, i === 0 ? 3 : 4),
      text,
      treatment: { tone: i === 2 ? 'sepia' : 'bw', grain: 0.3, halftone: i === 0 || i === 3 },
      paper: i % 2 ? 'aged' : DEFAULT_PAPER,
    }));
  }, []);

  return (
    <section aria-labelledby="layouts-heading" className="py-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="layouts-heading" className="font-display text-2xl font-bold sm:text-3xl">
          စာမျက်နှာ ပုံစံများ
        </h2>
        <p className="kicker text-ink-mute">Four layouts · three or four portraits each</p>
      </div>
      <div className="rule-thick mt-2 mb-6" />
      <ul className="grid grid-cols-2 items-start gap-x-5 gap-y-8 lg:grid-cols-4 lg:gap-x-8">
        {TEMPLATES.map((t, i) => (
          <li key={t.id} className="sheet-in flex flex-col [--frame-h:18rem] sm:[--frame-h:24rem]">
            <div className="flex h-72 items-end justify-center sm:h-96">
              <div className="sheet-shadow bg-paper-light" style={{ width: `min(100%, calc(var(--frame-h) * ${aspect(comps[i])}))` }}>
              <CompositionCanvas
                composition={comps[i]}
                maxWidth={520}
                label={`Specimen of the ${t.nameEn} layout`}
              />
              </div>
            </div>
            <div className="mt-3 border-t border-ink pt-2">
              <p className="my font-display text-lg font-bold leading-snug">{t.nameMy}</p>
              <p className="smallcaps text-sm">{t.nameEn}</p>
              <p className="mt-1 font-latin text-sm leading-snug text-ink-soft">{t.blurbEn}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-6 font-latin text-xs italic text-ink-mute">
        Specimens shown with illustrated stand-ins. Your edition is set with your own photographs.
      </p>
    </section>
  );
}
