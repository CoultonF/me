import { desc, and, gte, inArray, lt, lte, sql } from 'drizzle-orm';
import { addDays } from '../dates';
import { sum } from '../sum';
import type { WifeDatabase } from './wife-client';
import { dailyActivity, workouts, heartRateDaily, sleepSessions, vitals } from './wife-schema';
import type {
  StephActivityDay,
  StephWorkout,
  StephHeartRateDay,
  StephSleepSession,
  StephVital,
  StephActivityStats,
  StephWorkoutStats,
  StephSleepStats,
  StephHRZoneDistribution,
  WorkoutTypeBreakdown,
  WeeklyWorkoutVolume,
} from '../types/steph-activity';

export async function getStephDailyActivity(db: WifeDatabase, start: string, end: string): Promise<StephActivityDay[]> {
  const rows = await db
    .select({
      date: dailyActivity.date,
      steps: dailyActivity.steps,
      activeCalories: dailyActivity.activeCalories,
      exerciseMinutes: dailyActivity.exerciseMinutes,
      standHours: dailyActivity.standHours,
      walkDistanceKm: dailyActivity.walkDistanceKm,
      cycleDistanceKm: dailyActivity.cycleDistanceKm,
    })
    .from(dailyActivity)
    .where(and(gte(dailyActivity.date, start), lte(dailyActivity.date, end)))
    .orderBy(dailyActivity.date);
  return rows;
}

interface StephWorkoutRow extends StephWorkout {
  /** UTC date of the start; null when SQLite cannot parse the start time. */
  day: string | null;
  weekStart: string;
}

/**
 * Workouts from the day before `start` to the day after `end`, newest first. The extra days cover start times written
 * with an offset, whose UTC date can be one day off.
 */
export async function getStephWorkouts(db: WifeDatabase, start: string, end: string): Promise<StephWorkoutRow[]> {
  const rows = await db
    .select({
      workoutType: workouts.workoutType,
      startTime: workouts.startTime,
      endTime: workouts.endTime,
      durationSeconds: workouts.durationSeconds,
      distanceKm: workouts.distanceKm,
      activeCalories: workouts.activeCalories,
      avgHeartRate: workouts.avgHeartRate,
      maxHeartRate: workouts.maxHeartRate,
      day: sql<string | null>`date(${workouts.startTime})`,
      weekStart: sql<string>`date(${workouts.startTime}, 'weekday 1', '-7 days')`,
    })
    .from(workouts)
    .where(and(gte(workouts.startTime, addDays(start, -1)), lt(workouts.startTime, addDays(end, 2))))
    .orderBy(desc(workouts.startTime));
  return rows;
}

export async function getStephHeartRate(db: WifeDatabase, start: string, end: string): Promise<StephHeartRateDay[]> {
  const rows = await db
    .select({
      date: heartRateDaily.date,
      restingHR: heartRateDaily.restingHR,
      walkingHRAvg: heartRateDaily.walkingHRAvg,
      hrv: heartRateDaily.hrv,
    })
    .from(heartRateDaily)
    .where(and(gte(heartRateDaily.date, start), lte(heartRateDaily.date, end)))
    .orderBy(heartRateDaily.date);
  return rows;
}

export async function getStephSleep(db: WifeDatabase, start: string, end: string): Promise<StephSleepSession[]> {
  const rows = await db
    .select({
      date: sleepSessions.date,
      bedtime: sleepSessions.bedtime,
      wakeTime: sleepSessions.wakeTime,
      totalMinutes: sleepSessions.totalMinutes,
      remMinutes: sleepSessions.remMinutes,
      coreMinutes: sleepSessions.coreMinutes,
      deepMinutes: sleepSessions.deepMinutes,
      awakeMinutes: sleepSessions.awakeMinutes,
    })
    .from(sleepSessions)
    .where(and(gte(sleepSessions.date, start), lte(sleepSessions.date, end)))
    .orderBy(sleepSessions.date);
  return rows;
}

// Every type `vitalSchema` accepts. Naming them lets SQLite search the (type, date) index instead of scanning the table.
const VITAL_TYPES = ['vo2max', 'respiratory_rate', 'spo2'];

export async function getStephVitals(db: WifeDatabase, start: string, end: string): Promise<StephVital[]> {
  const rows = await db
    .select({
      type: vitals.type,
      date: vitals.date,
      value: vitals.value,
    })
    .from(vitals)
    .where(and(inArray(vitals.type, VITAL_TYPES), gte(vitals.date, start), lte(vitals.date, end)))
    .orderBy(vitals.date, vitals.id);
  return rows;
}

