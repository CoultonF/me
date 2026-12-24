import { eq, getTableColumns, getTableName, sql, type SQL } from 'drizzle-orm';
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';
import type { WifeDatabase } from '../db/wife-client';
import {
  dailyActivity,
  workouts,
  heartRateDaily,
  vitals,
  sleepSessions,
  bodyMeasurements,
  syncState,
} from '../db/wife-schema';
import type {
  AppleHealthSyncPayload,
  DailyActivityPayload,
  WorkoutPayload,
  HeartRateDailyPayload,
  VitalPayload,
  SleepSessionPayload,
  BodyMeasurementPayload,
  SyncResult,
} from './types';

const D1_BATCH_LIMIT = 500;

/**
 * Id of the row already stored under this natural key, or null for a new row. Upserts insert with it and conflict on
 * `id`, because an insert without an id makes AUTOINCREMENT write `sqlite_sequence` even when no row changes.
 */
export function existingId(table: SQLiteTable & { id: SQLiteColumn }, ...key: [SQL, ...SQL[]]) {
  return sql`(select ${table.id} from ${table} where ${sql.join(key, sql` and `)})`;
}

/**
 * True when any column except `id` and `updated_at` differs from the incoming row. `IS NOT` treats nulls as equal.
 * Plain text built once per table, because assembling it for every row is slow enough to matter for the CPU limit.
 */
export function dataDiffers(table: SQLiteTable) {
  const dataColumns = Object.values(getTableColumns(table)).filter((c) => c.name !== 'id' && c.name !== 'updated_at');
  return sql.raw(
    dataColumns.map((c) => `"${getTableName(table)}"."${c.name}" is not excluded."${c.name}"`).join(' or '),
  );
}

function buildDailyActivityQueries(db: WifeDatabase, rows: DailyActivityPayload[]) {
  const changed = dataDiffers(dailyActivity);
  return rows.map((row) =>
    db.insert(dailyActivity).values({
      id: existingId(dailyActivity, eq(dailyActivity.date, row.date)),
      date: row.date,
      steps: row.steps ?? null,
      activeCalories: row.activeCalories ?? null,
      basalCalories: row.basalCalories ?? null,
      exerciseMinutes: row.exerciseMinutes ?? null,
      standHours: row.standHours ?? null,
      walkDistanceKm: row.walkDistanceKm ?? null,
      cycleDistanceKm: row.cycleDistanceKm ?? null,
      updatedAt: sql`datetime('now')`,
    }).onConflictDoUpdate({
      target: dailyActivity.id,
      set: {
        steps: sql`excluded.steps`,
        activeCalories: sql`excluded.active_calories`,
        basalCalories: sql`excluded.basal_calories`,
        exerciseMinutes: sql`excluded.exercise_minutes`,
        standHours: sql`excluded.stand_hours`,
        walkDistanceKm: sql`excluded.walk_distance_km`,
        cycleDistanceKm: sql`excluded.cycle_distance_km`,
        updatedAt: sql`datetime('now')`,
      },
      setWhere: changed,
    })
  );
}

function buildWorkoutQueries(db: WifeDatabase, rows: WorkoutPayload[]) {
  const changed = dataDiffers(workouts);
  return rows.map((row) =>
    db.insert(workouts).values({
      id: existingId(workouts, eq(workouts.workoutType, row.workoutType), eq(workouts.startTime, row.startTime)),
      workoutType: row.workoutType,
      startTime: row.startTime,
      endTime: row.endTime ?? null,
      durationSeconds: row.durationSeconds ?? null,
      distanceKm: row.distanceKm ?? null,
      activeCalories: row.activeCalories ?? null,
      avgHeartRate: row.avgHeartRate ?? null,
      maxHeartRate: row.maxHeartRate ?? null,
      updatedAt: sql`datetime('now')`,
    }).onConflictDoUpdate({
      target: workouts.id,
      set: {
        endTime: sql`excluded.end_time`,
        durationSeconds: sql`excluded.duration_seconds`,
        distanceKm: sql`excluded.distance_km`,
        activeCalories: sql`excluded.active_calories`,
        avgHeartRate: sql`excluded.avg_heart_rate`,
        maxHeartRate: sql`excluded.max_heart_rate`,
        updatedAt: sql`datetime('now')`,
      },
      setWhere: changed,
    })
  );
}

const RESTING_HR_CAP = 60;

function buildHeartRateDailyQueries(db: WifeDatabase, rows: HeartRateDailyPayload[]) {
  const changed = dataDiffers(heartRateDaily);
  return rows.map((row) => {
    const restingHR = row.restingHR != null && row.restingHR > RESTING_HR_CAP ? null : (row.restingHR ?? null);
    return db.insert(heartRateDaily).values({
      id: existingId(heartRateDaily, eq(heartRateDaily.date, row.date)),
      date: row.date,
      restingHR,
      walkingHRAvg: row.walkingHRAvg ?? null,
      hrv: row.hrv ?? null,
      updatedAt: sql`datetime('now')`,
    }).onConflictDoUpdate({
      target: heartRateDaily.id,
      set: {
        restingHR: sql`excluded.resting_hr`,
        walkingHRAvg: sql`excluded.walking_hr_avg`,
        hrv: sql`excluded.hrv`,
        updatedAt: sql`datetime('now')`,
      },
      setWhere: changed,
    });
  });
}

