import type { Metadata, Viewport } from 'next';
import { preload } from 'react-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Cursor from '@/components/Cursor';
import IntentPrefetch from '@/components/IntentPrefetch';
import { SITE } from '@/lib/site';
import '@/styles/fonts.css';
import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/chrome.css';
import '@/styles/components.css';
import '@/styles/home.css';
import '@/styles/pages.css';
import '@/styles/motion.css';

/** Critical fonts, preloaded so the first layout already has them (no swap relayout). The italic is
    preloaded only by pages whose first heading uses it (see `preloadItalic`). */
const PRELOAD = ['/fonts/instrument-serif-latin.woff2', '/fonts/manrope-latin.woff2'];

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} · ${SITE.tagline}`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: SITE.credits.creativeDirection }],
  creator: SITE.credits.creativeDirection,
  keywords: ['digital wedding invitation', 'online invitation India', 'WhatsApp invitation', 'RSVP', '3D invitation', 'e-invite'],
  icons: { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/icon-192.png', sizes: '192x192', type: 'image/png' }], apple: '/apple-icon.png' },
  manifest: '/manifest.webmanifest',
  openGraph: { type: 'website', siteName: SITE.name, locale: SITE.locale, images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'ShaadiLink — wedding invitations, beautifully linked' }] },
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#12100d',
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
};

/**
 * Reveal engine — inline, framework-free, runs before hydration.
 * Adds `.js` to <html> (so hidden-until-revealed styles only apply when JS
 * runs) and flips `.is-in` on any [data-reveal] element entering the viewport.
 */
const REVEAL = `(function(){var d=document.documentElement;d.classList.add('js');
if(!('IntersectionObserver' in window)){d.classList.remove('js');return;}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px',threshold:0.12});
function scan(r){(r.querySelectorAll?r:document).querySelectorAll('[data-reveal]:not(.is-in)').forEach(function(el){io.observe(el);});}
scan(document);
var lio=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.querySelectorAll('img[data-src]').forEach(function(i){i.src=i.getAttribute('data-src');i.removeAttribute('data-src');});lio.unobserve(e.target);}});},{rootMargin:'150% 0px'});
/* below-the-fold art waits for the first scroll/touch: nobody reaches it without one, and it must
   never compete with the first paint (on phones it sits within a screen or two of the hero) */
var LZ=['scroll','wheel','touchstart','pointerdown','keydown'];
var lazyOn=false;
var lazyGo=function(){lazyOn=true;LZ.forEach(function(t){removeEventListener(t,lazyGo);});document.querySelectorAll('[data-lazy]').forEach(function(el){lio.observe(el);});};
if(scrollY>40)lazyGo();else LZ.forEach(function(t){addEventListener(t,lazyGo,{passive:true});});
new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1){if(n.hasAttribute&&n.hasAttribute('data-reveal'))io.observe(n);scan(n);
if(lazyOn){if(n.hasAttribute('data-lazy'))lio.observe(n);n.querySelectorAll('[data-lazy]').forEach(function(el){lio.observe(el);});}}});});}).observe(document.body,{childList:true,subtree:true});
var fm=matchMedia('(max-width: 640px)');
var fold=function(){document.querySelectorAll('.fcol').forEach(function(d){if(fm.matches)d.removeAttribute('open');else d.setAttribute('open','');});};
if(fm.matches)fold();if(fm.addEventListener)fm.addEventListener('change',fold);
addEventListener('click',function(e){if(!fm.matches&&e.target.closest&&e.target.closest('.fcol>summary'))e.preventDefault();});
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
var fx=document.createElement('div');fx.className='tapfx';fx.setAttribute('aria-hidden','true');document.body.appendChild(fx);
var C=['#e8a33d','#b81e3c','#e2c688','#faf4e8','#e0566c','#c9a35f'];
var gone=function(){this.remove();};
addEventListener('pointerdown',function(e){if(fx.childElementCount>60||e.button>0)return;
var x=e.clientX,y=e.clientY,ring=document.createElement('b');ring.style.cssText='left:'+x+'px;top:'+y+'px';ring.onanimationend=gone;fx.appendChild(ring);
for(var i=0;i<10;i++){var s=document.createElement('i'),a=i/10*6.2832+Math.random()*0.6,r=34+Math.random()*52;
s.style.cssText='left:'+x+'px;top:'+y+'px;background:'+C[i%6]+';--x:'+(Math.cos(a)*r).toFixed(1)+'px;--y:'+(Math.sin(a)*r-22).toFixed(1)+'px;--r:'+((Math.random()*540-270)|0)+'deg';
s.onanimationend=gone;fx.appendChild(s);}},{passive:true});}
})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // React's own preload: one tag per font (hand-written <link>s in <head> were emitted twice)
  PRELOAD.forEach((href) => preload(href, { as: 'font', type: 'font/woff2', crossOrigin: '' }));
  return (
    <html lang="en-IN">
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <div className="progress" aria-hidden="true" />
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <Cursor />
        <IntentPrefetch />
        <script dangerouslySetInnerHTML={{ __html: REVEAL }} />
      </body>
    </html>
  );
}
