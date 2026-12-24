import { cachedRoute } from '@/lib/api';
import { getInsulinRange } from '@/lib/db/queries';
import { getInsulinDaysSince, toDailyInsulin } from '@/lib/db/rollups';
import type { InsulinAPIResponse, InsulinDailyTotal, InsulinStats } from '@/lib/types/insulin';

const DAY_MS = 24 * 60 * 60 * 1000;
const RANGE_DAYS = new Map([
  ['24h', 1],
  ['7d', 7],
  ['30d', 30],
  ['90d', 90],
  ['365d', 365],
]);

const oneDecimal = (units: number) => Math.round(units * 10) / 10;

/** Adds up the rounded daily totals, so the stats match the bars of the chart. */
function buildStats(dailyTotals: InsulinDailyTotal[], bolusCount: number): InsulinStats {
  const days = dailyTotals.length;
  const totalBolus = dailyTotals.reduce((sum, day) => sum + day.bolusTotal, 0);
  const totalBasal = dailyTotals.reduce((sum, day) => sum + day.basalTotal, 0);
  const total = totalBolus + totalBasal;

  return {
    totalBolus: oneDecimal(totalBolus),
    totalBasal: oneDecimal(totalBasal),
    total: oneDecimal(total),
    avgDailyTotal: days > 0 ? oneDecimal(total / days) : 0,
    bolusPercent: total > 0 ? Math.round((totalBolus / total) * 100) : 0,
    basalPercent: total > 0 ? Math.round((totalBasal / total) * 100) : 0,
    bolusCount,
    days,
  };
}

export const GET = cachedRoute<{ range: string }, InsulinAPIResponse>({
  params: query => {
    const range = query.get('range') ?? '7d';
    return { range: RANGE_DAYS.has(range) ? range : '7d' };
  },
  empty: () => ({ dailyTotals: [], stats: buildStats([], 0) }),
  load: async (db, { range }, now) => {
    const start = new Date(now.getTime() - (RANGE_DAYS.get(range) ?? 7) * DAY_MS).toISOString();
    const [days, doses] = await Promise.all([
      getInsulinDaysSince(db, start),
      // The glucose chart draws the single doses of the last day
      range === '24h' ? getInsulinRange(db, start, now.toISOString()) : undefined,
    ]);
    const dailyTotals = toDailyInsulin(days);
    const bolusCount = days.reduce((sum, day) => sum + day.bolusCount, 0);
    return { dailyTotals, stats: buildStats(dailyTotals, bolusCount), ...(doses && { doses }) };
  },
});
