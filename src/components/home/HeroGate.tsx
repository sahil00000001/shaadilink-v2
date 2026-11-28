'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Arrow } from '../Brand';
import { Split } from '../Text';
import { app } from '@/lib/site';
import type { GateName, GateScene, Quality } from '../three/gate-scene';

const DOORS: { name: GateName; label: string }[] = [
  { name: 'jugnu-parda', label: 'Firefly night' },
  { name: 'oud-darwaza', label: 'Oud and lanterns' },
  { name: 'sunehri-phatak', label: 'Golden lake' },
];

type Mode = 'poster' | 'loading' | '3d';

/** Decide how much of the experience this device should get. */
function capability(): Quality | 'off' {
  const mq = (q: string) => window.matchMedia(q).matches;
  if (mq('(prefers-reduced-motion: reduce)')) return 'off';
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return 'off';
  const mem = nav.deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency ?? 4;
  if (mem <= 2 || cores <= 2) return 'off';
  if (!('WebGL2RenderingContext' in window)) return 'off'; // real context probe happens at boot, off the load path
  if (mq('(max-width: 820px)') || mq('(pointer: coarse)') || mem <= 4 || cores <= 4) return 'low';
  return 'high';
}

const poster = (g: GateName, state: 'closed' | 'open') => ({
  avif: `/media/gates/${g}/poster-${state}-480.avif 480w, /media/gates/${g}/poster-${state}-800.avif 800w`,
  webp: `/media/gates/${g}/poster-${state}-480.webp 480w, /media/gates/${g}/poster-${state}-800.webp 800w`,
  src: `/media/gates/${g}/poster-${state}-800.webp`,
});

