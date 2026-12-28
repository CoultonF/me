// Blue enamel, six hours of glucose round the rim, and a drop of dressing per unit.
import { context2d, createCanvas } from '../../dom';
import { splitAtGaps, type Reading } from '../../data/today';
import { RANGE, TONE_COLOURS, toneOf } from '../../glucose';
import { clamp, lerp } from '../../math';
import { grain } from '../../paint';
import { brushes, circle, type Brushes } from './brushes';
import { dressing, longestGap, startAngle, sweep, type Evening } from './evenings';
import { salmon } from './salmon';
import { leftovers } from './leftovers';

function enamel({ arc, oval, between, pick }: Brushes) {
  oval('#142d5b', 0, 2, 445);
  oval('#1f4588', 0, -2, 444);
  arc('#4678b0', 0, 0, 439, 3.15, 5.77, 9);
  arc('#9bc3da', 0, 0, 441, 3.61, 4.28, 4);
  oval('#afc1ce', 0, -3, 427);
  oval('#f3f6f8', 0, -6, 424);
  arc('#fffefa', 0, 2, 421, 2.99, 5.6, 11);
  arc('#dae4e6', 0, -3, 419, 0.04, 2.79, 6);
  oval('#c7d3dc', 0, 0, 312);
  oval('#e1e6e6', 1, 6, 308);
  oval('#fffdf3', 1, 11, 303);
  arc('#f8f6ee', 0, 6, 301, 3.58, 5.72, 7);
  // Sparse bristle marks in the enamel, mostly along the darker edge.
  for (let k = 0; k < 430; k++) {
    const t = between(0, circle),
      rad = k % 2 ? between(419, 443) : between(291, 313);
    arc(pick(['#fffdf850', '#587da826', '#fffdf82b']), 0, 0, rad, t, t + between(0.005, 0.077), between(0.4, 2.7));
  }
}

function flower({ g, path, oval, at }: Brushes) {
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    path('#24548b', 'M21 361Q116 364 202 309', 4);
    for (let j = 0; j < 5; ++j) {
      at(48 + j * 32, 360 - j * j * 2.15 - j * 1.7, -0.11 - j * 0.092, 1, () => {
        path('#315d9c', 'M0 0Q6 -23 27 -23Q20 -5 0 0M13 0Q29 1 39 16Q20 17 13 0');
      });
    }
    g.restore();
  }
  for (let j = 0; j < 6; j++)
    at(0, 361, (j * circle) / 6, 1, () => {
      oval('#2a559a', 0, 16, 6, 11);
    });
  oval('#e7a02e', 0, 361, 7);
}

function join({ g, line, between }: Brushes, { angle, radius }: Evening, from: Reading, to: Reading) {
  const steps = Math.ceil((to.at - from.at) / 60);
  let x = radius(from.value) * Math.cos(angle(from.at));
  let y = radius(from.value) * Math.sin(angle(from.at));
  let previous = from.value;
  for (let step = 1; step <= steps; step++) {
    const fraction = step / steps;
    const turn = angle(lerp(from.at, to.at, fraction));
    const value = lerp(from.value, to.value, fraction);
    const distance = radius(value) + (step < steps ? between(-0.85, 0.85) : 0);
    g.beginPath();
    g.moveTo(x, y);
    x = distance * Math.cos(turn);
    y = distance * Math.sin(turn);
    g.lineTo(x, y);
    line(TONE_COLOURS[toneOf((previous + value) / 2)], between(10, 12));
    previous = value;
  }
}

function trace(brush: Brushes, dinner: Evening) {
  const { arc, at, oval, path } = brush;
  const { angle, radius, points } = dinner;
  if (!points.length) return;
  const inner = radius(RANGE.low),
    outer = radius(RANGE.high);
  arc('#d9ead6', 0, 0, (inner + outer) / 2, startAngle, startAngle + sweep, outer - inner);
  for (let mark = 0; mark <= 24; mark++) {
    at(0, 0, startAngle + (mark * sweep) / 24, 1, () => {
      if (mark % 4) oval('#6e91a3', 392, 0, 2.7);
      else path('#244c89', 'M388 0L400 -5L407 0L400 5Z');
    });
  }
  for (const run of splitAtGaps(points, longestGap(dinner))) {
    run.forEach((point, i) => {
      const next = run[i + 1];
      if (next) join(brush, dinner, point, next);
      if (i === 0 || !next) {
        const turn = angle(point.at),
          distance = radius(point.value);
        oval(TONE_COLOURS[toneOf(point.value)], distance * Math.cos(turn), distance * Math.sin(turn), 10);
      }
    });
  }
}

function drops({ at, path, oval, between }: Brushes, dinner: Evening) {
  const oil = dressing(dinner);
  if (!oil) return;
  const { turn, scale, columns, units } = oil;
  at(0, 0, turn, 1, () => {
    for (let i = 0; i < Math.ceil(units); i++) {
      const row = Math.floor(i / columns);
      const x = (((i % columns) - (columns - 1) / 2) * 31 + (row % 2 ? 9 : -5)) * scale;
      const y = -290 + row * 30 * scale;
      const portion = units - i >= 1 ? 1 : clamp(Math.sqrt(units - i), 0.48, 0.85);
      at(x, y, between(-0.29, 0.29), scale * portion, () => {
        path('#a9560e', 'M0 -17Q25 12 1 15Q-24 13 0 -17');
        path('#ee9811', 'M0 -17Q20 10 0 12Q-21 13 0 -17');
        oval('#ffcf16', -1, 3, 9);
        oval('#fff7b3', -4, 0, 3, 6, 0.53);
      });
    }
  });
}

export function plate(dinner: Evening) {
  const canvas = createCanvas(900, 900);
  const g = context2d(canvas);
  g.translate(450, 450);
  const variation = Number(dinner.date.slice(-2)) % 3;
  const seed = dinner.kind === 'served' ? 718 : 712 + variation;
  enamel(brushes(g, seed));
  const brush = brushes(g, seed);
  trace(brush, dinner);
  flower(brush);
  if (dinner.kind === 'served') {
    salmon(brush);
    drops(brush, dinner);
  } else leftovers(brush, variation);
  g.resetTransform();
  g.beginPath();
  g.arc(450, 450, 442, 0, circle);
  g.clip();
  grain(g, 900, 900, 0.46);
  return canvas;
}
