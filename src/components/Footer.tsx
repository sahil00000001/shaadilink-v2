import Link from '@/components/IntentLink';
import { Logo, External } from './Brand';
import { SITE, app } from '@/lib/site';
import { OCCASION_GROUPS, occasionName, KIND_META } from '@/lib/taxonomy';

/**
 * Link groups are <details> rendered open: on desktop (and without JS) every
 * column is simply visible; on phones the inline script in the layout folds
 * them into an accordion so the footer is one screen, not four.
 */
function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="fcol" open>
      <summary className="label fcol__title">{title}<i className="fcol__icon" aria-hidden="true" /></summary>
      <nav aria-label={title}>
        <ul>{children}</ul>
      </nav>
    </details>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer night grain">
      <div className="wrap">
        <div className="site-footer__top">
          <p className="site-footer__pitch h2">
            Two families, one link, <em>forever</em>
          </p>
          <div className="cluster">
            <a href={app.startFree} className="btn">Begin free</a>
            <Link href="/designs/" className="btn btn--ghost">See every design</Link>
          </div>
        </div>

        <div className="site-footer__cols">
          <Group title="Explore">
            <li><Link href="/designs/">All designs</Link></li>
            <li><Link href="/sample/chaand-kalayein/">Open a live invitation</Link></li>
            <li><Link href="/pricing/">Pricing</Link></li>
            <li><Link href="/offers/">Offers</Link></li>
            <li><Link href="/blog/">Journal</Link></li>
            <li><Link href="/#faq">Questions</Link></li>
          </Group>
          <Group title="Wedding">
            {OCCASION_GROUPS[0].slugs.map((s) => (
              <li key={s}><Link href={`/invitations/${s}/`}>{occasionName(s)}</Link></li>
            ))}
          </Group>
          <Group title="Traditions">
            {Object.entries(KIND_META).map(([slug, k]) => (
              <li key={slug}><Link href={`/invitations/wedding/${slug}/`}>{k.name}</Link></li>
            ))}
          </Group>
          <Group title="More celebrations">
            {[...OCCASION_GROUPS[1].slugs.slice(0, 5), ...OCCASION_GROUPS[2].slugs.slice(0, 3)].map((s) => (
              <li key={s}><Link href={`/invitations/${s}/`}>{occasionName(s)}</Link></li>
            ))}
            <li><Link href="/invitations/">All occasions</Link></li>
          </Group>
          <Group title="Help">
            <li><Link href="/contact/">Contact</Link></li>
            <li><a href={app.concierge}>We’ll make it for you</a></li>
            <li><a href={SITE.social.whatsapp} rel="noopener" target="_blank"><span>WhatsApp channel</span> <External /></a></li>
            <li><a href={SITE.social.instagram} rel="noopener" target="_blank"><span>Instagram</span> <External /></a></li>
            <li><a href={SITE.social.youtube} rel="noopener" target="_blank"><span>YouTube</span> <External /></a></li>
          </Group>
        </div>

        <div className="site-footer__word" aria-hidden="true">
          <Logo width={560} reverse />
        </div>

        <div className="site-footer__base">
          <p>© {year} {SITE.name}. Made in India.</p>
          <nav aria-label="Legal" className="cluster">
            <Link href="/privacy/">Privacy</Link>
            <Link href="/terms/">Terms</Link>
            <Link href="/refunds/">Refunds</Link>
            <Link href="/brand-book/">Brand book</Link>
          </nav>
          <p className="site-footer__credit">Brand &amp; creative direction — {SITE.credits.creativeDirection}</p>
        </div>
      </div>
    </footer>
  );
}
