import { useState, useEffect } from 'react';
import type { TrainingAPIResponse } from '../../lib/types/training';
import type { OverviewAPIResponse } from '../../lib/types/overview';
import NextWorkoutCard from './NextWorkoutCard';
import WeekSchedule from './WeekSchedule';
import TrainingProgressStats from './TrainingProgressStats';

interface Props {
  data: TrainingAPIResponse;
}

export default function TrainingSchedule({ data }: Props) {
  const { stats, workouts } = data;
  const [actualWorkouts, setActualWorkouts] = useState<OverviewAPIResponse['workouts']>([]);

  // Fetch actual activity data to compare against plan
  useEffect(() => {
    fetch('/api/health/overview')
      .then((r) => r.ok ? r.json() as Promise<OverviewAPIResponse> : null)
      .then((d) => { if (d) setActualWorkouts(d.workouts); })
      .catch(() => {});
  }, []);

  if (stats.totalWorkouts === 0) return null;

  return (
    <div className="space-y-4">
      <div className="text-xs font-medium text-dim uppercase tracking-wide">Training Plan</div>
      <TrainingProgressStats stats={stats} />
      {stats.nextWorkout && <NextWorkoutCard workout={stats.nextWorkout} />}
      <WeekSchedule allWorkouts={workouts} actualWorkouts={actualWorkouts} planStartDate={stats.planStartDate} planEndDate={stats.planEndDate} />
    </div>
  );
}
