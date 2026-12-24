import { and, desc, gte, lte } from 'drizzle-orm';
import { cachedRoute } from '@/lib/api';
import { getGlucoseDays, getInsulinDays, toDailyInsulin, toDailyTIR, toReadings } from '@/lib/db/rollups';
import { activitySummaries, runningSessions } from '@/lib/db/schema';
import type { CalendarAPIResponse } from '@/lib/types/calendar';

export const GET = cachedRoute<{ month: string }, CalendarAPIResponse>({
  params: (query, now) => {
    const month = query.get('month') ?? '';
    // The page asks for the visitor's local month, which can be one ahead of UTC
    const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1)).toISOString().slice(0, 7);
    const known = /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && month >= '2000-01' && month <= nextMonth;
    return { month: known ? month : now.toISOString().slice(0, 7) };
  },
  empty: ({ month }) => ({
    month,
    glucoseReadings: [],
    dailyTIR: [],
    dailySummaries: [],
    workouts: [],
    dailyInsulin: [],
  }),
  load: async (db, { month }) => {
    const firstDay = `${month}-01`;
    const nextMonth = new Date(firstDay);
    nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
    const lastMoment = new Date(nextMonth.getTime() - 1).toISOString();
    const lastDay = lastMoment.slice(0, 10);

    const { date, exerciseMinutes, activeCalories, steps } = activitySummaries;
    const { startTime, distanceKm, durationSeconds, avgHeartRate, activityName } = runningSessions;

    const [glucoseDays, insulinDays, dailySummaries, workouts] = await Promise.all([
      getGlucoseDays(db, firstDay, lastDay, 'every3rd'),
      getInsulinDays(db, firstDay, lastDay),
      db
        .select({ date, exerciseMinutes, activeCalories, steps })
        .from(activitySummaries)
        .where(and(gte(date, firstDay), lte(date, lastDay)))
        .orderBy(date),
      db
        .select({ startTime, distanceKm, durationSeconds, avgHeartRate, activityName })
        .from(runningSessions)
        .where(and(gte(startTime, `${firstDay}T00:00:00.000Z`), lte(startTime, lastMoment)))
        .orderBy(desc(startTime)),
    ]);

    return {
      month,
      glucoseReadings: toReadings(glucoseDays).map(({ timestamp, value }) => ({ timestamp, value })),
      dailyTIR: toDailyTIR(glucoseDays),
      dailySummaries,
      workouts,
      dailyInsulin: toDailyInsulin(insulinDays),
    };
  },
});
