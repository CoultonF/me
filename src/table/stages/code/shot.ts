// The lever, the pump and the pressure gauge share one twelve-second shot.
import type { Day } from '../../day';
import { isStill, say } from '../../dom';
import { clamp, ease, lerp } from '../../math';
import { contributions, DURATION, type Calendar } from './calendar';

export const DRIPS = 1.65;
export const TRAIL = 0.18;
export const FIRST_DROP = 1.83;
const EMPTY = 0.64;

export function createShot(day: Day, calendar: Calendar, lever: HTMLButtonElement) {
  const { slots, total, sum } = calendar;
  const state = {
    time: DURATION,
    index: slots.length - 1,
    running: false,
    handle: 0,
    needle: 0,
    hint: 0,
    finish: 0,
    steam: 0,
    trail: 0,
  };
  let held: string | number | null = null;
  let pressed = 0,
    resume = 0,
    pumping = false;
  function motor(on: boolean) {
    if (on === pumping) return;
    pumping = on;
    day.play('pump', on ? 1 : 0);
  }
  function describe() {
    const full = state.time === DURATION;
    const label = isStill()
      ? full
        ? 'Empty the espresso cup'
        : 'Fill the espresso cup'
      : state.running
        ? 'Pause the espresso pour'
        : full
          ? 'Pull an espresso shot. Hold to pour or tap to play.'
          : 'Resume pouring espresso';
    lever.setAttribute('aria-label', label);
    lever.setAttribute('aria-pressed', String(state.running));
  }
  function pressure(selected: number | null) {
    if (selected === null && state.time <= 0) return 0;
    return slots[selected ?? state.index]?.count ?? 0;
  }
  function stop() {
    held = null;
    resume = 0;
    state.running = false;
    motor(false);
  }
  function reset(full: boolean) {
    stop();
    state.time = full ? DURATION : 0;
    state.index = full ? slots.length - 1 : 0;
    state.hint = state.finish = state.handle = state.steam = state.trail = 0;
    state.needle = pressure(null);
    describe();
  }
  function fraction() {
    const { time, index } = state;
    if (time < 0) return ease(-time / EMPTY);
    if (time >= DURATION) return 1;
    if (!sum) return time / DURATION;
    const slot = slots[index]!;
    return (slot.before + slot.count * clamp((time - slot.start) / slot.span, 0, 1)) / sum;
  }
  // Without a daily breakdown there is no intermediate count to put on the wheels.
  function amount(level: number) {
    return sum ? total * level : total;
  }
  function pause() {
    state.running = false;
    state.trail = state.time > 0 ? TRAIL : 0;
    motor(false);
    state.time = Math.max(0, state.time);
    describe();
    say('Paused at ' + contributions(Math.round(amount(fraction()))) + '.');
  }
  function press(id: number | string) {
    day.play('lever', 0.65);
    if (isStill()) {
      reset(state.time !== DURATION);
      say(state.time ? contributions(total) + '.' : 'Empty cup.');
      return;
    }
    state.hint = state.finish = state.trail = resume = 0;
    if (state.running) {
      pause();
      return;
    }
    held = id;
    pressed = performance.now();
    if (state.time >= DURATION) {
      state.time = -EMPTY;
      state.index = 0;
    }
    state.running = true;
    describe();
  }
  function release(id: number | string | null, cancel = false) {
    if (held === null || held !== id) return;
    held = null;
    if (state.running && (cancel || performance.now() - pressed >= 235)) {
      pause();
      resume = 1.8;
    }
  }
  function advance(seconds: number) {
    state.time = Math.min(DURATION, state.time + seconds);
    while (state.index + 1 < slots.length && slots[state.index + 1]!.start <= state.time) state.index++;
    if (state.time === DURATION) {
      state.running = false;
      state.finish = DRIPS;
      motor(false);
      say('Shot poured. ' + contributions(total) + '.');
      describe();
    } else motor(state.time >= 0);
  }
  function frame(seconds: number, selected: number | null) {
    if (isStill()) {
      if (state.running) reset(true);
      state.hint = state.finish = state.steam = state.handle = state.trail = resume = 0;
      state.needle = pressure(selected);
      return false;
    }
    state.trail = Math.max(0, state.trail - seconds);
    const crosses = (time: number, mark: number) => time > mark && time - seconds <= mark;
    if (crosses(state.hint, 0.52)) day.play('drip', 0.37);
    if (crosses(state.finish, 1.18) || crosses(state.finish, 0.82)) day.play('drip', 0.32);
    state.hint = Math.max(0, state.hint - seconds);
    state.finish = Math.max(0, state.finish - seconds);
    if (resume > 0) {
      resume = Math.max(0, resume - seconds);
      if (!resume) {
        state.running = true;
        describe();
      }
    }
    if (state.running) advance(seconds);
    const handle = state.running ? 1 : 0;
    state.handle = lerp(state.handle, handle, 1 - Math.exp(-seconds * (state.running ? 14 : 10)));
    if (Math.abs(state.handle - handle) < 0.002) state.handle = handle;
    const aim = pressure(selected);
    state.needle = lerp(state.needle, aim, 1 - Math.exp(-seconds * (state.running ? 44 : 16)));
    if (Math.abs(state.needle - aim) < 0.015) state.needle = aim;
    state.steam = state.finish > 0 ? Math.min(1, state.finish * 1.75) : state.running ? ease(state.time / 5) : 0;
    return !!(
      state.trail ||
      state.hint ||
      state.running ||
      state.finish ||
      resume ||
      state.handle !== handle ||
      state.needle !== aim
    );
  }
  return {
    state,
    reset,
    stop,
    press,
    release,
    frame,
    fraction,
    amount,
    get held() {
      return held;
    },
    suspend() {
      release(held, true);
      motor(false);
    },
  };
}

export type Shot = ReturnType<typeof createShot>;
