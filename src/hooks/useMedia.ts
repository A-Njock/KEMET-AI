import { useCallback, useSyncExternalStore } from 'react';

/** Phones and tablets: a narrow screen, or one used with the finger. */
export const TOUCH = '(max-width: 1023px), (pointer: coarse)';

/** Follows a media query, also when the screen turns or the window changes size. */
export function useMedia(query: string): boolean {
  const subscribe = useCallback((changed: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener('change', changed);
    return () => media.removeEventListener('change', changed);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}
