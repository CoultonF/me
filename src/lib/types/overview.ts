export interface OverviewAPIResponse {
  dailyTIR: { date: string; tirPercent: number; count: number }[];
  dailySummaries: { date: string; exerciseMinutes: number | null }[];
  workouts: { startTime: string; distanceKm: number | null; activityName: string | null }[];
  dailyInsulin: { date: string; bolusTotal: number; basalTotal: number }[];
}
