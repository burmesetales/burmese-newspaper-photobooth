import type { Lang } from '../i18n';
import type { FilterId } from '../processing/filters';

export type PaperStock = 'ivory' | 'aged';
export type TemplateId = 'front-page' | 'strip' | 'broadsheet' | 'society';

export interface Treatment {
  filter: FilterId;
  /** 0 – 1 */
  grain: number;
}

export interface EditionText {
  masthead: string;
  headline: string;
  subhead: string;
  story: string;
  date: string;
  captions: string[];
}

/** Anything drawable that we know the natural size of. */
export interface PhotoSource {
  id: string;
  image: CanvasImageSource;
  width: number;
  height: number;
  /** Capture time, used by filters that imprint a date. */
  takenAt?: number;
}

export interface Composition {
  templateId: TemplateId;
  photos: PhotoSource[];
  text: EditionText;
  treatment: Treatment;
  paper: PaperStock;
  /** Language of the printed page furniture (not of the user's own words). */
  lang: Lang;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
