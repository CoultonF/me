import { cachedRoute } from '@/lib/api';
import { getClaudeCodeDaily, getClaudeCodeByModel } from '@/lib/db/queries';
import { sum } from '@/lib/sum';

type Daily = Awaited<ReturnType<typeof getClaudeCodeDaily>>;

const emptyResponse = {
  daily: [],
  byModel: [],
  totals: buildTotals([]),
};

function buildTotals(daily: Daily) {
  const total = (field: Exclude<keyof Daily[number], 'date'>) => sum(daily.map((day) => day[field]));
  const editAccepted = total('editAccepted');
  const edits = editAccepted + total('editRejected');
  const inputTokens = total('inputTokens');
  const outputTokens = total('outputTokens');

  return {
    sessions: total('sessions'),
    linesAdded: total('linesAdded'),
    linesRemoved: total('linesRemoved'),
    commits: total('commits'),
    pullRequests: total('pullRequests'),
    editAcceptRate: edits > 0 ? Math.round((editAccepted / edits) * 100) : 0,
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    costCents: total('costCents'),
    days: daily.length,
  };
}

export const GET = cachedRoute({
  params: (query) => ({ range: query.get('range') === '90d' ? '90d' : '30d' }),
  empty: () => emptyResponse,
  load: async (db, { range }, now) => {
    const days = range === '90d' ? 90 : 30;
    const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const endDate = now.toISOString().slice(0, 10);

    const [daily, byModel] = await Promise.all([
      getClaudeCodeDaily(db, startDate, endDate),
      getClaudeCodeByModel(db, startDate, endDate),
    ]);

    return { daily, byModel, totals: buildTotals(daily) };
  },
});
