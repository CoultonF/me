import { cachedRoute } from '@/lib/api';
import type { Database } from '@/lib/db/client';
import { getAvgPace, getRacesWithResults } from '@/lib/db/queries';
import { predictFromRace, formatPace } from '@/lib/vdot';
import type { RacesAPIResponse, RaceStats, RaceWithResult, TargetRaceInfo } from '@/lib/types/races';

const DAY_MS = 24 * 60 * 60 * 1000;

const emptyResponse: RacesAPIResponse = {
  completed: [],
  upcoming: [],
  target: null,
  stats: { totalRaces: 0, personalBests: [] },
};

async function buildTargetRaceInfo(db: Database, races: RaceWithResult[], now: Date): Promise<TargetRaceInfo | null> {
  const [next] = races
    .filter((r) => r.status === 'target')
    .sort((a, b) => (a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1));
  if (!next) return null;

  const { result: _, ...targetRace } = next;
  const raceDate = new Date(targetRace.date + 'T00:00:00');
  const daysUntil = Math.max(0, Math.ceil((raceDate.getTime() - now.getTime()) / DAY_MS));

  // Predict from the most recent completed race with a chip time
  const latest = races.find((r) => r.status === 'completed' && r.result?.chipTime);
  const predictions = latest?.result?.chipTime ? predictFromRace(latest.result.chipTime, latest.distance) : [];

  const avgPace = await getAvgPace(db, new Date(now.getTime() - 30 * DAY_MS).toISOString(), now.toISOString());

  return {
    ...targetRace,
    status: 'target',
    daysUntil,
    predictions,
    recentAvgPace: avgPace > 0 ? formatPace(avgPace) : null,
  };
}

function buildStats(completed: RaceWithResult[]): RaceStats {
  // Comparing chip times as text works because they all have the form H:MM:SS
  const bests = new Map<string, { resultId: number; chipTime: string; raceName: string; date: string }>();
  for (const { distance, name, date, result } of completed) {
    if (!result?.chipTime) continue;
    const { id: resultId, chipTime } = result;
    const best = bests.get(distance);
    // When two races share the best time, the result added first counts
    if (!best || chipTime < best.chipTime || (chipTime === best.chipTime && resultId < best.resultId)) {
      bests.set(distance, { resultId, chipTime, raceName: name, date });
    }
  }

  return {
    totalRaces: completed.length,
    personalBests: [...bests]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([distance, { chipTime, raceName, date }]) => ({ distance, chipTime, raceName, date })),
  };
}

export const GET = cachedRoute<{ target: string }, RacesAPIResponse | Pick<RacesAPIResponse, 'target'>>({
  params: (query) => ({ target: query.get('target') === '1' ? '1' : '' }),
  empty: () => emptyResponse,
  load: async (db, params, now) => {
    const races = await getRacesWithResults(db);
    const target = await buildTargetRaceInfo(db, races, now);
    if (params.target) return { target };

    const completed = races.filter((r) => r.status === 'completed');
    const upcoming = races.filter((r) => r.status === 'upcoming' || r.status === 'target');
    return { completed, upcoming, target, stats: buildStats(completed) };
  },
});
