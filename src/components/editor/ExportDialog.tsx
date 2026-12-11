import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { canvasToBlob, downloadBlob, isInAppBrowser, timestampSlug } from '../../lib/download';
import { jpegToA4Pdf } from '../../lib/pdf';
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
  onPrivacy: () => void;
  onTerms: () => void;
}

type Rendered = { blob: Blob; url: string; w: number; h: number };

/**
 * Renders the edition at full resolution, shows that exact PNG for review,
 * and downloads the same bytes — so the preview is the file.
 */
export function ExportDialog({ open, composition, photos, onClose, onPrivacy, onTerms }: Props) {
  const { t, num } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const [rendered, setRendered] = useState<Rendered | null>(null);
  const [error, setError] = useState(false);
  const [busyPhoto, setBusyPhoto] = useState<number | null>(null);
  const [busyPdf, setBusyPdf] = useState(false);
  const slug = useRef(timestampSlug());
  /**
   * Files made ahead of the tap. Phones open the share sheet only straight from
   * a tap, so the PDF and single photos are prepared once the page is printed.
   */
  const ready = useRef<{ pdf?: Promise<Blob>; photos: Map<string, Promise<Blob>> }>({ photos: new Map() });
  const inApp = useRef(isInAppBrowser()).current;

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
    setError(false);
    slug.current = timestampSlug();
    ready.current = { photos: new Map() };
    // Yield so the dialog paints its "printing" state first.
    const id = setTimeout(async () => {
      try {
        const canvas = await renderForExport(composition);
        const blob = await canvasToBlob(canvas, 'image/png');
        const { width: w, height: h } = canvas;
        // Release the big backing store promptly.
        canvas.width = canvas.height = 0;
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setRendered({ blob, url, w, h });
      } catch (e) {
        if (import.meta.env.DEV) console.error(e);
        if (!cancelled) setError(true);
      }
    }, 60);
    return () => {
      cancelled = true;
      clearTimeout(id);
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, composition]);

  /** The same rendered page on an A4 sheet: decode the PNG, embed it as a JPEG. */
  const makePdf = async (png: Blob) => {
    const canvas = document.createElement('canvas');
    try {
      const bitmap = await createImageBitmap(png);
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0);
      bitmap.close();
      const jpeg = new Uint8Array(await (await canvasToBlob(canvas, 'image/jpeg', 0.92)).arrayBuffer());
      return jpegToA4Pdf(jpeg, canvas.width, canvas.height);
    } finally {
      canvas.width = canvas.height = 0;
    }
  };

  const photoKey = (i: number, filtered: boolean) => `${i}:${filtered ? 'f' : 'o'}`;
  const photoName = (i: number, filtered: boolean) =>
    `ponyeik-photo-${i + 1}${filtered ? `-${composition.treatment.filter}` : '-original'}-${slug.current}.png`;
  const makePhoto = (i: number, filtered: boolean) => {
    const key = photoKey(i, filtered);
    let p = ready.current.photos.get(key);
    if (!p) {
      const src = photos[i];
      const canvas = filtered ? processFullPhoto(src, composition.treatment, hashString(src.id) ^ (i * 7919)) : src.image;
      p = canvasToBlob(canvas, 'image/png');
      ready.current.photos.set(key, p);
    }
    return p;
  };

  // Once the page is printed, quietly prepare the PDF, then each photograph, in idle time.
  useEffect(() => {
    if (!rendered) return;
    let stop = false;
    const idle = () =>
      new Promise<void>((r) => ('requestIdleCallback' in window ? requestIdleCallback(() => r(), { timeout: 800 }) : setTimeout(r, 50)));
    const cache = ready.current;
    (async () => {
      await idle();
      if (stop) return;
      cache.pdf ??= makePdf(rendered.blob);
      await cache.pdf.catch(() => {});
      for (let i = 0; i < photos.length; i++)
        for (const filtered of [true, false]) {
          await idle();
          if (stop || cache !== ready.current) return;
          await makePhoto(i, filtered).catch(() => {});
        }
    })();
    return () => {
      stop = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rendered]);

  /**
   * Phones allow the share sheet only for a moment after the tap. A file made
   * ahead is there at once; one still being made may need a second tap.
   */
  const save = async (made: Promise<Blob>, filename: string, setBusy: (b: boolean) => void) => {
    setBusy(true);
    try {
      downloadBlob(await made, filename);
    } finally {
      setBusy(false);
    }
  };

  const downloadPdf = () => {
    if (!rendered) return;
    ready.current.pdf ??= makePdf(rendered.blob);
    save(ready.current.pdf, `ponyeik-daily-${slug.current}.pdf`, setBusyPdf).catch((e) => {
      if (import.meta.env.DEV) console.error(e);
      setError(true);
    });
  };

  const downloadPhoto = (i: number, filtered: boolean) => {
    save(makePhoto(i, filtered), photoName(i, filtered), (b) => setBusyPhoto(b ? i : null)).catch((e) => {
      if (import.meta.env.DEV) console.error(e);
    });
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="export-title"
      className="sheet-dialog m-auto h-[min(100dvh,60rem)] max-h-dvh w-[min(100vw,72rem)] max-w-full bg-paper p-0 text-ink sm:h-[min(94dvh,60rem)] sm:w-[min(94vw,72rem)]"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-ink/20 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p className="kicker text-ink-mute">{t.exportDialog.kicker}</p>
            <h2 id="export-title" className="font-display text-xl leading-[1.6] font-black">
              {t.exportDialog.title}
            </h2>
          </div>
          <button type="button" className="ui-btn ui-btn-quiet h-9 px-3" onClick={onClose} aria-label={t.exportDialog.closeLabel}>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M2 2l10 10M12 2 2 12" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            <span className="text-sm">{t.exportDialog.close}</span>
          </button>
        </header>

        <div className="grid min-h-0 flex-1 md:grid-cols-[1fr_18rem]">
          <div className="flex min-h-0 items-center justify-center overflow-auto bg-paper-deep/50 p-4">
            {rendered ? (
              <img key={rendered.url} src={rendered.url} alt={t.exportDialog.finalAlt} className="sheet-shadow develop-sheet max-h-full max-w-full object-contain" />
            ) : error ? (
              <p role="alert" className="text-stamp">
                {t.exportDialog.failed}
              </p>
            ) : (
              <div className="flex w-56 flex-col items-center gap-3" aria-live="polite">
                <span className="press-bar" aria-hidden="true" />
                <p className="text-center text-sm text-ink-soft">{t.exportDialog.printing}</p>
              </div>
            )}
          </div>

          <aside className="flex flex-col gap-5 overflow-y-auto border-t border-ink/20 p-4 md:border-t-0 md:border-l">
            <div>
              <button
                type="button"
                className="ui-btn ui-btn-primary h-12 w-full text-[0.95rem]"
                disabled={!rendered}
                onClick={() => rendered && downloadBlob(rendered.blob, `ponyeik-daily-${slug.current}.png`)}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M8 2v8m0 0 3.5-3.5M8 10 4.5 6.5M2.5 13.5h11" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
                {t.exportDialog.download}
              </button>
              <button
                type="button"
                className="ui-btn ui-btn-outline mt-2 h-11 w-full text-[0.9rem]"
                disabled={!rendered || busyPdf}
                aria-busy={busyPdf}
                onClick={downloadPdf}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M4 1.5h5.5L12.5 4.5v10h-8.5zM9.5 1.5v3h3M6 8.5h4.5M6 11h4.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                </svg>
                {busyPdf ? t.exportDialog.pdfBusy : t.exportDialog.downloadPdf}
              </button>
              {rendered && (
                <p className="mt-2 text-xs text-ink-mute">
                  {t.exportDialog.size(rendered.w, rendered.h, (rendered.blob.size / 1024 / 1024).toFixed(1))}
                </p>
              )}
              {inApp && (
                <p role="note" className="mt-3 border-l-2 border-stamp pl-2.5 text-xs leading-normal text-ink-soft">
                  {t.exportDialog.inAppHint}
                </p>
              )}
              {/* A consent reminder at the moment the page leaves the site. */}
              <p className="mt-3 border-l-2 border-ink pl-2.5 text-xs leading-normal text-ink-soft">{t.exportDialog.shareReminder}</p>
            </div>

            <div>
              <p className="ui-group-label">{t.exportDialog.individual}</p>
              <ul className="mt-2 flex flex-col gap-2.5">
                {photos.map((p, i) => (
                  <li key={p.id} className="flex items-center gap-2.5">
                    <img src={p.thumbUrl} alt={t.booth.photoAlt(i + 1)} className="h-12 w-16 shrink-0 rounded-[3px] object-cover" />
                    <span className="w-5 shrink-0 text-center font-display text-sm" aria-hidden="true">
                      {num(i + 1)}
                    </span>
                    <div className="grid min-w-0 flex-1 grid-cols-2 gap-1">
                      <button
                        type="button"
                        className="ui-btn ui-btn-outline h-8 px-1 text-[0.72rem]"
                        disabled={busyPhoto !== null}
                        onClick={() => downloadPhoto(i, true)}
                        aria-label={t.exportDialog.dlFiltered(i + 1)}
                      >
                        {t.exportDialog.withFilter}
                      </button>
                      <button
                        type="button"
                        className="ui-btn ui-btn-outline h-8 px-1 text-[0.72rem]"
                        disabled={busyPhoto !== null}
                        onClick={() => downloadPhoto(i, false)}
                        aria-label={t.exportDialog.dlOriginal(i + 1)}
                      >
                        {t.exportDialog.original}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-auto text-xs leading-normal text-ink-mute">
              <p>{t.exportDialog.note}</p>
              <p className="mt-2 flex flex-wrap gap-x-3">
                {[
                  { href: '#/privacy', label: t.privacy.kicker, go: onPrivacy },
                  { href: '#/terms', label: t.terms.kicker, go: onTerms },
                ].map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onClose();
                      l.go();
                    }}
                    className="welcome-link text-ink-soft"
                  >
                    {l.label}
                  </a>
                ))}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </dialog>
  );
}
