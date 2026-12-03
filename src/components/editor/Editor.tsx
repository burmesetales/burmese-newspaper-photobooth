import { useMemo, useState } from 'react';
import { PUBLICATION } from '../../lib/publication';
import { getTemplate } from '../../render/templates';
import type { Composition } from '../../render/types';
import type { EditionApi } from '../../session/useEdition';
import type { Shot } from '../../session/types';
import { CompositionCanvas } from '../ui/CompositionCanvas';
import { ExportDialog } from './ExportDialog';
import { LayoutPicker } from './LayoutPicker';
import { TextFields } from './TextFields';
import { TreatmentControls } from './TreatmentControls';

interface Props {
  photos: Shot[];
  editionApi: EditionApi;
  onBackToBooth: () => void;
  onNewSession: () => void;
}

export function Editor({ photos, editionApi, onBackToBooth, onNewSession }: Props) {
  const { edition, setTemplate, setPaper, setTreatment, setText, setCaption } = editionApi;
  const [exporting, setExporting] = useState(false);

  const composition = useMemo<Composition>(() => ({ ...edition, photos }), [edition, photos]);
  const tpl = getTemplate(edition.templateId);
  const landscape = tpl.size(photos.length).w > tpl.size(photos.length).h;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b-[3px] border-double border-ink bg-paper/95 px-3 py-1.5 backdrop-blur-sm sm:px-5">
        <button type="button" onClick={onBackToBooth} className="btn-line px-2 py-1 text-sm">
          <span aria-hidden="true">←</span> <span className="font-latin">Booth</span>
          <span className="my hidden text-xs sm:inline">· ပြန်ရိုက်ရန်</span>
        </button>
        <div className="min-w-0 text-center">
          <p className="truncate font-display text-lg leading-snug font-black sm:text-2xl">{PUBLICATION.nameMy}</p>
          <p className="kicker hidden text-[0.6rem] text-ink-mute sm:block">The Composing Room · <span className="my">စာစီခန်း</span></p>
        </div>
        <button type="button" onClick={() => setExporting(true)} className="btn-ink px-3 py-1.5 text-sm">
          <span className="font-latin font-bold tracking-wider">EXPORT</span>
        </button>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-6 p-3 sm:p-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-8">
        {/* Preview */}
        <section aria-label="Page preview" className="flex flex-col items-center lg:sticky lg:top-20 lg:self-start">
          <div
            className="sheet-shadow w-full bg-paper-light"
            style={{ maxWidth: landscape ? '100%' : `min(100%, calc((100dvh - 9rem) * ${tpl.size(photos.length).w / tpl.size(photos.length).h}))` }}
          >
            <CompositionCanvas
              composition={composition}
              maxWidth={1100}
              label={`Preview of your ${tpl.nameEn} edition with ${photos.length} photographs. Headline: ${edition.text.headline}`}
            />
          </div>
          <p className="mt-3 text-center font-latin text-xs italic text-ink-mute">
            Live proof — drawn by the same press that makes your download.
          </p>
        </section>

        {/* Controls */}
        <div className="flex flex-col">
          <LayoutPicker composition={composition} onChange={setTemplate} />
          <TreatmentControls treatment={edition.treatment} paper={edition.paper} onTreatment={setTreatment} onPaper={setPaper} />
          <TextFields text={edition.text} photos={photos} onText={setText} onCaption={setCaption} />
          <div className="flex flex-col gap-2 border-t-2 border-ink pt-4 pb-10">
            <button type="button" onClick={() => setExporting(true)} className="btn-ink w-full py-3">
              <span className="flex flex-col leading-tight">
                <span className="font-latin font-bold tracking-wider">PREVIEW &amp; DOWNLOAD</span>
                <span className="my text-xs opacity-85">ကြိုကြည့်ပြီး သိမ်းဆည်းရန်</span>
              </span>
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={onBackToBooth} className="btn-line flex-1 font-latin text-sm">
                Retake photos
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Discard these photographs and start a new session?')) onNewSession();
                }}
                className="btn-line flex-1 font-latin text-sm"
              >
                New session
              </button>
            </div>
          </div>
        </div>
      </main>

      <ExportDialog open={exporting} composition={composition} photos={photos} onClose={() => setExporting(false)} />
    </div>
  );
}
