import { useId, useMemo, useRef, useState } from 'react';
import { LANGS, useI18n } from '../../i18n';
import { compositionSize } from '../../render/compose';
import type { Composition, PaperStock } from '../../render/types';
import { placement, sourceSize } from '../../render/landmarks';
import { backgroundLayer, type EditionApi } from '../../session/useEdition';
import type { Shot } from '../../session/types';
import { AppHeader } from '../ui/AppHeader';
import { Segmented } from '../ui/Controls';
import { CompositionCanvas } from '../ui/CompositionCanvas';
import { BackgroundPanel } from './BackgroundPanel';
import { ExportDialog } from './ExportDialog';
import { FilterPicker } from './FilterPicker';
import { LayoutPicker } from './LayoutPicker';
import { Section } from './Section';
import { TextFields } from './TextFields';

interface Props {
  photos: Shot[];
  editionApi: EditionApi;
  onHome: () => void;
  onBackToBooth: () => void;
  onNewSession: () => void;
  onPrivacy: () => void;
  onTerms: () => void;
}

type Tab = 'layout' | 'filter' | 'words' | 'background';
const TABS: Tab[] = ['layout', 'filter', 'background', 'words'];
const PAPERS: PaperStock[] = ['ivory', 'aged'];
const PAPER_SWATCH: Record<PaperStock, string> = { ivory: '#f2ead6', aged: '#e3cfa3' };

