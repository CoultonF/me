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

/** The next reading is usually here six minutes after the last one, whatever this device's clock says. */
function nextLook(time: number, latest: number, first: boolean) {
  if (latest + 360 > time) return Math.min(latest, time) + 360;
  if (time - latest >= REACH) return time + 300;
  return first ? time : time + 30;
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
  let awake = lookAt;
  let timer = 0;
  let pending: Promise<void> | undefined;

  function snapshot() {
    dial = createDial(Math.max(now(), readings?.at(-1)?.at ?? 0));
    if (readings && insulin) {
      readings = readings.filter(({ at }) => at > dial.start);
      current = toToday(readings, insulin, dial);
    }
  }

  async function look() {
    const start = now();
    const first = !current;
    const sync = !insulin || start >= syncAt;
    if (sync) syncAt = nextSync(start);
    const [answer, doses] = await Promise.all([
      first && readings
        ? null
        : fetchJson<GlucoseAPIResponse>(first ? TODAY_ADDRESSES.glucose : RECENT).catch(() => null),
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
    lookAt = current ? nextLook(time, latest, first) : time + 60;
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
    const time = now();
    if (time - awake >= 1800) {
      location.reload();
      return;
    }
    awake = time;
    const minute = time - (time % 60);
    if (time >= dial.now + 300 || time >= dial.dawn + DAY || (isStill() && minute > dial.now)) snapshot();
    changed();
    if (!pending && time >= lookAt) startLook();
    let next = Math.min(minute + 60, dial.now + 300, pending ? Infinity : lookAt);
    // A still picture needs a wake-up when the ring or the number should disappear.
    const latest = readings?.at(-1);
    if (latest && isStill()) {
      for (const age of [FRESH, REACH]) {
        const expires = latest.at + age + 1;
        if (expires > time) next = Math.min(next, expires);
      }
    }
    timer = window.setTimeout(tick, millisecondsUntil(next));
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) awake = now();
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
