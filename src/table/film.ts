/* The day in the window as a film: 24 hours in four minutes, round and round. */
import type { Film } from './day';
import { isStill } from './dom';
import { clamp, ease, lerp } from './math';
import { DAY, now, type Dial } from './time';

const LAP_SECONDS = 240;

export interface Projector extends Film {
  readonly gliding: boolean;
  /** The cars and train keep moving even when the sun slows down. */
  readonly traffic: number;
  /** True after a whole lap. */
  step(seconds: number, resting: boolean): boolean;
}

export function createFilm(clock: { readonly dial: Dial }, changed: () => void): Projector {
  let mode: 'live' | 'playing' | 'paused' = 'live';
  let at = clock.dial.now;
  let traffic = at;
  let shown = 0;
  let glide: { from: number; to: number; progress: number; seconds: number; home: boolean } | null = null;

  // The day goes on while the film stands still: yesterday's 3 PM becomes today's once that has come
  const moment = () => (mode === 'live' ? now() : clock.dial.at(clock.dial.along(at)));

  function move(along: number) {
    const { dial } = clock;
    traffic += along - dial.along(at);
    at = dial.at(along);
  }

  return {
    get live() {
      return mode === 'live';
    },
    get playing() {
      return mode === 'playing';
    },
    get traffic() {
      return traffic;
    },
    get at() {
      return moment();
    },
    get goal() {
      if (!glide) return moment();
      return glide.home ? clock.dial.now : clock.dial.at(glide.to);
    },
    get gliding() {
      return glide !== null;
    },
    seek(target, how) {
      const { dial } = clock;
      const home = Math.abs(dial.along(target) - dial.seam) <= 150 || Math.abs(target - now()) <= 150;
      const from = mode === 'live' ? dial.seam : dial.along(at);
      const to = home ? dial.seam : dial.along(target);
      shown = 0;
      at = dial.at(from);
      if (home || mode === 'live') mode = 'paused';
      if (how === 'jump' && !isStill() && from !== to) {
        const seconds = clamp(0.7 + (Math.abs(to - from) / DAY) * 2.6, 0.8, 2.6);
        glide = { from, to, progress: 0, seconds, home };
      } else {
        glide = null;
        move(to);
        if (home) mode = 'live';
      }
      changed();
    },
    toggle() {
      if (mode === 'live') {
        at = now();
        shown = 0;
      }
      mode = mode === 'playing' ? 'paused' : 'playing';
      if (glide) glide.home = false;
      changed();
    },
    step(seconds, resting) {
      if (glide) {
        glide.progress += seconds / glide.seconds;
        move(lerp(glide.from, glide.home ? clock.dial.seam : glide.to, ease(glide.progress)));
        if (glide.progress >= 1) {
          if (glide.home) mode = 'live';
          glide = null;
        }
        return false;
      }
      if (resting) return false;
      if (mode === 'live' && !isStill()) traffic += seconds * 180;
      if (mode !== 'playing') return false;
      const advance = (seconds * DAY) / LAP_SECONDS;
      move(clock.dial.along(at) + advance);
      shown += advance;
      if (shown < DAY) return false;
      shown -= DAY;
      return true;
    },
  };
}
