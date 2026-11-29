import Link from '@/components/IntentLink';
import Art from '../Art';
import DesignCard from '../DesignCard';
import { Arrow } from '../Brand';
import { Split, Em } from '../Text';
import { app, LANGUAGES } from '@/lib/site';
import { KIND_META, occasionName } from '@/lib/taxonomy';
import type { Design } from '@/lib/catalog';
import V3D from './V3D';

/* ---------------------------------------------------------------- threshold */
export function Manifesto() {
  const text =
    'Long before the music, there is a doorway. A string of mango leaves above it, rangoli at the step, someone waiting to say come in. ShaadiLink makes invitations that open the same way — painted by hand, opened with a tap, and one link that ties every ritual, every family and every guest together.';
  const emph = new Set(['doorway.', 'come', 'in.', 'together.']);
  return (
    <section className="manifesto night grain" aria-label="Why ShaadiLink">
      <V3D kind="rangoli" />
      <V3D kind="diya" />
      <Garland />
      <div className="wrap manifesto__inner">
        <p className="label">The threshold</p>
        <p className="manifesto__text">
          {text.split(' ').map((w, i) => (
            <span key={i} className={`mw${emph.has(w) ? ' mw--em' : ''}`}>{w} </span>
          ))}
        </p>
      </div>
    </section>
  );
}

