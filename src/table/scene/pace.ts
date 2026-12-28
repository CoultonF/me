/* Resolution while the film moves. A single late frame often just means a picture arrived. */
import { clamp } from '../math';

export function createPace(canvas: HTMLCanvasElement) {
  let width = 0;
  let height = 0;
  let full = 1;
  let scale = 1;
  let last = 0;
  let slow = 0;
  let fast = 0;
  let average = 0;
  let trial: { at: number; scale: number; gap: number } | null = null;
  let fasterThan = 42;

  function size(value: number) {
    scale = value;
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
  }

  function resize(w: number, h: number) {
    width = w;
    height = h;
    full = Math.min(clamp(devicePixelRatio || 1, 1, 2), Math.max(1, Math.sqrt(3.1e6 / (w * h))));
    size(full);
    last = slow = fast = 0;
    trial = null;
    fasterThan = 42;
  }

  function frame(moving: boolean) {
    const now = performance.now();
    const gap = now - last;
    last = now;
    if (!moving || gap >= 2000) {
      if (!moving) size(full);
      slow = fast = 0;
      trial = null;
      return scale;
    }

    if (trial && now - trial.at >= 9000) trial = null;
    slow = gap > 52 ? slow + (gap > 120 ? 4 : 1) : 0;
    if (slow > 10 && scale > 0.7) {
      if (trial) {
        // At the last good size, wait for a real improvement before trying the same jump again.
        size(trial.scale);
        fasterThan = trial.gap * 0.8;
        trial = null;
      } else {
        size(Math.max(0.7, scale * (gap > 120 ? 0.7 : 0.85)));
        fasterThan = 42;
      }
      slow = 0;
    }
    if (gap < fasterThan && scale < full) {
      average += (gap - average) / ++fast;
      if (fast >= 60) {
        trial = { at: now, scale, gap: average };
        size(Math.min(full, scale * 1.5));
        fast = 0;
      }
    } else fast = 0;
    return scale;
  }
  return { resize, frame };
}
