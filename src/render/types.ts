export type Tone = 'original' | 'bw' | 'sepia';
export type PaperStock = 'ivory' | 'aged';
export type TemplateId = 'front-page' | 'strip' | 'broadsheet' | 'society';

export interface Treatment {
  tone: Tone;
  /** 0 – 1 */
  grain: number;
  halftone: boolean;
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
}

export interface Composition {
  templateId: TemplateId;
  photos: PhotoSource[];
  text: EditionText;
  treatment: Treatment;
  paper: PaperStock;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
