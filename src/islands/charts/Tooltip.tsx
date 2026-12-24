import { useEffect, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { Point } from './curves';
import type { Plot } from './layout';

/** Space between the pointer and the tooltip. */
const OFFSET = 10;

/** Places the box after `at`, or before it when it would run past the end of the plot area. */
function place(at: number, size: number, start: number, end: number): number {
  return at + OFFSET + size > end ? Math.max(at - size - OFFSET, start) : at + OFFSET;
}

interface TooltipBoxProps {
  /** The point to show the tooltip next to, or null to hide it. */
  at: Point | null;
  /** The area the tooltip stays in. */
  plot: Plot;
  /** Called when Escape is pressed anywhere on the page while the tooltip shows. */
  onDismiss: () => void;
  children: ReactNode;
}

export function TooltipBox({ at, plot, onDismiss, children }: TooltipBoxProps) {
  const box = useRef<HTMLDivElement>(null);
  const isShown = at !== null;

  useEffect(() => {
    if (!isShown) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismiss();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isShown, onDismiss]);

  // The side depends on the size of the content, so this has to wait until the content is in the page.
  useLayoutEffect(() => {
    if (!box.current) return;
    if (!at) {
      box.current.style.transform = '';
      return;
    }
    const { width, height } = box.current.getBoundingClientRect();
    const left = place(at.x, width, plot.left, plot.right);
    const top = place(at.y, height, plot.top, plot.bottom);
    box.current.style.transform = `translate(${left}px, ${top}px)`;
  });

  return (
    <div
      ref={box}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        visibility: at ? 'visible' : 'hidden',
        transition: at ? 'transform 400ms ease' : undefined,
      }}
    >
      {at && children}
    </div>
  );
}
