'use client';

import { useRef, type ReactNode } from 'react';

/** Card turns toward the pointer like a print held in the hand. Fine pointers only; transforms only. */
export default function Tilt({ children, max = 7 }: { children: ReactNode; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.transform = `perspective(1100px) rotateY(${x * max}deg) rotateX(${-y * max}deg)`;
      el.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
      el.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
    });
  };
  const reset = () => { cancelAnimationFrame(raf.current); if (ref.current) ref.current.style.transform = ''; };
  return (
    <div ref={ref} className="tilt" onPointerMove={onMove} onPointerLeave={reset}>
      {children}
      <span className="tilt__glare" aria-hidden="true" />
    </div>
  );
}
