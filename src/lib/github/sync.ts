import { and, eq, sql } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { githubContributions, githubRepos, githubEvents, githubLanguages } from '../db/schema';
import { fetchContributions, fetchRepos, fetchRepoLanguages, fetchEvents } from './client';
import type { GitHubEvent, GitHubRepo } from './client';
import { errorMessage } from '../errors';
import type { Database } from '../db/client';

interface GitHubSyncEnv {
  GITHUB_TOKEN: string;
  GITHUB_USERNAME: string;
}

interface SyncResult {
  contributions: number;
  repos: number;
  events: number;
  languages: number;
  error?: string;
}

function parseEventType(event: GitHubEvent): { type: string; message: string | null; ref: string | null } {
  switch (event.type) {
    case 'PushEvent':
      return {
        type: 'push',
        message: event.payload.commits?.[0]?.message?.split('\n')[0] ?? null,
        ref: event.payload.ref ?? null,
      };
    case 'PullRequestEvent':
      return {
        type: 'pr',
        message: `${event.payload.action}: ${event.payload.pull_request?.title ?? ''}`,
        ref: null,
      };
    case 'IssuesEvent':
      return {
        type: 'issue',
        message: `${event.payload.action}: ${event.payload.issue?.title ?? ''}`,
        ref: null,
      };
    case 'PullRequestReviewEvent':
      return {
        type: 'review',
        message: `${event.payload.review?.state}: ${event.payload.pull_request?.title ?? ''}`,
        ref: null,
      };
    case 'CreateEvent':
      return {
        type: 'create',
        message: `Created ${event.payload.ref_type ?? 'ref'}`,
        ref: event.payload.ref ?? null,
      };
    case 'DeleteEvent':
      return {
        type: 'delete',
        message: `Deleted ${event.payload.ref_type ?? 'ref'}`,
        ref: event.payload.ref ?? null,
      };
    default:
      return { type: event.type.replace('Event', '').toLowerCase(), message: null, ref: null };
  }
}

// D1 allows 100 bound parameters per statement
const CONTRIBUTIONS_PER_STATEMENT = 50; // 2 per row
const EVENTS_PER_STATEMENT = 20; // 5 per row
const REPOS_PER_STATEMENT = 9; // 11 per row
const LANGUAGES_PER_STATEMENT = 33; // 3 per row

function chunk<T>(rows: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < rows.length; i += size) chunks.push(rows.slice(i, i + size));
  return chunks;
}

async function runBatch(db: Database, statements: BatchItem<'sqlite'>[]) {
  const [first, ...rest] = statements;
  if (first) await db.batch([first, ...rest]);
}

function upsertRepos(db: Database, repos: GitHubRepo[]) {
  return chunk(repos, REPOS_PER_STATEMENT).map((rows) =>
    db
      .insert(githubRepos)
      .values(
        rows.map((r) => ({
          name: r.name,
          fullName: r.full_name,
          description: r.description,
          url: r.html_url,
          language: r.language,
          stars: r.stargazers_count,
          forks: r.forks_count,
          isArchived: r.archived,
          isFork: r.fork,
          updatedAt: r.updated_at,
          pushedAt: r.pushed_at,
        })),
      )
      .onConflictDoUpdate({
        target: githubRepos.fullName,
        set: {
          description: sql`excluded.description`,
          url: sql`excluded.url`,
          language: sql`excluded.language`,
          stars: sql`excluded.stars`,
          forks: sql`excluded.forks`,
          isArchived: sql`excluded.is_archived`,
          isFork: sql`excluded.is_fork`,
          updatedAt: sql`excluded.updated_at`,
          pushedAt: sql`excluded.pushed_at`,
        },
        setWhere: sql`(${githubRepos.description}, ${githubRepos.url}, ${githubRepos.language}, ${githubRepos.stars},
          ${githubRepos.forks}, ${githubRepos.isArchived}, ${githubRepos.isFork}, ${githubRepos.updatedAt},
          ${githubRepos.pushedAt}) IS NOT (excluded.description, excluded.url, excluded.language, excluded.stars,
          excluded.forks, excluded.is_archived, excluded.is_fork, excluded.updated_at, excluded.pushed_at)`,
      }),
  );
}

