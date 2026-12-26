// 產生 src/data/catalogImageMap.json：模擬器目錄與百科資料頁用的物品圖對照，只指向本站 public/images/items/ 的圖。
// 來源只有遊戲資料表（src/data/game）與本站既有的圖檔，不連網、不引用外部網站的圖。
//
// 對應規則（依序）：
//   暗金／套裝：英文名正規化（只留小寫英數）後，比對 uniques/ 或 sets/ 的檔名（暗金另查 bases/ 裡以暗金命名的圖，
//     但名稱與任何底材同名時不採用）；找不到就用底材的圖
//   底材（含符文之語用的底材）：英文名正規化後比對 bases/；找不到時改用同系列一般（normal）等級底材的圖；
//     再找不到就用 BASE_ALIAS 的手動對照（戒指、護身符、咒符、珠寶等非裝備名稱的檔名）
//   以上都沒有：null，呼叫端顯示文字佔位，不再猜圖
//
// 用法：node scripts/image-assets/build_catalog_image_map.mjs [--check]
//   --check：只比對輸出是否與現有檔案一致（CI 用），不寫檔
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const bases = readJson('src/data/game/bases.json');
const uniques = readJson('src/data/game/uniques.json');
const setItems = readJson('src/data/game/setItems.json');

const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const dirIndex = (dir) => {
  const out = new Map();
  for (const f of fs.readdirSync(path.join(root, 'public/images/items', dir)).sort()) {
    const key = norm(f.replace(/\.[a-z]+$/i, ''));
    if (!out.has(key)) out.set(key, `images/items/${dir}/${f}`);
  }
  return out;
};
const UNIQUE_IMG = dirIndex('uniques');
const SET_IMG = dirIndex('sets');
const BASE_IMG = dirIndex('bases');

/** 檔名不是底材英文名的圖（舊名或簡稱的一般底材、飾品、咒符、珠寶）；精英／擴充等級會經 normcode 沿用 */
const BASE_ALIAS = {
  qui: 'images/items/bases/quilted.gif',
  lea: 'images/items/bases/leather.gif',
  hla: 'images/items/bases/hardleather.gif',
  ful: 'images/items/bases/fullplate.gif',
  lbt: 'images/items/bases/leatherboots.gif',
  tbt: 'images/items/bases/lightplateboots.gif',
  hbt: 'images/items/bases/plateboots.gif',
  hbl: 'images/items/bases/girdle.gif',
  ba4: 'images/items/bases/assaulthelm.gif',
  rin: 'images/items/bases/ring1.gif',
  amu: 'images/items/bases/amu1.gif',
  cm1: 'images/items/charms/small_charm.gif',
  cm2: 'images/items/charms/large_charm.gif',
  cm3: 'images/items/charms/grand_charm.gif',
  jew: 'images/items/jewels/lightning.gif',
  cs2: 'images/items/charms/grand_charm.gif',
  ob5: 'images/items/bases/dragonstone.gif',
};

/** 英文名撞到別件底材檔名的底材：惡魔頭骨面具（usk，Demonhead）不是死靈的惡魔頭顱（Demon Head） */
const BASE_FIX = { usk: 'images/items/bases/mask.gif' };

const byCode = new Map(bases.map((b) => [b.code, b]));
const nameKeys = (r) => [...new Set([norm(r.nameEnUS), norm(r.nameEn)])].filter(Boolean);
const BASE_NAMES = new Set(bases.flatMap(nameKeys));
const baseImage = (code) => {
  if (BASE_FIX[code]) return BASE_FIX[code];
  const b = byCode.get(code);
  if (!b) return BASE_ALIAS[code] ?? null;
  for (const k of nameKeys(b)) if (BASE_IMG.has(k)) return BASE_IMG.get(k);
  const normal = b.normcode && b.normcode !== code ? byCode.get(b.normcode) : undefined;
  if (normal) for (const k of nameKeys(normal)) if (BASE_IMG.has(k)) return BASE_IMG.get(k);
  return BASE_ALIAS[code] ?? BASE_ALIAS[b.normcode] ?? null;
};
const own = (index, r) => {
  for (const k of nameKeys(r)) if (index.has(k)) return index.get(k);
  return undefined;
};

const prev = readJson('src/data/catalogImageMap.json');
const byId = {};
for (const key of Object.keys(prev.byId)) {
  const [kind, id] = key.split(':');
  const r = kind === 'unique' ? uniques.find((x) => x.id === id) : setItems.find((x) => x.id === id);
  if (!r) throw new Error(`遊戲資料找不到 ${key}`);
  const named = kind === 'unique'
    ? own(UNIQUE_IMG, r) ?? (nameKeys(r).some((k) => BASE_NAMES.has(k)) ? undefined : own(BASE_IMG, r))
    : own(SET_IMG, r);
  byId[key] = named ?? baseImage(r.code);
}
const byBaseCode = {};
for (const code of Object.keys(prev.byBaseCode)) byBaseCode[code] = baseImage(code);

const out = JSON.stringify({ byId, byBaseCode });
const outPath = path.join(root, 'src/data/catalogImageMap.json');
const count = (o) => { const v = Object.values(o); return `${v.filter(Boolean).length}/${v.length}`; };
if (process.argv.includes('--check')) {
  if (fs.readFileSync(outPath, 'utf8').trim() !== out) { console.error('catalogImageMap.json 與產生結果不一致，請重新執行本腳本'); process.exit(1); }
  console.log(`catalogImageMap.json 一致（byId ${count(byId)}、byBaseCode ${count(byBaseCode)} 有圖）`);
} else {
  fs.writeFileSync(outPath, out);
  console.log(`寫入 ${path.relative(root, outPath)}：byId ${count(byId)}、byBaseCode ${count(byBaseCode)} 有圖`);
}
