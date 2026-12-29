import type { GlucoseAPIResponse } from '@/lib/types/glucose';
import type { InsulinAPIResponse } from '@/lib/types/insulin';
import { createDial, DAY, millisecondsUntil, now } from '../time';
import { fetchJson } from './fetch-json';
import { FRESH, REACH, toReadings, toToday, type Reading, type Today } from './today';

/** The page preloads these two, because the table waits for them. */
export const TODAY_ADDRESSES = {
  glucose: '/api/health/glucose?range=24h',
  insulin: '/api/health/insulin?range=24h',
} as const;

const RECENT = '/api/health/glucose?range=2h';
const nextSync = (at: number) => (Math.floor((at - 120) / 900) + 1) * 900 + 120;

/** The next reading is usually here six minutes after the last one. */
function nextLook(time: number, latest: number) {
  if (latest + 360 > time) return latest + 360;
  return time + (time - latest < REACH ? 30 : 300);
}

function same(a: readonly Reading[], b: readonly Reading[]) {
  return (
    a.length === b.length &&
    a.every(({ at, value, trend }, i) => {
      const point = b[i]!;
      return point.at === at && point.value === value && point.trend === trend;
    })
  );
}

export function createSensor(changed: () => void, isStill: () => boolean) {
  let dial = createDial(now());
  let current: Today | null = null;
  let readings: Reading[] | undefined;
  let insulin: InsulinAPIResponse | undefined;
  let lookAt = now();
  let syncAt = nextSync(lookAt);
  /** When the latest reading of this snapshot gets old, or too old to show. */
  let expiresAt = Infinity;
  /** In this device's own time, because the first answers may set `now()` forward. */
  let awake = Date.now();
  let timer = 0;
  let pending: Promise<void> | undefined;

  function snapshot() {
    dial = createDial(now());
    if (readings && insulin) {
      readings = readings.filter(({ at }) => at > dial.start);
      current = toToday(readings, insulin, dial);
      const latest = readings.at(-1)?.at ?? -Infinity;
      expiresAt = [FRESH, REACH].map(age => latest + age + 1).find(at => at > dial.now) ?? Infinity;
    }
  }

  async function look() {
    const start = now();
    const sync = !insulin || start >= syncAt;
    if (sync) syncAt = nextSync(start);
    const known = readings?.at(-1)?.at ?? -Infinity;
    const [answer, doses] = await Promise.all([
      fetchJson<GlucoseAPIResponse>(start - known < 7200 ? RECENT : TODAY_ADDRESSES.glucose).catch(() => null),
      sync ? fetchJson<InsulinAPIResponse>(TODAY_ADDRESSES.insulin).catch(() => null) : null,
    ]);
    if (doses) insulin = doses;
    let updated = false;
    if (answer) {
      const recent = toReadings(answer.readings);
      const from = recent[0]?.at ?? Infinity;
      const merged = [...(readings ?? []).filter(({ at }) => at < from), ...recent];
      updated = !readings || !same(readings, merged);
      readings = merged;
    }
    if (updated || doses) snapshot();
    const time = now();
    const latest = readings?.at(-1)?.at ?? -Infinity;
    lookAt = current ? nextLook(time, latest) : time + 60;
  }

  function startLook() {
    pending = look().finally(() => {
      pending = undefined;
      tick();
    });
  }

  function tick() {
    clearTimeout(timer);
    if (document.hidden) return;
    if (Date.now() - awake >= 1_800_000) {
      location.reload();
      return;
    }
    awake = Date.now();
    const time = now();
    const minute = time - (time % 60);
    if (time >= Math.min(dial.now + 300, dial.dawn + DAY, expiresAt) || (isStill() && minute > dial.now)) snapshot();
    changed();
    if (!pending && time >= lookAt) startLook();
    const next = Math.min(minute + 60, dial.now + 300, expiresAt, pending ? Infinity : lookAt);
    timer = window.setTimeout(tick, millisecondsUntil(next));
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) awake = Date.now();
    tick();
  });
  // The first look does not wait for a tab in the background to be shown
  startLook();
  tick();

  return {
    get dial() {
      return dial;
    },
    get current() {
      return current;
    },
    async today() {
      if (!current) await pending;
      if (!current) throw new Error('Waiting for the day’s numbers');
      return current;
    },
  };
}
