import { canvasToBlob } from '../lib/download';
import type { Shot } from '../session/types';

let counter = 0;

/**
 * Grab the current video frame at full sensor resolution (capped), mirrored
 * to match what the user saw in the preview. Stays entirely in memory.
 */
export async function captureFrame(video: HTMLVideoElement, mirrored: boolean, maxEdge = 2400): Promise<Shot> {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) throw new Error('Camera is not ready yet');
  const k = Math.min(1, maxEdge / Math.max(vw, vh));
  const w = Math.round(vw * k);
  const h = Math.round(vh * k);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not available');
  if (mirrored) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Small JPEG thumbnail for the contact strip.
  const tk = 320 / Math.max(w, h);
  const thumb = document.createElement('canvas');
  thumb.width = Math.round(w * tk);
  thumb.height = Math.round(h * tk);
  thumb.getContext('2d')!.drawImage(canvas, 0, 0, thumb.width, thumb.height);
  const blob = await canvasToBlob(thumb, 'image/jpeg', 0.8);

  return {
    id: `shot-${Date.now().toString(36)}-${++counter}`,
    image: canvas,
    width: w,
    height: h,
    thumbUrl: URL.createObjectURL(blob),
    takenAt: Date.now(),
  };
}
