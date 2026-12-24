import { cachedRoute } from '@/lib/api';
import { getGitHubContributions, getGitHubRepos, getGitHubLanguages, getGitHubEvents } from '@/lib/db/queries';

const RANGE_DAYS = new Map([
  ['30d', 30],
  ['90d', 90],
  ['365d', 365],
]);

const emptyResponse = {
  contributions: [],
  totalContributions: 0,
  currentStreak: 0,
  longestStreak: 0,
  repos: [],
  languages: [],
  recentEvents: [],
};

function contributionStats(contributions: { count: number }[]) {
  let totalContributions = 0;
  let currentStreak = 0; // the last run of days with contributions, even when it ended before today
  let longestStreak = 0;
  let streak = 0;
  for (const { count } of contributions) {
    totalContributions += count;
    streak = count > 0 ? streak + 1 : 0;
    if (streak > 0) currentStreak = streak;
    longestStreak = Math.max(longestStreak, streak);
  }
  return { totalContributions, currentStreak, longestStreak };
}

export const GET = cachedRoute({
  params: (query) => {
    const range = query.get('range') ?? '';
    return { range: RANGE_DAYS.has(range) ? range : '90d' };
  },
  empty: () => emptyResponse,
  load: async (db, { range }, now) => {
    const days = RANGE_DAYS.get(range) ?? 90;
    const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const endDate = now.toISOString().slice(0, 10);

    const [contributions, repos, languages, recentEvents] = await Promise.all([
      getGitHubContributions(db, startDate, endDate),
      getGitHubRepos(db, 20),
      getGitHubLanguages(db),
      getGitHubEvents(db, 30),
    ]);

    return { contributions, ...contributionStats(contributions), repos, languages, recentEvents };
  },
});
