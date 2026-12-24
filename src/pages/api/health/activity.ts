import { buildActivityResponse } from '@/lib/activity-stats';
import { cachedRoute } from '@/lib/api';
import { getActivityRange, getActivitySessions } from '@/lib/db/queries';

const DAY_MS = 24 * 60 * 60 * 1000;
const RANGE_DAYS = new Map([
  ['7d', 7],
  ['30d', 30],
  ['90d', 90],
  ['365d', 365],
]);

const isYear = (range: string) => /^20\d\d$/.test(range);

function rangeBounds(range: string, now: Date): [startDate: string, endDate: string] {
  if (isYear(range)) {
    const today = now.toISOString().slice(0, 10);
    return [`${range}-01-01`, `${parseInt(range) + 1}-01-01` < today ? `${range}-12-31` : today];
  }
  return [new Date(now.getTime() - (RANGE_DAYS.get(range) ?? 7) * DAY_MS).toISOString(), now.toISOString()];
}

export const GET = cachedRoute({
  params: query => {
    const range = query.get('range') ?? '7d';
    return { range: RANGE_DAYS.has(range) || isYear(range) ? range : '7d' };
  },
  empty: () => buildActivityResponse([], []),
  load: async (db, { range }, now) => {
    const [startDate, endDate] = rangeBounds(range, now);
    return buildActivityResponse(
      ...(await Promise.all([getActivitySessions(db, startDate, endDate), getActivityRange(db, startDate, endDate)])),
    );
  },
});
