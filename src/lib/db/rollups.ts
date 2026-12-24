import { and, count, gte, lt, lte, max, min, sql } from 'drizzle-orm';
import type { Database } from './client';
import { glucoseDaily, glucoseReadings, insulinDaily, insulinDoses } from './schema';
import { replaceIfChanged } from './upsert';

// Daily totals of the raw tables, so long ranges read one row per day. The raw rows stay the source of truth:
// whatever inserts them must refresh the days it touched in the same transaction.
// migrations/0009_daily_rollups.sql holds the same sums.

const { id, timestamp, value, trend } = glucoseReadings;

const everyNth = (n: number) =>
  sql<string>`json_group_array(json_array(substr(${timestamp}, 12), ${value}, ${trend}) order by ${timestamp}) filter (where ${id} % ${sql.raw(String(n))} = 0)`;

const glucoseTotals = {
  date: sql<string>`substr(${timestamp}, 1, 10)`.as('date'),
  count: count().as('count'),
  sum: sql<number>`sum(${value})`.as('sum'),
  min: sql<number>`${min(value)}`.as('min'),
  max: sql<number>`${max(value)}`.as('max'),
  low: sql<number>`sum(${value} < 3.9)`.as('low'),
  normal: sql<number>`sum(${value} >= 3.9 and ${value} <= 10.0)`.as('normal'),
  high: sql<number>`sum(${value} > 10.0 and ${value} <= 13.9)`.as('high'),
  veryHigh: sql<number>`sum(${value} > 13.9)`.as('veryHigh'),
};

const glucoseSamples = {
  every3rd: everyNth(3).as('every3rd'),
  every4th: everyNth(4).as('every4th'),
  every17th: everyNth(17).as('every17th'),
  every52nd: everyNth(52).as('every52nd'),
};

const insulinTotals = {
  date: sql<string>`substr(${insulinDoses.timestamp}, 1, 10)`.as('date'),
  bolusTotal: sql<number>`coalesce(sum(case when ${insulinDoses.type} = 'bolus' then ${insulinDoses.units} end), 0)`.as(
    'bolusTotal',
  ),
  // A basal row holds units per hour and a duration in milliseconds
  basalTotal:
    sql<number>`coalesce(sum(case when ${insulinDoses.type} = 'basal' then ${insulinDoses.units} * ${insulinDoses.duration} / 3600000.0 end), 0)`.as(
      'basalTotal',
    ),
  bolusCount: sql<number>`sum(${insulinDoses.type} = 'bolus')`.as('bolusCount'),
};

const LAST_DAY = '9999-12-31';

function dayAfter(day: string): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** Statement that recomputes one UTC day (YYYY-MM-DD) of `glucose_daily`. Writes nothing when the day did not change. */
export function refreshGlucoseDay(db: Database, day: string) {
  return db
    .insert(glucoseDaily)
    .select(
      db
        .select({ ...glucoseTotals, ...glucoseSamples })
        .from(glucoseReadings)
        .where(and(gte(timestamp, day), lt(timestamp, dayAfter(day))))
        .groupBy(sql`1`),
    )
    .onConflictDoUpdate(replaceIfChanged(glucoseDaily, glucoseDaily.date));
}

/** Statement that recomputes one UTC day (YYYY-MM-DD) of `insulin_daily`. Writes nothing when the day did not change. */
export function refreshInsulinDay(db: Database, day: string) {
  return db
    .insert(insulinDaily)
    .select(
      db
        .select(insulinTotals)
        .from(insulinDoses)
        .where(and(gte(insulinDoses.timestamp, day), lt(insulinDoses.timestamp, dayAfter(day))))
        .groupBy(sql`1`),
    )
    .onConflictDoUpdate(replaceIfChanged(insulinDaily, insulinDaily.date));
}

/** Stored totals of the UTC days from `firstDay` to `lastDay`, oldest first. `samples` adds the readings to draw. */
export function getGlucoseDays(db: Database, firstDay: string, lastDay: string, samples?: keyof typeof glucoseSamples) {
  const { date, count, sum, min, max, low, normal, high, veryHigh } = glucoseDaily;
  return db
    .select({
      date,
      count,
      sum,
      min,
      max,
      low,
      normal,
      high,
      veryHigh,
      samples: samples ? glucoseDaily[samples] : sql<string>`'[]'`,
    })
    .from(glucoseDaily)
    .where(and(gte(date, firstDay), lte(date, lastDay)))
    .orderBy(date);
}

/** Like `getGlucoseDays`, from the timestamp `start` to today. Only the first day, usually a part, reads raw rows. */
export async function getGlucoseDaysSince(db: Database, start: string, samples?: keyof typeof glucoseSamples) {
  const nextDay = dayAfter(start.slice(0, 10));
  const [firstDay, wholeDays] = await db.batch([
    db
      .select({ ...glucoseTotals, samples: samples ? glucoseSamples[samples] : sql<string>`'[]'` })
      .from(glucoseReadings)
      .where(and(gte(timestamp, start), lt(timestamp, nextDay)))
      .groupBy(sql`1`),
    getGlucoseDays(db, nextDay, LAST_DAY, samples),
  ]);
  return [...firstDay, ...wholeDays];
}

/** Stored totals of the UTC days from `firstDay` to `lastDay`, oldest first. Not rounded. */
export function getInsulinDays(db: Database, firstDay: string, lastDay: string) {
  const { date } = insulinDaily;
  return db
    .select()
    .from(insulinDaily)
    .where(and(gte(date, firstDay), lte(date, lastDay)))
    .orderBy(date);
}

/** Like `getInsulinDays`, from the timestamp `start` to today. Only the first day, usually a part, reads raw rows. */
export async function getInsulinDaysSince(db: Database, start: string) {
  const nextDay = dayAfter(start.slice(0, 10));
  const [firstDay, wholeDays] = await db.batch([
    db
      .select(insulinTotals)
      .from(insulinDoses)
      .where(and(gte(insulinDoses.timestamp, start), lt(insulinDoses.timestamp, nextDay)))
      .groupBy(sql`1`),
    getInsulinDays(db, nextDay, LAST_DAY),
  ]);
  return [...firstDay, ...wholeDays];
}

type GlucoseDay = Awaited<ReturnType<typeof getGlucoseDays>>[number];
type InsulinDay = Awaited<ReturnType<typeof getInsulinDays>>[number];

const oneDecimal = (value: number) => Math.round(value * 10) / 10;

/** The glucose days as the APIs send them. */
export function toDailyTIR(days: Pick<GlucoseDay, 'date' | 'normal' | 'count'>[]) {
  return days.map(({ date, normal, count }) => ({ date, tirPercent: Math.round((normal / count) * 100), count }));
}

/** The insulin days as the APIs send them. */
export function toDailyInsulin(days: InsulinDay[]) {
  return days.map(({ date, bolusTotal, basalTotal }) => ({
    date,
    bolusTotal: oneDecimal(bolusTotal),
    basalTotal: oneDecimal(basalTotal),
  }));
}

/** The sampled readings of the glucose days as the APIs send them. */
export function toReadings(days: Pick<GlucoseDay, 'date' | 'samples'>[]) {
  return days.flatMap(({ date, samples }) =>
    (JSON.parse(samples) as [time: string, value: number, trend: string | null][]).map(([time, value, trend]) => ({
      timestamp: `${date}T${time}`,
      value,
      trend,
    })),
  );
}
