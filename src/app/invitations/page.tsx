import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import Link from '@/components/IntentLink';
import PageIntro from '@/components/PageIntro';
import Art from '@/components/Art';
import { designs, designsFor } from '@/lib/catalog';
import { OCCASION_GROUPS, occasionName } from '@/lib/taxonomy';

export const metadata: Metadata = withOg({
  title: 'Invitations for every occasion',
  description: 'Forty celebrations, from roka to retirement: weddings and every function, birthdays, baby showers, festivals, housewarmings, shop openings and more.',
  alternates: { canonical: '/invitations/' },
});

export default function OccasionsIndex() {
  return (
    <>
      <PageIntro
        crumbs={[{ name: 'Occasions', href: '/invitations/' }]}
        eyebrow="Occasions"
        title="Forty celebrations, *one doorway*"
        lead="From the roka to the reception, a first birthday to a retirement. Pick the occasion and we bring the right words, rituals and paintings."
      />
      <section className="section surface-paper" aria-label="All occasions">
        <div className="wrap occ">
          {OCCASION_GROUPS.map((g, gi) => (
            <div key={g.title} className={`occ__group ${gi % 2 ? 'occ__group--alt' : ''}`}>
              <h2 className="h2 occ__title">{g.title}</h2>
              <ul className="occ__list">
                {g.slugs.map((s) => {
                  const list = designsFor(s);
                  const cover = list.find((d) => d.image);
                  return (
                    <li key={s} data-reveal="" className="rise">
                      <Link href={`/invitations/${s}/`} className="occ__item" data-cursor="Open">
                        <span className="occ__art">{cover?.image ? <Art src={cover.image} alt="" sizes="96px" /> : null}</span>
                        <span className="occ__name">{occasionName(s)}</span>
                        <span className="occ__count num">{list.length || designs.length}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
