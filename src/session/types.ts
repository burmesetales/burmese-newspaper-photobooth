import type { PhotoSource } from '../render/types';

/** One captured frame, held only in memory. */
export interface Shot extends PhotoSource {
  image: HTMLCanvasElement;
  /** Object URL of a small JPEG for thumbnails; revoked when the shot is discarded. */
  thumbUrl: string;
  takenAt: number;
}

export type ShotCount = 3 | 4;
