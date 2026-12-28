// One week per column of the grate, one pass across it per shot.
import type { Code } from '../../data/code';
import { calgary, dateLabel, momentOf } from '../../time';

export const DURATION = 12;

export function calendar({ days, total }: Code) {
  const first = days[0],
    last = days.at(-1);
  const offset = first ? calgary(momentOf(first.date, 12)).getUTCDay() : 0;
  const weeks = Math.ceil((days.length + offset) / 7);
  const sum = days.reduce((n, day) => n + day.count, 0);
  let start = 0,
    before = 0;
  const slots = days.map(({ date, count }, i) => {
    // Leave time for the gauge to travel farther on busy days.
    const span = sum ? 0.023 + (count * (DURATION - 0.023 * days.length)) / sum : DURATION / days.length;
    const slot = { date, count, before, start, span, week: Math.floor((offset + i) / 7), row: (offset + i) % 7 };
    start += span;
    before += count;
    return slot;
  });
  const best = days.reduce((best, day) => (!best || day.count > best.count ? day : best), first);
  const range = first && last ? ' from ' + fullDate(first.date) + ' to ' + fullDate(last.date) : '';
  let summary = 'Coulton made ' + contributions(total) + range + '. A shot of espresso fills the cup.';
  if (first)
    summary += ' Each column of the grate is a week, starting on Sunday. Darker coffee means more contributions.';
  if (best?.count) summary += ' The gauge reaches ' + best.count + ' on ' + fullDate(best.date) + '.';
  return { slots, offset, weeks, total, sum, max: best?.count ?? 0, summary };
}

export type Calendar = ReturnType<typeof calendar>;
export function contributions(n: number) {
  return n + ' GitHub contribution' + (n === 1 ? '' : 's');
}
export function fullDate(date: string) {
  return dateLabel(date, { year: true });
}
