export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), type, quality);
  });
}

/** Phones and tablets: a touch screen with no mouse. */
const isTouchDevice = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/**
 * Facebook, Messenger, Instagram, LINE, TikTok and similar apps open links in
 * their own browser, which usually ignores downloads altogether.
 */
export function isInAppBrowser(ua = navigator.userAgent) {
  return /FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|TikTok|musical_ly|Snapchat|Twitter|; wv\)/i.test(ua);
}

/**
 * Saves a file. On phones the share sheet is used ("Save Image", "Save to
 * Files", or straight to an app), because mobile browsers often drop or
 * mishandle a plain download link. Call it straight from the tap, before any
 * `await`, or the browser may refuse the share sheet.
 */
export function downloadBlob(blob: Blob, filename: string) {
  if (isTouchDevice() && typeof navigator.share === 'function' && typeof File === 'function') {
    const file = new File([blob], filename, { type: blob.type });
    if (navigator.canShare?.({ files: [file] })) {
      navigator.share({ files: [file] }).catch((e: unknown) => {
        // Closing the share sheet is not an error; anything else falls back.
        if ((e as Error)?.name !== 'AbortError') linkDownload(blob, filename);
      });
      return;
    }
  }
  linkDownload(blob, filename);
}

function linkDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Mobile browsers can take a while to read the file, so keep it alive a minute.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function timestampSlug(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}