export default function HeroGate({ designCount }: { designCount: number }) {
  const hostRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<GateScene | null>(null);
  const [mode, setMode] = useState<Mode>('poster');
  const [door, setDoor] = useState<GateName>('jugnu-parda');
  const [busy, setBusy] = useState(false);

  // scroll → --p (CSS) and camera push-through (3D)
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let raf = 0;
    // phones: stop the camera at the open doorway (the painting beyond stays sharp and fills the
    // screen) instead of pushing through it, where it magnifies into a blur on a small screen
    const depth = window.matchMedia('(max-width: 600px)').matches ? 0.6 : 1;
    const update = () => {
      raf = 0;
      const r = host.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / span));
      host.style.setProperty('--p', p.toFixed(4));
      sceneRef.current?.setProgress(p * depth);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    onScroll(); // first measure on the next frame — never a forced layout during hydration
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, []);

  // load the 3D scene when it can't hurt the first render
  useEffect(() => {
    const level = capability();
    if (level === 'off') return;
    let cancelled = false;
    let io: IntersectionObserver | null = null;
    let ro: ResizeObserver | null = null;

    const boot = async () => {
      if (cancelled || sceneRef.current || !canvasRef.current || !stageRef.current || !stickyRef.current) return;
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return;
        probe.getExtension('WEBGL_lose_context')?.loseContext();
      } catch { return; }
      setMode('loading');
      try {
        const { createGateScene } = await import('../three/gate-scene');
        if (cancelled) return;
        const scene = await createGateScene({
          canvas: canvasRef.current,
          stage: stageRef.current,
          host: stickyRef.current,
          gate: 'jugnu-parda',
          quality: level,
          pocket: () => {
            const els = [...(hostRef.current?.querySelectorAll<HTMLElement>('.hero__title, .hero__lead, .hero__actions') ?? [])];
            if (!els.length) return null;
            const rs = els.map((e) => e.getBoundingClientRect());
            const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top));
            const r = Math.max(...rs.map((x) => x.right)), b = Math.max(...rs.map((x) => x.bottom));
            return new DOMRect(l, t, r - l, b - t);
          },
          onReady: () => setMode('3d'),
        });
        if (cancelled) { scene.dispose(); return; }
        sceneRef.current = scene;
        // the doorway opens a beat after the scene takes over from the poster
        window.setTimeout(() => scene.open(), 450);
        ro = new ResizeObserver(() => scene.layout());
        ro.observe(stickyRef.current!);
        io = new IntersectionObserver(([e]) => scene.setActive(e.isIntersecting && !document.hidden));
        io.observe(hostRef.current!);
      } catch {
        setMode('poster'); // any WebGL failure: the poster stays, nothing breaks
      }
    };

    const onVis = () => sceneRef.current?.setActive(!document.hidden);
    document.addEventListener('visibilitychange', onVis);

    const triggers = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'] as const;
    const onFirst = () => { triggers.forEach((t) => window.removeEventListener(t, onFirst)); boot(); };
    let idleId = 0;
    if (level === 'high') {
      const go = () => {
        const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
        idleId = w.requestIdleCallback ? w.requestIdleCallback(boot, { timeout: 2500 }) : window.setTimeout(boot, 1200);
      };
      if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
    } else {
      // phones & mid-range: wait for the guest's first touch so 3D never competes with first paint
      triggers.forEach((t) => window.addEventListener(t, onFirst, { passive: true, once: true }));
    }

    return () => {
      cancelled = true;
      triggers.forEach((t) => window.removeEventListener(t, onFirst));
      if (idleId) { (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(idleId); clearTimeout(idleId); }
      document.removeEventListener('visibilitychange', onVis);
      io?.disconnect();
      ro?.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  const choose = async (g: GateName) => {
    if (!sceneRef.current || busy || g === door) return;
    setBusy(true);
    setDoor(g);
    try { await sceneRef.current.setGate(g); } finally { setBusy(false); }
  };

  const p = poster('jugnu-parda', 'closed');
  return (
    <section ref={hostRef} className="hero night" data-mode={mode} aria-labelledby="hero-title">
      <div ref={stickyRef} className="hero__sticky">
        <div className="hero__bg" aria-hidden="true" />
        <div ref={stageRef} className="hero__stage">
          <picture className="hero__poster">
            <source type="image/avif" srcSet={p.avif} sizes="(max-width: 600px) 100vw, (max-width: 820px) 60vw, 30vw" />
            <img
              src={p.src}
              srcSet={p.webp}
              sizes="(max-width: 600px) 100vw, (max-width: 820px) 60vw, 30vw"
              width={941}
              height={1672}
              alt="A carved terracotta arch with lit diyas, its curtain-doors painted with a moonlit lotus lake — one of the openings guests see when they tap an invitation."
              fetchPriority="high"
              decoding="sync"
            />
          </picture>
          <span className="hero__foil" aria-hidden="true" />
        </div>
        <canvas ref={canvasRef} className="hero__canvas" aria-hidden="true" />

        <div className="hero__copy wrap">
          <p className="label hero__kicker">Invitations for Indian celebrations</p>
          <Split as="h1" id="hero-title" text="Invitations your guests *step into*" className="hero__title" />
          <p className="hero__lead rise" data-reveal="" style={{ ['--d' as string]: '380ms' }}>
            Painted designs that open like a doorway. Add your names and every function, send one link on WhatsApp, and watch the replies arrive.
          </p>
          <div className="cluster hero__actions rise" data-reveal="" style={{ ['--d' as string]: '480ms' }}>
            <a href={app.startFree} className="btn">Begin free <Arrow /></a>
            <Link href="/sample/chaand-kalayein/" className="btn btn--ghost">Open a live invitation</Link>
          </div>
          <div className="hero__doors" role="group" aria-label="Try another doorway" data-show={mode === '3d' || undefined}>
            <span className="label">Try another doorway</span>
            {DOORS.map((d) => (
              <button
                key={d.name}
                type="button"
                className="hero__door"
                aria-pressed={door === d.name}
                aria-label={d.label}
                disabled={mode !== '3d' || busy}
                onClick={() => choose(d.name)}
                onPointerEnter={() => sceneRef.current?.prefetch(d.name)}
                onFocus={() => sceneRef.current?.prefetch(d.name)}
                tabIndex={mode === '3d' ? 0 : -1}
              >
                {mode === '3d' ? <img src={`/media/gates/${d.name}/poster-closed-480.webp`} alt="" width={48} height={85} loading="lazy" /> : null}
              </button>
            ))}
          </div>
        </div>

        <div className="hero__foot wrap">
          <ul className="hero__facts" aria-label="At a glance">
            <li><b className="num">{designCount}</b> painted designs</li>
            <li><b className="num">200+</b> ways to open</li>
            <li><b className="num">6</b> card languages</li>
            <li>No app for guests</li>
          </ul>
          <span className="hero__cue" aria-hidden="true"><i />Step inside</span>
        </div>
      </div>
    </section>
  );
}
