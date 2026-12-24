// 正式建置的瀏覽器冒煙測試：真的用瀏覽器載入建置產物，確認各頁有內容、頁面沒有執行期錯誤。
// 為什麼要有這支：上線後整頁空白的問題（chunk 循環匯入，Cannot access 'x' before initialization）在開發伺服器、
// 型別檢查、單元測試、建置都不會出現，只有「在瀏覽器載入正式建置」才看得到。
//
// 用法：
//   npm run build && node scripts/smoke_dist.mjs                       # 本機：用內建的靜態伺服器載入 dist
//   node scripts/smoke_dist.mjs --url https://example.com/path/        # 對線上網址檢查（部署後）
//   選項：--retries N（預設 1；線上檢查可設 3，等部署傳播）、--delay 秒（重試間隔，預設 20）
// 環境變數：SMOKE_CHANNEL=chrome 使用系統安裝的 Chrome（CI 用）；沒設就用 Playwright 內建的 Chromium。
//
// 檢查內容：
//  - 桌面視窗：首頁載入的 JS 不超過預算（百科資料不能綁在首頁）；百科各分頁都有足夠內容；按 Q 能打開搜尋面板；配裝模擬載入後能套用一套流派、物品欄出現裝備
//  - 手機視窗（390 寬）：首頁、配裝模擬與聖杯沒有橫向捲動；配裝設定先收成一行、點開能調整；聖杯算得出「下一個刷哪裡」
//  - 全程不得有頁面例外（pageerror）與頁面自己的 console 錯誤；第三方資源（字型、遠端圖片）載入失敗不算
import fs from 'node:fs';
import { createRequire } from 'node:module';
import http from 'node:http';
import path from 'node:path';
import { chromium, firefox, webkit } from 'playwright-core';

// SMOKE_BROWSER=firefox|webkit 可改用其他瀏覽器引擎（CI 的跨瀏覽器檢查用）；沒設就是 Chromium
const ENGINES = { chromium, firefox, webkit };
const browserName = process.env.SMOKE_BROWSER ?? 'chromium';
if (!ENGINES[browserName]) { console.error(`SMOKE_BROWSER 只能是 chromium、firefox、webkit，收到 ${browserName}`); process.exit(2); }

const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : d; };
const liveUrl = opt('url');
const distDir = opt('dist', 'dist');
const retries = Math.max(1, Number(opt('retries', 1)));
const delaySec = Number(opt('delay', 20));

const ROUTES = [
  { hash: '#items', min: 1500, label: '裝備寶典' },
  { hash: '#patches', min: 2000, label: '版本改動' },
  { hash: '#runewords', min: 1500, label: '符文之語' },
  { hash: '#skills', min: 600, label: '技能寶典' },
  { hash: '#bases', min: 1500, label: '底材寶典' },
  { hash: '#grail', min: 3000, label: '聖杯打寶' },
  { hash: '#breakpoints', min: 600, label: '機制斷點' },
  // 百科各頁都是進頁面才載入的 lazy chunk，每一頁都要確認載得起來（門檻約為實測字數的一半）
  { hash: '#characters', min: 600, label: '職業圖鑑' },
  { hash: '#props', min: 1200, label: '道具聖物' },
  { hash: '#quests', min: 700, label: '任務' },
  { hash: '#mercenaries', min: 1000, label: '傭兵' },
  { hash: '#valuation', min: 2500, label: '估價' },
  { hash: '#uber', min: 900, label: '暗黑破壞神三兄弟' },
  { hash: '#runes', min: 3000, label: '符文寶庫' },
  // 方塊工坊進版改為字典式目錄（分類選項＋詞條名稱），進版再縮短說明後，2026-11-27 本機 zh 實測 1818 字；門檻從 2000 調為 1500，仍遠高於只有導覽列的空白頁
  { hash: '#cube', min: 1500, label: '赫拉迪克方塊' },
  { hash: '#areas', min: 1600, label: '區域' },
  { hash: '#monsters', min: 4000, label: '怪物圖鑑' },
  { hash: '#affixes', min: 4000, label: '詞綴寶典' },
  { hash: '#shrines', min: 2000, label: '聖壇圖鑑' },
  { hash: '#experience', min: 2500, label: '經驗值表' },
  { hash: '#leveling', min: 1200, label: '練等場景' },
  { hash: '#farming', min: 1200, label: '打寶場景' },
  { hash: '#upgrades', min: 1200, label: '暗金升級' },
  { hash: '#about', min: 500, label: '資料來源與版權聲明' },
];

// 首頁（含 vendor）載入的 JS 位元組預算。百科資料與各頁是進頁面才載入，首頁不該再把它們帶進來（改版前首頁約 1.8 MB，改版後約 0.3 MB）
const HOME_JS_BUDGET = 700 * 1024;
// 個別分頁「直接開啟」時載入的 JS 預算（kB，約為實測的 1.15 倍）。這幾頁只需要部分資料，預算擋的是「又被不相干的大資料表拖著載入」
// 實測（2026-10）：底材 944、技能 1049、區域 323
const PAGE_JS_BUDGETS = [
  { hash: '#bases', kb: 1100, label: '底材寶典' },
  { hash: '#skills', kb: 1250, label: '技能寶典' },
  { hash: '#areas', kb: 450, label: '區域' },
];

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };

