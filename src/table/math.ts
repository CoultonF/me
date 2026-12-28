export type Rgb = readonly [red: number, green: number, blue: number];
export type Vec3 = readonly [x: number, y: number, z: number];

export function clamp(value: number, low: number, high: number): number {
  return value < low ? low : value > high ? high : value;
}

export function lerp(from: number, to: number, k: number): number {
  return from + (to - from) * k;
}

/** 0 to 1 with a soft start and a soft stop. Anything outside is held at the ends. */
export function ease(k: number): number {
  const t = clamp(k, 0, 1);
  return t * t * (3 - 2 * t);
}

/** 0 at `from`, 1 at `to`, soft in between. `from` may be the larger one. */
export function smooth(from: number, to: number, value: number): number {
  return ease((value - from) / (to - from));
}
