/**
 * Media pipeline. Reads the product's painted artwork from the mirror and
 * writes right-sized, modern-format variants into /public/media.
 *
 *  - design art      → 320w / 480w, AVIF + WebP (cards are 3:4)
 *  - gate layers     → WebGL textures at 1024px and 1672px height (WebP)
 *  - hero posters    → pre-composited closed + open gate, AVIF + WebP, two widths
 *  - openings strip  → small door/beyond layers for the CSS "openings" sequence
 *
 * Idempotent: skips files that already exist unless FORCE=1.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const MEDIA = path.resolve(process.env.MEDIA || '../media.shubhinvitations.com');
const OUT = path.resolve('public/media');
const FORCE = process.env.FORCE === '1';
const manifest = JSON.parse(fs.readFileSync('scripts/.media-manifest.json', 'utf8'));
sharp.concurrency(4);

const ensure = (p) => fs.mkdirSync(path.dirname(p), { recursive: true });
const fresh = (p) => FORCE || !fs.existsSync(p);
let written = 0;

async function variant(input, out, { width, height, format, quality }) {
  if (!fresh(out)) return;
  ensure(out);
  let img = sharp(input).resize({ width, height, fit: 'inside', withoutEnlargement: true });
  img = format === 'avif' ? img.avif({ quality, effort: 2 }) : img.webp({ quality, effort: 5 });
  await img.toFile(out);
  written++;
}

/* 1. design art ------------------------------------------------------- */
const queue = [];
for (const rel of manifest) {
  const src = path.join(MEDIA, rel);
  if (!fs.existsSync(src)) continue;
  const base = path.join(OUT, rel.replace(/\.webp$/, ''));
  for (const w of [320, 480]) {
    queue.push(() => variant(src, `${base}-${w}.avif`, { width: w, format: 'avif', quality: 52 }));
    queue.push(() => variant(src, `${base}-${w}.webp`, { width: w, format: 'webp', quality: 74 }));
  }
}

/* 2. gates (WebGL textures + posters) --------------------------------- */
export const GATES = ['jugnu-parda', 'oud-darwaza', 'sunehri-phatak'];
const LAYERS = ['beyond', 'door-left', 'door-right', 'arch'];
for (const g of GATES) {
  for (const l of LAYERS) {
    const src = path.join(MEDIA, 'openings/gates', g, `${l}.webp`);
    for (const h of [1024, 1672]) {
      queue.push(Object.assign(() => variant(src, path.join(OUT, 'gates', g, `${l}-${h}.webp`), { height: h, format: 'webp', quality: l === 'beyond' ? 72 : 80 }), { priority: 2 }));
    }
  }
}

async function composite(g, open) {
  const dir = path.join(MEDIA, 'openings/gates', g);
  const p = (f) => path.join(dir, `${f}.webp`);
  const bm = await sharp(p('beyond')).metadata();
  const dl = await sharp(p('door-left')).metadata();
  const layers = open
    ? [{ input: p('arch'), left: 0, top: 0 }]
    : [
        { input: p('door-left'), left: Math.round(bm.width / 2 - dl.width), top: 0 },
        { input: p('door-right'), left: Math.round(bm.width / 2), top: 0 },
        { input: p('arch'), left: 0, top: 0 },
      ];
  return sharp(p('beyond')).composite(layers).png().toBuffer();
}
for (const g of GATES) {
  for (const state of ['closed', 'open']) {
    queue.push(Object.assign(async () => {
      const outs = [480, 600, 800].flatMap((w) => ['avif', 'webp'].map((f) => [w, f]));
      if (outs.every(([w, f]) => !fresh(path.join(OUT, 'gates', g, `poster-${state}-${w}.${f}`)))) return;
      const buf = await composite(g, state === 'open');
      for (const [w, f] of outs) await variant(buf, path.join(OUT, 'gates', g, `poster-${state}-${w}.${f}`), { width: w, format: f, quality: f === 'avif' ? 50 : 72 });
    }, { priority: 3 }));
  }
}

/* 3. openings strip (six doorways for the scroll sequence) ------------- */
export const OPENINGS = ['deco-gates', 'chaand-dwar', 'mor-pankh', 'phoolon-ki-deewar', 'pichwai-pat', 'raag-dwar'];
for (const g of OPENINGS) {
  for (const l of LAYERS) {
    const src = path.join(MEDIA, 'openings/gates', g, `${l}.webp`);
    queue.push(Object.assign(() => variant(src, path.join(OUT, 'openings', g, `${l}.webp`), { height: 640, format: 'webp', quality: 68 }), { priority: 1 }));
  }
}

/* run ------------------------------------------------------------------ */
const POOL = 6;
// hero + openings first, then the catalogue
queue.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
let i = 0;
await Promise.all(Array.from({ length: POOL }, async () => { while (i < queue.length) await queue[i++](); }));

// size report
function du(dir) { let n = 0; for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); n += e.isDirectory() ? du(p) : fs.statSync(p).size; } return n; }
console.log(`wrote ${written} files · public/media = ${(du(OUT) / 1048576).toFixed(1)} MB`);
