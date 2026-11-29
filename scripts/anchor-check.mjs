/**
 * Hash links into the home page land on their target and stay there when the scroll story starts
 * (pinning inserts scroll space above the FAQ). Clicks "Questions" (/#faq) from another page.
 *   BASE=… node scripts/anchor-check.mjs
 */
import puppeteer from 'puppeteer-core';
const BASE = (process.env.BASE || 'http://localhost:4321').replace(/\/$/, '');
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
let fail = 0;
for (const vp of [{ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, { width: 1366, height: 860 }]) {
  const p = await b.newPage();
  await p.setViewport(vp);
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  await p.goto(BASE + '/pricing/', { waitUntil: 'networkidle2' });
  await p.evaluate(() => [...document.querySelectorAll('a')].find((a) => a.getAttribute('href') === '/#faq').click());
  await new Promise((r) => setTimeout(r, 2500));
  await p.mouse.wheel({ deltaY: 30 }); // starts the scroll story (pins)
  await new Promise((r) => setTimeout(r, 2500));
  const top = await p.evaluate(() => Math.round(document.getElementById('faq').getBoundingClientRect().top));
  const ok = Math.abs(top) < vp.height / 2;
  if (!ok) fail++;
  console.log(`${vp.width}px  /#faq top after the story starts: ${top}px  ${ok ? 'PASS' : 'FAIL'}`);
  await p.close();
}
await b.close();
process.exit(fail ? 1 : 0);
