/** Turns a chart's parts and data into positions. Nothing here draws. */

import type { ReactElement } from 'react';
import { Area, Bar, CartesianGrid, Line, ReferenceArea, ReferenceLine, Scatter, XAxis, YAxis } from './components';
import { isPart, propsOf } from './components';
import type {
  AreaProps,
  BarProps,
  CartesianGridProps,
  LineProps,
  ReferenceAreaProps,
  ReferenceLineProps,
  ScatterPoint,
  ScatterProps,
  TooltipEntry,
  XAxisProps,
  YAxisProps,
} from './components';
import type { Point } from './curves';
import { visibleLabels, wrapLabel } from './labels';
import type { Label } from './labels';
import { categoryScale, extent, fixedTicks, linearScale, niceTicks, resolveDomain } from './scales';
import type { Domain } from './scales';

const X_AXIS_HEIGHT = 30;
const Y_AXIS_WIDTH = 60;
const TICK_COUNT = 5;
const BAR_GAP = 4;

export interface Margin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** The plot area, as distances from the left and top of the chart. */
export type Plot = Margin;

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DrawnXAxis {
  props: XAxisProps;
  labels: Label[];
}

export interface DrawnYAxis {
  props: YAxisProps;
  /** The side that faces the plot area. */
  edge: number;
  labels: (Label & { lines: string[] })[];
}

/** Everything drawn inside the plot area, in the order it was written. */
export type DrawnPart =
  | { kind: 'grid'; props: CartesianGridProps; rows: number[]; columns: number[] }
  | { kind: 'line'; props: LineProps; runs: Point[][]; dots: Point[] }
  | { kind: 'area'; props: AreaProps; runs: { top: Point[]; base: Point[]; isRange: boolean }[]; dots: Point[] }
  | { kind: 'bar'; props: BarProps; bars: Rect[] }
  | { kind: 'scatter'; props: ScatterProps; points: ScatterPoint[] }
  | { kind: 'referenceLine'; props: ReferenceLineProps; from: Point; to: Point }
  | { kind: 'referenceArea'; props: ReferenceAreaProps; rect: Rect };

/** A place the pointer can select. */
export interface Target {
  x: number;
  /** Known for the points of a scatter chart. Elsewhere the tooltip follows the pointer. */
  y?: number;
  label: string | number | undefined;
  payload: TooltipEntry[];
  /** The highlighted points on lines and areas. */
  dots: (Point & { fill: string })[];
}

export interface Layout {
  plot: Plot;
  xAxis: DrawnXAxis;
  yAxes: DrawnYAxis[];
  parts: DrawnPart[];
  targets: Target[];
  /** Width of the space each row has for its bars. */
  band: number;
}

export interface LayoutInput {
  elements: ReactElement[];
  data: readonly object[];
  width: number;
  height: number;
  margin: Margin;
  legendHeight: number;
  /** Select single scatter points instead of whole rows. */
  selectPoints: boolean;
}

const read = (row: object, key: string): unknown => Reflect.get(row, key);

const isLabel = (value: unknown): value is string | number => typeof value === 'string' || typeof value === 'number';

const labelText = (value: unknown, { tickFormatter, unit = '' }: XAxisProps | YAxisProps) =>
  (tickFormatter && isLabel(value) ? tickFormatter(value) : String(value ?? '')) + unit;

/** Resolves a numeric axis. `scale` is null when there is no data to measure. */
function numericAxis({ domain = [0, 'auto'], allowDecimals = true }: YAxisProps, data: Domain | null, range: Domain) {
  if (!data) return { ticks: [], domain: null, scale: null };
  const resolved = resolveDomain(domain, data);
  if (!domain.includes('auto')) {
    return {
      ticks: fixedTicks(resolved, TICK_COUNT, allowDecimals),
      domain: resolved,
      scale: linearScale(resolved, range),
    };
  }
  const ticks = niceTicks(resolved, TICK_COUNT, allowDecimals);
  const rounded: Domain = [Math.min(resolved[0], ticks[0]!), Math.max(resolved[1], ticks.at(-1)!)];
  return { ticks, domain: rounded, scale: linearScale(rounded, range) };
}

/** The [low, high] pairs of stacked series, by the props of the series. */
function stackValues(series: (AreaProps | BarProps)[], data: readonly object[]) {
  const tops = new Map<string, number[]>();
  const stacked = new Map<object, Domain[]>();
  for (const props of series) {
    if (props.stackId === undefined) continue;
    const base = tops.get(props.stackId);
    const pairs = data.map((row, i): Domain => {
      const low = base?.[i] ?? 0;
      return [low, low + (Number(read(row, props.dataKey)) || 0)];
    });
    tops.set(
      props.stackId,
      pairs.map(([, high]) => high),
    );
    stacked.set(props, pairs);
  }
  return stacked;
}

