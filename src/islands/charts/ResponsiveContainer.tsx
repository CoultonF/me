import { cloneElement, useLayoutEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';

interface Props {
  width: '100%';
  /** In pixels, or '100%' to fill a parent that has a height. */
  height: number | '100%';
  children: ReactElement<{ width?: number; height?: number }>;
}

/** Gives a chart its size, and keeps it up to date. Renders the chart in the browser only. */
export function ResponsiveContainer({ width, height, children }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const next = { width: Math.round(rect.width), height: Math.round(rect.height) };
      setSize((last) => (last.width === next.width && last.height === next.height ? last : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={container} style={{ width, height, minWidth: 0 }}>
      {/* Takes up no space, so that the chart cannot keep its container from shrinking. */}
      <div style={{ width: 0, height: 0, overflow: 'visible' }}>
        {size.width > 0 && size.height > 0 && cloneElement(children, size)}
      </div>
    </div>
  );
}
