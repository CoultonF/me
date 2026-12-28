import { and, gte, lte, sql } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { glucoseReadings, insulinDoses, runningSessions, activitySummaries } from '../db/schema';
import { chunk, runBatch } from '../db/batch';
import { getLatestGlucose } from '../db/queries';
import { refreshGlucoseDay, refreshInsulinDay } from '../db/rollups';
import { errorMessage } from '../errors';
import { getTidepoolSession, fetchCGMData, fetchInsulinData, fetchActivityData } from './client';
import type { TidepoolPhysicalActivity, TidepoolSession } from './client';
import type { Database } from '../db/client';

const GLUCOSE_WINDOW_MS = 2 * 60 * 60 * 1000;

interface SyncResult {
  inserted: number;
  skipped: number;
  error?: string;
}

interface SyncEnv {
  TIDEPOOL_EMAIL: string;
  TIDEPOOL_PASSWORD: string;
}

interface TidepoolSyncResults {
  glucose: SyncResult;
  insulin: SyncResult;
  activity: SyncResult;
}

/** Runs the three Tidepool syncs over their default windows with a single login. Never rejects. */
export async function syncTidepool(db: Database, env: SyncEnv): Promise<TidepoolSyncResults> {
  let session: TidepoolSession;
  try {
    session = await getTidepoolSession(env);
  } catch (e) {
    const msg = errorMessage(e);
    console.error('[sync] Tidepool login failed:', msg);
    const failed = { inserted: 0, skipped: 0, error: msg };
    return { glucose: failed, insulin: failed, activity: failed };
  }

  const [glucose, insulin, activity] = await Promise.all([
    syncGlucoseReadings(db, session),
    syncInsulinDoses(db, session),
    syncActivityData(db, session),
  ]);
  return { glucose, insulin, activity };
}

/**
 * Between the full syncs, stores the next glucose reading soon after it arrives. The sensor sends one every five
 * minutes, so most calls find the last one still new and stop there. Never rejects.
 */
export async function syncLatestGlucose(db: Database, env: SyncEnv): Promise<void> {
  try {
    const latest = await getLatestGlucose(db);
    const now = new Date();
    const latestMs = latest ? Date.parse(latest.timestamp) : now.getTime() - GLUCOSE_WINDOW_MS;
    const minutes = (now.getTime() - latestMs) / 60_000;
    if (minutes < 5) return;
    // The sensor or the phone is off, so there is no hurry
    if (minutes >= 30 && now.getUTCMinutes() % 5 !== 0) return;

    await syncGlucoseReadings(db, await getTidepoolSession(env), latestMs + 1);
  } catch (e) {
    console.error('[sync] Glucose sync failed:', errorMessage(e));
  }
}

interface StoreOptions<T> {
  label: string;
  rows: T[];
  batchSize: number;
  /** Must return the rows it stored. */
  insert: (rows: T[]) => BatchItem<'sqlite'>;
  refreshDay: (day: string) => BatchItem<'sqlite'>;
}

async function storeRows<T extends { timestamp: string }>(
  db: Database,
  { label, rows, batchSize, insert, refreshDay }: StoreOptions<T>,
): Promise<SyncResult> {
  const errors: string[] = [];
  let inserted = 0;

  for (const [day, dayRows] of Map.groupBy(rows, row => row.timestamp.slice(0, 10))) {
    try {
      // One transaction, so the totals of a day always match its stored rows
      const results = await runBatch(db, [...chunk(dayRows, batchSize).map(insert), refreshDay(day)]);
      inserted += results.slice(0, -1).flat().length;
    } catch (e) {
      const msg = `${label} for ${day} failed: ${errorMessage(e)}`;
      console.error(`[sync] ${msg}`);
      errors.push(msg);
    }
  }

  console.log(`[sync] ${label}: inserted ${inserted} of ${rows.length} fetched`);

  return { inserted, skipped: 0, ...(errors.length > 0 && { error: errors.join('; ') }) };
}

/** Two hours back, or right after the last stored reading if that is older, because the phone may have been offline. */
async function usualGlucoseStart(db: Database, end: Date): Promise<number> {
  const latest = await getLatestGlucose(db);
  return Math.min(end.getTime() - GLUCOSE_WINDOW_MS, latest ? Date.parse(latest.timestamp) + 1 : Infinity);
}