/** Splits points into unbroken runs. A null is a gap. */
function splitRuns<T>(points: (T | null)[]): T[][] {
  const runs: T[][] = [[]];
  for (const point of points) {
    if (point) runs.at(-1)!.push(point);
    else runs.push([]);
  }
  return runs.filter((run) => run.length > 0);
}

/** Places `count` bars side by side in a band. */
function barSlots(band: number, count: number, barSize: number | undefined) {
  let gap = BAR_GAP;
  let size: number;
  let start: number;
  if (barSize === undefined) {
    start = band * 0.1;
    if (band - 2 * start <= (count - 1) * gap) gap = 0;
    size = (band - 2 * start - (count - 1) * gap) / count;
    if (size > 1) size = Math.floor(size);
  } else {
    size = barSize;
    if (count * size + (count - 1) * gap >= band) gap = 0;
    if (count * size >= band && band > 0) size = (0.9 * band) / count;
    start = Math.trunc((band - count * size - (count - 1) * gap) / 2);
  }
  return { size, offset: (slot: number) => start + slot * (size + gap) };
}

export function layoutChart(input: LayoutInput): Layout {
  const { elements, data, width, height, margin, legendHeight, selectPoints } = input;
  const [xProps] = propsOf(elements, XAxis);
  const yProps = propsOf(elements, YAxis);
  if (!xProps || yProps.length === 0) throw new Error('A chart needs an XAxis and a YAxis');

  // ── Plot area ──

  let left = margin.left;
  let right = width - margin.right;
  const edges = yProps.map(({ orientation, width: axisWidth = Y_AXIS_WIDTH }) =>
    orientation === 'right' ? (right -= axisWidth) : (left += axisWidth),
  );
  const { top } = margin;
  const plot: Plot = {
    top,
    left,
    right: Math.max(left, right),
    bottom: Math.max(top, height - margin.bottom - X_AXIS_HEIGHT - legendHeight),
  };

  // ── Horizontal positions ──

  const lines = propsOf(elements, Line);
  const areas = propsOf(elements, Area);
  const bars = propsOf(elements, Bar);
  const scatters = propsOf(elements, Scatter);

  const xValue = (row: object) => read(row, xProps.dataKey);
  const isNumeric = xProps.type === 'number';
  const numericX = isNumeric
    ? numericAxis(
        { ...xProps, type: 'number' },
        extent([data, ...scatters.map((scatter) => scatter.data ?? [])].flat().map(xValue)),
        [plot.left, plot.right],
      )
    : null;
  const categories = categoryScale(data.length, plot.left, plot.right - plot.left, bars.length > 0);
  /** Position of each row of the chart's own data. */
  const xs = numericX ? data.map((row) => numericX.scale?.(xValue(row)) ?? null) : categories.centers;

  let band = categories.bandwidth;
  if (numericX) {
    const sorted = xs.filter((x) => x !== null).sort((a, b) => a - b);
    band = sorted.length > 1 ? Math.min(...sorted.slice(1).map((x, i) => x - sorted[i]!)) : 0;
  }

  const xTicks = numericX
    ? numericX.ticks.map((tick) => ({ at: numericX.scale?.(tick) ?? 0, text: labelText(tick, xProps) }))
    : data.map((row, i) => ({ at: categories.centers[i]!, text: labelText(xValue(row), xProps) }));
  const xFit = { side: 'width', length: width, keepEnds: xProps.interval === 'preserveStartEnd' } as const;

  // ── Vertical positions ──

  const stacked = stackValues([...areas, ...bars], data);

  const yAxes = yProps.map((props, i) => {
    const onAxis = (series: { yAxisId?: string }) => series.yAxisId === props.yAxisId;
    const values = [...lines, ...areas, ...bars, ...scatters].filter(onAxis).flatMap((series) => {
      if (stacked.has(series)) return [];
      const key = props.dataKey ?? series.dataKey;
      const rows = ('data' in series && series.data) || data;
      return key === undefined ? [] : rows.map((row) => read(row, key));
    });
    const stacks = extent([...areas, ...bars].filter(onAxis).flatMap((series) => stacked.get(series) ?? []));
    // Stacks that are zero throughout leave the axis empty.
    if (stacks && (stacks[0] !== 0 || stacks[1] !== 0)) values.push(...stacks);
    const range: Domain = props.reversed ? [plot.top, plot.bottom] : [plot.bottom, plot.top];
    return { props, edge: edges[i]!, ...numericAxis(props, extent(values), range) };
  });
  type ResolvedYAxis = (typeof yAxes)[number];

  function axisOf(yAxisId: string | undefined): ResolvedYAxis {
    const axis = yAxes.find(({ props }) => props.yAxisId === yAxisId);
    if (!axis) throw new Error(`No YAxis with yAxisId ${yAxisId}`);
    return axis;
  }

  const yTicks = ({ props, ticks, scale }: ResolvedYAxis) =>
    ticks.map((tick) => ({ at: scale?.(tick) ?? 0, text: labelText(tick, props) }));
  const yFit = { side: 'height', length: height, keepEnds: false } as const;

  // ── Parts ──

  const point = (x: number | null | undefined, y: number | null | undefined): Point | null =>
    x == null || y == null ? null : { x, y };

  const linePoints = (props: LineProps) =>
    data.map((row, i) => point(xs[i], axisOf(props.yAxisId).scale?.(read(row, props.dataKey))));

  function areaPoints(props: AreaProps): ({ top: Point; base: Point; isRange: boolean } | null)[] {
    const { scale, domain } = axisOf(props.yAxisId);
    const floor = domain ? Math.min(Math.max(domain[0], 0), domain[1]) : 0;
    return data.map((row, i) => {
      const value = read(row, props.dataKey);
      if (value == null) return null;
      const isRange = Array.isArray(value);
      const [low, high]: readonly unknown[] = isRange ? value : (stacked.get(props)?.[i] ?? [floor, value]);
      const topPoint = point(xs[i], scale?.(high));
      const base = point(xs[i], scale?.(low));
      return topPoint && base && { top: topPoint, base, isRange };
    });
  }

  const slotKeys = [...new Set(bars.map((bar) => bar.stackId ?? bar))];
  const slots = barSlots(band, slotKeys.length, bars[0]?.barSize);

  function barRects(props: BarProps): Rect[] {
    const { scale, domain } = axisOf(props.yAxisId);
    if (!scale || !domain) return [];
    const floor = domain[0] <= 0 && domain[1] >= 0 ? 0 : domain[0] > 0 ? domain[0] : domain[1];
    const offset = slots.offset(slotKeys.indexOf(props.stackId ?? props)) - band / 2;
    return data.flatMap((row, i) => {
      const value = read(row, props.dataKey);
      const [low, high] = stacked.get(props)?.[i] ?? [floor, value];
      const x = xs[i];
      const y = scale(high);
      const base = scale(low);
      if (value == null || x == null || y === null || base === null || y === base || slots.size === 0) return [];
      return [{ x: x + offset, y, width: slots.size, height: base - y }];
    });
  }

  function scatterPoints(props: ScatterProps): ScatterPoint[] {
    const axis = axisOf(props.yAxisId);
    const key = axis.props.dataKey ?? props.dataKey;
    return (props.data ?? data).flatMap((row, i) => {
      const cx = numericX ? numericX.scale?.(xValue(row)) : xs[i];
      const cy = key === undefined ? null : axis.scale?.(read(row, key));
      return cx == null || cy == null ? [] : [{ cx, cy, payload: row }];
    });
  }

  const isBetween = (value: number, a: number, b: number) => value >= Math.min(a, b) && value <= Math.max(a, b);

  function placePart(element: ReactElement): DrawnPart | null {
    if (isPart(element, CartesianGrid)) {
      // The grid leaves out the lines whose labels would not fit at the page's own font size.
      const rows = visibleLabels(yTicks(yAxes[0]!), yFit).map((label) => label.at);
      const columns = visibleLabels(xTicks, xFit).map((label) => label.at);
      return {
        kind: 'grid',
        props: element.props,
        rows: [...new Set([...rows, plot.top, plot.bottom])],
        columns: [...new Set([...columns, plot.left, plot.right])],
      };
    }
    if (isPart(element, Line)) {
      const { props } = element;
      const all = linePoints(props);
      const points = all.filter((p) => p !== null);
      const hasDots = props.dot !== false || all.length === 1;
      return { kind: 'line', props, runs: props.connectNulls ? [points] : splitRuns(all), dots: hasDots ? points : [] };
    }
    if (isPart(element, Area)) {
      const { props } = element;
      const all = areaPoints(props);
      const runs = splitRuns(all).map((run) => ({
        top: run.map((p) => p.top),
        base: run.map((p) => p.base),
        isRange: run.some((p) => p.isRange),
      }));
      return { kind: 'area', props, runs, dots: all.length === 1 && all[0] ? [all[0].top] : [] };
    }
    if (isPart(element, Bar)) return { kind: 'bar', props: element.props, bars: barRects(element.props) };
    if (isPart(element, Scatter)) {
      return { kind: 'scatter', props: element.props, points: scatterPoints(element.props) };
    }
    if (isPart(element, ReferenceLine)) {
      const { props } = element;
      const axis = axisOf(props.yAxisId);
      const y = axis.scale?.(props.y);
      if (y == null || !isBetween(y, plot.top, plot.bottom)) return null;
      const ends = [
        { x: plot.left, y },
        { x: plot.right, y },
      ] as const;
      // The direction decides where a dash pattern starts.
      const [from, to] = axis.props.orientation === 'right' ? [ends[1], ends[0]] : ends;
      return { kind: 'referenceLine', props, from, to };
    }
    if (isPart(element, ReferenceArea)) {
      const { props } = element;
      const { scale } = axisOf(props.yAxisId);
      const a = point(numericX?.scale?.(props.x1), scale?.(props.y1));
      const b = point(numericX?.scale?.(props.x2), scale?.(props.y2));
      const isInside = (p: Point) => isBetween(p.x, plot.left, plot.right) && isBetween(p.y, plot.top, plot.bottom);
      if (!a || !b || !isInside(a) || !isInside(b)) return null;
      const x = Math.min(a.x, b.x);
      const y = Math.min(a.y, b.y);
      return { kind: 'referenceArea', props, rect: { x, y, width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) } };
    }
    return null;
  }

  // ── Hover targets ──

  function payloadOf(row: object, series: LineProps | AreaProps | BarProps | ScatterProps): TooltipEntry[] {
    const entry = (key: string | undefined, name = key): TooltipEntry => ({
      name,
      value: key === undefined ? undefined : read(row, key),
      payload: row,
    });
    const isScatter = scatters.some((scatter) => scatter === series);
    const entries = isScatter
      ? [
          entry(xProps?.dataKey, xProps?.name),
          entry(axisOf(series.yAxisId).props.dataKey ?? series.dataKey, series.name),
        ]
      : [entry(series.dataKey, series.name)];
    return entries.filter(({ value }) => value != null);
  }

  const labelOf = (row: object) => {
    const value = xValue(row);
    return isLabel(value) ? value : undefined;
  };

  function pointTargets(): Target[] {
    return scatters.flatMap((series) =>
      scatterPoints(series).map(({ cx, cy, payload: row }) => ({
        x: cx,
        y: cy,
        label: labelOf(row),
        payload: payloadOf(row, series),
        dots: [],
      })),
    );
  }

  function rowTargets(): Target[] {
    const series = elements.flatMap((element) =>
      isPart(element, Line) || isPart(element, Area) || isPart(element, Bar) || isPart(element, Scatter)
        ? [element.props]
        : [],
    );
    const lineDots = lines.map((props) => ({ fill: props.stroke, points: linePoints(props) }));
    const areaDots = areas.map((props) => ({
      fill: props.stroke === 'none' ? props.fill : props.stroke,
      points: areaPoints(props),
    }));
    return data.flatMap((row, i) => {
      const x = xs[i];
      if (x == null) return [];
      const dots = [
        ...areaDots.flatMap(({ fill, points }) => {
          const at = points[i];
          if (!at) return [];
          return (at.isRange ? [at.top, at.base] : [at.top]).map((p) => ({ ...p, fill }));
        }),
        ...lineDots.flatMap(({ fill, points }) => (points[i] ? [{ ...points[i], fill }] : [])),
      ];
      return [{ x, label: labelOf(row), payload: series.flatMap((props) => payloadOf(row, props)), dots }];
    });
  }

  return {
    plot,
    band,
    xAxis: { props: xProps, labels: visibleLabels(xTicks, { ...xFit, fontSize: xProps.tick.fontSize }) },
    yAxes: yAxes.map((axis) => ({
      props: axis.props,
      edge: axis.edge,
      labels: visibleLabels(yTicks(axis), { ...yFit, fontSize: axis.props.tick.fontSize }).map((label) => ({
        ...label,
        lines: wrapLabel(label.text, axis.props.width ?? Y_AXIS_WIDTH),
      })),
    })),
    parts: elements.map(placePart).filter((part) => part !== null),
    // Sorted, so that the nearest one is easy to find.
    targets: selectPoints ? pointTargets() : rowTargets().sort((a, b) => a.x - b.x),
  };
}
