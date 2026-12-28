/* The edge of the paper, the low lakes and the coloured trail revealed behind the walker. */
import { readingAt, splitAtGaps, type Reading } from '../data/today';
import { RANGE, TONE_COLOURS, toneOf } from '../glucose';
import { clamp, lerp } from '../math';
import { DAY, type Dial } from '../time';
import { brushes, type Layout } from './paper';

interface Point {
  x: number;
  y: number;
  value: number;
  along: number;
}

function lowPoints(readings: readonly Reading[]) {
  const lows: Reading[] = [];
  for (const stretch of splitAtGaps(readings)) {
    let low: Reading | null = null;
    for (const reading of stretch) {
      if (reading.value < RANGE.low) {
        if (!low || reading.value < low.value) low = reading;
      } else if (low) {
        lows.push(low);
        low = null;
      }
    }
    if (low) lows.push(low);
  }
  return lows;
}

export function createRidge({ width, height, xAt }: Layout, dial: Dial, readings: readonly Reading[]) {
  const highest = Math.max(0, ...readings.map(point => point.value));
  const slope = Math.min(0.071, 0.8 / Math.max(1, highest - 2.5));
  const level = (value: number) => height * (0.94 - slope * (value - 2.5));
  const project = ({ at, value }: Reading): Point => ({ x: xAt(at), y: level(value), value, along: dial.along(at) });
  const lakes = lowPoints(readings)
    .map(project)
    .sort((a, b) => a.x - b.x);
  const points = readings.map(project);
  const latest = readingAt(readings, dial.now);
  // Extend the cut to the flag, keeping the sample time for the gap test.
  if (latest && latest.at < dial.now)
    points.push({ ...project(latest), x: xAt(dial.now), along: dial.seam - (dial.now - latest.at) });
  points.sort((a, b) => a.x - b.x || a.along - b.along);
  // The two ends join at 4 AM. Carry the neighbouring sample over each edge for a continuous cut.
  if (points.length) {
    const first = points[0]!;
    const last = points.at(-1)!;
    points.unshift({ ...last, x: last.x - width, along: last.along - DAY });
    points.push({ ...first, x: first.x + width, along: first.along + DAY });
  }
  const empty = height * 0.78;
  const edge = points.length ? points.flatMap(({ x, y }) => [x, y]) : [-4, empty, width + 4, empty];
  function ground(x: number) {
    if (!points.length) return empty;
    let left = 0;
    let right = points.length - 1;
    while (right - left > 1) {
      const middle = (left + right) >> 1;
      if (points[middle]!.x <= x) left = middle;
      else right = middle;
    }
    const a = points[left]!,
      b = points[right]!;
    return b.x === a.x ? b.y : lerp(a.y, b.y, clamp((x - a.x) / (b.x - a.x), 0, 1));
  }
  return { points, edge, lakes, ground, ice: level(RANGE.high) };
}

export type Ridge = ReturnType<typeof createRidge>;

export function paintTrail(g: CanvasRenderingContext2D, { scale }: Layout, { points }: Ridge) {
  const { line } = brushes(g);
  const thickness = scale === 1 ? 2.4 : 3.2;
  function stroke(piece: Point[]) {
    const first = piece[0]!;
    let tone = toneOf(first.value);
    let run = [first.x, first.y];
    if (piece.length === 1) run.push(first.x, first.y);
    g.save();
    g.translate(0, 0.55);
    line('#16313c', thickness + 1.55, piece.length === 1 ? run : piece.flatMap(({ x, y }) => [x, y]));
    g.restore();
    for (let i = 1; i < piece.length; i++) {
      const { x, y, value } = piece[i]!;
      const next = toneOf(value);
      if (next !== tone) {
        // Change colour halfway between samples, just where the balloon changes its number.
        const previous = piece[i - 1]!;
        const middle = [(x + previous.x) / 2, (y + previous.y) / 2];
        line(TONE_COLOURS[tone], thickness, run.concat(middle));
        run = middle;
        tone = next;
      }
      run.push(x, y);
    }
    line(TONE_COLOURS[tone], thickness, run);
  }
  let piece: Point[] = [];
  for (const point of points) {
    const previous = piece.at(-1);
    if (previous && point.along - previous.along > 1800) {
      stroke(piece);
      piece = [];
    }
    piece.push(point);
  }
  if (piece.length) stroke(piece);
}
