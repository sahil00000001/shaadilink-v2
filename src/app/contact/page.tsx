import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import Link from '@/components/IntentLink';
import PageIntro from '@/components/PageIntro';
import { Arrow, External } from '@/components/Brand';
import { SITE, app } from '@/lib/site';

export const metadata: Metadata = withOg({
  title: 'Contact us',
  description: 'Questions about your invitation, a payment or your data? Write to us and a person will reply.',
  alternates: { canonical: '/contact/' },
});

export default function ContactPage() {
  return (
    <>
      <PageIntro
        crumbs={[{ name: 'Contact', href: '/contact/' }]}
        eyebrow="Contact"
        title="Write to us. *A person will reply.*"
        lead="Questions about your invitation, a payment or your data — we read every message."
      />
      <section className="section section--tight surface-paper" aria-label="Ways to reach us">
        <div className="wrap contact">
          <div className="contact__main">
            <p className="label">Email</p>
            <a className="contact__email" href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>
            <p className="muted">We reply within 3 working days, and within 1 working day about a payment.</p>
            <div className="contact__make">
              <h2 className="h3">Short on time? <em>We’ll make it for you.</em></h2>
              <p className="muted">Send us your names, dates and venues and we’ll set up your invitation for you to check.</p>
              <a href={app.concierge} className="btn">Send us your details <Arrow /></a>
            </div>
          </div>
          <div className="contact__side">
            <div>
              <h2 className="label">Help us help you quickly</h2>
              <ul className="contact__list">
                <li>The link to your invitation, such as /i/anaya-weds-vihaan.</li>
                <li>For a payment, the payment ID from your receipt.</li>
                <li>The phone number or email you sign in with.</li>
              </ul>
            </div>
            <div>
              <h2 className="label">Before you write</h2>
              <ul className="contact__links">
                <li><Link href="/refunds/">Payments, cancelling and refunds <Arrow /></Link></li>
                <li><Link href="/privacy/">Your data, and deleting it <Arrow /></Link></li>
                <li><Link href="/terms/">The rules for using the site <Arrow /></Link></li>
                <li><Link href="/pricing/">What each package costs <Arrow /></Link></li>
              </ul>
            </div>
            <div>
              <h2 className="label">Follow along</h2>
              <ul className="contact__links">
                <li><a href={SITE.social.instagram} target="_blank" rel="noopener">Instagram <External /></a></li>
                <li><a href={SITE.social.whatsapp} target="_blank" rel="noopener">WhatsApp channel <External /></a></li>
                <li><a href={SITE.social.youtube} target="_blank" rel="noopener">YouTube <External /></a></li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
