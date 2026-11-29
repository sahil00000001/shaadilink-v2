import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import Link from '@/components/IntentLink';
import PageIntro from '@/components/PageIntro';
import Faq from '@/components/Faq';
import { Arrow } from '@/components/Brand';
import { app } from '@/lib/site';

export const metadata: Metadata = withOg({
  title: 'Pricing — one price per invitation, no subscription',
  description: 'Make your invitation and share it free. Choose Basic, Celebration or Grand for one invitation when you want no watermark, the invitation video or more invites.',
  alternates: { canonical: '/pricing/' },
});

const PLANS = [
  {
    name: 'Basic', add: 0, best: 'Your design, ready to send',
    lines: ['Up to 100 guests or families', 'No watermark', 'Every function, with replies and the guest list', 'Your own link and QR code', 'Edit any time until the event', 'Your own song', 'One card language', 'Try AI reading one page of your handwritten guest list'],
  },
  {
    name: 'Celebration', add: 100, best: 'Most weddings and big birthdays', star: 'Recommended for weddings',
    lines: ['Up to 500 guests or families', 'Everything in Basic', 'WhatsApp video of your invitation, for Status and Reels', 'Two card languages', 'Guest photo wall for 30 days', 'Three co-hosts'],
  },
  {
    name: 'Grand', add: 200, best: 'Big multi-day weddings',
    lines: ['Unlimited guests', 'Everything in Celebration', 'A WhatsApp video for every function', 'Save the date and thank-you cards in your design', 'AI reads up to 30 pages of your handwritten or printed guest list', 'Guest photo wall for a year', 'As many co-hosts as you like', 'Priority help from our team'],
  },
];
const MATRIX: [string, number][] = [['Free', 0], ['Premium', 299], ['Royal', 399], ['Signature', 499]];
const FAQ = [
  { q: 'Is it really free to make an invitation?', a: 'Yes. Make an invitation with any free design, with every function, share it on WhatsApp and collect replies without paying. Invitations shared without a package carry a small “Made with ShaadiLink” in the corner; any package, even Basic on a free design, removes it.' },
  { q: 'Is this a subscription?', a: 'No. You pay once for one invitation, and nothing renews or charges again.' },
  { q: 'Which package do I need for a wedding?', a: 'Every package covers every function. For most weddings we suggest Celebration, for the invitation video and more invites; Grand adds unlimited invites and a video for every function.' },
  { q: 'Do guests pay anything?', a: 'Never. Guests open the invitation and reply free, without an app or signing in.' },
];
const inr = (n: number) => (n === 0 ? 'Free' : `₹${n}`);

export default function PricingPage() {
  return (
    <>
      <PageIntro
        crumbs={[{ name: 'Pricing', href: '/pricing/' }]}
        eyebrow="Pricing"
        title="One price per invitation. *No subscription.*"
        lead="Make your invitation and share it free. When you want no watermark, the invitation video or more invites, choose a package for that one invitation."
      />
      <section className="section section--tight surface-paper" aria-labelledby="plans-title">
        <div className="wrap">
          <h2 id="plans-title" className="sr-only">Packages</h2>
          <p className="note plans__note">Basic is your design’s own price. Celebration and Grand add a fixed amount on top. Prices below are for a Premium design.</p>
          <ol className="plans">
            {PLANS.map((p) => (
              <li key={p.name} className={`plan${p.star ? ' plan--star' : ''}`} data-reveal="">
                {p.star ? <p className="plan__flag">{p.star}</p> : null}
                <h3 className="h2">{p.name}</h3>
                <p className="plan__price"><span className="num">₹{299 + p.add}</span><small>{p.add ? `Design + ₹${p.add}` : 'with a ₹299 design · ₹0 with a free design'}</small></p>
                <p className="plan__best"><b>Best for:</b> {p.best}</p>
                <ul>{p.lines.map((l) => <li key={l}>{l}</li>)}</ul>
                <a href={app.startFree} className={`btn ${p.star ? '' : 'btn--ghost'}`}>Start with {p.name} <Arrow /></a>
              </li>
            ))}
          </ol>
          <p className="note">Each guest or family on your list counts once and gets their own link. Guests who reply through your shared link count too.</p>
        </div>
      </section>

      <section className="section night grain" aria-labelledby="matrix-title">
        <div className="wrap matrix">
          <div>
            <h2 id="matrix-title" className="h1">Prices for every <em>kind of design</em></h2>
            <p className="muted">Each design’s badge says whether it’s Free, Premium, Royal or Signature. Find its row for what each package costs on it.</p>
          </div>
          <div className="matrix__table" role="region" aria-label="Price by design tier" tabIndex={0}>
            <table>
              <thead><tr><th scope="col">Design</th>{PLANS.map((p) => <th key={p.name} scope="col">{p.name}</th>)}</tr></thead>
              <tbody>
                {MATRIX.map(([tier, base]) => (
                  <tr key={tier}>
                    <th scope="row"><span className={`tier tier--${tier.toLowerCase()}`}>{tier}</span></th>
                    {PLANS.map((p) => <td key={p.name} className="num">{inr(base + p.add)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section surface-paper" aria-labelledby="know-title">
        <div className="wrap know">
          <div>
            <h2 id="know-title" className="h2">Good to <em>know</em></h2>
            <ul className="know__list">
              <li>Prices are in rupees and include any taxes. You get a receipt for every payment.</li>
              <li>Pay by UPI, card or netbanking, securely through Razorpay.</li>
              <li>Start free and move up later: you pay only the difference.</li>
              <li>Full refund within 7 days if no guest has opened your invitation yet. <Link href="/refunds/" className="link">Refund policy <Arrow /></Link></li>
            </ul>
            <p className="muted">Have a code? <Link href="/offers/" className="link">See current offers <Arrow /></Link></p>
          </div>
          <div>
            <h2 className="h2">Questions about <em>pricing</em></h2>
            <Faq items={FAQ} />
          </div>
        </div>
      </section>
    </>
  );
}
