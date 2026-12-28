import { toMoment } from './fetch-json';

/** What `/api/code/github` answers, as far as the table reads it. */
export interface CodeAPIResponse {
  contributions: { date: string; count: number }[];
  totalContributions: number;
  longestStreak: number;
  repos: {
    name: string;
    fullName: string;
    description: string | null;
    url: string;
    language: string | null;
    stars: number;
    forks: number;
    pushedAt: string | null;
  }[];
  languages: { language: string; percentage: number }[];
  recentEvents: { type: string; repo: string; timestamp: string }[];
}

export interface Repository {
  readonly name: string;
  readonly description: string | null;
  readonly url: string;
  readonly language: string | null;
  readonly stars: number;
  readonly forks: number;
  readonly pushedAt: number;
}

export interface Code {
  /** One entry for every day that is known, oldest first. After the last one nothing is known, which is not zero. */
  readonly days: readonly { readonly date: string; readonly count: number }[];
  readonly total: number;
  readonly longestStreak: number;
  readonly languages: readonly { readonly name: string; readonly percent: number }[];
  /** The newest push first. */
  readonly repositories: readonly Repository[];
}

/** Public, but a family matter and not a project. */
const PERSONAL = new Set(['fraser-ever-after']);

export function toCode(answer: CodeAPIResponse): Code {
  const pushes = answer.recentEvents.filter(({ type }) => type === 'push');
  const repositories = answer.repos
    .filter(({ name }) => !PERSONAL.has(name))
    .map(({ name, fullName, description, url, language, stars, forks, pushedAt }): Repository => {
      // A push event can be newer than the date on the repository itself
      const times = pushes.filter(({ repo }) => repo === fullName).map(({ timestamp }) => toMoment(timestamp));
      if (pushedAt) times.push(toMoment(pushedAt));
      return { name, description, url, language, stars, forks, pushedAt: Math.max(0, ...times) };
    })
    .toSorted((a, b) => b.pushedAt - a.pushedAt);
  return {
    days: answer.contributions.toSorted((a, b) => a.date.localeCompare(b.date)),
    total: answer.totalContributions,
    longestStreak: answer.longestStreak,
    languages: answer.languages.map(({ language, percentage }) => ({ name: language, percent: percentage })),
    repositories,
  };
}
