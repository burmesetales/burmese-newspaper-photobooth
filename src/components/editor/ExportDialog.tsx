import { useEffect, useRef, useState } from 'react';
import { canvasToBlob, downloadBlob, timestampSlug } from '../../lib/download';
import { toMyanmarDigits } from '../../lib/myanmar';
import { hashString } from '../../lib/random';
import { processFullPhoto } from '../../processing/filters';
import { renderForExport } from '../../render/compose';
import type { Composition } from '../../render/types';
import type { Shot } from '../../session/types';

interface Props {
  open: boolean;
  composition: Composition;
  photos: Shot[];
  onClose: () => void;
}

type Rendered = { blob: Blob; url: string; w: number; h: number };

/**
 * Renders the edition at full resolution, shows that exact PNG for review,
 * and downloads the same bytes — so the preview is the file.
 */
export function ExportDialog({ open, composition, photos, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [rendered, setRendered] = useState<Rendered | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyPhoto, setBusyPhoto] = useState<number | null>(null);
  const slug = useRef(timestampSlug());

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let url: string | null = null;
    setRendered(null);
    setError(null);
    slug.current = timestampSlug();
    // Yield a frame so the dialog paints its "printing" state first.
    const t = setTimeout(async () => {
      try {
        const canvas = await renderForExport(composition);
        const blob = await canvasToBlob(canvas, 'image/png');
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setRendered({ blob, url, w: canvas.width, h: canvas.height });
        // Release the big backing store promptly.
        canvas.width = canvas.height = 0;
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    }, 30);
    return () => {
      cancelled = true;
      clearTimeout(t);
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, composition]);

  const downloadPhoto = async (i: number, treated: boolean) => {
    setBusyPhoto(i);
    try {
      const src = photos[i];
      const canvas = treated
        ? processFullPhoto(src, composition.treatment, hashString(src.id) ^ (i * 7919))
        : src.image;
      const blob = await canvasToBlob(canvas, 'image/png');
      downloadBlob(blob, `ponyeik-photo-${i + 1}${treated ? '' : '-original'}-${slug.current}.png`);
    } finally {
      setBusyPhoto(null);
    }
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="export-title"
      className="m-auto h-[min(100dvh,60rem)] max-h-dvh w-[min(100vw,72rem)] max-w-full bg-paper p-0 text-ink backdrop:bg-ink/70 sm:h-[min(94dvh,60rem)] sm:w-[min(94vw,72rem)]"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between gap-3 border-b-[3px] border-double border-ink px-4 py-2">
          <div>
            <h2 id="export-title" className="font-display text-xl font-black">
              ပုံနှိပ်ရန် အသင့်
            </h2>
            <p className="kicker text-ink-mute">Proof · ready for press</p>
          </div>
          <button type="button" className="btn-line px-3 py-1" onClick={onClose} aria-label="Close export preview">
            ✕ <span className="font-latin text-sm">Close</span>
          </button>
        </header>

        <div className="grid min-h-0 flex-1 gap-0 md:grid-cols-[1fr_18rem]">
          <div className="flex min-h-0 items-center justify-center overflow-auto bg-paper-deep/60 p-4">
            {rendered ? (
              <img
                src={rendered.url}
                alt="Final newspaper composition, exactly as it will be downloaded"
                className="sheet-shadow max-h-full max-w-full object-contain"
              />
            ) : error ? (
              <p role="alert" className="font-latin text-stamp">
                Printing failed: {error}
              </p>
            ) : (
              <p className="my animate-pulse font-display text-lg" aria-live="polite">
                ပုံနှိပ်နေသည်… <span className="font-latin text-base italic">Printing the full-size proof</span>
              </p>
            )}
          </div>

          <aside className="flex flex-col gap-4 overflow-y-auto border-t-2 border-ink p-4 md:border-t-0 md:border-l-2">
            <div>
              <button
                type="button"
                className="btn-ink w-full py-3"
                disabled={!rendered}
                onClick={() => rendered && downloadBlob(rendered.blob, `ponyeik-daily-${slug.current}.png`)}
              >
                <span className="flex flex-col leading-tight">
                  <span className="font-latin font-bold tracking-wider">DOWNLOAD PNG</span>
                  <span className="my text-xs opacity-85">စာမျက်နှာ သိမ်းဆည်းရန်</span>
                </span>
              </button>
              {rendered && (
                <p className="mt-2 font-latin text-xs text-ink-mute">
                  {rendered.w} × {rendered.h} px · {(rendered.blob.size / 1024 / 1024).toFixed(1)} MB PNG
                </p>
              )}
            </div>

            <div className="border-t border-ink pt-2">
              <p className="my font-display font-bold">ဓာတ်ပုံ တစ်ပုံချင်း</p>
              <p className="kicker text-ink-mute">Individual photographs</p>
              <ul className="mt-2 flex flex-col gap-2">
                {photos.map((p, i) => (
                  <li key={p.id} className="flex items-center gap-2">
                    <img src={p.thumbUrl} alt={`Photograph ${i + 1}`} className="h-12 w-16 shrink-0 border border-ink object-cover" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="font-display text-sm">({toMyanmarDigits(i + 1)})</span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          className="btn-line flex-1 px-1 py-0.5 font-latin text-xs"
                          disabled={busyPhoto !== null}
                          onClick={() => downloadPhoto(i, true)}
                          aria-label={`Download photograph ${i + 1} with print treatment`}
                        >
                          Printed
                        </button>
                        <button
                          type="button"
                          className="btn-line flex-1 px-1 py-0.5 font-latin text-xs"
                          disabled={busyPhoto !== null}
                          onClick={() => downloadPhoto(i, false)}
                          aria-label={`Download original photograph ${i + 1}`}
                        >
                          Original
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-auto font-latin text-xs leading-snug text-ink-mute">
              Rendered on this device. Files go straight to your downloads — nothing is uploaded.
            </p>
          </aside>
        </div>
      </div>
    </dialog>
  );
}