function roundedAverage(values: (number | null)[]): number {
  return Math.round(sum(values) / (values.filter(v => v !== null).length || 1));
}

function roundedKm(rows: StephWorkout[]): number {
  return Math.round(sum(rows.map(w => w.distanceKm)) * 100) / 100;
}

/** Days without exercise minutes get the length of that day's workouts. */
export function fillExerciseMinutes(days: StephActivityDay[], rows: StephWorkoutRow[]): StephActivityDay[] {
  const byDay = Map.groupBy(rows.filter(w => w.durationSeconds !== null), w => w.day);
  return days.map(d => {
    const timed = byDay.get(d.date);
    const minutes = timed ? Math.round(sum(timed.map(w => w.durationSeconds)) / 60) : null;
    return { ...d, exerciseMinutes: d.exerciseMinutes ?? minutes };
  });
}

export function computeStephActivityStats(days: StephActivityDay[]): StephActivityStats {
  return {
    avgCalories: days.length > 0 ? Math.round(sum(days.map(d => d.activeCalories)) / days.length) : 0,
    totalExercise: sum(days.map(d => d.exerciseMinutes)),
    totalSteps: sum(days.map(d => d.steps)),
    days: days.length,
  };
}

export function computeStephWorkoutStats(rows: StephWorkout[]): StephWorkoutStats {
  return {
    count: rows.length,
    totalDistanceKm: roundedKm(rows),
    avgHR: roundedAverage(rows.map(w => w.avgHeartRate)),
    totalDurationSeconds: sum(rows.map(w => w.durationSeconds)),
  };
}

export function computeStephSleepStats(nights: StephSleepSession[]): StephSleepStats {
  return {
    avgTotalMinutes: roundedAverage(nights.map(n => n.totalMinutes)),
    avgRemMinutes: roundedAverage(nights.map(n => n.remMinutes)),
    avgDeepMinutes: roundedAverage(nights.map(n => n.deepMinutes)),
    avgCoreMinutes: roundedAverage(nights.map(n => n.coreMinutes)),
    avgAwakeMinutes: roundedAverage(nights.map(n => n.awakeMinutes)),
    nights: nights.length,
  };
}

export function computeStephWeeklyVolume(rows: StephWorkoutRow[]): WeeklyWorkoutVolume[] {
  return [...Map.groupBy(rows, w => w.weekStart)]
    .sort(([a], [b]) => ((a ?? '') < (b ?? '') ? -1 : 1)) // an unreadable start time has no week and sorts first
    .map(([weekStart, group]) => ({ weekStart, totalDistanceKm: roundedKm(group), count: group.length }));
}

/** Longest total first, then by name. */
export function computeStephTypeBreakdown(rows: StephWorkout[]): WorkoutTypeBreakdown[] {
  return [...Map.groupBy(rows, w => w.workoutType)]
    .map(([type, group]) => ({
      type,
      totalDurationSeconds: sum(group.map(w => w.durationSeconds)),
      count: group.length,
    }))
    .sort((a, b) => b.totalDurationSeconds - a.totalDurationSeconds || (a.type < b.type ? -1 : 1));
}

const STEPH_MAX_HR = 185;

export function computeStephHRZones(workoutList: { avgHeartRate: number | null }[]): StephHRZoneDistribution {
  const counts = { zone1: 0, zone2: 0, zone3: 0, zone4: 0, zone5: 0 };
  let total = 0;

  for (const w of workoutList) {
    if (!w.avgHeartRate || w.avgHeartRate <= 0) continue;
    total++;
    const pct = w.avgHeartRate / STEPH_MAX_HR;
    if (pct < 0.6) counts.zone1++;
    else if (pct < 0.7) counts.zone2++;
    else if (pct < 0.8) counts.zone3++;
    else if (pct < 0.9) counts.zone4++;
    else counts.zone5++;
  }

  if (total === 0) return { zone1: 0, zone2: 0, zone3: 0, zone4: 0, zone5: 0 };

  return {
    zone1: Math.round((counts.zone1 / total) * 100),
    zone2: Math.round((counts.zone2 / total) * 100),
    zone3: Math.round((counts.zone3 / total) * 100),
    zone4: Math.round((counts.zone4 / total) * 100),
    zone5: Math.round((counts.zone5 / total) * 100),
  };
}
