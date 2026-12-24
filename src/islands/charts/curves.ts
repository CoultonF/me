/** SVG path data for series. The curves are the d3-shape ones that Recharts uses. */

export interface Point {
  x: number;
  y: number;
}

export type CurveType = 'linear' | 'monotone' | 'natural' | 'stepAfter';

const round = (value: number) => Math.round(value * 1000) / 1000;
const at = (x: number, y: number) => `${round(x)},${round(y)}`;

/** Bézier segments between the points, from the control points to the right and to the left of each segment. */
function bezier(points: Point[], controls: (from: Point, to: Point, i: number) => readonly [Point, Point]): string {
  return points
    .slice(1)
    .map((to, i) => {
      const [a, b] = controls(points[i]!, to, i);
      return `C${at(a.x, a.y)},${at(b.x, b.y)},${at(to.x, to.y)}`;
    })
    .join('');
}

/** Steffen's interpolation: smooth, and never overshoots the data. */
function monotone(all: Point[]): string {
  const points = all.filter((p, i) => p.x !== all[i - 1]?.x || p.y !== all[i - 1]?.y);
  if (points.length < 3) return linear(points);
  const slopes = points.map((p, i) => {
    const before = points[i - 1];
    const after = points[i + 1];
    if (!before || !after) return 0;
    const h0 = p.x - before.x;
    const h1 = after.x - p.x;
    const s0 = (p.y - before.y) / (h0 || (h1 < 0 ? -0 : 0));
    const s1 = (after.y - p.y) / (h1 || (h0 < 0 ? -0 : 0));
    const mean = (s0 * h1 + s1 * h0) / (h0 + h1);
    const direction = (s0 < 0 ? -1 : 1) + (s1 < 0 ? -1 : 1);
    return direction * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(mean)) || 0;
  });
  const endSlope = (a: Point, b: Point, inner: number) =>
    b.x === a.x ? inner : ((3 * (b.y - a.y)) / (b.x - a.x) - inner) / 2;
  const last = points.length - 1;
  slopes[0] = endSlope(points[0]!, points[1]!, slopes[1]!);
  slopes[last] = endSlope(points[last - 1]!, points[last]!, slopes[last - 1]!);
  return bezier(points, (from, to, i) => {
    const third = (to.x - from.x) / 3;
    return [
      { x: from.x + third, y: from.y + third * slopes[i]! },
      { x: to.x - third, y: to.y - third * slopes[i + 1]! },
    ];
  });
}

/** Control points of a natural cubic spline along one axis. https://www.particleincell.com/2012/bezier-splines/ */
function splineControls(v: number[]): { first: number[]; second: number[] } {
  const n = v.length - 1;
  const diagonal = [2];
  const right = [v[0]! + 2 * v[1]!];
  for (let i = 1; i < n; i++) {
    const isLast = i === n - 1;
    const factor = (isLast ? 2 : 1) / diagonal[i - 1]!;
    diagonal[i] = (isLast ? 7 : 4) - factor;
    right[i] = (isLast ? 8 * v[i]! + v[n]! : 4 * v[i]! + 2 * v[i + 1]!) - factor * right[i - 1]!;
  }
  const first: number[] = [];
  first[n - 1] = right[n - 1]! / diagonal[n - 1]!;
  for (let i = n - 2; i >= 0; i--) first[i] = (right[i]! - first[i + 1]!) / diagonal[i]!;
  const second = first.map((_, i) => (i === n - 1 ? (v[n]! + first[i]!) / 2 : 2 * v[i + 1]! - first[i + 1]!));
  return { first, second };
}

function natural(points: Point[]): string {
  if (points.length < 3) return linear(points);
  const x = splineControls(points.map((p) => p.x));
  const y = splineControls(points.map((p) => p.y));
  return bezier(points, (_from, _to, i) => [
    { x: x.first[i]!, y: y.first[i]! },
    { x: x.second[i]!, y: y.second[i]! },
  ]);
}

const linear = (points: Point[]) =>
  points
    .slice(1)
    .map((p) => `L${at(p.x, p.y)}`)
    .join('');

const stepAfter = (points: Point[]) =>
  points
    .slice(1)
    .map((p, i) => `L${at(p.x, points[i]!.y)}L${at(p.x, p.y)}`)
    .join('');

const stepBefore = (points: Point[]) =>
  points
    .slice(1)
    .map((p, i) => `L${at(points[i]!.x, p.y)}L${at(p.x, p.y)}`)
    .join('');

const CURVES = { linear, monotone, natural, stepAfter };

/** A line through one unbroken run of points. */
export function linePath(points: Point[], type: CurveType): string {
  const [first] = points;
  return first && points.length > 1 ? `M${at(first.x, first.y)}${CURVES[type](points)}` : '';
}

/** The surface between one unbroken run of points and its base, which has one point for each. */
export function areaPath(points: Point[], base: Point[], type: CurveType): string {
  const back = base.toReversed();
  const [first] = back;
  if (!first || points.length < 2) return '';
  // Read backwards, a step after each point is a step before it.
  const curve = type === 'stepAfter' ? stepBefore : CURVES[type];
  return `${linePath(points, type)}L${at(first.x, first.y)}${curve(back)}Z`;
}

/** A bar with its corners rounded: [top left, top right, bottom right, bottom left]. */
export function barPath(x: number, y: number, width: number, height: number, radius: readonly number[]): string {
  const limit = Math.min(width, Math.abs(height)) / 2;
  const [tl = 0, tr = 0, br = 0, bl = 0] = radius.map((r) => Math.min(r, limit));
  // Bars below zero have a negative height and are drawn upside down.
  const down = Math.sign(height);
  const arc = (r: number, toX: number, toY: number) =>
    r > 0 ? `A${round(r)},${round(r)},0,0,${down > 0 ? 1 : 0},${at(toX, toY)}` : '';
  const right = x + width;
  const bottom = y + height;
  return (
    `M${at(x, y + down * tl)}${arc(tl, x + tl, y)}` +
    `L${at(right - tr, y)}${arc(tr, right, y + down * tr)}` +
    `L${at(right, bottom - down * br)}${arc(br, right - br, bottom)}` +
    `L${at(x + bl, bottom)}${arc(bl, x, bottom - down * bl)}Z`
  );
}
