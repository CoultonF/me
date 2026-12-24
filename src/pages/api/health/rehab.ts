import { cachedRoute } from '@/lib/api';
import { getInjuryPeriod, getRehabLogRange, getRehabStats } from '@/lib/db/queries';
import type { RehabAPIResponse } from '@/lib/types/rehab';

export const GET = cachedRoute({
  // The day is part of the cache key, so yesterday's answer is not served after midnight.
  params: (_query, now) => ({ today: now.toISOString().slice(0, 10) }),
  empty: (): RehabAPIResponse => ({
    today: { date: '', completedIds: [] },
    stats: { currentStreak: 0, totalDays: 0, totalExercises: 0, dailyCounts: [] },
    injuryPeriod: null,
  }),
  load: async (db, { today }, now) => {
    const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const [log, injuryPeriod] = await Promise.all([getRehabLogRange(db, ninetyDaysAgo, today), getInjuryPeriod(db)]);
    const completedIds = log.filter((r) => r.date === today).map((r) => r.exerciseId);

    return { today: { date: today, completedIds }, stats: getRehabStats(log, today), injuryPeriod };
  },
});
