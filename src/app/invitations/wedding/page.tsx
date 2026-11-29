import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import OccasionView from '@/components/OccasionView';
import { occasions, designsFor } from '@/lib/catalog';

const o = occasions.find((x) => x.slug === 'wedding')!;

export const metadata: Metadata = withOg({ title: o.title, description: o.description, alternates: { canonical: '/invitations/wedding/' } });

export default function WeddingPage() {
  return (
    <OccasionView
      slug="wedding"
      eyebrow="Wedding"
      title="Wedding invitations that *open like a gate*"
      lead={o.intro}
      crumbs={[{ name: 'Occasions', href: '/invitations/' }, { name: 'Wedding', href: '/invitations/wedding/' }]}
      designs={designsFor('wedding')}
      faq={o.faq}
      showKinds
    />
  );
}
