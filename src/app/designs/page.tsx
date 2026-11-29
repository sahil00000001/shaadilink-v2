import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import PageIntro from '@/components/PageIntro';
import DesignBrowser from '@/components/DesignBrowser';
import { liteCatalog, liteCollections } from '@/lib/lite';
import { designs } from '@/lib/catalog';

export const metadata: Metadata = withOg({
  title: 'Invitation designs — painted scenes, stories and 3D cards',
  description: `Browse ${designs.length} painted invitation designs for weddings, engagements, birthdays, festivals and more. Filter by occasion, tradition and price, then open any design live.`,
  alternates: { canonical: '/designs/' },
});

export default function DesignsPage() {
  return (
    <>
      <PageIntro
        compact
        crumbs={[{ name: 'Designs', href: '/designs/' }]}
        eyebrow="The collection"
        title={`${designs.length} paintings, *one for every family*`}
        lead="Search, or narrow by occasion, tradition, kind and price. Tap a painting to see every detail, or open it live as your guests will."
      />
      <section className="section section--tight surface-paper" aria-label="All designs">
        <div className="wrap">
          <DesignBrowser initial={liteCatalog().slice(0, 24)} total={designs.length} collections={liteCollections()} />
        </div>
      </section>
    </>
  );
}
