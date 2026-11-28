# ShaadiLink — v2 front-end proposal

A complete rebrand and new front-end for the invitation platform currently live at
shubhinvitations.com. New name, identity, design system, motion language and
3D experience; the same catalogue, content and product journeys.

Brand and creative direction: **Sahil Vashisht** (vashishtsahil99@gmail.com).

---

## Run it

```bash
npm install
npm run content   # extract catalogue/content from the HTTrack mirror  → src/content/*.json
npm run media     # build responsive AVIF/WebP + WebGL textures       → public/media
node scripts/build-brand.mjs   # favicon, app icons, manifest, OG image
npm run build     # static export → out/   (uses webpack; see "Build notes")
npm run serve     # CDN-like local server on http://localhost:4321
```

`MIRROR` and `MEDIA` env vars point the two extraction scripts at the mirror
(defaults: `../www.shubhinvitations.com`, `../media.shubhinvitations.com`).

### Quality tooling

| Script | What it checks |
|---|---|
| `node scripts/check-links.mjs` | Every internal `href`/`src`/`srcset` in `out/` resolves to a file |
| `node scripts/qa.mjs [routes…]` | Real Chrome, desktop 1440×900 + mobile 390×844: screenshots, console errors, failed requests, broken images, horizontal overflow, one `h1`, RSVP validation + submit. `REDUCED=1` tests the reduced-motion path |
| `node scripts/lighthouse.mjs [routes…]` | Lighthouse mobile + desktop, median of `RUNS` (default 3), forced to `prefers-reduced-motion: no-preference` so 3D/GSAP are measured |

On Windows Git Bash, prefix route arguments with `MSYS_NO_PATHCONV=1`.

---

## Architecture

- **Next.js 16 (App Router) static export.** 816 pre-rendered routes; deploy `out/` to any CDN.
- **No backend changes.** The editor, sign-in, payments and RSVP API stay on the current app. Every
  integration point lives in `src/lib/site.ts`:
  - `NEXT_PUBLIC_APP_ORIGIN` (default `https://www.shubhinvitations.com`): `/create/<slug>?category=`, `/sign-in`, `/contact?for=make`
  - `NEXT_PUBLIC_SITE_URL`: canonical/OG base
  - `NEXT_PUBLIC_SUPPORT_EMAIL`
- **Content** is extracted from the mirror into typed JSON (`src/content`) by `scripts/extract-content.mjs`,
  including a rebrand pass that renames the product but leaves ritual words (Shubh Vivah, Shubh Labh…) intact.
  In production, replace the JSON with the catalogue API.
- **Client JavaScript is opt-in.** Pages are server components; the only client islands are the header,
  hero gate, home motion, design browser, live invitation, tilt, copy buttons and cursor.
- **Client-safe taxonomy** (`src/lib/taxonomy.ts`) keeps the catalogue JSON out of shared bundles.

### Routes

| Route | Notes |
|---|---|
| `/` | 3D gate hero, threshold, openings, collection, album, features, traditions, pricing, questions |
| `/designs/` | Search + filters (occasion, tradition, kind, price, collection, sort), URL-synced. First 24 cards ship with the HTML; `/data/catalog.json` loads on intent |
| `/designs/[slug]/` | 353 design pages: art, tier price, kind, occasions, collections, related |
| `/sample/[slug]/` | Guest view: seal → doors open → names, live countdown, every function with directions + `.ics`, family blessings, RSVP with validation. `noindex` |
| `/invitations/`, `/invitations/[occasion]/` | 40 occasions with curated designs, FAQ (JSON-LD), related articles |
| `/invitations/wedding/`, `/invitations/wedding/[kind]/` | Wedding hub + 9 traditions |
| `/traditions/[slug]/` | 7 tradition guides: invocation, ceremonies in native script, traditional wording |
| `/pricing/`, `/offers/`, `/contact/` | Packages, tier matrix, coupon with copy-code, concierge |
| `/blog/`, `/blog/[slug]/` | 38 articles with TOC, summary, copyable message lists, FAQ |
| `/privacy/`, `/terms/`, `/refunds/` | Legal text (rebranded mechanically, needs legal review) |
| `/brand-book/` | Names considered, mark, palette, type, motion language, credits. `noindex` |

