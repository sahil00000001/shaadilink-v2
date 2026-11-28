import PageIntro from './PageIntro';
import { legal } from '@/lib/blog';

export default function LegalPage({ doc, href }: { doc: 'privacy' | 'terms' | 'refunds'; href: string }) {
  const d = legal[doc];
  return (
    <>
      <PageIntro compact crumbs={[{ name: d.title, href }]} eyebrow={d.updated ? `Last updated ${d.updated}` : 'Policy'} title={d.title} />
      <section className="section section--tight surface-paper">
        <div className="wrap legal">
          <aside className="legal__note">
            <p className="label">Plain words</p>
            <p className="muted">Questions about this page? <a href="/contact/">Write to us</a> and a person will reply.</p>
          </aside>
          <article className="prose" dangerouslySetInnerHTML={{ __html: d.html }} />
        </div>
      </section>
    </>
  );
}
