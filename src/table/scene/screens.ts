/* The corners of each little picture, projected onto its object. */
import { CELLS, type Cell } from '../small-screens';
import { objects } from './art/objects.json';
import type { Item, Layout } from './layout';

type Screen = 'watch' | keyof typeof CELLS;
const whole: Cell = { x: 0, y: 0, width: 1, height: 1 };
export function screens(
  layout: Layout,
  item: Item,
  laptopOn: boolean,
  draw: (name: Screen, cell: Cell, corners: Float32Array<ArrayBuffer>) => void,
) {
  const project = (name: Screen, points: number[][]) => {
    const scale = layout.focal / item.z;
    const corners = new Float32Array(8);
    points.forEach(([x, y], i) => {
      corners[2 * i] = layout.centre + (item.x + x! * item.size) * scale;
      corners[2 * i + 1] = layout.horizon - (item.base + y! * item.size) * scale;
    });
    draw(name, name === 'watch' ? whole : CELLS[name], corners);
  };
  switch (item.name) {
    case 'machine':
      project('count', objects.machine.screens.count);
      break;
    case 'watch':
      project('watch', objects.watch.screens.screen);
      break;
    case 'laptop':
      if (laptopOn) project('laptop', objects.laptop.screens.screen);
      break;
    case 'calendar':
      for (const name of ['tens', 'ones', 'month'] as const) project(name, objects.calendar.screens[name]);
  }
}
