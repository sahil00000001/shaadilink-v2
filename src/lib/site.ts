/**
 * One place for brand constants and every integration point with the
 * existing product. The v2 front-end only changes the experience; the editor,
 * sign-in, payments and RSVP API keep running on the current app origin.
 */
const APP = (process.env.NEXT_PUBLIC_APP_ORIGIN || 'https://www.shubhinvitations.com').replace(/\/$/, '');
// On Vercel the project's production domain is exposed at build time; use it for canonical/OG URLs
// so link previews of the deployed proposal resolve. NEXT_PUBLIC_SITE_URL always wins.
const VERCEL_PROD = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;

export const SITE = {
  name: 'ShaadiLink',
  nameNative: 'शादीलिंक',
  tagline: 'Wedding invitations, beautifully linked',
  description:
    'Painted invitations that open like a doorway. Add your names and every function, send one link on WhatsApp, and see who is coming. Free to start; guests need no app.',
  url: (process.env.NEXT_PUBLIC_SITE_URL || (VERCEL_PROD ? `https://${VERCEL_PROD}` : APP)).replace(/\/$/, ''),
  locale: 'en_IN',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@shubhinvitations.com',
  social: {
    instagram: 'https://www.instagram.com/shubhinvitations.in/',
    whatsapp: 'https://whatsapp.com/channel/0029VbDJL893rZZZPyZ2q80o',
    youtube: 'https://www.youtube.com/channel/UCGcpksufbY45cL9ujZkpyBw',
  },
  credits: {
    creativeDirection: 'Sahil Vashisht',
    email: 'vashishtsahil99@gmail.com',
  },
} as const;

/** Links into the live application (unchanged contracts). */
export const app = {
  origin: APP,
  startFree: `${APP}/create`,
  signIn: `${APP}/sign-in`,
  create: (slug: string, occasion?: string) =>
    `${APP}/create/${encodeURIComponent(slug)}${occasion ? `?category=${encodeURIComponent(occasion)}` : ''}`,
  concierge: `${APP}/contact?for=make`,
  locale: (lang: string) => `${APP}/${lang}`,
};

export const LANGUAGES = [
  { code: 'en', label: 'English', sample: 'Anaya & Vihaan' },
  { code: 'hi', label: 'हिंदी', sample: 'अनाया संग विहान' },
  { code: 'mr', label: 'मराठी', sample: 'अनाया व विहान' },
  { code: 'gu', label: 'ગુજરાતી', sample: 'અનાયા સંગ વિહાન' },
  { code: 'bn', label: 'বাংলা', sample: 'অনায়া ও বিহান' },
  { code: 'ta', label: 'தமிழ்', sample: 'அனயா & விஹான்' },
] as const;
