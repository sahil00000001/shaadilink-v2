# ShaadiLink: the v2 proposal

*A new name, identity and front-end for the invitation platform.*
Brand and creative direction: **Sahil Vashisht**, vashishtsahil99@gmail.com

---

## 1. The name

**ShaadiLink** (शादीलिंक), using the client's own logo (supplied as Illustrator PDF/PS and converted to clean SVG: full lockup, stacked logo, mark alone, and a reversed version for night surfaces).

| Part | Meaning |
|---|---|
| **Shaadi** | The wedding, in the word every Indian family uses for it, across languages and regions. |
| **Link** | Twice over: the one link that carries every function to every guest on WhatsApp, and the bond that ties two families together. |
| **Infinity** | Gold and crimson loops crossing into one line. Two families, heritage and sindoor, joined for good. |
| **Lotus** | Rising from the crossing: an auspicious beginning, the first blessing on every card. |

**Line:** *Wedding invitations, beautifully linked.*
**Footer line:** *Two families, one link, forever.*
**Night rule:** on dark surfaces the "Shaadi" half of the wordmark turns cream; the mark keeps its own colours.

The name was first explored as "Toran" (the doorway garland). That direction survives in the product's motion: invitations still open through painted gates and the home page still draws a marigold garland. The brand itself is ShaadiLink.

## 2. Colour and type

**Crimson, gold and kohl, taken from the logo.** The palette is a candle-lit night ceremony. Kohl and ivory carry the page, the logo's crimson is the one colour that asks you to act, and gold is light, never decoration. Pages alternate night and paper as a storytelling rhythm.

| Token | Hex | Role |
|---|---|---|
| ShaadiLink crimson (`--sindoor-600`) | `#A31634` | From the logo. Calls to action; accent text on paper (6.6:1) |
| Crimson light (`--sindoor-400`) | `#E0566C` | Accent text on night surfaces (5.2:1) |
| ShaadiLink gold (`--brass-500`) | `#BB9A5B` | From the logo. Foil, rules, the garland |
| Gold deep (`--brass-700`) | `#7A5C2B` | Gold text on paper (5.3:1) |
| Cream (`--ivory-50`) | `#FAF4E8` | From the logo. Raised paper, the logo's own ground |
| Ivory (`--ivory-100`) | `#F4ECDD` | Paper surfaces |
| Kohl (`--kohl-900`) | `#12100D` | Candle-lit night surfaces; text on paper |
| Mehendi (`--mehendi-500`) | `#6B7445` | Confirmations, the garland's leaves |

Token names (`--sindoor-*`, `--brass-*`) are kept from the first direction so the CSS didn't churn; their values are the logo's.

Every surface has at least two layers (base, light gradient, film grain); none is flat.

