import { desc, asc, and, gte, lt, lte, eq, sql } from 'drizzle-orm';
import { sum } from '../sum';
import type { Database } from './client';
import { glucoseReadings, insulinDoses, runningSessions, activitySummaries, races, raceResults, githubContributions, githubRepos, githubEvents, githubLanguages, claudeCodeDaily, claudeCodeModels, trainingPlan, gifts, rehabLog, hydrationLog, settings } from './schema';

const glucoseReading = {
  timestamp: glucoseReadings.timestamp,
  value: glucoseReadings.value,
  trend: glucoseReadings.trend,
};

export async function getLatestGlucose(db: Database) {
  const rows = await db.select(glucoseReading).from(glucoseReadings).orderBy(desc(glucoseReadings.timestamp)).limit(1);
  return rows[0] ?? null;
}

export async function getGlucoseSince(db: Database, startDate: string) {
  return db
    .select(glucoseReading)
    .from(glucoseReadings)
    .where(gte(glucoseReadings.timestamp, startDate))
    .orderBy(glucoseReadings.timestamp);
}

// ── Insulin queries ──

export async function getInsulinRange(db: Database, startDate: string, endDate: string) {
  return db
    .select({
      timestamp: insulinDoses.timestamp,
      units: insulinDoses.units,
      type: insulinDoses.type,
      subType: insulinDoses.subType,
      duration: insulinDoses.duration,
    })
    .from(insulinDoses)
    .where(and(gte(insulinDoses.timestamp, startDate), lte(insulinDoses.timestamp, endDate)))
    .orderBy(insulinDoses.timestamp);
}

// ── Activity queries ──

/** Workouts newest first, each with the SQLite week that the weekly distances are grouped by. */
export async function getActivitySessions(db: Database, startDate: string, endDate: string) {
  return db
    .select({
      startTime: runningSessions.startTime,
      distanceKm: runningSessions.distanceKm,
      durationSeconds: runningSessions.durationSeconds,
      avgPaceSecPerKm: runningSessions.avgPaceSecPerKm,
      avgHeartRate: runningSessions.avgHeartRate,
      activityName: runningSessions.activityName,
      activeCalories: runningSessions.activeCalories,
      elevationGainM: runningSessions.elevationGainM,
      weekStart: sql<string>`date(${runningSessions.startTime}, 'weekday 1', '-7 days')`,
    })
    .from(runningSessions)
    .where(and(gte(runningSessions.startTime, startDate), lte(runningSessions.startTime, endDate)))
    .orderBy(desc(runningSessions.startTime));
}

export async function getActivityRange(db: Database, startDate: string, endDate: string) {
  return db
    .select()
    .from(activitySummaries)
    .where(and(gte(activitySummaries.date, startDate.slice(0, 10)), lte(activitySummaries.date, endDate.slice(0, 10))))
    .orderBy(activitySummaries.date);
}

export async function getAvgPace(db: Database, startDate: string, endDate: string) {
  const [agg] = await db
    .select({
      distanceKm: sql<number>`coalesce(sum(${runningSessions.distanceKm}), 0)`,
      durationSeconds: sql<number>`coalesce(sum(${runningSessions.durationSeconds}), 0)`,
    })
    .from(runningSessions)
    .where(and(gte(runningSessions.startTime, startDate), lte(runningSessions.startTime, endDate)));

  return agg && agg.distanceKm > 0 ? Math.round(agg.durationSeconds / agg.distanceKm) : 0;
}

/** Exercise minutes of the days from `firstDay` to `lastDay`, oldest first. */
export function getExerciseDays(db: Database, firstDay: string, lastDay: string) {
  const { date, exerciseMinutes } = activitySummaries;
  return db
    .select({ date, exerciseMinutes })
    .from(activitySummaries)
    .where(and(gte(date, firstDay), lte(date, lastDay)))
    .orderBy(date);
}

