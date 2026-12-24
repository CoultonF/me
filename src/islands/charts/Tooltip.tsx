import { useLayoutEffect, useRef } from 'react';
import type { TooltipContentProps, TooltipProps } from './components';
import { fillTemplate } from './draw';
import type { Plot, Target } from './layout';

/** Space between the pointer and the tooltip. */
const OFFSET = 10;

/** Places the box after `at`, or before it when it would run past the end of the plot area. */
function place(at: number, size: number, start: number, end: number): number {
  return at + OFFSET + size > end ? Math.max(at - size - OFFSET, start) : at + OFFSET;
}

interface TooltipBoxProps {
  content: TooltipProps['content'];
  /** What to show, or null to hide the tooltip. */
  target: Target | null;
  /** Vertical position of the pointer. */
  y: number;
  plot: Plot;
}

export function TooltipBox({ content, target, y, plot }: TooltipBoxProps) {
  const box = useRef<HTMLDivElement>(null);
  const isShown = target !== null && target.payload.length > 0;

  // The side depends on the size of the content, so this has to wait until the content is in the page.
  useLayoutEffect(() => {
    if (!box.current) return;
    if (!isShown) {
      box.current.style.transform = '';
      return;
    }
    const { width, height } = box.current.getBoundingClientRect();
    const left = place(target.x, width, plot.left, plot.right);
    const top = place(y, height, plot.top, plot.bottom);
    box.current.style.transform = `translate(${left}px, ${top}px)`;
  });

  const props: TooltipContentProps | null = isShown
    ? { active: true, payload: target.payload, label: target.label }
    : null;
  return (
    <div
      ref={box}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        visibility: isShown ? 'visible' : 'hidden',
        transition: isShown ? 'transform 400ms ease' : undefined,
      }}
    >
      {props && fillTemplate(content, props)}
    </div>
  );
}
