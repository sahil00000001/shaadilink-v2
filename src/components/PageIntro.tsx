import Link from '@/components/IntentLink';
import type { ReactNode } from 'react';
import { Split } from './Text';
import JsonLd, { breadcrumbLd } from './JsonLd';
import { SITE } from '@/lib/site';
import { preloadItalic } from '@/lib/fonts';

type Crumb = { name: string; href: string };

/** Inner-page opening: breadcrumb, split headline, lede, actions, optional art. */
export default function PageIntro({
  title, lead, eyebrow, crumbs = [], night = false, actions, aside, compact = false,
}: {
  title: string; lead?: ReactNode; eyebrow?: ReactNode; crumbs?: Crumb[]; night?: boolean; actions?: ReactNode; aside?: ReactNode; compact?: boolean;
}) {
  const trail = [{ name: 'Home', href: '/' }, ...crumbs];
  preloadItalic(title);
  return (
    <section className={`intro ${night ? 'night surface-night' : 'surface-paper'} grain ${aside ? 'intro--aside' : ''} ${compact ? 'intro--compact' : ''}`}>
      <div className="wrap intro__inner">
        <div className="intro__text">
          {crumbs.length ? (
            <nav aria-label="Breadcrumb" className="crumbs">
              <ol>
                {trail.map((c, i) => (
                  <li key={c.href}>
                    {i < trail.length - 1 ? <Link href={c.href}>{c.name}</Link> : <span aria-current="page">{c.name}</span>}
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          {eyebrow ? <p className="label">{eyebrow}</p> : null}
          <Split as="h1" text={title} className="intro__title" now />
          {lead ? <div className="lead enter" style={{ ['--d' as string]: '200ms' }}>{lead}</div> : null}
          {actions ? <div className="cluster intro__actions enter" style={{ ['--d' as string]: '300ms' }}>{actions}</div> : null}
        </div>
        {aside ? <div className="intro__aside">{aside}</div> : null}
      </div>
      {crumbs.length ? <JsonLd data={breadcrumbLd(SITE.url, trail)} /> : null}
    </section>
  );
}
