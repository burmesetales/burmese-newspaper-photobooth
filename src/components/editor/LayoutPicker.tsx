import { useDeferredValue } from 'react';
import { TEMPLATES } from '../../render/templates';
import { compositionSize } from '../../render/compose';
import type { Composition, TemplateId } from '../../render/types';
import { CompositionCanvas } from '../ui/CompositionCanvas';
import { Section } from './Section';

const aspect = (c: Composition, id: TemplateId) => {
  const { w, h } = compositionSize({ ...c, templateId: id });
  return (w / h).toFixed(4);
};

export function LayoutPicker({ composition, onChange }: { composition: Composition; onChange: (id: TemplateId) => void }) {
  // Thumbnails can lag a little behind typing.
  const comp = useDeferredValue(composition);
  return (
    <Section id="layout-h" titleMy="စာမျက်နှာ ပုံစံ" titleEn="Layout">
      <div role="radiogroup" aria-labelledby="layout-h" className="grid grid-cols-4 items-end gap-2 [--th:7rem] sm:[--th:8rem]">
        {TEMPLATES.map((t) => {
          const selected = t.id === composition.templateId;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(t.id)}
              className={`group flex flex-col items-stretch gap-1 p-1 text-left ${selected ? 'bg-ink text-paper' : 'hover:bg-ink/5'}`}
            >
              <div className="pointer-events-none flex h-28 items-end justify-center sm:h-32">
                <div
                  className="border border-ink/40 bg-paper-light"
                  style={{ width: `min(100%, calc(var(--th) * ${aspect(comp, t.id)}))` }}
                >
                  <CompositionCanvas composition={{ ...comp, templateId: t.id }} maxWidth={160} debounceMs={400} label={`${t.nameEn} layout thumbnail`} />
                </div>
              </div>
              <span className="my truncate text-[0.72rem] leading-snug font-semibold">{t.nameMy}</span>
              <span className="truncate font-latin text-[0.68rem] leading-none opacity-80">{t.nameEn}</span>
            </button>
          );
        })}
      </div>
    </Section>
  );
}