/** Makes the stored languages of a repo match the fetched ones, dropping those it no longer uses. */
function replaceLanguages(db: Database, repoName: string, languages: Record<string, number>) {
  const { repoName: storedRepo, language: storedLanguage } = githubLanguages;
  return [
    db.delete(githubLanguages).where(
      and(
        eq(storedRepo, repoName),
        sql`${storedLanguage} not in (select value from json_each(${JSON.stringify(Object.keys(languages))}))`,
      ),
    ),
    ...chunk(Object.entries(languages), LANGUAGES_PER_STATEMENT).map((rows) =>
      db
        .insert(githubLanguages)
        .values(rows.map(([language, bytes]) => ({ repoName, language, bytes })))
        .onConflictDoUpdate({
          target: [storedRepo, storedLanguage],
          set: { bytes: sql`excluded.bytes` },
          setWhere: sql`${githubLanguages.bytes} IS NOT excluded.bytes`,
        }),
    ),
  ];
}

export async function syncGitHub(db: Database, env: GitHubSyncEnv): Promise<SyncResult> {
  const { GITHUB_TOKEN: token, GITHUB_USERNAME: username } = env;

  if (!token || !username) {
    return { contributions: 0, repos: 0, events: 0, languages: 0, error: 'Missing GITHUB_TOKEN or GITHUB_USERNAME' };
  }

  let contribCount = 0;
  let repoCount = 0;
  let eventCount = 0;
  let langCount = 0;

  let languageError: string | undefined;

  try {
    // Sync contributions
    const contributions = await fetchContributions(token, username);
    // Counts derived from events are too low, so they may only raise a stored count
    const shouldUpdate = contributions.some((c) => c.fromEvents)
      ? sql`excluded.count > ${githubContributions.count}`
      : sql`excluded.count IS NOT ${githubContributions.count}`;
    await runBatch(
      db,
      chunk(contributions, CONTRIBUTIONS_PER_STATEMENT).map((rows) =>
        db
          .insert(githubContributions)
          .values(rows.map((c) => ({ date: c.date, count: c.contributionCount })))
          .onConflictDoUpdate({
            target: githubContributions.date,
            set: { count: sql`excluded.count` },
            setWhere: shouldUpdate,
          }),
      ),
    );
    contribCount = contributions.length;

    // Sync events before the per-repo requests, so a run that is cut short still stores them
    const events = await fetchEvents(token, username);
    const eventRows = events.map((e) => ({ ...parseEventType(e), repo: e.repo.name, timestamp: e.created_at }));
    await runBatch(
      db,
      chunk(eventRows, EVENTS_PER_STATEMENT).map((rows) => db.insert(githubEvents).values(rows).onConflictDoNothing()),
    );
    eventCount = events.length;

    // Sync repos
    const repos = await fetchRepos(token, username);
    const [storedRepos, storedLanguages] = await db.batch([
      db.select({ fullName: githubRepos.fullName, pushedAt: githubRepos.pushedAt }).from(githubRepos),
      db.selectDistinct({ repoName: githubLanguages.repoName }).from(githubLanguages),
    ]);
    const storedPushDates = new Map(storedRepos.map((r) => [r.fullName, r.pushedAt]));
    const reposWithLanguages = new Set(storedLanguages.map((l) => l.repoName));

    // Languages cost one request per repo, so fetch them only after a push, or when they were never stored
    // (non-fork, non-archived only)
    const needsLanguages = (r: GitHubRepo) =>
      !r.fork &&
      !r.archived &&
      (storedPushDates.get(r.full_name) !== r.pushed_at ||
        (r.language !== null && !reposWithLanguages.has(r.full_name)));

    const settledRepos = repos.filter((r) => !needsLanguages(r));
    await runBatch(db, upsertRepos(db, settledRepos));
    repoCount = settledRepos.length;

    // The stored push date marks a repo's languages as done, so both are written together.
    // A repo whose fetch fails keeps its old row and is retried on the next run.
    for (const r of repos.filter(needsLanguages)) {
      const [owner] = r.full_name.split('/');
      let languages: Record<string, number>;
      try {
        languages = await fetchRepoLanguages(token, owner!, r.name);
      } catch (e) {
        languageError ??= errorMessage(e);
        continue;
      }
      await runBatch(db, [...replaceLanguages(db, r.full_name, languages), ...upsertRepos(db, [r])]);
      repoCount++;
      langCount += Object.keys(languages).length;
    }
  } catch (e) {
    const msg = errorMessage(e);
    console.error('[sync-github]', msg);
    return { contributions: contribCount, repos: repoCount, events: eventCount, languages: langCount, error: msg };
  }

  if (languageError) console.error('[sync-github]', languageError);
  console.log(`[sync-github] contributions=${contribCount} repos=${repoCount} events=${eventCount} languages=${langCount}`);
  return {
    contributions: contribCount,
    repos: repoCount,
    events: eventCount,
    languages: langCount,
    ...(languageError && { error: languageError }),
  };
}
