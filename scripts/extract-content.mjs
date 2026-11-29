/**
 * Content extractor — reads the HTTrack mirror of the current production site
 * and writes structured JSON that the v2 front-end renders.
 *
 * Nothing from the old visual layer (classes, markup, styles) is carried over:
 * only product data (designs, occasions, traditions, pricing copy, help
 * articles, legal text) and the links into the existing app.
 *
 *   MIRROR=../www.shubhinvitations.com node scripts/extract-content.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'node-html-parser';

const ROOT = path.resolve(process.env.MIRROR || '../www.shubhinvitations.com');
const MEDIA_ROOT = path.resolve(ROOT, '..', 'media.shubhinvitations.com');
const OUT = path.resolve('src/content');
const PROD = 'https://www.shubhinvitations.com';
fs.mkdirSync(OUT, { recursive: true });

const read = (rel) => parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const clean = (s = '') => s.replace(/\s+/g, ' ').trim();
const exists = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };

/* ------------------------------------------------------------------ links */
const V2_STATIC = new Set(['', 'designs', 'invitations', 'pricing', 'offers', 'contact', 'privacy', 'terms', 'refunds', 'blog']);
/** Map a link found in a mirrored page to a v2 route or to the production app. */
function mapHref(href, fromRel) {
  if (!href) return null;
  if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return href;
  if (/^https?:\/\//.test(href)) {
    const u = new URL(href);
    if (u.hostname.endsWith('shubhinvitations.com')) {
      // app routes stay on the production app; strip mirror noise
      return `${PROD}${u.pathname}${u.search}`;
    }
    return href;
  }
  // relative link inside the mirror
  const [p, q = ''] = href.split('?');
  const [pathPart, hash = ''] = p.split('#');
  const abs = path.posix.normalize(path.posix.join(path.posix.dirname(fromRel.replace(/\\/g, '/')), pathPart));
  let route = abs.replace(/\.html$/, '').replace(/(^|\/)index$/, '');
  // hashed query variants ("designs0049") collapse to their base route
  route = route.replace(/^(designs|bn\/designs|hi\/designs)[0-9a-f]{4}$/, '$1');
  const seg = route.split('/');
  const h = hash ? `#${hash}` : '';
  if (V2_STATIC.has(route)) return `/${route}${h}`;
  if (seg[0] === 'blog' && seg.length === 2) return `/blog/${seg[1]}${h}`;
  if (seg[0] === 'invitations' && seg.length >= 2) return `/${route}${h}`;
  if (seg[0] === 'traditions' && seg.length === 2) return `/${route}${h}`;
  if (seg[0] === 'sample') return `/sample/${seg[1].replace(/[0-9a-f]{4}$/, '')}`;
  // anything else (other locales, help pages) lives on production
  return `${PROD}/${route}${q ? `?${q}` : ''}${h}`;
}

