import designsJson from '@/content/designs.json';
import collectionsJson from '@/content/collections.json';
import occasionsJson from '@/content/occasions.json';
import kindsJson from '@/content/wedding-kinds.json';
import traditionsJson from '@/content/traditions.json';
import homeJson from '@/content/home.json';
import { occasionName } from './taxonomy';
export { OCCASION_GROUPS, KIND_META, occasionName, TIER_LABEL, TIER_PRICE, FORMAT_LABEL } from './taxonomy';

export type Tier = 'free' | 'premium' | 'royal' | 'signature';
export type Format = 'scene' | 'story' | 'card';
export type Faq = { q: string; a: string };

export type Design = {
  slug: string;
  name: string;
  format: Format;
  formatLabel: string;
  tier: Tier;
  price: number;
  occasions: string[];
  alt: string;
  image: string | null;
  create: string | null;
  demo: boolean;
  trending: boolean;
  collections: string[];
  weddingKinds: string[];
  classic?: string;
};

export type Collection = { slug: string; name: string; blurb: string; count: number; cover: string | null; designs: string[] };
export type Occasion = {
  slug: string; name: string; h1: string; intro: string; title: string; description: string;
  faq: Faq[]; kinds: { slug: string; parts: string[] }[]; designs: string[];
};
export type WeddingKind = { slug: string; h1: string; intro: string; title: string; description: string; faq: Faq[]; designs: string[] };
export type Tradition = {
  slug: string; name: string; h1: string; intro: string; invocation: string; title: string; description: string;
  ceremonies: { native: string; local: string; en: string }[]; wording: { label: string; value: string }[];
  faq: Faq[]; designs: string[]; kind?: string;
};

const KIND_WORD: Record<Format, string> = { scene: 'A living painting', story: 'A painted story, page by page', card: 'A card that opens in 3D' };
/** 85 designs arrive with no description; give them a true, plain one so pages, alt text and
    previews never render empty. */
export const designs = (designsJson as Design[]).map((d) => (d.alt.trim() ? d : {
  ...d,
  alt: `${d.name}: ${occasionName(d.occasions[0] || 'wedding')} invitation design. ${KIND_WORD[d.format] ?? 'A painted design'} for ${d.occasions.slice(0, 3).map((o) => occasionName(o).toLowerCase()).join(', ')}, with your names and every function.`,
}));

export { pageCount, pagesLabel } from './pages';
/** The description after the "Name: Occasion invitation design." prefix. */
export const describe = (alt: string) => alt.replace(/^[^:]+:\s*/, '').replace(/^.*?invitation design\.\s*/i, '').trim();
export const collections = collectionsJson as Collection[];
export const occasions = occasionsJson as Occasion[];
export const weddingKinds = kindsJson as WeddingKind[];
export const traditions = traditionsJson as Tradition[];
export const home = homeJson as { faq: Faq[]; counts: Record<string, number>; social: string[] };

const bySlug = new Map(designs.map((d) => [d.slug, d]));
export const getDesign = (slug: string) => bySlug.get(slug);
export const pick = (slugs: string[]) => slugs.map((s) => bySlug.get(s)).filter(Boolean) as Design[];


/** Designs usable for an occasion, in the curated order first, then the rest of the catalogue. */
export function designsFor(occasion: string) {
  const o = occasions.find((x) => x.slug === occasion);
  const curated = o ? pick(o.designs) : [];
  const seen = new Set(curated.map((d) => d.slug));
  const rest = designs.filter((d) => d.occasions.includes(occasion) && !seen.has(d.slug));
  return [...curated, ...rest];
}

export const totalDesigns = designs.length;