/** Name and distance of the workouts started from `start` to `end`, newest first. */
export function getWorkoutDistances(db: Database, start: string, end: string) {
  const { startTime, distanceKm, activityName } = runningSessions;
  return db
    .select({ startTime, distanceKm, activityName })
    .from(runningSessions)
    .where(and(gte(startTime, start), lte(startTime, end)))
    .orderBy(desc(startTime));
}

// ── Race queries ──

export async function getRacesWithResults(db: Database) {
  const rows = await db
    .select({
      id: races.id,
      name: races.name,
      date: races.date,
      location: races.location,
      distance: races.distance,
      status: races.status,
      resultsUrl: races.resultsUrl,
      resultId: raceResults.id,
      raceId: raceResults.raceId,
      bibNumber: raceResults.bibNumber,
      chipTime: raceResults.chipTime,
      gunTime: raceResults.gunTime,
      pacePerKm: raceResults.pacePerKm,
      city: raceResults.city,
      division: raceResults.division,
      overallPlace: raceResults.overallPlace,
      overallTotal: raceResults.overallTotal,
      genderPlace: raceResults.genderPlace,
      genderTotal: raceResults.genderTotal,
      divisionPlace: raceResults.divisionPlace,
      divisionTotal: raceResults.divisionTotal,
      resultResultsUrl: raceResults.resultsUrl,
    })
    .from(races)
    .leftJoin(raceResults, eq(races.id, raceResults.raceId))
    .orderBy(desc(races.date));

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    date: r.date,
    location: r.location,
    distance: r.distance,
    status: r.status as 'completed' | 'upcoming' | 'target',
    resultsUrl: r.resultsUrl,
    result: r.resultId
      ? {
          id: r.resultId,
          raceId: r.raceId!,
          bibNumber: r.bibNumber,
          chipTime: r.chipTime,
          gunTime: r.gunTime,
          pacePerKm: r.pacePerKm,
          city: r.city,
          division: r.division,
          overallPlace: r.overallPlace,
          overallTotal: r.overallTotal,
          genderPlace: r.genderPlace,
          genderTotal: r.genderTotal,
          divisionPlace: r.divisionPlace,
          divisionTotal: r.divisionTotal,
          resultsUrl: r.resultResultsUrl,
        }
      : null,
  }));
}

export async function insertRace(
  db: Database,
  data: { name: string; date: string; location?: string | null; distance: string; status: 'completed' | 'upcoming' | 'target'; resultsUrl?: string | null },
) {
  const rows = await db.insert(races).values({
    name: data.name,
    date: data.date,
    location: data.location ?? null,
    distance: data.distance,
    status: data.status,
    resultsUrl: data.resultsUrl ?? null,
  }).returning({ id: races.id });
  return rows[0]!.id;
}

export async function insertRaceResult(
  db: Database,
  data: {
    raceId: number;
    bibNumber?: string | null;
    chipTime?: string | null;
    gunTime?: string | null;
    pacePerKm?: string | null;
    city?: string | null;
    division?: string | null;
    overallPlace?: number | null;
    overallTotal?: number | null;
    genderPlace?: number | null;
    genderTotal?: number | null;
    divisionPlace?: number | null;
    divisionTotal?: number | null;
    resultsUrl?: string | null;
  },
) {
  await db.insert(raceResults).values({
    raceId: data.raceId,
    bibNumber: data.bibNumber ?? null,
    chipTime: data.chipTime ?? null,
    gunTime: data.gunTime ?? null,
    pacePerKm: data.pacePerKm ?? null,
    city: data.city ?? null,
    division: data.division ?? null,
    overallPlace: data.overallPlace ?? null,
    overallTotal: data.overallTotal ?? null,
    genderPlace: data.genderPlace ?? null,
    genderTotal: data.genderTotal ?? null,
    divisionPlace: data.divisionPlace ?? null,
    divisionTotal: data.divisionTotal ?? null,
    resultsUrl: data.resultsUrl ?? null,
  });
}

