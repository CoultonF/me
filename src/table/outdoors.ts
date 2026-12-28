/* What is outside the window at a moment of the film: the season, the sun, the moon, the weather and where to look. */
import { isStill } from './dom';
import { ease, lerp, smooth } from './math';
import type { SceneState } from './scene/types';
import { seasonOf, SEASONS, type Season } from './seasons';
import { moonAt, sunAt, type Position } from './sky';
import { DAY, dayOf, hourOf, momentOf, type Dial } from './time';

/** One turn of the calendar on the sill. */
export interface Leaf {
  readonly season: Season;
  readonly day: string;
  /** False when the day only stands for its season. */
  readonly isToday: boolean;
}

const TYPICAL_DAY: Record<Season, string> = { winter: '12-24', spring: '05-24', summer: '07-24', fall: '09-24' };

/** Today first, then the other seasons in the order they come round. */
export function createCalendar(today: string): readonly Leaf[] {
  const first = SEASONS.indexOf(seasonOf(today));
  return SEASONS.map((_, i) => {
    const season = SEASONS[(first + i) % SEASONS.length]!;
    return i === 0
      ? { season, day: today, isToday: true }
      : { season, day: `${today.slice(0, 4)}-${TYPICAL_DAY[season]}`, isToday: false };
  });
}

type Path = readonly (readonly [hour: number, azimuth: number])[];

/**
 * Which way the painter looks through the day, in degrees from north. It follows the sun down, watches the lights of
 * the ski hill, then turns to the mountains for the dawn.
 */
const LONG_DAYS: Path = [
  [0, 246],
  [3, 248],
  [6, 262],
  [10, 258],
  [12.5, 238],
  [15, 226],
  [17.5, 240],
  [20.4, 266],
  [22, 264],
  [24, 246],
];
const PATHS: Record<Season, Path> = {
  winter: [
    [0, 238],
    [2.5, 236],
    [5.2, 252],
    [7.4, 263],
    [10.4, 263],
    [12, 248],
    [13.7, 226],
    [15, 215.2],
    [16, 228.3],
    [16.9, 238.6],
    [17.6, 236],
    [19.3, 227],
    [21.5, 232],
    [24, 238],
  ],
  spring: LONG_DAYS,
  summer: LONG_DAYS,
  fall: [
    [0, 240],
    [3, 242],
    [6, 256],
    [9, 262],
    [12, 244],
    [15, 216],
    [17.2, 229],
    [18, 237.3],
    [18.9, 248],
    [19.7, 262],
    [20.6, 256],
    [24, 240],
  ],
};

function azimuthAt(season: Season, hour: number): number {
  const path = PATHS[season];
  const next = Math.max(
    1,
    path.findIndex(([until]) => until >= hour),
  );
  const [fromHour, from] = path[next - 1]!;
  const [toHour, to] = path[next]!;
  return lerp(from, to, ease((hour - fromHour) / (toHour - fromHour)));
}

/** On at dusk, dimmer late in the evening, out at bedtime and on again before a dark breakfast. */
function lampAt(sunAltitude: number, hour: number): number {
  let lamp = smooth(2, -5, sunAltitude);
  if (hour > 19.5) lamp *= lerp(1, 0.74, smooth(19.5, 22.2, hour));
  if (hour > 22.4) lamp *= 1 - smooth(22.4, 22.95, hour);
  if (hour < 7) lamp *= smooth(6.35, 6.7, hour);
  return lamp;
}

interface Aim {
  /** Days since 1970, moved to the current year so that the sun can travel between two of them. */
  readonly day: number;
  readonly hour: number;
  readonly season: Season;
}

type Weather = Pick<SceneState, 'clouds' | 'weather' | 'rainbow'>;

export type Moment = Weather & Pick<SceneState, 'hour' | 'season' | 'turning' | 'sun' | 'moon' | 'lamp' | 'azimuth'>;

export interface Outdoors {
  readonly leaf: Leaf;
  /** The leaf that comes up next. */
  readonly nextLeaf: Leaf;
  /** The moment a close-up asked for, or null while the day itself is on. */
  readonly visited: number | null;
  setDate(date: string): void;
  turnLeaf(): void;
  visit(at: number | null): void;
  /** Ends a turn right away, for when the window is about to be covered. */
  settle(): void;
  /** Moves on by some seconds. True while something still turns. */
  step(seconds: number): boolean;
  at(filmAt: number): Moment;
  /** The sun at that hour, on the day of the current leaf. */
  sunAt(at: number): Position;
}

const HALF_YEAR = 182;
const FLURRY_SECONDS = 5;

