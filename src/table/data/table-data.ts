import type { ActivityAPIResponse } from '@/lib/types/activity';
import type { GlucoseAPIResponse } from '@/lib/types/glucose';
import type { RacesAPIResponse } from '@/lib/types/races';
import type { Dial } from '../time';
import { toActivities, type Activities } from './activities';
import { toCode, type Code, type CodeAPIResponse } from './code';
import { fetchJson } from './fetch-json';
import { toRaces, type Race } from './races';
import { createSensor } from './sensor';
import { toReadings, type Reading, type Today } from './today';

export { TODAY_ADDRESSES } from './sensor';

export interface TableData {
  readonly dial: Dial;
  readonly current: Today | null;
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

export function createTableData(changed: () => void, isStill: () => boolean): TableData {
  const sensor = createSensor(changed, isStill);
  const week = once(async () =>
    toReadings((await fetchJson<GlucoseAPIResponse>('/api/health/glucose?range=7d')).readings),
  );
  const races = once(() => fetchJson<RacesAPIResponse>('/api/health/races'));
  const activities = once(async () =>
    toActivities(await fetchJson<ActivityAPIResponse>('/api/health/activity?range=365d')),
  );
  return {
    get dial() {
      return sensor.dial;
    },
    get current() {
      return sensor.current;
    },
    today: sensor.today,
    activities,
    async week() {
      const history = await week();
      const { dial, readings } = await sensor.today();
      return [...history.filter(({ at }) => at <= dial.start), ...readings];
    },
    races: once(async () => {
      const [answer, { workouts }] = await Promise.all([races(), activities()]);
      return toRaces(answer, workouts);
    }),
    code: once(async () => toCode(await fetchJson<CodeAPIResponse>('/api/code/github?range=365d'))),
  };
}
