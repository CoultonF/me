/* Taps, swipes and turns of the crown on the tilted watch. */
import { el } from '../../dom';
import { clamp } from '../../math';
import type { createArm } from './motion';

export const SCREENS = ['', 'activities', 'loop'] as const;
export type Screen = (typeof SCREENS)[number];

interface Actions {
  screen(): Screen;
  show(screen: Screen): void;
  page(delta: number): void;
  step(delta: number): void;
  inspect(): void;
  pickWorkout(x: number, y: number): boolean;
  scrub(x: number, hop: number): boolean;
}

interface Gesture {
  id: number;
  x: number;
  y: number;
  pressed: EventTarget | null;
  graph: boolean;
  mode: 'tap' | 'turn' | 'scrub' | 'page' | 'opened';
  steps: number;
  px: number;
  pull: number;
  distance: number;
}

export function createControls(wrist: ReturnType<typeof createArm>, actions: Actions) {
  const { arm, local, lean } = wrist;
  let gesture: Gesture | null = null;
  let wheelSum = 0,
    wheelTime = 0;
  function button(name: string, label: string, x: number, y: number, activate: () => void) {
    const control = el('button.' + name, { type: 'button', 'aria-label': label });
    control.style.left = x + 'px';
    control.style.top = y + 'px';
    arm.appendChild(control);
    return { control, activate };
  }
  const run = button('complication', 'Activities', 112, 275, () => actions.show('activities'));
  const glucose = button('complication', 'Loop', 248, 275, () => actions.show('loop'));
  const reading = button('reading', 'Inspect', 180, 187, actions.inspect);
  const crown = button('crown', 'Crown', 369, 123, () => actions.show(actions.screen() ? '' : 'activities'));
  const side = button('side', 'Next screen', 361, 274, () => actions.page(1));
  const dots = button('dot', 'Next screen', 180, 374, () => actions.page(1));
  const buttons = [run, glucose, reading, crown, side, dots];

  function update(glucoseLabel: string, inspectLabel: string | null) {
    const screen = actions.screen();
    const focus = document.activeElement;
    const restore = focus instanceof HTMLButtonElement && arm.contains(focus) && focus.matches(':focus-visible');
    reading.control.hidden = !inspectLabel;
    if (inspectLabel) reading.control.setAttribute('aria-label', inspectLabel);
    run.control.hidden = glucose.control.hidden = !!screen;
    glucose.control.setAttribute('aria-label', glucoseLabel);
    crown.control.setAttribute(
      'aria-label',
      screen ? 'Crown. Press for watch face, drag to browse.' : 'Crown. Press for activities.',
    );
    const next = screen === 'loop' ? 'Watch face' : screen ? 'Loop' : 'Activities';
    dots.control.setAttribute('aria-label', 'Next screen, ' + next);
    if (restore && focus.hidden)
      (!screen ? run : inspectLabel ? reading : crown).control.focus({ preventScroll: true });
  }

  function down(event: PointerEvent) {
    if (gesture || event.button !== 0 || !event.isPrimary) return;
    const { x, y } = local(event);
    const graph =
      actions.screen() === 'loop' &&
      y > 183 &&
      y < 332 &&
      x >= 0 &&
      x <= 318 &&
      event.target !== dots.control &&
      event.target !== crown.control;
    gesture = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      mode: 'tap',
      pressed: event.target,
      steps: 0,
      pull: 0,
      distance: 0,
      px: x,
      graph,
    };
    arm.setPointerCapture(event.pointerId);
    wrist.cancelHint();
    lean(x);
  }
  function move(event: PointerEvent) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    const { x } = local(event);
    lean(x);
    if (gesture.mode === 'tap' && Math.max(Math.abs(dx), Math.abs(dy)) > 7)
      gesture.mode =
        gesture.pressed === crown.control || Math.abs(dy) > Math.abs(dx) ? 'turn' : gesture.graph ? 'scrub' : 'page';
    if (gesture.mode === 'scrub') {
      gesture.px = x;
      gesture.pull = x < 30 ? -1 : x > 292 ? 1 : 0;
      actions.scrub(x, 0);
      if (gesture.pull) wrist.wake();
      return;
    }
    if (gesture.mode !== 'turn') return;
    if (!actions.screen()) {
      actions.step(Math.sign(dy));
      gesture.mode = 'opened';
      return;
    }
    const distance = Math.abs(dy);
    const extra = Math.max(0, distance - 84);
    const steps =
      Math.sign(dy) * Math.floor((distance + 3) / 11 + (extra * extra) / (actions.screen() === 'loop' ? 220 : 1550));
    if (steps !== gesture.steps) {
      actions.step(steps - gesture.steps);
      gesture.steps = steps;
    }
  }
  function scroll(seconds: number) {
    if (!gesture?.pull) return false;
    gesture.distance += seconds * 34 * gesture.pull;
    const hop = Math.trunc(gesture.distance);
    if (hop) {
      gesture.distance -= hop;
      if (!actions.scrub(gesture.px, hop)) gesture.pull = 0;
    }
    return !!gesture.pull;
  }
  function cancel(event: PointerEvent) {
    if (event.pointerId !== gesture?.id) return;
    gesture = null;
    lean(159);
  }
  function up(event: PointerEvent) {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const { x, y } = local(event);
    const { mode, pressed, graph } = gesture;
    cancel(event);
    if (mode === 'page' && Math.abs(dx) > 28) actions.page(-Math.sign(dx));
    if (mode !== 'tap') return;
    if (pressed === dots.control) {
      const choice = SCREENS[clamp(1 + Math.round((x - 159) / 19), 0, 2)]!;
      if (choice === actions.screen()) actions.page(1);
      else actions.show(choice);
      return;
    }
    if (graph) {
      actions.scrub(x, 0);
      return;
    }
    const onDial = actions.screen() === 'activities' && x > 0 && x < 318 && y > 0 && y < 333;
    if (onDial && actions.pickWorkout(x, y)) return;
    buttons.find(({ control }) => control === pressed)?.activate();
  }
  function wheel(event: WheelEvent) {
    event.preventDefault();
    wrist.cancelHint();
    const now = performance.now();
    if (now - wheelTime > 180) wheelSum = 0;
    wheelTime = now;
    wheelSum += event.deltaY * (event.deltaMode ? 28 : 1);
    if (Math.abs(wheelSum) >= 36) {
      actions.step(-Math.sign(wheelSum));
      wheelSum = 0;
    }
  }
  function listen() {
    const listeners = new AbortController();
    const { signal } = listeners;
    for (const { control, activate } of buttons) {
      control.addEventListener(
        'click',
        event => {
          if (!event.detail) activate();
        },
        { signal },
      );
    }
    arm.addEventListener('pointerdown', down, { signal });
    arm.addEventListener('pointermove', move, { signal });
    arm.addEventListener('pointerup', up, { signal });
    arm.addEventListener('pointercancel', cancel, { signal });
    arm.addEventListener('lostpointercapture', cancel, { signal });
    arm.addEventListener('wheel', wheel, { passive: false, signal });
    return () => {
      listeners.abort();
      if (gesture && arm.hasPointerCapture(gesture.id)) arm.releasePointerCapture(gesture.id);
      gesture = null;
      wheelSum = 0;
    };
  }
  return { listen, update, scroll };
}
