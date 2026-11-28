/**
 * Scroll smoothness on a throttled phone: scroll each page top to bottom at a steady
 * thumb speed and record every animation frame.
 *   BASE=http://localhost:4321 CPU=4 node scripts/scroll-perf.mjs [route …]
 * Reports median frame time, 95th percentile, and the share of frames slower than
 * 33 ms (below 30 fps — what reads as stutter) and 50 ms (a visible hitch).
 */
import puppeteer from 'puppeteer-core';

const BASE = (process.env.BASE || 'http://localhost:4321').replace(/\/$/, '');
const CPU = Number(process.env.CPU || 4);
const ROUTES = process.argv.slice(2).length ? process.argv.slice(2) : ['/', '/designs/', '/invitations/wedding/', '/pricing/', '/sample/chaand-kalayein/'];
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars'],
});
for (const route of ROUTES) {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36');
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  await page.goto(BASE + route, { waitUntil: 'networkidle2', timeout: 90000 });
  if (route.startsWith('/sample/')) { const s = await page.$('.invite__seal'); if (s) { await s.tap(); await new Promise((r) => setTimeout(r, 3000)); } }
  await page.evaluate(() => window.dispatchEvent(new Event('touchstart')));
  await new Promise((r) => setTimeout(r, 2500)); // 3D + motion boot, as on a real first touch
  if (process.env.INJECT) await page.addStyleTag({ content: process.env.INJECT }); // A/B a CSS override
  const cdp = await page.createCDPSession();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  let reqs = 0; const countReq = (q) => { if (q.url().includes('__next')) reqs++; }; page.on('request', countReq);
  if (process.env.TRACE) await page.tracing.start({ categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink', 'cc', 'gpu'] });
  const r = await page.evaluate(() => new Promise((done) => {
    const total = document.documentElement.scrollHeight - innerHeight;
    const speed = 1.6; // px per ms ≈ a brisk thumb flick sustained
    const frames = []; let last = performance.now(); const t0 = last;
    const step = (now) => {
      frames.push(now - last); last = now;
      const y = Math.min(total, (now - t0) * speed);
      window.scrollTo(0, y);
      if (y < total) requestAnimationFrame(step); else done({ frames: frames.slice(2), total });
    };
    requestAnimationFrame(step);
  }));
  if (process.env.TRACE) {
    // where does main-thread time go while scrolling? (top events, self-ish by name)
    const tr = JSON.parse(Buffer.from(await page.tracing.stop()).toString('utf8'));
    const main = new Set(tr.traceEvents.filter((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain').map((e) => `${e.pid}:${e.tid}`));
    const by = {};
    for (const e of tr.traceEvents) if (e.ph === 'X' && e.dur && main.has(`${e.pid}:${e.tid}`) && e.name !== 'RunTask' && e.name !== 'ThreadControllerImpl::RunTask') by[e.name] = (by[e.name] || 0) + e.dur / 1000;
    console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `   ${k} ${Math.round(v)}ms`).join('\n'));
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  page.off('request', countReq);
  if (reqs) console.log(`   route prefetches during scroll: ${reqs}`);
  const f = r.frames.sort((a, b) => a - b), n = f.length;
  const pct = (ms) => ((f.filter((x) => x > ms).length / n) * 100).toFixed(1);
  console.log(`${route.padEnd(28)} ${String(n).padStart(4)} frames over ${Math.round(r.total)}px  median ${f[Math.floor(n / 2)].toFixed(1)}ms  p95 ${f[Math.floor(n * 0.95)].toFixed(1)}ms  >33ms ${pct(33)}%  >50ms ${pct(50)}%`);
  await page.close();
}
await browser.close();
