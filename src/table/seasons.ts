export type Season = 'winter' | 'spring' | 'summer' | 'fall';

/** In the order of the year. */
export const SEASONS: readonly Season[] = ['winter', 'spring', 'summer', 'fall'];

/** When the river valley looks like that season, which is not when it starts on paper. */
export function seasonOf(day: string): Season {
  const date = day.slice(5);
  if (date < '04-15' || date >= '11-05') return 'winter';
  if (date < '06-15') return 'spring';
  return date < '09-10' ? 'summer' : 'fall';
}
