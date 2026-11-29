import type { Metadata } from 'next';
import { withOg } from '@/lib/meta';
import LegalPage from '@/components/LegalPage';

export const metadata: Metadata = withOg({ title: "Refund and cancellation policy", description: "How paid packages are delivered, when you can cancel, and how to get a full refund within 7 days if no guest has opened your invitation yet.", alternates: { canonical: '/refunds/' } });

export default function Page() {
  return <LegalPage doc="refunds" href="/refunds/" />;
}
