import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import Link from '@/components/IntentLink';
import PageIntro from '@/components/PageIntro';
import { Arrow } from '@/components/Brand';
import { posts, formatDate } from '@/lib/blog';

export const metadata: Metadata = withOg({
  title: 'Journal — invitation wording, etiquette and timing',
  description: 'Messages to copy for every function and festival, when to send invitations, whom to give the first card, and how RSVPs work on WhatsApp.',
  alternates: { canonical: '/blog/' },
});

export default function BlogIndex() {
  const [lead, ...rest] = posts;
  const cats = [...new Set(posts.map((p) => p.category).filter(Boolean))];
  return (
    <>
      <PageIntro
        crumbs={[{ name: 'Journal', href: '/blog/' }]}
        eyebrow="The journal"
        title="The right words, *at the right time*"
        lead="Wording to copy for every function and festival, and the small etiquette questions families ask us most."
      />
      <section className="section section--tight surface-paper" aria-label="Articles">
        <div className="wrap journal">
          <Link href={`/blog/${lead.slug}/`} className="journal__lead" data-reveal="">
            <p className="label">{lead.category} · {lead.readTime} min read</p>
            <h2 className="display">{lead.title}</h2>
            <p className="lead">{lead.description}</p>
            <span className="link">Read the article <Arrow /></span>
          </Link>
          <nav aria-label="Topics" className="journal__cats cluster">
            {cats.map((c) => <a key={c} href={`#${c.toLowerCase().replace(/\W+/g, '-')}`} className="chip">{c}</a>)}
          </nav>
          {cats.map((c) => (
            <div key={c} className="journal__group" id={c.toLowerCase().replace(/\W+/g, '-')}>
              <h2 className="h2">{c}</h2>
              <ul className="journal__list">
                {rest.filter((p) => p.category === c).map((p) => (
                  <li key={p.slug} data-reveal="" className="rise">
                    <Link href={`/blog/${p.slug}/`}>
                      <span className="journal__title h3">{p.title}</span>
                      <span className="journal__desc muted">{p.description}</span>
                      <span className="journal__meta">{formatDate(p.date)} · {p.readTime} min</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
