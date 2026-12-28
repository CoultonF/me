// Small pasta fills the widest spaces between the other ingredients.
import { createRandom } from '../../paint';
import type { Pose } from './layout';
import { dishes } from './dishes';
import { RUDE } from './words';

export interface Circle {
  x: number;
  y: number;
  radius: number;
}
interface Slot {
  x: number;
  y: number;
  h: number;
  up: boolean;
}

const obstacles = dishes.map(([letter, x, y, h, a]) => ({
  x,
  y,
  cos: Math.cos(a),
  sin: Math.sin(a),
  length: h * 0.78,
  width: h * (letter === '%' ? 0.34 : 0.19),
}));

function dishGap(x: number, y: number) {
  let gap = 1;
  for (const dish of obstacles) {
    const dx = x - dish.x,
      dy = y - dish.y;
    const along = Math.abs(dx * dish.cos + dy * dish.sin) - dish.length;
    const across = Math.abs(dy * dish.cos - dx * dish.sin) - dish.width;
    gap = Math.min(gap, Math.max(along, across));
  }
  return gap;
}
function inside(x: number, y: number) {
  return (
    (x / 0.811) ** 2 + (y / 0.43) ** 2 < 1 ||
    (Math.abs(x) < 0.704 && Math.abs(y) < 0.365) ||
    x * x + (y + 0.345) ** 2 < 0.19 ** 2 ||
    (Math.abs(x) < 0.48 && y > -0.8 && y < -0.4)
  );
}

export function scatter(letters: string[], carrots: Circle[], faces: Map<number, Pose>[], offset: number) {
  const random = createRandom(102);
  const xs: number[] = [],
    ys: number[] = [];
  // A bowl with many carrots rejects most candidates. Count usable ones.
  const target = Math.max(120, Math.ceil(letters.length * 1.6));
  for (let i = 0; xs.length < target && i < 16000; i++) {
    const a = random() * Math.PI * 2,
      r = Math.sqrt(random()) * 0.955,
      x = r * Math.cos(a),
      y = r * Math.sin(a);
    if ((faces.length && inside(x, y)) || dishGap(x, y) < 0.006) continue;
    if (carrots.some(c => (x - c.x) ** 2 + (y - c.y) ** 2 < (c.radius + 0.045) ** 2)) continue;
    xs.push(x);
    ys.push(y);
  }
  const up = letters.map((letter, i) => i % 3 === 1 && letter !== '.');
  const order = letters.map((_, i) => i).sort((a, b) => Number(up[b]) - Number(up[a]));
  const gaps = new Float64Array(xs.length).fill(1);
  // Cycle through a little noise so the widest gaps do not make a regular grid.
  const noise = Float32Array.from({ length: 1024 }, () => 0.62 + 0.38 * random());
  const slots: Slot[] = [];
  let surface = true;
  for (const i of order) {
    if (surface && !up[i]) {
      for (let j = 0; j < gaps.length; j++) gaps[j] = Math.min(gaps[j]! * 1.6, 0.012);
      surface = false;
    }
    let best = -1,
      pick = 0;
    for (let j = 0; j < xs.length; j++) {
      const score = gaps[j]! * noise[(j + i * 31) & 1023]!;
      if (score > best) {
        best = score;
        pick = j;
      }
    }
    const x = xs[pick]!,
      y = ys[pick]!;
    slots[i] = { x, y, h: surface ? 0.07 + 0.016 * random() : 0.046 + 0.014 * random(), up: surface };
    for (let j = 0; j < xs.length; j++) {
      const u = xs[j]!,
        v = ys[j]!;
      gaps[j] = Math.min(gaps[j]!, (x - u) ** 2 + (y - v) ** 2);
    }
  }
  tidy(letters, slots, faces.length ? faces : [new Map()], offset);
  return slots;
}

interface Floating {
  index: number;
  letter: string;
  x: number;
  y: number;
}
const words = new Set(RUDE);
const starts = new Set(RUDE.flatMap(word => Array.from(word, (_, i) => word.slice(0, i + 1))));

function accidentalWord(floating: Floating[]) {
  function follow(p: Floating, down: boolean, soFar: string, loose: number): number {
    const text = soFar + p.letter;
    if (!starts.has(text)) return -1;
    if (p.index >= 0) loose = p.index;
    if (words.has(text)) return loose;
    for (const q of floating) {
      const dx = q.x - p.x,
        dy = q.y - p.y;
      if (dx * dx + dy * dy >= 0.235 ** 2) continue;
      if (down ? dy > 0.02 && Math.abs(dx) < 0.75 * dy : dx > 0.02 && Math.abs(dy) < 0.75 * dx) {
        const hit = follow(q, down, text, loose);
        if (hit >= 0) return hit;
      }
    }
    return -1;
  }
  for (const p of floating)
    for (const down of [false, true]) {
      const hit = follow(p, down, '', -1);
      if (hit >= 0) return hit;
    }
  return -1;
}

function tidy(letters: string[], slots: Slot[], faces: Map<number, Pose>[], offset: number) {
  // Swap places with a submerged letter that cannot form a word. This preserves reading order.
  for (const face of faces) {
    for (;;) {
      const floating: Floating[] = [];
      slots.forEach(({ x, y, up }, index) => {
        const main = face.get(index - offset),
          letter = letters[index]!;
        if (main) floating.push({ letter, x: main[0], y: main[1], index: -1 });
        else if (up) floating.push({ letter, x, y, index });
      });
      const hit = accidentalWord(floating);
      if (hit < 0) break;
      const spare = slots.findIndex((p, i) => !p.up && !RUDE.some(word => word.includes(letters[i]!)));
      if (spare < 0) slots[hit]!.up = false;
      else [slots[hit], slots[spare]] = [slots[spare]!, slots[hit]!];
    }
  }
}
