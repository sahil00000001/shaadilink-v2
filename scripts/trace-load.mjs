/**
 * Load-time main-thread profile on an emulated phone (4x CPU throttle): lists every task over
 * 30 ms with what it spent its time on, plus totals by category. Tells us what Lighthouse's TBT
 * is made of before we change anything.
 *   BASE=… node scripts/trace-load.mjs /pricing/
 */
import puppeteer from 'puppeteer-core';

const BASE = (process.env.BASE || 'http://localhost:4321').replace(/\/$/, '');
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const route = process.argv[2] || '/';
const CPU = Number(process.env.CPU || 4);

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
const page = await browser.newPage();
await page.setViewport({ width: 412, height: 823, isMobile: true, hasTouch: true, deviceScaleFactor: 1.75 });
await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
if (process.env.INJECT) await page.evaluateOnNewDocument((css) => {
  const add = () => { const st = document.createElement("style"); st.textContent = css; (document.head || document.documentElement).appendChild(st); };
  if (document.documentElement) add(); else document.addEventListener("readystatechange", add, { once: true });
}, process.env.INJECT);
const cdp = await page.createCDPSession();
await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
await page.tracing.start({ categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8.execute', 'blink.user_timing', 'loading'] });
await page.goto(BASE + route, { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, 6000));
const raw = await page.tracing.stop();
await browser.close();

const events = JSON.parse(Buffer.from(raw).toString('utf8')).traceEvents;
const main = (() => {
  const names = events.filter((e) => e.name === 'thread_name' && e.args?.name === 'CrRendererMain');
  // the renderer main thread with the most RunTask events is the page's
  let best = null, n = 0;
  for (const t of names) {
    const c = events.filter((e) => e.pid === t.pid && e.tid === t.tid && e.name === 'RunTask').length;
    if (c > n) { n = c; best = t; }
  }
  return best;
})();
const ev = events.filter((e) => e.pid === main.pid && e.tid === main.tid && e.ph === 'X');
const nav = events.find((e) => e.name === 'navigationStart' && e.pid === main.pid) || ev[0];
const t0 = nav.ts;
const lcpEv = events.filter((e) => e.name === "largestContentfulPaint::Candidate" && e.pid === main.pid).map((e) => `${((e.ts - t0) / 1000).toFixed(0)}ms ${e.args?.data?.type} size=${e.args?.data?.size} url=${(e.args?.data?.url || "").replace(/.*\//, "")} node=${e.args?.data?.nodeName || e.args?.data?.DOMNodeId || ""}`); console.log("LCP candidates:", lcpEv.join(" | "));
const tasks = ev.filter((e) => e.name === 'RunTask' && e.dur > 30000).sort((a, b) => a.ts - b.ts);
const KEYS = ['ParseHTML', 'EvaluateScript', 'v8.compile', 'v8.compileModule', 'FunctionCall', 'UpdateLayoutTree', 'Layout', 'Paint', 'PrePaint', 'Layerize', 'ParseAuthorStyleSheet', 'TimerFire', 'FireAnimationFrame', 'EventDispatch', 'MajorGC', 'MinorGC', 'v8.run', 'RunMicrotasks', 'IntersectionObserverController::computeIntersections', 'HitTest', 'ScheduleStyleRecalculation', 'Decode Image', 'ResourceReceivedData'];
let tbt = 0;
for (const t of tasks) {
  const kids = ev.filter((e) => e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e !== t);
  const by = {};
  for (const k of kids) if (KEYS.includes(k.name)) by[k.name] = (by[k.name] || 0) + k.dur;
  const urls = [...new Set(kids.filter((k) => k.name === 'EvaluateScript' || k.name === 'FunctionCall').map((k) => (k.args?.data?.url || k.args?.data?.functionName || '').replace(/.*\//, '').slice(0, 40)).filter(Boolean))].slice(0, 4);
  tbt += Math.max(0, t.dur / 1000 - 50);
  console.log(`@${((t.ts - t0) / 1000).toFixed(0).padStart(5)}ms ${(t.dur / 1000).toFixed(0).padStart(4)}ms  ` +
    Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${(v / 1000).toFixed(0)}`).join(', ') + (urls.length ? `  [${urls.join(' ')}]` : ''));
}
const tot = {};
for (const e of ev) if (KEYS.includes(e.name)) tot[e.name] = (tot[e.name] || 0) + e.dur;
console.log(`\nTBT-ish (all tasks >50ms, observed at ${CPU}x): ${tbt.toFixed(0)} ms`);
console.log('totals:', Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${(v / 1000).toFixed(0)}`).join(', '));
