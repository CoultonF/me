import { useEffect, useState, type ReactNode } from 'react';
import { ResponsiveContainer } from './ResponsiveContainer';
import { TooltipBox } from './Tooltip';

interface Props {
  slices: { value: number; color: string }[];
  height: number;
  innerRadius: number;
  outerRadius: number;
  /** Degrees counterclockwise from 3 o'clock. */
  startAngle?: number;
  clockwise?: boolean;
  /** Gap between slices, in degrees. */
  paddingAngle?: number;
  stroke?: string;
  tooltip?: (index: number) => ReactNode;
}

/** How far the tooltip stays from the edges. */
const EDGE = 5;

function sliceIndex(target: EventTarget | null): number | null {
  const index = target instanceof SVGElement ? target.dataset['slice'] : undefined;
  return index === undefined ? null : Number(index);
}

export function Donut(props: Props) {
  return (
    <ResponsiveContainer width="100%" height={props.height}>
      <SizedDonut {...props} />
    </ResponsiveContainer>
  );
}

function SizedDonut({
  slices,
  width = 0,
  height,
  innerRadius,
  outerRadius,
  startAngle = 0,
  clockwise = false,
  paddingAngle = 0,
  stroke = 'none',
  tooltip,
}: Props & { width?: number }) {
  const [hovered, setHovered] = useState<number | null>(null);

  useEffect(() => {
    if (hovered === null) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setHovered(null);
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [hovered]);

  const polar = (radius: number, degrees: number) => ({
    x: width / 2 + radius * Math.cos((degrees * Math.PI) / 180),
    y: height / 2 - radius * Math.sin((degrees * Math.PI) / 180),
  });
  const point = (radius: number, degrees: number) => {
    const { x, y } = polar(radius, degrees);
    return `${x},${y}`;
  };

  const direction = clockwise ? -1 : 1;
  const gap = slices.length > 1 ? paddingAngle : 0;
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const available = 360 - gap * slices.filter((s) => s.value > 0).length;
  let angle = startAngle;
  const arcs = slices.map(({ value }) => {
    if (value <= 0) return null;
    const start = angle;
    const sweep = (value / total) * available;
    angle += direction * (sweep + gap);
    // A full circle would start and end on the same point and draw nothing.
    const end = start + direction * Math.min(sweep, 359.999);
    const large = sweep > 180 ? 1 : 0;
    const outer = `M${point(outerRadius, start)}A${outerRadius},${outerRadius},0,${large},${clockwise ? 1 : 0},${point(outerRadius, end)}`;
    const inner = `L${point(innerRadius, end)}A${innerRadius},${innerRadius},0,${large},${clockwise ? 0 : 1},${point(innerRadius, start)}Z`;
    return { d: outer + inner, middle: polar((innerRadius + outerRadius) / 2, start + (direction * sweep) / 2) };
  });

  const anchor = hovered === null ? undefined : arcs[hovered]?.middle;

  return (
    <div style={{ position: 'relative', width, height }}>
      <svg
        width={width}
        height={height}
        style={{ display: 'block' }}
        onMouseOver={(e) => setHovered(sliceIndex(e.target))}
        onMouseLeave={() => setHovered(null)}
        onTouchMove={(e) => {
          const touch = e.touches[0];
          const target = touch ? document.elementFromPoint(touch.clientX, touch.clientY) : null;
          const index = e.currentTarget.contains(target) ? sliceIndex(target) : null;
          if (index !== null) setHovered(index);
        }}
      >
        {arcs.map((arc, i) => arc && <path key={i} data-slice={i} d={arc.d} fill={slices[i]?.color} stroke={stroke} />)}
      </svg>
      {tooltip && (
        <TooltipBox at={anchor ?? null} plot={{ top: EDGE, left: EDGE, right: width - EDGE, bottom: height - EDGE }}>
          {hovered !== null && tooltip(hovered)}
        </TooltipBox>
      )}
    </div>
  );
}
