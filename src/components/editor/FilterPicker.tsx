import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { hashString } from '../../lib/random';
import { FILTER_CATEGORIES, FILTERS, filtersIn, processPhoto, type FilterCategory, type FilterId } from '../../processing/filters';
import { registerPhotoCache, releaseCanvas } from '../../render/photoCaches';
import type { PhotoSource } from '../../render/types';
import { Segmented } from '../ui/Controls';

const THUMB_W = 150;
const THUMB_H = 112;
const thumbCache = registerPhotoCache(new Map<string, HTMLCanvasElement>());

/** Run `fn` when the browser is idle, so thumbnails never compete with typing or the shutter. */
function whenIdle(fn: () => void, delay: number) {
  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: object) => number }).requestIdleCallback;
  const id = window.setTimeout(() => (ric ? ric(fn, { timeout: 500 }) : fn()), delay);
  return () => clearTimeout(id);
}

/** A swatch of the reader's own photograph through `filter`, rendered by the real pipeline. */
function FilterSwatch({ photo, filter, index }: { photo: PhotoSource; filter: FilterId; index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const key = `${photo.id}|${filter}`;
    const paint = (img: HTMLCanvasElement) => {
      const c = ref.current;
      if (!c) return;
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d')!.drawImage(img, 0, 0);
      setDone(true);
    };
    const cached = thumbCache.get(key);
    if (cached) {
      paint(cached);
      return;
    }
    setDone(false);
    return whenIdle(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Thumbnails stand in for a ~420-unit frame, so screens and grain read at the right scale.
      const pw = Math.round(THUMB_W * dpr);
      const img = processPhoto(photo, pw, Math.round(THUMB_H * dpr), { filter, grain: FILTERS[filter].grain }, pw / 420, hashString(photo.id));
      thumbCache.set(key, img);
      // Keep roughly two sessions' worth; older sessions' swatches are dropped.
      if (thumbCache.size > 40) {
        const oldest = thumbCache.keys().next().value!;
        releaseCanvas(thumbCache.get(oldest)!);
        thumbCache.delete(oldest);
      }
      paint(img);
    }, index * 40);
  }, [photo, filter, index]);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`block aspect-[4/3] w-full bg-ink/10 transition-opacity duration-300 ${done ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}

interface Props {
  photo: PhotoSource;
  filter: FilterId;
  grain: number;
  onFilter: (f: FilterId) => void;
  onGrain: (g: number) => void;
}

export function FilterPicker({ photo, filter, grain, onFilter, onGrain }: Props) {
  const { t, num } = useI18n();
  const [cat, setCat] = useState<FilterCategory>(FILTERS[filter].category);
  const ids = filtersIn(cat);
  return (
    <div className="flex flex-col gap-3">
      <Segmented<FilterCategory>
        label={t.editor.filterHeading}
        value={cat}
        onChange={setCat}
        size="sm"
        options={FILTER_CATEGORIES.map((c) => ({ value: c, label: t.filterCategories[c] }))}
      />
      <div key={cat} role="radiogroup" aria-label={t.filterCategories[cat]} className="panel-in grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3">
        {ids.map((id, i) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={filter === id}
            onClick={() => onFilter(id)}
            className="swatch flex flex-col gap-1.5 p-1 text-left"
          >
            <span className="swatch-img block overflow-hidden">
              <FilterSwatch photo={photo} filter={id} index={i} />
            </span>
            <span className="px-0.5 text-[0.74rem] leading-snug">{t.filters[id]}</span>
          </button>
        ))}
      </div>
      <label className="mt-1 flex flex-col gap-1">
        <span className="flex items-baseline justify-between">
          <span className="ui-label">{t.editor.grain}</span>
          <output className="text-[0.8rem] text-ink-mute tabular-nums">{num(Math.round(grain * 100))}%</output>
        </span>
        <input type="range" min={0} max={1} step={0.05} value={grain} onChange={(e) => onGrain(Number(e.target.value))} className="range" />
      </label>
    </div>
  );
}
