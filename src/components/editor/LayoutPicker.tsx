import { useDeferredValue } from 'react';
import { useI18n } from '../../i18n';
import { compositionSize } from '../../render/compose';
import { TEMPLATES } from '../../render/templates';
import type { BackgroundLayer } from '../../render/landmarks';
import type { Composition, TemplateId } from '../../render/types';
import { CompositionCanvas } from '../ui/CompositionCanvas';

const aspect = (c: Composition, id: TemplateId) => {
  const { w, h } = compositionSize({ ...c, templateId: id });
  return (w / h).toFixed(4);
};

/** Four live thumbnails of the reader's own page in each layout. */
export function LayoutPicker({
  composition,
  onChange,
  backgroundFor,
}: {
  composition: Composition;
  onChange: (id: TemplateId) => void;
  /** Each layout's own background, so the thumbnails show what that layout will print. */
  backgroundFor: (id: TemplateId) => BackgroundLayer | null;
}) {
  const { t } = useI18n();
  // Thumbnails can lag a little behind typing.
  const comp = useDeferredValue(composition);
  return (
    <div role="radiogroup" aria-label={t.editor.layoutHeading} className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
      {TEMPLATES.map((tpl) => {
        const selected = tpl.id === composition.templateId;
        const name = t.layouts[tpl.id].name;
        return (
          <button
            key={tpl.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(tpl.id)}
            className="tile group flex flex-col items-stretch gap-2 p-2 text-left"
          >
            <div className="pointer-events-none flex h-32 items-end justify-center [--th:8rem]">
              <div className="tile-sheet bg-paper-light" style={{ width: `min(100%, calc(var(--th) * ${aspect(comp, tpl.id)}))` }}>
                <CompositionCanvas composition={{ ...comp, templateId: tpl.id, background: backgroundFor(tpl.id) }} maxWidth={180} debounceMs={400} label={name} />
              </div>
            </div>
            <span className="text-[0.8rem] leading-snug font-semibold">{name}</span>
          </button>
        );
      })}
    </div>
  );
}
