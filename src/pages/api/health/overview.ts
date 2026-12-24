import { cachedRoute } from '@/lib/api';
import { getExerciseDays, getWorkoutDistances } from '@/lib/db/queries';
import { getGlucoseDays, getInsulinDays, toDailyInsulin, toDailyTIR } from '@/lib/db/rollups';
import type { OverviewAPIResponse } from '@/lib/types/overview';

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/** The past 365 days: totals of whole UTC days, and the workouts newest first. */
export const GET = cachedRoute({
  params: () => ({}),
  empty: (): OverviewAPIResponse => ({ dailyTIR: [], dailySummaries: [], workouts: [], dailyInsulin: [] }),
  load: async (db, _params, now) => {
    const start = new Date(now.getTime() - YEAR_MS).toISOString();
    const end = now.toISOString();
    const firstDay = start.slice(0, 10);
    const today = end.slice(0, 10);

    const [glucoseDays, dailySummaries, workouts, insulinDays] = await db.batch([
      getGlucoseDays(db, firstDay, today),
      getExerciseDays(db, firstDay, today),
      getWorkoutDistances(db, start, end),
      getInsulinDays(db, firstDay, today),
    ]);

    return {
      dailyTIR: toDailyTIR(glucoseDays),
      dailySummaries,
      workouts,
      dailyInsulin: toDailyInsulin(insulinDays),
    };
  },
});
