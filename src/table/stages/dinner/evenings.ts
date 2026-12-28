// The evening on each plate, from five to eleven on the dinner date.
import type { Bolus, Reading, Today } from '../../data/today';
import { RANGE } from '../../glucose';
import { clamp } from '../../math';
import { dayOf, momentOf } from '../../time';

export const startAngle = -Math.PI * 1.24;
export const sweep = Math.PI * 1.48;
const duration = 6 * 3600;

function evening(date: string, readings: readonly Reading[], now = Infinity) {
  const start = momentOf(date, 17);
  const end = Math.min(now, start + duration);
  const points = readings.filter(({ at }) => at >= start && at <= end);
  const peak = Math.max(RANGE.high, ...points.map(point => point.value));
  const scale = Math.min(6.55, (398 - 332) / (peak - RANGE.low));
  return {
    date,
    points,
    angle: (at: number) => startAngle + (sweep * (at - start)) / duration,
    radius: (value: number) => 332 + (value - RANGE.low) * scale,
  };
}

export type Evening = ReturnType<typeof evening> & ({ kind: 'served'; dose: Bolus | null } | { kind: 'eaten' });

/** Seconds between readings that still make one line. The week comes thinned out, often to 45 minutes. */
export function longestGap(dinner: Evening) {
  return dinner.kind === 'served' ? 1800 : 5400;
}

export function lastDinner({ meals, readings }: Today, now: number): Evening {
  const { at, units } = meals.dinner;
  return {
    ...evening(dayOf(at), readings, now),
    kind: 'served',
    dose: units !== null && units > 0 ? { at, units } : null,
  };
}

export function earlierDinners(week: readonly Reading[], before: string): Evening[] {
  const dates = new Set(week.map(({ at }) => dayOf(at)));
  return [...dates]
    .filter(date => date < before)
    .map(
      (date): Evening => ({
        ...evening(date, week),
        kind: 'eaten',
      }),
    )
    .filter(({ points }) => points.length >= 4);
}

// Keep even the biggest helping on the bare crescent above the fish.
export function dressing(dinner: Evening) {
  if (dinner.kind !== 'served' || !dinner.dose) return null;
  const { units, at } = dinner.dose;
  const turn = clamp(dinner.angle(at) + Math.PI / 2, -0.66, -0.32);
  const columns = Math.min(Math.ceil(units), Math.max(3, Math.ceil(Math.sqrt(units))));
  const rows = Math.ceil(units / columns);
  const scale = Math.min(1, 3 / columns);
  const distance = 290 - 15 * (rows - 1) * scale;
  return { turn, columns, scale, units, x: Math.sin(turn) * distance, y: -Math.cos(turn) * distance };
}
