'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import DesignCard, { type CardDesign } from './DesignCard';
import { KIND_META, OCCASION_GROUPS, occasionName, TIER_PRICE, type TierKey } from '@/lib/taxonomy';

export type LiteDesign = CardDesign & { occasions: string[]; kinds: string[]; collections: string[] };
export type LiteCollection = { slug: string; name: string; blurb: string; cover: string | null; count: number };

type Filters = { q: string; occasion: string; kind: string; format: string; tier: string; collection: string; sort: string };
const EMPTY: Filters = { q: '', occasion: '', kind: '', format: '', tier: '', collection: '', sort: 'recommended' };
const PAGE = 24;

const FORMATS = [
  { v: '', l: 'Every kind' }, { v: 'story', l: 'Story · 4 to 10 pages' }, { v: 'scene', l: 'Scene · 1 page' }, { v: 'card', l: '3D card' },
];
const TIERS: { v: string; l: string }[] = [
  { v: '', l: 'Any price' }, { v: 'free', l: 'Free' }, { v: 'premium', l: 'Premium' }, { v: 'royal', l: 'Royal' }, { v: 'signature', l: 'Signature' },
];

function readUrl(): Filters {
  const p = new URLSearchParams(window.location.search);
  return {
    q: p.get('q') ?? '', occasion: p.get('occasion') ?? '', kind: p.get('kind') ?? '', format: p.get('format') ?? '',
    tier: p.get('tier') ?? '', collection: p.get('collection') ?? '', sort: p.get('sort') ?? 'recommended',
  };
}

/** Reports the URL's query whenever the router changes it (a header "Designs" link, Back/Forward).
    Isolated in its own Suspense boundary so reading search params never opts the grid out of
    static rendering. */
function QueryWatch({ onChange }: { onChange: (qs: string) => void }) {
  const sp = useSearchParams();
  const qs = sp.toString();
  useEffect(() => { onChange(qs); }, [qs, onChange]);
  return null;
}
const same = (a: Filters, b: Filters) => (Object.keys(a) as (keyof Filters)[]).every((k) => a[k] === b[k]);

