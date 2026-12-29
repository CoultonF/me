/* Cars, the freight train, skiers and the lights across the valley. */
import { clamp, lerp } from '../math';
import { createRandom } from '../paint';
import { GLASS, type Layout } from './layout';
import type { SceneState } from './types';
import { highway, rail, lights, beacons, ski } from './art/valley.json';

const TRAINS = [
  [3.4, 1],
  [8.15, -1],
  [12.3, 1],
  [15.35, -1],
  [18.35, 1],
  [22.6, -1],
] as const;
const RUNS = [425, 505, 597, 705, 830];
export const rails = new Float32Array(rail.flat());

export function trainAt(hour: number): [number, number] | null {
  for (const [start, direction] of TRAINS) {
    const k = (hour - start) / 1.55;
    if (k > 0 && k < 1) return [direction > 0 ? 1350 - k * 2350 : -60 + k * 2350, direction];
  }
  return null;
}

function railHeight(x: number) {
  for (let i = 1; i < rail.length; i++) {
    const from = rail[i - 1]!,
      to = rail[i]!;
    if (x < to[0]! || i === rail.length - 1)
      return lerp(from[1]!, to[1]!, clamp((x - from[0]!) / (to[0]! - from[0]!), 0, 1));
  }
  return 0;
}

const road = highway.slice(1).map((to, i) => {
  const from = highway[i]!;
  return { from, to, length: Math.hypot(to[0]! - from[0]!, to[1]! - from[1]!) };
});
const distance = road.reduce((sum, part) => sum + part.length, 0);
function along(k: number) {
  let remaining = k * distance;
  for (const { from, to, length } of road) {
    if (remaining <= length) {
      const t = remaining / length;
      return [lerp(from[0]!, to[0]!, t), lerp(from[1]!, to[1]!, t)] as const;
    }
    remaining -= length;
  }
  const end = highway.at(-1)!;
  return [end[0]!, end[1]!] as const;
}

// Each point has two groups of four attributes, shared with the lights in the window.
const fixed = [
  ...lights.flatMap(([x, y, r, kind]) => [x!, y!, r!, 0, kind ?? 0, 1, 0, 0]),
  ...beacons.flatMap(([x, y]) => [x!, y!, 2, 0, 3, 1, 0, 0]),
  ...ski.flatMap(([x, y]) => [x!, y!, 2.2, 0, 4, 1, 0, 0]),
];

export function traffic(state: SceneState, train: ReturnType<typeof trainAt>, dark: number) {
  const { hour, traffic, seconds, season } = state;
  const points: number[] = [],
    lamps = dark > 0.01 ? [...fixed] : [];
  for (let i = 0; i < 22; i++) {
    const speed = 0.55 + ((i * 37) % 11) / 40;
    const k = ((((traffic / 3600) * speed + i * 0.137) % 1) + 1) % 1;
    const way = i % 2;
    const [x, roadY] = along(way ? k : 1 - k);
    const y = roadY + (way ? 1.7 : -1.9);
    const busy = (hour > 6 && hour < 23) || i < 5;
    // The road runs behind the brick tower.
    const visible = (half: number) => (busy ? clamp((Math.abs(x - 1203) - 31 - half) / 3, 0, 1) : 0);
    const truck = i % 7 === 3;
    if (dark < 0.96)
      points.push(x, y, truck ? 17 : 9.5, 0, 7, x > 190 && x < 1700 ? 0.92 * visible(truck ? 7 : 4) : 0, i + 1, 0);
    if (dark > 0.01) lamps.push(x, y, 1.7, 0, way ? 6 : 5, visible(1), 0, 0);
  }
  if (dark > 0.01 && train)
    lamps.push(train[0] + (train[1] > 0 ? 4 : 0), railHeight(train[0]) - 18, 2.2, 0, 5, 1, 0, 0);
  if (dark < 0.96 && hour > 9.4 && hour < 21.4 && (season === 'winter' || season === 'summer')) {
    for (let i = 0; i < (season === 'winter' ? 15 : 6); i++) {
      const t = (seconds * (0.021 + (i % 5) * 0.004) + i * 0.381) % 1.25;
      const run = RUNS[i % 5]!;
      if (t < 1)
        points.push(
          603 + (run - 603) * t + Math.sin(t * 26 + i * 2) * 5 * (0.4 + t),
          276 + 92 * t,
          3.6,
          0,
          8,
          Math.min(1, t * 8, (1 - t) * 8),
          i * 3 + 2,
          0,
        );
    }
  }
  return new Float32Array(points.concat(lamps));
}

export function stringLights({ focal, horizon, top, centre, post, mullion, width, sign }: Layout) {
  const scale = focal / GLASS;
  const y = horizon - top * scale - 0.004 * scale,
    radius = Math.max(1.7, 0.0066 * scale);
  const px = (x: number) => centre + x * scale;
  const posts = [
    Math.min(-14, px(-post) - 0.42 * scale),
    px(-post),
    px(-mullion),
    px(mullion),
    px(post),
    Math.max(width + 14, px(post) + 0.42 * scale),
  ];
  const wire: number[] = [],
    bulbs: number[] = [];
  const random = createRandom(24);
  for (let i = 0; i < posts.length - 1; i++) {
    const start = posts[i]!,
      span = posts[i + 1]! - start;
    let sag = Math.min(0.062 * scale, span * 0.15) * (0.9 + random() * 0.2);
    if (i === 2) sag = Math.min(sag, sign.y + sign.height * 0.085 - 3 - radius * 2.6 - y);
    const count = Math.max(2, Math.round(span / (0.084 * scale)));
    const at = (t: number) => y + sag * 4 * t * (1 - t) + sag * 0.1 * Math.sin(t * 9 + i * 2);
    for (let x = 0; x <= span; x += 0.8)
      wire.push(start + x, at(x / span), Math.max(0.5, radius * 0.26), 0, 0, 0, 0, 0);
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5 + (random() - 0.5) * 0.22) / count;
      bulbs.push(start + t * span, at(t) + radius * 1.3, radius, random(), 1, 0, 0, 0);
    }
  }
  return new Float32Array(wire.concat(bulbs));
}
