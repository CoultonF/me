import type { GlucoseAPIResponse } from '@/lib/types/glucose';
import type { InsulinAPIResponse, InsulinDose } from '@/lib/types/insulin';
import { hourOf, type Dial } from '../time';
import { clamp } from '../math';
import { toMoment } from './fetch-json';

export interface Reading {
  readonly at: number;
  /** mmol/L */
  readonly value: number;
  /** As the sensor names it: 'constant', 'slowRise', 'moderateFall' and so on. */
  readonly trend: string | null;
}

export interface Bolus {
  readonly at: number;
  readonly units: number;
}

export interface Insulin {
  /** Doses Coulton gave, oldest first. */
  readonly byHand: readonly Bolus[];
  /** The small doses the Loop app gave by itself, oldest first. */
  readonly automatic: readonly Bolus[];
  /** When the Loop app set the background rate, oldest first. */
  readonly adjustments: readonly number[];
  /** Units delivered in each five minutes since `dial.start`, 288 of them. */
  readonly delivered: readonly number[];
  readonly total: number;
}

export interface Meal {
  readonly at: number;
  /** The dose that marks it. Null when no dose stands out, and then `at` is only the usual hour. */
  readonly units: number | null;
}

/** The 24 hours up to now. */
export interface Today {
  readonly dial: Dial;
  /** Oldest first. Empty when the sensor was silent all day. */
  readonly readings: readonly Reading[];
  readonly insulin: Insulin;
  readonly meals: { readonly coffee: Meal; readonly lunch: Meal; readonly dinner: Meal };
}

const SLOT = 300;
const SLOTS = 288;

export function toReadings(readings: GlucoseAPIResponse['readings']): Reading[] {
  return readings.map(({ timestamp, value, trend = null }) => ({ at: toMoment(timestamp), value, trend }));
}

/** A reading speaks for a quarter of an hour on both sides. */
export const REACH = 900;
export const FRESH = 450;

/** The reading nearest to a moment. Null when the sensor was silent then. */
export function readingAt(readings: readonly Reading[], at: number): Reading | null {
  let before = -1;
  let after = readings.length;
  while (after - before > 1) {
    const middle = (before + after) >> 1;
    if (readings[middle]!.at <= at) before = middle;
    else after = middle;
  }
  const near = [readings[before], readings[after]].filter(reading => reading !== undefined);
  const [nearest] = near.toSorted((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at));
  return nearest && Math.abs(nearest.at - at) <= REACH ? nearest : null;
}

export function isFresh(reading: Reading | null, at: number) {
  return !!reading && at - reading.at <= FRESH;
}

/** For the watches, which cannot show that a number is old. */
export function readingOnWatch(readings: readonly Reading[], at: number, live: boolean): Reading | null {
  const reading = readingAt(readings, at);
  return live && !isFresh(reading, at) ? null : reading;
}

/**
 * Cuts the readings where the sensor was silent for half an hour, so that no line runs over what nobody measured.
 * Before `complete` they come thinned out, often to 45 minutes, and may lie further apart.
 */
export function splitAtGaps(readings: readonly Reading[], complete = -Infinity): Reading[][] {
  const pieces: Reading[][] = [];
  let last = -Infinity;
  for (const reading of readings) {
    if (reading.at - last > (last < complete ? 5400 : 1800)) pieces.push([]);
    pieces.at(-1)!.push(reading);
    last = reading.at;
  }
  return pieces;
}

/** Boluses count in the five minutes they were given. The background's units are a rate per hour, for a while. */
function toDelivered(boluses: readonly Bolus[], background: readonly InsulinDose[], dial: Dial) {
  const delivered = new Array<number>(SLOTS).fill(0);
  const add = (at: number, units: number) => {
    delivered[clamp(Math.floor((at - dial.start) / SLOT), 0, SLOTS - 1)]! += units;
  };
  for (const { at, units } of boluses) add(at, units);
  for (const { timestamp, units, duration } of background) {
    const from = toMoment(timestamp);
    const end = Math.min(from + (duration ?? 0) / 1000, dial.now);
    for (let at = Math.max(from, dial.start), next: number; at < end; at = next) {
      next = Math.min(end, at + SLOT - ((at - dial.start) % SLOT));
      add(at, (units / 3600) * (next - at));
    }
  }
  return delivered;
}

function toInsulin({ doses = [], stats }: InsulinAPIResponse, dial: Dial): Insulin {
  const sorted = doses.toSorted((a, b) => toMoment(a.timestamp) - toMoment(b.timestamp));
  const inDay = (dose: InsulinDose) => {
    const at = toMoment(dose.timestamp);
    return at > dial.start && at <= dial.now;
  };
  const boluses = (automated: boolean) =>
    sorted
      .filter(dose => dose.type === 'bolus' && inDay(dose) && (dose.subType === 'automated') === automated)
      .map(({ timestamp, units }) => ({ at: toMoment(timestamp), units }));
  const byHand = boluses(false);
  const automatic = boluses(true);
  const background = sorted.filter(dose => dose.type === 'basal');
  return {
    byHand,
    automatic,
    adjustments: background
      .filter(dose => inDay(dose) && dose.subType === 'automated')
      .map(({ timestamp }) => toMoment(timestamp)),
    delivered: toDelivered([...byHand, ...automatic], background, dial),
    total: stats.total,
  };
}

/** The largest dose by hand between two hours of the day marks the meal. */
function findMeal(byHand: readonly Bolus[], dial: Dial, from: number, to: number, usualHour: number): Meal {
  const doses = byHand.filter(({ at }) => hourOf(at) >= from && hourOf(at) < to);
  const [largest] = doses.toSorted((a, b) => b.units - a.units);
  return largest ?? { at: dial.at((usualHour - 4) * 3600), units: null };
}

export function toToday(readings: readonly Reading[], insulinAnswer: InsulinAPIResponse, dial: Dial): Today {
  const insulin = toInsulin(insulinAnswer, dial);
  return {
    dial,
    readings,
    insulin,
    meals: {
      coffee: { at: dial.at(3.5 * 3600), units: null },
      lunch: findMeal(insulin.byHand, dial, 11, 15.5, 12),
      dinner: findMeal(insulin.byHand, dial, 17, 21.5, 18.5),
    },
  };
}
