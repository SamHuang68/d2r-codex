// 檢查建置產物（dist）裡每個靜態頁的 <noscript> 連結都指到存在的頁面：
// 單品外殼的 <base> 指向網站根目錄，所以連結都相對於 dist 根目錄（例如 items/tarnhelm/）。
// 用法：node scripts/check_static_links.mjs [dist 目錄]（先 npm run build）
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.argv[2] ?? 'dist');
if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error(`找不到 ${dist}/index.html，請先執行 npm run build`); process.exit(2); }

const pages = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'assets' || e.name === 'images') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html') pages.push(p);
  }
};
walk(dist);

let links = 0;
const bad = [];
const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');
  const ns = html.match(/<noscript>\s*<main>[\s\S]*?<\/noscript>/)?.[0] ?? '';
  const rel = path.relative(dist, path.dirname(file)).split(path.sep).join('/');
  for (const m of ns.matchAll(/href="([^"]+)"/g)) {
    const href = decodeURIComponent(m[1]);
    links++;
    if (/^(https?:|mailto:|#)/.test(href)) continue;
    const target = href.replace(/^\.\//, '');
    if (target.startsWith('../')) { bad.push(`${rel || '/'}：連結 ${href} 用了 ../（會以 <base> 為基準而指錯）`); continue; }
    const dir = path.join(dist, target);
    if (!fs.existsSync(path.join(dir, 'index.html')) && !(target === '' && fs.existsSync(path.join(dist, 'index.html')))) bad.push(`${rel || '/'}：連結 ${href} 沒有對應的頁面`);
  }
  // 結構化資料（JSON-LD）要能解析且含 schema.org 型別；分享預覽圖（og:image、twitter:image）要指到存在的檔案
  const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  if (!ld) bad.push(`${rel || '/'}：沒有結構化資料（JSON-LD）`);
  else {
    try {
      const j = JSON.parse(ld);
      if (!String(j['@context'] ?? '').includes('schema.org') || !(j['@type'] || j['@graph'])) bad.push(`${rel || '/'}：JSON-LD 缺少 @context 或型別`);
    } catch (e) { bad.push(`${rel || '/'}：JSON-LD 不是合法 JSON（${e.message}）`); }
  }
  for (const prop of ['og:image', 'twitter:image']) {
    const img = html.match(new RegExp(`<meta (?:property|name)="${prop}" content="([^"]+)"`))?.[1];
    if (!img) { bad.push(`${rel || '/'}：沒有 ${prop}`); continue; }
    const m = img.match(/^https:\/\/d2r\.samhuang68\.org\/(.+)$/);
    if (!m || !fs.existsSync(path.join(dist, m[1]))) bad.push(`${rel || '/'}：${prop} 指到不存在的檔案（${img}）`);
  }
  // 語言版本：<html lang> 要和網址的語言一致；hreflang 的每個網址都要有對應頁面，且那一頁也要指回來（互相指向）
  const wantLang = rel === 'en' || rel.startsWith('en/') ? 'en' : 'zh-Hant';
  if (!new RegExp(`<html lang="${wantLang}"`).test(html)) bad.push(`${rel || '/'}：<html lang> 應為 ${wantLang}`);
  const here = `https://d2r.samhuang68.org/${rel ? `${rel}/` : ''}`;
  for (const m of html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)) {
    const m2 = m[2].match(/^https:\/\/d2r\.samhuang68\.org\/(.*)$/);
    const altFile = m2 ? path.join(dist, m2[1], 'index.html') : null;
    if (!altFile || !fs.existsSync(altFile)) { bad.push(`${rel || '/'}：hreflang ${m[1]} 指到不存在的頁面（${m[2]}）`); continue; }
    if (!fs.readFileSync(altFile, 'utf8').includes(`hreflang="${m[1] === 'x-default' ? 'x-default' : m[1]}" href="${m[2]}"`)) bad.push(`${m[2]}：沒有指回 ${here}（hreflang 要互相指向）`);
  }
  // 英文單品頁（/en/items/<id>/、/en/runewords/<id>/）要有完整英文屬性清單：不能再是「Full stats are shown…」佔位，也不能殘留中文
  if (/^en\/(items|runewords)\/[^/]+$/.test(rel)) {
    if (ns.includes('Full stats are shown')) bad.push(`${rel}：英文單品頁仍是「Full stats are shown…」佔位，沒有英文屬性`);
    else if (!/<h3>Stats<\/h3>|<h3>Set Bonuses<\/h3>/.test(ns)) bad.push(`${rel}：英文單品頁沒有屬性清單（Stats／Set Bonuses）`);
    if (/[\u3400-\u9fff]/.test(ns)) bad.push(`${rel}：英文單品頁的 <noscript> 殘留中文`);
    if (/[\u3400-\u9fff]/.test(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '')) bad.push(`${rel}：英文頁 meta description 殘留中文`);
  }
  // 每個靜態頁都要在 sitemap.xml 裡
  if (rel && !sitemap.includes(`/${encodeURI(rel)}/</loc>`)) bad.push(`${rel}：不在 sitemap.xml 裡`);
}
// 每頁都有 <base>，程式裡的 <a href="#區塊"> 會連到網站首頁而不是頁內區塊；頁內跳轉要用按鈕加 scrollIntoView
for (const f of fs.readdirSync('src', { recursive: true })) {
  if (/\.tsx$/.test(f) && /\shref=(?:\{[^}\n]*?)?["'`]#/.test(fs.readFileSync(path.join('src', f), 'utf8'))) bad.push(`src/${f}：<a href="#…"> 會跳到首頁`);
}
if (bad.length) { console.error(`靜態頁連結檢查失敗（${bad.length} 處）：\n- ${bad.slice(0, 20).join('\n- ')}`); process.exit(1); }
console.log(`靜態頁連結檢查通過：${pages.length} 個頁面、${links} 個連結都指到存在的頁面，都在 sitemap.xml 裡，且都有可解析的結構化資料與存在的分享預覽圖`);
