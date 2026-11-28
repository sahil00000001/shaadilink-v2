'use client';

import { useEffect, useRef } from 'react';

/**
 * A small diya-flame cursor companion: a brass point that trails the pointer
 * and opens into a labelled ring over artwork ([data-cursor="Open"]).
 * Fine pointers only; disabled for reduced motion. One element, transforms only.
 */
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || still) return;
    let x = -100, y = -100, tx = -100, ty = -100, raf = 0, running = false;
    const label = el.querySelector('span')!;
    const tick = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.3) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const move = (e: PointerEvent) => {
      tx = e.clientX; ty = e.clientY;
      el.dataset.on = '1';
      const t = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-cursor], a, button');
      const mode = t?.dataset.cursor ? 'label' : t ? 'link' : '';
      el.dataset.mode = mode;
      if (t?.dataset.cursor && label.textContent !== t.dataset.cursor) label.textContent = t.dataset.cursor;
      if (!running) { running = true; raf = requestAnimationFrame(tick); }
    };
    const leave = () => { el.dataset.on = ''; };
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    return () => { window.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div ref={ref} className="cursor" aria-hidden="true">
      <span />
    </div>
  );
}
