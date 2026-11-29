import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import Link from '@/components/IntentLink';
import PageIntro from '@/components/PageIntro';
import CopyButton from '@/components/CopyButton';
import { Arrow } from '@/components/Brand';
import { app } from '@/lib/site';

export const metadata: Metadata = withOg({
  title: 'Offers and coupon codes',
  description: 'Copy a code and type it when you choose a package for your invitation. Festival offers apply by themselves at checkout.',
  alternates: { canonical: '/offers/' },
});

export default function OffersPage() {
  return (
    <>
      <PageIntro
        crumbs={[{ name: 'Offers', href: '/offers/' }]}
        eyebrow="Offers"
        title="A little something *for your first*"
        lead="Copy a code and type it when you choose a package for your invitation. A festival offer needs no code: it applies by itself at checkout."
      />
      <section className="section section--tight surface-paper" aria-label="Current offers">
        <div className="wrap offers">
          <article className="coupon" data-reveal="">
            <div className="coupon__value">
              <span className="num">₹150</span>
              <span>off</span>
            </div>
            <div className="coupon__body">
              <h2 className="h2">Your first invitation</h2>
              <p>₹150 off the first package you buy on ShaadiLink.</p>
              <div className="coupon__code">
                <code>PEHLA150</code>
                <CopyButton text="PEHLA150" label="Copy code" className="btn btn--small" />
              </div>
              <ul className="coupon__tags">
                <li>For your first booking</li><li>On every package</li><li>On every design</li><li>Once per account</li><li>No end date</li>
              </ul>
              <details className="coupon__terms">
                <summary>Terms and conditions</summary>
                <ul>
                  <li>Only for your first package purchase on ShaadiLink.</li>
                  <li>Once per account.</li>
                  <li>One offer per payment; it can’t be combined with other codes.</li>
                  <li>This code always leaves at least ₹1 to pay.</li>
                </ul>
              </details>
              <a href={app.startFree} className="link">Use this offer <Arrow /></a>
            </div>
          </article>

          <div className="offers__how">
            <h2 className="h2">How offers <em>work</em></h2>
            <ol>
              <li>Choose a design and make your invitation, then open Packages and type the code under the prices.</li>
              <li>The price on each package changes to show what the code takes off before you pay.</li>
              <li>One offer per payment: a code you type takes the place of any festival offer running.</li>
              <li>Offers come off the package price, taxes included. When an offer covers the whole price, the package is yours with no payment.</li>
              <li>We may end or change an offer early. A payment already made keeps its price.</li>
            </ol>
            <Link href="/pricing/" className="link">See every package <Arrow /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
