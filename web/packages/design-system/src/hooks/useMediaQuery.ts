import { useEffect, useState } from 'react';

/**
 * Subscribes to a CSS media query in an SSR-safe manner.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}

/**
 * Returns true when viewport width matches the desktop breakpoint (>= 768px).
 */
export function useIsDesktop(): boolean {
  return useMediaQuery('(min-width: 768px)');
}
