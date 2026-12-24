import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * False in the built HTML and in the first render over it, true from then on. Pages are built once per deploy, so
 * anything read from the clock, the time zone, the locale or the URL has to wait for this or hydration fails.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
