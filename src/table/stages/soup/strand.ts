// A single texture holds the noodle's distance, time, colour and softened relief.
import { splitAtGaps, type Reading } from '../../data/today';
import { RANGE, toneOf } from '../../glucose';
import { clamp, ease, lerp } from '../../math';
import { DAY, hourOf, type Dial } from '../../time';
import type { Point } from './glyphs';

export interface Strand {
  size: number;
  pixels: Float32Array;
  end: Point;
  tile: HTMLCanvasElement | null;
}

export const tau = Math.PI * 2;
export function angle(at: number) {
  return (hourOf(at) / 24) * tau + Math.PI / 2;
}
export function polar(at: number, r: number): Point {
  const a = angle(at);
  return [r * Math.cos(a), r * Math.sin(a)];
}
export function scaleOf(readings: readonly Reading[]) {
  const step = Math.min(0.059, 0.825 / Math.max(1, ...readings.map(r => r.value)));
  const radius = (value: number) => 0.11 + value * step;
  const range: Point = [radius(RANGE.low), radius(RANGE.high)];
  return { range, compressed: step < 0.059, point: (r: Reading) => polar(r.at, radius(r.value)) };
}

const size = 768,
  half = size / 2;
interface Knot {
  point: Point;
  time: number;
  tone: number;
}

function span(pixels: Float32Array, from: Knot, to: Knot) {
  const [x0, y0] = from.point,
    [x1, y1] = to.point;
  const dx = x1 - x0,
    dy = y1 - y0;
  const inverse = 1 / (dx * dx + dy * dy || 1);
  const low = (a: number, b: number) => Math.max(0, Math.floor(half * (1 + Math.min(a, b))) - 27);
  const high = (a: number, b: number) => Math.min(size, Math.ceil(half * (1 + Math.max(a, b))) + 27);
  const left = low(x0, x1),
    right = high(x0, x1),
    bottom = high(y0, y1);
  for (let y = low(y0, y1); y < bottom; y++)
    for (let x = left; x < right; x++) {
      const k = 4 * (size * y + x),
        u = (x + 0.5) / half - 1 - x0,
        v = (y + 0.5) / half - 1 - y0;
      const f = clamp((u * dx + v * dy) * inverse, 0, 1);
      const d = (u - dx * f) ** 2 + (v - dy * f) ** 2;
      if (d < pixels[k]!) {
        pixels[k] = d;
        pixels[k + 1] = lerp(from.time, to.time, f);
        pixels[k + 2] = lerp(from.tone, to.tone, ease(f));
      }
    }
}

function soften(pixels: Float32Array) {
  const row = size * 4;
  for (let i = 0; i < pixels.length; i += 4) pixels[i] = Math.sqrt(pixels[i]!);
  for (let i = row * 3; i < pixels.length - row * 3; i += 4) {
    if (pixels[i]! > 0.054) continue;
    let sum = 0;
    for (let j = i - 3 * row; j <= i + 3 * row; j += row)
      sum +=
        pixels[j - 12]! +
        pixels[j - 8]! +
        pixels[j - 4]! +
        pixels[j]! +
        pixels[j + 4]! +
        pixels[j + 8]! +
        pixels[j + 12]!;
    pixels[i + 3] = sum / 49;
  }
}

function smoothKnots(group: Reading[], point: (r: Reading) => Point) {
  const original = group.map(point);
  let knots = original;
  // Round off little bends, always within .008 of the reading.
  for (let pass = 0; pass < 5; pass++)
    knots = knots.map(([x, y], i): Point => {
      const a = knots[i - 1],
        b = knots[i + 1],
        v = original[i]!;
      if (!a || !b || group[i + 1]!.at - group[i - 1]!.at > 800) return v;
      const dx = (a[0] + 2 * x + b[0]) / 4 - v[0],
        dy = (a[1] + 2 * y + b[1]) / 4 - v[1];
      const weight = 0.008 / Math.max(0.008, Math.hypot(dx, dy));
      return [v[0] + dx * weight, v[1] + dy * weight];
    });
  return knots;
}

export function createStrand(readings: readonly Reading[], dial: Dial, point: (r: Reading) => Point): Strand | null {
  if (!readings.length) return null;
  const pixels = new Float32Array(size * size * 4);
  for (let i = 0; i < pixels.length; i += 4) pixels[i] = 0.005;
  const colours = { high: 1, low: -1, in: 0 };
  const first = readings[0]!,
    last = readings.at(-1)!;
  const end = point(last);
  for (const group of splitAtGaps(readings)) {
    const knots = smoothKnots(group, point);
    const path = group.map((r, i) => ({
      point: knots[i]!,
      time: (r.at - dial.start) / DAY,
      tone: colours[toneOf(r.value)],
    }));
    if (group[0] === first && first.at - dial.start < 450)
      path.unshift({ ...path[0]!, point: point({ ...first, at: dial.start }), time: 0 });
    if (group.at(-1) === last && dial.now - last.at < 450)
      path.push({ ...path.at(-1)!, point: point({ ...last, at: dial.now }), time: 1 });
    if (path.length === 1) span(pixels, path[0]!, path[0]!);
    for (let i = 1; i < path.length; i++) span(pixels, path[i - 1]!, path[i]!);
  }
  soften(pixels);
  return { size, pixels, end, tile: null };
}
