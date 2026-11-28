import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';

export const metadata: Metadata = { title: "Privacy policy", description: "What ShaadiLink collects when you make or open an invitation, why, who else handles it, and how to see, correct or delete it.", alternates: { canonical: '/privacy/' } };

export default function Page() {
  return <LegalPage doc="privacy" href="/privacy/" />;
}
