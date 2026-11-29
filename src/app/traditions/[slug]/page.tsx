import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import Link from '@/components/IntentLink';
import { notFound } from 'next/navigation';
import PageIntro from '@/components/PageIntro';
import DesignCard from '@/components/DesignCard';
import Faq from '@/components/Faq';
import { Arrow } from '@/components/Brand';
import { traditions, pick } from '@/lib/catalog';
import { app } from '@/lib/site';
import { KIND_META } from '@/lib/taxonomy';

export const dynamicParams = false;
export function generateStaticParams() {
  return traditions.map((t) => ({ slug: t.slug }));
}
type Props = { params: Promise<{ slug: string }> };

const LANG: Record<string, string> = { 'north-hindu': 'hi', rajasthani: 'hi', marathi: 'mr', gujarati: 'gu', bengali: 'bn', tamil: 'ta', modern: 'en' };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = traditions.find((x) => x.slug === slug);
  if (!t) return {};
  return withOg({ title: t.title || t.h1, description: t.description || t.intro, alternates: { canonical: `/traditions/${t.slug}/` } });
}

export default async function TraditionPage({ params }: Props) {
  const { slug } = await params;
  const t = traditions.find((x) => x.slug === slug);
  if (!t) notFound();
  const lang = LANG[t.slug] ?? 'hi';
  const shown = pick(t.designs).slice(0, 8);
  const words = t.h1.split(' ');
  return (
    <>
      <PageIntro
        night
        crumbs={[{ name: 'Wedding', href: '/invitations/wedding/' }, { name: t.name, href: `/traditions/${t.slug}/` }]}
        eyebrow={t.name}
        title={`${words.slice(0, -3).join(' ')} *${words.slice(-3).join(' ')}*`}
        lead={t.intro}
        actions={<>
          {t.kind ? <Link href={`/invitations/wedding/${t.kind}/`} className="btn">See {KIND_META[t.kind]?.name ?? t.name} designs <Arrow /></Link> : null}
          <a href={app.startFree} className="btn btn--ghost">Begin free</a>
        </>}
      />

      {t.invocation ? (
        <section className="invocation surface-paper grain" aria-label="Invocation">
          <p className="invocation__text native" lang={lang} data-reveal="">{t.invocation}</p>
        </section>
      ) : null}

      {t.ceremonies.length ? (
        <section className="section surface-paper" aria-labelledby="rites-title">
          <div className="wrap">
            <div className="shead">
              <h2 id="rites-title" className="h1">Ceremonies, <em>in their own names</em></h2>
              <p className="shead__note">The invitation lists each ceremony by its local name, beside the English one.</p>
            </div>
            <ol className="rites">
              {t.ceremonies.map((c, i) => (
                <li key={c.native + i} data-reveal="" className="rise" style={{ ['--d' as string]: `${(i % 6) * 40}ms` }}>
                  <span className="rites__num num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="rites__native native" lang={lang}>{c.native}</span>
                  <span className="rites__en">{c.local}{c.en && c.en !== c.local ? <span className="muted"> · {c.en}</span> : null}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      {t.wording.length ? (
        <section className="section night grain" aria-labelledby="wording-title">
          <div className="wrap wording">
            <div>
              <h2 id="wording-title" className="h1">Traditional <em>wording</em></h2>
              <p className="muted">Labelled lines the family fills in, shown to guests under the card. Everything stays editable.</p>
            </div>
            <dl className="wording__list">
              {t.wording.map((w) => (
                <div key={w.label}><dt className="label">{w.label}</dt><dd className="native" lang={lang}>{w.value}</dd></div>
              ))}
            </dl>
          </div>
        </section>
      ) : null}

      {shown.length ? (
        <section className="section surface-paper" aria-labelledby="tdesigns-title">
          <div className="wrap">
            <div className="shead">
              <h2 id="tdesigns-title" className="h2">Designs to <em>start from</em></h2>
              {t.kind ? <div className="shead__note"><Link href={`/invitations/wedding/${t.kind}/`} className="link">All {t.name} designs <Arrow /></Link></div> : null}
            </div>
            <div className="dgrid">{shown.map((d) => <DesignCard key={d.slug} d={d} occasion="wedding" />)}</div>
          </div>
        </section>
      ) : null}

      {t.faq.length ? (
        <section className="section night grain"><div className="wrap faq-layout"><h2 className="h1">Questions</h2><Faq items={t.faq} /></div></section>
      ) : null}
    </>
  );
}