/* ---------------------------------------------------------------- sanitize */
const ALLOWED = new Set(['h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'a', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'br', 'dl', 'dt', 'dd', 'span']);
const DROP = new Set(['script', 'style', 'svg', 'button', 'noscript', 'img', 'picture', 'form', 'input', 'nav']);
function sanitize(node, fromRel) {
  let out = '';
  for (const n of node.childNodes) {
    if (n.nodeType === 3) { out += n.rawText; continue; }
    if (n.nodeType !== 1) continue;
    const tag = n.rawTagName?.toLowerCase();
    if (!tag || DROP.has(tag)) continue;
    const inner = sanitize(n, fromRel);
    if (tag === 'aside') { out += `<aside class="callout">${inner}</aside>`; continue; }
    if (tag === 'section' || tag === 'div' || tag === 'header' || tag === 'figure' || tag === 'figcaption') { out += inner; continue; }
    if (!ALLOWED.has(tag)) { out += inner; continue; }
    if (tag === 'span') { out += inner; continue; }
    if (tag === 'a') {
      const href = mapHref(n.getAttribute('href'), fromRel);
      const ext = href && /^https?:/.test(href) && !href.startsWith(PROD);
      out += href ? `<a href="${href}"${ext ? ' rel="noopener" target="_blank"' : ''}>${inner}</a>` : inner;
      continue;
    }
    if (tag === 'h2' || tag === 'h3') {
      const id = n.getAttribute('id');
      out += `<${tag}${id ? ` id="${id}"` : ''}>${inner}</${tag}>`;
      continue;
    }
    if (tag === 'ul' || tag === 'ol') {
      const copy = n.querySelectorAll('button').some((b) => /copy/i.test(b.text));
      out += `<${tag}${copy ? ' class="copy-list"' : ''}>${inner}</${tag}>`;
      continue;
    }
    out += tag === 'br' ? '<br>' : `<${tag}>${inner}</${tag}>`;
  }
  return out.replace(/\s{2,}/g, ' ');
}

function jsonLd(root) {
  const items = [];
  for (const s of root.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const j = JSON.parse(s.rawText);
      items.push(...(j['@graph'] || [j]));
    } catch { /* ignore */ }
  }
  return items;
}
const faqOf = (root) => {
  const f = jsonLd(root).find((x) => x['@type'] === 'FAQPage');
  return f ? f.mainEntity.map((q) => ({ q: clean(q.name), a: clean(q.acceptedAnswer?.text) })) : [];
};
const crumbOf = (root, fallback) => {
  const nav = root.querySelectorAll('nav').find((n) => /breadcrumb/i.test(n.getAttribute('aria-label') || ''));
  const items = nav ? nav.querySelectorAll('li').map((l) => clean(l.text)).filter(Boolean) : [];
  return items[items.length - 1] || fallback;
};
const meta = (root) => ({
  title: clean(root.querySelector('title')?.text).replace(/\s*·\s*Shubh Invitation$/, ''),
  description: clean(root.querySelector('meta[name="description"]')?.getAttribute('content')),
});

/* ----------------------------------------------------------------- designs */
const designs = new Map();
const media = new Set();

function fallbackImage(slug) {
  const base = slug.replace(/-scene$/, '');
  for (const c of [`cards/${base}/scene.webp`, `cards/${base}/cover.webp`, `cards/${base}/couple-two.webp`, `suites/${base}/centre.webp`, `suites/${base}/wedding.webp`]) {
    if (exists(path.join(MEDIA_ROOT, c))) return c;
  }
  return null;
}
function resolveImage(src, fromRel) {
  if (!src || src.includes('stand-in')) return null;
  // next/image proxies: decode the original media URL
  if (src.includes('url=')) {
    const u = decodeURIComponent(src.split('url=')[1].split('&')[0]);
    const rel = u.replace(/^https?:\/\/media\.shubhinvitations\.com\//, '');
    const local = path.join(MEDIA_ROOT, rel);
    if (exists(local)) return rel;
    const proxied = path.resolve(path.join(ROOT, path.dirname(fromRel)), src.split('?')[0]);
    if (exists(proxied)) return `@mirror/${path.relative(ROOT, proxied).replace(/\\/g, '/')}#${rel}`;
    return null;
  }
  const abs = path.resolve(path.join(ROOT, path.dirname(fromRel)), src.split('?')[0]);
  if (!exists(abs)) return null;
  const relMedia = path.relative(MEDIA_ROOT, abs).replace(/\\/g, '/');
  return relMedia.startsWith('..') ? null : relMedia;
}

function harvestDesigns(rel, tag = {}) {
  const root = read(rel);
  const order = [];
  for (const art of root.querySelectorAll('article[data-design]')) {
    const slug = art.getAttribute('data-design');
    const img = art.querySelector('img');
    const priceP = art.querySelector('[data-design-price]');
    const tier = priceP?.getAttribute('data-tier') || 'free';
    const priceTxt = clean(priceP?.text || '');
    const price = Number((priceTxt.match(/₹\s?([\d,]+)/) || [])[1]?.replace(/,/g, '') || 0);
    const occ = (art.querySelector('[data-occasions]')?.getAttribute('data-occasions') || '').split(/\s+/).filter(Boolean);
    const demo = art.querySelector('a[data-live-demo]');
    const create = art.querySelector('a[data-photos]')?.getAttribute('href') || art.querySelector('a[data-design-picture]')?.getAttribute('href');
    const pic = art.querySelector('a[data-design-picture]');
    const formatLabel = clean(pic?.querySelectorAll('span.truncate').map((s) => s.text).join(' ') || '');
    const image = resolveImage(img?.getAttribute('src'), rel) || fallbackImage(slug);
    const name = clean(art.querySelector('h3')?.text) || clean(demo?.getAttribute('aria-label')?.replace(/^Live demo:\s*/, ''));
    const prev = designs.get(slug);
    const d = prev || {
      slug,
      name,
      format: art.getAttribute('data-format'),
      formatLabel: formatLabel && !/trending/i.test(formatLabel) ? formatLabel : ({ scene: 'Scene · 1 page', story: 'Story · 9 pages', card: '3D card' }[art.getAttribute('data-format')] || ''),
      tier,
      price,
      occasions: occ,
      alt: clean(img?.getAttribute('alt')),
      image,
      create: create ? `${PROD}/create/${slug}` : null,
      demo: !!demo,
      trending: false,
      collections: [],
      weddingKinds: [],
    };
    if (!d.image && image) d.image = image;
    if (art.querySelector('[data-trending]')) d.trending = true;
    if (tag.collection && !d.collections.includes(tag.collection)) d.collections.push(tag.collection);
    if (tag.kind && !d.weddingKinds.includes(tag.kind)) d.weddingKinds.push(tag.kind);
    for (const o of occ) if (!d.occasions.includes(o)) d.occasions.push(o);
    designs.set(slug, d);
    if (!order.includes(slug)) order.push(slug);
  }
  return order;
}

/* ------------------------------------------------------------- collections */
// The mirror only holds the collection shelves (name, blurb, count, cover);
// membership is filtered client-side by the live API. v2 maps designs to
// collections with a documented keyword rule — production should swap this
// for the catalogue's own collection field.
const COLLECTION_RULES = {
  'royal-wedding': /palace|fort|haveli|maharaj|royal|rajwada|mahal|darbar|durbar|elephant|haathi|savari|rajbari|wada/i,
  nawabi: /mughal|nikah|walima|awadh|sufi|nawab|jaali|qawwali|urdu|chandni|noor|bagh/i,
  divine: /temple|ghat|ganesh|krishna|sacred|deity|kalash|puja|shiva|kashi|lotus pond|diya|aarti|gopuram|kovil/i,
  'folk-art': /madhubani|warli|gond|pichwai|kalamkari|folk|pattachitra|kalighat|mural|cheriyal|aipan|bhil|mandana|phad|alpana|kantha/i,
  'silk-thread': /patola|bandhani|phulkari|kanjivaram|silk|kundan|zari|ikat|chanderi|paithani|kasavu|leheriya|jamawar|embroider|thread/i,
  garden: /gulmohar|roses|rose garden|jasmine|peon|garden|blossom|champa|lilies|bougainvillea/i,
  destination: /beach|backwater|mountain|lake|sea|desert|hill|dune|island|snow|valley|coast|river|tea garden/i,
  modern: /minimal|modern|clean|line art|geometric|deco|monogram/i,
  'love-story': /save the date|romantic|love|couple|first meeting|proposal/i,
  functions: /haldi|mehendi|mehndi|sangeet|roka|vidaai|baraat|dholki|tilak|turmeric|henna/i,
};
const OCCASION_COLLECTIONS = {
  functions: ['haldi', 'mehendi', 'sangeet', 'roka'],
  'little-wonders': ['birthday'],
  baby: ['baby-shower', 'naming-ceremony', 'annaprashan', 'christening'],
  milestones: ['anniversary', 'retirement', 'housewarming'],
  festivals: ['diwali', 'eid', 'holi', 'navratri', 'onam', 'christmas', 'lohri', 'janmashtami', 'ganesh-chaturthi', 'raksha-bandhan', 'karva-chauth', 'gudi-padwa', 'baisakhi', 'bihu', 'sankranti'],
  parties: ['party', 'reunion', 'farewell-party', 'graduation'],
  business: ['shop-opening', 'launch'],
};
const collections = [];
{
  const root = read('designs.html');
  for (const a of root.querySelectorAll('a')) {
    const href = a.getAttribute('href') || '';
    const m = href.match(/^(designs[0-9a-f]{4}\.html)\?collection=([\w-]+)/);
    if (!m || collections.find((c) => c.slug === m[2])) continue;
    // tile text lives in leaf spans: "Collection" · name · blurb · "N designs"
    const leaves = a.querySelectorAll('*').filter((n) => !n.childNodes.some((c) => c.nodeType === 1) && clean(n.text)).map((n) => clean(n.text));
    const li = leaves.indexOf('Collection');
    const name = li >= 0 ? leaves[li + 1] : clean(a.querySelector('h3')?.text || '');
    const blurb = li >= 0 ? leaves[li + 2] : '';
    const count = Number((clean(a.text).match(/(\d+) designs/) || [])[1] || 0);
    const cover = resolveImage(a.querySelector('img')?.getAttribute('src'), 'designs.html');
    collections.push({ slug: m[2], name, blurb, count, cover, designs: [] });
  }
  harvestDesigns('designs.html');
}

/* ----------------------------------------------------------- classic cards */
const CLASSIC = ['alpona', 'bandhani', 'emerald', 'gopuram', 'kasavu', 'marigold', 'monogram', 'paithani', 'phulkari', 'rangmahal', 'rose', 'scroll'];
const classics = CLASSIC.map((k) => {
  const root = read(`designs/${k}.html`);
  return { key: k, name: clean(root.querySelector('h1')?.text), description: meta(root).description };
});

/* ---------------------------------------------------------- wedding kinds */
const weddingKinds = [];
for (const f of fs.readdirSync(path.join(ROOT, 'invitations/wedding')).filter((f) => f.endsWith('.html'))) {
  const rel = `invitations/wedding/${f}`;
  const root = read(rel);
  const slug = f.replace('.html', '');
  // the page's h1 carries the native-script label as a separate span; keep the English heading
  const h1 = clean(root.querySelector('h1')?.text).replace(/^[^ -ɏ]+(?=[A-Z])/u, '').trim();
  const intro = clean(root.querySelector('h1')?.parentNode?.querySelectorAll('p').map((p) => p.text).find((t) => clean(t).length > 40) || '');
  weddingKinds.push({ slug, h1, intro, ...meta(root), faq: faqOf(root), designs: harvestDesigns(rel, { kind: slug }) });
}

/* --------------------------------------------------------------- occasions */
const occasions = [];
for (const f of fs.readdirSync(path.join(ROOT, 'invitations')).filter((f) => f.endsWith('.html'))) {
  const rel = `invitations/${f}`;
  const root = read(rel);
  const slug = f.replace('.html', '');
  const h1 = root.querySelector('h1');
  const intro = clean(h1?.parentNode?.querySelectorAll('p').map((p) => clean(p.text)).find((t) => t.length > 40) || '');
  const crumb = crumbOf(root, slug);
  // wedding page: "Choose your wedding" kinds
  const kinds = [];
  if (slug === 'wedding') {
    for (const a of root.querySelectorAll('a')) {
      const href = a.getAttribute('href') || '';
      const m = href.match(/^wedding\/([\w-]+)\.html$/);
      if (!m || kinds.find((k) => k.slug === m[1])) continue;
      const parts = a.querySelectorAll('p, span, h3').map((x) => clean(x.text)).filter(Boolean);
      kinds.push({ slug: m[1], parts: [...new Set(parts)] });
    }
  }
  occasions.push({
    slug,
    name: crumb || slug,
    h1: clean(h1?.text),
    intro,
    ...meta(root),
    count: Number((clean(root.text).match(/All [\w\s]+ designs\s+(\d+) designs/) || [])[1] || 0),
    faq: faqOf(root),
    kinds,
    designs: harvestDesigns(rel),
  });
}

/* -------------------------------------------------------------- traditions */
const traditions = [];
for (const f of fs.readdirSync(path.join(ROOT, 'traditions')).filter((f) => f.endsWith('.html'))) {
  const rel = `traditions/${f}`;
  const root = read(rel);
  const slug = f.replace('.html', '');
  const h1 = root.querySelector('h1');
  const section = h1.parentNode;
  const ps = section.querySelectorAll('p').map((p) => clean(p.text)).filter(Boolean);
  const intro = ps.find((t) => t.length > 40) || '';
  const invocation = ps.find((t) => /[॥।]|﷽|ॐ|শ্রী|ஸ்ரீ|શ્રી/.test(t) && t.length < 60) || '';
  const ceremonies = [];
  for (const li of root.querySelectorAll('li')) {
    const h3 = li.querySelector('h3');
    const p = li.querySelector('p');
    if (h3 && p && /·/.test(p.text) && !li.querySelector('h2')) {
      const [local, en] = clean(p.text).split('·').map((s) => s.trim());
      ceremonies.push({ native: clean(h3.text), local, en });
    }
  }
  const wording = [];
  for (const dt of root.querySelectorAll('dt')) {
    const dd = dt.nextElementSibling;
    if (dd?.rawTagName?.toLowerCase() === 'dd') wording.push({ label: clean(dt.text), value: clean(dd.text) });
  }
  const label = crumbOf(root, slug);
  traditions.push({ slug, name: label, h1: clean(h1.text), intro, invocation, ...meta(root), ceremonies, wording, faq: faqOf(root), designs: harvestDesigns(rel) });
}

/* -------------------------------------------------------------------- home */
const home = (() => {
  const root = read('index.html');
  const org = jsonLd(root).find((x) => x['@type'] === 'Organization');
  const counts = {};
  for (const a of root.querySelectorAll('a')) {
    const m = (a.getAttribute('href') || '').match(/^invitations\/([\w-]+)\.html$/);
    const c = clean(a.text).match(/(\d+) designs/);
    if (m && c) counts[m[1]] = Number(c[1]);
  }
  return {
    faq: faqOf(root),
    counts,
    social: org?.sameAs || [],
  };
})();

/* -------------------------------------------------------------------- blog */
const blog = [];
for (const f of fs.readdirSync(path.join(ROOT, 'blog')).filter((f) => f.endsWith('.html'))) {
  const rel = `blog/${f}`;
  const root = read(rel);
  const art = root.querySelector('article');
  if (!art) continue;
  const post = jsonLd(root).find((x) => x['@type'] === 'BlogPosting') || {};
  const header = art.querySelector('header');
  const category = clean(header?.querySelectorAll('p')[0]?.text || '');
  const byline = clean(header?.querySelectorAll('p').map((p) => p.text).find((t) => /min read/.test(t)) || '');
  const readTime = Number((byline.match(/(\d+) min read/) || [])[1] || 5);
  // body = article children after the header/nav, until the trailing CTA/related sections
  let body = '';
  let summary = '';
  const toc = [];
  for (const n of art.childNodes) {
    if (n.nodeType !== 1) continue;
    const tag = n.rawTagName.toLowerCase();
    if (tag === 'header') {
      const h = n.querySelectorAll('h2').find((x) => /in short/i.test(x.text));
      const p = h?.nextElementSibling;
      if (p) summary = sanitize(p, rel);
      continue;
    }
    if (tag === 'nav') { n.querySelectorAll('a').forEach((a) => toc.push({ href: (a.getAttribute('href') || '').replace(/^.*#/, '#'), label: clean(a.text) })); continue; }
    if (tag === 'section') break;
    body += `<${tag === 'aside' ? 'aside class="callout"' : tag}${tag === 'h2' && n.getAttribute('id') ? ` id="${n.getAttribute('id')}"` : ''}>${sanitize(n, rel)}</${tag === 'aside' ? 'aside' : tag}>`;
  }
  // "In short" summary → lede
  const m = body.match(/^<h2[^>]*>In short<\/h2><p>([\s\S]*?)<\/p>/);
  if (m && !summary) { summary = m[1]; body = body.slice(m[0].length); }
  body = body.replace(/<h2[^>]*>On this page<\/h2><ol[\s\S]*?<\/ol>/, '');
  // message lists (label + quote) keep their Copy buttons; internal links keep the trailing slash
  body = body
    .replace(/<ul>((?:<li><p>[^<]*<\/p><blockquote>[\s\S]*?<\/blockquote><\/li>)+)<\/ul>/g, '<ul class="copy-list">$1</ul>')
    .replace(/href="(\/[a-z0-9][a-z0-9\-/]*[a-z0-9-])(#[^"]*)?"/g, (m, p, h) => `href="${p}/${h || ''}"`);
  blog.push({
    slug: f.replace('.html', ''),
    title: clean(post.headline || root.querySelector('h1')?.text),
    description: clean(post.description || meta(root).description),
    date: post.datePublished || '',
    category,
    readTime,
    author: 'Ved RK',
    summary,
    toc,
    body,
    faq: faqOf(root),
  });
}
blog.sort((a, b) => (a.date < b.date ? 1 : -1));

/* ------------------------------------------------------------------- legal */
const legal = {};
for (const slug of ['privacy', 'terms', 'refunds']) {
  const root = read(`${slug}.html`);
  const main = root.querySelector('main');
  const h1 = main.querySelector('h1');
  const container = main.querySelector('article') || h1.parentNode.parentNode;
  let html = sanitize(container, `${slug}.html`);
  // drop the page title and the "Last updated" line — v2 renders both itself
  html = html.slice(html.indexOf('<')).replace(/^<p>\s*Last updated[^<]*<\/p>/i, '');
  const updated = clean(container.text).match(/Last updated:?\s+(\d{1,2} \w+ \d{4})/i)?.[1] || '';
  legal[slug] = { title: clean(h1.text), ...meta(root), updated, html };
}

/* ------------------------------------------------------------------- write */
for (const d of designs.values()) {
  if (d.format === 'card') {
    const c = classics.find((x) => `card-${x.key}` === d.slug);
    if (c) { d.classic = c.key; d.alt = c.description; }
  }
  const hay = `${d.name} ${d.alt}`;
  d.collections = [];
  for (const [k, re] of Object.entries(COLLECTION_RULES)) if (re.test(hay)) d.collections.push(k);
  for (const [k, occ] of Object.entries(OCCASION_COLLECTIONS)) if (d.occasions.some((o) => occ.includes(o)) && !d.occasions.includes('wedding')) d.collections.push(k);
  if (d.format === 'story') d.collections.push('storybook');
  if (d.format === 'card') d.collections.push('cards-3d');
}
const designList = [...designs.values()].filter((d) => d.image || d.classic);
const missing = [...designs.values()].filter((d) => !d.image && !d.classic).map((d) => d.slug);
for (const c of collections) c.designs = designList.filter((d) => d.collections.includes(c.slug)).map((d) => d.slug);
const KIND_OF = { 'north-hindu': 'north-indian', gujarati: 'gujarati', rajasthani: 'rajasthani', marathi: 'marathi', bengali: 'bengali', tamil: 'tamil', modern: 'modern' };
for (const t of traditions) { t.kind = KIND_OF[t.slug]; t.designs = weddingKinds.find((k) => k.slug === t.kind)?.designs || []; }
for (const d of designList) if (d.image) media.add(d.image);
for (const c of collections) if (c.cover && !c.cover.startsWith('@')) media.add(c.cover);

/**
 * Rebrand pass. "Shubh" as the product name becomes the v2 brand; "Shubh" as a
 * ritual word (Shubh Vivah, Shubh Labh, Shubhvivah…) is left alone. The real
 * support inbox and app URLs are integrations and are not rewritten here.
 */
const BRAND = 'ShaadiLink';
const RITUAL = /^(\s+)?(vivah|vivaah|labh|mangal|muhurat|muhurt|aarambh|arambh|lagna|lagn|prasang|vivaha|sandesh|aashirwad|ashirwad|deepavali|diwali|griha|vivahotsav)/i;
function rebrand(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/Shubh Invitations?(?!\.com)/g, BRAND)
    .replace(/Shubh(?![\w@]|\.\w)(?=(.{0,12}))/g, (m, after) => (RITUAL.test(after) ? m : BRAND))
    .replace(/शुभ इन्विटेशन/g, 'शादीलिंक');
}
const write = (name, data) => fs.writeFileSync(path.join(OUT, name), JSON.stringify(data, (k, v) => rebrand(v), 1));
write('designs.json', designList);
write('collections.json', collections);
write('occasions.json', occasions);
write('wedding-kinds.json', weddingKinds);
write('traditions.json', traditions);
write('home.json', home);
write('blog.json', blog);
write('legal.json', legal);
fs.writeFileSync(path.resolve('scripts/.media-manifest.json'), JSON.stringify([...media], null, 1));

console.log({
  designs: designList.length,
  designsWithoutImage: missing,
  collections: collections.length,
  occasions: occasions.length,
  weddingKinds: weddingKinds.length,
  traditions: traditions.length,
  blog: blog.length,
  homeFaq: home.faq.length,
  media: media.size,
});
