/**
 * Ambient 3D check: scrolls the home page to each [data-v3d] stage, waits for it to render, and
 * records whether its canvas came on, how many of its pixels are painted, and any errors. Saves a
 * screenshot of every stage (reports/ambient/<viewport>-<kind>.jpg).
 *   BASE=… node scripts/ambient-check.mjs
 */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const BASE = (process.env.BASE || 'http://localhost:4321').replace(/\/$/, '');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync('reports/ambient', { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const VPS = [
  { name: 'desktop', width: 1440, height: 900, deviceScaleFactor: 1 },
  { name: 'mobile', width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
];
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const rows = [];
for (const vp of VPS) {
  const page = await browser.newPage();
  await page.setViewport(vp);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  // headless reports few cores/little memory on some hosts: present a mid-range device
  await page.evaluateOnNewDocument(() => { Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(BASE + '/', { waitUntil: 'networkidle2', timeout: 60000 });
  await page.mouse.wheel({ deltaY: 60 });
  await wait(2500);
  const kinds = await page.evaluate(() => [...document.querySelectorAll('[data-v3d]')].map((e) => e.dataset.v3d));
  for (const kind of kinds) {
    await page.evaluate((k) => {
      const el = document.querySelector(`[data-v3d="${k}"]`);
      const r = el.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + r.top - Math.max(0, (innerHeight - r.height) / 2), behavior: 'instant' });
    }, kind);
    await wait(Number(process.env.WAIT || 3500));
    const info = await page.evaluate((k) => {
      const el = document.querySelector(`[data-v3d="${k}"]`);
      const c = el.querySelector('canvas');
      const r = el.getBoundingClientRect();
      let painted = 0;
      if (c && c.width && c.height) {
        const x = c.getContext('2d');
        const d = x.getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 16) { if (d[i] > 8) n++; }
        painted = n / (d.length / 16);
      }
      const shown = getComputedStyle(el).display !== 'none';
      return { on: !!c?.classList.contains('is-on'), w: Math.round(r.width), h: Math.round(r.height), cw: c?.width || 0, ch: c?.height || 0, painted: +(painted * 100).toFixed(1), shown, top: Math.round(r.top) };
    }, kind);
    // clip is in page coordinates: the visible part of the stage, plus some context around it
    const box = await page.evaluate((k) => { const r = document.querySelector(`[data-v3d="${k}"]`).getBoundingClientRect(); const t = Math.max(0, r.top - 40), b = Math.min(innerHeight, r.bottom + 40); return { x: 0, y: t + scrollY, width: innerWidth, height: b - t }; }, kind);
    if (info.shown && box.height > 4) await page.screenshot({ path: `reports/ambient/${vp.name}-${kind}.jpg`, type: 'jpeg', quality: 70, clip: box, captureBeyondViewport: false });
    rows.push({ vp: vp.name, kind, ...info });
    console.log(`${vp.name.padEnd(8)} ${kind.padEnd(10)} ${info.shown ? (info.on ? 'ON ' : 'off') : 'hidden'} ${info.w}x${info.h} canvas ${info.cw}x${info.ch} painted ${info.painted}%`);
  }
  if (errors.length) console.log('errors:', [...new Set(errors)].slice(0, 8).join('\n  '));
  await page.close();
}
fs.writeFileSync('reports/ambient/summary.json', JSON.stringify(rows, null, 2));
await browser.close();
