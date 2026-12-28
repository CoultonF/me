/* The day in the window as a film: 24 hours in four minutes, round and round. */
import type { Film } from './day';
import { isStill } from './dom';
import { clamp, ease, lerp } from './math';
import { DAY, type Dial } from './time';

const LAP_SECONDS = 240;

export interface Projector extends Film {
  /** On its way to another moment. */
  readonly gliding: boolean;
  /**
   * Moves on by some seconds, unless the film rests. True when it has just shown a whole day and passes now again.
   */
  step(seconds: number, resting: boolean): boolean;
}

export function createFilm(dial: Dial, changed: () => void): Projector {
  let playing = !isStill();
  /** Seconds along the dial. */
  let along = dial.seam;
  /** Seconds of the day shown since someone last chose a moment. */
  let shown = 0;
  let glide: { from: number; to: number; progress: number; seconds: number } | null = null;

  return {
    get playing() {
      return playing;
    },
    get at() {
      return dial.at(along);
    },
    get goal() {
      return dial.at(glide ? glide.to : along);
    },
    get gliding() {
      return glide !== null;
    },
    seek(at, how) {
      const to = dial.along(at);
      shown = 0;
      if (how === 'jump' && !isStill()) {
        const seconds = clamp(0.7 + (Math.abs(to - along) / DAY) * 2.6, 0.8, 2.6);
        glide = { from: along, to, progress: 0, seconds };
      } else {
        glide = null;
        along = to;
      }
      changed();
    },
    toggle() {
      playing = !playing;
      changed();
    },
    step(seconds, resting) {
      if (glide) {
        glide.progress += seconds / glide.seconds;
        along = lerp(glide.from, glide.to, ease(glide.progress));
        if (glide.progress >= 1) glide = null;
        return false;
      }
      if (!playing || resting) return false;
      const before = along;
      const after = before + (seconds * DAY) / LAP_SECONDS;
      along = after % DAY;
      shown += after - before;
      const passes = (moment: number) => before <= moment && after > moment;
      return shown > DAY * 0.9 && (passes(dial.seam) || passes(dial.seam + DAY));
    },
  };
}
