/**
 * Visual + runtime QA in real Chrome (puppeteer-core).
 *  - desktop 1440×900 and mobile 390×844 (touch, DPR 3)
 *  - scrolls each page to trigger reveals / pinned scenes, then screenshots
 *  - records console errors, page errors, failed requests, broken images,
 *    horizontal overflow
 *   BASE=http://localhost:4321 node scripts/qa.mjs [route ...]
 */
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE || 'http://localhost:4321';
const OUT = path.resolve(process.env.SHOTS || 'reports/shots');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync(OUT, { recursive: true });

const ROUTES = process.argv.slice(2).length ? process.argv.slice(2) : [
  '/', '/designs/', '/designs/chaand-kalayein/', '/designs/card-marigold/', '/invitations/', '/invitations/wedding/',
  '/invitations/wedding/gujarati/', '/invitations/birthday/', '/traditions/north-hindu/', '/pricing/', '/offers/',
  '/blog/', '/blog/wedding-invitation-wording/', '/contact/', '/privacy/', '/sample/chaand-kalayein/', '/brand-book/', '/does-not-exist/',
];
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
  { name: 'mobile', width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
];
const slug = (r) => (r === '/' ? 'home' : r.replace(/^\/|\/$/g, '').replace(/\//g, '_'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
const report = [];

for (const vp of VIEWPORTS) {
  for (const route of ROUTES) {
    // fresh, isolated context per page (no shared localStorage between runs)
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    await page.setViewport(vp);
    // this machine reports reduced motion at OS level; test the full experience explicitly
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: process.env.REDUCED ? 'reduce' : 'no-preference' }]);
    if (vp.isMobile) await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');
    const issues = { console: [], pageErrors: [], failed: [] };
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) issues.console.push(`${m.type()}: ${m.text().slice(0, 200)}`); });
    page.on('pageerror', (e) => issues.pageErrors.push(String(e.message).slice(0, 300)));
    page.on('requestfailed', (r) => issues.failed.push(`${r.failure()?.errorText} ${r.url()}`));
    page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/does-not-exist/')) issues.failed.push(`${r.status()} ${r.url()}`); });

    const t0 = Date.now();
    await page.goto(BASE + route, { waitUntil: 'networkidle0', timeout: 60000 });
    const loadMs = Date.now() - t0;
    const name = `${vp.name}-${slug(route)}`;

    if (route === '/') {
      // the hero: first paint, then after the 3D takes over (touch on mobile triggers it)
      await page.screenshot({ path: `${OUT}/${name}-0-hero.jpg`, type: 'jpeg', quality: 72 });
      if (vp.isMobile) await page.touchscreen.tap(5, 400).catch(() => {});
      else await page.mouse.move(700, 450);
      await wait(4200);
      await page.screenshot({ path: `${OUT}/${name}-1-hero-open.jpg`, type: 'jpeg', quality: 72 });
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      const stops = [0.06, 0.1, 0.16, 0.22, 0.28, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9, 0.97];
      let i = 2;
      for (const s of stops) {
        await page.evaluate((y) => window.scrollTo(0, y), Math.round(total * s));
        await wait(900);
        await page.screenshot({ path: `${OUT}/${name}-${String(i++).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 70 });
      }
    } else if (route.startsWith('/sample/')) {
      await page.screenshot({ path: `${OUT}/${name}-0-closed.jpg`, type: 'jpeg', quality: 72 });
      await page.click('.invite__seal');
      await wait(900);
      await page.screenshot({ path: `${OUT}/${name}-1-opening.jpg`, type: 'jpeg', quality: 72 });
      await wait(1800);
      await page.screenshot({ path: `${OUT}/${name}-2-open.jpg`, type: 'jpeg', quality: 72, fullPage: true });
      // RSVP validation then success
      await page.evaluate(() => document.querySelector('.invite__form')?.scrollIntoView());
      await page.click('.invite__form button[type=submit]');
      await wait(300);
      issues.rsvpErrors = await page.$$eval('.invite__form .error', (e) => e.length);
      await page.type('#name', 'Test Guest');
      await page.click('input[name=attending][value=yes]');
      await page.click('.invite__form button[type=submit]');
      await wait(400);
      issues.rsvpSent = !!(await page.$('.invite__thanks'));
    } else {
      // scroll through to fire reveals, then a full-page capture
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += vp.height * 0.7) { await page.evaluate((v) => window.scrollTo(0, v), y); await wait(120); }
      await page.evaluate(() => window.scrollTo(0, 0));
      await wait(700);
      await page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 66, fullPage: true });
    }

    const audit = await page.evaluate(() => ({
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      brokenImages: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map((i) => i.currentSrc || i.src).slice(0, 5),
      title: document.title,
      h1: document.querySelectorAll('h1').length,
    }));
    report.push({ viewport: vp.name, route, loadMs, ...audit, ...issues });
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync(path.resolve('reports/qa.json'), JSON.stringify(report, null, 2));
for (const r of report) {
  const bad = r.pageErrors.length || r.console.length || r.failed.length || r.brokenImages.length || r.overflowX > 0 || r.h1 !== 1;
  console.log(`${bad ? '✗' : '✓'} ${r.viewport.padEnd(7)} ${r.route.padEnd(36)} ${String(r.loadMs).padStart(5)}ms h1=${r.h1} overflow=${r.overflowX}` +
    (r.rsvpSent !== undefined ? ` rsvpErrors=${r.rsvpErrors} rsvpSent=${r.rsvpSent}` : '') +
    (r.pageErrors.length ? `\n    pageErrors: ${r.pageErrors.join(' | ')}` : '') +
    (r.console.length ? `\n    console: ${r.console.slice(0, 4).join(' | ')}` : '') +
    (r.failed.length ? `\n    failed: ${r.failed.slice(0, 4).join(' | ')}` : '') +
    (r.brokenImages.length ? `\n    brokenImages: ${r.brokenImages.join(' | ')}` : ''));
}
