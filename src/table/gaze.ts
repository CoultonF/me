/* Looking around: drag the window to see more of the valley. The view comes back by itself a while after letting go. */
import { isStill } from './dom';
import { clamp } from './math';

export interface Gaze {
  /** How many degrees to the right of the painter's view. */
  readonly offset: number;
  /** True while the view moves by itself or is held. */
  step(seconds: number): boolean;
}

interface GazeOptions {
  pixelsPerDegree(): number;
  /** How far the painting allows to look to the left and to the right right now, in degrees. */
  reach(): readonly [left: number, right: number];
  changed(): void;
}

const SECONDS_BEFORE_RETURN = 2.6;
/** The view also leans towards the mouse, by this many degrees at the edge of the screen. */
const LEAN = 1.3;

export function createGaze(canvas: HTMLElement, { pixelsPerDegree, reach, changed }: GazeOptions): Gaze {
  let held: { pointer: number; x: number; offset: number } | null = null;
  let offset = 0;
  let sinceLetGo = 0;
  let lean = 0;
  let wantedLean = 0;

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || held) return;
    held = { pointer: event.pointerId, x: event.clientX, offset };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('held');
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId === held?.pointer) {
      const [left, right] = reach();
      offset = clamp(held.offset - (event.clientX - held.x) / pixelsPerDegree(), -left, right);
      changed();
    } else if (event.pointerType === 'mouse') wantedLean = (event.clientX / innerWidth - 0.5) * 2 * LEAN;
  });
  function letGo(event: PointerEvent) {
    if (event.pointerId !== held?.pointer) return;
    held = null;
    sinceLetGo = 0;
    canvas.classList.remove('held');
    changed();
  }
  canvas.addEventListener('pointerup', letGo);
  canvas.addEventListener('pointercancel', letGo);
  canvas.addEventListener('lostpointercapture', letGo);

  function comeBack(seconds: number): boolean {
    if (held) return true;
    if (offset === 0) return false;
    sinceLetGo += seconds;
    if (sinceLetGo > SECONDS_BEFORE_RETURN) offset *= isStill() ? 0 : Math.exp(-seconds * 1.1);
    if (Math.abs(offset) < 0.05) offset = 0;
    return true;
  }

  function leanOver(seconds: number): boolean {
    if (isStill() || Math.abs(wantedLean - lean) < 0.005) return false;
    lean += (wantedLean - lean) * Math.min(1, seconds * 2.4);
    return true;
  }

  return {
    get offset() {
      return offset + (isStill() ? 0 : lean);
    },
    step(seconds) {
      const isTurning = comeBack(seconds);
      return leanOver(seconds) || isTurning;
    },
  };
}
