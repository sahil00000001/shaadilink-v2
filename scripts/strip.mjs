// Side-by-side strip of audit screens at phone size: node scripts/strip.mjs <route-slug> 0,1,5 [out.jpg]
import sharp from 'sharp';
import path from 'node:path';
const [slug, list, out = `reports/mobile/_strip.jpg`] = process.argv.slice(2);
const ids = list.split(',').map((n) => n.padStart(2, '0'));
const W = 360, H = 780;
const tiles = await Promise.all(ids.map(async (id, i) => ({ input: await sharp(path.join('reports/mobile', slug, `${id}.jpg`)).resize(W, H).toBuffer(), left: i * (W + 6), top: 0 })));
await sharp({ create: { width: ids.length * (W + 6), height: H, channels: 3, background: '#f0f' } }).composite(tiles).jpeg({ quality: 82 }).toFile(out);
console.log(out);
