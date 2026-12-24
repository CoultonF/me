import { sql } from 'drizzle-orm';
import { claudeCodeDaily, claudeCodeModels } from '../db/schema';
import { fetchClaudeCodeDay } from './client';
import type { ClaudeCodeRecord } from './client';
import { errorMessage } from '../errors';
import type { Database } from '../db/client';

interface AnthropicSyncEnv {
  ANTHROPIC_ADMIN_KEY: string;
}

interface SyncResult {
  days: number;
  totalSessions: number;
  error?: string;
}

function aggregateDay(records: ClaudeCodeRecord[]) {
  let sessions = 0, linesAdded = 0, linesRemoved = 0, commits = 0, prs = 0;
  let editAccepted = 0, editRejected = 0, writeAccepted = 0, writeRejected = 0;
  let inputTokens = 0, outputTokens = 0, cacheRead = 0, cacheCreation = 0, costCents = 0;
  const modelMap = new Map<string, { input: number; output: number; cacheRead: number; cacheCreation: number; cost: number }>();

  for (const r of records) {
    sessions += r.core_metrics?.num_sessions ?? 0;
    linesAdded += r.core_metrics?.lines_of_code?.added ?? 0;
    linesRemoved += r.core_metrics?.lines_of_code?.removed ?? 0;
    commits += r.core_metrics?.commits_by_claude_code ?? 0;
    prs += r.core_metrics?.pull_requests_by_claude_code ?? 0;

    const ta = r.tool_actions ?? {};
    editAccepted += (ta.edit_tool?.accepted ?? 0) + (ta.multi_edit_tool?.accepted ?? 0);
    editRejected += (ta.edit_tool?.rejected ?? 0) + (ta.multi_edit_tool?.rejected ?? 0);
    writeAccepted += ta.write_tool?.accepted ?? 0;
    writeRejected += ta.write_tool?.rejected ?? 0;

    for (const mb of r.model_breakdown ?? []) {
      const t = mb.tokens ?? { input: 0, output: 0, cache_read: 0, cache_creation: 0 };
      inputTokens += t.input;
      outputTokens += t.output;
      cacheRead += t.cache_read;
      cacheCreation += t.cache_creation;
      const c = mb.estimated_cost?.amount ?? 0;
      costCents += c;

      const model = mb.model ?? 'unknown';
      const existing = modelMap.get(model) ?? { input: 0, output: 0, cacheRead: 0, cacheCreation: 0, cost: 0 };
      existing.input += t.input;
      existing.output += t.output;
      existing.cacheRead += t.cache_read;
      existing.cacheCreation += t.cache_creation;
      existing.cost += c;
      modelMap.set(model, existing);
    }
  }

  return {
    daily: { sessions, linesAdded, linesRemoved, commits, pullRequests: prs, editAccepted, editRejected, writeAccepted, writeRejected, inputTokens, outputTokens, cacheReadTokens: cacheRead, cacheCreationTokens: cacheCreation, costCents },
    models: modelMap,
  };
}

export async function syncClaudeUsage(db: Database, env: AnthropicSyncEnv): Promise<SyncResult> {
  const { ANTHROPIC_ADMIN_KEY: adminKey } = env;

  if (!adminKey) {
    return { days: 0, totalSessions: 0, error: 'Missing ANTHROPIC_ADMIN_KEY' };
  }

  try {
    const now = new Date();
    let daysProcessed = 0;
    let totalSessions = 0;

    // Fetch last 30 days, one day at a time (Cloudflare has a 50 subrequest limit)
    for (let i = 30; i >= 1; i--) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - i);
      const date = d.toISOString().slice(0, 10);

      const records = await fetchClaudeCodeDay(adminKey, date);
      if (records.length === 0) continue;

      const { daily, models } = aggregateDay(records);
      totalSessions += daily.sessions;

      const upsertDaily = db
        .insert(claudeCodeDaily)
        .values({ date, ...daily })
        .onConflictDoUpdate({
          target: claudeCodeDaily.date,
          set: {
            sessions: sql`excluded.sessions`,
            linesAdded: sql`excluded.lines_added`,
            linesRemoved: sql`excluded.lines_removed`,
            commits: sql`excluded.commits`,
            pullRequests: sql`excluded.pull_requests`,
            editAccepted: sql`excluded.edit_accepted`,
            editRejected: sql`excluded.edit_rejected`,
            writeAccepted: sql`excluded.write_accepted`,
            writeRejected: sql`excluded.write_rejected`,
            inputTokens: sql`excluded.input_tokens`,
            outputTokens: sql`excluded.output_tokens`,
            cacheReadTokens: sql`excluded.cache_read_tokens`,
            cacheCreationTokens: sql`excluded.cache_creation_tokens`,
            costCents: sql`excluded.cost_cents`,
          },
          setWhere: sql`(${claudeCodeDaily.sessions}, ${claudeCodeDaily.linesAdded}, ${claudeCodeDaily.linesRemoved},
            ${claudeCodeDaily.commits}, ${claudeCodeDaily.pullRequests}, ${claudeCodeDaily.editAccepted},
            ${claudeCodeDaily.editRejected}, ${claudeCodeDaily.writeAccepted}, ${claudeCodeDaily.writeRejected},
            ${claudeCodeDaily.inputTokens}, ${claudeCodeDaily.outputTokens}, ${claudeCodeDaily.cacheReadTokens},
            ${claudeCodeDaily.cacheCreationTokens}, ${claudeCodeDaily.costCents})
            IS NOT (excluded.sessions, excluded.lines_added, excluded.lines_removed, excluded.commits,
            excluded.pull_requests, excluded.edit_accepted, excluded.edit_rejected, excluded.write_accepted,
            excluded.write_rejected, excluded.input_tokens, excluded.output_tokens, excluded.cache_read_tokens,
            excluded.cache_creation_tokens, excluded.cost_cents)`,
        });

      const upsertModels = Array.from(models, ([model, m]) =>
        db
          .insert(claudeCodeModels)
          .values({
            date,
            model,
            inputTokens: m.input,
            outputTokens: m.output,
            cacheReadTokens: m.cacheRead,
            cacheCreationTokens: m.cacheCreation,
            costCents: m.cost,
          })
          .onConflictDoUpdate({
            target: [claudeCodeModels.date, claudeCodeModels.model],
            set: {
              inputTokens: sql`excluded.input_tokens`,
              outputTokens: sql`excluded.output_tokens`,
              cacheReadTokens: sql`excluded.cache_read_tokens`,
              cacheCreationTokens: sql`excluded.cache_creation_tokens`,
              costCents: sql`excluded.cost_cents`,
            },
            setWhere: sql`(${claudeCodeModels.inputTokens}, ${claudeCodeModels.outputTokens},
              ${claudeCodeModels.cacheReadTokens}, ${claudeCodeModels.cacheCreationTokens},
              ${claudeCodeModels.costCents})
              IS NOT (excluded.input_tokens, excluded.output_tokens, excluded.cache_read_tokens,
              excluded.cache_creation_tokens, excluded.cost_cents)`,
          }),
      );

      await db.batch([upsertDaily, ...upsertModels]);

      daysProcessed++;
    }

    console.log(`[sync-claude] days=${daysProcessed} sessions=${totalSessions}`);
    return { days: daysProcessed, totalSessions };
  } catch (e) {
    const msg = errorMessage(e);
    console.error('[sync-claude]', msg);
    return { days: 0, totalSessions: 0, error: msg };
  }
}
