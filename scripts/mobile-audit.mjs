/**
 * Mobile layout audit in real Chrome.
 *   BASE=http://localhost:4321 node scripts/mobile-audit.mjs [route …]
 *   WIDTHS=360,390,412  SHOT_WIDTH=360  (visual capture width)
 *
 * For every route and phone width: scroll screen by screen (so lazy art, reveals and pinned
 * scenes run), and on every screen flag
 *   - page-level horizontal scroll
 *   - visible elements that poke outside the viewport and are not clipped by an ancestor
 *   - text that is clipped inside its own box
 *   - text smaller than 12px, tap targets smaller than 40px
 * At SHOT_WIDTH it also saves every screen and a contact sheet per route:
 *   reports/mobile/<route>.jpg
 */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const BASE = (process.env.BASE || 'http://localhost:4321').replace(/\/$/, '');
const OUT = path.resolve('reports/mobile');
const WIDTHS = (process.env.WIDTHS || '360,390,412').split(',').map(Number);
const SHOT_WIDTH = Number(process.env.SHOT_WIDTH || 360);
const HEIGHT = { 360: 780, 375: 812, 390: 844, 412: 915, 430: 932 };
const ROUTES = process.argv.slice(2).length ? process.argv.slice(2) : [
  '/', '/designs/', '/designs/chaand-kalayein/', '/invitations/', '/invitations/wedding/', '/invitations/wedding/gujarati/',
  '/invitations/birthday/', '/traditions/north-hindu/', '/pricing/', '/offers/', '/blog/', '/blog/wedding-invitation-wording/',
  '/contact/', '/privacy/', '/sample/chaand-kalayein/', '/brand-book/', '/does-not-exist/',
];
const slug = (r) => (r === '/' ? 'home' : r.replace(/^\/|\/$/g, '').replace(/\//g, '_'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars'],
});

/* runs inside the page: layout faults on the current screen */
function scan() {
  const vw = window.innerWidth, vh = window.innerHeight, out = { overflowX: document.documentElement.scrollWidth - vw, poke: [], clipText: [], small: [], tap: [] };
  const name = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += `#${el.id}`;
    const c = (typeof el.className === 'string' ? el.className : el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 3);
    if (c.length) s += `.${c.join('.')}`;
    const p = el.parentElement; if (p && p !== document.body) { const pc = (typeof p.className === 'string' ? p.className : '').trim().split(/\s+/).filter(Boolean)[0]; s = `${p.tagName.toLowerCase()}${pc ? `.${pc}` : ''} > ${s}`; }
    return s;
  };
  const visible = (el, r) => { if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > vh) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05; };
  const clipped = (el) => { // an ancestor clips horizontally inside the viewport
    for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.overflowX !== 'visible' || cs.clipPath !== 'none' || cs.contain.includes('paint')) { const r = a.getBoundingClientRect(); if (r.left >= -1 && r.right <= vw + 1) return true; }
    }
    return false;
  };
  for (const el of document.querySelectorAll('body *')) {
    if (['SCRIPT', 'STYLE', 'svg', 'path', 'BR', 'SOURCE', 'TEMPLATE'].includes(el.tagName) || el.closest('svg')) continue;
    const r = el.getBoundingClientRect(); if (!visible(el, r)) continue;
    if ((r.right > vw + 1.5 || r.left < -1.5) && !clipped(el) && getComputedStyle(el).position !== 'fixed') out.poke.push(`${name(el)} [${Math.round(r.left)}→${Math.round(r.right)}]`);
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
    if (hasText && !el.closest('.sr-only, [aria-hidden="true"]')) {
      const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize);
      if (fs < 12) out.small.push(`${name(el)} ${fs}px "${el.textContent.trim().slice(0, 24)}"`);
      if (el.matches('.btn, .chip')) {
        // a button label must stay on one line
        const lines = new Set();
        const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = tw.nextNode(); n; n = tw.nextNode()) {
          if (!n.textContent.trim()) continue;
          const rg = document.createRange(); rg.selectNodeContents(n);
          [...rg.getClientRects()].filter((q) => q.width > 2).forEach((q) => lines.add(Math.round(q.top / 4))); // text only: icons sit at other heights
        }
        if (lines.size > 1) out.clipText.push(`${name(el)} WRAPS "${el.textContent.trim().slice(0, 30)}"`);
      } else if (el.scrollWidth > el.clientWidth + 2 && cs.overflowX !== 'visible' && cs.textOverflow !== 'ellipsis' && el.clientWidth > 0) out.clipText.push(`${name(el)} "${el.textContent.trim().slice(0, 30)}"`);
    }
    if (el.matches('a[href], button, input:not([type=hidden]), select, summary, [role=button]')) {
      // touch targets: 40px tall (Apple/Google guidance) and at least 24px wide (WCAG 2.5.8)
      // a radio/checkbox inside its <label> is tapped through the label: measure what the finger hits
      const t = el.matches('input') && el.closest('label') ? el.closest('label').getBoundingClientRect() : r;
      if ((t.height < 40 || t.width < 24) && !el.closest('p, li p, .prose') && el.textContent.trim().length < 40) out.tap.push(`${name(el)} ${Math.round(t.width)}×${Math.round(t.height)} "${el.textContent.trim().slice(0, 20)}"`);
    }
  }
  return out;
}

