import { collections, designs, type Design } from './catalog';
import type { LiteCollection, LiteDesign } from '@/components/DesignBrowser';

/** The subset of each design the browser needs on the client. */
export const toLite = (d: Design): LiteDesign => ({
  slug: d.slug, name: d.name, format: d.format, formatLabel: d.formatLabel, tier: d.tier, image: d.image, alt: d.alt,
  demo: d.demo, trending: d.trending, classic: d.classic,
  occasions: d.occasions, kinds: d.weddingKinds, collections: d.collections,
});

/** Trending first, then the catalogue's own order. */
export const liteCatalog = (): LiteDesign[] => [...designs].sort((a, b) => Number(b.trending) - Number(a.trending)).map(toLite);

export const liteCollections = (): LiteCollection[] =>
  collections.map((c) => {
    const first = designs.find((d) => d.collections.includes(c.slug) && d.image);
    return { slug: c.slug, name: c.name, blurb: c.blurb, count: c.designs.length, cover: first?.image ?? null };
  }).filter((c) => c.count > 0);
