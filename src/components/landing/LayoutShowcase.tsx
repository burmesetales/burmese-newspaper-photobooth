import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { compositionSize } from '../../render/compose';
import { specimenPhotos } from '../../render/specimens';
import { TEMPLATES } from '../../render/templates';
import type { Composition, TemplateId } from '../../render/types';
import type { FilterId } from '../../processing/filters';
import { DEFAULT_PAPER, defaultEditionText } from '../../session/edition';
import { CompositionCanvas } from '../ui/CompositionCanvas';

const ratio = (c: Composition) => {
  const { w, h } = compositionSize(c);
  return w / h;
};

const SHOWCASE_FILTERS: FilterId[] = ['newspaper', 'bw', 'sepia', 'vintage-newspaper'];

interface Props {
  selected: TemplateId;
  onSelect: (id: TemplateId) => void;
  onStart: () => void;
}

/**
 * Gallery of the real templates, rendered live by the canvas engine with
 * specimen portraits, in the reader's language. The specimens double as a
 * radio group: the chosen layout is the one the reader's page starts with.
 */
export function LayoutShowcase({ selected, onSelect, onStart }: Props) {
  const { t, lang } = useI18n();
  const [preview, setPreview] = useState<number | null>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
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

  // Radio-group keys: arrows move the choice and the focus together.
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (i + d + TEMPLATES.length) % TEMPLATES.length;
    onSelect(TEMPLATES[next].id);
    cards.current[next]?.focus();
  };

  const selectedName = t.layouts[selected].name;

  return (
    <section id="layouts" aria-labelledby="layouts-heading" className="scroll-mt-20 py-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="layouts-heading" className="font-display text-2xl font-bold sm:text-3xl">
          {t.landing.layoutsHeading}
        </h2>
        <p className="text-sm text-ink-mute">{t.landing.layoutsSub}</p>
      </div>
      <div className="rule-thick mt-2 mb-6" />
      <ul role="radiogroup" aria-labelledby="layouts-heading" className="grid grid-cols-2 items-start gap-x-5 gap-y-8 lg:grid-cols-4 lg:gap-x-8">
        {TEMPLATES.map((tpl, i) => {
          const name = t.layouts[tpl.id].name;
          const isSel = tpl.id === selected;
          return (
            <li key={tpl.id} role="none" className="sheet-in flex flex-col [--frame-h:18rem] sm:[--frame-h:24rem]">
              <button
                ref={(el) => {
                  cards.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={isSel}
                tabIndex={isSel ? 0 : -1}
                aria-labelledby={`spec-${tpl.id}-name`}
                aria-describedby={`spec-${tpl.id}-blurb`}
                onClick={() => onSelect(tpl.id)}
                onKeyDown={(e) => onKey(e, i)}
                className="specimen flex flex-col text-left"
              >
                <span className="flex h-72 w-full items-end justify-center sm:h-96">
                  <span
                    className="specimen-sheet sheet-shadow sheet-lift block bg-paper-light"
                    style={{ width: `min(100%, calc(var(--frame-h) * ${ratio(comps[i]).toFixed(4)}))` }}
                  >
                    <CompositionCanvas composition={comps[i]} maxWidth={520} label={t.landing.specimenAlt(name)} deferFirstDraw />
                  </span>
                </span>
                <span className="specimen-caption mt-3 block w-full border-t border-ink pt-2">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <span id={`spec-${tpl.id}-name`} className="font-display text-lg leading-snug font-bold">
                      {name}
                    </span>
                    {isSel && (
                      <span className="kicker inline-flex items-center gap-1 text-ink">
                        <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
                          <path d="M2 6.5 5 9.5 10 3" fill="none" stroke="currentColor" strokeWidth="1.8" />
                        </svg>
                        {t.landing.layoutSelected}
                      </span>
                    )}
                  </span>
                  <span id={`spec-${tpl.id}-blurb`} className="mt-1 block text-sm leading-snug text-ink-soft">
                    {t.layouts[tpl.id].blurb}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPreview(i)}
                aria-label={t.landing.layoutPreviewN(name)}
                aria-haspopup="dialog"
                className="ui-btn ui-btn-ghost mt-1 h-9 self-start px-2 text-[0.8rem]"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                  <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M10.4 10.4 14 14M7 5v4M5 7h4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
                {t.landing.layoutPreview}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-7 flex flex-col items-start gap-3 border-t border-ink/30 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p aria-live="polite" className="max-w-[40rem] text-sm leading-normal text-ink-soft">
          {t.landing.layoutChosen(selectedName)}
        </p>
        <button type="button" onClick={onStart} className="ui-btn ui-btn-primary min-h-10 shrink-0 px-5">
          {t.landing.navOpen} <span aria-hidden="true">→</span>
        </button>
      </div>
      <p className="mt-4 text-xs text-ink-mute italic">{t.landing.specimenNote}</p>

      <LayoutPreview
        index={preview}
        comps={comps}
        selected={selected}
        onIndex={setPreview}
        onUse={(id) => {
          onSelect(id);
          setPreview(null);
        }}
        onClose={() => {
          const i = preview;
          setPreview(null);
          // Return focus to the card that was being previewed.
          if (i !== null) requestAnimationFrame(() => cards.current[i]?.focus());
        }}
      />
    </section>
  );
}

/** A larger proof of one specimen, with stepping between layouts. */
function LayoutPreview({
  index,
  comps,
  selected,
  onIndex,
  onUse,
  onClose,
}: {
  index: number | null;
  comps: Composition[];
  selected: TemplateId;
  onIndex: (i: number) => void;
  onUse: (id: TemplateId) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const open = index !== null;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const n = TEMPLATES.length;
  const step = (d: number) => index !== null && onIndex((index + d + n) % n);
  const tpl = index !== null ? TEMPLATES[index] : null;
  const isSel = tpl?.id === selected;

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
      }}
      aria-labelledby="layout-preview-title"
      className="sheet-dialog m-auto h-[min(100dvh,58rem)] max-h-dvh w-[min(100vw,64rem)] max-w-full bg-paper p-0 text-ink sm:h-[min(94dvh,58rem)] sm:w-[min(94vw,64rem)]"
    >
      {tpl && index !== null && (
        <div className="flex h-full flex-col">
          <header className="flex items-start justify-between gap-3 border-b border-ink/20 px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <p className="kicker text-ink-mute">{t.landing.layoutPreviewKicker}</p>
              <h2 id="layout-preview-title" className="font-display text-xl leading-snug font-black">
                {t.layouts[tpl.id].name}
              </h2>
              <p className="mt-0.5 text-sm leading-snug text-ink-soft">{t.layouts[tpl.id].blurb}</p>
            </div>
            <button type="button" className="ui-btn ui-btn-quiet h-9 shrink-0 px-3" onClick={onClose} aria-label={t.exportDialog.close}>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M2 2l10 10M12 2 2 12" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              <span className="text-sm">{t.exportDialog.close}</span>
            </button>
          </header>

          <div className="min-h-0 flex-1 bg-paper-deep/50 p-4 sm:p-6">
            <div className="flex h-full w-full items-center justify-center" style={{ containerType: 'size' }}>
              <div
                key={tpl.id}
                className="sheet-shadow develop-sheet bg-paper-light"
                style={{ width: `min(100cqw, calc(100cqh * ${ratio(comps[index]).toFixed(4)}))` }}
              >
                <CompositionCanvas composition={comps[index]} maxWidth={1000} label={t.landing.specimenAlt(t.layouts[tpl.id].name)} />
              </div>
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/20 px-4 py-3 sm:px-5">
            <div className="flex gap-1">
              <button type="button" className="ui-btn ui-btn-outline h-10 w-10" onClick={() => step(-1)} aria-label={t.landing.layoutPrev} title={t.landing.layoutPrev}>
                <span aria-hidden="true">←</span>
              </button>
              <button type="button" className="ui-btn ui-btn-outline h-10 w-10" onClick={() => step(1)} aria-label={t.landing.layoutNext} title={t.landing.layoutNext}>
                <span aria-hidden="true">→</span>
              </button>
            </div>
            {isSel ? (
              <p className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold">
                <svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2 6.5 5 9.5 10 3" fill="none" stroke="currentColor" strokeWidth="1.8" />
                </svg>
                {t.landing.layoutInUse}
              </p>
            ) : (
              <button type="button" className="ui-btn ui-btn-primary min-h-10 px-5" onClick={() => onUse(tpl.id)}>
                {t.landing.layoutUse}
              </button>
            )}
          </footer>
        </div>
      )}
    </dialog>
  );
}