**Type.** *Instrument Serif* for display (tall, editorial, with a true italic used as the one form of emphasis) and *Manrope* for interface and body. Labels are set in tracked capitals. Indic scripts use each device's native serif, so every family reads its own language. The current site's palette (wine #7D1D3A and pink on white) and type (Cormorant Garamond, Karla, Tenor Sans) are not used anywhere.

## 3. What changed

| Area | Before | v2 |
|---|---|---|
| First impression | Light page, feature tiles, carousel of cards | A dark, candle-lit stage. The product's own painted gate opens in real 3D, petals pour out, and scrolling carries you through the arch |
| Layout | Centred sections, rounded cards, uniform grids | Editorial asymmetry: offset columns, numbered indexes, typographic lists, arch-framed imagery, night/paper rhythm |
| Navigation | Mega header + many links | Four-item header plus an "Index" that opens like a doorway, with occasions and traditions listed in native script |
| Designs | Filters across separate pages | One browser: search, occasion, tradition, kind, price, collection and sort, URL-shareable, plus a page for every one of 353 designs |
| Live demo | Sample page in the old style | A new guest experience: a sealed card, doors that part, a live countdown, every function with directions and add-to-calendar, family blessings and RSVP with validation |
| Traditions | Text pages | The invocation set large in its own script, ceremonies in native names, traditional wording |
| Journal | Long pages | Sticky contents, "In short" summaries, one-tap copy on every message to send |

All existing journeys are kept and link to the live app: start free, use a design (`/create/<slug>?category=`), sign in, concierge on WhatsApp, pricing, offers with copyable code, contact, and the legal pages.

## 4. Motion and 3D

Motion follows a written brief (the Bang Motion method):

- **Signature: the doorway reveal.** Imagery rises into an arch-topped opening.
- **Special moment, used once.** The hero gate opens in WebGL, built from the product's own painted layers (scene behind, doors, arch). Doors hinge in 3D, one instanced draw call of GPU-animated petals pours through on a gust, and gold dust rises. A lens-shift camera matches the static poster pixel-for-pixel, then scroll pushes the camera through the arch.
- **Storytelling.** The manifesto brightens as you read, the marigold garland draws itself, six doorways open on cue in a pinned sideways track, "how it works" turns like album pages, and collection columns drift at different depths.
- **Restraint.** Reduced motion gets the same story without movement. Phones get lighter scenes, and nothing blocks reading. Petals dim behind the headline.

## 5. Performance

| | Approach |
|---|---|
| Rendering | Static HTML for all 816 routes; server components by default |
| JavaScript | About 119 KB brotli on first load, about 107 KB of which is React and Next.js. Site code on first load is about 11 KB. Three.js (69 KB) and GSAP (41 KB) load on demand |
| 3D loading | Capable desktops after idle; phones on first touch; never with reduced motion or Save-Data |
| Images | 1,452 responsive AVIF/WebP variants (39 MB from 218 MB of source art). The LCP poster is pre-composited and preloaded. Below-the-fold art loads on approach |
| Fonts | Self-hosted, preloaded, metric-matched fallbacks (CLS 0) |
| Rendering cost | `content-visibility` below the last pinned scene; motion initialises on first scroll |

**Lighthouse.** Measured locally against a CDN-like server, with `prefers-reduced-motion: no-preference` forced so 3D and motion are included. The host is a laptop with a Lighthouse CPU benchmark of about 930–1,020.

| Page | Mobile P · A · BP · SEO | Desktop P · A · BP · SEO |
|---|---|---|
| Home | 80 · 100 · 100 · 100 (median of 3) | 98 · 100 · 100 · 100 (median of 3) |
| Designs | 76 · 100 · 100 · 100 (median of 3) | 100 · 100* · 100 · 100 |
| Design detail | 87 · 100 · 100 · 100 | 98 · 100 · 100 · 100 |
| Wedding | 84 · 100 · 100 · 100 | 97 · 100 · 100 · 100 |
| Pricing | 88 · 100 · 100 · 100 | 100 · 100 · 100 · 100 |
| Journal article | 93 · 100 · 100 · 100 | 100 · 100* · 100 · 100 |
| Live invitation | 87 · 100 · 100 · 63† | 100 · 100 · 100 · 63† |
| Privacy | 95 · 100 · 100 · 100 | — |

CLS is **0** on every page measured. Desktop LCP is 0.2–1.2s. Mobile LCP is 0.9–3.9s (simulated slow 4G with a 4× CPU slowdown).
\* Fixed after the first run (a contrast token and a duplicate link label) and re-verified at 100.
† Sample invitations are `noindex` on purpose, because they hold placeholder names.

**Against target:** desktop clears 90 everywhere. Mobile clears 90 on content pages. Home (80) and the designs browser (76) fall short, held back mainly by React and Next.js hydration on a low-power host. Next steps are in §7.

## 6. Testing

- TypeScript strict: 0 errors. Production build: 816 routes.
- Link audit: about 87,000 internal references across 814 HTML pages, **0 broken**.
- Real-Chrome QA at desktop 1440×900 and mobile 390×844: screenshots of every key page and each stage of the home story, console errors, failed requests, broken images, horizontal overflow, one `h1` per page, and the RSVP flow (validation errors, then a successful reply).
- Reduced-motion path verified: this machine reports reduced motion, and the site correctly served the static, no-3D version.

## 7. Open items

1. **Locales.** The current site serves 9 languages; v2 is English. The structure is ready for locale routes.
2. **Catalogue API.** Replace the extracted JSON with the live catalogue, including real collection membership (v2 uses a documented keyword mapping).
3. **Story pages and music.** Nine-page sequences and opening music live behind the app and weren't available to the proposal.
4. **Mobile performance.** Move to partial hydration of static sections (or a lighter runtime for marketing pages) to bring home and designs past 90 on low-end phones.
5. **Pricing copy.** The current listing cards ("from ₹499/₹799") disagree with the pricing page (₹299/₹399). Confirm which is correct.
6. **Brand clearance.** Trademark and domain checks for "ShaadiLink"; legal review of the rebranded policies.
7. **Project folder.** The source folder is still named `toran-v2` (Windows held a lock on it during the rename); `package.json` already says `shaadilink-v2`. Rename the folder once nothing has it open.
