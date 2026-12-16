import { useSyncExternalStore } from 'react';

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const usePrefersReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');

/** Split view (list + map side by side) only when both panes are genuinely usable. */
export const SPLIT_VIEW_QUERY = '(min-width: 1024px) and (min-height: 560px)';
export const useSplitView = () => useMediaQuery(SPLIT_VIEW_QUERY);
