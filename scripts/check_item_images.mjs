// 物品圖檢查（CI 用）：程式與資料裡用到的物品圖都必須是本站 public/ 下存在、且確實是圖片的檔案，
// 並且全站不得再引用 d2r.world 的圖片或網址。
// 來源：src 內出現的 images/items/… 路徑、src/data/catalogImageMap.json 的對照值；
// 對照表本身須與 scripts/image-assets/build_catalog_image_map.mjs 的產生結果一致。
// 另外檢查全站的 <img> 都依序設定 loading="lazy"、srcSet、src（原因見 src/utils/classImages.ts 的 classImageProps）。
// 用法：node scripts/check_item_images.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const walk = (d, re, out = []) => {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p, re, out);
    else if (re.test(f.name)) out.push(p);
  }
  return out;
};
const errors = [];

// 1. 對照表與產生結果一致
try { execFileSync(process.execPath, ['scripts/image-assets/build_catalog_image_map.mjs', '--check'], { stdio: 'inherit' }); } catch { errors.push('catalogImageMap.json 需要重新產生'); }

// 2. 所有引用的物品圖都存在且是圖片
const paths = new Set();
for (const f of walk(path.join(root, 'src'), /\.(ts|tsx|json)$/)) {
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/images\/items\/[A-Za-z0-9_./-]+\.(?:gif|png|jpe?g|webp)/g)) paths.add(m[0]);
}
const map = JSON.parse(fs.readFileSync(path.join(root, 'src/data/catalogImageMap.json'), 'utf8'));
for (const sec of Object.values(map)) for (const v of Object.values(sec)) {
  if (v === null) continue;
  if (!v.startsWith('images/items/')) errors.push(`對照表的值不是本站物品圖：${v}`);
  else paths.add(v);
}
// 暗金與套裝每一件都要有圖；有換色的暗金（例如蛇魔法師皮的深藍）要用專屬圖，不能退回未換色的底材圖
for (const [id, v] of Object.entries(map.byId)) if (!v) errors.push(`${id} 沒有圖`);
if (!/\/uniques\/skinofthevipermagi\.gif$/.test(map.byId['unique:skin_of_the_vipermagi_210'] ?? '')) errors.push('蛇魔法師皮應使用換色後的專屬圖（scripts/image-assets/render_item_art.py）');
// 每張舊物品圖都要有同名的原生透明圖（src/components/common/useItemArt.ts 只靠路徑慣例換圖，缺檔就會多一次失敗請求）
const itemDir = path.join(root, 'public/images/items');
for (const f of walk(itemDir, /\.(gif|jpe?g|png|webp)$/)) {
  const rel = path.relative(itemDir, f).replaceAll(path.sep, '/');
  const old = rel.startsWith('runes/') ? /\/r\d\d\.webp$/.test(rel) : !rel.endsWith('.webp') || /^props\/(essence_|token_of_absolution)/.test(rel);
  if (old) paths.add(`images/items-hd/${rel.replace(/\.\w+$/, '')}.webp`);
}
const isImage = (b) => (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) // GIF
  || (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) // PNG
  || (b[0] === 0xff && b[1] === 0xd8) // JPEG
  || (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP');
for (const p of [...paths].sort()) {
  const file = path.join(root, 'public', p);
  if (!fs.existsSync(file)) errors.push(`找不到圖檔 public/${p}`);
  else if (!isImage(fs.readFileSync(file))) errors.push(`不是圖片 public/${p}`);
}

// 3. 不得再引用 d2r.world（網址、鏡像路徑或檔名）
const banned = /d2r\.world|d2rw|d2r_world|d2rworld/i;
const textFiles = [...walk(path.join(root, 'src'), /\.(ts|tsx|json|css|html)$/), ...walk(path.join(root, 'public'), /\.(html|json|js|txt|xml|webmanifest|svg|css)$/), path.join(root, 'index.html')];
for (const f of textFiles) if (banned.test(fs.readFileSync(f, 'utf8'))) errors.push(`仍引用 d2r.world：${path.relative(root, f)}`);
if (fs.existsSync(path.join(root, 'public/mirror'))) errors.push('public/mirror 不應存在（外部網站圖片的鏡像已移除）');

// 4. 每個 <img> 都要依序設定 loading="lazy"、srcSet、src：順序反了，Firefox 會偶發中止重抓，冒煙測試時好時壞
for (const f of walk(path.join(root, 'src'), /\.tsx$/)) {
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/<img\b([\s\S]*?)\/>/g)) {
    const lazy = m[1].search(/\bloading="lazy"|\{\.\.\.classImageProps\(/);
    const [src, srcSet] = [m[1].search(/\bsrc=/), m[1].search(/\bsrcSet=/)];
    if (lazy < 0 || (src >= 0 && src < Math.max(lazy, srcSet)) || (srcSet >= 0 && srcSet < lazy)) errors.push(`<img> 沒有依序設定 loading="lazy"、srcSet、src：${path.relative(root, f)}　${m[0].replace(/\s+/g, ' ').slice(0, 80)}`);
  }
}

if (errors.length) { console.error(`物品圖檢查失敗 ${errors.length} 項：\n  ${errors.join('\n  ')}`); process.exit(1); }
console.log(`物品圖檢查通過（${paths.size} 張本站圖檔，無外部網站引用）`);