export async function syncGlucoseReadings(
  db: Database,
  session: TidepoolSession,
  startMs?: number,
  endMs?: number,
): Promise<SyncResult> {
  let readings;
  try {
    const end = endMs ? new Date(endMs) : new Date();
    const start = new Date(startMs || (await usualGlucoseStart(db, end)));
    readings = await fetchCGMData(
      session.token,
      session.userId,
      start.toISOString(),
      end.toISOString(),
    );
    // Storing a reading a second time would add up its whole day again for nothing
    if (startMs) readings = readings.filter(r => Date.parse(r.timestamp) >= startMs);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown fetch error';
    console.error('[sync] Tidepool data fetch failed:', msg);
    return { inserted: 0, skipped: 0, error: msg };
  }

  if (readings.length === 0) {
    return { inserted: 0, skipped: 0 };
  }

  return storeRows(db, {
    label: 'Glucose',
    rows: readings,
    batchSize: 20, // D1 has a 100-binding limit per query; each row = 5 params
    insert: batch =>
      db
        .insert(glucoseReadings)
        .values(
          batch.map((r) => ({
            timestamp: r.timestamp,
            value: r.value,
            trend: r.trend,
            source: 'tidepool' as const,
          })),
        )
        .onConflictDoNothing()
        .returning({ timestamp: glucoseReadings.timestamp }),
    refreshDay: day => refreshGlucoseDay(db, day),
  });
}

export async function syncInsulinDoses(
  db: Database,
  session: TidepoolSession,
  startMs?: number,
  endMs?: number,
): Promise<SyncResult> {
  let data;
  try {
    const end = endMs ? new Date(endMs) : new Date();
    const start = startMs ? new Date(startMs) : new Date(end.getTime() - 2 * 60 * 60 * 1000);
    data = await fetchInsulinData(session.token, session.userId, start.toISOString(), end.toISOString());
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown fetch error';
    console.error('[sync] Insulin fetch failed:', msg);
    return { inserted: 0, skipped: 0, error: msg };
  }

  const rows = [
    ...data.boluses.map((b) => ({
      timestamp: b.time,
      units: (b.normal ?? 0) + (b.extended ?? 0),
      type: 'bolus' as const,
      subType: b.subType,
      duration: null as number | null,
      source: 'tidepool' as const,
    })),
    ...data.basals.map((b) => ({
      timestamp: b.time,
      units: b.rate ?? 0, // units/hr — queries compute total via rate * duration / 3600000
      type: 'basal' as const,
      subType: b.deliveryType,
      duration: b.duration,
      source: 'tidepool' as const,
    })),
  ];

  if (rows.length === 0) {
    return { inserted: 0, skipped: 0 };
  }

  return storeRows(db, {
    label: 'Insulin',
    rows,
    batchSize: 14, // D1 has a 100-binding limit; each row = 7 params (incl auto id)
    insert: batch =>
      db
        .insert(insulinDoses)
        .values(batch)
        .onConflictDoNothing()
        .returning({ timestamp: insulinDoses.timestamp }),
    refreshDay: day => refreshInsulinDay(db, day),
  });
}

function convertDistance(value: number, units: string): number {
  if (units === 'miles') return value * 1.60934;
  if (units === 'meters' || units === 'm') return value / 1000;
  return value; // assume km
}

function convertDuration(value: number, units: string): number {
  if (units === 'hours') return value * 3600;
  if (units === 'minutes') return value * 60;
  if (units === 'milliseconds' || units === 'ms') return value / 1000;
  return value; // assume seconds
}

function extractActivityType(name: string): string {
  // "Running - 6.50 miles" → "Running"
  const dash = name.indexOf(' - ');
  return dash > 0 ? name.slice(0, dash) : name;
}

/** Recomputes the workout totals for the given UTC days, writing only the rows whose totals differ. */
function refreshActivitySummaries(db: Database, days: string[]) {
  const { startTime, activeCalories, durationSeconds } = runningSessions;
  const sumForDay = (column: typeof activeCalories | typeof durationSeconds, day: string) => sql`(
    select coalesce(sum(${column}), 0) from ${runningSessions}
    where ${startTime} >= ${day} and ${startTime} < date(${day}, '+1 day')
  )`;

  return db
    .insert(activitySummaries)
    .values(
      days.map(day => ({
        date: day,
        activeCalories: sumForDay(activeCalories, day),
        exerciseMinutes: sql`round(${sumForDay(durationSeconds, day)} / 60.0)`,
      })),
    )
    .onConflictDoUpdate({
      target: activitySummaries.date,
      set: {
        activeCalories: sql`excluded.active_calories`,
        exerciseMinutes: sql`excluded.exercise_minutes`,
      },
      setWhere: sql`${activitySummaries.activeCalories} is not excluded.active_calories
        or ${activitySummaries.exerciseMinutes} is not excluded.exercise_minutes`,
    });
}

