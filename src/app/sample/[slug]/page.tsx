import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Invitation, { type InviteCopy } from '@/components/invite/Invitation';
import { designs, getDesign } from '@/lib/catalog';
import { OCCASION_GROUPS } from '@/lib/taxonomy';

export const dynamicParams = false;
export function generateStaticParams() {
  return designs.map((d) => ({ slug: d.slug }));
}
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = getDesign((await params).slug);
  return { title: d ? `Sample invitation: ${d.name}` : 'Sample invitation', robots: { index: false, follow: true } };
}

/* Sample content — fictional names, dates and places (IST, +05:30). */
const WEDDING: InviteCopy = {
  kind: 'wedding',
  invocation: '॥ श्री गणेशाय नमः ॥',
  hosts: 'The Mehra and Rao families invite you',
  names: ['Anaya', 'Vihaan'],
  line: 'Together with their families, seek your blessings as they begin their life together.',
  events: [
    { name: 'Haldi', date: 'Thursday, 11 February 2027', time: '10:00 am', iso: '2027-02-11T04:30:00Z', end: '2027-02-11T07:30:00Z', venue: 'The Courtyard, Shanti Niwas', city: 'Udaipur' },
    { name: 'Sangeet', date: 'Friday, 12 February 2027', time: '7:30 pm', iso: '2027-02-12T14:00:00Z', end: '2027-02-12T18:30:00Z', venue: 'The Lawn, Lake Palace Road', city: 'Udaipur' },
    { name: 'Wedding', date: 'Saturday, 13 February 2027', time: 'Muhurat 9:41 pm', iso: '2027-02-13T16:11:00Z', end: '2027-02-13T20:30:00Z', venue: 'Lake Pavilion', city: 'Udaipur' },
    { name: 'Reception', date: 'Sunday, 14 February 2027', time: '8:00 pm', iso: '2027-02-14T14:30:00Z', end: '2027-02-14T18:30:00Z', venue: 'Durbar Hall', city: 'Udaipur' },
  ],
  blessings: [
    { label: 'With the blessings of', text: 'Smt. Sushila & Shri Harish Mehra' },
    { label: 'Anaya', text: 'Daughter of Smt. Ritu & Shri Arvind Mehra, Jaipur' },
    { label: 'Vihaan', text: 'Son of Smt. Kavya & Shri Suresh Rao, Bengaluru' },
    { label: 'From the little ones', text: 'Do come to our didi’s wedding! — Tara and Kabir' },
  ],
};
const BIRTHDAY: InviteCopy = {
  kind: 'birthday',
  hosts: 'The Kapoor family invites you',
  names: ['Ira turns one'],
  line: 'Cake, songs and a very small guest of honour. Come bless our little one.',
  events: [{ name: 'Birthday party', date: 'Sunday, 21 March 2027', time: '5:00 pm', iso: '2027-03-21T11:30:00Z', end: '2027-03-21T15:30:00Z', venue: 'The Garden Room', city: 'Pune' }],
  blessings: [{ label: 'Hosted by', text: 'Neha & Arjun Kapoor' }, { label: 'With love from', text: 'Dadi, Nani and the whole family' }],
};
const CELEBRATION: InviteCopy = {
  kind: 'celebration',
  hosts: 'The Iyer family invites you',
  names: ['Join us'],
  line: 'A gathering of family and friends, with blessings, music and a meal together.',
  events: [{ name: 'Celebration', date: 'Saturday, 6 March 2027', time: '6:30 pm', iso: '2027-03-06T13:00:00Z', end: '2027-03-06T17:00:00Z', venue: 'Sri Krishna Hall', city: 'Chennai' }],
  blessings: [{ label: 'Hosted by', text: 'Lakshmi & Venkat Iyer' }, { label: 'With love from', text: 'The whole Iyer family' }],
};

export default async function SamplePage({ params }: Props) {
  const d = getDesign((await params).slug);
  if (!d) notFound();
  const occasion = d.occasions[0] ?? 'wedding';
  const copy = OCCASION_GROUPS[0].slugs.includes(occasion) ? WEDDING : occasion === 'birthday' ? BIRTHDAY : CELEBRATION;
  return (
    <Invitation
      design={{ slug: d.slug, name: d.name, image: d.image, alt: d.alt, classic: d.classic }}
      occasion={occasion}
      copy={copy}
    />
  );
}
