import { Donut } from '../charts/pie';
import type { WorkoutTypeBreakdown as WTB } from '../../lib/types/steph-activity';

interface Props {
  breakdown: WTB[];
}

const COLORS = [
  'var(--color-steph-workout)',
  'var(--color-steph-calories)',
  'var(--color-steph-exercise)',
  'var(--color-steph-hrv)',
  'var(--color-steph-acute)',
  'var(--color-steph-chronic)',
  'var(--color-steph-sleep)',
  'var(--color-steph-rhr)',
];

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatType(type: string): string {
  return type
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function BreakdownTooltip({ item }: { item: WTB }) {
  return (
    <div className="bg-tile border border-stroke rounded-lg p-3 shadow-lg">
      <div className="text-sm font-semibold text-heading">{formatType(item.type)}</div>
      <div className="text-xs text-subtle">{formatDuration(item.totalDurationSeconds)}</div>
      <div className="text-xs text-subtle">{item.count} session{item.count !== 1 ? 's' : ''}</div>
    </div>
  );
}

export default function WorkoutTypeBreakdownChart({ breakdown }: Props) {
  if (breakdown.length === 0) {
    return (
      <div className="bg-tile border border-stroke rounded-lg p-8 text-center">
        <div className="text-dim">No workout type data</div>
      </div>
    );
  }

  return (
    <div className="bg-tile border border-stroke rounded-lg p-4 md:p-6">
      <div className="text-xs font-medium text-dim uppercase tracking-wide mb-4">Workout Types</div>
      <Donut
        slices={breakdown.map((item, i) => ({
          value: item.totalDurationSeconds,
          color: COLORS[i % COLORS.length]!,
        }))}
        height={220}
        innerRadius={50}
        outerRadius={80}
        stroke="#fff"
        tooltip={(i) => breakdown[i] && <BreakdownTooltip item={breakdown[i]} />}
      />
      <div className="flex flex-wrap justify-center gap-3 mt-2">
        {breakdown.map((item, i) => (
          <div key={item.type} className="flex items-center gap-1.5 text-xs text-subtle">
            <span className="size-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
            {formatType(item.type)}
          </div>
        ))}
      </div>
    </div>
  );
}
