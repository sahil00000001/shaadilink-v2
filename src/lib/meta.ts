import type { Metadata } from 'next';
import { SITE } from './site';

type OG = NonNullable<Metadata['openGraph']>;
const CARD = { url: '/og.jpg', width: 1200, height: 630, alt: 'ShaadiLink — wedding invitations, beautifully linked' };

/**
 * Page metadata plus the full social card. Next.js REPLACES the layout's `openGraph` whenever a page
 * sets its own (blog posts and designs lost their image, site name and locale that way), and it
 * never writes og:url. Every page goes through here so each share preview is complete: title,
 * description, url (from the canonical), image (the page's own, else the brand card), site name,
 * locale and the large Twitter card.
 */
export function withOg(m: Metadata): Metadata {
  const path = typeof m.alternates?.canonical === 'string' ? m.alternates.canonical : undefined;
  const title =
    typeof m.title === 'string' ? `${m.title} · ${SITE.name}`
    : m.title && typeof m.title === 'object' && 'absolute' in m.title ? m.title.absolute
    : undefined;
  const description = m.description ?? undefined;
  const own = (m.openGraph ?? {}) as OG;
  const images = own.images ?? [CARD];
  const list = (Array.isArray(images) ? images : [images]) as (string | { url: string | URL })[];
  return {
    ...m,
    openGraph: { type: 'website', siteName: SITE.name, locale: SITE.locale, url: path, title, description, ...own, images } as OG,
    twitter: { card: 'summary_large_image', title, description, images: list.map((i) => (typeof i === 'string' ? i : String(i.url))) },
  };
}
