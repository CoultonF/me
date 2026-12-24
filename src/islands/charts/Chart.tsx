import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { flatten, Legend, propsOf, Tooltip } from './components';
import type { TooltipProps } from './components';
import { drawLayers, fillTemplate } from './draw';
import { layoutChart } from './layout';
import type { Layout, Margin, Target } from './layout';
import { TooltipBox } from './Tooltip';

export interface ChartProps {
  /** One object per position on the x axis. A scatter chart takes its data from `Scatter` instead. */
  data?: readonly object[];
  margin: Margin;
  /** Set by `ResponsiveContainer`. */
  width?: number;
  height?: number;
  children: ReactNode;
}

/** What marks the hovered position: a line, the whole band behind the bars, or lines through a single point. */
type CursorKind = 'line' | 'band' | 'cross';

const NO_DATA: readonly object[] = [];

/** Index of the target nearest to `x`, or -1 if there are none. Of several in the same place, the first. */
function nearest(targets: Target[], x: number): number {
  const found = targets.find((target, i) => x <= (target.x + (targets[i + 1]?.x ?? Infinity)) / 2);
  return targets.findIndex((target) => target.x === found?.x);
}

interface CursorProps {
  kind: CursorKind;
  target: Target;
  layout: Layout;
  style: Exclude<TooltipProps['cursor'], false>;
}

function Cursor({ kind, target, layout: { plot, band }, style }: CursorProps) {
  if (kind === 'band') {
    return (
      <rect
        x={target.x - band / 2}
        y={plot.top + 0.5}
        width={band}
        height={Math.max(0, plot.bottom - plot.top - 1)}
        fill="#ccc"
        {...style}
      />
    );
  }
  const across = kind === 'cross' ? `M${plot.left},${target.y}H${plot.right}` : '';
  return <path d={`M${target.x},${plot.top}V${plot.bottom}${across}`} stroke="#ccc" {...style} />;
}

function Chart({
  cursor,
  data = NO_DATA,
  margin,
  width = 0,
  height = 0,
  children,
}: ChartProps & { cursor: CursorKind }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const legendBox = useRef<HTMLDivElement>(null);
  const [legendHeight, setLegendHeight] = useState(0);
  const [pointer, setPointer] = useState<{ index: number; y: number } | null>(null);
  const [keyboard, setKeyboard] = useState<{ index: number; isOn: boolean } | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);

  const elements = useMemo(() => flatten(children), [children]);
  const [tooltip] = propsOf(elements, Tooltip);
  const [legend] = propsOf(elements, Legend);

  // None of this depends on the hover state, so moving the pointer leaves the drawn series alone.
  const { layout, layers } = useMemo(() => {
    const selectPoints = cursor === 'cross';
    const layout = layoutChart({ elements, data, width, height, margin, legendHeight, selectPoints });
    return { layout, layers: drawLayers(layout) };
  }, [elements, data, width, height, margin, legendHeight, cursor]);
  const { plot, targets } = layout;

  useLayoutEffect(() => {
    setLegendHeight(legendBox.current?.getBoundingClientRect().height ?? 0);
  }, [elements, width]);

  /** Finds the target under the pointer. Null outside the plot area, or between scatter points. */
  function find({ clientX, clientY }: { clientX: number; clientY: number }, element: EventTarget | null) {
    if (!wrapper.current) return null;
    const rect = wrapper.current.getBoundingClientRect();
    const x = Math.round(clientX - rect.left);
    const y = Math.round(clientY - rect.top);
    if (x < plot.left || x > plot.right || y < plot.top || y > plot.bottom) return null;
    if (cursor !== 'cross') {
      const index = nearest(targets, x);
      return index < 0 ? null : { index, y };
    }
    const point = element instanceof Element && element.closest('[data-point]');
    const index = point ? [...wrapper.current.querySelectorAll('[data-point]')].indexOf(point) : -1;
    return index < 0 ? null : { index, y };
  }

  function select(next: typeof pointer) {
    setPointer(next);
    setIsDismissed(false);
    if (next && keyboard?.isOn) setKeyboard({ ...keyboard, isOn: false });
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      setIsDismissed(true);
      return;
    }
    const index = keyboard?.index ?? 0;
    if (event.key === 'Enter') {
      setKeyboard({ index, isOn: !keyboard?.isOn });
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const next = index + (event.key === 'ArrowRight' ? 1 : -1);
      setKeyboard({ index: Math.max(0, Math.min(next, targets.length - 1)), isOn: true });
    } else {
      return;
    }
    setIsDismissed(false);
  }

  const index = pointer?.index ?? (keyboard?.isOn ? keyboard.index : -1);
  // The data can get shorter while a row is selected.
  const target = tooltip ? targets[Math.min(index, targets.length - 1)] : undefined;
  const y = target?.y ?? pointer?.y ?? (plot.top + height) / 2;
  const shown = !isDismissed && target?.payload.length ? target : null;

  const marker = target && tooltip?.cursor !== false && (
    <g pointerEvents="none">
      <Cursor kind={cursor} target={target} layout={layout} style={tooltip?.cursor} />
    </g>
  );

  return (
    <div
      ref={wrapper}
      style={{ position: 'relative', cursor: 'default', width, height }}
      onMouseEnter={(event) => select(find(event, event.target))}
      onMouseMove={(event) => select(find(event, event.target))}
      onMouseLeave={() => select(null)}
      onTouchMove={(event) => {
        const touch = event.touches[0];
        // The target of a touch stays the element it started on.
        const found = touch && find(touch, document.elementFromPoint(touch.clientX, touch.clientY));
        if (found) select(found);
      }}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: 'block' }}
        role="application"
        tabIndex={0}
        onFocus={() => setKeyboard((last) => last ?? { index: 0, isOn: true })}
        onKeyDown={handleKey}
      >
        {layers.surfaces}
        {cursor === 'band' && marker}
        {layers.marks}
        {cursor !== 'band' && marker}
        {target?.dots.map((dot, i) => (
          <circle key={i} cx={dot.x} cy={dot.y} r={4} fill={dot.fill} stroke="#fff" strokeWidth={2} />
        ))}
        {layers.labels}
      </svg>
      {legend && (
        <div
          ref={legendBox}
          style={{
            position: 'absolute',
            left: margin.left,
            bottom: margin.bottom,
            width: width - margin.left - margin.right,
          }}
        >
          <legend.content />
        </div>
      )}
      {tooltip && (
        <TooltipBox at={shown && { x: shown.x, y }} plot={plot}>
          {shown && fillTemplate(tooltip.content, { active: true, payload: shown.payload, label: shown.label })}
        </TooltipBox>
      )}
    </div>
  );
}

export const LineChart = (props: ChartProps) => <Chart {...props} cursor="line" />;
export const AreaChart = (props: ChartProps) => <Chart {...props} cursor="line" />;
/** Mixes lines, areas, bars and scatter points. */
export const ComposedChart = (props: ChartProps) => <Chart {...props} cursor="line" />;
export const BarChart = (props: ChartProps) => <Chart {...props} cursor="band" />;
/** Hovering selects single points instead of positions on the x axis. */
export const ScatterChart = (props: ChartProps) => <Chart {...props} cursor="cross" />;
