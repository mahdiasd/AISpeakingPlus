import { useEffect, useState } from 'react';

/** Reads `document.documentElement[data-theme]` (defaulting to dark). */
function readIsDark(): boolean {
  if (typeof document === 'undefined') return true;
  return document.documentElement.getAttribute('data-theme') !== 'light';
}

/**
 * Tracks the active theme by observing the `data-theme` attribute on the document root.
 * Keeps chat surfaces in sync with the app-level theme switch without prop drilling.
 */
export function useIsDarkTheme(): boolean {
  const [isDark, setIsDark] = useState(readIsDark);

  useEffect(() => {
    const observer = new MutationObserver(() => setIsDark(readIsDark()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    setIsDark(readIsDark());
    return () => observer.disconnect();
  }, []);

  return isDark;
}
