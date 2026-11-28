import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';
import { designs, occasions, weddingKinds, traditions } from '@/lib/catalog';
import { posts } from '@/lib/blog';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const u = (p: string, priority = 0.6): MetadataRoute.Sitemap[number] => ({ url: `${SITE.url}${p}`, priority });
  return [
    u('/', 1), u('/designs/', 0.9), u('/invitations/', 0.8), u('/pricing/', 0.8), u('/offers/', 0.5), u('/blog/', 0.7), u('/contact/', 0.4),
    u('/privacy/', 0.2), u('/terms/', 0.2), u('/refunds/', 0.2),
    ...occasions.map((o) => u(`/invitations/${o.slug}/`, o.slug === 'wedding' ? 0.9 : 0.7)),
    ...weddingKinds.map((k) => u(`/invitations/wedding/${k.slug}/`, 0.7)),
    ...traditions.map((t) => u(`/traditions/${t.slug}/`, 0.6)),
    ...designs.map((d) => u(`/designs/${d.slug}/`, 0.5)),
    ...posts.map((p) => ({ ...u(`/blog/${p.slug}/`, 0.6), lastModified: p.date })),
  ];
}
