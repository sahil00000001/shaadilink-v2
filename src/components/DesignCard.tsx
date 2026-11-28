import Link from '@/components/IntentLink';
import Art from './Art';
import ClassicCard from './ClassicCard';
import { Arrow } from './Brand';
import { app } from '@/lib/site';
import { TIER_LABEL, TIER_PRICE, FORMAT_LABEL, type TierKey } from '@/lib/taxonomy';

export type CardDesign = {
  slug: string;
  name: string;
  format: string;
  formatLabel?: string;
  tier: string;
  image: string | null;
  alt: string;
  demo?: boolean;
  trending?: boolean;
  classic?: string;
};

export function priceLine(tier: string) {
  const t = tier as TierKey;
  return t === 'free' ? 'Free to publish' : `Publish from ₹${TIER_PRICE[t]}`;
}

export default function DesignCard({ d, occasion, sizes, priority, reveal = true }: { d: CardDesign; occasion?: string; sizes?: string; priority?: boolean; reveal?: boolean }) {
  const pages = d.format === 'story' ? '9 pages' : d.format === 'scene' ? '1 page' : 'opens in 3D';
  return (
    <article className="dcard" data-reveal={reveal ? '' : undefined}>
      {/* duplicate of the title link for pointer users; one keyboard/screen-reader stop per card */}
      <Link href={`/designs/${d.slug}/`} className="dcard__art" data-cursor="View" tabIndex={-1} aria-hidden="true">
        {d.image ? <Art src={d.image} alt={d.alt} sizes={sizes} priority={priority} /> : <ClassicCard theme={d.classic || 'monogram'} name={d.name} />}
        <span className="dcard__format">{FORMAT_LABEL[d.format] ?? d.format} · {pages}</span>
        {d.trending ? <span className="dcard__flag">Most chosen</span> : null}
      </Link>
      <div className="dcard__meta">
        <h3 className="dcard__name"><Link href={`/designs/${d.slug}/`}>{d.name}</Link></h3>
        <p className="dcard__price">
          <span className={`tier tier--${d.tier}`}>{TIER_LABEL[d.tier as TierKey] ?? d.tier}</span>
          <span>{priceLine(d.tier)}</span>
        </p>
      </div>
      <div className="dcard__actions">
        <a href={app.create(d.slug, occasion)} className="link">Use this design <Arrow /></a>
        {d.demo !== false ? <Link href={`/sample/${d.slug}/`} className="dcard__demo">Live demo</Link> : null}
      </div>
    </article>
  );
}