function serveDist(dir) {
  const root = path.resolve(dir);
  if (!fs.existsSync(path.join(root, 'index.html'))) { console.error(`找不到 ${root}/index.html，請先執行 npm run build`); process.exit(2); }
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    let file = path.join(root, decodeURIComponent(url.pathname));
    if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}/` })));
}

// 無障礙自動檢查（axe-core）：嚴重／重大（serious／critical）的違規不能出現。
// 目前沒有已知債務；日後若暫時容許某條規則，把規則 id 列在這裡（數量不設上限但每次都會印出來），清掉之後再移除：
const AXE_KNOWN_DEBT = new Set([]);
const axeSource = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 頁面載入的 JS 位元組（解壓後）。背景預先抓取（link rel=prefetch）的 chunk 不算：它們是閒下來之後才抓、沒有被這一頁用到
// Firefox 把預先抓取的資源記成 initiatorType 'other'（Chromium 是 'link'），只看類型會把它們算進來；
// 所以以「預先抓取開始的時間標記」（vite.config.ts 的預先抓取腳本打的 prefetch-start）為界：這個時間點之後才發出的請求不算。
// 機器慢、預先抓取比量測更早開始時，這樣也不會誤算
const jsBytes = (page) => page.evaluate(() => {
  const pf = new Set([...document.querySelectorAll('link[rel=prefetch]')].map((l) => l.href));
  const mark = performance.getEntriesByName('prefetch-start')[0];
  const cutoff = mark ? mark.startTime : Infinity;
  return performance.getEntriesByType('resource').filter((r) => /\.js(\?|$)/.test(r.name) && r.startTime < cutoff && !(r.initiatorType === 'link' && pf.has(r.name))).reduce((a, r) => a + r.decodedBodySize, 0);
});

// 畫面上用標題字型的文字裡，哪些字只在 title-b（不含空白字元的那一份）。各分頁打開時應該只需要 title-a
const rareTitleChars = (page) => page.evaluate(() => {
  const inFace = (f, c) => f.unicodeRange.split(',').some((x) => { const [a, z = a] = x.trim().slice(2).split('-').map((h) => parseInt(h, 16)); return c >= a && c <= z; });
  const b = [...document.fonts].find((f) => f.family.includes('Noto Serif TC') && !inFace(f, 0x20));
  if (!b) return '（找不到 title-b 字型宣告）';
  const out = new Set();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const e = n.parentElement;
    if (!e.getClientRects().length || !getComputedStyle(e).fontFamily.includes('Noto Serif TC')) continue;
    for (const ch of n.textContent) if (inFace(b, ch.codePointAt(0))) out.add(ch);
  }
  return [...out].join('');
});

async function runOnce(base, browser) {
  const failures = [];
  const origin = new URL(base).origin;
  const track = (page, tag) => {
    // Firefox 在換頁或關分頁時，若還有經 Service Worker 的圖片下載被中止，會印「A ServiceWorker intercepted the request and encountered an unexpected error」，
    // 被算成頁面錯誤（偶發，視圖片下載速度而定）。所以每次離開頁面前先等網路靜止。
    // 等過了還出現同樣訊息，先查是不是頁面自己在下載途中重設圖片的 src（原因與寫法見 src/utils/classImages.ts 的 classImageProps）。
    for (const leave of ['goto', 'close']) {
      const run = page[leave].bind(page);
      page[leave] = async (...args) => { await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {}); return run(...args); };
    }
    page.on('pageerror', (e) => failures.push(`[${tag}] 頁面例外：${e.message}`));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const loc = m.location()?.url ?? '';
      // 第三方資源（字型、遠端圖片）載入失敗，或瀏覽器對資源失敗的通用訊息，不算頁面本身的錯誤
      // Firefox 在換頁中途中止字型下載時會印 "downloadable font: download failed"（沒有來源網址），同樣屬於第三方字型
      if (/Failed to load resource|downloadable font/i.test(m.text()) || (loc && !loc.startsWith(origin))) return;
      failures.push(`[${tag}] console 錯誤：${m.text().slice(0, 200)}`);
    });
    // 同網域的 /assets/*.js 一定要是 JavaScript：網址不存在時主機會回傳首頁 HTML（SPA 後備），CDN 一旦把它依 /assets/* 的長期快取規則
    // 存下來，那個網址就會一直拿到 HTML（頁面的重新載入重試會用別的網址繞過去，所以只看頁面內容抓不到）
    // 失敗時要知道頁面當下還有哪些請求沒完成（卡住的 chunk、被中止的請求），所以一直記著進行中的請求
    const inflight = new Map(); page.__inflight = inflight; const t00 = Date.now();
    page.on('request', (r) => inflight.set(r, { u: r.url().replace(origin, ''), t: Date.now() - t00 }));
    for (const ev of ['requestfinished', 'requestfailed']) page.on(ev, (r) => inflight.delete(r));
    const seen = new Set();
    page.on('response', (res) => {
      const u = res.url();
      if (!u.startsWith(origin) || !/\/assets\/[^?]*\.js(\?|$)/.test(u) || seen.has(u)) return;
      seen.add(u);
      const ct = res.headers()['content-type'] ?? '';
      if (!/javascript/i.test(ct)) failures.push(`[${tag}] 程式檔 ${u.split('/').pop().split('?')[0]} 的內容類型不是 JavaScript（${ct || '沒有 content-type'}，HTTP ${res.status()}）：可能是 CDN 把找不到檔案時的首頁快取在這個網址上`);
    });
  };
  const withBust = (hash = '') => `${base}${base.includes('?') ? '&' : '?'}smoke=${Date.now()}${hash}`;
  const inflightText = (page) => `進行中請求：${[...(page.__inflight?.values() ?? [])].map((v) => `${v.u}@${v.t}`).join(' | ') || '無'}；網址 ${page.url()}`;
  const textLen = (page) => page.evaluate(() => (document.body?.innerText ?? "").length);

  // 不存在的檔案要回 404（不是 SPA 後備的 200 首頁），而且 404 回應不能帶長期快取，否則 CDN 會把「找不到」快取很久。
  // 用固定的假網址（沒有任何頁面會引用），線上重複執行也只會留下同一筆快取
  try {
    const res = await fetch(new URL('assets/__smoke-not-found__.js', base), { redirect: 'manual' });
    const cc = res.headers.get('cache-control') ?? '';
    const maxAge = Number((/max-age=(\d+)/i.exec(cc) ?? [0, 0])[1]);
    if (res.status !== 404) failures.push(`[404] 不存在的檔案回 HTTP ${res.status}（應為 404；200 代表主機把首頁當後備回應，CDN 可能把它快取在不存在的網址上）`);
    else if (/immutable/i.test(cc) || maxAge >= 86400) failures.push(`[404] 不存在的檔案的 404 回應帶了長期快取（Cache-Control: ${cc}），CDN 會把「找不到」快取很久`);
  } catch (e) {
    failures.push(`[404] 無法檢查不存在檔案的回應：${String(e.message).split('\n')[0]}`);
  }

  // ── 桌面 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage(); track(page, '桌面');
    await page.goto(withBust(), { waitUntil: 'load', timeout: 45000 });
    try { await page.waitForFunction(() => (document.body?.innerText ?? "").length > 800, null, { timeout: 15000 }); } catch { /* 下面會回報 */ }
    const home = await textLen(page);
    if (home <= 800) failures.push(`[桌面] 首頁內容不足（${home} 字），可能整頁空白`);
    else if (!(await page.title()).includes('D2R')) failures.push(`[桌面] 首頁標題不對：${await page.title()}`);
    else if (!(await page.evaluate(() => (document.body?.innerText ?? ""))).includes('遊戲資料版本')) failures.push('[桌面] 頁尾沒有顯示遊戲資料版本');

    const homeJs = await jsBytes(page);
    if (homeJs > HOME_JS_BUDGET) failures.push(`[桌面] 首頁載入了 ${(homeJs / 1024).toFixed(0)} kB 的 JS，超過 ${HOME_JS_BUDGET / 1024} kB 預算（百科資料可能又被綁回首頁）`);
    // 首頁閒下來之後，背景預先抓取百科共用的大資料 chunk（vite.config.ts 的 prefetchDataChunks）：點進百科頁時才不必等下載
    try {
      await page.waitForFunction(() => document.querySelectorAll('link[rel=prefetch]').length >= 6, null, { timeout: 8000 });
    } catch {
      failures.push('[桌面] 首頁閒下來之後沒有預先抓取百科資料 chunk（vite.config.ts 的 chunk 名單可能和建置產物對不上）');
    }

    // 清單頁畫面外的列先不排版（.d2-lazy-row），innerText 讀不到；量字數前先讓它們照常排版
    await page.evaluate(() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync('.d2-lazy-row { content-visibility: visible !important; }');
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    });
    for (const r of ROUTES) {
      await page.evaluate((h) => { location.hash = h; }, r.hash);
      // 等待上限放寬到 30 秒：慢速環境（CI 的 WebKit）載入第一批大型資料 chunk 實測可達 10 秒；真的卡死仍會在這裡失敗，且訊息會帶網址與頁面內容
      try { await page.waitForFunction((min) => (document.body?.innerText ?? "").length > min, r.min, { timeout: 30000 }); } catch { /* 下面會回報 */ }
      const n = await textLen(page);
      const rare = await rareTitleChars(page);
      if (rare) failures.push(`[桌面] ${r.label}（${r.hash}）的標題字「${rare}」不在常用字型檔，會多下載約 290 KB 的 title-b.woff2；請加進 scripts/fonts/title-chars.txt 後執行 python scripts/fonts/build_title_font.py`);
      if (n <= r.min) failures.push(`[桌面] ${r.label}（${r.hash}）內容不足：${n} 字，要求超過 ${r.min}（${inflightText(page)}，頁面開頭：${JSON.stringify((await page.evaluate(() => document.body?.innerText ?? '')).slice(0, 200))}）`);
    }

    // 個別分頁直接開啟時的 JS 量：每頁開新頁籤，才不會把前面分頁已載入的算進來
    for (const b of PAGE_JS_BUDGETS) {
      const pg = await ctx.newPage(); track(pg, `桌面·${b.label}`);
      try {
        await pg.goto(withBust(b.hash), { waitUntil: 'load', timeout: 45000 });
        await pg.waitForFunction(() => (document.body?.innerText ?? "").length > 800 && !(document.body?.innerText ?? "").includes('載入中'), null, { timeout: 15000 });
        const kb = (await jsBytes(pg)) / 1024;
        if (kb > b.kb) failures.push(`[桌面] ${b.label}（${b.hash}）直接開啟載入了 ${kb.toFixed(0)} kB 的 JS，超過 ${b.kb} kB 預算（可能又被不相干的大資料表拖著載入）`);
      } catch (e) {
        failures.push(`[桌面] ${b.label}（${b.hash}）直接開啟失敗：${String(e.message).split('\n')[0]}`);
      }
      await pg.close();
    }

    // 真路由：每個分頁都有自己的網址與靜態外殼（標題、canonical 各自獨立），直接開啟深層網址要能載入；舊的 #分頁 網址要自動轉成新路徑
    {
      const rp = await ctx.newPage(); track(rp, '桌面·路由');
      try {
        const root = new URL('.', base).pathname;
        for (const id of ['items', 'planner', 'about']) {
          const res = await rp.goto(new URL(`${id}/`, base).href, { waitUntil: 'load', timeout: 45000 });
          if (!res || res.status() !== 200) { failures.push(`[路由] /${id}/ 回 HTTP ${res?.status()}（靜態外殼不存在？）`); continue; }
          const meta = await rp.evaluate(() => ({ canonical: document.querySelector('link[rel=canonical]')?.href ?? '', title: document.title, desc: document.querySelector('meta[name=description]')?.content ?? '' }));
          if (!meta.canonical.endsWith(`/${id}/`)) failures.push(`[路由] /${id}/ 的 canonical 不對：${meta.canonical}`);
          await rp.waitForFunction(() => (document.body?.innerText ?? '').length > 500, null, { timeout: 15000 });
          if (new URL(rp.url()).pathname !== `${root}${id}/`) failures.push(`[路由] /${id}/ 載入後網址被改掉：${rp.url()}`);
        }
        // 單品網址：/runewords/enigma/ 直接開啟要停在該符文之語；列表裡的卡片標題是指向單品網址的連結；靜態 HTML 有完整屬性
        {
          const res = await rp.goto(new URL('runewords/enigma/', base).href, { waitUntil: 'load', timeout: 45000 });
          if (!res || res.status() !== 200) failures.push(`[路由] /runewords/enigma/ 回 HTTP ${res?.status()}（單品靜態頁不存在？）`);
          else {
            await rp.waitForFunction(() => (document.body?.innerText ?? '').includes('傳送術') && !(document.body?.innerText ?? '').includes('載入中'), null, { timeout: 30000 });
            const t = await rp.title();
            if (!t.includes('謎團')) failures.push(`[路由] /runewords/enigma/ 的分頁標題沒有單品名稱：${t}`);
            const raw = await (await fetch(new URL('runewords/enigma/', base))).text();
            if (!raw.includes('+1 至傳送術') || !/rel="canonical" href="[^"]*\/runewords\/enigma\/"/.test(raw)) failures.push('[路由] /runewords/enigma/ 的靜態 HTML 沒有屬性清單或 canonical');
            const sm0 = await (await fetch(new URL('sitemap.xml', base))).text();
            if (!sm0.includes('/runewords/enigma/</loc>')) failures.push('[路由] sitemap.xml 缺少 /runewords/enigma/');
            await rp.locator('input[placeholder*="搜尋"]').first().fill('先祖之契');
            const link = rp.locator('a[href$="/runewords/ancients_pledge/"]').first();
            await link.waitFor({ timeout: 30000 });
            await link.click();
            await rp.waitForFunction(() => location.pathname.endsWith('/runewords/ancients_pledge/'), null, { timeout: 15000 });
            await rp.waitForFunction(() => document.title.includes('先祖之契'), null, { timeout: 15000 });
          }
        }
        // 靜態 HTML（不執行 JS）就要有各分頁自己的標題與描述，爬蟲才分得出頁面
        const raw = await (await fetch(new URL('items/', base))).text();
        if (!/<title>裝備寶典 \|/.test(raw) || !/rel="canonical" href="[^"]*\/items\/"/.test(raw)) failures.push('[路由] /items/ 的靜態 HTML 沒有自己的標題或 canonical');
        // 靜態 HTML 的 <noscript> 有各頁的項目清單（建置時由遊戲資料表產生），不執行 JS 的爬蟲也看得到實際內容
        for (const [id, needle] of [['items', '暗金裝備'], ['runewords', '先祖之契'], ['runes', '符文']]) {
          const html = await (await fetch(new URL(`${id}/`, base))).text();
          const ns = html.slice(html.indexOf('<main>', html.indexOf('<div id="root">')));
          if ((html.match(/<li>/g) ?? []).length < 20 || !ns.includes(needle)) failures.push(`[路由] /${id}/ 的靜態 HTML 沒有項目清單（找不到「${needle}」）`);
          const want = { items: 'href="items/tarnhelm/"', runewords: 'href="runewords/enigma/"' }[id];
          if (want && !ns.includes(want)) failures.push(`[路由] /${id}/ 的靜態清單沒有指向單品頁的連結（找不到 ${want}）`);
        }
        const rb = await fetch(new URL('robots.txt', base));
        if (rb.status !== 200 || !/^Sitemap:\s*\S+\/sitemap\.xml/im.test(await rb.text())) failures.push('[路由] robots.txt 不存在或沒有 Sitemap 行');
        // 暗金、套裝部件、整組套裝的單品網址：直接開啟要有該單品的內容與標題，名稱是指向單品網址的連結
        for (const [id, text, titlePart] of [['tarnhelm', '塔因頭盔', '塔因頭盔'], ['civerbs_vestments', '克維雷布的短棍', '克維雷布的法衣'], ['civerbs_cudgel', '克維雷布的短棍', '克維雷布的短棍']]) {
          const res = await rp.goto(new URL(`items/${id}/`, base).href, { waitUntil: 'load', timeout: 45000 });
          if (!res || res.status() !== 200) { failures.push(`[路由] /items/${id}/ 回 HTTP ${res?.status()}`); continue; }
          await rp.waitForFunction((t) => (document.body?.innerText ?? '').includes(t) && !(document.body?.innerText ?? '').includes('載入中'), text, { timeout: 30000 });
          if (!(await rp.title()).includes(titlePart)) failures.push(`[路由] /items/${id}/ 的分頁標題沒有單品名稱：${await rp.title()}`);
          if (!(await rp.locator(`a[href$="/items/${id}/"]`).count())) failures.push(`[路由] /items/${id}/ 頁面上沒有指向自己的單品連結`);
        }
        // 結構化資料與分享預覽：單品頁要有可解析的 JSON-LD（含麵包屑）；og:image 指到的圖要能取得（正式網域與本機路徑相同，用本次的 base 取）
        {
          const html = await (await fetch(new URL('runewords/enigma/', base))).text();
          const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
          let okLd = false;
          try { const j = JSON.parse(ld ?? ''); okLd = JSON.stringify(j).includes('BreadcrumbList') && JSON.stringify(j).includes('Enigma'); } catch { /* 下面回報 */ }
          if (!okLd) failures.push('[路由] /runewords/enigma/ 沒有可解析且含麵包屑的結構化資料（JSON-LD）');
          const og = html.match(/property="og:image" content="https:\/\/[^/]+\/([^"]+)"/)?.[1];
          const img = og ? await fetch(new URL(og, base)) : undefined;
          if (!img || img.status !== 200 || !/image\//.test(img.headers.get('content-type') ?? '')) failures.push(`[路由] /runewords/enigma/ 的 og:image 取不到圖（${og}）`);
          if (!/name="twitter:title" content="[^"]*謎團/.test(html)) failures.push('[路由] /runewords/enigma/ 缺少 twitter:title');
        }
        // 英文版網址（/en/…）：直接開啟是英文介面、<html lang>、標題與 hreflang 都對；語言切換鈕換成同一頁的另一種語言網址，上一頁回得去
        {
          const res = await rp.goto(new URL('en/runewords/enigma/', base).href, { waitUntil: 'load', timeout: 45000 });
          if (!res || res.status() !== 200) failures.push(`[英文] /en/runewords/enigma/ 回 HTTP ${res?.status()}（英文靜態頁不存在？）`);
          else {
            await rp.waitForFunction(() => (document.body?.innerText ?? '').includes('Enigma') && !(document.body?.innerText ?? '').includes('載入中') && !(document.body?.innerText ?? '').includes('Loading'), null, { timeout: 30000 });
            const info = await rp.evaluate(() => ({ lang: document.documentElement.lang, title: document.title, nav: (document.body?.innerText ?? '').includes('Runewords') }));
            if (info.lang !== 'en') failures.push(`[英文] /en/runewords/enigma/ 的 <html lang> 是 ${info.lang}`);
            if (!info.title.includes('Enigma')) failures.push(`[英文] /en/runewords/enigma/ 的分頁標題沒有英文單品名稱：${info.title}`);
            if (!info.nav) failures.push('[英文] /en/runewords/enigma/ 沒有顯示英文介面');
            const html = await (await fetch(new URL('en/runewords/enigma/', base))).text();
            if (!/hreflang="zh-Hant" href="[^"]*\/runewords\/enigma\/"/.test(html) || !/hreflang="en" href="[^"]*\/en\/runewords\/enigma\/"/.test(html)) failures.push('[英文] /en/runewords/enigma/ 的 hreflang 不完整');
            const root = new URL('.', base).pathname;
            // 切換語言：英文 → 中文（同一個單品），再回英文；上一頁回到中文
            await rp.locator('button[title*="Traditional Chinese"]').first().click();
            await rp.waitForFunction((r) => location.pathname === `${r}runewords/enigma/`, root, { timeout: 15000 });
            await rp.waitForFunction(() => document.documentElement.lang === 'zh-Hant', null, { timeout: 15000 });
            await rp.locator('button[title*="Switch to English"]').first().click();
            await rp.waitForFunction((r) => location.pathname === `${r}en/runewords/enigma/`, root, { timeout: 15000 });
            await rp.goBack();
            await rp.waitForFunction((r) => location.pathname === `${r}runewords/enigma/` && document.documentElement.lang === 'zh-Hant', root, { timeout: 15000 });
          }
          const resEn = await rp.goto(new URL('en/', base).href, { waitUntil: 'load', timeout: 45000 });
          if (!resEn || resEn.status() !== 200) failures.push(`[英文] /en/ 回 HTTP ${resEn?.status()}`);
          else await rp.waitForFunction(() => (document.body?.innerText ?? '').length > 500 && document.documentElement.lang === 'en', null, { timeout: 30000 });
        }
        // 版本改動頁：直接開啟有 3.4／3.3 的改動與單品連結；靜態 HTML 有改動清單
        {
          const res = await rp.goto(new URL('patches/', base).href, { waitUntil: 'load', timeout: 45000 });
          if (!res || res.status() !== 200) failures.push(`[路由] /patches/ 回 HTTP ${res?.status()}`);
          else {
            await rp.waitForFunction(() => (document.body?.innerText ?? '').includes('Patch 3.4') && (document.body?.innerText ?? '').includes('鋼鐵面紗') && !(document.body?.innerText ?? '').includes('載入中'), null, { timeout: 30000 });
            if (!(await rp.locator('a[href$="/items/veil_of_steel/"]').count())) failures.push('[路由] /patches/ 的物品名稱沒有連到單品頁');
            const raw = await (await fetch(new URL('patches/', base))).text();
            if (!raw.includes('href="items/veil_of_steel/"') || !raw.includes('+260–310% → +300–390%')) failures.push('[路由] /patches/ 的靜態 HTML 沒有改動清單或單品連結');
          }
        }
        // 單品外殼的 <base> 指向網站根目錄：頁內連結要寫成相對根目錄（items/<id>/），寫成 ../ 會指到錯的地方
        for (const id of ['runewords/enigma', 'items/tarnhelm', 'items/civerbs_vestments']) {
          const html = await (await fetch(new URL(`${id}/`, base))).text();
          const bad = html.match(/<noscript>[\s\S]*<\/noscript>/)?.[0].match(/href="\.\.\/[^"]*"/g);
          if (bad) failures.push(`[路由] /${id}/ 的 noscript 連結用了 ../（${bad[0]}），會以 <base> 為基準而指錯`);
          if (!/<base href="\.\.\/\.\.\/"/.test(html)) failures.push(`[路由] /${id}/ 的外殼缺少 <base href="../../">`);
        }
        const sm = await fetch(new URL('sitemap.xml', base));
        if (sm.status !== 200 || !(await sm.text()).includes('/items/</loc>')) failures.push('[路由] sitemap.xml 不存在或缺少分頁');
        await rp.goto(new URL('?legacy=1#runewords', base).href, { waitUntil: 'load', timeout: 45000 });
        await rp.waitForFunction((r) => location.pathname === `${r}runewords/`, root, { timeout: 15000 });
      } catch (e) {
        failures.push(`[路由] 深層網址或舊 #網址轉址失敗：${String(e.message).split('\n')[0]}`);
      }
      await rp.close();
    }

    // 瀏覽器上一頁／下一頁：每次點進另一頁都是一筆歷史紀錄（同一頁連點不重複），上一頁回到前一個分頁而不是離開網站
    {
      const hp = await ctx.newPage(); track(hp, '桌面·歷史');
      try {
        await hp.goto(withBust(), { waitUntil: 'load', timeout: 45000 });
        await hp.waitForFunction(() => (document.body?.innerText ?? "").length > 800, null, { timeout: 15000 });
        const len0 = await hp.evaluate(() => history.length);
        const side = (label) => hp.locator('aside, nav').getByRole('link', { name: new RegExp(label) }).first();
        await side('裝備寶典').click(); await hp.waitForFunction(() => location.pathname.endsWith('/items/'), null, { timeout: 10000 });
        await side('符文寶庫').click(); await hp.waitForFunction(() => location.pathname.endsWith('/runes/'), null, { timeout: 10000 });
        await side('符文寶庫').click(); await sleep(300);
        if ((await hp.evaluate(() => history.length)) - len0 !== 2) failures.push('[桌面] 同一個分頁連點，歷史紀錄多了重複的一筆');
        await hp.goBack(); await hp.waitForFunction(() => location.pathname.endsWith('/items/'), null, { timeout: 10000 });
        await hp.waitForFunction(() => /暗金/.test((document.body?.innerText ?? "")) && !(document.body?.innerText ?? "").includes('載入中'), null, { timeout: 15000 });
        if (!(await hp.title()).includes('裝備寶典')) failures.push(`[桌面] 分頁標題沒有跟著分頁變：${await hp.title()}`);
        await hp.goBack(); await hp.waitForFunction(() => (document.body?.innerText ?? "").includes('遊戲資料版本') && !location.pathname.endsWith('/items/'), null, { timeout: 10000 });
        await hp.goForward(); await hp.waitForFunction(() => location.pathname.endsWith('/items/'), null, { timeout: 10000 });
        // 上一頁回到離開前的捲動位置；還原分幾次嘗試，這段期間使用者自己捲動就不能再被拉回去（否則按下與放開之間頁面跳走，點擊落空）
        const restored = () => hp.waitForFunction(() => location.pathname.endsWith('/items/') && Math.abs(scrollY - 600) <= 2, null, { timeout: 10000 });
        await hp.waitForFunction(() => document.documentElement.scrollHeight > 1800 && !document.body.innerText.includes('載入中'), null, { timeout: 15000 });
        await sleep(700); await hp.evaluate(() => scrollTo(0, 600));
        await side('符文寶庫').click(); await hp.waitForFunction(() => location.pathname.endsWith('/runes/'), null, { timeout: 10000 });
        await sleep(700); await hp.goBack(); await restored().catch(() => { throw new Error('上一頁沒有回到離開前的捲動位置'); });
        await hp.evaluate(() => scrollTo(0, 250)); await sleep(800);
        const y = await hp.evaluate(() => Math.round(scrollY));
        if (Math.abs(y - 250) > 2) failures.push(`[桌面] 按上一頁後自己捲動到 250，又被拉到 ${y}`);
      } catch (e) {
        failures.push(`[桌面] 瀏覽器上一頁／下一頁沒有在分頁之間切換：${String(e.message).split('\n')[0]}`);
      }
      await hp.close();
    }

    // 傭兵寶典的資料表數值：預設第二幕地獄，列出傭兵數值與技能；切到普通難度後類型變成三種光環傭兵
    await page.evaluate(() => { location.hash = '#mercenaries'; });
    try {
      const actGuideBtn = page.getByRole('button', { name: /各[章幕]傭兵百科|Act Guide/ }).first();
      await actGuideBtn.waitFor({ state: 'visible', timeout: 15000 });
      await actGuideBtn.click();
      await page.waitForFunction(() => /生命/.test(document.querySelector('[aria-label="傭兵基礎數值"]')?.innerText ?? '') && /戳刺/.test(document.querySelector('[aria-label="傭兵技能"]')?.innerText ?? ''), null, { timeout: 15000 });
      const hell = await page.locator('[aria-label="傭兵類型"] button').count();
      await page.locator('[aria-label="難度"]').getByRole('button', { name: '普通' }).click();
      await page.waitForFunction(() => document.querySelectorAll('[aria-label="傭兵類型"] button').length === 3, null, { timeout: 10000 });
      if (hell !== 6) failures.push(`[桌面] 傭兵寶典第二幕地獄難度的類型應有 6 種，實際 ${hell}`);
    } catch (e) {
      failures.push(`[桌面] 傭兵寶典的資料表數值沒有出現或切換難度沒有反應：${String(e.message).split('\n')[0]}`);
    }

    // 跨頁連結（傭兵頁的物品名）：點了才載入比對用的資料表，再跳到對應分頁
    await page.evaluate(() => { location.hash = '#mercenaries'; });
    try {
      const link = page.locator('button[title*="在百科中查看【"], button[title*="View "], button[title^="點擊查看【"], button[title^="點擊跳轉查看【"]').first();
      await link.waitFor({ timeout: 10000 });
      await link.click();
      // 點了才動態載入比對用的資料表（好幾 MB），慢速環境（CI 的 Firefox）可能超過 10 秒；真的卡住仍會失敗，訊息會帶進行中的請求
      await page.waitForFunction(() => /\/(items|runewords|bases|runes|props)\/$/.test(location.pathname), null, { timeout: 30000 });
    } catch (e) {
      failures.push(`[桌面] 傭兵頁的物品連結點了沒有跳轉到對應分頁：${String(e.message).split('\n')[0]}（${inflightText(page)}）`);
    }

    // 改版後舊頁面載入不到舊 chunk：第一次載入分頁的 chunk 失敗時，應自動整頁重整一次並恢復（模擬：中止第一次 QuestGuide chunk 請求）
    // 用「同一個檔名失敗一次」模擬：WebKit／Firefox 會記住同網址的失敗，重整後仍失敗，和真實改版（新頁面用新檔名）不同，
    // 所以這項只在 Chromium 驗證；真實改版情境已用兩份不同雜湊的建置在三種引擎上實測過
    if (browserName === 'chromium') {
      const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const p2 = await ctx2.newPage();
      // 失敗當下那個「即將被重整掉」的頁面一定會丟出載入錯誤，不算；重整之後（第 2 次 load 起）出現的錯誤才算
      let loads = 0; p2.on('load', () => { loads++; });
      p2.on('pageerror', (e) => { if (loads >= 2) failures.push(`[桌面·重整後] 頁面例外：${e.message}`); });
      let aborted = 0;
      await p2.route(/\/assets\/QuestGuide-[^/]*\.js(\?.*)?$/, (route) => { if (aborted === 0) { aborted++; route.abort(); } else route.continue(); });
      await p2.goto(withBust(), { waitUntil: 'load', timeout: 45000 });
      try {
        await p2.waitForFunction(() => (document.body?.innerText ?? "").length > 800, null, { timeout: 15000 });
        await p2.evaluate(() => { window.__notReloaded = true; }); // 整頁重整後這個標記會消失
        await p2.evaluate(() => { location.hash = '#quests'; });
        await p2.waitForFunction(() => (document.body?.innerText ?? "").includes('全章節任務寶典'), null, { timeout: 20000 });
        const reloaded = await p2.evaluate(() => window.__notReloaded !== true);
        if (aborted !== 1) failures.push('[桌面] 模擬 chunk 載入失敗沒有觸發（測試本身有問題）');
        else if (!reloaded) failures.push('[桌面] chunk 載入失敗後沒有整頁重整（頁面是怎麼恢復的？）');
      } catch (e) {
        failures.push(`[桌面] chunk 載入失敗後沒有自動重整並恢復：${String(e.message).split('\n')[0]}`);
      }
      await ctx2.close();
    }

    // 網站圖標、分享圖與安裝資訊都要真的存在：缺檔時 SPA 會回後備首頁（text/html）而不是 404，所以也檢查內容類型
    for (const f of ['icon.svg', 'icon-192.png', 'apple-touch-icon.png', 'manifest.webmanifest', 'og.png']) {
      const r = await page.request.get(new URL(f, base).href);
      const ct = r.headers()['content-type'] ?? '';
      if (!r.ok() || ct.includes('text/html')) failures.push(`[桌面] 網站圖標或分享圖缺檔：${f}（HTTP ${r.status()}，${ct}）`);
    }
    // Firefox 的無頭模式在沒有音效裝置的 CI 主機上，AudioContext.resume() 永遠不會完成，音樂開關無法驗證，只在 Chromium／WebKit 檢查
    if (browserName !== 'firefox') {
    // 背景音樂：預設關閉；打開面板、按開關後引擎才載入並開始播放（aria-checked），再按一次關掉；不能有頁面錯誤
    try {
      await page.evaluate(() => { location.hash = '#overview'; });
      const musicBtn = page.getByRole('button', { name: /^(音樂|Music)$/ });
      await musicBtn.waitFor({ state: 'visible', timeout: 10000 });
      await musicBtn.click();
      const sw = page.getByRole('switch', { name: /播放背景音樂|Play background music/ });
      await sw.waitFor({ state: 'visible', timeout: 5000 });
      if ((await sw.getAttribute('aria-checked')) !== 'false') failures.push('[桌面] 背景音樂預設應該是關閉');
      await sw.click();
      await page.waitForFunction(() => document.querySelector('[role="switch"]')?.getAttribute('aria-checked') === 'true', null, { timeout: 10000 });
      await sw.click();
      await page.waitForFunction(() => document.querySelector('[role="switch"]')?.getAttribute('aria-checked') === 'false', null, { timeout: 5000 });
      await page.keyboard.press('Escape');
    } catch (e) {
      failures.push(`[桌面] 背景音樂開關無法開啟／關閉：${String(e.message).split('\n')[0]}`);
    }
    // 音樂「依章節自動切換」：開著自動切換並播放時，到任務頁按第三章，音樂面板的章節要跟著變成第三章
    try {
      await page.evaluate(() => { location.hash = '#overview'; });
      await page.getByRole('button', { name: /^(音樂|Music)$/ }).click();
      await page.getByRole('checkbox', { name: /自動切換|Follow the act/ }).check();
      await page.getByRole('switch', { name: /播放背景音樂|Play background music/ }).click();
      await page.waitForFunction(() => document.querySelector('[role="switch"]')?.getAttribute('aria-checked') === 'true', null, { timeout: 10000 });
      await page.keyboard.press('Escape');
      await page.evaluate(() => { location.hash = '#quests'; });
      await page.getByRole('button', { name: /^第三章/ }).first().click({ timeout: 10000 });
      await page.getByRole('button', { name: /^(音樂|Music)$/ }).click();
      await page.waitForFunction(() => [...document.querySelectorAll('[role="radio"]')].some((r) => r.textContent.includes('第三章') && r.getAttribute('aria-checked') === 'true'), null, { timeout: 5000 });
      await page.getByRole('switch', { name: /播放背景音樂|Play background music/ }).click();
      await page.keyboard.press('Escape');
    } catch (e) {
      failures.push(`[桌面] 音樂沒有依章節自動切換：${String(e.message).split('\n')[0]}`);
    }
    }
    // 無障礙：每個分頁跑 axe；嚴重／重大違規（已知債務除外）一律算失敗。只在 Chromium 跑（三種引擎結果相同，省時間）
    if (browserName === 'chromium') {
      const debt = {};
      for (const hash of [...ROUTES.map((r) => r.hash), '#overview', '#planner']) {
        try {
          await page.evaluate((h) => { location.hash = h; }, hash);
          await sleep(900);
          await page.evaluate(axeSource);
          const found = await page.evaluate(async () => {
            const res = await window.axe.run(document, { resultTypes: ['violations'] });
            return res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => ({ id: v.id, n: v.nodes.length, sample: (v.nodes[0]?.html ?? '').slice(0, 120) }));
          });
          for (const v of found) {
            if (AXE_KNOWN_DEBT.has(v.id)) debt[v.id] = Math.max(debt[v.id] ?? 0, v.n);
            else failures.push(`[無障礙] ${hash} ${v.id}（${v.n} 處）例：${v.sample}`);
          }
        } catch (e) {
          failures.push(`[無障礙] ${hash} axe 執行失敗：${String(e.message).split('\n')[0]}`);
        }
      }
      const debtText = Object.entries(debt).map(([k, n]) => `${k} 最多 ${n} 處`).join('、');
      if (debtText) console.log(`（無障礙已知債務，尚未清除：${debtText}）`);
    }
    // 樹狀索引的方向鍵操作（WAI-ARIA tree）：上下移動、右鍵展開／進入子節點、左鍵收合／回上一層
    try {
      await page.evaluate(() => { location.hash = '#items'; });
      await page.waitForSelector('[data-node-id="all"]', { timeout: 15000 });
      const cur = () => page.evaluate(() => document.activeElement?.dataset?.nodeId ?? document.activeElement?.tagName);
      await page.locator('[data-node-id="all"]').focus();
      await page.keyboard.press('ArrowDown');
      if ((await cur()) !== 'u') failures.push('[桌面] 樹狀索引：根節點按下方向鍵沒有移到第一個節點');
      await page.locator('[data-node-id="s"]').focus();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
      if ((await cur()) !== 's/class') failures.push('[桌面] 樹狀索引：右鍵沒有展開並移到第一個子節點');
      await page.keyboard.press('ArrowLeft');
      if ((await cur()) !== 's') failures.push('[桌面] 樹狀索引：左鍵沒有回到上一層');
    } catch (e) {
      failures.push(`[桌面] 樹狀索引方向鍵檢查失敗：${String(e.message).split('\n')[0]}`);
    }
    // 底材寶典字典式進版（Round 9）：無 hash 時不畫底材卡、展廳預設收合；點「盔甲」進入 #base-armor-body 才有卡片；上一頁回到總目錄
    // （原本的「根節點詳細模式分批」已隨樹狀根節點移除；分批改用在進版查找結果）
    try {
      await page.evaluate(() => { location.hash = '#bases'; });
      await page.waitForSelector('#bases-lookup', { timeout: 15000 });
      const landing = await page.locator('[id^="base-"]').count();
      if (landing !== 0) failures.push(`[桌面] 底材寶典進版畫了 ${landing} 張底材卡（應先選類型，進版為 0）`);
      const expanded = await page.locator('button[aria-expanded][aria-controls^="bases-showcase-panel-"]').first().getAttribute('aria-expanded');
      if (expanded !== 'false') failures.push('[桌面] 底材寶典展廳進版沒有預設收合');
      // 盔甲卡在進版第一屏，避免 Firefox 把畫面捲到黏性頂列底下後點不到「刀劍」
      const typeLink = page.locator('a[href$="#base-armor-body"]').first();
      await typeLink.scrollIntoViewIfNeeded();
      await typeLink.click();
      await page.waitForFunction(() => location.hash === '#base-armor-body', null, { timeout: 15000 });
      await sleep(500);
      if ((await page.locator('[id^="base-"]').count()) < 1) failures.push('[桌面] 底材寶典點「盔甲」沒有出現底材卡');
      await page.goBack();
      await page.waitForFunction(() => !location.hash.startsWith('#base-'), null, { timeout: 15000 });
      await sleep(300);
      if ((await page.locator('[id^="base-"]').count()) !== 0) failures.push('[桌面] 底材寶典上一頁沒有回到總目錄');
    } catch (e) {
      failures.push(`[桌面] 底材寶典字典式進版檢查失敗：${String(e.message).split('\n')[0]}`);
    }
    // 搜尋面板也是第一次按 Q 才載入的 lazy chunk
    await page.evaluate(() => { location.hash = '#overview'; });
    try {
      await page.waitForFunction(() => (document.body?.innerText ?? "").length > 800, null, { timeout: 10000 });
      await page.keyboard.press('q');
      await page.waitForSelector('input[placeholder*="搜尋符文之語"]', { timeout: 10000 });
      await page.keyboard.press('Escape');
      await page.waitForSelector('input[placeholder*="搜尋符文之語"]', { state: 'hidden', timeout: 10000 });
    } catch (e) {
      failures.push(`[桌面] 按 Q 打不開搜尋面板：${String(e.message).split('\n')[0]}`);
    }
    // 全域搜尋也要找得到怪物（輸入之後才動態載入的第二批資料）：點結果會跳到怪物圖鑑，並把名稱帶進該頁的搜尋框
    try {
      await page.keyboard.press('q');
      const box = page.locator('input[placeholder*="搜尋符文之語"]');
      let stage = '開啟搜尋面板';
      try {
        // WebKit 在原生 dialog 剛關閉後的第一個按鍵偶爾不會送到頁面：沒開就再按一次（第一次開面板的檢查已證明 Q 熱鍵本身可用）
        for (let i = 0; i < 3 && !(await box.isVisible()); i++) { await sleep(400); if (!(await box.isVisible())) await page.keyboard.press('q'); }
        await box.waitFor({ timeout: 10000 });
        await box.fill('安達莉爾');
        stage = '等怪物結果';
        const hit0 = page.getByText('怪物圖鑑 ·').first();
        await hit0.waitFor({ timeout: 10000 });
      } catch (e2) {
        const info = await page.evaluate(() => `${location.pathname} dialogOpen=${document.querySelector('dialog')?.open} active=${document.activeElement?.tagName} body=${document.body.innerText.slice(0, 120).replace(/\s+/g, ' ')}`).catch(() => '?');
        throw new Error(`${stage}：${String(e2.message).split('\n')[0]} [${info}]`);
      }
      const hit = page.getByText('怪物圖鑑 ·').first();
      await hit.click();
      await page.waitForFunction(() => location.pathname.endsWith('/monsters/') && [...document.querySelectorAll('input[type=search]')].some((i) => i.value === '安達莉爾'), null, { timeout: 10000 });
    } catch (e) {
      failures.push(`[桌面] 全域搜尋找不到怪物或點了沒有跳到怪物圖鑑：${String(e.message).split('\n')[0]}`);
    }

    // 配裝模擬：延遲載入的 chunk、引擎、遊戲資料都要在正式建置裡跑得起來（區塊標題是字距放大的「生 存 力」，所以比對允許空白）
    await page.evaluate(() => { location.hash = '#planner'; });
    try {
      await page.waitForSelector('.d2sim', { timeout: 15000 });
      const classes = await page.locator('.d2sim .d2-class').count();
      if (classes < 8) failures.push(`[桌面] 配裝模擬的職業分頁只有 ${classes} 個（應有 8 個）`);
      await page.getByRole('button', { name: /流派與 Profile/ }).first().click();
      const card = page.locator('.d2-build', { hasText: '冰暴魔法使' }).first();
      await card.getByRole('button', { name: /套用頂裝/ }).click();
      await page.waitForFunction(() => [...document.querySelectorAll('.d2-slot')].filter((s) => (s.getAttribute('aria-label') ?? '').includes('：')).length >= 8, null, { timeout: 15000 });
      const stats = await page.evaluate(() => (document.body?.innerText ?? ""));
      if (!/生\s*存\s*力/.test(stats)) failures.push('[桌面] 套用流派後屬性頁沒有出現「生存力」區塊');
      // 傭兵分頁：顯示傭兵數值；開啟「計入傭兵」後，傭兵的原生光環（預設是地獄力量傭兵）成為屬性頁增益面板裡恆啟用的一列
      await page.getByRole('tab', { name: '傭兵' }).click();
      await page.waitForFunction(() => /傭\s*兵\s*數\s*值/.test((document.body?.innerText ?? "")), null, { timeout: 10000 });
      await page.getByLabel('計入傭兵').check();
      await page.getByRole('tab', { name: '屬性頁' }).click();
      await page.waitForFunction(() => /傭兵/.test(document.querySelector('.d2sim')?.innerText ?? '') && /力量/.test(document.querySelector('.d2sim')?.innerText ?? ''), null, { timeout: 10000 });
    } catch (e) {
      failures.push(`[桌面] 配裝模擬無法載入、套用流派或開啟傭兵分頁：${String(e.message).split('\n')[0]}`);
    }
    // 召喚物：死靈法師的復生骷髏加到滿，技能詳情出現召喚物區塊（數量與技能加成）
    // 診斷用：這一步偶發卡住時分頁會回到初始狀態。記下這段期間有沒有整頁重載、主框架導覽與失敗的請求，才分得出是重載還是元件重新掛載
    const summonTrail = []; const onNav = (f) => { if (f === page.mainFrame()) summonTrail.push(`導覽 ${f.url()}`); }; const onFail = (r) => summonTrail.push(`請求失敗 ${r.url().replace(origin, '')} ${r.failure()?.errorText ?? ''}`);
    page.on('framenavigated', onNav); page.on('requestfailed', onFail);
    await page.evaluate(() => { window.__summonStepMark = true; }).catch(() => {});
    try {
      await page.locator('.d2sim .d2-class', { hasText: '死靈法師' }).first().click();
      await page.getByRole('tab', { name: '技能樹' }).click();
      await page.locator('.d2-skill', { hasText: '復生骷髏' }).first().click();
      await page.getByRole('button', { name: 'MAX' }).first().click();
      await page.waitForFunction(() => /最多\s*\d+\s*隻/.test(document.querySelector('[aria-label="召喚物"]')?.innerText ?? ''), null, { timeout: 10000 });
    } catch (e) {
      // 這一步有四個點擊，只印第一行看不出卡在哪一個，所以把 Playwright 的呼叫紀錄與當下的分頁狀態一起印出來
      const state = await page.evaluate(() => ({ reloaded: window.__summonStepMark !== true, url: location.pathname + location.hash, selected: [...document.querySelectorAll('[role=tab][aria-selected=true]')].map((t) => t.textContent).join(','), skills: document.querySelectorAll('.d2-skill').length, dialog: [...document.querySelectorAll('dialog[open],[role=dialog]')].map((d) => (d.getAttribute('aria-label') || d.textContent || '').slice(0, 40)).join('|') })).catch(() => null);
      failures.push(`[桌面] 召喚技能的召喚物區塊沒有出現：${String(e.message).split('\n').slice(0, 14).join(' ⏎ ')}；狀態 ${JSON.stringify(state)}；期間 ${JSON.stringify(summonTrail.slice(-8))}`);
    }
    // 自訂飾品：詞綴表是背景載入的 chunk，載入後預設的小型護身符（+7% 魔法物品）要出現「遊戲內檢查」並判定可以長出來
    try {
      await page.getByRole('tab', { name: '樹狀裝備庫' }).click();
      await page.waitForFunction(() => /可以長出來/.test(document.querySelector('[aria-label="遊戲內檢查"]')?.innerText ?? ''), null, { timeout: 15000 });
    } catch (e) {
      failures.push(`[桌面] 自訂飾品的遊戲內檢查沒有出現：${String(e.message).split('\n')[0]}`);
    }
    // 物品數值的模式切換會重新載入頁面：配裝（此時是死靈法師，不是預設職業）要保住，數值與頁尾標示要跟著換，再切得回來
    try {
      const switchTo = async (name) => { const loaded = page.waitForEvent('load', { timeout: 30000 }); await page.getByRole('button', { name, exact: true }).first().click(); await loaded; await page.waitForSelector('.d2sim', { timeout: 15000 }); };
      const state = () => page.evaluate(() => `${document.querySelector('.d2sim .d2-class[aria-selected=true]')?.textContent}／${document.querySelector('footer')?.textContent.includes('線上非天梯') ? '非天梯' : '天梯'}`);
      await sleep(600); // 等自動暫存寫入
      await switchTo('線上非天梯');
      const a = await state(); if (a !== '死靈法師／非天梯') failures.push(`[桌面] 切換到線上非天梯後狀態不對（應為 死靈法師／非天梯）：${a}`);
      await switchTo('天梯・離線');
      const b = await state(); if (b !== '死靈法師／天梯') failures.push(`[桌面] 切回天梯・離線後狀態不對（應為 死靈法師／天梯）：${b}`);
    } catch (e) {
      failures.push(`[桌面] 物品數值的模式切換沒有完成：${String(e.message).split('\n')[0]}`);
    }
    await page.close(); await ctx.close();
  }

  // ── 手機：沒有橫向捲動 ──
  {
    // Firefox 不支援 isMobile 選項，只用 390 寬的視窗與觸控
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, ...(browserName === 'firefox' ? {} : { isMobile: true }) });
    const page = await ctx.newPage(); track(page, '手機');
    for (const hash of ['', '#planner', '#grail']) {
      await page.goto(withBust(hash), { waitUntil: 'load', timeout: 45000 });
      try { await page.waitForFunction(() => (document.body?.innerText ?? "").length > 800, null, { timeout: 15000 }); } catch { /* 下面會回報 */ }
      await sleep(500);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
      if (m.sw > m.w + 1) failures.push(`[手機] ${hash || '首頁'} 有橫向捲動：scrollWidth ${m.sw} > ${m.w}`);
      // 頂部列的按鈕不能被擠出畫面。手機模式下內容太寬時瀏覽器會把版面視窗撐寬（innerWidth 跟著變大），
      // 上面用 innerWidth 的檢查就看不出來；要和使用者實際看到的視覺視窗（visualViewport，390）比
      const clipped = await page.evaluate(() => [...document.querySelectorAll('header button, header a')].filter((el) => { const r = el.getBoundingClientRect(); const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth; return r.width > 0 && (r.right > vw + 0.5 || r.left < -0.5); }).map((el) => (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 20)));
      if (clipped.length) failures.push(`[手機] ${hash || '首頁'} 頂部列有按鈕被擠出畫面：${clipped.join('、')}`);
      if (hash === '#grail') {
        try {
          // 排名要等掉落表算完才出現；首領清單預設顯示 3 名，每名至少列出一件可點的物品
          const rows = page.locator('section[aria-label="下一個刷哪裡"] ol:visible > li');
          await rows.nth(2).waitFor({ state: 'visible', timeout: 20000 });
          if (await rows.count() !== 3 || !(await rows.first().locator('a[href*="/items/"]').count())) failures.push('[手機] 聖杯「下一個刷哪裡」沒有列出 3 個地點與可點的物品');
        } catch (e) { failures.push(`[手機] 聖杯「下一個刷哪裡」沒有算出結果：${String(e.message).split('\n')[0]}`); }
      }
      if (hash === '#planner') {
        try {
          const level = page.getByLabel('角色等級');
          if (await level.isVisible()) failures.push('[手機] 配裝設定沒有先收成一行');
          await page.getByRole('button', { name: /^等級/, expanded: false }).click();
          await level.fill('85'); await page.getByRole('button', { name: /^等級 85/, expanded: true }).click();
          if (await level.isVisible()) failures.push('[手機] 配裝設定點第二次沒有收起');
        } catch (e) { failures.push(`[手機] 配裝設定無法展開或調整：${String(e.message).split('\n')[0]}`); }
        try {
          await page.getByRole('tab', { name: '傭兵' }).click(); await sleep(500);
          const m2 = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
          if (m2.sw > m2.w + 1) failures.push(`[手機] 傭兵分頁有橫向捲動：scrollWidth ${m2.sw} > ${m2.w}`);
        } catch (e) { failures.push(`[手機] 傭兵分頁打不開：${String(e.message).split('\n')[0]}`); }
      }
    }
    // 手機視窗的 axe：代表性頁面（中文與英文）＋展開的全站功能抽屜。只在 Chromium 跑
    if (browserName === 'chromium') {
      const axeHere = async (label) => {
        try {
          await page.evaluate(axeSource);
          const found = await page.evaluate(async () => {
            const res = await window.axe.run(document, { resultTypes: ['violations'] });
            return res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => ({ id: v.id, n: v.nodes.length, sample: (v.nodes[0]?.html ?? '').slice(0, 120) }));
          });
          for (const v of found) if (!AXE_KNOWN_DEBT.has(v.id)) failures.push(`[無障礙·手機] ${label} ${v.id}（${v.n} 處）例：${v.sample}`);
        } catch (e) { failures.push(`[無障礙·手機] ${label} axe 執行失敗：${String(e.message).split('\n')[0]}`); }
      };
      for (const route of ['', 'items/', 'runewords/', 'planner/', 'patches/', 'upgrades/', 'en/', 'en/items/', 'en/planner/']) {
        try {
          await page.goto(new URL(route, base).href, { waitUntil: 'load', timeout: 45000 });
          await page.waitForFunction(() => (document.body?.innerText ?? '').length > 800 && !(document.body?.innerText ?? '').includes('載入中') && !(document.body?.innerText ?? '').includes('Loading…'), null, { timeout: 20000 });
        } catch { /* 下面的 axe 仍會跑，內容不足由其他檢查回報 */ }
        await sleep(400);
        await axeHere(`/${route}`);
      }
      try {
        await page.getByRole('button', { name: /^(全站功能|Menu)$/ }).click();
        await page.getByRole('dialog').waitFor({ state: 'visible', timeout: 5000 });
        await axeHere('全站功能抽屜');
        await page.keyboard.press('Escape');
        await page.getByRole('dialog').waitFor({ state: 'hidden', timeout: 5000 });
        const back = await page.evaluate(() => /^(全站功能|Menu)$/.test((document.activeElement?.textContent ?? '').trim()));
        if (!back) failures.push('[手機] 抽屜按 Esc 關閉後，焦點沒有回到「全站功能」鈕');
      } catch (e) { failures.push(`[手機] 全站功能抽屜無法開啟／以 Esc 關閉：${String(e.message).split('\n')[0]}`); }
    }
    await page.close(); await ctx.close();
  }
  return failures;
}

