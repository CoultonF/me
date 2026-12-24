/**
 * The parts a chart is written with. They describe the chart and never render by themselves: `Chart` reads their props.
 * That is why they must be direct children of a chart (fragments are fine), not wrapped in a component of your own.
 */

import { Children, Fragment, isValidElement } from 'react';
import type { FunctionComponent, ReactElement, ReactNode } from 'react';
import type { CurveType } from './curves';
import type { DomainBound } from './scales';

/** An element that is given `P` when it is drawn, or a component that takes it. */
export type Template<P> = ReactElement<Partial<P>> | FunctionComponent<P>;

interface AxisProps {
  /** The field to read from each row. A y axis without one uses the `dataKey` of its series. */
  dataKey?: string;
  /** Default: from 0 to the highest value, rounded up. The axis grows if the data does not fit. */
  domain?: readonly [DomainBound, DomainBound];
  tick: { fontSize: number; fill: string };
  /** Tick marks are never drawn. */
  tickLine: false;
  axisLine: false | { stroke: string };
  // Declared as a method so that a formatter may take just the type its axis holds.
  tickFormatter?(value: string | number): string;
  unit?: string;
}

export interface XAxisProps extends AxisProps {
  dataKey: string;
  /** 'category' (the default) spaces the rows evenly; 'number' places them by value. */
  type?: 'category' | 'number';
  /** By default labels are thinned out from the last one. 'preserveStartEnd' also keeps the first. */
  interval?: 'preserveStartEnd';
  name?: string;
}

export interface YAxisProps extends AxisProps {
  /** Needed when a chart has several y axes. Series and reference elements name the one they belong to. */
  yAxisId?: string;
  type?: 'number';
  orientation?: 'left' | 'right';
  width?: number;
  reversed?: boolean;
  allowDecimals?: boolean;
}

interface SeriesProps {
  yAxisId?: string;
  name?: string;
  /** Charts are not animated. Accepted for compatibility with Recharts. */
  isAnimationActive?: false;
}

export interface LineProps extends SeriesProps {
  dataKey: string;
  type?: CurveType;
  stroke: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  dot: false | { fill: string; r: number };
  /** Draw through missing values instead of leaving a gap. */
  connectNulls?: boolean;
}

export interface AreaProps extends SeriesProps {
  /** A field with a number, or with a [low, high] pair to draw a band. */
  dataKey: string;
  type?: CurveType;
  stroke: string;
  strokeWidth?: number;
  fill: string;
  fillOpacity?: number;
  stackId?: string;
  connectNulls?: false;
}

export interface BarProps extends SeriesProps {
  dataKey: string;
  fill: string;
  fillOpacity?: number;
  opacity?: number;
  /** Corners: top left, top right, bottom right, bottom left. */
  radius?: readonly [number, number, number, number];
  /** Bars with the same id are stacked in the order they are written. */
  stackId?: string;
  barSize?: number;
}

export interface ScatterPoint {
  cx: number;
  cy: number;
  payload: object;
}

export interface ScatterProps extends SeriesProps {
  dataKey?: string;
  data?: readonly object[];
  fill?: string;
  fillOpacity?: number;
  /** Replaces the default circle. */
  shape?: Template<ScatterPoint>;
}

export interface CartesianGridProps {
  stroke: string;
  strokeDasharray?: string;
}

export interface ReferenceLineProps {
  yAxisId?: string;
  y: number;
  stroke: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  strokeOpacity?: number;
}

export interface ReferenceAreaProps {
  yAxisId?: string;
  x1: number;
  x2: number;
  y1: number;
  y2: number;
  fill: string;
  fillOpacity?: number;
}

/** One series at the hovered position. */
export interface TooltipEntry {
  name: string | undefined;
  value: unknown;
  /** The whole row. */
  payload: unknown;
}

// A type, not an interface, so that it can be passed as a plain Record.
export type TooltipContentProps = {
  active: boolean;
  /** Empty when no series has a value here. */
  payload: TooltipEntry[];
  /** The value on the x axis. */
  label: string | number | undefined;
};

export interface TooltipProps {
  content: Template<TooltipContentProps>;
  /** Style of the hover marker, or false for none. */
  cursor?: false | { fill?: string; fillOpacity?: number; opacity?: number };
}

export interface LegendProps {
  content: () => ReactNode;
}

type Part<P> = (props: P) => null;

export const XAxis: Part<XAxisProps> = () => null;
export const YAxis: Part<YAxisProps> = () => null;
export const Line: Part<LineProps> = () => null;
export const Area: Part<AreaProps> = () => null;
export const Bar: Part<BarProps> = () => null;
export const Scatter: Part<ScatterProps> = () => null;
export const CartesianGrid: Part<CartesianGridProps> = () => null;
export const ReferenceLine: Part<ReferenceLineProps> = () => null;
export const ReferenceArea: Part<ReferenceAreaProps> = () => null;
export const Tooltip: Part<TooltipProps> = () => null;
export const Legend: Part<LegendProps> = () => null;

/** The elements among `children`, with fragments opened up. */
export function flatten(children: ReactNode): ReactElement[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return [];
    return child.type === Fragment ? flatten(child.props.children) : [child];
  });
}

export const isPart = <P>(element: ReactElement, part: Part<P>): element is ReactElement<P> => element.type === part;

/** The props of every `part` among `elements`. */
export const propsOf = <P>(elements: ReactElement[], part: Part<P>): P[] =>
  elements.filter((element) => isPart(element, part)).map((element) => element.props);
