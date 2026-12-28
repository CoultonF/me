import type { ActivityAPIResponse } from '@/lib/types/activity';
import type { GlucoseAPIResponse } from '@/lib/types/glucose';
import type { InsulinAPIResponse } from '@/lib/types/insulin';
import type { RacesAPIResponse } from '@/lib/types/races';
import type { Dial } from '../time';
import { toActivities, type Activities } from './activities';
import { toCode, type Code, type CodeAPIResponse } from './code';
import { fetchJson } from './fetch-json';
import { toRaces, type Race } from './races';
import { toReadings, toToday, type Reading, type Today } from './today';

/** The page preloads these two, because the table waits for them. */
export const TODAY_ADDRESSES = {
  glucose: '/api/health/glucose?range=24h',
  insulin: '/api/health/insulin?range=24h',
} as const;

/**
 * Everything the table knows. Each part is fetched the first time something asks for it and then kept, because most
 * visitors open only one or two objects. A part that failed is asked for again next time.
 */
export interface TableData {
  today(): Promise<Today>;
  /** A week of glucose, oldest first: every 20 minutes or so, and all readings of the last 24 hours. */
  week(): Promise<readonly Reading[]>;
  activities(): Promise<Activities>;
  races(): Promise<readonly Race[]>;
  code(): Promise<Code>;
}

function once<Data>(load: () => Promise<Data>): () => Promise<Data> {
  let answer: Promise<Data> | undefined;
  return () =>
    (answer ??= load().catch((error: unknown) => {
      answer = undefined;
      throw error;
    }));
}

export function createTableData(dial: Dial): TableData {
  // Kept one by one, so that a second try asks only for what is missing
  const glucose = once(() => fetchJson<GlucoseAPIResponse>(TODAY_ADDRESSES.glucose));
  const insulin = once(() => fetchJson<InsulinAPIResponse>(TODAY_ADDRESSES.insulin));
  const races = once(() => fetchJson<RacesAPIResponse>('/api/health/races'));
  const today = once(async () => toToday(...(await Promise.all([glucose(), insulin()])), dial));
  const activities = once(async () =>
    toActivities(await fetchJson<ActivityAPIResponse>('/api/health/activity?range=365d')),
  );
  return {
    today,
    activities,
    week: once(async () => {
      const [{ readings }, week] = await Promise.all([
        today(),
        fetchJson<GlucoseAPIResponse>('/api/health/glucose?range=7d'),
      ]);
      const start = readings[0]?.at ?? dial.now;
      return [...toReadings(week.readings).filter(({ at }) => at < start), ...readings];
    }),
    races: once(async () => {
      const [answer, { workouts }] = await Promise.all([races(), activities()]);
      return toRaces(answer, workouts);
    }),
    code: once(async () => toCode(await fetchJson<CodeAPIResponse>('/api/code/github?range=365d'))),
  };
}