function buildVitalQueries(db: WifeDatabase, rows: VitalPayload[]) {
  const changed = dataDiffers(vitals);
  return rows.map((row) =>
    db.insert(vitals).values({
      id: existingId(vitals, eq(vitals.type, row.type), eq(vitals.date, row.date)),
      type: row.type,
      date: row.date,
      value: row.value,
      updatedAt: sql`datetime('now')`,
    }).onConflictDoUpdate({
      target: vitals.id,
      set: {
        value: sql`excluded.value`,
        updatedAt: sql`datetime('now')`,
      },
      setWhere: changed,
    })
  );
}

function buildSleepSessionQueries(db: WifeDatabase, rows: SleepSessionPayload[]) {
  const changed = dataDiffers(sleepSessions);
  return rows.map((row) =>
    db.insert(sleepSessions).values({
      id: existingId(sleepSessions, eq(sleepSessions.date, row.date)),
      date: row.date,
      bedtime: row.bedtime ?? null,
      wakeTime: row.wakeTime ?? null,
      totalMinutes: row.totalMinutes ?? null,
      remMinutes: row.remMinutes ?? null,
      coreMinutes: row.coreMinutes ?? null,
      deepMinutes: row.deepMinutes ?? null,
      awakeMinutes: row.awakeMinutes ?? null,
      updatedAt: sql`datetime('now')`,
    }).onConflictDoUpdate({
      target: sleepSessions.id,
      set: {
        bedtime: sql`excluded.bedtime`,
        wakeTime: sql`excluded.wake_time`,
        totalMinutes: sql`excluded.total_minutes`,
        remMinutes: sql`excluded.rem_minutes`,
        coreMinutes: sql`excluded.core_minutes`,
        deepMinutes: sql`excluded.deep_minutes`,
        awakeMinutes: sql`excluded.awake_minutes`,
        updatedAt: sql`datetime('now')`,
      },
      setWhere: changed,
    })
  );
}

function buildBodyMeasurementQueries(db: WifeDatabase, rows: BodyMeasurementPayload[]) {
  const changed = dataDiffers(bodyMeasurements);
  return rows.map((row) =>
    db.insert(bodyMeasurements).values({
      id: existingId(bodyMeasurements, eq(bodyMeasurements.type, row.type), eq(bodyMeasurements.date, row.date)),
      type: row.type,
      date: row.date,
      value: row.value,
      updatedAt: sql`datetime('now')`,
    }).onConflictDoUpdate({
      target: bodyMeasurements.id,
      set: {
        value: sql`excluded.value`,
        updatedAt: sql`datetime('now')`,
      },
      setWhere: changed,
    })
  );
}

export async function ingestAppleHealthData(
  db: WifeDatabase,
  payload: AppleHealthSyncPayload,
): Promise<SyncResult> {
  const result: SyncResult = {};
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allQueries: any[] = [];

  if (payload.dailyActivity?.length) {
    const queries = buildDailyActivityQueries(db, payload.dailyActivity);
    allQueries.push(...queries);
    result.dailyActivity = payload.dailyActivity.length;
  }
  if (payload.workouts?.length) {
    const queries = buildWorkoutQueries(db, payload.workouts);
    allQueries.push(...queries);
    result.workouts = payload.workouts.length;
  }
  if (payload.heartRateDaily?.length) {
    const queries = buildHeartRateDailyQueries(db, payload.heartRateDaily);
    allQueries.push(...queries);
    result.heartRateDaily = payload.heartRateDaily.length;
  }
  if (payload.vitals?.length) {
    const queries = buildVitalQueries(db, payload.vitals);
    allQueries.push(...queries);
    result.vitals = payload.vitals.length;
  }
  if (payload.sleepSessions?.length) {
    const queries = buildSleepSessionQueries(db, payload.sleepSessions);
    allQueries.push(...queries);
    result.sleepSessions = payload.sleepSessions.length;
  }
  if (payload.bodyMeasurements?.length) {
    const queries = buildBodyMeasurementQueries(db, payload.bodyMeasurements);
    allQueries.push(...queries);
    result.bodyMeasurements = payload.bodyMeasurements.length;
  }

  // Sync state update
  allQueries.push(
    db.insert(syncState).values({
      key: 'last_sync',
      value: payload.syncTimestamp,
    }).onConflictDoUpdate({
      target: syncState.key,
      set: { value: sql`excluded.value` },
    })
  );

  // Execute in chunks of D1_BATCH_LIMIT
  for (let i = 0; i < allQueries.length; i += D1_BATCH_LIMIT) {
    const chunk = allQueries.slice(i, i + D1_BATCH_LIMIT);
    await db.batch(chunk as [typeof chunk[0], ...typeof chunk]);
  }

  return result;
}
