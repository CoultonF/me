import type { ActivityAPIResponse } from '@/lib/types/activity';
import { dayOf } from '../time';
import { toMoment } from './fetch-json';

export type WorkoutKind = 'run' | 'walk' | 'ride' | 'ski' | 'other';

export interface Workout {
  readonly at: number;
  /** The day in Calgary. */
  readonly date: string;
  readonly kind: WorkoutKind;
  /** 'Running', 'Cross-country skiing'. */
  readonly name: string;
  readonly km: number;
  readonly seconds: number;
  /** 'm:ss' per kilometre. */
  readonly pace: string | null;
  readonly heartRate: number | null;
}

export interface Activities {
  /** Oldest first. */
  readonly workouts: readonly Workout[];
  readonly runs: number;
  readonly runKm: number;
  readonly longestKm: number;
}

const KINDS: Record<string, { kind: WorkoutKind; name: string }> = {
  Running: { kind: 'run', name: 'Running' },
  Walking: { kind: 'walk', name: 'Walking' },
  Hiking: { kind: 'walk', name: 'Hiking' },
  Cycling: { kind: 'ride', name: 'Cycling' },
  // The feed really spells it with three i's
  'Cross Country Skiiing': { kind: 'ski', name: 'Cross-country skiing' },
  'Cross Country Skiing': { kind: 'ski', name: 'Cross-country skiing' },
};

const twoDigits = (value: number) => String(value).padStart(2, '0');

/** 'h:mm:ss' */
export function formatDuration(seconds: number): string {
  const whole = Math.round(seconds);
  const minutes = Math.floor(whole / 60);
  return `${Math.floor(minutes / 60)}:${twoDigits(minutes % 60)}:${twoDigits(whole % 60)}`;
}

function formatPace(secondsPerKm: number): string {
  const seconds = Math.round(secondsPerKm);
  return `${Math.floor(seconds / 60)}:${twoDigits(seconds % 60)}`;
}

export function toActivities({ workouts }: ActivityAPIResponse): Activities {
  const list = workouts
    .map(({ startTime, distanceKm, durationSeconds, avgPaceSecPerKm, avgHeartRate, activityName }): Workout => {
      const at = toMoment(startTime);
      const known = KINDS[activityName ?? ''] ?? { kind: 'other' as const, name: activityName ?? 'Workout' };
      return {
        at,
        date: dayOf(at),
        ...known,
        km: Math.round((distanceKm ?? 0) * 100) / 100,
        seconds: durationSeconds ?? 0,
        pace: avgPaceSecPerKm ? formatPace(avgPaceSecPerKm) : null,
        heartRate: avgHeartRate,
      };
    })
    .toSorted((a, b) => a.at - b.at);
  const runs = list.filter(({ kind }) => kind === 'run');
  return {
    workouts: list,
    runs: runs.length,
    runKm: runs.reduce((sum, { km }) => sum + km, 0),
    longestKm: Math.max(0, ...list.map(({ km }) => km)),
  };
}
