// The dinner close-up, turning through the evenings of the past week.
import type { Day } from '../../day';
import type { Stage } from '../../stage';
import { isStill } from '../../dom';
import { createLoop } from '../../loop';
import { lerp, ease, clamp } from '../../math';
import { controls } from './controls';
import { earlierDinners, lastDinner } from './evenings';
import { layout, type Layout } from './layout';
import { createRenderer, illustrate } from './render';
import './dinner.css';

interface Move {
  from: number;
  duration: number;
  progress: number;
}

type Gesture = { id: number } & (
  | { kind: 'rim' }
  | { kind: 'plate' | 'oil'; x: number; y: number; last: number; time: number; velocity: number; dragging: boolean }
);

export async function createStage(day: Day): Promise<Stage> {
  const today = await day.data.today();
  const latest = lastDinner(today);
  const pictures = [illustrate(latest)];
  let root: HTMLElement;
  let buttons: ReturnType<typeof controls>;
  let view: Layout;
  let renderer: ReturnType<typeof createRenderer> | null = null;
  let events: AbortController | null = null;
  let current = 0,
    position = 0;
  let move: Move | null = null;
  let gesture: Gesture | null = null;
  let hint = 0,
    warmth = 0;
  let first = true,
    loaded = false;
  let requested = '';
  const loop = createLoop(draw, () => day.isShown('dinner'));

  function render() {
    renderer?.draw(pictures, position, warmth);
  }

  function settle() {
    if (!move && !hint && position === current) return;
    hint = 0;
    move = null;
    position = current;
    render();
  }

  function draw(seconds: number) {
    if (!renderer) return false;
    if (isStill()) {
      reset();
    } else if (move) {
      move.progress = Math.min(1, move.progress + seconds / move.duration);
      position = lerp(move.from, current, ease(move.progress));
      if (move.progress === 1) {
        move = null;
        position = current;
        warmth = pictures[current]!.dinner.kind === 'served' ? 1 : 0;
        day.play('plate', 0.32);
      }
    } else if (hint > 0) {
      hint = Math.max(0, hint - seconds);
      const nudge = pictures.length > 1 && hint < 0.84 ? Math.sin((Math.PI * hint) / 0.84) ** 2 : 0;
      position = current + nudge * (pictures[current + 1] ? 0.047 : -0.047);
    }
    warmth = Math.max(0, warmth - seconds / 2.65);
    render();
    return !!(move || hint || warmth);
  }

  function reset() {
    loop.stop();
    if (gesture && root.hasPointerCapture(gesture.id)) root.releasePointerCapture(gesture.id);
    gesture = null;
    move = null;
    hint = warmth = 0;
    position = current;
    buttons.clear();
  }

  function dates() {
    buttons.dates(pictures[current - 1]?.dinner, pictures[current + 1]?.dinner);
  }

  function turn(by: number, fromRoute = false) {
    const from = position;
    reset();
    if (!pictures[current + by]) by = 0;
    current += by;
    if (by) {
      const dinner = pictures[current]!.dinner;
      dates();
      buttons.describe(dinner, view);
      if (!fromRoute) day.setAddress('dinner', dinner.kind === 'served' ? '' : dinner.date);
      day.play('turn', 0.46);
    }
    const distance = Math.abs(current - from);
    if (isStill() || distance < 0.001) {
      position = current;
      render();
    } else {
      position = from;
      move = { from, duration: 0.22 + Math.min(0.51, distance * 0.38), progress: 0 };
      loop.wake();
    }
  }

  function down(event: PointerEvent) {
    if (event.button !== 0 || gesture || (event.target instanceof Element && event.target.closest('button'))) return;
    const { clientX: x, clientY: y, pointerId: id, timeStamp: time } = event;
    const kind = move ? 'plate' : buttons.hit(x, y);
    buttons.clear();
    if (!move) settle();
    if (warmth) {
      warmth = 0;
      render();
    }
    root.setPointerCapture(id);
    if (kind === 'rim') {
      gesture = { id, kind };
      buttons.read(x, y);
    } else gesture = { id, kind, x, y, last: x, time, velocity: 0, dragging: false };
  }

  function drag(event: PointerEvent) {
    if (!gesture || gesture.id !== event.pointerId) return;
    const { clientX: x, clientY: y, timeStamp: time } = event;
    if (gesture.kind === 'rim') {
      buttons.read(x, y);
      return;
    }
    const dx = x - gesture.x;
    if (Math.abs(dx) > 5 && !move) gesture.dragging = true;
    if (!gesture.dragging) return;
    if (!isStill()) {
      const target = current - clamp(dx / (view.size * 0.87), -0.984, 0.984);
      const end = clamp(target, 0, pictures.length - 1);
      position = end + (target - end) * 0.22;
      loop.wake();
    }
    gesture.velocity = (x - gesture.last) / Math.max(8, time - gesture.time);
    gesture.last = x;
    gesture.time = time;
  }

  function up(event: PointerEvent) {
    const held = gesture;
    if (!held || held.id !== event.pointerId) return;
    gesture = null;
    if (held.kind === 'rim') {
      buttons.dismissLater();
      return;
    }
    if (event.type !== 'pointerup') {
      if (!move) turn(0);
      return;
    }
    const dx = event.clientX - held.x;
    const flick = Math.abs(dx) > 12 && Math.abs(held.velocity) > 0.35 && event.timeStamp - held.time < 100;
    if (Math.abs(dx) > view.size * 0.16 || flick) turn(dx > 0 ? -1 : 1);
    else if (held.dragging) turn(0);
    else if (Math.abs(event.clientY - held.y) < 9 && !move) {
      if (held.kind === 'oil') buttons.showDose();
      else if (Math.abs(held.x - view.cx) > 0.49 * view.size) turn(held.x < view.cx ? -1 : 1);
    }
  }

  function index(sub: string) {
    const found = pictures.findIndex(({ dinner }) => dinner.date === sub);
    return found < 0 ? pictures.length - 1 : found;
  }

  function paint() {
    view = layout(root);
    const next = createRenderer(day, view);
    const previous = root.querySelector('canvas');
    if (previous) previous.replaceWith(next.canvas);
    else root.insertBefore(next.canvas, root.firstChild);
    renderer = next;
    render();
  }

  async function loadWeek(signal: AbortSignal) {
    const week = await day.data.week().catch(() => null);
    if (!week || signal.aborted) return;
    loaded = true;
    const earlier = earlierDinners(week, latest.date, today.dial.start).map(illustrate);
    pictures.unshift(...earlier);
    current += earlier.length;
    position += earlier.length;
    if (move) move.from += earlier.length;
    if (requested && index(requested) !== current) {
      reset();
      current = position = index(requested);
      buttons.describe(pictures[current]!.dinner, view);
    }
    dates();
    render();
  }

  return {
    snapshot: today.dial,
    dispose: () => loop.dispose(),
    mount(element) {
      root = element;
      buttons = controls(root, { turn, settle, drip: () => day.play('drip', 0.42) });
    },
    open({ sub }) {
      requested = sub;
      current = index(sub);
      reset();
      paint();
      dates();
      buttons.describe(pictures[current]!.dinner, view);
      events = new AbortController();
      const { signal } = events;
      root.addEventListener('pointerdown', down, { signal });
      root.addEventListener('pointermove', drag, { signal });
      root.addEventListener('pointerup', up, { signal });
      root.addEventListener('pointercancel', up, { signal });
      root.addEventListener('lostpointercapture', up, { signal });
      if (!loaded) void loadWeek(signal);
      if (!isStill()) {
        hint = first ? 1.65 : 0;
        warmth = pictures[current]!.dinner.kind === 'served' ? 1 : 0;
        if (hint || warmth) loop.wake();
      }
      first = false;
    },
    resize() {
      if (!events) return;
      reset();
      paint();
      buttons.position(view);
    },
    close() {
      events?.abort();
      events = null;
      reset();
      renderer = null;
      return 0;
    },
    route(sub) {
      requested = sub;
      turn(index(sub) - current, true);
    },
    key(event) {
      const key = event.key;
      const by = key === 'ArrowLeft' || key === 'ArrowDown' ? -1 : key === 'ArrowRight' || key === 'ArrowUp' ? 1 : 0;
      if (buttons.key(key, by)) return true;
      if (!by) return false;
      turn(by);
      return true;
    },
  };
}
