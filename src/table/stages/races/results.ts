// Engraved placings and the spoken description of each side.
import type { Race } from '../../data/races';
import { dateLabel } from '../../time';

function commas(n: number) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function placing([place, total]: readonly [number, number]) {
  const teen = place % 100;
  const suffix = teen >= 11 && teen <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][place % 10] ?? 'th');
  return `${commas(place)}${suffix} of ${commas(total)}`;
}

export function description(race: Race, back = false) {
  const { name, distance, date, result, pace, personalBest } = race;
  const event = name.endsWith(` ${distance}`) ? name : `${name}, ${distance}`;
  const front = `${event}, ${dateLabel(date, { year: true })}.`;
  if (!back) return front;
  return [
    front,
    result.kind === 'watch' ? `Watch time ${result.time}, ${result.km} km.` : `Chip time ${result.time}.`,
    pace && `Pace ${pace} per kilometre.`,
    result.kind === 'chip' && result.place && `Placed ${placing(result.place)}.`,
    personalBest && 'Personal best.',
  ]
    .filter(Boolean)
    .join(' ');
}
