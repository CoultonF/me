/** Draws a finished layout. Everything here stays the same while the pointer moves. */

import { cloneElement, createElement, isValidElement } from 'react';
import type { ReactNode } from 'react';
import type { ScatterPoint, Template } from './components';
import { areaPath, barPath, linePath } from './curves';
import type { DrawnPart, DrawnXAxis, DrawnYAxis, Layout } from './layout';

const LABEL_DISTANCE = 8;
/** Radius of the default scatter point: a circle with an area of 64. */
const POINT_RADIUS = Math.sqrt(64 / Math.PI);
const SQUARE_CORNERS = [0, 0, 0, 0] as const;

export function fillTemplate<P extends object>(template: Template<P>, props: P): ReactNode {
  return isValidElement<Partial<P>>(template) ? cloneElement(template, props) : createElement(template, props);
}

function drawGrid(part: DrawnPart, { plot }: Layout): ReactNode {
  if (part.kind !== 'grid') return null;
  return (
    <g fill="none" {...part.props}>
      {part.rows.map((y) => (
        <line key={`row-${y}`} x1={plot.left} x2={plot.right} y1={y} y2={y} />
      ))}
      {part.columns.map((x) => (
        <line key={`column-${x}`} x1={x} x2={x} y1={plot.top} y2={plot.bottom} />
      ))}
    </g>
  );
}

function drawSurface(part: DrawnPart): ReactNode {
  if (part.kind === 'referenceArea') {
    const { fill, fillOpacity = 0.5 } = part.props;
    return part.rect.width > 0 && part.rect.height > 0 ? (
      <rect {...part.rect} fill={fill} fillOpacity={fillOpacity} />
    ) : null;
  }
  if (part.kind !== 'area') return null;
  const { type = 'linear', fill, fillOpacity = 0.6, stroke, strokeWidth = 1 } = part.props;
  return part.runs.map(({ top, base, isRange }, i) => (
    <g key={i}>
      <path d={areaPath(top, base, type)} fill={fill} fillOpacity={fillOpacity} />
      <path
        d={linePath(top, type) + (isRange ? linePath(base, type) : '')}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
      />
    </g>
  ));
}

function drawBars(part: DrawnPart): ReactNode {
  if (part.kind !== 'bar') return null;
  const { fill, fillOpacity, opacity, radius = SQUARE_CORNERS } = part.props;
  return (
    <g fill={fill} fillOpacity={fillOpacity}>
      {part.bars.map(({ x, y, width, height }) => (
        <path key={x} d={barPath(x, y, width, height, radius)} opacity={opacity} />
      ))}
    </g>
  );
}

function drawLine(part: DrawnPart): ReactNode {
  if (part.kind === 'referenceLine') {
    const { stroke, strokeWidth = 1, strokeDasharray, strokeOpacity } = part.props;
    return (
      <line
        x1={part.from.x}
        y1={part.from.y}
        x2={part.to.x}
        y2={part.to.y}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={strokeDasharray}
        strokeOpacity={strokeOpacity}
      />
    );
  }
  if (part.kind !== 'line') return null;
  const { type = 'linear', stroke, strokeWidth = 1, strokeDasharray } = part.props;
  return (
    <path
      d={part.runs.map((run) => linePath(run, type)).join('')}
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeDasharray={strokeDasharray}
    />
  );
}

function drawScatterPoint(
  point: ScatterPoint,
  { shape, fill, fillOpacity }: { shape?: Template<ScatterPoint> } & Fill,
) {
  if (shape) return fillTemplate(shape, point);
  return <circle cx={point.cx} cy={point.cy} r={POINT_RADIUS} fill={fill} fillOpacity={fillOpacity} />;
}

interface Fill {
  fill?: string;
  fillOpacity?: number;
}

function drawPoints(part: DrawnPart): ReactNode {
  if (part.kind === 'scatter') {
    // `Chart` finds the point under the pointer by its data-point attribute.
    return part.points.map((point, i) => (
      <g key={i} data-point>
        {drawScatterPoint(point, part.props)}
      </g>
    ));
  }
  if (part.kind !== 'line' && part.kind !== 'area') return null;
  const { stroke, strokeWidth = 1 } = part.props;
  const dot = part.kind === 'area' ? { r: 3, fill: part.props.fill } : part.props.dot || { r: 3, fill: '#fff' };
  return part.dots.map(({ x, y }, i) => (
    <circle
      key={i}
      cx={x}
      cy={y}
      r={dot.r}
      fill={dot.fill}
      fillOpacity={part.kind === 'area' ? (part.props.fillOpacity ?? 0.6) : undefined}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeDasharray={part.kind === 'line' ? part.props.strokeDasharray : undefined}
    />
  ));
}

function drawAxisLines({ plot, xAxis, yAxes }: Layout): ReactNode {
  return (
    <>
      {xAxis.props.axisLine && (
        <line x1={plot.left} x2={plot.right} y1={plot.bottom} y2={plot.bottom} stroke={xAxis.props.axisLine.stroke} />
      )}
      {yAxes.map(
        ({ props, edge }, i) =>
          props.axisLine && (
            <line key={i} x1={edge} x2={edge} y1={plot.top} y2={plot.bottom} stroke={props.axisLine.stroke} />
          ),
      )}
    </>
  );
}

function drawXLabels({ props, labels }: DrawnXAxis, bottom: number): ReactNode {
  return (
    <g {...props.tick} textAnchor="middle">
      {labels.map(({ at, textAt, text }) => (
        <text key={at} x={textAt} y={bottom + LABEL_DISTANCE} dy="0.71em">
          {text}
        </text>
      ))}
    </g>
  );
}

function drawYLabels({ props, edge, labels }: DrawnYAxis, i: number): ReactNode {
  const isRight = props.orientation === 'right';
  const x = edge + (isRight ? LABEL_DISTANCE : -LABEL_DISTANCE);
  return (
    <g key={i} {...props.tick} textAnchor={isRight ? 'start' : 'end'}>
      {labels.map(({ at, textAt, lines }) => (
        <text key={at} x={x} y={textAt}>
          {lines.map((line, row) => (
            <tspan key={row} x={x} dy={row === 0 ? `${0.355 - (lines.length - 1) / 2}em` : '1em'}>
              {line}
            </tspan>
          ))}
        </text>
      ))}
    </g>
  );
}

/** The layers of a chart from back to front. The hover marks go in between. */
export function drawLayers(layout: Layout) {
  const { plot, parts, xAxis, yAxes } = layout;
  const layer = (draw: (part: DrawnPart, layout: Layout) => ReactNode) =>
    parts.map((part, i) => <g key={i}>{draw(part, layout)}</g>);
  return {
    surfaces: (
      <g>
        {layer(drawGrid)}
        {layer(drawSurface)}
      </g>
    ),
    marks: (
      <g>
        {layer(drawBars)}
        {layer(drawLine)}
        {drawAxisLines(layout)}
        {layer(drawPoints)}
      </g>
    ),
    labels: (
      <g>
        {drawXLabels(xAxis, plot.bottom)}
        {yAxes.map(drawYLabels)}
      </g>
    ),
  };
}
