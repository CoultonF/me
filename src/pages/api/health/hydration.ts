import { cachedRoute } from '@/lib/api';
import { getHydrationGoal, getHydrationLog, getHydrationStats } from '@/lib/db/queries';
import type { HydrationAPIResponse } from '@/lib/types/hydration';

const DAY_MS = 24 * 60 * 60 * 1000;
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const GET = cachedRoute({
  params: (query, now) => {
    const today = query.get('today');
    const tz = parseInt(query.get('tz') ?? '', 10);
    // Somewhere on Earth it is yesterday, today or tomorrow, and every time zone is a multiple of 15 minutes.
    const isLocalDate = [-1, 0, 1].some((days) => isoDay(now.getTime() + days * DAY_MS) === today);
    return {
      today: today && isLocalDate ? today : isoDay(now.getTime()),
      tz: tz % 15 === 0 && tz >= -720 && tz <= 840 ? String(tz) : '0',
    };
  },
  empty: (): HydrationAPIResponse => ({
    today: { date: '', totalMl: 0, goalMl: 2500, entries: [] },
    stats: { currentStreak: 0, avgDailyMl: 0, totalDays: 0, dailyTotals: [] },
  }),
  load: async (db, { today, tz }) => {
    const [log, goalMl] = await Promise.all([
      getHydrationLog(db, isoDay(Date.parse(today) - 90 * DAY_MS), today, Number(tz)),
      getHydrationGoal(db),
    ]);
    const entries = log.filter(({ day }) => day === today).map(({ entry }) => entry);
    const totalMl = entries.reduce((s, e) => s + e.amountMl, 0);

    return { today: { date: today, totalMl, goalMl, entries }, stats: getHydrationStats(log, today, goalMl) };
  },
});
