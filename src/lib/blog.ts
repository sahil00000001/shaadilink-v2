import blogJson from '@/content/blog.json';
import legalJson from '@/content/legal.json';

export type Post = {
  slug: string; title: string; description: string; date: string; category: string; readTime: number; author: string;
  summary: string; toc: { href: string; label: string }[]; body: string; faq: { q: string; a: string }[];
};
export const posts = blogJson as Post[];
export const legal = legalJson as Record<'privacy' | 'terms' | 'refunds', { title: string; description: string; updated: string; html: string }>;

export const getPost = (slug: string) => posts.find((p) => p.slug === slug);
export const formatDate = (iso: string) =>
  iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';

/** Articles relevant to an occasion (keyword match on slug/title/category). */
const KEYWORDS: Record<string, string[]> = {
  wedding: ['wedding', 'rsvp', 'whom-to-give', 'when-to-send', 'save-the-date', 'reception'],
  engagement: ['engagement', 'roka'], roka: ['roka'], haldi: ['haldi'], mehendi: ['haldi-mehendi'], sangeet: ['sangeet'],
  reception: ['reception'], 'save-the-date': ['save-the-date'], birthday: ['birthday'], anniversary: ['anniversary'],
  'baby-shower': ['baby-shower'], 'naming-ceremony': ['naming'], annaprashan: ['annaprashan'], 'thread-ceremony': ['thread'],
  housewarming: ['griha-pravesh'], diwali: ['diwali'], 'ganesh-chaturthi': ['ganesh'], navratri: ['navratri'], lohri: ['lohri'],
  puja: ['satyanarayan', 'puja'], retirement: ['retirement'], christmas: ['christmas'], party: ['new-year', 'party'],
  'shop-opening': ['shop-opening'], launch: ['shop-opening'],
  // wedding traditions (kind pages)
  muslim: ['muslim'], gujarati: ['gujarati'], 'north-indian': ['indian-wedding-functions', 'whom-to-give'], punjabi: ['indian-wedding-functions'],
  rajasthani: ['indian-wedding-functions'], marathi: ['indian-wedding-functions'], bengali: ['indian-wedding-functions'], tamil: ['indian-wedding-functions'],
  modern: ['digital-wedding-invitation-whatsapp', 'wedding-invitation-video'],
};
export function blogFor(occasion: string) {
  const keys = KEYWORDS[occasion] ?? [occasion];
  return posts.filter((p) => keys.some((k) => p.slug.includes(k)));
}