let local;
const base = liveUrl ?? (local = await serveDist(distDir)).base;
async function launchBrowser() {
  if (browserName !== 'chromium') return ENGINES[browserName].launch({});
  if (process.env.SMOKE_CHANNEL) return chromium.launch({ channel: process.env.SMOKE_CHANNEL });
  try {
    return await chromium.launch({});
  } catch (err) {
    if (err.message && err.message.includes("Executable doesn't exist")) {
      for (const ch of ['msedge', 'chrome']) {
        try { return await chromium.launch({ channel: ch }); } catch {}
      }
    }
    throw err;
  }
}
const browser = await launchBrowser();
let failures = [];
try {
  for (let attempt = 1; attempt <= retries; attempt++) {
    failures = await runOnce(base, browser);
    if (!failures.length) break;
    console.error(`第 ${attempt}/${retries} 次檢查失敗：\n  ${failures.join('\n  ')}`);
    if (attempt < retries) { console.error(`${delaySec} 秒後重試…`); await sleep(delaySec * 1000); }
  }
} finally {
  await browser.close();
  local?.server.close();
}
if (failures.length) { console.error(`\n冒煙測試失敗（${base}）`); process.exit(1); }
console.log(`冒煙測試通過（${base}）：首頁與個別分頁 JS 在預算內、首頁閒下來後預先抓取百科資料、瀏覽器上一頁／下一頁可在分頁間切換、${ROUTES.length} 個分頁有內容、跨頁物品連結可跳轉、chunk 載入失敗會自動重整、搜尋面板可開啟、配裝模擬可套用流派、傭兵分頁可開啟並計入光環、召喚技能顯示召喚物、手機版無橫向捲動、配裝設定可收合、聖杯列出下一個刷哪裡、無頁面錯誤`);
