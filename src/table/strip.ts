/* A day cut from paper along the window sill. */
import type { Today } from './data/today';
import type { Day } from './day';
import { loadFont } from './dom';
import { createLoop } from './loop';
import { controls } from './strip/controls';
import { landscape } from './strip/landscape';
import { layer, layout } from './strip/paper';
import { createRidge, paintTrail } from './strip/ridge';
import { createWalk } from './strip/walk';
import './strip.css';

export interface Strip {
  show(at: number, playing: boolean): void;
  setToday(today: Today | null): void;
  resize(): void;
  repaint(): void;
}

export function createStrip(root: HTMLElement, day: Day): Strip {
  let today: Today | null = null;
  let { at, playing } = day.film;
  let resting = false;
  let draw: ReturnType<typeof createWalk> | undefined;
  const loop = createLoop(
    (dt, now) => draw?.(at, playing, dt, now) ?? false,
    () => !day.openStage,
  );
  const ui = controls(root, day, loop.wake);
  const trail = document.createElement('canvas');

  function repaint() {
    if (!root.clientWidth || !root.clientHeight) return;
    const size = layout(root, day.dial);
    const ridge = createRidge(size, day.dial, today?.readings ?? []);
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
    draw = createWalk(day, ui, size, ridge, layer(ui.front, size), trail, background, today);
    draw(at, playing, 0, performance.now());
    loop.wake();
  }

  function setToday(value: Today | null) {
    today = value;
    ui.setToday(today);
    repaint();
  }

  function show(time: number, on: boolean) {
    if (time === at && on === playing && !resting && !day.openStage) return;
    resting = day.openStage !== null;
    if (at !== time || playing !== on) {
      at = time;
      playing = on;
      ui.update(at, playing);
    }
    if (!resting) loop.wake();
  }

  setToday(null);
  void loadFont('700 16px Rubik').then(loop.wake);
  return { show, setToday, resize: repaint, repaint };
}