export async function updateRace(
  db: Database,
  id: number,
  updates: Partial<{ name: string; date: string; location: string | null; distance: string; status: 'completed' | 'upcoming' | 'target'; resultsUrl: string | null }>,
) {
  await db.update(races).set(updates).where(eq(races.id, id));
}

export async function updateRaceResult(
  db: Database,
  raceId: number,
  updates: Partial<{
    bibNumber: string | null;
    chipTime: string | null;
    gunTime: string | null;
    pacePerKm: string | null;
    city: string | null;
    division: string | null;
    overallPlace: number | null;
    overallTotal: number | null;
    genderPlace: number | null;
    genderTotal: number | null;
    divisionPlace: number | null;
    divisionTotal: number | null;
    resultsUrl: string | null;
  }>,
) {
  await db.update(raceResults).set(updates).where(eq(raceResults.raceId, raceId));
}

export async function deleteRace(db: Database, id: number) {
  await db.delete(raceResults).where(eq(raceResults.raceId, id));
  await db.delete(races).where(eq(races.id, id));
}

// ── GitHub queries ──

export async function getGitHubContributions(db: Database, startDate: string, endDate: string) {
  return db
    .select({ date: githubContributions.date, count: githubContributions.count })
    .from(githubContributions)
    .where(and(gte(githubContributions.date, startDate), lte(githubContributions.date, endDate)))
    .orderBy(githubContributions.date);
}

export async function getGitHubRepos(db: Database, limit = 50) {
  return db
    .select({
      name: githubRepos.name,
      fullName: githubRepos.fullName,
      description: githubRepos.description,
      url: githubRepos.url,
      language: githubRepos.language,
      stars: githubRepos.stars,
      forks: githubRepos.forks,
      isArchived: githubRepos.isArchived,
      isFork: githubRepos.isFork,
      pushedAt: githubRepos.pushedAt,
    })
    .from(githubRepos)
    .where(eq(githubRepos.isFork, false))
    .orderBy(desc(githubRepos.pushedAt))
    .limit(limit);
}

export async function getGitHubLanguages(db: Database) {
  const rows = await db
    .select({ language: githubLanguages.language, bytes: githubLanguages.bytes })
    .from(githubLanguages);

  let grandTotal = 0;
  const totals = new Map<string, number>();
  for (const { language, bytes } of rows) {
    grandTotal += bytes;
    totals.set(language, (totals.get(language) ?? 0) + bytes);
  }

  // Equal totals sort by name, Z to A, as SQLite did
  return Array.from(totals, ([language, bytes]) => ({
    language,
    bytes,
    percentage: grandTotal > 0 ? Math.round((bytes / grandTotal) * 1000) / 10 : 0,
  })).sort((a, b) => b.bytes - a.bytes || (a.language < b.language ? 1 : -1));
}

export async function getGitHubEvents(db: Database, limit = 30) {
  return db
    .select({
      type: githubEvents.type,
      repo: githubEvents.repo,
      message: githubEvents.message,
      ref: githubEvents.ref,
      timestamp: githubEvents.timestamp,
    })
    .from(githubEvents)
    .orderBy(desc(githubEvents.timestamp))
    .limit(limit);
}

// ── Claude Code usage queries ──

export async function getClaudeCodeDaily(db: Database, startDate: string, endDate: string) {
  return db
    .select()
    .from(claudeCodeDaily)
    .where(and(gte(claudeCodeDaily.date, startDate), lte(claudeCodeDaily.date, endDate)))
    .orderBy(claudeCodeDaily.date);
}

export async function getClaudeCodeByModel(db: Database, startDate: string, endDate: string) {
  const rows = await db
    .select({
      model: claudeCodeModels.model,
      inputTokens: claudeCodeModels.inputTokens,
      outputTokens: claudeCodeModels.outputTokens,
      costCents: claudeCodeModels.costCents,
    })
    .from(claudeCodeModels)
    .where(and(gte(claudeCodeModels.date, startDate), lte(claudeCodeModels.date, endDate)));

  const models = [...Map.groupBy(rows, (row) => row.model)].map(([model, days]) => ({
    model,
    inputTokens: sum(days.map((day) => day.inputTokens)),
    outputTokens: sum(days.map((day) => day.outputTokens)),
    costCents: sum(days.map((day) => day.costCents)),
  }));
  // Equal costs sort by name, Z to A, as SQLite did
  return models.sort((a, b) => b.costCents - a.costCents || (a.model < b.model ? 1 : -1));
}

