import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { preload } from 'react-dom';
import Invitation, { type InviteCopy } from '@/components/invite/Invitation';
import { designs, getDesign } from '@/lib/catalog';
import { OCCASION_GROUPS, FORMAT_LABEL } from '@/lib/taxonomy';

export const dynamicParams = false;
export function generateStaticParams() {
  return designs.map((d) => ({ slug: d.slug }));
}
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = getDesign((await params).slug);
  // two designs share a name across formats (Kayal, Rajwada Bagh): the format keeps the titles apart
  const twin = d && designs.some((x) => x.slug !== d.slug && x.name === d.name);
  return { title: d ? `Sample invitation: ${d.name}${twin ? ` (${FORMAT_LABEL[d.format]})` : ''}` : 'Sample invitation', robots: { index: false, follow: true } };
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

const NIKAH: InviteCopy = {
  kind: 'wedding',
  invocation: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
  invocationLang: 'ar',
  kicker: 'With joy, we invite you to the Nikah of',
  hosts: 'The Siddiqui and Khan families invite you',
  names: ['Zoya', 'Arman'],
  line: 'With the blessings of the Almighty, we request the honour of your presence as our children begin their life together.',
  events: [
    { name: 'Mehndi', date: 'Thursday, 11 February 2027', time: '7:00 pm', iso: '2027-02-11T13:30:00Z', end: '2027-02-11T17:30:00Z', venue: 'The Courtyard, Noor Manzil', city: 'Hyderabad' },
    { name: 'Nikah', date: 'Friday, 12 February 2027', time: 'After Asr, 5:00 pm', iso: '2027-02-12T11:30:00Z', end: '2027-02-12T14:30:00Z', venue: 'Noor Mahal Lawns', city: 'Hyderabad' },
    { name: 'Walima', date: 'Saturday, 13 February 2027', time: '8:00 pm', iso: '2027-02-13T14:30:00Z', end: '2027-02-13T18:30:00Z', venue: 'Durbar Hall', city: 'Hyderabad' },
  ],
  blessings: [
    { label: 'With the duas of', text: 'Janab Rafiq Siddiqui & Begum Shabana Siddiqui' },
    { label: 'Zoya', text: 'Daughter of Janab Imran & Begum Farah Siddiqui, Hyderabad' },
    { label: 'Arman', text: 'Son of Janab Salim & Begum Nazia Khan, Lucknow' },
  ],
};
const EID: InviteCopy = {
  kind: 'celebration',
  kicker: 'With joy, we invite you to our Eid dawat',
  hosts: 'The Qureshi family invites you',
  names: ['Eid Mubarak'],
  line: 'Sheer khurma, biryani and an evening with family and friends. Do come and celebrate with us.',
  eventsTitle: ['Join us', 'for the dawat'],
  events: [{ name: 'Eid dawat', date: 'Wednesday, 10 March 2027', time: '7:30 pm', iso: '2027-03-10T14:00:00Z', end: '2027-03-10T18:00:00Z', venue: 'Qureshi Manzil, Tolichowki', city: 'Hyderabad' }],
  blessings: [{ label: 'Hosted by', text: 'Ayesha & Faisal Qureshi' }, { label: 'With love from', text: 'The whole Qureshi family' }],
};
const MILESTONE: InviteCopy = {
  kind: 'birthday',
  hosts: 'The Raman family invites you',
  names: ['Appa turns sixty'],
  line: 'Sixty years of laughter and blessings. Join us for his Shashtipurti, the puja and a meal together.',
  eventsTitle: ['One morning', 'to celebrate'],
  events: [{ name: 'Shashtipurti', date: 'Sunday, 18 April 2027', time: '9:00 am', iso: '2027-04-18T03:30:00Z', end: '2027-04-18T08:30:00Z', venue: 'Sri Krishna Hall', city: 'Chennai' }],
  blessings: [{ label: 'Hosted by', text: 'Meena & Karthik Raman' }, { label: 'With love from', text: 'Children, grandchildren and the whole family' }],
};
const REMEMBRANCE: InviteCopy = {
  kind: 'remembrance',
  kicker: 'A prayer meeting in loving memory of',
  hosts: 'The Menon family',
  names: ['Shri K. R. Menon'],
  line: 'We gather to remember him and pray for his peace. Your presence will be a comfort to the family.',
  eventsTitle: ['Where we', 'will gather'],
  countdown: false,
  rsvp: { yes: 'I will attend', no: 'I can’t attend' },
  closing: 'Thank you for keeping the family in your prayers.',
  events: [{ name: 'Prayer meeting', date: 'Sunday, 7 March 2027', time: '4:00 pm', iso: '2027-03-07T10:30:00Z', end: '2027-03-07T12:30:00Z', venue: 'Community Hall, Sector 15', city: 'Navi Mumbai' }],
  blessings: [{ label: 'With gratitude', text: 'Smt. Latha Menon and family' }],
};

/** Demo words that fit the design: a Nikah design never opens on a Ganesh invocation and Haldi,
    a prayer meeting is never "a celebration", a 60th birthday is not "Ira turns one". */
function copyFor(d: { slug: string; occasions: string[]; weddingKinds: string[] }): InviteCopy {
  const occasion = d.occasions[0] ?? 'wedding';
  if (OCCASION_GROUPS[0].slugs.includes(occasion)) {
    const muslimOnly = d.weddingKinds.length > 0 && d.weddingKinds.every((k) => k === 'muslim');
    return muslimOnly ? NIKAH : WEDDING;
  }
  if (occasion === 'prayer-meet') return REMEMBRANCE;
  if (occasion === 'eid') return EID;
  if (occasion === 'birthday') return /shashti|sixty|60/.test(d.slug) ? MILESTONE : BIRTHDAY;
  return CELEBRATION;
}

export default async function SamplePage({ params }: Props) {
  const d = getDesign((await params).slug);
  if (!d) notFound();
  const occasion = d.occasions[0] ?? 'wedding';
  const copy = copyFor(d);
  // the closed card's painting is a CSS background (found late, fetched at low priority) and it is
  // the largest thing on screen: ask for it first
  if (d.image) preload(`/media/${d.image.replace(/\.webp$/, '')}-480.webp`, { as: 'image', fetchPriority: 'high' });
  return (
    <Invitation
      design={{ slug: d.slug, name: d.name, image: d.image, alt: d.alt, classic: d.classic }}
      occasion={occasion}
      copy={copy}
    />
  );
}
