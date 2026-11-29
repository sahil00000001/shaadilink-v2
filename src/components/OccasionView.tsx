import Link from '@/components/IntentLink';
import PageIntro from './PageIntro';
import DesignCard from './DesignCard';
import Faq from './Faq';
import Art from './Art';
import { Arrow } from './Brand';
import { blogFor } from '@/lib/blog';
import { app } from '@/lib/site';
import type { Design, Faq as FaqT } from '@/lib/catalog';
import { KIND_META, OCCASION_GROUPS, occasionName } from '@/lib/taxonomy';

type Props = {
  slug: string;              // occasion slug used for app links + related articles
  title: string;
  lead: string;
  crumbs: { name: string; href: string }[];
  designs: Design[];
  faq: FaqT[];
  showKinds?: boolean;
  activeKind?: string;
  eyebrow?: string;
  /** where "see all" goes: the designs page pre-filtered to exactly the set this page counts */
  browseHref?: string;
  /** a wedding tradition's own page (ceremonies, wording), linked from its designs page */
  tradition?: { href: string; name: string };
};

export default function OccasionView({ slug, title, lead, crumbs, designs, faq, showKinds, activeKind, eyebrow, browseHref, tradition }: Props) {
  const browse = browseHref ?? `/designs/?occasion=${slug}`;
  const shown = designs.slice(0, 24);
  const cover = designs.find((d) => d.image);
  // a tradition's own articles first (Nikah wording on the Nikah page), then the occasion's
  const articles = [...new Map([...(activeKind ? blogFor(activeKind) : []), ...blogFor(slug)].map((a) => [a.slug, a])).values()].slice(0, 3);
  const group = OCCASION_GROUPS.find((g) => g.slugs.includes(slug));
  const siblings = (group?.slugs ?? []).filter((s) => s !== slug).slice(0, 8);
  return (
    <>
      <PageIntro
        crumbs={crumbs}
        eyebrow={eyebrow ?? occasionName(slug)}
        title={title}
        lead={lead}
        actions={
          <>
            <a href={app.create(shown[0]?.slug ?? '', slug)} className="btn">Begin with a design <Arrow /></a>
            <Link href={browse} className="btn btn--ghost">Filter all {designs.length} designs</Link>
            {tradition ? <Link href={tradition.href} className="link">{tradition.name} ceremonies and wording <Arrow /></Link> : null}
          </>
        }
        aside={cover?.image ? <div className="intro__art doorway doorway--now"><Art src={cover.image} alt={cover.alt} priority sizes="(max-width: 820px) 70vw, 360px" /></div> : undefined}
      />

      {showKinds ? (
        <section className="section section--tight night grain" aria-labelledby="kinds-title">
          <div className="wrap">
            <h2 id="kinds-title" className="h2 kinds__title">Choose <em>your</em> wedding</h2>
            <p className="muted kinds__lead">Each kind has its own ceremony names, blessing, language and paintings. You can change any of it in the editor.</p>
            <ul className="kinds">
              {Object.entries(KIND_META).map(([k, m]) => (
                <li key={k}>
                  <Link href={`/invitations/wedding/${k}/`} aria-current={activeKind === k ? 'page' : undefined}>
                    <span className={k === 'modern' ? 'kinds__native kinds__native--latin' : 'kinds__native native'} lang={m.lang} dir={m.lang === 'ur' ? 'rtl' : undefined}>{m.native}</span>
                    <span>{m.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="section surface-paper" aria-labelledby="designs-title">
        <div className="wrap">
          <div className="shead">
            <h2 id="designs-title" className="h2">Designs to <em>start from</em></h2>
            <div className="shead__note">
              <p>Showing {shown.length} of {designs.length}. Every design works for every function, with music, maps and replies.</p>
              <Link href={browse} className="link">See all {designs.length} <Arrow /></Link>
            </div>
          </div>
          <div className="dgrid">
            {shown.map((d, i) => <DesignCard key={d.slug} d={d} occasion={slug} priority={i < 2} />)}
          </div>
        </div>
      </section>

      {faq.length ? (
        <section className="section night grain" aria-labelledby="ofaq-title">
          <div className="wrap faq-layout">
            <h2 id="ofaq-title" className="h1">Good to <em>know</em></h2>
            <Faq items={faq} />
          </div>
        </section>
      ) : null}

      {articles.length || siblings.length ? (
        <section className="section surface-paper" aria-label="Keep exploring">
          <div className="wrap explore">
            {articles.length ? (
              <div>
                <p className="label eyebrow">From the journal</p>
                <ul className="explore__articles">
                  {articles.map((a) => (
                    <li key={a.slug}><Link href={`/blog/${a.slug}/`}><span className="h3">{a.title}</span><span className="muted">{a.readTime} min read</span></Link></li>
                  ))}
                </ul>
              </div>
            ) : null}
            {siblings.length ? (
              <div>
                <p className="label eyebrow">Also in {group?.title.toLowerCase()}</p>
                <ul className="explore__links">
                  {siblings.map((s) => <li key={s}><Link href={`/invitations/${s}/`}>{occasionName(s)} <Arrow /></Link></li>)}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </>
  );
}
