// 檢查標題字型子集是否涵蓋 src/ 裡的所有漢字；缺字時那個字會退回系統字型，標題看起來會一粗一細。
// 用法：node scripts/check_title_font.mjs
import fs from 'node:fs';
import path from 'node:path';

const css = fs.readFileSync('src/fonts.css', 'utf8');
const lacking = new Set(css.match(/原字型就沒有的字：(.*?) \*\//)?.[1]); // 搜尋別名裡的簡體字，不會出現在標題
const ranges = [...css.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)].map((m) => [parseInt(m[1], 16), parseInt(m[2] ?? m[1], 16)]);
const covered = new Set(ranges.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i))));
const missing = new Map();
for (const f of fs.readdirSync('src', { recursive: true, withFileTypes: true })) {
  if (!f.isFile() || !/\.(ts|tsx|json)$/.test(f.name)) continue;
  const file = path.join(f.parentPath, f.name);
  for (const ch of new Set(fs.readFileSync(file, 'utf8').match(/\p{Script=Han}/gu))) if (!covered.has(ch) && !lacking.has(ch)) missing.set(ch, file);
}
if (missing.size) {
  console.error(`標題字型缺 ${missing.size} 個字：${[...missing].slice(0, 40).map(([c, f]) => `${c}（${f}）`).join('、')}`);
  console.error('請執行 python scripts/fonts/build_title_font.py 後一併提交 src/fonts.css 與 src/assets/fonts/。');
  process.exit(1);
}
console.log(`標題字型涵蓋 ${covered.size} 字，src/ 的漢字都在裡面。`);
