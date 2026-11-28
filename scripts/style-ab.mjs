/**
 * A/B the main-thread cost of a CSS block on a throttled phone: load a page normally and with
 * the scroll-timeline block stripped from the stylesheet, and compare style/layout/script time.
 *   BASE=http://localhost:4321 node scripts/style-ab.mjs [route] [runs]
 */
import puppeteer from 'puppeteer-core';

const BASE = (process.env.BASE || 'http://localhost:4321').replace(/\/$/, '');
const [route = '/', runsArg = '3'] = process.argv.slice(2);
const RUNS = Number(runsArg);
const strip = (css) => css.replace(/@supports \(animation-timeline:\s*view\(\)\)\{[\s\S]*?\}\}\}/g, ''); // the minified scroll-driven block

async function measure(variant) {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 412, height: 823, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  if (variant === 'B') {
    await page.setRequestInterception(true);
    page.on('request', async (req) => {
      if (req.url().endsWith('.css')) {
        const res = await fetch(req.url()); const css = await res.text();
        return req.respond({ status: 200, contentType: 'text/css', body: strip(css) });
      }
      req.continue();
    });
  }
  const cdp = await page.createCDPSession();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.tracing.start({ categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] });
  await page.goto(BASE + route, { waitUntil: 'networkidle0', timeout: 120000 });
  await new Promise((r) => setTimeout(r, 1500));
  const trace = JSON.parse(Buffer.from(await page.tracing.stop()).toString("utf8"));
  await browser.close();
  const sum = { style: 0, layout: 0, script: 0, paint: 0, long: 0 };
  for (const e of trace.traceEvents) {
    if (e.ph !== 'X' || !e.dur) continue;
    const ms = e.dur / 1000;
    if (e.name === 'UpdateLayoutTree' || e.name === 'RecalculateStyles') sum.style += ms;
    else if (e.name === 'Layout') sum.layout += ms;
    else if (e.name === 'EvaluateScript' || e.name === 'FunctionCall' || e.name === 'v8.compile') sum.script += ms;
    else if (e.name === 'Paint' || e.name === 'PrePaint') sum.paint += ms;
    if (e.name === 'RunTask' && ms > 50) sum.long += ms - 50;
  }
  return sum;
}
const fmt = (s) => Object.entries(s).map(([k, v]) => `${k} ${Math.round(v)}`).join('  ');
for (let i = 0; i < RUNS; i++) {
  console.log(`A (as built)            ${fmt(await measure('A'))}`);
  console.log(`B (no scroll timelines) ${fmt(await measure('B'))}`);
}
