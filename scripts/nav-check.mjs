/**
 * Client-side navigation check: on each source page, click every internal link the way a guest
 * would (hydrated app, Next router), then verify the URL and the page's <h1> are the ones that
 * link promises. Catches links that land on the wrong page, stale RSC payloads and 404s.
 *   BASE=https://… node scripts/nav-check.mjs [source …]
 */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const BASE = (process.env.BASE || 'http://localhost:4321').replace(/\/$/, '');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = path.resolve('out');
const SOURCES = process.argv.slice(2).length ? process.argv.slice(2) : [
  '/invitations/', '/invitations/wedding/', '/invitations/wedding/bengali/', '/invitations/haldi/',
  '/', '/designs/', '/designs/chaand-kalayein/', '/traditions/bengali/', '/blog/', '/pricing/',
];
const MOBILE = !!process.env.MOBILE;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The h1 a route renders, read from the exported HTML (text only, tags stripped). */
function expectedH1(pathname) {
  const p = pathname.endsWith('/') ? pathname : pathname + '/';
  const file = path.join(OUT, p, 'index.html');
  if (!fs.existsSync(file)) return null;
  const html = fs.readFileSync(file, 'utf8');
  const m = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  return m ? clean(m[1].replace(/<[^>]+>/g, ' ')) : '';
}
const clean = (s) => s.replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport(MOBILE ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1366, height: 860 });
await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); // skip curtains: faster, same routing
const bad = [];
let checked = 0;
const seen = new Set();

for (const src of SOURCES) {
  await page.goto(BASE + src, { waitUntil: 'networkidle2', timeout: 60000 });
  // MAIN_ONLY=1: only the page's own content links (header and footer are the same on every page)
  const links = await page.evaluate((mainOnly) => [...new Set([...document.querySelectorAll(mainOnly ? 'main a[href]' : 'a[href]')]
    .filter((a) => a.origin === location.origin && !a.hasAttribute('download') && a.target !== '_blank')
    .map((a) => a.pathname + a.search + a.hash))], !!process.env.MAIN_ONLY);
  for (const href of links) {
    const key = src.split('/')[1] + '|' + href; // one check per link per section is enough
    if (seen.has(key)) continue;
    seen.add(key);
    if (page.url() !== BASE + src) await page.goto(BASE + src, { waitUntil: 'networkidle2', timeout: 60000 });
    await wait(150);
    const ok = await page.evaluate((h) => {
      const a = [...document.querySelectorAll('a[href]')].find((x) => x.pathname + x.search + x.hash === h);
      if (!a) return false;
      a.scrollIntoView({ block: 'center' });
      a.click();
      return true;
    }, href);
    if (!ok) continue;
    const want = new URL(href, BASE);
    try {
      await page.waitForFunction((p) => location.pathname === p, { timeout: 8000 }, want.pathname);
    } catch { /* fall through and report where it went */ }
    await page.waitForNetworkIdle({ idleTime: 250, timeout: 10000 }).catch(() => {});
    await wait(200);
    const got = await page.evaluate(() => ({ path: location.pathname, h1: (document.querySelector('h1')?.textContent || '').replace(/\s+/g, ' ').trim() }));
    const exp = expectedH1(want.pathname);
    checked++;
    const issues = [];
    if (got.path !== want.pathname) issues.push(`landed on ${got.path}`);
    if (exp === null) issues.push('no exported page');
    // compare without whitespace: the visible split heading and its screen-reader copy differ only in spacing
    else if (clean(got.h1).replace(/\s+/g, '') !== exp.replace(/\s+/g, '')) issues.push(`h1 "${got.h1.slice(0, 60)}" ≠ "${exp.slice(0, 60)}"`);
    if (issues.length) { bad.push({ src, href, issues }); console.log(`✗ ${src} → ${href}: ${issues.join('; ')}`); }
  }
  console.log(`· ${src}: ${links.length} links`);
}
console.log(`\n${checked} clicks, ${bad.length} wrong`);
fs.mkdirSync('reports', { recursive: true });
fs.writeFileSync('reports/nav-check.json', JSON.stringify(bad, null, 2));
await browser.close();