// ── Training plan queries ──

export async function getTrainingPlan(db: Database) {
  return db.select().from(trainingPlan).orderBy(asc(trainingPlan.date));
}

// ── Gift queries ──

export async function getGifts(db: Database) {
  return db
    .select()
    .from(gifts)
    .orderBy(desc(gifts.dateAdded));
}

export async function getGiftsByCategories(db: Database, categories: string[]) {
  if (categories.length === 0) return [];
  return db
    .select()
    .from(gifts)
    .where(
      and(
        eq(gifts.purchased, false),
        sql`${gifts.category} IN (${sql.join(categories.map((c) => sql`${c}`), sql`, `)})`,
      ),
    )
    .orderBy(desc(gifts.dateAdded));
}

export async function insertGift(
  db: Database,
  data: {
    name: string;
    price?: number | null;
    url?: string | null;
    store?: string | null;
    rating?: number | null;
    dateAdded: string;
    category: string;
    notes?: string | null;
    purchased?: boolean;
  },
) {
  const rows = await db.insert(gifts).values({
    name: data.name,
    price: data.price ?? null,
    url: data.url ?? null,
    store: data.store ?? null,
    rating: data.rating ?? null,
    dateAdded: data.dateAdded,
    category: data.category,
    notes: data.notes ?? null,
    purchased: data.purchased ?? false,
  }).returning({ id: gifts.id });
  return rows[0]!.id;
}

export async function updateGift(
  db: Database,
  id: number,
  updates: Partial<{
    name: string;
    price: number | null;
    url: string | null;
    store: string | null;
    rating: number | null;
    dateAdded: string;
    category: string;
    notes: string | null;
    purchased: boolean;
  }>,
) {
  await db.update(gifts).set(updates).where(eq(gifts.id, id));
}

export async function deleteGift(db: Database, id: number) {
  await db.delete(gifts).where(eq(gifts.id, id));
}

// ── Rehab log queries ──

/** Consecutive days in `dates` ending at `today`, or at the day before while `today` is not done yet. */
function dayStreak(dates: Set<string>, today: string) {
  const day = new Date(today);
  if (!dates.has(today)) day.setUTCDate(day.getUTCDate() - 1);
  let streak = 0;
  while (dates.has(day.toISOString().slice(0, 10))) {
    streak++;
    day.setUTCDate(day.getUTCDate() - 1);
  }
  return streak;
}

export async function getRehabLogRange(db: Database, startDate: string, endDate: string) {
  return db
    .select({ date: rehabLog.date, exerciseId: rehabLog.exerciseId })
    .from(rehabLog)
    .where(and(gte(rehabLog.date, startDate), lte(rehabLog.date, endDate)))
    .orderBy(rehabLog.date, rehabLog.exerciseId);
}

export function getRehabStats(log: { date: string }[], today: string) {
  const counts = new Map<string, number>();
  for (const { date } of log) counts.set(date, (counts.get(date) ?? 0) + 1);

  return {
    currentStreak: dayStreak(new Set(counts.keys()), today),
    totalDays: counts.size,
    totalExercises: log.length,
    dailyCounts: [...counts].map(([date, count]) => ({ date, count })),
  };
}

export async function toggleRehabExercise(db: Database, date: string, exerciseId: string) {
  // Check if exists
  const existing = await db
    .select({ id: rehabLog.id })
    .from(rehabLog)
    .where(and(eq(rehabLog.date, date), eq(rehabLog.exerciseId, exerciseId)))
    .limit(1);

  if (existing.length > 0) {
    await db.delete(rehabLog).where(eq(rehabLog.id, existing[0]!.id));
    return false; // unchecked
  } else {
    await db.insert(rehabLog).values({ date, exerciseId });
    return true; // checked
  }
}

