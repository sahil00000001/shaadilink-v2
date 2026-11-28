/**
 * Minimal PDF → SVG converter for the ShaadiLink logo (Illustrator export:
 * filled paths only — m/l/c/v/y/h/re, q/Q/cm, rg). Writes one <path> per
 * filled subpath group so the mark and wordmark can be animated separately.
 *   node scripts/pdf2svg.mjs "<logo.pdf>" brand/
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const [, , input, outDir = 'brand'] = process.argv;
const buf = fs.readFileSync(input);
const raw = buf.toString('latin1');
const box = raw.match(/\/MediaBox\s*\[\s*([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s*\]/).slice(1).map(Number);
const [W, H] = [box[2] - box[0], box[3] - box[1]];

// first inflatable content stream that draws (contains " rg")
let content = '';
for (const m of raw.matchAll(/stream\r?\n/g)) {
  const start = m.index + m[0].length;
  const end = raw.indexOf('endstream', start);
  try {
    const s = zlib.inflateSync(buf.subarray(start, end)).toString('latin1');
    if (/\brg\b/.test(s) && /\bc\b/.test(s)) { content = s; break; }
  } catch { /* not flate */ }
}
if (!content) throw new Error('no drawable content stream');

const tokens = content.match(/\/[^\s/\[\]()<>]+|[-+]?\d*\.?\d+(?:e[-+]?\d+)?|[A-Za-z*'"]+|\[|\]/g);
const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
let ctm = [1, 0, 0, 1, 0, 0];
const stack = [];
let fill = '#000';
let d = '';
let cur = [0, 0];
const shapes = [];
const nums = [];
const pt = (x, y) => {
  const X = ctm[0] * x + ctm[2] * y + ctm[4];
  const Y = ctm[1] * x + ctm[3] * y + ctm[5];
  return `${(X - box[0]).toFixed(2)} ${(H - (Y - box[1])).toFixed(2)}`;
};
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
let inClip = false;

for (const t of tokens) {
  if (/^[-+]?\d*\.?\d+/.test(t)) { nums.push(Number(t)); continue; }
  const n = nums.splice(0);
  switch (t) {
    case 'q': stack.push([...ctm]); break;
    case 'Q': ctm = stack.pop() || [1, 0, 0, 1, 0, 0]; break;
    case 'cm': ctm = mul(n, ctm); break;
    case 'rg': fill = hex(n[0], n[1], n[2]); break;
    case 'm': d += `M${pt(n[0], n[1])}`; cur = [n[0], n[1]]; break;
    case 'l': d += `L${pt(n[0], n[1])}`; cur = [n[0], n[1]]; break;
    case 'c': d += `C${pt(n[0], n[1])} ${pt(n[2], n[3])} ${pt(n[4], n[5])}`; cur = [n[4], n[5]]; break;
    case 'v': d += `C${pt(cur[0], cur[1])} ${pt(n[0], n[1])} ${pt(n[2], n[3])}`; cur = [n[2], n[3]]; break;
    case 'y': d += `C${pt(n[0], n[1])} ${pt(n[2], n[3])} ${pt(n[2], n[3])}`; cur = [n[2], n[3]]; break;
    case 'h': d += 'Z'; break;
    case 're': d += `M${pt(n[0], n[1])}L${pt(n[0] + n[2], n[1])}L${pt(n[0] + n[2], n[1] + n[3])}L${pt(n[0], n[1] + n[3])}Z`; break;
    case 'W': case 'W*': inClip = true; break;
    case 'n': d = ''; inClip = false; break;
    case 'f': case 'F': case 'f*': case 'B': case 'b':
      if (d && !inClip) shapes.push({ fill, d, rule: t === 'f*' ? 'evenodd' : 'nonzero' });
      d = ''; inClip = false; break;
    default: break;
  }
}

// bounding boxes (from coordinates in d)
for (const s of shapes) {
  const c = s.d.match(/-?\d+\.?\d*/g).map(Number);
  const xs = c.filter((_, i) => i % 2 === 0), ys = c.filter((_, i) => i % 2 === 1);
  s.bbox = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
const bg = shapes.find((s) => s.bbox[2] - s.bbox[0] > W * 0.95);
const art = shapes.filter((s) => s !== bg);
const cy = (s) => (s.bbox[1] + s.bbox[3]) / 2;
const markShapes = art.filter((s) => cy(s) < 570);
const wordShapes = art.filter((s) => cy(s) >= 570);
const union = (list) => list.reduce((a, s) => [Math.min(a[0], s.bbox[0]), Math.min(a[1], s.bbox[1]), Math.max(a[2], s.bbox[2]), Math.max(a[3], s.bbox[3])], [Infinity, Infinity, -Infinity, -Infinity]);
const colors = [...new Set(art.map((s) => s.fill))];

const svg = (list, b, pad = 0, id = '') => {
  const [x0, y0, x1, y1] = [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1 - x0).toFixed(1)} ${(y1 - y0).toFixed(1)}"${id ? ` id="${id}"` : ''}>\n${list.map((s, i) => `<path data-i="${i}" fill="${s.fill}"${s.rule === 'evenodd' ? ' fill-rule="evenodd"' : ''} d="${s.d}"/>`).join('\n')}\n</svg>\n`;
};
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'shaadilink-logo.svg'), svg(art, union(art), 12));
fs.writeFileSync(path.join(outDir, 'shaadilink-mark.svg'), svg(markShapes, union(markShapes), 4));
fs.writeFileSync(path.join(outDir, 'shaadilink-wordmark.svg'), svg(wordShapes, union(wordShapes), 4));
fs.writeFileSync(path.join(outDir, 'shapes.json'), JSON.stringify({ W, H, colors, bg: bg?.fill, mark: markShapes.map((s) => ({ fill: s.fill, bbox: s.bbox.map((v) => +v.toFixed(1)) })), word: wordShapes.map((s) => ({ fill: s.fill, bbox: s.bbox.map((v) => +v.toFixed(1)) })) }, null, 1));
console.log({ page: [W, H], shapes: shapes.length, mark: markShapes.length, word: wordShapes.length, colors, background: bg?.fill, markBox: union(markShapes).map(Math.round), wordBox: union(wordShapes).map(Math.round) });
