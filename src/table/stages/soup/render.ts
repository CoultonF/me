// Pack the moving ingredients into two instance buffers, in painting order.
import { isStill } from '../../dom';
import { clamp, ease, lerp } from '../../math';
import { M } from './broth';
import { keys } from './glyphs';
import type { createKitchen, Drop } from './kitchen';
import { pose, type State } from './motion';
import type { Piece, Recipe } from './recipe';

export function hiddenByDrop(p: { x: number; y: number }, drop: Drop) {
  return drop[2] && Math.hypot(p.x, p.y - drop[0]) < drop[1] * 1.8;
}
function flour(o: Piece) {
  if (o.kind === 'carrot') return 3;
  if (o.kind === 'dish') return o.letter === '%' ? 4 : 5;
  if (o.kind === 'letter') return o.tone === 'low' ? 2 : o.tone === 'high' ? 1 : 0;
  return 0;
}
function instance(
  buffer: Float32Array,
  k: number,
  o: Piece,
  x: number,
  y: number,
  h: number,
  a: number,
  z: number,
  opacity: number,
  lifted: boolean,
) {
  buffer[k] = x;
  buffer[k + 1] = y;
  buffer[k + 2] = h;
  buffer[k + 3] = a;
  buffer[k + 4] = z;
  buffer[k + 5] = keys.indexOf(o.letter);
  buffer[k + 6] = flour(o);
  buffer[k + 7] = o.seed;
  buffer[k + 8] = opacity;
  buffer[k + 9] = lifted ? -1 : 0;
  buffer[k + 10] = o.kind === 'carrot' ? 0.925 : 1;
  buffer[k + 11] =
    o.kind === 'dish' ? (o.letter === '%' ? 0.77 : 0.49) : h < 0.09 ? 1.108 : o.letter === '4' ? 0.955 : 1;
}

export function createRenderer({ items, pasta, hand, actions, food, herbs }: Recipe) {
  const pieces = new Float32Array((items.length + 1) * 12),
    lift = new Float32Array(12),
    beads = new Float32Array(herbs.length * 8);
  return (kitchen: ReturnType<typeof createKitchen>, state: State) => {
    const { face, afloat, laid, time, fluid, letters } = state;
    const { drop, spoon, wet, rise, lifted } = pose(state);
    const day = face === 'day',
      loop = face === 'loop';
    let count = 0;
    function add(o: Piece, alpha: number) {
      if (o === lifted) return;
      const w = fluid.wave[Math.floor(((o.y + 1.05) * M) / 2.1) * M + Math.floor(((o.x + 1.05) * M) / 2.1)] ?? 0;
      instance(pieces, count++ * 12, o, o.x, o.y, o.h * (1 + clamp(w, -0.05, 0.05) * 1.9), o.a, o.z, alpha, false);
    }
    if (day) for (const o of food) if (o.letter === '%') add(o, 0.7);
    if (letters) for (const o of pasta) if (o.kind === 'letter' && o.h < 0.1) add(o, letters * (loop ? 0.35 : o.faint));
    if (!day) for (const o of food) add(o, loop ? 0.48 : 1);
    if (loop) for (const o of actions) add(o, 1);
    for (const o of hand) add(o, 1);
    if (letters) for (const o of pasta) if (o.h >= 0.1) add(o, letters);
    if (afloat > 0 && laid > 0) pieces.set([0, 0, 1 / 0.85, 0, afloat, 0, 6, 0.19, afloat, 0, 1, 1], count++ * 12);
    herbs.forEach((p, i) => {
      const k = i * 8;
      beads[k] = p.x;
      beads[k + 1] = p.y;
      beads[k + 2] = p.h * (hiddenByDrop(p, drop) ? 0.001 : 1);
      beads[k + 3] = p.a;
      beads[k + 4] = Number(p.leaf);
      beads[k + 5] = i;
    });
    if (lifted)
      instance(
        lift,
        0,
        lifted,
        spoon[0],
        spoon[1],
        lerp(lifted.h, lifted.kind === 'letter' && lifted.letter === '.' ? 0.5 : 0.214, rise),
        lerp(lifted.a, 0.08, rise),
        1,
        1,
        true,
      );
    kitchen.draw(
      {
        pieces,
        count,
        beads,
        day,
        drop,
        laid,
        time,
        spoon,
        wet,
        lift: lifted ? lift : null,
        steam: isStill() ? 0 : 0.46 * ease(time / 0.56) * ease((3.2 - time) / 0.74),
      },
      fluid,
    );
  };
}
