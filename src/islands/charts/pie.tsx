import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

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

const EDGE = 5;
const OFFSET = 10;

function sliceIndex(target: EventTarget | null): number | null {
  const index = target instanceof SVGElement ? target.dataset['slice'] : undefined;
  return index === undefined ? null : Number(index);
}

/** Right of / below the point, or on its other side when that would overflow. */
function place(point: number, size: number, limit: number): number {
  return Math.max(point + OFFSET + size > limit - EDGE ? point - OFFSET - size : point + OFFSET, EDGE);
}

export function Donut({
  slices,
  height,
  innerRadius,
  outerRadius,
  startAngle = 0,
  clockwise = false,
  paddingAngle = 0,
  stroke = 'none',
  tooltip,
}: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);

  useEffect(() => {
    if (!boxRef.current) return;
    const observer = new ResizeObserver(([entry]) => entry && setWidth(Math.round(entry.contentRect.width)));
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, []);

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

  // The tooltip's own size decides which side it goes on. Measuring it before moving it also starts the
  // transition from the chart's corner.
  useLayoutEffect(() => {
    if (!tipRef.current || !anchor) return;
    const tip = tipRef.current.getBoundingClientRect();
    tipRef.current.style.transform = `translate(${place(anchor.x, tip.width, width)}px, ${place(anchor.y, tip.height, height)}px)`;
  });

  return (
    <div ref={boxRef} className="relative" style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          className="absolute top-0 left-0"
          onMouseOver={(e) => setHovered(sliceIndex(e.target))}
          onMouseLeave={() => setHovered(null)}
          onTouchMove={(e) => {
            const touch = e.touches[0];
            const target = touch ? document.elementFromPoint(touch.clientX, touch.clientY) : null;
            const index = e.currentTarget.contains(target) ? sliceIndex(target) : null;
            if (index !== null) setHovered(index);
          }}
        >
          {arcs.map(
            (arc, i) => arc && <path key={i} data-slice={i} d={arc.d} fill={slices[i]?.color} stroke={stroke} />,
          )}
        </svg>
      )}
      {tooltip && hovered !== null && anchor && (
        <div
          ref={tipRef}
          className="absolute top-0 left-0 pointer-events-none"
          style={{ transition: 'transform 400ms ease' }}
        >
          {tooltip(hovered)}
        </div>
      )}
    </div>
  );
}
