/**
 * ShaadiLink brand assets, built from the official vector logo
 * (brand/*.svg, converted from the Illustrator PDF by scripts/pdf2svg.mjs):
 *   public/brand/  lockup (horizontal), logo (stacked), mark — each in
 *                  official colours and a reversed variant for night surfaces
 *   public/        favicon.svg, PNG app icons, manifest, OG card
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const PUB = path.resolve('public');
const OUT = path.join(PUB, 'brand');
fs.mkdirSync(OUT, { recursive: true });

const CRIMSON = /#a3163[34]|#a31534/gi;
const CREAM = '#FAF4E8';
const KOHL = '#12100d';

const read = (f) => fs.readFileSync(path.resolve('brand', f), 'utf8');
const parts = (svg) => ({ vb: svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number), inner: svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '') });
const mark = parts(read('shaadilink-mark.svg'));
const word = parts(read('shaadilink-wordmark.svg'));
const logo = read('shaadilink-logo.svg');
const reverse = (s) => s.replace(CRIMSON, CREAM); // "Shaadi" reads on dark; the mark keeps its crimson

// horizontal lockup: mark at 1.3× the wordmark height, centred vertically
const wh = word.vb[3], mh = wh * 1.3, ms = mh / mark.vb[3], mw = mark.vb[2] * ms, gap = wh * 0.32;
const lockupW = mw + gap + word.vb[2], lockupH = mh;
const lockup = (wordInner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lockupW.toFixed(1)} ${lockupH.toFixed(1)}">
<g transform="scale(${ms.toFixed(4)}) translate(${-mark.vb[0]} ${-mark.vb[1]})">${mark.inner}</g>
<g transform="translate(${(mw + gap).toFixed(1)} ${((mh - wh) / 2).toFixed(1)}) translate(${-word.vb[0]} ${-word.vb[1]})">${wordInner}</g>
</svg>\n`;

const files = {
  'shaadilink-lockup.svg': lockup(word.inner),
  'shaadilink-lockup-reverse.svg': lockup(reverse(word.inner)),
  'shaadilink-logo.svg': logo,
  'shaadilink-logo-reverse.svg': logo.replace(/(<path[^>]*data-i="(\d+)"[^>]*>)/g, (m) => m), // replaced below per-shape
  'shaadilink-mark.svg': read('shaadilink-mark.svg'),
};
// stacked reverse: only wordmark shapes (below the mark) turn cream
const shapes = JSON.parse(fs.readFileSync(path.resolve('brand/shapes.json'), 'utf8'));
files['shaadilink-logo-reverse.svg'] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${parts(logo).vb.join(' ')}">\n${mark.inner}\n${reverse(word.inner)}\n</svg>\n`;
for (const [f, s] of Object.entries(files)) fs.writeFileSync(path.join(OUT, f), s);

// favicon + icons: the mark on cream (official ground)
const mvb = mark.vb;
const square = (pad) => {
  const side = Math.max(mvb[2], mvb[3]) * (1 + pad * 2);
  const x = mvb[0] - (side - mvb[2]) / 2, y = mvb[1] - (side - mvb[3]) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x.toFixed(1)} ${y.toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}"><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}" fill="${CREAM}"/>${mark.inner}</svg>`;
};
fs.writeFileSync(path.join(PUB, 'favicon.svg'), square(0.06));
await sharp(Buffer.from(square(0.1)), { density: 300 }).resize(192, 192).png().toFile(path.join(PUB, 'icon-192.png'));
await sharp(Buffer.from(square(0.16)), { density: 600 }).resize(512, 512).png().toFile(path.join(PUB, 'icon-512.png'));
await sharp(Buffer.from(square(0.1)), { density: 300 }).resize(180, 180).png().toFile(path.join(PUB, 'apple-icon.png'));

fs.writeFileSync(path.join(PUB, 'manifest.webmanifest'), JSON.stringify({
  name: 'ShaadiLink — wedding invitations, beautifully linked', short_name: 'ShaadiLink', start_url: '/', display: 'standalone',
  background_color: CREAM, theme_color: KOHL,
  icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }],
}, null, 2));

// Open Graph card: cream ground, the official logo left, the opening gate right
const gate = path.resolve('../media.shubhinvitations.com/openings/gates/jugnu-parda');
const logoPng = await sharp(Buffer.from(logo), { density: 300 }).resize({ width: 520 }).png().toBuffer();
const layers = [{ input: logoPng, left: 80, top: 60 }];
if (fs.existsSync(gate)) {
  const bm = await sharp(path.join(gate, 'beyond.webp')).metadata();
  const dl = await sharp(path.join(gate, 'door-left.webp')).metadata();
  const card = await sharp(path.join(gate, 'beyond.webp')).composite([
    { input: path.join(gate, 'door-left.webp'), left: Math.round(bm.width / 2 - dl.width), top: 0 },
    { input: path.join(gate, 'door-right.webp'), left: Math.round(bm.width / 2), top: 0 },
    { input: path.join(gate, 'arch.webp'), left: 0, top: 0 },
  ]).png().toBuffer();
  const art = await sharp(card).resize({ height: 560 }).toBuffer();
  const am = await sharp(art).metadata();
  layers.push({ input: art, left: 1200 - 90 - am.width, top: 35 });
}
const caption = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="620" height="80"><text x="0" y="40" font-family="Georgia, serif" font-size="34" fill="#3a2a20">Wedding invitations, beautifully linked</text></svg>`);
layers.push({ input: caption, left: 92, top: 520 });
await sharp({ create: { width: 1200, height: 630, channels: 3, background: CREAM } }).composite(layers).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(PUB, 'og.jpg'));
console.log('brand assets:', Object.keys(files).join(', '), '+ favicon, icons, manifest, og.jpg');
