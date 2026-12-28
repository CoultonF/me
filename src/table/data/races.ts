import type { RacesAPIResponse, RaceWithResult } from '@/lib/types/races';
import { formatDuration, type Workout } from './activities';

export type RaceResult =
  | {
      readonly kind: 'chip';
      readonly time: string;
      /** Place and number of finishers. */
      readonly place: readonly [number, number] | null;
    }
  /** No official time is on file, so this is what the watch recorded that day. */
  | { readonly kind: 'watch'; readonly time: string; readonly km: number };

export interface Race {
  readonly name: string;
  readonly date: string;
  readonly location: string | null;
  /** '10K', 'Half Marathon', 'Marathon'. */
  readonly distance: string;
  readonly result: RaceResult;
  /** 'm:ss' per kilometre. */
  readonly pace: string | null;
  readonly personalBest: boolean;
}

const KILOMETRES: Record<string, number> = { '5K': 5, '10K': 10, 'Half Marathon': 21.1, Marathon: 42.2 };

const withoutZeroHours = (time: string) => time.replace(/^0:/, '');

/** The run that covered the distance on race day, not the warm-up. Some workouts have no duration. */
function findRun(race: RaceWithResult, workouts: readonly Workout[]): Workout | undefined {
  const needed = (KILOMETRES[race.distance] ?? 5) * 0.95;
  return workouts.find(
    ({ kind, date, km, seconds }) => kind === 'run' && date === race.date && km >= needed && seconds > 0,
  );
}

/** The finished races, oldest first. One that is still to come, or that left no time anywhere, has no medal yet. */
export function toRaces({ completed, upcoming, stats }: RacesAPIResponse, workouts: readonly Workout[]): Race[] {
  return [...completed, ...upcoming]
    .flatMap((race): Race[] => {
      const { name, date, location, distance, result } = race;
      const shared = { name, date, location, distance };
      if (result?.chipTime) {
        const { chipTime, pacePerKm, overallPlace, overallTotal } = result;
        return [
          {
            ...shared,
            result: {
              kind: 'chip',
              time: withoutZeroHours(chipTime),
              place: overallPlace && overallTotal ? [overallPlace, overallTotal] : null,
            },
            pace: pacePerKm?.replace(/^0/, '') ?? null,
            personalBest: stats.personalBests.some(best => best.distance === distance && best.date === date),
          },
        ];
      }
      const run = findRun(race, workouts);
      if (!run) return [];
      const time = withoutZeroHours(formatDuration(run.seconds));
      return [{ ...shared, result: { kind: 'watch', time, km: run.km }, pace: run.pace, personalBest: false }];
    })
    .toSorted((a, b) => a.date.localeCompare(b.date));
}
