/**
 * Static link & asset audit over out/: every internal href, src and srcset
 * candidate must resolve to a file. External links are listed by host.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('out');
const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : p.endsWith('.html') && files.push(p); } })(ROOT);

const exists = (u) => {
  const clean = decodeURIComponent(u.split('#')[0].split('?')[0]);
  if (!clean || clean === '/') return true;
  const p = path.join(ROOT, clean);
  if (fs.existsSync(p) && fs.statSync(p).isFile()) return true;
  if (fs.existsSync(path.join(p, 'index.html'))) return true;
  return fs.existsSync(`${p}.html`);
};

const broken = new Map();
const external = new Map();
let checked = 0;
for (const f of files) {
  const html = fs.readFileSync(f, 'utf8');
  const page = '/' + path.relative(ROOT, f).replace(/\\/g, '/').replace(/index\.html$/, '');
  const urls = [];
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) urls.push(m[1]);
  for (const m of html.matchAll(/\ssrc[sS]et="([^"]+)"/g)) m[1].split(',').forEach((c) => urls.push(c.trim().split(/\s+/)[0]));
  for (let u of urls) {
    u = u.replace(/&amp;/g, '&');
    if (/^(mailto:|tel:|data:|#|javascript:)/.test(u)) continue;
    if (/^https?:\/\//.test(u)) { const h = new URL(u).host; external.set(h, (external.get(h) || 0) + 1); continue; }
    if (!u.startsWith('/')) u = path.posix.join(page.endsWith('/') ? page : path.posix.dirname(page), u);
    checked++;
    if (!exists(u)) { if (!broken.has(u)) broken.set(u, new Set()); broken.get(u).add(page); }
  }
}
console.log(`pages: ${files.length} · internal refs checked: ${checked} · broken targets: ${broken.size}`);
for (const [u, pages] of [...broken].slice(0, 40)) console.log(`  ✗ ${u}  ← ${[...pages].slice(0, 3).join(', ')}${pages.size > 3 ? ` (+${pages.size - 3})` : ''}`);
console.log('external hosts:', Object.fromEntries(external));
process.exitCode = broken.size ? 1 : 0;
