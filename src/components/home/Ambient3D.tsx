'use client';

import { useEffect } from 'react';

/**
 * Wakes the home page's twenty ambient 3D scenes (see three/ambient.ts) on the visitor's first
 * scroll, touch, key or mouse move — never during load, so it costs the first paint nothing.
 * Skipped entirely for reduced motion, data saver, and phones with little memory or few cores;
 * the placeholders are decorative and empty without it.
 */
export default function Ambient3D() {
  useEffect(() => {
    const mq = (q: string) => window.matchMedia(q).matches;
    if (mq('(prefers-reduced-motion: reduce)')) return;
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) return;
    const mem = nav.deviceMemory ?? 4, cores = navigator.hardwareConcurrency ?? 4;
    if (mem <= 2 || cores <= 2 || !('WebGL2RenderingContext' in window)) return;
    const hi = !(mq('(max-width: 820px)') || mq('(pointer: coarse)') || mem <= 4 || cores <= 4);

    let stop: (() => void) | undefined;
    let cancelled = false;
    const triggers = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown', 'pointermove'] as const;
    const go = () => {
      triggers.forEach((t) => window.removeEventListener(t, go));
      import('../three/ambient')
        .then(({ startAmbient }) => {
          if (cancelled) return;
          stop = startAmbient([...document.querySelectorAll<HTMLElement>('[data-v3d]')], { hi });
        })
        .catch(() => { /* decorative: the page is complete without it */ });
    };
    if (window.scrollY > 40) go();
    else triggers.forEach((t) => window.addEventListener(t, go, { passive: true, once: true }));
    return () => { cancelled = true; triggers.forEach((t) => window.removeEventListener(t, go)); stop?.(); };
  }, []);
  return null;
}

