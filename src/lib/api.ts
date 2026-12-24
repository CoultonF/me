import type { APIRoute } from 'astro';
import { hasAccessLogin } from '@/lib/access';
import { createDb, type Database } from '@/lib/db/client';
import { getCloudflareEnv } from '@/lib/env';

// Answers expire every 5 minutes, 90 s past the mark, because syncs start on the quarter hour and take under a minute.
const REFRESH_S = 5 * 60;
const OFFSET_S = 90;

function secondsToRefresh(now: Date): number {
  return Math.ceil(REFRESH_S - ((now.getTime() / 1000 - OFFSET_S) % REFRESH_S));
}

function json(body: BodyInit | null, cacheControl: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': cacheControl, Vary: 'Cookie' },
  });
}

interface CachedRoute<Params extends Record<string, string>, Data> {
  /** Reduces the query to values the endpoint knows, so made-up query strings share an answer instead of costing one. */
  params: (query: URLSearchParams, now: Date) => Params;
  /** Sent when there is no database, and with status 500 when `load` fails. */
  empty: (params: Params) => Data;
  load: (db: Database, params: Params, now: Date) => Promise<Data>;
}

/**
 * A public GET endpoint whose answers visitors share at the edge for up to 5 minutes.
 * A signed-in visitor always gets a fresh one: the sync and edit buttons reload the data right away.
 */
export function cachedRoute<Params extends Record<string, string>, Data>({
  params,
  empty,
  load,
}: CachedRoute<Params, Data>): APIRoute {
  return async ({ request, routePattern, url }) => {
    const now = new Date();
    const query = params(url.searchParams, now);

    try {
      const env = await getCloudflareEnv();
      if (!env) return json(JSON.stringify(empty(query)), 'no-store');

      const signedIn = await hasAccessLogin(request);
      const key = `${url.origin}${routePattern}?${new URLSearchParams(query)}`;
      const shared = `public, max-age=${secondsToRefresh(now)}`;

      if (!signedIn) {
        const hit = await caches.default.match(key);
        if (hit) return json(hit.body, shared);
      }

      const body = JSON.stringify(await load(createDb(env.DB), query, now));
      await caches.default.put(key, json(body, shared));
      return json(body, signedIn ? 'private, no-store' : shared);
    } catch (e) {
      console.error(`[${routePattern}]`, e);
      return json(JSON.stringify(empty(query)), 'no-store', 500);
    }
  };
}
