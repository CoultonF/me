import { drizzle } from 'drizzle-orm/d1';
import * as schema from '../../src/lib/db/schema';
import { errorMessage } from '../../src/lib/errors';
import { syncLatestGlucose, syncTidepool } from '../../src/lib/tidepool/sync';
import { syncStravaHeartRate } from '../../src/lib/strava/sync';
import { syncGitHub } from '../../src/lib/github/sync';

interface Env {
  DB: D1Database;
  TIDEPOOL_EMAIL: string;
  TIDEPOOL_PASSWORD: string;
  STRAVA_CLIENT_ID: string;
  STRAVA_CLIENT_SECRET: string;
  GITHUB_TOKEN: string;
  GITHUB_USERNAME: string;
}

export default {
  async scheduled(event: ScheduledEvent, env: Env, _ctx: ExecutionContext) {
    const db = drizzle(env.DB, { schema });

    // Daily at 8am UTC: sync GitHub contributions
    if (event.cron === '0 8 * * *') {
      const github = await syncGitHub(db, env);
      console.log('[cron] GitHub sync result:', JSON.stringify(github));
      return;
    }

    // The minutes between the quarter hours: only the newest glucose
    if (event.cron === '1-14,16-29,31-44,46-59 * * * *') {
      await syncLatestGlucose(db, env);
      return;
    }

    // Every 15 min: sync health data. Strava goes last, to add heart rates to the workouts just stored.
    const tidepool = await syncTidepool(db, env);
    const strava = await syncStravaHeartRate(db, env).catch((e: unknown) => ({ error: errorMessage(e) }));
    console.log('[cron] Sync result:', JSON.stringify({ ...tidepool, strava }));
  },
};
