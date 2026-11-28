'use client';

import { useEffect } from 'react';

/**
 * Route transition. The first load never animates (it would only delay LCP);
 * every client-side navigation after that rises in from the dark.
 * The flag flips only in the browser, after the first mount, so static
 * pre-rendering of many pages in one process never leaks it into HTML.
 */
let navigated = false;

export default function Template({ children }: { children: React.ReactNode }) {
  const animate = typeof window !== 'undefined' && navigated;
  useEffect(() => { navigated = true; }, []);
  return <div className={animate ? 'page-enter' : undefined}>{children}</div>;
}
