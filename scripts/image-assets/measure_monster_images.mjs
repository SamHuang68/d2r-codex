// Measure image bytes requested by /monsters/ on a 390px mobile viewport.
// Usage: npm run build && npx vite preview --port 4179 --strictPort &
//        node scripts/image-assets/measure_monster_images.mjs [http://localhost:4179/]
// Reports three cumulative stages: initial load, after scrolling the whole list, after opening one row.
import { chromium } from 'playwright-core';

const base = (process.argv[2] ?? 'http://localhost:4179/').replace(/\/?$/, '/');

async function launch() {
  for (const opt of [{}, { channel: 'chrome' }, { channel: 'msedge' }]) {
    try { return await chromium.launch(opt); } catch { /* try next */ }
  }
  throw new Error('No Chromium available (install playwright chromium, Chrome or Edge)');
}

const browser = await launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
await context.route('**/sw.js', (r) => r.abort());
const page = await context.newPage();
const images = new Map();
const pending = [];
page.on('response', (res) => {
  if (res.request().resourceType() !== 'image') return;
  pending.push(res.body().then((body) => images.set(res.url(), body.length), () => { /* redirected or aborted */ }));
});

const settle = async () => { await page.waitForLoadState('networkidle'); await page.waitForTimeout(1500); await Promise.all(pending); };
const report = (stage) => {
  const all = [...images.entries()].filter(([u]) => u.includes('/images/monsters/'));
  const bytes = all.reduce((s, [, b]) => s + b, 0);
  const originals = all.filter(([u]) => !u.includes('/variants/'));
  console.log(`${stage}: ${all.length} monster images, ${(bytes / 1024).toFixed(1)} KiB (originals: ${originals.length})`);
  return { stage, count: all.length, bytes, originals: originals.map(([u]) => u.split('/').pop()), files: all.map(([u, b]) => `${u.split('/').pop()} ${b}`) };
};

await page.goto(`${base}monsters/`, { waitUntil: 'load' });
await settle();
const out = [report('initial')];

for (let y = 0; y < 200; y++) {
  const done = await page.evaluate(() => { window.scrollBy(0, window.innerHeight); return window.scrollY + window.innerHeight >= document.body.scrollHeight - 2; });
  await page.waitForTimeout(60);
  if (done) break;
}
await settle();
out.push(report('scrolled'));

await page.evaluate(() => window.scrollTo(0, 0));
await page.locator('[id^="monster-"] > button').first().click();
await settle();
out.push(report('row-opened'));

const broken = await page.evaluate(() => [...document.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc));
console.log(JSON.stringify({ stages: out, broken }, null, 2));
await browser.close();
