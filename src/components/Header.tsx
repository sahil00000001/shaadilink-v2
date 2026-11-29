'use client';

import Link from '@/components/IntentLink';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Arrow, Wordmark } from './Brand';
import { app } from '@/lib/site';
import { OCCASION_GROUPS, occasionName, KIND_META } from '@/lib/taxonomy';

const PRIMARY = [
  { href: '/designs/', label: 'Designs' },
  { href: '/invitations/', label: 'Occasions' },
  { href: '/pricing/', label: 'Pricing' },
];
const INDEX = [
  { href: '/designs/', label: 'All designs', note: 'Painted scenes, stories and 3D cards' },
  { href: '/invitations/wedding/', label: 'Wedding', note: 'Every function, one link' },
  { href: '/invitations/', label: 'Occasions', note: 'Forty celebrations, from roka to retirement' },
  { href: '/pricing/', label: 'Pricing', note: 'One price per invitation' },
  { href: '/offers/', label: 'Offers', note: 'Codes for your first invitation' },
  { href: '/blog/', label: 'Journal', note: 'Wording, etiquette and timing' },
  { href: '/contact/', label: 'Contact', note: 'A person will reply' },
];

/** Pages whose first screen is a night surface get a light-on-dark header. */
const NIGHT_HERO = (p: string) => p === '/' || p.startsWith('/sample');

export default function Header() {
  const pathname = usePathname() || '/';
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'top' | 'solid' | 'hidden'>('top');
  const lastY = useRef(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // solid after the first screen, hide while scrolling down, show on the way up
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        const goingDown = y > lastY.current && y > 240;
        setState(y < 24 ? 'top' : goingDown ? 'hidden' : 'solid');
        lastY.current = y;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  // close the index on navigation; read whether this page opens on a night surface
  const [nightTop, setNightTop] = useState(NIGHT_HERO(pathname));
  useEffect(() => {
    setOpen(false);
    const first = document.querySelector('main section, main > div > section');
    setNightTop(NIGHT_HERO(pathname) || !!first?.classList.contains('night'));
  }, [pathname]);

  // modal behaviour: lock scroll, trap focus, Esc closes
  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const first = menuRef.current?.querySelector<HTMLElement>('a, button');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); triggerRef.current?.focus(); }
      if (e.key === 'Tab' && menuRef.current) {
        // the cycle includes the Close button, which lives in the header bar outside the panel
        const f = [triggerRef.current, ...menuRef.current.querySelectorAll<HTMLElement>('a, button')].filter(Boolean) as HTMLElement[];
        const i = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (i === f.length - 1 || i === -1)) { e.preventDefault(); f[0].focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      // closing by choosing a link (or the route changing) would otherwise drop focus on <body>
      const a = document.activeElement;
      if (!a || a === document.body || menuRef.current?.contains(a)) triggerRef.current?.focus({ preventScroll: true });
    };
  }, [open]);

  // the guest view of an invitation carries its own minimal bar
  if (pathname.startsWith('/sample')) return null;

  const tone = nightTop && state === 'top' && !open ? 'night' : '';
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href.replace(/\/$/, '')));

  return (
    <>
      <header className={`site-header ${tone} is-${open ? 'solid' : state}`} data-open={open || undefined}>
        <div className="site-header__inner wrap">
          <div className="site-header__left">
            <button
              ref={triggerRef}
              type="button"
              className="menu-trigger"
              aria-expanded={open}
              aria-controls="site-index"
              aria-label={open ? 'Close the site index' : 'Open the site index'}
              onClick={() => setOpen((v) => !v)}
            >
              <span className="menu-trigger__icon" aria-hidden="true"><i /><i /></span>
              <span>{open ? 'Close' : 'Index'}</span>
            </button>
            <nav aria-label="Primary" className="site-header__nav">
              {PRIMARY.map((l) => (
                <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? 'page' : undefined}>{l.label}</Link>
              ))}
            </nav>
          </div>
          <Link href="/" className="site-header__brand" aria-label="ShaadiLink home">
            <Wordmark />
          </Link>
          <div className="site-header__right">
            <a href={app.signIn} className="site-header__signin">Sign in</a>
            <a href={app.startFree} className="btn btn--small">
              Begin free <Arrow />
            </a>
          </div>
        </div>
      </header>

      <div
        id="site-index"
        ref={menuRef}
        className="site-index night grain"
        data-open={open || undefined}
        role="dialog"
        aria-modal="true"
        aria-label="Site index"
        hidden={!open}
      >
        <div className="site-index__inner wrap">
          <nav aria-label="Index" className="site-index__primary">
            <ol>
              {INDEX.map((l, i) => (
                <li key={l.href} style={{ ['--i' as string]: i }}>
                  <Link href={l.href} onClick={() => setOpen(false)}>
                    <span className="site-index__num num">{String(i + 1).padStart(2, '0')}</span>
                    <span className="site-index__label">{l.label}</span>
                    <span className="site-index__note">{l.note}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          <div className="site-index__secondary">
            <div>
              <p className="label">The wedding</p>
              <ul>
                {OCCASION_GROUPS[0].slugs.map((s) => (
                  <li key={s}><Link href={`/invitations/${s}/`} onClick={() => setOpen(false)}>{occasionName(s)}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="label">By tradition</p>
              <ul>
                {Object.entries(KIND_META).map(([slug, k]) => (
                  <li key={slug}>
                    <Link href={`/invitations/wedding/${slug}/`} onClick={() => setOpen(false)}>
                      <span className="native" lang="und">{k.native}</span> <span className="muted">{k.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="site-index__cta">
              <p className="label">Ready when you are</p>
              <a href={app.startFree} className="btn">Begin your invitation <Arrow /></a>
              <a href={app.signIn} className="link">Sign in to your invitations <Arrow /></a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
