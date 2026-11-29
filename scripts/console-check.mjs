/** Loads pages on a phone and a desktop viewport and prints every console error/warning (hydration
    mismatches show here as minified React errors 418/423/425). */
import puppeteer from 'puppeteer-core';
const BASE = (process.env.BASE || 'http://localhost:4321').replace(/\/$/, '');
const routes = process.argv.slice(2).length ? process.argv.slice(2) : ['/', '/designs/', '/designs/chaand-kalayein/', '/invitations/wedding/', '/pricing/', '/sample/chaand-kalayein/', '/blog/wedding-invitation-wording/', '/offers/', '/traditions/bengali/'];
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
let n = 0;
for (const vp of [{ width: 412, height: 823, isMobile: true, hasTouch: true, deviceScaleFactor: 1.75 }, { width: 1366, height: 860 }]) {
  for (const r of routes) {
    const page = await browser.newPage();
    await page.setViewport(vp);
    const msgs = [];
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) msgs.push(`${m.type()}: ${m.text().slice(0, 240)}`); });
    page.on('pageerror', (e) => msgs.push(`pageerror: ${e.message.slice(0, 240)}`));
    await page.goto(BASE + r, { waitUntil: 'networkidle0', timeout: 60000 });
    await new Promise((res) => setTimeout(res, 800));
    if (msgs.length) { n += msgs.length; console.log(`${vp.width}px ${r}\n  ${[...new Set(msgs)].join('\n  ')}`); }
    await page.close();
  }
}
console.log(`${n} console problems`);
await browser.close();
