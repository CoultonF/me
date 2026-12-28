import { cachedRoute } from '@/lib/api';
import { getGlucoseSince, getLatestGlucose } from '@/lib/db/queries';
import { getGlucoseDaysSince, toDailyTIR, toReadings } from '@/lib/db/rollups';
import { sum } from '@/lib/sum';
import type { GlucoseAPIResponse, GlucoseReading, GlucoseStats } from '@/lib/types/glucose';

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS = { '2h': 2 / 24, '24h': 1, '7d': 7, '30d': 30, '90d': 90, '365d': 365 };
const SAMPLES = { '7d': 'every4th', '30d': 'every17th', '90d': 'every52nd', '365d': undefined } as const;

type Range = keyof typeof DAYS;
type Totals = Omit<Awaited<ReturnType<typeof getGlucoseDaysSince>>[number], 'date' | 'samples'>;

const NO_STATS: GlucoseStats = {
  min: 0,
  max: 0,
  avg: 0,
  count: 0,
  timeInRange: { low: 0, normal: 0, high: 0, veryHigh: 0 },
};

function isRange(range: string | null): range is Range {
  return range !== null && Object.hasOwn(DAYS, range);
}

const oneDecimal = (value: number) => Math.round(value * 10) / 10;

function toTotals({ value }: GlucoseReading): Totals {
  return {
    count: 1,
    sum: value,
    min: value,
    max: value,
    low: Number(value < 3.9),
    normal: Number(value >= 3.9 && value <= 10.0),
    high: Number(value > 10.0 && value <= 13.9),
    veryHigh: Number(value > 13.9),
  };
}

function toStats(totals: Totals[]): GlucoseStats {
  if (totals.length === 0) return NO_STATS;

  const add = (key: keyof Totals) => sum(totals.map(row => row[key]));
  const count = add('count');
  const percent = (key: keyof Totals) => Math.round((add(key) / count) * 100);
  return {
    min: oneDecimal(Math.min(...totals.map(row => row.min))),
    max: oneDecimal(Math.max(...totals.map(row => row.max))),
    avg: oneDecimal(add('sum') / count),
    count,
    timeInRange: {
      low: percent('low'),
      normal: percent('normal'),
      high: percent('high'),
      veryHigh: percent('veryHigh'),
    },
  };
}

export const GET = cachedRoute<{ range: Range }, GlucoseAPIResponse>({
  params: query => {
    const range = query.get('range');
    return { range: isRange(range) ? range : '24h' };
  },
  empty: () => ({ latest: null, readings: [], stats: NO_STATS }),
  // A new reading is usually here six minutes after the last one. If it is late, it can come any moment.
  maxAge: ({ latest }, now) => {
    const age = latest ? (now.getTime() - Date.parse(latest.timestamp)) / 1000 : Infinity;
    if (age > 900) return 60;
    return Math.ceil(Math.max(20, Math.min(300, 360 - age)));
  },
  load: async (db, { range }, now) => {
    const start = new Date(now.getTime() - DAYS[range] * DAY_MS).toISOString();

    if (range === '2h' || range === '24h') {
      const readings = await getGlucoseSince(db, start);
      const latest = readings.at(-1) ?? (await getLatestGlucose(db));
      return { latest, readings, stats: toStats(readings.map(toTotals)) };
    }

    const [latest, days] = await Promise.all([getLatestGlucose(db), getGlucoseDaysSince(db, start, SAMPLES[range])]);
    if (range === '365d') return { latest, readings: [], stats: NO_STATS, dailyTIR: toDailyTIR(days) };
    return { latest, readings: toReadings(days), stats: toStats(days) };
  },
});
