import { cachedRoute } from '@/lib/api';
import { addDays } from '@/lib/dates';
import { getTrainingPlan } from '@/lib/db/queries';
import { sum } from '@/lib/sum';
import type { TrainingAPIResponse, TrainingStats, TrainingWorkout } from '@/lib/types/training';

const emptyResponse: TrainingAPIResponse = {
  workouts: [],
  stats: {
    totalWorkouts: 0,
    totalPlannedKm: 0,
    completedKm: 0,
    completedCount: 0,
    skippedCount: 0,
    upcomingCount: 0,
    planStartDate: null,
    planEndDate: null,
    weeklyVolume: [],
    nextWorkout: null,
  },
};

const totalKm = (workouts: TrainingWorkout[]) => Math.round(sum(workouts.map(w => w.distanceKm)) * 10) / 10;

/** The Monday before the date. A Monday counts towards the week before it. */
function weekStart(date: string): string {
  return addDays(date, -((new Date(date).getUTCDay() + 6) % 7 || 7));
}

/** `plan` is in date order. */
function buildStats(plan: TrainingWorkout[], today: string): TrainingStats {
  const completed = plan.filter(w => w.status === 'completed');
  const upcoming = plan.filter(w => w.status === 'planned' && w.date >= today);

  const weeks = new Map<string, TrainingWorkout[]>();
  for (const workout of plan) {
    const start = weekStart(workout.date);
    const week = weeks.get(start);
    if (week) week.push(workout);
    else weeks.set(start, [workout]);
  }

  return {
    totalWorkouts: plan.length,
    totalPlannedKm: totalKm(plan),
    completedKm: totalKm(completed),
    completedCount: completed.length,
    skippedCount: plan.filter(w => w.status === 'skipped').length,
    upcomingCount: upcoming.length,
    planStartDate: plan[0]?.date ?? null,
    planEndDate: plan.at(-1)?.date ?? null,
    weeklyVolume: [...weeks].map(([start, workouts]) => ({
      weekStart: start,
      distanceKm: totalKm(workouts),
      workoutCount: workouts.length,
    })),
    nextWorkout: upcoming[0] ?? null,
  };
}

export const GET = cachedRoute<{ range: string }, TrainingAPIResponse>({
  params: query => {
    const range = query.get('range');
    return { range: range === 'upcoming' || range === 'week' ? range : 'all' };
  },
  empty: () => emptyResponse,
  load: async (db, { range }, now) => {
    const plan = await getTrainingPlan(db);
    const today = now.toISOString().slice(0, 10);
    const weekEnd = addDays(today, 7);

    const workouts = plan.filter(
      ({ date }) => range === 'all' || (date >= today && (range === 'upcoming' || date <= weekEnd)),
    );
    return { workouts, stats: buildStats(plan, today) };
  },
});
