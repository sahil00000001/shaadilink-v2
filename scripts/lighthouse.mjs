/**
 * Lighthouse (mobile + desktop) via the user-flow API, so the page can be
 * forced to `prefers-reduced-motion: no-preference` — the host OS here reports
 * reduced motion, which would otherwise skip the 3D/GSAP work and flatter the
 * scores.
 *   BASE=http://localhost:4321 node scripts/lighthouse.mjs [route ...]
 */
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
import { startFlow, desktopConfig } from 'lighthouse';

const BASE = process.env.BASE || 'http://localhost:4321';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROUTES = process.argv.slice(2).length ? process.argv.slice(2) : ['/', '/designs/', '/designs/chaand-kalayein/', '/invitations/wedding/', '/pricing/', '/blog/wedding-invitation-wording/', '/sample/chaand-kalayein/'];
const FORMS = (process.env.FORMS || 'mobile,desktop').split(',');
const RUNS = Number(process.env.RUNS || 3); // median of N runs: this host's CPU benchmark varies run to run
fs.mkdirSync('reports/lighthouse', { recursive: true });

const rows = [];
for (const form of FORMS) {
  for (const route of ROUTES) {
    const runs = [];
    for (let n = 0; n < RUNS; n++) {
      const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-first-run'] });
      const page = await browser.newPage();
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
      // A/B: INJECT='css' adds a stylesheet before the page's own code runs
      if (process.env.INJECT) await page.evaluateOnNewDocument((c) => { const add = () => { const st = document.createElement('style'); st.textContent = c; (document.head || document.documentElement).appendChild(st); }; if (document.documentElement) add(); else document.addEventListener('readystatechange', add, { once: true }); }, process.env.INJECT);
      const config = form === 'desktop' ? desktopConfig : undefined;
      const flow = await startFlow(page, { config, flags: { onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] } });
      await flow.navigate(BASE + route);
      const { steps } = await flow.createFlowResult();
      runs.push(steps[0].lhr);
      await browser.close();
    }
    runs.sort((x, y) => x.categories.performance.score - y.categories.performance.score);
    const lhr = runs[Math.floor(runs.length / 2)];
    const s = (k) => Math.round((lhr.categories[k]?.score ?? 0) * 100);
    const a = (id) => lhr.audits[id];
    const row = {
      form, route, bench: Math.round(lhr.environment.benchmarkIndex), runs: runs.map((r) => Math.round(r.categories.performance.score * 100)).join('/'),
      perf: s('performance'), a11y: s('accessibility'), bp: s('best-practices'), seo: s('seo'),
      FCP: a('first-contentful-paint')?.displayValue, LCP: a('largest-contentful-paint')?.displayValue,
      TBT: a('total-blocking-time')?.displayValue, CLS: a('cumulative-layout-shift')?.displayValue, SI: a('speed-index')?.displayValue,
      bytes: Math.round((a('total-byte-weight')?.numericValue ?? 0) / 1024) + ' KiB',
      failing: Object.values(lhr.audits).filter((x) => x.score !== null && x.score < 0.9 && x.scoreDisplayMode !== 'informative' && x.scoreDisplayMode !== 'notApplicable' && x.scoreDisplayMode !== 'manual').map((x) => x.id).slice(0, 12),
    };
    rows.push(row);
    fs.writeFileSync(`reports/lighthouse/${form}-${route === '/' ? 'home' : route.replace(/^\/|\/$/g, '').replace(/\//g, '_')}.json`, JSON.stringify(lhr));
    console.log(`${form.padEnd(7)} ${route.padEnd(34)} P${row.perf} [${row.runs}] bench${row.bench} A${row.a11y} BP${row.bp} SEO${row.seo} | LCP ${row.LCP} TBT ${row.TBT} CLS ${row.CLS} FCP ${row.FCP} | ${row.bytes}${row.failing.length ? `\n         below 0.9: ${row.failing.join(', ')}` : ''}`);
  }
}
fs.writeFileSync('reports/lighthouse/summary.json', JSON.stringify(rows, null, 2));