export async function syncActivityData(
  db: Database,
  session: TidepoolSession,
  startMs?: number,
  endMs?: number,
): Promise<SyncResult> {
  let activities: TidepoolPhysicalActivity[];
  try {
    const end = endMs ? new Date(endMs) : new Date();
    const start = startMs ? new Date(startMs) : new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
    activities = await fetchActivityData(session.token, session.userId, start.toISOString(), end.toISOString());
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown fetch error';
    console.error('[sync] Activity fetch failed:', msg);
    return { inserted: 0, skipped: 0, error: msg };
  }

  if (activities.length === 0) {
    return { inserted: 0, skipped: 0 };
  }

  let skipped = 0;
  const workoutRows = activities
    .map((a) => {
      const durationSec = a.duration ? convertDuration(a.duration.value, a.duration.units) : null;
      const distKm = a.distance ? convertDistance(a.distance.value, a.distance.units) : null;
      const calories = a.energy ? Math.round(a.energy.value) : null;
      const endTime = durationSec
        ? new Date(new Date(a.time).getTime() + durationSec * 1000).toISOString()
        : null;
      const pace = distKm && durationSec && distKm > 0
        ? Math.round(durationSec / distKm)
        : null;

      return {
        startTime: a.time,
        endTime,
        distanceKm: distKm,
        durationSeconds: durationSec ? Math.round(durationSec) : null,
        avgPaceSecPerKm: pace,
        activityName: extractActivityType(a.name),
        activeCalories: calories,
        source: 'tidepool' as const,
      };
    })
    .filter((w) => {
      // Skip micro-fragments (< 2 minutes)
      if (w.durationSeconds !== null && w.durationSeconds < 120) {
        skipped++;
        return false;
      }
      // Skip phantom sessions (near-zero distance but long duration — tracker glitches)
      if (w.distanceKm !== null && w.distanceKm < 0.1 && w.durationSeconds !== null && w.durationSeconds > 1800) {
        skipped++;
        return false;
      }
      return true;
    });

  // Within-batch dedup: if two workouts have the same activity name and
  // start within ±5 minutes, keep only the first occurrence.
  const DEDUP_WINDOW_MS = 5 * 60 * 1000;
  const dedupedRows: typeof workoutRows = [];
  const sortedRows = [...workoutRows].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
  );
  for (const row of sortedRows) {
    const rowMs = new Date(row.startTime).getTime();
    const isDupe = dedupedRows.some(
      (kept) =>
        kept.activityName === row.activityName &&
        Math.abs(new Date(kept.startTime).getTime() - rowMs) < DEDUP_WINDOW_MS,
    );
    if (!isDupe) {
      dedupedRows.push(row);
    } else {
      skipped++;
    }
  }

  const firstRow = dedupedRows[0];
  const lastRow = dedupedRows[dedupedRows.length - 1];
  if (!firstRow || !lastRow) {
    return { inserted: 0, skipped };
  }

  // Cross-sync dedup: skip workouts that already exist in DB within ±5 minutes
  // with the same activity name (catches Apple Watch + iPhone duplicate uploads)
  let existingSessions;
  try {
    existingSessions = await db
      .select({
        startTime: runningSessions.startTime,
        activityName: runningSessions.activityName,
      })
      .from(runningSessions)
      .where(
        and(
          gte(runningSessions.startTime, new Date(Date.parse(firstRow.startTime) - DEDUP_WINDOW_MS).toISOString()),
          lte(runningSessions.startTime, new Date(Date.parse(lastRow.startTime) + DEDUP_WINDOW_MS).toISOString()),
        ),
      );
  } catch (e) {
    const msg = `Activity dedupe read failed: ${errorMessage(e)}`;
    console.error(`[sync] ${msg}`);
    return { inserted: 0, skipped, error: msg };
  }

  const finalRows = dedupedRows.filter((row) => {
    const rowMs = new Date(row.startTime).getTime();
    const existsInDb = existingSessions.some(
      (existing) =>
        // start_time is unique, so an exact match can never be inserted whatever its name
        existing.startTime === row.startTime ||
        (existing.activityName === row.activityName &&
          Math.abs(new Date(existing.startTime).getTime() - rowMs) < DEDUP_WINDOW_MS),
    );
    if (existsInDb) {
      skipped++;
      return false;
    }
    return true;
  });

  // Insert workouts — D1 has a 100-binding limit; each row = 8 params
  const BATCH_SIZE = 12;
  const errors: string[] = [];
  let inserted = 0;

  for (let i = 0; i < finalRows.length; i += BATCH_SIZE) {
    const batch = finalRows.slice(i, i + BATCH_SIZE);
    const days = [...new Set(batch.map(row => row.startTime.slice(0, 10)))];
    try {
      // One transaction: if the run dies after storing a workout, later runs see nothing new
      // and would never correct that day's summary.
      const [stored] = await db.batch([
        db.insert(runningSessions).values(batch).onConflictDoNothing().returning({ id: runningSessions.id }),
        refreshActivitySummaries(db, days),
      ]);
      inserted += stored.length;
    } catch (e) {
      const msg = `Activity batch failed at offset ${i}: ${errorMessage(e)}`;
      console.error(`[sync] ${msg}`);
      errors.push(msg);
    }
  }

  console.log(`[sync] Activity: inserted ${inserted} workouts, filtered ${skipped} junk or known entries`);

  return { inserted, skipped, ...(errors.length > 0 && { error: errors.join('; ') }) };
}
