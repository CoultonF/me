/** Domain, tick and scale arithmetic. The rules follow Recharts 3 so that axes keep the same numbers. */

export type Domain = readonly [number, number];

/** 'auto', 'dataMin', 'dataMax', 'dataMin - 5' and 'dataMax + 5' are all measured from the data. */
export type DomainBound = number | string;

/** Removes binary floating point noise such as 0.30000000000000004. */
const clean = (value: number) => Number(value.toPrecision(15));
/** Like `clean`, for quotients that are about to be rounded up. */
const ceil = (value: number) => Math.ceil(Number(value.toPrecision(12)));

const digitCount = (value: number) => (value === 0 ? 1 : Math.floor(Math.log10(Math.abs(value))) + 1);

/** Rounds a step up to a readable one (a multiple of 5% of its power of ten). `extra` asks for a larger one. */
function readableStep(rough: number, allowDecimals: boolean, extra = 0): number {
  const digits = digitCount(rough);
  const unit = digits === 1 ? 0.1 : 0.05;
  const step = clean((ceil(rough / 10 ** digits / unit) + extra) * unit * 10 ** digits);
  return allowDecimals ? step : Math.ceil(step);
}

function ticksAroundValue(value: number, count: number, allowDecimals: boolean): number[] {
  const middleIndex = Math.floor((count - 1) / 2);
  let step = 1;
  let middle = Math.floor(value);
  if (value === 0) {
    middle = middleIndex;
  } else if (allowDecimals && Math.abs(value) < 1) {
    step = 10 ** (digitCount(value) - 1);
    middle = Math.floor(clean(value / step)) * step;
  }
  return Array.from({ length: count }, (_, i) => clean(middle + (i - middleIndex) * step));
}

/** Evenly spaced round ticks that cover the domain. They may reach past its ends. */
export function niceTicks([min, max]: Domain, count: number, allowDecimals: boolean): number[] {
  if (min === max) return ticksAroundValue(min, count, allowDecimals);
  for (let extra = 0; ; extra++) {
    const step = readableStep((max - min) / (count - 1), allowDecimals, extra);
    const center = (min + max) / 2;
    const middle = min <= 0 && max >= 0 ? 0 : Math.trunc(Number((center / step).toPrecision(12))) * step;
    let below = ceil((middle - min) / step);
    const above = ceil((max - middle) / step);
    const missing = count - (below + above + 1);
    if (missing < 0) continue;
    if (max <= 0) below += missing;
    return Array.from({ length: count }, (_, i) => clean(middle + (i - below) * step));
  }
}

/** Ticks that start at the lower end of the domain and always include both ends. */
export function fixedTicks([min, max]: Domain, count: number, allowDecimals: boolean): number[] {
  if (min === max) return [min];
  const step = readableStep((max - min) / (count - 1), allowDecimals);
  const ticks: number[] = [];
  for (let tick = min; tick < max; tick = clean(min + ticks.length * step)) ticks.push(tick);
  ticks.push(max);
  return allowDecimals ? ticks : ticks.map(Math.round);
}

/** The lowest and highest number in `values`, which may hold [low, high] pairs. */
export function extent(values: unknown[]): Domain | null {
  let min = Infinity;
  let max = -Infinity;
  for (const value of values.flat()) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return min <= max ? [min, max] : null;
}

function resolveBound(bound: DomainBound, measured: number): number {
  if (typeof bound === 'number') return bound;
  const offset = /^data(?:Min\s*(-)|Max\s*\+)\s*(\d+(?:\.\d+)?)$/.exec(bound);
  return offset ? measured + Number(offset[2]) * (offset[1] ? -1 : 1) : measured;
}

/** Applies a `domain` prop to the measured data. The data always fits, whatever the prop says. */
export function resolveDomain([low, high]: readonly [DomainBound, DomainBound], data: Domain): Domain {
  return [Math.min(resolveBound(low, data[0]), data[0]), Math.max(resolveBound(high, data[1]), data[1])];
}

export type Scale = (value: unknown) => number | null;

export function linearScale([d0, d1]: Domain, [r0, r1]: Domain): Scale {
  return (value) => {
    if (value == null) return null;
    const t = d1 === d0 ? 0.5 : (Number(value) - d0) / (d1 - d0);
    // Written this way, both ends of the domain land exactly on the ends of the range.
    return Number.isNaN(t) ? null : r0 * (1 - t) + r1 * t;
  };
}

/** Centers of `count` equal bands, or, for points, positions spread from edge to edge. */
export function categoryScale(count: number, start: number, size: number, bands: boolean) {
  const steps = bands ? count : count - 1;
  const step = size / Math.max(1, steps);
  const first = start + (size - step * steps) / 2;
  const bandwidth = bands ? step : 0;
  return { bandwidth, centers: Array.from({ length: count }, (_, i) => first + step * i + bandwidth / 2) };
}
