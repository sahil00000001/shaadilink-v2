'use client';

import { useEffect } from 'react';

/**
 * Scroll storytelling for the home page (GSAP + ScrollTrigger, loaded on
 * demand). Every effect here is an enhancement: the markup reads correctly
 * with no JavaScript, and `gsap.matchMedia` reverts everything for reduced
 * motion and on unmount (no leaked triggers, tweens or listeners).
 *
 *  - manifesto: words brighten as you read (scrubbed)
 *  - toran garland: the line draws itself across the threshold
 *  - openings: the row of doorways is pinned and travels sideways; each pair
 *    of doors opens as it reaches the centre
 *  - album: "how it works" pages turn like an album as you scroll
 *  - collection: three columns drift at different depths
 */
export default function HomeMotion() {
  useEffect(() => {
    let revert: (() => void) | undefined;
    let cancelled = false;

    // Everything here drives sections below the fold, so it initialises on the
    // visitor's first scroll/touch/key — never during load, where it would
    // compete with the first paint and hydration on a mid-range phone.
    const triggers = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    const start = () => { triggers.forEach((t) => window.removeEventListener(t, start)); void init(); };
    if (window.scrollY > 40) start();
    else triggers.forEach((t) => window.addEventListener(t, start, { passive: true, once: true }));

    async function init() {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      // Pinning inserts thousands of pixels of scroll space above everything after the pins. When
      // the visitor is already further down (a /#faq link, back-navigation restoring the scroll),
      // keep what they are looking at in place instead of letting it jump a few sections away.
      const hash = window.location.hash.slice(1);
      const target = hash ? document.getElementById(decodeURIComponent(hash)) : null;
      const near = target && Math.abs(target.getBoundingClientRect().top) < window.innerHeight ? target : null;
      const anchor = near ||
        (window.scrollY > window.innerHeight ? document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 3)?.closest('section') : null);
      const before = anchor ? anchor.getBoundingClientRect().top : 0;
      // sections above the pins skipped layout until now (home.css): give them their true heights first
      document.documentElement.classList.add('cv-off');
      const mm = gsap.matchMedia();

      mm.add({ motion: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 900px)' }, (ctx) => {
        const { motion, wide } = ctx.conditions as { motion: boolean; wide: boolean };
        if (!motion) return;

        /* manifesto — read-along brightening */
        const words = gsap.utils.toArray<HTMLElement>('.manifesto__text .mw');
        if (words.length) {
          gsap.fromTo(words, { opacity: 0.14 }, {
            opacity: 1, ease: 'none', stagger: 0.08,
            scrollTrigger: { trigger: '.manifesto__text', start: 'top 78%', end: 'bottom 42%', scrub: 0.4 },
          });
        }

        /* toran garland — stroke draws in, leaves drop in sequence */
        const swag = document.querySelector<SVGPathElement>('.garland__swag');
        if (swag) {
          const len = swag.getTotalLength();
          gsap.fromTo(swag, { strokeDasharray: len, strokeDashoffset: len }, {
            strokeDashoffset: 0, ease: 'none',
            scrollTrigger: { trigger: '.garland', start: 'top 85%', end: 'top 35%', scrub: 0.6 },
          });
          gsap.from('.garland__leaf', {
            yPercent: -60, opacity: 0, transformOrigin: '50% 0%', stagger: 0.04, ease: 'back.out(2)', duration: 0.9,
            scrollTrigger: { trigger: '.garland', start: 'top 60%' },
          });
        }

        /* openings — pinned sideways travel with doors opening on cue (phones too:
           vertical swipes drive the row sideways, each door swings open mid-screen) */
        const openings = document.querySelector<HTMLElement>('.openings');
        const track = document.querySelector<HTMLElement>('.openings__track');
        if (openings && track) {
          openings.classList.add('is-pinned');
          const distance = () => Math.max(0, track.scrollWidth - track.clientWidth);
          const tl = gsap.timeline({
            scrollTrigger: { trigger: openings, start: 'top top', end: () => `+=${distance() * (wide ? 1 : 0.85) + window.innerHeight * 0.35}`, pin: true, anticipatePin: 1, scrub: wide ? 0.7 : 0.5, invalidateOnRefresh: true },
          });
          tl.to(track, { x: () => -distance(), ease: 'none' });
          gsap.utils.toArray<HTMLElement>('.dw').forEach((dw) => {
            gsap.fromTo(dw, { '--open': 0 }, {
              '--open': 1, ease: 'power2.inOut',
              scrollTrigger: { trigger: dw, containerAnimation: tl, start: wide ? 'left 78%' : 'left 85%', end: wide ? 'left 38%' : 'left 30%', scrub: true },
            });
          });
          return () => openings.classList.remove('is-pinned');
        }
      });

      /* album — pages turn (all widths; it reads fine on a phone) */
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const album = document.querySelector<HTMLElement>('.album');
        const pages = gsap.utils.toArray<HTMLElement>('.album .page');
        if (!album || pages.length < 2) return;
        album.classList.add('is-turning');
        const dots = album.querySelectorAll('.album__dots li');
        const n = pages.length;
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: '.album__stage', start: 'top top', end: () => `+=${window.innerHeight * (n - 0.4)}`, pin: true, scrub: 0.8, invalidateOnRefresh: true,
            onUpdate: (self) => {
              const idx = Math.min(n - 1, Math.floor(self.progress * (n - 1) + 0.5));
              dots.forEach((d, j) => d.toggleAttribute('data-on', j === idx));
            },
          },
        });
        pages.slice(0, -1).forEach((pg, i) => {
          tl.to(pg, { rotateY: -168, ease: 'power2.inOut', duration: 1 }, i);
          tl.to(pg.querySelector('.page__shade'), { opacity: 0.55, ease: 'power1.in', duration: 0.5 }, i);
          tl.set(pg, { zIndex: i }, i + 0.5);
        });
        return () => album.classList.remove('is-turning');
      });

      /* collection — gentle depth drift on three columns */
      mm.add('(prefers-reduced-motion: no-preference) and (min-width: 900px)', () => {
        gsap.utils.toArray<HTMLElement>('[data-drift]').forEach((col) => {
          const s = Number(col.dataset.drift || 0);
          gsap.fromTo(col, { yPercent: s * 6 }, { yPercent: -s * 6, ease: 'none', scrollTrigger: { trigger: col.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
        });
      });

      if (anchor) {
        ScrollTrigger.refresh();
        const shift = anchor.getBoundingClientRect().top - before;
        if (Math.abs(shift) > 2) window.scrollTo({ top: window.scrollY + shift, behavior: 'instant' });
      }

      // fonts and lazy images change layout: refresh measurements once settled
      document.fonts?.ready.then(() => ScrollTrigger.refresh());
      window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

      revert = () => mm.revert();
    }

    return () => { cancelled = true; triggers.forEach((t) => window.removeEventListener(t, start)); revert?.(); document.documentElement.classList.remove('cv-off'); };
  }, []);

  return null;
}
