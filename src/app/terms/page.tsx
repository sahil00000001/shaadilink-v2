import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';

export const metadata: Metadata = { title: "Terms of use", description: "The rules for making, sharing and replying to invitations on ShaadiLink, in plain words.", alternates: { canonical: '/terms/' } };

export default function Page() {
  return <LegalPage doc="terms" href="/terms/" />;
}
