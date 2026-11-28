/**
 * Minimal CDN-like static server for `out/` (testing & Lighthouse):
 * brotli/gzip for text, long-lived immutable caching for hashed assets and
 * media, trailing-slash directories, real 404s.
 *   PORT=4321 node scripts/serve.mjs
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve('out');
const PORT = Number(process.env.PORT || 4321);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.ics': 'text/calendar',
};
const COMPRESS = new Set(['.html', '.js', '.css', '.json', '.txt', '.xml', '.svg', '.webmanifest']);
const cache = new Map();

/**
 * Next 16 static export writes RSC segment files as folders
 * (`__next.designs/__PAGE__.txt`) while the router requests the dot-joined
 * name (`__next.designs.__PAGE__.txt`). Hosts need this one rewrite:
 *   /<dir>/__next.a.b.c.txt  →  /<dir>/__next.a/b/c.txt
 */
function segmentRewrite(p) {
  const base = path.basename(p);
  const m = base.match(/^__next\.(.+)\.txt$/);
  if (!m) return null;
  const parts = m[1].split('.');
  if (parts.length < 2) return null;
  return path.join(path.dirname(p), `__next.${parts[0]}`, ...parts.slice(1, -1), `${parts[parts.length - 1]}.txt`);
}

function resolve(urlPath) {
  let p = path.join(ROOT, decodeURIComponent(urlPath.split('?')[0]));
  if (!fs.existsSync(p)) { const r = segmentRewrite(p); if (r && fs.existsSync(r)) return r; }
  if (!p.startsWith(ROOT)) return null;
  try {
    const st = fs.statSync(p);
    if (st.isDirectory()) p = path.join(p, 'index.html');
  } catch {
    if (fs.existsSync(`${p}.html`)) p = `${p}.html`;
  }
  return fs.existsSync(p) && fs.statSync(p).isFile() ? p : null;
}

http.createServer((req, res) => {
  const url = req.url || '/';
  // directories without a trailing slash redirect, as a CDN would
  const raw = path.join(ROOT, decodeURIComponent(url.split('?')[0]));
  if (!url.split('?')[0].endsWith('/') && fs.existsSync(raw) && fs.statSync(raw).isDirectory()) {
    res.writeHead(308, { Location: `${url.split('?')[0]}/${url.includes('?') ? `?${url.split('?')[1]}` : ''}` });
    return res.end();
  }
  let file = resolve(url);
  let status = 200;
  if (!file) { file = path.join(ROOT, '404.html'); status = 404; }
  const ext = path.extname(file);
  const headers = { 'Content-Type': TYPES[ext] || 'application/octet-stream', Vary: 'Accept-Encoding' };
  headers['Cache-Control'] = /\/_next\/static\//.test(url) || /\/media\//.test(url) ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'public, max-age=0, must-revalidate' : 'public, max-age=86400';
  const ae = String(req.headers['accept-encoding'] || '');
  if (COMPRESS.has(ext)) {
    const enc = ae.includes('br') ? 'br' : ae.includes('gzip') ? 'gzip' : null;
    if (enc) {
      const key = `${file}|${enc}|${fs.statSync(file).mtimeMs}`; // a rebuild invalidates the cached body
      if (!cache.has(key)) {
        const buf = fs.readFileSync(file);
        cache.set(key, enc === 'br' ? zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }) : zlib.gzipSync(buf, { level: 9 }));
      }
      res.writeHead(status, { ...headers, 'Content-Encoding': enc });
      return res.end(cache.get(key));
    }
  }
  res.writeHead(status, headers);
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`serving out/ on http://localhost:${PORT}`));