export default function DesignBrowser({ initial, total, collections }: { initial: LiteDesign[]; total: number; collections: LiteCollection[] }) {
  const [f, setF] = useState<Filters>(EMPTY);
  // Only the first page ships with the HTML; the full catalogue is a static
  // JSON fetched the moment the visitor filters, searches or asks for more.
  const [all, setAll] = useState<LiteDesign[] | null>(null);
  const [failed, setFailed] = useState(false);
  const fetching = useRef(false);
  const ensureAll = () => {
    if (all || fetching.current) return;
    fetching.current = true;
    fetch('/data/catalog.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: LiteDesign[]) => setAll(d))
      .catch(() => { setFailed(true); fetching.current = false; });
  };
  const items = all ?? initial;
  const [limit, setLimit] = useState(PAGE);
  const ready = useRef(false);
  const gridTop = useRef<HTMLDivElement>(null);

  // hydrate from the URL once, then keep the URL in step (shareable filters)
  useEffect(() => {
    const fromUrl = readUrl();
    setF(fromUrl);
    ready.current = true;
    if (window.location.search) ensureAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!ready.current) return;
    const p = new URLSearchParams();
    (Object.keys(f) as (keyof Filters)[]).forEach((k) => { if (f[k] && !(k === 'sort' && f[k] === 'recommended')) p.set(k, f[k]); });
    const qs = p.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  }, [f]);

  // the router changed the query under us: follow it (our own replaceState writes match and no-op)
  const fRef = useRef(f);
  fRef.current = f;
  const onQuery = useRef((qs: string) => {
    if (!ready.current) return;
    const next = readUrl();
    if (!same(next, fRef.current)) { setF(next); setLimit(PAGE); if (qs) ensureAllRef.current(); }
  }).current;
  const ensureAllRef = useRef(ensureAll);
  ensureAllRef.current = ensureAll;

  const set = (patch: Partial<Filters>) => { ensureAll(); setF((x) => ({ ...x, ...patch })); setLimit(PAGE); };

  const results = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    const terms = q ? q.split(/\s+/) : [];
    let r = items.filter((d) =>
      (!f.occasion || d.occasions.includes(f.occasion)) &&
      (!f.kind || d.kinds.includes(f.kind)) &&
      (!f.format || d.format === f.format) &&
      (!f.tier || d.tier === f.tier) &&
      (!f.collection || d.collections.includes(f.collection)) &&
      (!terms.length || terms.every((t) => `${d.name} ${d.alt} ${d.occasions.join(' ')}`.toLowerCase().includes(t))),
    );
    if (f.sort === 'price') r = [...r].sort((a, b) => TIER_PRICE[a.tier as TierKey] - TIER_PRICE[b.tier as TierKey]);
    if (f.sort === 'name') r = [...r].sort((a, b) => a.name.localeCompare(b.name));
    return r;
  }, [items, f]);

  const active = (['occasion', 'kind', 'format', 'tier', 'collection', 'q'] as const).filter((k) => f[k]);
  const label = (k: keyof Filters) => {
    const v = f[k];
    if (k === 'occasion') return occasionName(v);
    if (k === 'kind') return KIND_META[v]?.name ?? v;
    if (k === 'collection') return collections.find((c) => c.slug === v)?.name ?? v;
    if (k === 'format') return FORMATS.find((x) => x.v === v)?.l ?? v;
    if (k === 'tier') return TIERS.find((x) => x.v === v)?.l ?? v;
    return `“${v}”`;
  };
  const showKinds = !f.occasion || OCCASION_GROUPS[0].slugs.includes(f.occasion);
  const narrowed = active.length > 0 || f.sort !== 'recommended';
  const waiting = narrowed && !all && !failed;              // filters set, full catalogue still on its way
  const count = all || failed ? results.length : narrowed ? null : total;
  const available = all || failed ? results.length : total;
  const more = () => { ensureAll(); setLimit((l) => l + PAGE); };

  return (
    <div className="browser">
      <Suspense fallback={null}><QueryWatch onChange={onQuery} /></Suspense>
      <div className="browser__collections" role="group" aria-label="Collections">
        {collections.map((c) => (
          <button key={c.slug} type="button" className="ctile" aria-pressed={f.collection === c.slug} onClick={() => set({ collection: f.collection === c.slug ? '' : c.slug })}>
            <span className="ctile__art">{c.cover ? <img src={`/media/${c.cover.replace(/\.webp$/, '')}-320.webp`} alt="" loading="lazy" width={320} height={427} /> : null}</span>
            <span className="ctile__name">{c.name}</span>
            <span className="ctile__count num">{c.count}</span>
          </button>
        ))}
      </div>

      <form className="browser__bar" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="field browser__search">
          <label htmlFor="q">Search designs</label>
          <input id="q" className="input" type="search" placeholder="Try “lotus”, “palace”, “Madhubani”…" value={f.q} onChange={(e) => set({ q: e.target.value })} autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="occasion">Occasion</label>
          <select id="occasion" className="input" value={f.occasion} onChange={(e) => { const o = e.target.value; set({ occasion: o, ...(o && !OCCASION_GROUPS[0].slugs.includes(o) ? { kind: '' } : {}) }); }}>
            <option value="">Every occasion</option>
            {OCCASION_GROUPS.map((g) => (
              <optgroup key={g.title} label={g.title}>
                {g.slugs.map((s) => <option key={s} value={s}>{occasionName(s)}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="format">Kind</label>
          <select id="format" className="input" value={f.format} onChange={(e) => set({ format: e.target.value })}>
            {FORMATS.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="tier">Price</label>
          <select id="tier" className="input" value={f.tier} onChange={(e) => set({ tier: e.target.value })}>
            {TIERS.map((x) => <option key={x.v} value={x.v}>{x.l}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="sort">Sort</label>
          <select id="sort" className="input" value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
            <option value="recommended">Most chosen first</option>
            <option value="price">Price, low to high</option>
            <option value="name">Name, A to Z</option>
          </select>
        </div>
      </form>

      {showKinds ? (
        <div className="browser__kinds" role="group" aria-label="Wedding tradition">
          <button type="button" className="chip" aria-pressed={!f.kind} onClick={() => set({ kind: '' })}>Every tradition</button>
          {Object.entries(KIND_META).map(([slug, k]) => (
            <button key={slug} type="button" className="chip" aria-pressed={f.kind === slug} onClick={() => set({ kind: f.kind === slug ? '' : slug, occasion: f.occasion || '' })}>
              {slug !== 'modern' ? <span className="native" lang={k.lang}>{k.native}</span> : null} {k.name}
            </button>
          ))}
        </div>
      ) : null}

      <div className="browser__status" ref={gridTop}>
        <h2 className="sr-only">Designs</h2>
        <p aria-live="polite">
          {count === null ? <span className="muted">Searching every design…</span> : <><b className="num">{count}</b> {count === 1 ? 'design' : 'designs'}</>}
        </p>
        {active.length ? (
          <div className="cluster browser__active">
            {active.map((k) => (
              <button key={k} type="button" className="chip is-active" onClick={() => set({ [k]: '' } as Partial<Filters>)} aria-label={`Remove filter ${label(k)}`}>
                {label(k)} <span aria-hidden="true">×</span>
              </button>
            ))}
            <button type="button" className="link" onClick={() => { set(EMPTY); }}>Clear all</button>
          </div>
        ) : null}
      </div>

      {failed ? <p className="note" role="status">Couldn’t load every design just now — searching the first {initial.length}. Refresh to try again.</p> : null}
      {results.length || waiting ? (
        <>
          <div className={`dgrid${waiting ? ' is-waiting' : ''}`} aria-busy={waiting || undefined}>
            {results.slice(0, limit).map((d, i) => (
              <DesignCard key={d.slug} d={d} occasion={f.occasion || undefined} priority={i < 4} reveal={i >= PAGE} />
            ))}
          </div>
          {limit < available ? (
            <div className="browser__more">
              <button type="button" className="btn btn--ghost" onClick={more}>
                Show {Math.min(PAGE, available - limit)} more <span className="muted num">· {available - limit} left</span>
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <div className="empty">
          <p className="h3">No design fits all of that</p>
          <p>Try fewer filters — or tell us what you have in mind and we’ll set it up for you.</p>
          <button type="button" className="btn" onClick={() => set(EMPTY)}>Show every design</button>
        </div>
      )}
    </div>
  );
}