### 3D and motion

- `components/three/gate-scene.ts` (raw Three.js, dynamically imported): the product's own painted
  gate layers as planes; doors hinge open in 3D, one instanced draw call of GPU-animated petals,
  one of rising gold dust, a lens-shift camera that lines the scene up pixel-for-pixel with the
  static poster it replaces, and a scroll-driven push through the arch. No `Math.random()` in the
  render path; adaptive resolution; full disposal on unmount.
- Loading policy (`components/home/HeroGate.tsx`): capable desktops after idle; phones and
  mid-range devices on first touch; reduced motion or Save-Data never (CSS-only push instead).
- `components/home/HomeMotion.tsx` (GSAP + ScrollTrigger, initialised on first scroll): read-along
  manifesto, self-drawing garland, pinned openings with doors opening on cue, album page-turn,
  collection depth drift. `gsap.matchMedia` reverts everything for reduced motion and on unmount.
- Everything else is CSS: the signature "doorway reveal" (arch-masked rise), split headings,
  page transitions, the live invitation's opening.

## Deployment notes

**Vercel.** Import the repo (framework: Next.js, defaults). Vercel runs `npm run build` and serves the
static export from `out/`. `vercel.json` carries everything else:
- the RSC segment rewrites (note 1 below),
- long-lived cache headers for `/_next/static`, `/media` and `/fonts`,
- `X-Robots-Tag: noindex, nofollow` on every response, because this deployment is a proposal that
  mirrors the client's live content. Remove that header block when the site goes live on its own domain.

Canonical and Open Graph URLs use `NEXT_PUBLIC_SITE_URL`, else the Vercel production domain
(`NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL`), else the app origin.

1. **RSC segment rewrite (required for client navigation prefetch).** Next 16's static export
   writes `__next.<segment>/__PAGE__.txt` but the router requests `__next.<segment>.__PAGE__.txt`.
   Add one rewrite at the CDN: `/(.*)/__next.(a).(b…).txt → /$1/__next.a/b…/…txt`
   (see `segmentRewrite()` in `scripts/serve.mjs`; on Vercel it is in `vercel.json`). Without it
   navigation still works, but prefetches 404.
2. **Caching.** `/_next/static/*`, `/media/*` and `/fonts/*` are content-addressed or versioned. Serve
   them with `Cache-Control: public, max-age=31536000, immutable`, and serve HTML with `must-revalidate`.
3. **Compression.** Brotli for HTML/JS/CSS/JSON/SVG.

## Build notes

- This machine's Application Control policy blocks Next's native SWC binary, so builds use
  `next build --webpack` with WASM SWC. On a normal CI runner, Turbopack (`next build`) also works.
- Fonts are self-hosted from `public/fonts` and preloaded. Next's font preload tags are not emitted
  in this build mode, and each late font swap cost a full relayout.

## Known limitations

- **Site locales.** The current site serves hi/mr/gu/bn/ta/te/kn/ml/pa. v2 is English. Content and
  route structure are ready for locale segments, but the translated copy is not wired in.
- **Collection membership** is a documented keyword mapping (`COLLECTION_RULES` in the extractor):
  the mirror only contains collection shelves, not membership. Replace it with the catalogue field.
- **Story designs** show their cover. The nine-page sequences and per-design opening music live
  behind the app and were not in the mirror.
- **Sample RSVPs** are stored in `localStorage` (they're samples). Real invitations post to the existing API.
- **Price inconsistency in the current site.** Listing cards say "publish from ₹499/₹799" while the
  pricing page charges Premium ₹299 / Royal ₹399 on Basic. v2 uses the pricing page throughout.
  Confirm which is correct.
- **Brand clearance.** "ShaadiLink" needs trademark and domain checks before launch.
- **Folder name.** This folder is still `toran-v2` (the rename was blocked by a file lock); the package is
  `shaadilink-v2`. Rename the folder when nothing has it open.
