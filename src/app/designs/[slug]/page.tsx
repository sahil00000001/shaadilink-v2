import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import Link from '@/components/IntentLink';
import { notFound } from 'next/navigation';
import Art from '@/components/Art';
import ClassicCard from '@/components/ClassicCard';
import DesignCard, { priceLine } from '@/components/DesignCard';
import { Arrow } from '@/components/Brand';
import { Split } from '@/components/Text';
import JsonLd, { breadcrumbLd } from '@/components/JsonLd';
import Tilt from '@/components/Tilt';
import { designs, getDesign, collections, describe, pageCount, pagesLabel } from '@/lib/catalog';
import { FORMAT_LABEL, KIND_META, TIER_LABEL, TIER_PRICE, occasionName, type TierKey } from '@/lib/taxonomy';
import { app, SITE } from '@/lib/site';

export const dynamicParams = false;
export function generateStaticParams() {
  return designs.map((d) => ({ slug: d.slug }));
}

type Props = { params: Promise<{ slug: string }> };

const NUMBER_WORD: Record<number, string> = { 4: 'Four', 5: 'Five', 9: 'Nine', 10: 'Ten' };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = getDesign((await params).slug);
  if (!d) return {};
  return withOg({
    title: `${d.name} — ${FORMAT_LABEL[d.format]} invitation design`,
    description: `${describe(d.alt)} ${priceLine(d.tier)}. Use it for ${d.occasions.slice(0, 3).map(occasionName).join(', ')} and more.`,
    alternates: { canonical: `/designs/${d.slug}/` },
    openGraph: d.image ? { images: [{ url: `/media/${d.image.replace(/\.webp$/, '')}-480.webp`, width: 480, height: 640, alt: d.alt }] } : undefined,
  });
}

export default async function DesignPage({ params }: Props) {
  const d = getDesign((await params).slug);
  if (!d) notFound();
  const primary = d.occasions[0] || 'wedding';
  const tier = d.tier as TierKey;
  const related = designs
    .filter((x) => x.slug !== d.slug && x.collections.some((c) => d.collections.includes(c)) && x.format === d.format)
    .slice(0, 4);
  const cols = collections.filter((c) => d.collections.includes(c.slug));
  const n = pageCount(d);
  const pages = d.format === 'story' ? `${NUMBER_WORD[n] ?? n} painted pages that tell one story, page by page.` : d.format === 'scene' ? 'One living painting: it moves, glows and carries your names.' : 'A card that opens in 3D in your guest’s hand.';

  return (
    <>
      <section className="pdp surface-paper grain">
        <div className="wrap pdp__inner">
          <div className="pdp__art">
            <Tilt>
              {/* first screen: the painting IS the page — it is on screen from the first paint (no entrance
                  that would hold back the largest paint); the pointer tilt still brings it to life */}
              <div className="pdp__frame doorway is-in">
                {d.image ? <Art src={d.image} alt={d.alt} sizes="(max-width: 860px) 86vw, 40vw" priority /> : <ClassicCard theme={d.classic || 'monogram'} name={d.name} />}
              </div>
            </Tilt>
          </div>
          <div className="pdp__info">
            <nav aria-label="Breadcrumb" className="crumbs">
              <ol>
                <li><Link href="/">Home</Link></li>
                <li><Link href="/designs/">Designs</Link></li>
                <li><span aria-current="page">{d.name}</span></li>
              </ol>
            </nav>
            <p className="pdp__kind label">{FORMAT_LABEL[d.format]} · {pagesLabel(d)}</p>
            <Split as="h1" text={d.name} className="h1 pdp__title" now />
            <p className="lead">{describe(d.alt)}</p>
            <div className="pdp__price">
              <span className={`tier tier--${tier}`}>{TIER_LABEL[tier]}</span>
              <p><b className="num">{tier === 'free' ? 'Free' : `₹${TIER_PRICE[tier]}`}</b> <span className="muted">{tier === 'free' ? 'to make and to publish' : 'to publish with Basic · make and share it free first'}</span></p>
            </div>
            <div className="cluster pdp__actions">
              <a className="btn" href={app.create(d.slug, primary)}>Use this design <Arrow /></a>
              <Link className="btn btn--ghost" href={`/sample/${d.slug}/`}>Open the live demo</Link>
            </div>
            <dl className="pdp__facts">
              <div><dt>What it is</dt><dd>{pages}</dd></div>
              <div><dt>Use it for</dt><dd>{d.occasions.map((o, i) => (
                <span key={o}><Link href={`/invitations/${o}/`}>{occasionName(o)}</Link>{i < d.occasions.length - 1 ? ', ' : ''}</span>
              ))}</dd></div>
              {d.weddingKinds.length ? <div><dt>Traditions</dt><dd>{d.weddingKinds.map((k) => KIND_META[k]?.name ?? k).join(', ')}</dd></div> : null}
              {cols.length ? <div><dt>Collections</dt><dd>{cols.map((c, i) => (
                <span key={c.slug}><Link href={`/designs/?collection=${c.slug}`}>{c.name}</Link>{i < cols.length - 1 ? ', ' : ''}</span>
              ))}</dd></div> : null}
              <div><dt>Every package includes</dt><dd>Every function with replies and the guest list, your own link and QR code, your song, and edits until the event.</dd></div>
            </dl>
          </div>
        </div>
      </section>

      {related.length ? (
        <section className="section night grain" aria-labelledby="related-title">
          <div className="wrap">
            <div className="shead">
              <h2 id="related-title" className="h2">From the same <em>collection</em></h2>
              <div className="shead__note"><Link href="/designs/" className="link">Every design <Arrow /></Link></div>
            </div>
            <div className="dgrid">{related.map((r) => <DesignCard key={r.slug} d={r} occasion={primary} />)}</div>
          </div>
        </section>
      ) : null}

      <JsonLd data={breadcrumbLd(SITE.url, [{ name: 'Home', href: '/' }, { name: 'Designs', href: '/designs/' }, { name: d.name, href: `/designs/${d.slug}/` }])} />
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Product', name: `${d.name} invitation design`, description: describe(d.alt),
        image: d.image ? `${SITE.url}/media/${d.image.replace(/\.webp$/, '')}-480.webp` : undefined, brand: { '@type': 'Brand', name: SITE.name },
        offers: { '@type': 'Offer', priceCurrency: 'INR', price: String(TIER_PRICE[tier]), availability: 'https://schema.org/InStock', url: `${SITE.url}/designs/${d.slug}/` },
      }} />
    </>
  );
}
