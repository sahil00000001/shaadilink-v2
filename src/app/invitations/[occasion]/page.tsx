import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import { notFound } from 'next/navigation';
import OccasionView from '@/components/OccasionView';
import { occasions, designsFor } from '@/lib/catalog';

export const dynamicParams = false;
// "wedding" has its own route folder (it also hosts /invitations/wedding/[kind])
export function generateStaticParams() {
  return occasions.filter((o) => o.slug !== 'wedding').map((o) => ({ occasion: o.slug }));
}

type Props = { params: Promise<{ occasion: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { occasion } = await params;
  const o = occasions.find((x) => x.slug === occasion);
  if (!o) return {};
  return withOg({ title: o.title, description: o.description, alternates: { canonical: `/invitations/${o.slug}/` } });
}

/** Turn the catalogue's plain h1 into an editorial line with one emphasised word. */
function emphasise(h1: string) {
  const w = h1.split(' ');
  if (w.length < 3) return h1;
  const i = Math.max(1, w.length - 2);
  return [...w.slice(0, i), `*${w.slice(i).join(' ')}*`].join(' ');
}

export default async function OccasionPage({ params }: Props) {
  const { occasion } = await params;
  const o = occasions.find((x) => x.slug === occasion);
  if (!o) notFound();
  return (
    <OccasionView
      slug={o.slug}
      title={emphasise(o.h1)}
      lead={o.intro}
      crumbs={[{ name: 'Occasions', href: '/invitations/' }, { name: o.name, href: `/invitations/${o.slug}/` }]}
      designs={designsFor(o.slug)}
      faq={o.faq}
    />
  );
}
