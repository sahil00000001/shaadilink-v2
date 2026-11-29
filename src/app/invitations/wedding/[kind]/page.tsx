import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import { notFound } from 'next/navigation';
import OccasionView from '@/components/OccasionView';
import { pick, weddingKinds, designsFor } from '@/lib/catalog';
import { KIND_META } from '@/lib/taxonomy';

export const dynamicParams = false;
export function generateStaticParams() {
  return weddingKinds.map((k) => ({ kind: k.slug }));
}
type Props = { params: Promise<{ kind: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { kind } = await params;
  const k = weddingKinds.find((x) => x.slug === kind);
  if (!k) return {};
  return withOg({ title: k.title, description: k.description, alternates: { canonical: `/invitations/wedding/${k.slug}/` } });
}

export default async function KindPage({ params }: Props) {
  const { kind } = await params;
  const k = weddingKinds.find((x) => x.slug === kind);
  if (!k) notFound();
  const meta = KIND_META[k.slug];
  const curated = pick(k.designs);
  const seen = new Set(curated.map((d) => d.slug));
  const rest = designsFor('wedding').filter((d) => !seen.has(d.slug) && d.weddingKinds.includes(k.slug));
  const h1 = k.h1.split(' ');
  return (
    <OccasionView
      slug="wedding"
      eyebrow={meta ? `${meta.native === 'Modern' ? '' : `${meta.native} · `}${meta.name}` : 'Wedding'}
      title={`${h1.slice(0, -2).join(' ')} *${h1.slice(-2).join(' ')}*`}
      lead={k.intro}
      crumbs={[{ name: 'Occasions', href: '/invitations/' }, { name: 'Wedding', href: '/invitations/wedding/' }, { name: meta?.name ?? k.slug, href: `/invitations/wedding/${k.slug}/` }]}
      designs={[...curated, ...rest]}
      faq={k.faq}
      showKinds
      activeKind={k.slug}
      browseHref={`/designs/?occasion=wedding&kind=${k.slug}`}
      tradition={meta?.tradition ? { href: `/traditions/${meta.tradition}/`, name: meta.name } : undefined}
    />
  );
}