function Garland() {
  const leaves = Array.from({ length: 17 }, (_, i) => i);
  return (
    <div className="garland" aria-hidden="true">
      <svg viewBox="0 0 1600 140" preserveAspectRatio="none">
        <path className="garland__swag" d="M0 18 C 400 120, 1200 120, 1600 18" fill="none" stroke="currentColor" strokeWidth="1.5" />
        {leaves.map((i) => {
          const t = (i + 1) / (leaves.length + 1);
          // point on the cubic swag
          const x = 1600 * t;
          const y = 18 * (1 - t) ** 3 + 3 * 120 * t * (1 - t) ** 2 + 3 * 120 * t * t * (1 - t) + 18 * t ** 3;
          const marigold = i % 2 === 1;
          return marigold ? (
            <g key={i} className="garland__leaf" transform={`translate(${x} ${y})`}>
              <line y2="16" stroke="currentColor" strokeWidth="1" />
              <circle cy="24" r="8" className="garland__bloom" />
            </g>
          ) : (
            <g key={i} className="garland__leaf" transform={`translate(${x} ${y})`}>
              <path d="M0 0 C 9 12, 9 30, 0 42 C -9 30, -9 12, 0 0 Z" className="garland__mango" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------- bands */
/** Two rows of huge words sliding in opposite directions as you scroll (motion.css). Decorative. */
export function Band({ a, b, night }: { a: string[]; b: string[]; night?: boolean }) {
  const row = (words: string[], cls: string) => (
    <div className={`band__row ${cls}`}>
      {[0, 1, 2].flatMap((k) => words.map((w, i) => <span key={`${k}-${i}`} className={/[^\u0000-ɏ]/.test(w) ? 'native' : undefined}>{w}</span>))}
    </div>
  );
  return (
    <div className={`band${night ? ' band--night' : ''}`} aria-hidden="true">
      <V3D kind={night ? 'stars' : 'thread'} />
      {row(a, 'band__row--a')}
      {row(b, 'band__row--b')}
    </div>
  );
}

/* ----------------------------------------------------------------- openings */
const OPENING_NAMES: Record<string, string> = {
  'deco-gates': 'Deco gates',
  'chaand-dwar': 'The moon door',
  'mor-pankh': 'Peacock feather',
  'phoolon-ki-deewar': 'Wall of flowers',
  'pichwai-pat': 'Pichwai panels',
  'raag-dwar': 'Raag door',
};
export function Doorway({ gate, label }: { gate: string; label: string }) {
  // data-src: swapped in by the inline loader only when the section approaches
  // (native lazy-loading fetches them too early — they sit just below the hero)
  const src = (l: string) => `/media/openings/${gate}/${l}.webp`;
  return (
    <figure className="dw" data-reveal="">
      <div className="dw__frame">
        <img className="dw__beyond" data-src={src('beyond')} alt="" decoding="async" width={360} height={640} />
        <span className="dw__light" aria-hidden="true" />
        <div className="dw__door dw__door--l"><img data-src={src('door-left')} alt="" decoding="async" width={180} height={640} /></div>
        <div className="dw__door dw__door--r"><img data-src={src('door-right')} alt="" decoding="async" width={180} height={640} /></div>
        <img className="dw__arch" data-src={src('arch')} alt="" decoding="async" width={360} height={640} />
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
export function Openings() {
  return (
    <section className="openings surface-paper grain" aria-labelledby="openings-title" data-lazy="">
      <div className="openings__viewport">
        <V3D kind="petals" />
        <div className="wrap openings__head">
          <Split id="openings-title" text="More than two hundred ways *to open*" className="display" />
          <p className="lead">Gates part, curtains lift, ribbons untie, a flower blooms. Every design arrives with its own opening and music — or your song.</p>
        </div>
        <div className="openings__track">
          {Object.entries(OPENING_NAMES).map(([g, l]) => <Doorway key={g} gate={g} label={l} />)}
          <div className="openings__end">
            <p className="h3">Your guests tap once. <Em text="*The doors do the rest.*" /></p>
            <Link href="/sample/chaand-kalayein/" className="link">Open a live invitation <Arrow /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- collection */
export function Collection({ feature, columns, occasionCounts, total }: { feature: Design; columns: Design[][]; occasionCounts: [string, number][]; total: number }) {
  return (
    <section className="collection section night grain" aria-labelledby="collection-title">
      <V3D kind="bokeh" />
      <div className="wrap">
        <div className="shead">
          <V3D kind="arch" />
          <div>
            <p className="label eyebrow">The collection</p>
            <Split id="collection-title" text="Painted by hand, *chosen by families*" className="h1" />
          </div>
          <div className="shead__note">
            <p>Royal havelis, temple ghats, Madhubani fish, monsoon gardens. Tap a painting to see every page, or open it as your guests will.</p>
            <Link href="/designs/" className="link">See all {total} designs <Arrow /></Link>
          </div>
        </div>

        <div className="collection__grid">
          <article className="collection__feature">
            <Link href={`/designs/${feature.slug}/`} className="collection__feature-art doorway" data-reveal="" data-cursor="View">
              {feature.image ? <Art src={feature.image} alt={feature.alt} sizes="(max-width: 900px) 90vw, 36vw" /> : null}
            </Link>
            <div className="collection__feature-meta">
              <p className="label">Most chosen this season</p>
              <h3 className="h2"><Link href={`/designs/${feature.slug}/`}>{feature.name}</Link></h3>
              <p className="muted">{feature.alt.replace(/^[^:]+:\s*/, '').replace(/^Wedding invitation design\.\s*/, '')}</p>
              <div className="cluster">
                <a className="btn btn--brass btn--small" href={app.create(feature.slug, 'wedding')}>Use this design <Arrow /></a>
                <Link className="link" href={`/sample/${feature.slug}/`}>Live demo <Arrow /></Link>
              </div>
            </div>
          </article>
          {columns.map((col, i) => (
            <div key={i} className={`collection__col collection__col--${i}`} data-drift={[1, -0.6, 1.4][i]}>
              {col.map((d) => <DesignCard key={d.slug} d={d} occasion="wedding" sizes="(max-width: 900px) 45vw, 18vw" />)}
            </div>
          ))}
        </div>

        <nav className="collection__occasions" aria-label="Browse by occasion">
          <p className="label">Or start from the occasion</p>
          <ul>
            {occasionCounts.map(([slug, n]) => (
              <li key={slug}>
                <Link href={`/invitations/${slug}/`}>
                  <span>{occasionName(slug)}</span>
                  <sup className="num">{n}</sup>
                </Link>
              </li>
            ))}
            <li><Link href="/invitations/"><span>Every occasion</span> <Arrow /></Link></li>
          </ul>
        </nav>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------- album */
const FUNCTIONS = [
  { name: 'Haldi', when: 'Thu 11 Feb · 10:00 am', where: 'Courtyard, Shanti Niwas' },
  { name: 'Sangeet', when: 'Fri 12 Feb · 7:30 pm', where: 'The Lawn, Udaipur' },
  { name: 'Wedding', when: 'Sat 13 Feb · 9:41 pm', where: 'Lake Pavilion, Udaipur' },
  { name: 'Reception', when: 'Sun 14 Feb · 8:00 pm', where: 'Durbar Hall' },
];
export function Album({ trio }: { trio: Design[] }) {
  return (
    <section className="album surface-paper grain" aria-labelledby="album-title">
      <div className="album__stage">
        <V3D kind="plane" />
        <div className="wrap album__layout">
          <div className="album__intro">
            <p className="label eyebrow">How it works</p>
            <Split id="album-title" text="From names to *namaste* in four pages" className="h1" />
            <ol className="album__dots" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => <li key={i} data-on={i === 0 || undefined} />)}
            </ol>
            <V3D kind="seal" />
          </div>
          <div className="album__book">
            <article className="page" style={{ zIndex: 4 }}>
              <span className="page__shade" />
              <div className="page__text">
                <span className="page__num num">01</span>
                <h3 className="h2">Choose a painting</h3>
                <p>Search by occasion, tradition or mood. Open any design live before you decide.</p>
              </div>
              <div className="page__ui page__ui--fan">
                {trio.map((d, i) => (
                  <span key={d.slug} className="fan__card" style={{ ['--k' as string]: i - 1 }}>
                    {d.image ? <Art src={d.image} alt="" sizes="160px" /> : null}
                  </span>
                ))}
              </div>
            </article>
            <article className="page" style={{ zIndex: 3 }}>
              <span className="page__shade" />
              <div className="page__text">
                <span className="page__num num">02</span>
                <h3 className="h2">Write it once</h3>
                <p>Names in any script, every function with its time and map. Two languages can share one card.</p>
              </div>
              <div className="page__ui page__ui--form">
                <div className="mini-field"><span>Names</span><b>Anaya &amp; Vihaan</b><i className="native" lang="hi">अनाया संग विहान</i></div>
                <ul className="mini-fns">
                  {FUNCTIONS.map((f) => (
                    <li key={f.name}><b>{f.name}</b><span>{f.when}</span></li>
                  ))}
                </ul>
              </div>
            </article>
            <article className="page" style={{ zIndex: 2 }}>
              <span className="page__shade" />
              <div className="page__text">
                <span className="page__num num">03</span>
                <h3 className="h2">Send one link</h3>
                <p>Each guest gets their own link on WhatsApp, plus a full-HD video for Status, Reels and Stories.</p>
              </div>
              <div className="page__ui page__ui--chat">
                <div className="bubble">
                  <p>Namaste Mehra ji 🙏 Anaya and Vihaan are getting married on 13 February. Your invitation is here:</p>
                  <div className="bubble__card">
                    <span className="bubble__thumb">{trio[0]?.image ? <Art src={trio[0].image} alt="" sizes="96px" /> : null}</span>
                    <span><b>Anaya &amp; Vihaan</b><small>Tap to open your invitation</small></span>
                  </div>
                </div>
                <div className="bubble bubble--me"><p>We’ll be there! ✨</p></div>
              </div>
            </article>
            <article className="page" style={{ zIndex: 1 }}>
              <span className="page__shade" />
              <div className="page__text">
                <span className="page__num num">04</span>
                <h3 className="h2">Know who’s coming</h3>
                <p>See who opened it and who said yes, with head counts for every function and a list to download.</p>
              </div>
              <div className="page__ui page__ui--rsvp">
                <ul className="mini-counts">
                  <li><b className="num">42</b><span>Haldi</span></li>
                  <li><b className="num">118</b><span>Sangeet</span></li>
                  <li><b className="num">236</b><span>Wedding</span></li>
                </ul>
                <ul className="mini-guests">
                  <li><span>Kapoor family</span><em className="yes">4 coming</em></li>
                  <li><span>Iyer ji</span><em className="yes">2 coming</em></li>
                  <li><span>Rhea and Kabir</span><em>Opened</em></li>
                  <li><span>Sethi nani</span><em className="yes">1 coming</em></li>
                </ul>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- features */
const FEATURES: { t: string; d: string }[] = [
  { t: 'See it before you pay', d: 'Every change shows at once, exactly as guests will see it on a phone. Open any design as a live invitation first.' },
  { t: 'Free to start, pay when you send', d: 'Make the whole invitation free, video included. Keep editing after it is live; the link never changes.' },
  { t: 'One link for every function', d: 'Each function with its map and add-to-calendar, a countdown, and replies in one tap.' },
  { t: 'Ready for WhatsApp and Instagram', d: 'Every guest gets their own link, and a full-HD video of your invitation is ready for Status, Reels and Stories.' },
  { t: 'Guests in minutes', d: 'Import phone contacts or an Excel sheet — or photograph a handwritten list and AI reads it for you.' },
  { t: 'Know who is coming', d: 'Who opened it, who is coming, head counts for each function, a list to download, and co-hosts to help.' },
  { t: 'Save the date and thank you', d: 'Matching cards in the same design, ready to send before and after the day.' },
  { t: 'Your photos, framed', d: 'Photos sit in the design’s own frames; guests share theirs after the day.' },
  { t: 'Show your family first', d: 'Send a preview to family before guests see it. Your link is made from your names, even typed in Hindi.' },
];
export function Features() {
  return (
    <section className="features section night grain" aria-labelledby="features-title">
      <V3D kind="lanterns" />
      <div className="wrap">
        <div className="features__lang" aria-label="Card languages">
          <V3D kind="glyphs" />
          <p className="label">In your language — or two on one card</p>
          <p className="features__names" aria-hidden="true">
            {LANGUAGES.map((l, i) => (
              <span key={l.code} lang={l.code} style={{ ['--k' as string]: i }} className={l.code === 'en' ? '' : 'native'}>{l.sample}</span>
            ))}
          </p>
          <p className="sr-only">Cards can be made in English, Hindi, Marathi, Gujarati, Bengali or Tamil, with names typed in any script.</p>
          <ul className="features__langs">{LANGUAGES.map((l) => <li key={l.code} lang={l.code}>{l.label}</li>)}</ul>
        </div>

        <div className="shead">
          <Split id="features-title" text="Everything an invitation *needs*" className="h1" />
          <p className="shead__note">Easy to make, easy to send, and easy for every guest to open — on any phone, without an app.</p>
        </div>
        <ol className="findex">
          {FEATURES.map((f, i) => (
            <li key={f.t} className="findex__row" data-reveal="">
              <span className="findex__num num">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="findex__title">{f.t}</h3>
              <p className="findex__desc">{f.d}</p>
              <span className="findex__line draw-line" aria-hidden="true" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- traditions */
export function Traditions({ ceremonies }: { ceremonies: Record<string, string[]> }) {
  return (
    <section className="traditions section surface-paper grain" aria-labelledby="traditions-title">
      <V3D kind="toran" />
      <div className="wrap">
        <div className="shead">
          <div>
            <p className="label eyebrow">Traditions</p>
            <Split id="traditions-title" text="Your family’s way, *in its own words*" className="h1" />
          </div>
          <p className="shead__note">Each kind of wedding brings its own ceremony names, blessing, language and paintings. Change any of it in the editor.</p>
        </div>
        <ul className="tindex">
          {Object.entries(KIND_META).map(([slug, k], i) => (
            <li key={slug} data-reveal="" className="rise" style={{ ['--d' as string]: `${i * 40}ms` }}>
              <Link href={`/invitations/wedding/${slug}/`} className="tindex__link">
                <span className={`tindex__native ${slug === 'modern' ? '' : 'native'}`} lang={k.lang} dir={k.lang === 'ur' ? 'rtl' : undefined}>{k.native}</span>
                <span className="tindex__name">{k.name}</span>
                <span className="tindex__rites">{(ceremonies[slug] || []).slice(0, 4).join(' · ')}</span>
                <Arrow className="arrow tindex__arrow" />
              </Link>
            </li>
          ))}
        </ul>
        <V3D kind="lotus" />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ pricing */
export function PricingBand() {
  const plans = [
    { name: 'Basic', price: 299, note: 'Free with a free design', lines: ['Up to 100 guests or families', 'No watermark', 'Every function, with replies'] },
    { name: 'Celebration', price: 399, note: 'Recommended for weddings', lines: ['Up to 500 guests or families', 'WhatsApp video for Status and Reels', 'Two card languages'], star: true },
    { name: 'Grand', price: 499, note: 'For big multi-day weddings', lines: ['Unlimited guests', 'A video for every function', 'Save the date and thank-you cards'] },
  ];
  return (
    <section className="pband section night grain" aria-labelledby="pband-title">
      <div className="wrap">
        <div className="shead">
          <Split id="pband-title" text="One price per invitation. *No subscription.*" className="h1" />
          <div className="shead__note">
            <p>Make it free and share it free. Choose a package only when you want no watermark, the video or more invites. Prices shown on a Premium design.</p>
            <Link href="/pricing/" className="link">Compare every package <Arrow /></Link>
          </div>
        </div>
        <ul className="pband__plans">
          {plans.map((p) => (
            <li key={p.name} className={`pband__plan${p.star ? ' is-star' : ''}`} data-reveal="">
              {p.star ? <><V3D kind="foil" /><V3D kind="rings" /></> : null}
              <p className="label">{p.note}</p>
              <h3 className="h2">{p.name}</h3>
              <p className="pband__price"><span className="num">₹{p.price}</span><small>once, per invitation</small></p>
              <ul>{p.lines.map((l) => <li key={l}>{l}</li>)}</ul>
            </li>
          ))}
        </ul>
        <div className="pband__help">
          <div>
            <h3 className="h3">Short on time? <Em text="*We’ll make it for you.*" /></h3>
            <p className="muted">Send us your names, dates and venues and we’ll set up your invitation for you to check.</p>
          </div>
          <a href={app.concierge} className="btn btn--ghost">Send us your details <Arrow /></a>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- final call */
export function FinalCall() {
  return (
    <section className="finale night grain" aria-labelledby="finale-title">
      <V3D kind="fireworks" />
      <V3D kind="infinity" />
      <div className="finale__arch" aria-hidden="true"><span /></div>
      <div className="wrap finale__inner">
        <Split id="finale-title" text="Your doorway is *ready*" className="display" />
        <p className="lead">Pick a painted design, add your names and dates, and send one link — before the chai cools.</p>
        <div className="cluster">
          <a href={app.startFree} className="btn">Begin your invitation <Arrow /></a>
          <Link href="/designs/" className="btn btn--ghost">Browse every design</Link>
        </div>
        <ul className="finale__ticks">
          <li>No app for guests</li><li>Every function in one link</li><li>Change details any time</li>
        </ul>
      </div>
      <V3D kind="shower" />
    </section>
  );
}
