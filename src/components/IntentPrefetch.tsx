'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Prefetch an IntentLink's route on touch, hover or focus — once per route. */
export default function IntentPrefetch() {
  const router = useRouter();
  useEffect(() => {
    const done = new Set<string>();
    const go = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.('a[data-intent]') as HTMLAnchorElement | null;
      if (!a || a.origin !== window.location.origin) return;
      const href = a.pathname + a.search;
      if (done.has(href)) return;
      done.add(href);
      router.prefetch(href);
    };
    const opts = { passive: true, capture: true } as const;
    const events = ['touchstart', 'mouseover', 'focusin'] as const;
    events.forEach((t) => document.addEventListener(t, go, opts));
    return () => events.forEach((t) => document.removeEventListener(t, go, opts));
  }, [router]);
  return null;
}
