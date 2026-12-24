import { useState, useEffect } from 'react';
import type { OverviewAPIResponse } from '../lib/types/overview';
import type { MergedDay } from './correlation/types';
import CorrelationStats from './correlation/CorrelationStats';
import BlendedCalendar from './correlation/BlendedCalendar';
import WeeklyTrendChart from './correlation/WeeklyTrendChart';
import ErrorBoundary from './shared/ErrorBoundary';
import { CardsSkeleton, ChartSkeleton } from './shared/DashboardSkeleton';
import { localDateStr, utcToLocalDate } from './shared/dates';

function mergeDays(overview: OverviewAPIResponse | null): MergedDay[] {
  const map = new Map<string, MergedDay>();

  // Initialize 365 days
  const now = new Date();
  for (let i = 364; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = localDateStr(d);
    map.set(key, {
      date: key,
      tirPercent: null,
      glucoseReadingCount: 0,
      exerciseMinutes: null,
      workoutCount: 0,
      workoutNames: [],
      totalDistanceKm: 0,
      insulinTotal: null,
      bolusTotal: 0,
      basalTotal: 0,
    });
  }

  if (overview) {
    for (const tir of overview.dailyTIR) {
      const entry = map.get(tir.date);
      if (entry) {
        entry.tirPercent = tir.tirPercent;
        entry.glucoseReadingCount = tir.count;
      }
    }

    // Exercise from daily summaries, workouts for details
    for (const ds of overview.dailySummaries) {
      const entry = map.get(ds.date);
      if (entry) {
        entry.exerciseMinutes = ds.exerciseMinutes ?? 0;
      }
    }
    for (const w of overview.workouts) {
      const key = utcToLocalDate(w.startTime);
      const entry = map.get(key);
      if (entry) {
        entry.workoutCount++;
        entry.totalDistanceKm += w.distanceKm ?? 0;
        if (w.activityName && !entry.workoutNames.includes(w.activityName)) {
          entry.workoutNames.push(w.activityName);
        }
      }
    }

    for (const dt of overview.dailyInsulin) {
      const entry = map.get(dt.date);
      if (entry) {
        entry.insulinTotal = dt.bolusTotal + dt.basalTotal;
        entry.bolusTotal = dt.bolusTotal;
        entry.basalTotal = dt.basalTotal;
      }
    }
  }

  return Array.from(map.values());
}

export default function CorrelationDashboard() {
  const [days, setDays] = useState<MergedDay[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/health/overview')
      .then((r) => r.json() as Promise<OverviewAPIResponse>)
      .catch(() => null)
      .then((overview) => {
        setDays(mergeDays(overview));
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-6">
      {loading || !days ? (
        <div className="space-y-6">
          <CardsSkeleton count={3} columns={3} />
          <ChartSkeleton height={200} />
          <ChartSkeleton height={260} />
        </div>
      ) : (
        <>
          <ErrorBoundary fallbackTitle="Correlation stats failed to load">
            <CorrelationStats days={days} />
          </ErrorBoundary>

          <ErrorBoundary fallbackTitle="Blended calendar failed to load">
            <BlendedCalendar days={days} />
          </ErrorBoundary>

          <ErrorBoundary fallbackTitle="Weekly trend chart failed to load">
            <WeeklyTrendChart days={days} />
          </ErrorBoundary>
        </>
      )}
    </div>
  );
}
