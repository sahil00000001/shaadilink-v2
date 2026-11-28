/**
 * Small, client-safe taxonomy. Client components import from here — never
 * from catalog.ts, which pulls the full catalogue JSON into the bundle.
 */
export const OCCASION_NAMES: Record<string, string> = {
  annaprashan: 'Annaprashan', anniversary: 'Anniversary', 'baby-shower': 'Baby shower', baisakhi: 'Baisakhi', bihu: 'Bihu',
  birthday: 'Birthday', christening: 'Christening', christmas: 'Christmas', diwali: 'Diwali', eid: 'Eid and iftar',
  engagement: 'Engagement', 'farewell-party': 'Farewell party', 'ganesh-chaturthi': 'Ganesh Chaturthi', graduation: 'Graduation',
  'gudi-padwa': 'Gudi Padwa and Ugadi', haldi: 'Haldi', holi: 'Holi', housewarming: 'Housewarming', janmashtami: 'Janmashtami',
  'karva-chauth': 'Karva Chauth', launch: 'Launch event', lohri: 'Lohri', mehendi: 'Mehendi', 'naming-ceremony': 'Naming ceremony',
  navratri: 'Navratri and Durga Puja', onam: 'Onam', party: 'Party', 'prayer-meet': 'Prayer meeting', puja: 'Puja and katha',
  'raksha-bandhan': 'Raksha Bandhan', reception: 'Reception', retirement: 'Retirement', reunion: 'Reunion', roka: 'Roka',
  sangeet: 'Sangeet', sankranti: 'Sankranti and Pongal', 'save-the-date': 'Save the date', 'shop-opening': 'Shop opening',
  'thread-ceremony': 'Thread ceremony', wedding: 'Wedding',
};

export const occasionName = (slug: string) => OCCASION_NAMES[slug] ?? slug.replace(/-/g, ' ');

export const OCCASION_GROUPS: { title: string; slugs: string[] }[] = [
  { title: 'The wedding', slugs: ['wedding', 'engagement', 'save-the-date', 'roka', 'haldi', 'mehendi', 'sangeet', 'reception'] },
  { title: 'Family milestones', slugs: ['birthday', 'anniversary', 'baby-shower', 'naming-ceremony', 'annaprashan', 'thread-ceremony', 'housewarming', 'retirement', 'christening', 'graduation', 'prayer-meet'] },
  { title: 'Festivals and faith', slugs: ['diwali', 'puja', 'ganesh-chaturthi', 'navratri', 'janmashtami', 'eid', 'holi', 'lohri', 'onam', 'sankranti', 'gudi-padwa', 'baisakhi', 'bihu', 'raksha-bandhan', 'karva-chauth', 'christmas'] },
  { title: 'Gatherings and business', slugs: ['party', 'reunion', 'farewell-party', 'shop-opening', 'launch'] },
];

/** Native-script labels for the wedding kinds (from the current catalogue). */
export const KIND_META: Record<string, { native: string; name: string; lang: string; tradition?: string }> = {
  'north-indian': { native: 'उत्तर भारतीय', name: 'North Indian', lang: 'hi', tradition: 'north-hindu' },
  gujarati: { native: 'ગુજરાતી', name: 'Gujarati', lang: 'gu', tradition: 'gujarati' },
  rajasthani: { native: 'राजस्थानी', name: 'Rajasthani and Marwari', lang: 'hi', tradition: 'rajasthani' },
  marathi: { native: 'मराठी', name: 'Marathi', lang: 'mr', tradition: 'marathi' },
  bengali: { native: 'বাঙালি', name: 'Bengali, Odia and Assamese', lang: 'bn', tradition: 'bengali' },
  tamil: { native: 'தமிழ்', name: 'Tamil and South Indian', lang: 'ta', tradition: 'tamil' },
  punjabi: { native: 'ਪੰਜਾਬੀ', name: 'Punjabi and Sikh', lang: 'pa' },
  muslim: { native: 'نکاح', name: 'Nikah and Walima', lang: 'ur' },
  modern: { native: 'Modern', name: 'Modern', lang: 'en', tradition: 'modern' },
};

export type TierKey = 'free' | 'premium' | 'royal' | 'signature';
export const TIER_LABEL: Record<TierKey, string> = { free: 'Free', premium: 'Premium', royal: 'Royal', signature: 'Signature' };
/** "Publish from" = the Basic package on that tier (pricing page is the source of truth). */
export const TIER_PRICE: Record<TierKey, number> = { free: 0, premium: 299, royal: 399, signature: 499 };
export const FORMAT_LABEL: Record<string, string> = { scene: 'Scene', story: 'Story', card: '3D card' };
