// Slices for doses by hand, stars for automatic doses and changes of rate.
import type { Bolus, Insulin } from '../../data/today';
import { clamp } from '../../math';
import type { Random } from '../../paint';
import { dishes, rests } from './dishes';
import { distance, type Point } from './glyphs';
import type { Pose } from './layout';
import type { Circle } from './pool';
import { polar, tau } from './strand';

export function thin<T>(values: readonly T[], limit: number): readonly T[] {
  if (values.length <= limit) return values;
  return Array.from({ length: limit }, (_, i) => values[Math.round((i * (values.length - 1)) / (limit - 1))]!);
}

function gap(x: number, y: number, placed: Circle[]) {
  let clearance = 1;
  for (const p of placed) {
    const dx = x - p.x,
      dy = y - p.y;
    clearance = Math.min(clearance, Math.sqrt(dx * dx + dy * dy) - p.radius);
  }
  return clearance;
}

// Measure to the actual bends, so a slice can nestle in a curl of noodle.
function room(x: number, y: number) {
  let free = Math.min(
    0.987 - Math.hypot(x, y),
    Math.max(Math.abs(x) - 0.69, Math.abs(y) - 0.34),
    Math.max(Math.abs(x) - 0.43, Math.abs(y + 0.63) - 0.13),
  );
  for (const [letter, u, v, h, a] of dishes) {
    const dx = x - u,
      dy = y - v;
    if (Math.abs(dx) > h + free || Math.abs(dy) > h + free) continue;
    const c = Math.cos(a),
      s = Math.sin(a);
    const d = distance(letter, (dx * c + dy * s) / h, (dy * c - dx * s) / h, 0.022);
    free = Math.min(free, (d - (letter === '%' ? 0.094 : 0.06)) * h);
  }
  return free;
}

function rim() {
  const candidates: Circle[] = [];
  for (let i = 0; i < 192; i++) {
    const a = (tau * i) / 192;
    for (let r = 0.975; r > 0.51; r -= 0.025) {
      const x = r * Math.cos(a),
        y = r * Math.sin(a),
        radius = room(x, y);
      if (radius > 0.01) candidates.push({ x, y, radius });
    }
  }
  return candidates;
}

function resting(radius: number, index: number, placed: Circle[], candidates: Circle[]) {
  const preferred = rests[index];
  if (preferred && Math.min(room(...preferred), gap(...preferred, placed)) >= radius + 0.005)
    return { x: preferred[0], y: preferred[1], radius };
  if (!candidates.length) candidates.push(...rim());
  let best = -Infinity,
    choice = { x: 0, y: 0, radius: 0 };
  for (const p of candidates) {
    const free = Math.min(p.radius, gap(p.x, p.y, placed)) - 0.006;
    const score = Math.min(radius, free) + 0.012 * (p.x * p.x + p.y * p.y);
    if (score > best) {
      best = score;
      choice = { x: p.x, y: p.y, radius: clamp(free, 0.009, radius) };
    }
  }
  return choice;
}

const lanes = [0.902, 0.857, 0.905, 0.855, 0.872, 0.761, 0.911, 0.694, 0.858];
function timed(at: number, radius: number, index: number, placed: Circle[]) {
  const lane = Math.min(lanes[index] ?? 0.902, 0.98 - radius);
  let best = -Infinity,
    result = polar(at, lane);
  for (let j = 0; j < 56; j++) {
    const r = j === 0 ? lane : 0.98 - radius - (j - 1) * 0.01;
    const [x, y] = polar(at, r);
    const free = Math.min(
      gap(x, y, placed),
      Math.max(Math.abs(x) - 0.66, Math.abs(y) - 0.25),
      Math.max(Math.abs(x) - 0.41, Math.abs(y + 0.58) - 0.13),
    );
    if (free >= radius + 0.006) return { x, y, radius };
    if (free > best) {
      best = free;
      result = [x, y];
    }
  }
  return { x: result[0], y: result[1], radius: clamp(best - 0.004, 0.009, radius) };
}

function onEdge({ x, y, radius }: Circle, index: number, placed: Circle[], noodle: Point[]): Point {
  const r = 0.974 - radius,
    k = r / Math.hypot(x, y);
  const preferred: Point =
    index === 1 && radius < 0.06 ? [0.022, -0.922] : index === 7 && radius < 0.04 ? [-0.046, 0.944] : [x * k, y * k];
  const start = Math.atan2(y, x);
  let best = -Infinity,
    choice = preferred;
  // On a high day the noodle itself can reach the rim.
  for (let j = 0; j <= 360; j++) {
    const a = start + (Math.ceil(j / 2) * (j % 2 ? 1 : -1) * tau) / 180;
    const p: Point = j ? [r * Math.cos(a), r * Math.sin(a)] : preferred;
    const free = gap(...p, placed);
    if (free < radius + 0.005) continue;
    let distance = 1;
    for (const [u, v] of noodle) distance = Math.min(distance, (p[0] - u) ** 2 + (p[1] - v) ** 2);
    if (distance > (radius + 0.035) ** 2) return p;
    if (distance > best) {
      choice = p;
      best = distance;
    }
  }
  return choice;
}

export function carrots(hand: readonly Bolus[], noodle: Point[]) {
  const doses = hand
    .toSorted((a, b) => b.units - a.units)
    .slice(0, 16)
    .sort((a, b) => a.at - b.at);
  const candidates: Circle[] = [],
    rest: Circle[] = [],
    loop: Circle[] = [];
  const slices = doses.map((dose, i) => ({ dose, i, radius: 0.041 * Math.sqrt(dose.units) }));
  for (const { i, radius, dose } of slices.toSorted((a, b) => b.radius - a.radius)) {
    rest[i] = resting(radius, i, rest.filter(Boolean), candidates);
    loop[i] = timed(dose.at, rest[i]!.radius, i, loop.filter(Boolean));
  }
  const edgePositions: Circle[] = [];
  return slices.map(({ dose, i }) => {
    const { x, y, radius } = rest[i]!;
    const edge = onEdge(rest[i]!, i, edgePositions, noodle);
    edgePositions.push({ x: edge[0], y: edge[1], radius });
    return { dose, x, y, radius, edge, loop: loop[i]! };
  });
}

export function stars(insulin: Insulin, placed: Circle[], random: Random) {
  const events = [...insulin.automatic, ...insulin.adjustments.map(at => ({ at, units: null }))].sort(
    (a, b) => a.at - b.at,
  );
  return thin(events, 200).map(data => {
    const [ax, ay] = polar(data.at, 1);
    let best = -Infinity,
      free = 0,
      x = 0,
      y = 0;
    for (let j = 0; j < 42; j++) {
      const r = 0.965 - j * 0.012,
        u = ax * r,
        v = ay * r;
      const clearance = Math.min(
        0.057 - random() * 0.01,
        gap(u, v, placed),
        Math.max(Math.abs(u) - 0.71, Math.abs(v) - 0.252),
        Math.max(Math.abs(u) - 0.43, Math.abs(v + 0.57) - 0.135),
      );
      const score = clearance - Math.max(0, j - 14) * 0.0013;
      if (score > best) {
        x = u;
        y = v;
        best = score;
        free = clearance;
      }
    }
    const diameter = clamp(2 * free, 0.026, data.units === null ? 0.042 : 0.048);
    const pose: Pose = [x, y, diameter, random() * tau, 0.98];
    placed.push({ x, y, radius: diameter * 0.51 });
    return { data, pose, seed: random() };
  });
}
