import type { getActivityRange, getActivitySessions } from '@/lib/db/queries';
import type { ActivityAPIResponse, HRZoneDistribution, WeeklyDistance } from '@/lib/types/activity';

type Session = Awaited<ReturnType<typeof getActivitySessions>>[number];
type Summary = Awaited<ReturnType<typeof getActivityRange>>[number];

const MAX_HR = 190;

const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits;

/** Adds like SQLite's `sum()`, error compensation included: a plain loop can round the second decimal differently. */
function sum(values: (number | null)[]): number {
  let total = 0;
  let lost = 0;
  for (const value of values) {
    if (value === null) continue;
    const next = total + value;
    lost += Math.abs(total) > Math.abs(value) ? total - next + value : value - next + total;
    total = next;
  }
  return total + lost;
}

function computeHRZones(sessions: Session[]): HRZoneDistribution {
  const zones = { zone1: 0, zone2: 0, zone3: 0, zone4: 0, zone5: 0 };
  let total = 0;

  for (const { avgHeartRate } of sessions) {
    if (!avgHeartRate || avgHeartRate <= 0) continue;
    total++;
    const pct = avgHeartRate / MAX_HR;
    if (pct < 0.6) zones.zone1++;
    else if (pct < 0.7) zones.zone2++;
    else if (pct < 0.8) zones.zone3++;
    else if (pct < 0.9) zones.zone4++;
    else zones.zone5++;
  }

  const percent = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 100));
  return {
    zone1: percent(zones.zone1),
    zone2: percent(zones.zone2),
    zone3: percent(zones.zone3),
    zone4: percent(zones.zone4),
    zone5: percent(zones.zone5),
  };
}

function computeWeeklyDistances(oldestFirst: Session[]): WeeklyDistance[] {
  const weeks = new Map<string, Session[]>();
  for (const session of oldestFirst) {
    const week = weeks.get(session.weekStart);
    if (week) week.push(session);
    else weeks.set(session.weekStart, [session]);
  }

  return [...weeks].map(([weekStart, sessions]) => {
    const distance = (activity?: string) =>
      round(sum(sessions.filter(s => !activity || s.activityName === activity).map(s => s.distanceKm)), 2);
    return {
      weekStart,
      totalDistanceKm: distance(),
      runCount: sessions.length,
      runningDistanceKm: distance('Running'),
      cyclingDistanceKm: distance('Cycling'),
    };
  });
}

/** Builds the whole activity answer from the range's sessions (newest first) and daily summaries. */
export function buildActivityResponse(sessions: Session[], dailySummaries: Summary[]): ActivityAPIResponse {
  const oldestFirst = sessions.toReversed();
  const days = dailySummaries.length;
  const totalCalories = sum(dailySummaries.map(d => d.activeCalories));
  const totalExerciseMinutes = sum(dailySummaries.map(d => d.exerciseMinutes));

  const distances = oldestFirst.map(s => s.distanceKm);
  const totalDistance = sum(distances);
  const totalDurationSeconds = sum(oldestFirst.map(s => s.durationSeconds));
  const heartRates = oldestFirst.map(s => s.avgHeartRate).filter(hr => hr !== null);
  const paced = oldestFirst.flatMap(({ startTime, avgPaceSecPerKm, distanceKm, activityName, avgHeartRate }) =>
    avgPaceSecPerKm !== null && avgPaceSecPerKm > 0
      ? [{ startTime, avgPaceSecPerKm, distanceKm: distanceKm ?? 0, activityName, avgHeartRate }]
      : [],
  );

  return {
    workouts: sessions.map(({ elevationGainM, weekStart, ...workout }) => workout),
    dailySummaries,
    activityStats: {
      totalCalories,
      totalExerciseMinutes,
      avgCalories: days > 0 ? Math.round(totalCalories / days) : 0,
      avgExerciseMinutes: days > 0 ? Math.round(totalExerciseMinutes / days) : 0,
      days,
    },
    runningStats: {
      totalDistanceKm: round(totalDistance, 2),
      totalDurationSeconds,
      avgPaceSecPerKm: totalDistance > 0 ? Math.round(totalDurationSeconds / totalDistance) : 0,
      avgHeartRate: heartRates.length > 0 ? Math.round(sum(heartRates) / heartRates.length) : 0,
      workoutCount: sessions.length,
      longestRunKm: round(Math.max(0, ...distances.map(d => d ?? 0)), 2),
      fastestPaceSecPerKm: paced.length > 0 ? Math.min(...paced.map(p => p.avgPaceSecPerKm)) : 0,
      totalElevationGainM: round(sum(oldestFirst.map(s => s.elevationGainM)), 1),
      totalActiveCalories: sum(oldestFirst.map(s => s.activeCalories)),
    },
    weeklyDistances: computeWeeklyDistances(oldestFirst),
    paceHistory: paced.map(({ startTime, avgPaceSecPerKm, distanceKm, activityName }) => ({
      startTime,
      avgPaceSecPerKm,
      distanceKm,
      activityName: activityName ?? 'Workout',
    })),
    hrZones: computeHRZones(sessions),
    paceHRCorrelation: paced.flatMap(({ avgPaceSecPerKm, avgHeartRate, distanceKm, startTime }) =>
      avgHeartRate === null ? [] : [{ avgPaceSecPerKm, avgHeartRate, distanceKm, startTime }],
    ),
  };
}
