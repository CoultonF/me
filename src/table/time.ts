/*
 * Calgary's clock. Moments are epoch seconds and days are YYYY-MM-DD.
 *
 * Alberta moved to UTC-6 on 8 March 2026 and stayed there. Many browsers still ship older time zone data, so this never
 * asks Intl, and never uses the visitor's own zone. The page only shows moments from the last year or later ones, and
 * all of those before the switch were on UTC-7.
 */
const LAST_SWITCH = Date.UTC(2026, 2, 8, 9) / 1000;
const HOUR = 3600;

export const DAY = 24 * HOUR;

/** Seconds this device's clock is known to be slow. */
let slowBy = 0;

export function now(): number {
  return Math.floor(Date.now() / 1000) + slowBy;
}

export function setNow(at: number): void {
  slowBy += at - now();
}

export function millisecondsUntil(at: number): number {
  return (at - slowBy) * 1000 - Date.now();
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

/** Read the result with getUTCHours() and its siblings. */
export function calgary(at: number): Date {
  return new Date((at - (at < LAST_SWITCH ? 7 : 6) * HOUR) * 1000);
}

/** Hours since midnight, with a fraction: 15.5 is half past three. */
export function hourOf(at: number): number {
  const date = calgary(at);
  const seconds = date.getUTCSeconds() + date.getUTCMilliseconds() / 1000;
  return date.getUTCHours() + date.getUTCMinutes() / 60 + seconds / HOUR;
}

/** '3:02 PM', with a no-break space. */
export function clock(at: number): string {
  const date = calgary(at);
  const hours = date.getUTCHours();
  return `${hours % 12 || 12}:${String(date.getUTCMinutes()).padStart(2, '0')}\u00a0${hours < 12 ? 'AM' : 'PM'}`;
}

export function dayOf(at: number): string {
  return calgary(at).toISOString().slice(0, 10);
}

/** The moment a day begins in Calgary, plus some hours. */
export function momentOf(day: string, hours = 0): number {
  const utc = Date.parse(`${day}T00:00:00Z`) / 1000;
  const winter = utc + 7 * HOUR;
  return (winter < LAST_SWITCH ? winter : utc + 6 * HOUR) + hours * HOUR;
}

interface DateStyle {
  weekday?: boolean;
  short?: boolean;
  year?: boolean;
}

/** '24 December', or with every option 'Thu 24 Dec 2026'. */
export function dateLabel(day: string, { weekday = false, short = false, year = false }: DateStyle = {}): string {
  const date = new Date(`${day}T00:00:00Z`);
  const month = MONTHS[date.getUTCMonth()]!;
  const name = WEEKDAYS[date.getUTCDay()]!;
  return [
    weekday && (short ? name.slice(0, 3) : name),
    `${date.getUTCDate()}\u00a0${short ? month.slice(0, 3) : month}`,
    year && String(date.getUTCFullYear()),
  ]
    .filter(Boolean)
    .join(' ');
}

export function monthName(day: string): string {
  return MONTHS[Number(day.slice(5, 7)) - 1]!;
}

/**
 * The 24 hours the page shows, laid out from 4 AM to 4 AM with now somewhere along it. What lies after now has not
 * happened yet today, so that part shows yesterday.
 */
export interface Dial {
  readonly now: number;
  /** 24 hours before now. */
  readonly start: number;
  /** The last 4 AM. */
  readonly dawn: number;
  /** Seconds from dawn to now. */
  readonly seam: number;
  /** How many seconds along the dial a moment lies, 0 to DAY. */
  along(at: number): number;
  /** The moment that many seconds along. */
  at(along: number): number;
}

export function createDial(now: number): Dial {
  const dawn = momentOf(dayOf(now - 4 * HOUR), 4);
  const seam = now - dawn;
  const wrap = (seconds: number) => ((seconds % DAY) + DAY) % DAY;
  return {
    now,
    start: now - DAY,
    dawn,
    seam,
    along: at => wrap(at - dawn),
    at: along => {
      const seconds = wrap(along);
      return dawn + seconds - (seconds > seam ? DAY : 0);
    },
  };
}
