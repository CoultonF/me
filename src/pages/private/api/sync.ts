import type { APIRoute } from 'astro';
import { getCloudflareEnv } from '@/lib/env';
import { createDb } from '@/lib/db/client';
import { errorMessage } from '@/lib/errors';
import { getTidepoolSession } from '@/lib/tidepool/client';
import {
  syncTidepool,
  syncGlucoseReadings,
  syncInsulinDoses,
  syncActivityData,
} from '@/lib/tidepool/sync';
import { syncStravaHeartRate } from '@/lib/strava/sync';

export const POST: APIRoute = async ({ url }) => {
  try {
    const cfEnv = await getCloudflareEnv();
    if (!cfEnv) {
      return new Response(JSON.stringify({ error: 'Cloudflare env unavailable' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const db = createDb(cfEnv.DB);
    const fromParam = url.searchParams.get('from'); // days ago for window start
    const toParam = url.searchParams.get('to');     // days ago for window end (default 0 = now)

    // Normal sync with small default windows. Strava goes last, to add heart rates to the workouts just stored.
    if (!fromParam) {
      const tidepool = await syncTidepool(db, cfEnv);
      const strava = await syncStravaHeartRate(db, cfEnv).catch((e: unknown) => ({ error: errorMessage(e) }));
      return new Response(JSON.stringify({ ...tidepool, strava }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Backfill — login once, optionally filter by type to stay within CPU limits
    const session = await getTidepoolSession(cfEnv);
    const fromDays = parseInt(fromParam, 10);
    const toDays = toParam ? parseInt(toParam, 10) : 0;
    const DAY = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const startMs = now - fromDays * DAY;
    const endMs = now - toDays * DAY;
    const typeParam = url.searchParams.get('type');

    const empty = { inserted: 0, skipped: 0 };
    const glucose = (!typeParam || typeParam === 'glucose')
      ? await syncGlucoseReadings(db, session, startMs, endMs) : empty;
    const insulin = (!typeParam || typeParam === 'insulin')
      ? await syncInsulinDoses(db, session, startMs, endMs) : empty;
    const activity = (!typeParam || typeParam === 'activity')
      ? await syncActivityData(db, session, startMs, endMs) : empty;
    const strava = (!typeParam || typeParam === 'strava')
      ? await syncStravaHeartRate(db, cfEnv, fromDays) : { matched: 0, unmatched: 0 };

    return new Response(JSON.stringify({ glucose, insulin, activity, strava }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    const msg = errorMessage(e);
    console.error('[private/api/sync]', msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