// ── Injury period (settings) ──

export async function getInjuryPeriod(db: Database) {
  const rows = await db
    .select({ key: settings.key, value: settings.value })
    .from(settings)
    .where(sql`${settings.key} IN ('injury_start', 'injury_end')`);

  const map = new Map(rows.map((r) => [r.key, r.value]));
  const start = map.get('injury_start');
  if (!start) return null;
  return { start, end: map.get('injury_end') ?? null };
}

export async function setInjuryEnd(db: Database, date: string) {
  await db
    .insert(settings)
    .values({ key: 'injury_end', value: date })
    .onConflictDoUpdate({ target: settings.key, set: { value: date } });
}

// ── Hydration queries ──

/** Entries of the local days from `startDate` to `endDate`, newest first, each with its local day. */
export async function getHydrationLog(db: Database, startDate: string, endDate: string, tzOffset: number) {
  // The index sorts timestamps as text, and their text may carry any UTC offset. That puts an entry's written date up
  // to 27 hours from its local day, so read two days more on both sides and let SQLite's local day decide.
  const from = new Date(startDate);
  from.setUTCDate(from.getUTCDate() - 2);
  const to = new Date(endDate);
  to.setUTCDate(to.getUTCDate() + 3);

  const rows = await db
    .select({
      day: sql<string | null>`substr(datetime(${hydrationLog.timestamp}, ${`${tzOffset} minutes`}), 1, 10)`,
      entry: {
        id: hydrationLog.id,
        timestamp: hydrationLog.timestamp,
        amountMl: hydrationLog.amountMl,
        note: hydrationLog.note,
      },
    })
    .from(hydrationLog)
    .where(and(
      gte(hydrationLog.timestamp, from.toISOString().slice(0, 10)),
      lt(hydrationLog.timestamp, to.toISOString().slice(0, 10)),
    ))
    .orderBy(desc(hydrationLog.timestamp));

  return rows.flatMap(({ day, entry }) => (day && day >= startDate && day <= endDate ? [{ day, entry }] : []));
}

export function getHydrationStats(log: { day: string; entry: { amountMl: number } }[], today: string, goalMl: number) {
  const days = new Map<string, { date: string; totalMl: number; entryCount: number }>();
  for (const { day, entry } of log) {
    const total = days.get(day) ?? { date: day, totalMl: 0, entryCount: 0 };
    total.totalMl += entry.amountMl;
    total.entryCount++;
    days.set(day, total);
  }
  const dailyTotals = [...days.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
  const totalMl = dailyTotals.reduce((s, d) => s + d.totalMl, 0);

  return {
    currentStreak: dayStreak(new Set(dailyTotals.filter((d) => d.totalMl >= goalMl).map((d) => d.date)), today),
    avgDailyMl: dailyTotals.length ? Math.round(totalMl / dailyTotals.length) : 0,
    totalDays: dailyTotals.length,
    dailyTotals,
  };
}

export async function insertHydrationEntry(db: Database, timestamp: string, amountMl: number, note?: string | null) {
  const rows = await db.insert(hydrationLog).values({
    timestamp,
    amountMl,
    note: note ?? null,
  }).returning({ id: hydrationLog.id });
  return rows[0]!.id;
}

export async function deleteHydrationEntry(db: Database, id: number) {
  await db.delete(hydrationLog).where(eq(hydrationLog.id, id));
}

export async function getHydrationGoal(db: Database) {
  const rows = await db
    .select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, 'hydration_goal_ml'));
  return rows[0] ? parseInt(rows[0].value, 10) : 2500; // default 2500ml
}

export async function setHydrationGoal(db: Database, goalMl: number) {
  await db
    .insert(settings)
    .values({ key: 'hydration_goal_ml', value: String(goalMl) })
    .onConflictDoUpdate({ target: settings.key, set: { value: String(goalMl) } });
}
