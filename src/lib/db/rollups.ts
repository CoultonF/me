import { and, count, gte, lt, max, min, sql } from 'drizzle-orm';
import type { Database } from './client';
import { glucoseDaily, glucoseReadings, insulinDaily, insulinDoses } from './schema';
import { dataDiffers, incoming } from './upsert';

// Daily totals of the raw tables, so long ranges read one row per day. The raw rows stay the source of truth:
// whatever inserts them must refresh the days it touched. migrations/0009_daily_rollups.sql holds the same sums.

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

function dayAfter(day: string): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** Recomputes `glucose_daily` for the given UTC days (YYYY-MM-DD). Days that did not change are not written. */
export async function refreshGlucoseDays(db: Database, days: string[]): Promise<void> {
  for (const day of days) {
    await db
      .insert(glucoseDaily)
      .select(
        db
          .select({ ...glucoseTotals, ...glucoseSamples })
          .from(glucoseReadings)
          .where(and(gte(timestamp, day), lt(timestamp, dayAfter(day))))
          .groupBy(sql`1`),
      )
      .onConflictDoUpdate({
        target: glucoseDaily.date,
        set: incoming(glucoseDaily),
        setWhere: dataDiffers(glucoseDaily),
      });
  }
}

/** Recomputes `insulin_daily` for the given UTC days (YYYY-MM-DD). Days that did not change are not written. */
export async function refreshInsulinDays(db: Database, days: string[]): Promise<void> {
  for (const day of days) {
    await db
      .insert(insulinDaily)
      .select(
        db
          .select(insulinTotals)
          .from(insulinDoses)
          .where(and(gte(insulinDoses.timestamp, day), lt(insulinDoses.timestamp, dayAfter(day))))
          .groupBy(sql`1`),
      )
      .onConflictDoUpdate({
        target: insulinDaily.date,
        set: incoming(insulinDaily),
        setWhere: dataDiffers(insulinDaily),
      });
  }
}
