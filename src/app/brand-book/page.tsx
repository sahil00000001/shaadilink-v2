import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import PageIntro from '@/components/PageIntro';
import { Logo, Wordmark } from '@/components/Brand';
import { SITE } from '@/lib/site';

export const metadata: Metadata = withOg({
  title: 'Brand book',
  description: 'The ShaadiLink identity: name, mark, colour, type and motion, and why.',
  alternates: { canonical: '/brand-book/' },
  robots: { index: false, follow: true },
});

const MEANING = [
  { k: 'Shaadi', v: 'The wedding, in the word every Indian family uses for it, across languages and regions.' },
  { k: 'Link', v: 'Twice over: the one link that carries every function to every guest on WhatsApp, and the bond that ties two families together.' },
  { k: 'Infinity', v: 'Gold and crimson loops crossing into one line. Two families, heritage and sindoor, joined for good.' },
  { k: 'Lotus', v: 'Rising from the crossing: an auspicious beginning, the first blessing on every card.' },
];
const COLORS = [
  { name: 'ShaadiLink crimson', hex: '#A31634', role: 'From the logo. Calls to action; accent text on paper (6.6:1)' },
  { name: 'Crimson light', hex: '#E0566C', role: 'Accent text on night surfaces (5.2:1)' },
  { name: 'ShaadiLink gold', hex: '#BB9A5B', role: 'From the logo. Foil, rules, the garland' },
  { name: 'Gold deep', hex: '#7A5C2B', role: 'Gold text on paper (5.3:1)' },
  { name: 'Cream', hex: '#FAF4E8', role: 'From the logo. Raised paper, the logo’s own ground' },
  { name: 'Ivory', hex: '#F4ECDD', role: 'Paper surfaces' },
  { name: 'Kohl', hex: '#12100D', role: 'Candle-lit night surfaces; text on paper' },
  { name: 'Mehendi', hex: '#6B7445', role: 'Confirmations, the garland’s leaves' },
];
const MOTION = [
  ['Signature', 'The doorway reveal: imagery rises into an arch-topped opening. One curve, used everywhere the brand appears.'],
  ['Special moment', 'The hero gate: the product’s painted doors open in WebGL, petals pour out on a gust, and scroll carries you through the arch. Used once.'],
  ['Background', 'Gold dust rising and paper grain. The background is never still, and never louder than the words.'],
  ['Transitions', 'Push-through (hero), pinned travel (openings), page-turn (how it works). Never a section that simply fades.'],
  ['Type', 'Words rise out of a mask, in sentence case, with no automatic full stops. Emphasis takes one form only: italic crimson.'],
  ['Restraint', 'Reduced motion gets the same story without movement; phones get lighter scenes; nothing blocks reading.'],
];

export default function BrandBook() {
  return (
    <>
      <PageIntro
        night
        crumbs={[{ name: 'Brand book', href: '/brand-book/' }]}
        eyebrow="Brand book · v2"
        title="Two families, one link, *forever*"
        lead="The ShaadiLink identity (name, mark, colour, type and motion) and how the platform carries it."
      />
      <section className="section surface-paper" aria-labelledby="mark-title">
        <div className="wrap bb-mark">
          <div>
            <h2 id="mark-title" className="h1">The name and <em>the mark</em></h2>
            <dl className="bb-motion">
              {MEANING.map((m) => <div key={m.k}><dt className="h3">{m.k}</dt><dd className="muted">{m.v}</dd></div>)}
            </dl>
          </div>
          <div className="bb-mark__show">
            <Logo width={420} />
            <Wordmark height={44} />
          </div>
        </div>
      </section>
      <section className="section night grain" aria-labelledby="rev-title">
        <div className="wrap bb-mark">
          <div>
            <h2 id="rev-title" className="h1">On <em>night</em></h2>
            <p className="muted">On kohl surfaces, “Shaadi” turns cream so the name reads at every size. The mark keeps its gold and crimson everywhere: it is never recoloured, outlined or set on a busy image.</p>
          </div>
          <div className="bb-mark__show">
            <Logo width={420} reverse />
            <Wordmark height={44} />
          </div>
        </div>
      </section>
      <section className="section surface-paper" aria-labelledby="color-title">
        <div className="wrap">
          <h2 id="color-title" className="h1">Crimson, gold <em>and cream</em></h2>
          <p className="lead">Taken straight from the logo, set on candle-lit kohl and ivory paper. Crimson is the one voice that asks you to act; gold is light, never decoration.</p>
          <ul className="bb-colors">
            {COLORS.map((c) => (
              <li key={c.hex}>
                <span className="bb-colors__chip" style={{ background: c.hex }} />
                <b>{c.name}</b>
                <code>{c.hex}</code>
                <span className="muted">{c.role}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="section night grain" aria-labelledby="type-title">
        <div className="wrap bb-type">
          <h2 id="type-title" className="h1">Type</h2>
          <div>
            <p className="bb-type__display">Instrument Serif: <em>a tall editorial voice</em></p>
            <p className="muted">Display and headlines. Its high-contrast serif sits naturally beside the logo’s wordmark, and its true italic carries emphasis.</p>
          </div>
          <div>
            <p className="bb-type__sans">Manrope: clear and warm, technical where it needs to be</p>
            <p className="muted">Interface, body and labels. Labels are set in caps with wide tracking. Indic scripts fall back to each device’s native serif so every family reads its own language.</p>
          </div>
        </div>
      </section>
      <section className="section surface-paper" aria-labelledby="motion-title">
        <div className="wrap">
          <h2 id="motion-title" className="h1">Motion <em>language</em></h2>
          <dl className="bb-motion">
            {MOTION.map(([t, d]) => <div key={t}><dt className="h3">{t}</dt><dd className="muted">{d}</dd></div>)}
          </dl>
        </div>
      </section>
      <section className="section section--tight night grain" aria-label="Credits">
        <div className="wrap bb-credit">
          <p className="label">Brand and creative direction</p>
          <p className="h2">{SITE.credits.creativeDirection}</p>
          <a className="link" href={`mailto:${SITE.credits.email}`}>{SITE.credits.email}</a>
        </div>
      </section>
    </>
  );
}
