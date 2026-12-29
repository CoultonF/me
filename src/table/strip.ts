/* A day cut from paper along the window sill. */
import type { Day } from './day';
import { loadFont } from './dom';
import { createLoop } from './loop';
import { controls } from './strip/controls';
import { landscape } from './strip/landscape';
import { layer, layout } from './strip/paper';
import { createRidge, paintTrail } from './strip/ridge';
import { createWalk } from './strip/walk';
import './strip.css';

export function createStrip(root: HTMLElement, day: Day) {
  const { film, data } = day;
  let today = data.current;
  let dial = today?.dial ?? day.dial;
  let { at, playing, live } = film;
  let pending = false;
  let draw: ReturnType<typeof createWalk> | undefined;
  const motion = { phase: 0, elapsed: 0 };
  const loop = createLoop(
    (dt, now) => draw?.(at, playing, dt, now) ?? false,
    () => !day.openStage,
  );
  const ui = controls(root, day, loop.wake);
  const trail = document.createElement('canvas');

  function repaint() {
    pending = !!day.openStage || !root.clientWidth || !root.clientHeight;
    if (pending) return;
    const size = layout(root, dial);
    const ridge = createRidge(size, dial, today?.readings ?? []);
    ui.place(size, ridge.ground);
    // Leave space for the balloon to clear even a meal above a high peak.
    size.pad += Math.ceil(Math.max(0, ...ui.discs.map(disc => -2 - disc.y)));
    paintTrail(layer(trail, size), size, ridge);
    const background = landscape(
      layer(ui.back, size),
      day,
      size,
      ridge,
      ui.discs.map(disc => disc.x),
      today,
    );
    draw = createWalk(day, ui, size, ridge, layer(ui.front, size), trail, background, today, motion);
    draw(at, playing, 0, performance.now());
    loop.wake();
  }

  function show() {
    const time = film.at;
    const refresh = dial !== day.dial;
    if (!refresh && !pending && at === time && playing === film.playing && live === film.live) return;
    at = time;
    playing = film.playing;
    live = film.live;
    if (refresh) {
      today = data.current;
      dial = today?.dial ?? day.dial;
      ui.setToday(today);
    }
    ui.update(at, playing);
    if (refresh || pending) repaint();
    loop.wake();
  }

  ui.setToday(today);
  ui.update(at, playing);
  void loadFont('700 16px Rubik').then(loop.wake);
  return { show, repaint, wake: loop.wake };
}
