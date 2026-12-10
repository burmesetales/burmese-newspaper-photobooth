/**
 * Registry of in-memory caches that hold processed copies of the reader's
 * photographs (filtered frames, filter swatches). When photos leave the
 * session — retake, start over, new session — their copies are dropped too,
 * and each dropped canvas has its backing store released.
 *
 * Note: this releases references; when the memory is actually reclaimed is up
 * to the browser.
 */
type PhotoCache = Map<string, HTMLCanvasElement>;
const caches = new Set<PhotoCache>();

/** Captured photos have ids like `shot-…`; built-in specimen photos are left alone. */
const isCapture = (key: string) => key.startsWith('shot-');
const idOf = (key: string) => key.slice(0, key.indexOf('|'));

export function registerPhotoCache(cache: PhotoCache) {
  caches.add(cache);
  return cache;
}

export function releaseCanvas(c: HTMLCanvasElement) {
  c.width = 0;
  c.height = 0;
}

/** Drop every cached copy of a captured photo whose id is not in `keep`. */
export function forgetPhotosExcept(keep: ReadonlySet<string>) {
  for (const cache of caches) {
    for (const [key, canvas] of cache) {
      if (isCapture(key) && !keep.has(idOf(key))) {
        cache.delete(key);
        releaseCanvas(canvas);
      }
    }
  }
}

/** How many cached copies of captured photos are held (for tests and diagnostics). */
export function cachedCaptureCount() {
  let n = 0;
  for (const cache of caches) for (const key of cache.keys()) if (isCapture(key)) n++;
  return n;
}
