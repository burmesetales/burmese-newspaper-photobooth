import { useMemo } from 'react';
import { useI18n } from '../../i18n';
import { compositionSize } from '../../render/compose';
import { specimenPhotos } from '../../render/specimens';
import { TEMPLATES } from '../../render/templates';
import type { Composition } from '../../render/types';
import type { FilterId } from '../../processing/filters';
import { DEFAULT_PAPER, defaultEditionText } from '../../session/edition';
import { CompositionCanvas } from '../ui/CompositionCanvas';

const aspect = (c: Composition) => {
  const { w, h } = compositionSize(c);
  return (w / h).toFixed(4);
};

const SHOWCASE_FILTERS: FilterId[] = ['newspaper', 'bw', 'sepia', 'vintage-newspaper'];

/** Gallery of the real templates, rendered live by the canvas engine with specimen portraits, in the reader's language. */
export function LayoutShowcase() {
  const { t, lang } = useI18n();
  const comps = useMemo(() => {
    const photos = specimenPhotos();
    const text = defaultEditionText(lang);
    return TEMPLATES.map<Composition>((tpl, i) => ({
      templateId: tpl.id,
      photos: tpl.id === 'strip' || tpl.id === 'society' ? photos.slice(0, i % 2 ? 4 : 3) : photos.slice(0, i === 0 ? 3 : 4),
      text,
      treatment: { filter: SHOWCASE_FILTERS[i], grain: 0.3 },
      paper: i % 2 ? 'aged' : DEFAULT_PAPER,
      lang,
    }));
  }, [lang]);

  return (
    <section id="layouts" aria-labelledby="layouts-heading" className="scroll-mt-20 py-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="layouts-heading" className="font-display text-2xl font-bold sm:text-3xl">
          {t.landing.layoutsHeading}
        </h2>
        <p className="text-sm text-ink-mute">{t.landing.layoutsSub}</p>
      </div>
      <div className="rule-thick mt-2 mb-6" />
      <ul className="grid grid-cols-2 items-start gap-x-5 gap-y-8 lg:grid-cols-4 lg:gap-x-8">
        {TEMPLATES.map((tpl, i) => {
          const name = t.layouts[tpl.id].name;
          return (
            <li key={tpl.id} className="sheet-in flex flex-col [--frame-h:18rem] sm:[--frame-h:24rem]">
              <div className="flex h-72 items-end justify-center sm:h-96">
                <div className="sheet-shadow sheet-lift bg-paper-light" style={{ width: `min(100%, calc(var(--frame-h) * ${aspect(comps[i])}))` }}>
                  <CompositionCanvas composition={comps[i]} maxWidth={520} label={t.landing.specimenAlt(name)} />
                </div>
              </div>
              <div className="mt-3 border-t border-ink pt-2">
                <p className="font-display text-lg leading-snug font-bold">{name}</p>
                <p className="mt-1 text-sm leading-snug text-ink-soft">{t.layouts[tpl.id].blurb}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-xs text-ink-mute italic">{t.landing.specimenNote}</p>
    </section>
  );
}
