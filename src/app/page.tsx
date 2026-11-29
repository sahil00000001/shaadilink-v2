import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import HeroGate from '@/components/home/HeroGate';
import HomeMotion from '@/components/home/HomeMotion';
import Ambient3D from '@/components/home/Ambient3D';
import V3D from '@/components/home/V3D';
import { Manifesto, Openings, Band, Collection, Album, Features, Traditions, PricingBand, FinalCall } from '@/components/home/Sections';
import Faq from '@/components/Faq';
import { Split } from '@/components/Text';
import JsonLd from '@/components/JsonLd';
import { designs, getDesign, home, traditions, pick } from '@/lib/catalog';
import { KIND_META } from '@/lib/taxonomy';
import { SITE, LANGUAGES } from '@/lib/site';
import { preloadItalic } from '@/lib/fonts';

export const metadata: Metadata = withOg({
  title: { absolute: `${SITE.name} · Painted wedding invitations, one link for every ritual` },
  description: SITE.description,
  alternates: { canonical: '/' },
});

export default function HomePage() {
  preloadItalic(); // the hero headline's emphasis
  const feature = getDesign('chaand-kalayein')!;
  const trending = designs.filter((d) => d.trending && d.slug !== feature.slug);
  const columns = [trending.slice(0, 2), trending.slice(2, 4), trending.slice(4, 6)];
  const occasionCounts = (['wedding', 'engagement', 'haldi', 'mehendi', 'sangeet', 'reception', 'birthday', 'baby-shower', 'anniversary', 'housewarming', 'diwali'] as const)
    .map((s) => [s, designs.filter((d) => d.occasions.includes(s)).length] as [string, number]);
  const ceremonies: Record<string, string[]> = {};
  for (const [slug, k] of Object.entries(KIND_META)) {
    const t = traditions.find((x) => x.slug === k.tradition);
    ceremonies[slug] = t ? t.ceremonies.map((c) => c.local) : [];
  }
  ceremonies.punjabi = ['Roka', 'Chunni', 'Maiyan', 'Anand Karaj'];
  ceremonies.muslim = ['Mangni', 'Manjha', 'Nikah', 'Walima'];
  ceremonies.modern = ['Save the date', 'Cocktail', 'Ceremony', 'After-party'];

  return (
    <>
      <HeroGate designCount={designs.length} />
      <Manifesto />
      <Openings />
      <Band a={['Haldi', 'Mehendi', 'Sangeet', 'Baraat', 'Pheras', 'Vidaai', 'Reception']} b={['One link', 'Every ritual', 'Every family', 'Every guest']} />
      <Collection feature={feature} columns={columns} occasionCounts={occasionCounts} total={designs.length} />
      <Album trio={pick(['rajwada-bagh', 'kutch-toran', 'noor-bagh'])} />
      <Features />
      <Traditions ceremonies={ceremonies} />
      <Band night a={LANGUAGES.map((l) => l.label)} b={['Your words', 'your script', 'your family’s way']} />
      <PricingBand />
      <section className="section surface-paper grain" id="faq" aria-labelledby="faq-title">
        <div className="wrap faq-layout">
          <div>
            <p className="label eyebrow">Questions</p>
            <Split id="faq-title" text="What couples *ask us*" className="h1" />
            <V3D kind="bells" />
          </div>
          <Faq items={home.faq} />
        </div>
      </section>
      <FinalCall />
      <HomeMotion />
      <Ambient3D />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@graph': [
            { '@type': 'Organization', '@id': `${SITE.url}/#organization`, name: SITE.name, alternateName: SITE.nameNative, url: SITE.url, logo: `${SITE.url}/icon-512.png`, sameAs: Object.values(SITE.social) },
            { '@type': 'WebSite', '@id': `${SITE.url}/#website`, url: SITE.url, name: SITE.name, publisher: { '@id': `${SITE.url}/#organization` } },
            { '@type': 'SoftwareApplication', name: SITE.name, applicationCategory: 'LifestyleApplication', operatingSystem: 'Web', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' } },
          ],
        }}
      />
    </>
  );
}
