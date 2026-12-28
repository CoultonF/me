export interface Loop {
  wake(): void;
  stop(): void;
}

/** Long gaps count as this many seconds, so nothing leaps after a hitch. */
const LONGEST_STEP = 0.1;

/**
 * An animation loop that sleeps. `draw` gets the seconds since the last frame and returns true while something still
 * moves. It also sleeps while the tab is hidden or `isShown` says no.
 */
export function createLoop(draw: (seconds: number, now: number) => boolean, isShown = () => true): Loop {
  let request = 0;
  let last = 0;

  function frame(now: number) {
    request = 0;
    if (document.hidden || !isShown()) {
      last = 0;
      return;
    }
    const seconds = last ? Math.min(LONGEST_STEP, (now - last) / 1000) : 1 / 60;
    last = now;
    if (draw(seconds, now)) request = requestAnimationFrame(frame);
    else last = 0;
  }

  const wake = () => {
    if (!request) request = requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) wake();
  });
  return {
    wake,
    stop() {
      cancelAnimationFrame(request);
      request = 0;
      last = 0;
    },
  };
}