export function Editor({ photos, editionApi, onHome, onBackToBooth, onNewSession, onPrivacy, onTerms }: Props) {
  const { t } = useI18n();
  const { edition, setTemplate, setPaper, setFilter, setGrain, setText, setCaption, setPageLang } = editionApi;
  const [exporting, setExporting] = useState(false);
  const [tab, setTab] = useState<Tab>('layout');
  const tabsId = useId();

  const composition = useMemo<Composition>(
    () => ({
      templateId: edition.templateId,
      text: edition.text,
      treatment: edition.treatment,
      paper: edition.paper,
      lang: edition.lang,
      photos,
      background: backgroundLayer(edition),
    }),
    [edition, photos],
  );
  const bg = composition.background;

  // Drag the background on the proof (Landmark tab only): pointer movement in
  // CSS pixels becomes a change of pan, via the same placement the renderer uses.
  const drag = useRef<{ px: number; py: number; x: number; y: number; scale: number; spanX: number; spanY: number } | null>(null);
  const canDrag = tab === 'background' && !!bg;
  const onPointerDown = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (!canDrag || !bg) return;
    const size = sourceSize(bg.sourceId);
    if (!size) return;
    const pl = placement(w, h, size.width, size.height, bg.settings);
    const rect = ev.currentTarget.getBoundingClientRect();
    drag.current = { px: ev.clientX, py: ev.clientY, x: bg.settings.x, y: bg.settings.y, scale: w / rect.width, spanX: w - pl.w, spanY: h - pl.h };
    try {
      ev.currentTarget.setPointerCapture(ev.pointerId);
    } catch {
      // The pointer is already gone (e.g. cancelled); dragging still works while it's over the page.
    }
  };
  const onPointerMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = (ev.clientX - d.px) * d.scale;
    const dy = (ev.clientY - d.py) * d.scale;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    editionApi.setBackground({
      x: Math.abs(d.spanX) > 1 ? clamp(d.x + dx / d.spanX) : d.x,
      y: Math.abs(d.spanY) > 1 ? clamp(d.y + dy / d.spanY) : d.y,
    });
  };
  const endDrag = () => {
    drag.current = null;
  };
  const { w, h } = compositionSize(composition);
  const landscape = w > h;
  const layoutName = t.layouts[edition.templateId].name;
  const tabLabel: Record<Tab, string> = {
    layout: t.editor.tabLayout,
    filter: t.editor.tabFilter,
    words: t.editor.tabWords,
    background: t.editor.tabBackground,
  };

  const onTabKey = (e: React.KeyboardEvent) => {
    const i = TABS.indexOf(tab);
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = TABS[(i + d + TABS.length) % TABS.length];
    setTab(next);
    requestAnimationFrame(() => document.getElementById(`${tabsId}-${next}`)?.focus());
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader onHome={onHome} step="compose">
        <button type="button" onClick={onBackToBooth} className="ui-btn ui-btn-quiet hidden h-9 px-3 sm:inline-flex">
          <span aria-hidden="true">←</span> {t.editor.backToBooth}
        </button>
        <button type="button" onClick={() => setExporting(true)} className="ui-btn ui-btn-primary h-9 px-4">
          {t.editor.export}
        </button>
      </AppHeader>

      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-6 p-3 sm:p-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10">
        {/* The page itself is the focus */}
        <section aria-label={t.editor.previewRegion} className="flex flex-col items-center lg:sticky lg:top-24 lg:self-start">
          <div
            className={`sheet-shadow w-full bg-paper-light ${canDrag ? 'cursor-grab touch-none active:cursor-grabbing' : ''}`}
            style={{ maxWidth: landscape ? '100%' : `min(100%, calc((100dvh - 10rem) * ${w / h}))` }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            title={canDrag ? t.editor.bgDragRegion : undefined}
          >
            <CompositionCanvas
              composition={composition}
              maxWidth={1100}
              transitionKey={`${edition.templateId}|${edition.treatment.filter}|${edition.paper}|${edition.lang}|${bg?.sourceId ?? ''}|${bg?.settings.treatment ?? ''}`}
              label={`${t.editor.previewLabel(layoutName, photos.length)}. ${t.editor.headline}: ${edition.text.headline}. ${t.editor.filterOn(t.filters[edition.treatment.filter])}`}
            />
          </div>
          <p className="mt-3 text-center text-xs text-ink-mute">{t.editor.proofNote}</p>
        </section>

        {/* Inspector */}
        <div className="flex min-w-0 flex-col">
          <h2 className="sr-only">{t.editor.inspector}</h2>
          <div
            role="tablist"
            aria-label={t.editor.inspector}
            onKeyDown={onTabKey}
            className="tabs sticky top-14 z-20 sm:top-16"
            style={{ ['--i' as string]: TABS.indexOf(tab), ['--n' as string]: TABS.length }}
          >
            <span aria-hidden="true" className="tabs-thumb" />
            {TABS.map((k) => (
              <button
                key={k}
                id={`${tabsId}-${k}`}
                type="button"
                role="tab"
                aria-selected={tab === k}
                aria-controls={`${tabsId}-panel`}
                tabIndex={tab === k ? 0 : -1}
                onClick={() => setTab(k)}
                className="tab relative z-10"
              >
                {tabLabel[k]}
              </button>
            ))}
          </div>

          <div id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-${tab}`} key={tab} className="panel-in divide-y divide-ink/15">
            {tab === 'layout' && (
              <>
                <Section id="sec-layout" title={t.editor.layoutHeading}>
                  <LayoutPicker composition={composition} onChange={setTemplate} backgroundFor={(id) => backgroundLayer(edition, id)} />
                </Section>
                <Section id="sec-paper" title={t.editor.paperHeading}>
                  <Segmented<PaperStock>
                    label={t.editor.paperHeading}
                    value={edition.paper}
                    onChange={setPaper}
                    options={PAPERS.map((p) => ({
                      value: p,
                      label: (
                        <span className="inline-flex items-center gap-2">
                          <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full border border-ink/30" style={{ background: PAPER_SWATCH[p] }} />
                          {t.editor.paper[p]}
                        </span>
                      ),
                    }))}
                  />
                </Section>
                <Section id="sec-lang" title={t.editor.pageLang}>
                  <Segmented
                    label={t.editor.pageLang}
                    value={edition.lang}
                    onChange={setPageLang}
                    size="sm"
                    options={LANGS.map((l) => ({ value: l.code, label: l.endonym, lang: l.code }))}
                  />
                  <p className="ui-hint mt-2">{t.editor.pageLangHint}</p>
                </Section>
              </>
            )}
            {tab === 'filter' && (
              <Section id="sec-filter" title={t.editor.filterHeading} aside={<span className="text-[0.8rem] text-ink-mute">{t.filters[edition.treatment.filter]}</span>}>
                <FilterPicker photo={photos[0]} filter={edition.treatment.filter} grain={edition.treatment.grain} onFilter={setFilter} onGrain={setGrain} />
              </Section>
            )}
            {tab === 'background' && (
              <Section id="sec-background" title={t.editor.bgHeading}>
                <BackgroundPanel editionApi={editionApi} />
              </Section>
            )}
            {tab === 'words' && (
              <Section id="sec-words" title={t.editor.tabWords}>
                <TextFields text={edition.text} photos={photos} pageLang={edition.lang} onText={setText} onCaption={setCaption} />
              </Section>
            )}
          </div>

          <div className="mt-2 flex flex-col gap-2 border-t border-ink/15 pt-4 pb-10">
            <button type="button" onClick={() => setExporting(true)} className="ui-btn ui-btn-primary h-12 w-full text-[0.95rem]">
              {t.editor.download}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={onBackToBooth} className="ui-btn ui-btn-outline h-10 text-[0.85rem]">
                {t.editor.retake}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(t.editor.confirmNew)) onNewSession();
                }}
                className="ui-btn ui-btn-outline h-10 text-[0.85rem]"
              >
                {t.editor.newSession}
              </button>
            </div>
          </div>
        </div>
      </main>

      <ExportDialog open={exporting} composition={composition} photos={photos} onClose={() => setExporting(false)} onPrivacy={onPrivacy} onTerms={onTerms} />
    </div>
  );
}
