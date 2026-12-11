import { useEffect, useState, type CSSProperties } from 'react';
import { landmarkImageUrl, type LandmarkId } from '../../render/landmarks';

/**
 * A landmark sketch shown from a bitmap drawn once (see landmarkImageUrl), so
 * the browser never has to repaint its thousands of pen strokes. `width` is
 * the bitmap's pixel width; size it on screen with CSS like any <img>.
 */
export function LandmarkImage({ id, width, className, style }: { id: LandmarkId; width?: number; className?: string; style?: CSSProperties }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setSrc(null);
    landmarkImageUrl(id, width).then((url) => live && setSrc(url));
    return () => {
      live = false;
    };
  }, [id, width]);
  if (!src) return <span aria-hidden="true" className={className} style={{ ...style, visibility: 'hidden' }} />;
  return <img src={src} alt="" aria-hidden="true" draggable={false} decoding="async" className={className} style={style} />;
}