const summary = [];
for (const route of ROUTES) {
  for (const w of WIDTHS) {
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    await page.setViewport({ width: w, height: HEIGHT[w] || 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36');
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
    await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 90000 });
    await wait(700);
    // phones start motion/3D on the first touch: fire one without tapping whatever sits under a finger
    await page.evaluate(() => window.dispatchEvent(new Event('touchstart'))).catch(() => {});
    await wait(500);
    if (route.startsWith('/sample/')) { // audit the opened invitation, not just its cover
      const seal = await page.$('.invite__seal');
      if (seal) { await seal.tap(); await wait(3200); }
    }
    const faults = { overflowX: 0, poke: new Set(), clipText: new Set(), small: new Set(), tap: new Set() };
    const shots = [];
    const vh = HEIGHT[w] || 844;
    let y = 0, i = 0;
    for (;;) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await wait(650);
      const f = await page.evaluate(scan);
      faults.overflowX = Math.max(faults.overflowX, f.overflowX);
      for (const k of ['poke', 'clipText', 'small', 'tap']) f[k].forEach((x) => faults[k].add(x));
      if (w === SHOT_WIDTH) shots.push(await page.screenshot({ type: 'jpeg', quality: 70 }));
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      if (y + vh >= total - 2 || i > 60) break;
      y = Math.min(total - vh, y + Math.round(vh * 0.8)); i++;
    }
    // extra states on the shot width: the menu open
    if (w === SHOT_WIDTH && route === '/pricing/') {
      await page.evaluate(() => window.scrollTo(0, 0)); await wait(300);
      const btn = await page.$('header button[aria-expanded]');
      if (btn) { await btn.tap(); await wait(900); shots.push(await page.screenshot({ type: 'jpeg', quality: 70 })); const f = await page.evaluate(scan); f.poke.forEach((x) => faults.poke.add(`(menu) ${x}`)); }
    }
    if (w === SHOT_WIDTH && shots.length) {
      const dir = path.join(OUT, slug(route)); fs.mkdirSync(dir, { recursive: true });
      const TW = 234, TH = Math.round(TW * vh / w), cols = 8, rows = Math.ceil(shots.length / cols);
      const tiles = await Promise.all(shots.map(async (b, k) => { fs.writeFileSync(path.join(dir, `${String(k).padStart(2, '0')}.jpg`), b); return { input: await sharp(b).resize(TW, TH).composite([{ input: Buffer.from(`<svg width="${TW}" height="26"><rect width="100%" height="100%" fill="#000" opacity=".55"/><text x="6" y="19" font-size="16" fill="#fff" font-family="Arial">${k}</text></svg>`), top: TH - 26, left: 0 }]).toBuffer(), left: (k % cols) * (TW + 4), top: Math.floor(k / cols) * (TH + 4) }; }));
      await sharp({ create: { width: cols * (TW + 4), height: rows * (TH + 4), channels: 3, background: '#222' } }).composite(tiles).jpeg({ quality: 80 }).toFile(path.join(OUT, `${slug(route)}.jpg`));
    }
    const row = { route, w, screens: i + 1, overflowX: faults.overflowX, poke: [...faults.poke], clipText: [...faults.clipText], small: [...faults.small], tap: [...faults.tap], errors };
    summary.push(row);
    console.log(`${route.padEnd(36)} ${w}px  screens ${String(row.screens).padStart(2)}  overflowX ${row.overflowX}  poke ${row.poke.length}  clip ${row.clipText.length}  small ${row.small.length}  tap ${row.tap.length}  errors ${errors.length}`);
    await ctx.close();
  }
}
fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 2));
await browser.close();
