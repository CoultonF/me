// One piece per reading, with a destination on each face.
import type { Today, Reading, Bolus } from '../../data/today';
import { toneOf, type Tone } from '../../glucose';
import { createRandom } from '../../paint';
import { dishes } from './dishes';
import { carrots, stars, thin } from './doses';
import { layout, type Face, type Pose, type Lettered } from './layout';
import { scatter } from './pool';
import { scaleOf, tau, angle } from './strand';

// Grain and waterline belong to the die even when a different reading wears it.
const grain: Record<string, number> = {
  P: 0.83163558,
  U: 0.18501832,
  W: 0.10926004,
  H: 0.42922977,
  N: 0.00800833,
  C: 0.85633211,
  O: 0.68090268,
  L: 0.06361047,
  4: 0.02388592,
  2: 0.79490358,
  8: 0.42950021,
  '^': 0.84857668,
  7: 0.25177444,
  '.': 0.14130436,
};
const phrase =
  'IAMATYPEONEDIABETIC.ITHINKWHATPEOPLEDONTUNDERSTANDABOUTTYPEONEDIABETESISHOWSERIOUSITISANDHOWHARDITCANBE.IHAVEHADTOFIGUREOUTHOWTOBALANCETHETHINGSTHATCANIMPACTDIABETES.MYSCHEDULEMYACTIVITYMYINSULINWHATIEATWHENIEATTOCONTROLBLOODGLUCOSELEVELS.WEARENOTWAITINGCGMTIRHR';

type Ingredient =
  | { kind: 'letter'; data: Reading | null; tone: Tone; faint: number }
  | { kind: 'carrot'; data: Bolus }
  | { kind: 'star'; data: { at: number; units: number | null } }
  | { kind: 'dish' };

type Targets = Record<Face, Pose>;
export type Piece = Ingredient & {
  letter: string;
  seed: number;
  targets: Targets;
  to: Pose;
  x: number;
  y: number;
  h: number;
  a: number;
  z: number;
  vx: number;
  vy: number;
  va: number;
  arc: number | null;
};
function piece(ingredient: Ingredient, letter: string, seed: number, targets: Targets): Piece {
  const [x, y, h, a, z] = targets.plain;
  return { ...ingredient, letter, seed, targets, to: targets.plain, x, y, h, a, z, vx: 0, vy: 0, va: 0, arc: null };
}

function garnish() {
  const random = createRandom(249);
  const herbs = Array.from({ length: 124 }, (_, i) => {
    const a = random() * tau,
      leaf = i >= 94;
    let r = 0.944 * Math.sqrt(random());
    if (leaf && r < 0.47) r += 0.46;
    if (leaf && Math.abs(Math.sin(a) * r) < 0.34) r = Math.max(0.804, r);
    if (!leaf && r > 0.68 && i % 2) r *= 0.55;
    return {
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      r,
      a: random() * tau,
      h: leaf ? 0.026 + 0.046 * random() : 0.008 + 0.034 * random() ** 2.21,
      leaf,
    };
  });
  const food = dishes.map(([letter, ...pose]) => {
    const [x, y, h] = pose,
      k = 0.888 / Math.hypot(x, y);
    const day: Pose = [x * k, y * k, h * 0.7, Math.atan2(y, x) + Math.PI / 2, 0.91];
    return piece({ kind: 'dish' }, letter, random(), { plain: pose, lunch: pose, now: pose, day, loop: pose });
  });
  return { herbs, food };
}

export function recipe(today: Today, now: number) {
  const random = createRandom(728);
  const { labels, main, needed } = layout(today, now);
  const readings = thin(today.readings, 300);
  const scale = scaleOf(today.readings);
  const slices = carrots(today.insulin.byHand, scale.compressed ? today.readings.map(scale.point) : []);
  const offset = labels.length ? Math.max(0, readings.length - needed.length) : phrase.length;
  const letters = [...phrase.repeat(Math.ceil(offset / phrase.length)).slice(0, offset), ...needed];
  const faces = Object.values(main).filter(face => face.size);
  const slots = scatter(letters, slices, faces, offset);
  const pasta = letters.map((letter, i) => {
    const data = readings[i] ?? null,
      slot = slots[i]!;
    const spin = tau * random(),
      depth = slot.up ? 0.34 + 0.24 * random() : 0.05;
    const plain: Pose = [slot.x, slot.y, slot.h, spin, depth];
    const target = (face: Lettered): Pose =>
      main[face].get(i - offset) ?? (face === 'loop' ? [slot.x, slot.y, slot.h, spin, 0.055] : plain);
    const day: Pose = data
      ? [...scale.point(data), 0.055, angle(data.at) + Math.PI / 2, i === readings.length - 1 ? 0.997 : 0.945]
      : plain;
    return piece(
      { kind: 'letter', data, tone: data ? toneOf(data.value) : 'in', faint: slot.up ? 1 : 0.4 },
      letter,
      i >= offset && grain[letter] !== undefined ? grain[letter] : random(),
      { plain, lunch: target('lunch'), now: target('now'), day, loop: target('loop') },
    );
  });
  // Keep carrot grain and rotation independent of the number of letters.
  const sliceRandom = createRandom(303448809);
  const hand = slices.map(({ dose, x, y, radius, edge, loop }) => {
    const seed = sliceRandom();
    const pose = (x: number, y: number): Pose => [x, y, radius * 2, 0.6 * sliceRandom() - 0.3, 0.98];
    const lunch = pose(x, y);
    return piece({ kind: 'carrot', data: dose }, '.', seed, {
      plain: lunch,
      lunch,
      now: pose(x, y),
      day: pose(...edge),
      loop: [loop.x, loop.y, loop.radius * 2, 0.6 * sliceRandom() - 0.3, 0.98],
    });
  });
  const actions = stars(
    today.insulin,
    slices.map(s => s.loop),
    sliceRandom,
  ).map(({ data, pose, seed }) =>
    piece({ kind: 'star', data }, '*', seed, { plain: pose, lunch: pose, now: pose, loop: pose, day: pose }),
  );
  const { herbs, food } = garnish();
  const items = [...pasta, ...hand, ...actions, ...food];
  const marks = [...pasta.slice(0, readings.length), ...hand];
  const clockMarks = [...marks, ...actions];
  return { labels, scale, pasta, hand, actions, herbs, food, items, marks, clockMarks, count: readings.length };
}
export type Recipe = ReturnType<typeof recipe>;
