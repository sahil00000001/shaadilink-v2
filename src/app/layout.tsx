import type { Metadata, Viewport } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Cursor from '@/components/Cursor';
import { SITE } from '@/lib/site';
import '@/styles/fonts.css';
import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/chrome.css';
import '@/styles/components.css';
import '@/styles/home.css';
import '@/styles/pages.css';

/** Critical fonts, preloaded so the first layout already has them (no swap relayout). */
const PRELOAD = ['/fonts/instrument-serif-latin.woff2', '/fonts/instrument-serif-italic-latin.woff2', '/fonts/manrope-latin.woff2'];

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
var lio=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.querySelectorAll('img[data-src]').forEach(function(i){i.src=i.getAttribute('data-src');i.removeAttribute('data-src');});lio.unobserve(e.target);}});},{rootMargin:'100% 0px'});
document.querySelectorAll('[data-lazy]').forEach(function(el){lio.observe(el);});
new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1){if(n.hasAttribute&&n.hasAttribute('data-reveal'))io.observe(n);scan(n);}});});}).observe(document.body,{childList:true,subtree:true});
})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        {PRELOAD.map((href) => <link key={href} rel="preload" href={href} as="font" type="font/woff2" crossOrigin="" />)}
      </head>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <Cursor />
        <script dangerouslySetInnerHTML={{ __html: REVEAL }} />
      </body>
    </html>
  );
}
