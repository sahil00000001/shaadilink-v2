import Link from '@/components/IntentLink';
import { Arrow } from '@/components/Brand';

export const metadata = { title: 'This door is closed', robots: { index: false } };

export default function NotFound() {
  return (
    <section className="lost night grain">
      <div className="lost__arch" aria-hidden="true"><span className="lost__door lost__door--l" /><span className="lost__door lost__door--r" /></div>
      <div className="wrap lost__inner">
        <p className="label">404 · This door is closed</p>
        <h1 className="display">We couldn’t find <em>that page</em></h1>
        <p className="lead">The link may be old, or the invitation may have moved. Let’s get you to the right doorway.</p>
        <div className="cluster">
          <Link href="/" className="btn">Back home <Arrow /></Link>
          <Link href="/designs/" className="btn btn--ghost">Browse designs</Link>
        </div>
      </div>
    </section>
  );
}
