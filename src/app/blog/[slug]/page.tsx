import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import Link from '@/components/IntentLink';
import { notFound } from 'next/navigation';
import Faq from '@/components/Faq';
import CopyLists from '@/components/CopyLists';
import { Split } from '@/components/Text';
import { Arrow } from '@/components/Brand';
import JsonLd, { breadcrumbLd } from '@/components/JsonLd';
import { posts, getPost, formatDate } from '@/lib/blog';
import { app, SITE } from '@/lib/site';

export const dynamicParams = false;
export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getPost((await params).slug);
  if (!p) return {};
  return withOg({
    title: p.title, description: p.description, alternates: { canonical: `/blog/${p.slug}/` },
    openGraph: { type: 'article', publishedTime: p.date, authors: [p.author] },
  });
}

export default async function PostPage({ params }: Props) {
  const p = getPost((await params).slug);
  if (!p) notFound();
  const more = posts.filter((x) => x.slug !== p.slug && x.category === p.category).slice(0, 3);
  return (
    <>
      <article className="post">
        <header className="post__head surface-paper grain">
          <div className="wrap post__head-inner">
            <nav aria-label="Breadcrumb" className="crumbs">
              <ol><li><Link href="/">Home</Link></li><li><Link href="/blog/">Journal</Link></li><li><span aria-current="page" className="crumbs__current">{p.title}</span></li></ol>
            </nav>
            <p className="label">{p.category}</p>
            <Split as="h1" text={p.title} className="h1 post__title" />
            <p className="post__byline">By {p.author}, founder · <time dateTime={p.date}>{formatDate(p.date)}</time> · {p.readTime} min read</p>
          </div>
        </header>
        <div className="wrap post__layout">
          <aside className="post__aside">
            {p.toc.length ? (
              <nav aria-label="On this page" className="toc">
                <p className="label">On this page</p>
                <ol>{p.toc.map((t) => <li key={t.href}><a href={t.href}>{t.label}</a></li>)}</ol>
              </nav>
            ) : null}
            <div className="post__cta">
              <p className="h3">Send it as a <em>painted invitation</em></p>
              <p className="muted">One link for every function, replies in a tap.</p>
              <a href={app.startFree} className="btn btn--small">Begin free <Arrow /></a>
            </div>
          </aside>
          <div className="post__body">
            {p.summary ? (
              <div className="post__summary">
                <p className="label">In short</p>
                <p dangerouslySetInnerHTML={{ __html: p.summary }} />
              </div>
            ) : null}
            <div className="prose" id="post-body" dangerouslySetInnerHTML={{ __html: p.body }} />
            <CopyLists target="post-body" />
            {p.faq.length ? (
              <section className="post__faq" aria-labelledby="pfaq">
                <h2 id="pfaq" className="h2">Questions</h2>
                <Faq items={p.faq} />
              </section>
            ) : null}
          </div>
        </div>
      </article>
      {more.length ? (
        <section className="section night grain" aria-labelledby="more-title">
          <div className="wrap">
            <h2 id="more-title" className="h2">More on <em>{p.category.toLowerCase()}</em></h2>
            <ul className="journal__list journal__list--night">
              {more.map((m) => (
                <li key={m.slug}><Link href={`/blog/${m.slug}/`}><span className="journal__title h3">{m.title}</span><span className="journal__desc muted">{m.description}</span></Link></li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, datePublished: p.date, dateModified: p.date,
        author: { '@type': 'Person', name: p.author }, publisher: { '@type': 'Organization', name: SITE.name }, mainEntityOfPage: `${SITE.url}/blog/${p.slug}/`,
      }} />
      <JsonLd data={breadcrumbLd(SITE.url, [{ name: 'Home', href: '/' }, { name: 'Journal', href: '/blog/' }, { name: p.title, href: `/blog/${p.slug}/` }])} />
    </>
  );
}