export function createOutdoors(dial: Dial): Outdoors {
  let today = dayOf(dial.now);
  let year = Number(today.slice(0, 4));
  let calendar = createCalendar(today);
  let page = 0;
  let visited: number | null = null;
  /** Coming back from a visit is as quick as going there. A new season takes its time. */
  let quick = false;
  let from: Aim | null = null;
  let progress = 1;
  let shown: Aim | null = null;
  /** A flurry of whatever the new season throws. Runs from 1 to 0. */
  let flurry = 0;

  const dayNumber = (day: string) =>
    Date.UTC(year, Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / (DAY * 1000);
  const dayFrom = (number: number) => new Date(number * DAY * 1000).toISOString().slice(0, 10);

  function aim(filmAt: number): Aim {
    if (visited !== null) {
      const day = dayOf(visited);
      return { day: dayNumber(day), hour: hourOf(visited), season: seasonOf(day) };
    }
    const { day, season } = calendar[page]!;
    // What lies after now on the strip is yesterday's
    const yesterday = dayOf(filmAt) < today ? 1 : 0;
    return { day: dayNumber(day) - yesterday, hour: hourOf(filmAt), season };
  }

  function turn() {
    if (!shown) return;
    if (isStill()) {
      from = null;
      progress = 1;
      return;
    }
    // Halfway through an earlier turn, the season that shows most is the one to leave from
    const season = from && progress <= 0.5 ? from.season : shown.season;
    from = { ...shown, season };
    progress = 0;
  }

  function weatherAt(season: Season, hour: number): Weather {
    const clouds = season === 'winter' ? 0.5 : 0.62;
    const calm: Weather = { clouds, weather: null, rainbow: 0 };
    if (flurry > 0) {
      const amount = Math.sin(Math.PI * Math.min(1, (1 - flurry) * 1.15));
      if (season === 'winter') return { ...calm, weather: { kind: 'snow', amount: amount * 0.9 } };
      if (season === 'spring') return { ...calm, weather: { kind: 'rain', amount: amount * 0.8 } };
      if (season === 'fall') return { ...calm, weather: { kind: 'leaves', amount: amount * 0.75 } };
      return calm;
    }
    if (visited !== null) return calm;
    const between = (start: number, full: number, fade: number, end: number) =>
      smooth(start, full, hour) * (1 - smooth(fade, end, hour));
    const strength = isStill() ? 0.5 : 1;
    switch (season) {
      case 'winter':
        return { ...calm, weather: { kind: 'snow', amount: 0.42 * strength * between(18.4, 19.6, 21.6, 22.8) } };
      case 'spring': {
        const amount = 0.5 * between(7.6, 8.1, 8.7, 9.2);
        return {
          clouds: clouds + 0.5 * amount,
          weather: { kind: 'rain', amount: amount * strength },
          rainbow: between(8.2, 8.7, 9.4, 9.9),
        };
      }
      case 'fall':
        return { ...calm, weather: { kind: 'leaves', amount: 0.22 * strength * between(13, 14.5, 16.4, 17.6) } };
      case 'summer':
        return calm;
    }
  }

  return {
    get leaf() {
      return calendar[page]!;
    },
    get nextLeaf() {
      return calendar[(page + 1) % calendar.length]!;
    },
    get visited() {
      return visited;
    },
    setDate(date) {
      today = date;
      year = Number(date.slice(0, 4));
      calendar = createCalendar(today);
      page = 0;
    },
    turnLeaf() {
      page = (page + 1) % calendar.length;
      quick = false;
      flurry = isStill() ? 0 : 1;
      turn();
    },
    visit(at) {
      if (at === visited) return;
      visited = at;
      quick = true;
      turn();
    },
    settle() {
      from = null;
      progress = 1;
    },
    step(seconds) {
      const turning = progress < 1;
      if (turning) {
        progress = Math.min(1, progress + seconds / (quick ? 1.5 : 2.6));
        if (progress === 1) from = null;
      }
      const blowing = flurry > 0;
      if (blowing) flurry = Math.max(0, flurry - seconds / FLURRY_SECONDS);
      return turning || blowing;
    },
    at(filmAt) {
      const goal = aim(filmAt);
      let { day, hour } = goal;
      let { season } = goal;
      let turning: Moment['turning'] = null;
      if (from) {
        const k = ease(progress);
        const hours = ((goal.hour - from.hour + 36) % 24) - 12;
        let days = goal.day - from.day;
        if (days > HALF_YEAR) days -= 365;
        if (days < -HALF_YEAR) days += 365;
        day = Math.round(from.day + days * k);
        hour = (from.hour + hours * k + 24) % 24;
        if (from.season !== goal.season) {
          season = from.season;
          turning = { to: goal.season, mix: k };
        }
      }
      shown = { day, hour, season: goal.season };

      const at = momentOf(dayFrom(day), hour);
      const sun = sunAt(at);
      const moonDay = from && progress < 0.5 ? from.day : goal.day;
      const moon = moonAt(visited !== null && !from ? visited : momentOf(dayFrom(moonDay), hour));
      const azimuth = azimuthAt(season, hour);
      return {
        // A turning window shows other hours, but things in the room go by the film's own
        hour: visited === null ? goal.hour : hour,
        season,
        turning,
        sun,
        // One moon goes out while the other comes up
        moon: turning ? { ...moon, lit: moon.lit * Math.abs(1 - 2 * turning.mix) } : moon,
        lamp: lampAt(sun.altitude, hour),
        azimuth: turning ? lerp(azimuth, azimuthAt(turning.to, hour), turning.mix) : azimuth,
        ...weatherAt(turning && progress > 0.35 ? turning.to : season, goal.hour),
      };
    },
    sunAt: at => sunAt(momentOf(calendar[page]!.day, hourOf(at))),
  };
}
