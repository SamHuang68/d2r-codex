// 社群別名與物品名稱解析測試。以 esbuild 打包 src/utils/itemQueryNormalizer 後執行：node scripts/test_item_query_aliases.mjs
// 驗證：（a）社群別名的目標 id 都存在；（b）別名不得等於「另一件物品」的現行名稱或舊譯名（刻意覆蓋的列入允許清單並印出理由）；
// （c）每一件物品的正式名稱／英文名／舊譯名都解析回該物品或同名物品（防止「Windforce → 狂風」這類子字串劫持再發）；
// （d）正式名稱後面接說明文字（「 eth」「 無形」「 6os」）時，只能解析回該物品、同名物品或找不到，不得變成別件物品；
// （d2）正式名稱前面接說明詞（「無形 」「eth 」「6os 」等）時同上，且原有候選詞都保留在前面（其他搜尋頁的子字串篩選不會變少）；
// （e）本次修正與新增的別名、以及既有搜尋行為。
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'd2alias-')), 'aliases.mjs');
await build({
  stdin: { contents: "export { normalizeItemQuery, cleanSearchQuery, COMMUNITY_ALIASES } from './src/utils/itemQueryNormalizer'; export { RUNEWORDS_DATA } from './src/data/runewords'; export { UNIQUE_ITEMS_DATA } from './src/data/uniqueItems'; export { SET_ITEMS_DATA, ALL_SET_PIECES } from './src/data/setItems'; export { BASE_ITEMS_DATA } from './src/data/bases';", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', loader: { '.json': 'json' },
});
const { normalizeItemQuery, cleanSearchQuery, COMMUNITY_ALIASES, RUNEWORDS_DATA, UNIQUE_ITEMS_DATA, SET_ITEMS_DATA, ALL_SET_PIECES, BASE_ITEMS_DATA } = await import(pathToFileURL(out).href);

let pass = 0; const t = (name, fn) => { try { fn(); pass++; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n   ', e.message); process.exitCode = 1; } };
const rf = (q) => normalizeItemQuery(q)?.id ?? null;
const norm = (s) => s.toLowerCase().trim();

const CATEGORIES = { runeword: RUNEWORDS_DATA, unique: UNIQUE_ITEMS_DATA, setPiece: ALL_SET_PIECES, set: SET_ITEMS_DATA, base: BASE_ITEMS_DATA };
const ALL_ITEMS = Object.entries(CATEGORIES).flatMap(([cat, list]) => list.map((item) => ({ cat, item })));
const ALL_IDS = new Set(ALL_ITEMS.map(({ item }) => item.id));

// 名稱 → 擁有這個名稱的物品 id（同名物品，例如各元素的彩虹刻面，都算正確答案）
const NAME_FIELDS = ['name', 'nameEn', 'nameClassic'];
const idsByName = new Map();
for (const { item } of ALL_ITEMS) for (const f of NAME_FIELDS) {
  if (!item[f]) continue;
  const k = norm(item[f]);
  if (!idsByName.has(k)) idsByName.set(k, new Set());
  idsByName.get(k).add(item.id);
}

// 刻意的社群覆蓋：底材 Shako 的遊戲名就是「軍帽／Shako」，但玩家說軍帽、shako 幾乎都指暗金諧角之冠（Harlequin Crest）
const OVERRIDES = {
  '軍帽': ['harlequin_crest', '底材 Shako 的現行名稱為「軍帽」，玩家口語的「軍帽」指暗金 Harlequin Crest'],
  'shako': ['harlequin_crest', '底材英文名為 Shako，玩家口語的 shako 指暗金 Harlequin Crest'],
  '地獄火炬': ['hellfire_torch', '是咒符 Hellfire Torch 的現行名稱；套裝單件 Infernal Torch 的舊譯名也是「地獄火炬」，玩家說地獄火炬指的是咒符'],
};

console.log('【社群別名表】');
t('每個別名的目標 id 都存在於遊戲資料', () => {
  const missing = Object.entries(COMMUNITY_ALIASES).filter(([, id]) => !ALL_IDS.has(id));
  assert.deepEqual(missing, []);
});
t('別名不得等於另一件物品的現行名稱或舊譯名（允許清單除外）', () => {
  const official = new Map(); // 名稱（name／nameEn／nameClassic）→ id
  for (const { item } of ALL_ITEMS) for (const f of NAME_FIELDS) {
    const k = norm(item[f] ?? ''); if (!k) continue;
    if (!official.has(k)) official.set(k, new Set());
    official.get(k).add(item.id);
  }
  const bad = [];
  for (const [key, target] of Object.entries(COMMUNITY_ALIASES)) {
    const others = [...(official.get(norm(key)) ?? [])].filter((id) => id !== target);
    if (!others.length) continue;
    if (OVERRIDES[key]?.[0] === target) { console.log(`    允許：${key} → ${target}（${OVERRIDES[key][1]}）`); continue; }
    bad.push(`${key} → ${target}，但它也是 ${others.join('、')} 的名稱`);
  }
  assert.deepEqual(bad, []);
});
t('別名鍵都是小寫（查詢時會先轉小寫）', () => {
  assert.deepEqual(Object.keys(COMMUNITY_ALIASES).filter((k) => k !== k.toLowerCase()), []);
});

console.log('【正式名稱不被其他物品劫持】');
t('符文之語、暗金、套裝單件、套裝、底材的名稱／英文名／舊譯名都解析回自己或同名物品', () => {
  const wrong = [];
  let total = 0;
  for (const { cat, item } of ALL_ITEMS) {
    const names = new Set(NAME_FIELDS.map((f) => item[f]).filter(Boolean));
    for (const n of names) {
      total++;
      const got = rf(n);
      if (OVERRIDES[norm(n)]?.[0] === got) continue;
      if (got !== null && idsByName.get(norm(n))?.has(got)) continue;
      // 名稱內含「/」時會拆成多個候選（例如舊譯名「狂躁 / 催促」），解析回本物品也算對
      if (got === item.id) continue;
      wrong.push(`${cat}:${item.id} 「${n}」→ ${got}`);
    }
  }
  console.log(`    檢查 ${total} 個名稱，解析錯誤 ${wrong.length} 個`);
  assert.deepEqual(wrong.slice(0, 40), [], `共 ${wrong.length} 個`);
});

// 名稱後面接說明文字：結果只能是本物品、同名物品或 null
const SUFFIXES = [' eth', ' 無形', ' 6os'];
t(`正式名稱接說明文字（${SUFFIXES.map((x) => `「${x.trim()}」`).join('')}）不被別件物品劫持`, () => {
  const wrong = [];
  let total = 0, unresolved = 0;
  for (const { cat, item } of ALL_ITEMS) {
    const names = new Set(NAME_FIELDS.map((f) => item[f]).filter(Boolean));
    for (const n of names) for (const sfx of SUFFIXES) {
      total++;
      const got = rf(n + sfx);
      if (got === null) { unresolved++; continue; }
      if (got === item.id || idsByName.get(norm(n))?.has(got) || OVERRIDES[norm(n)]?.[0] === got) continue;
      wrong.push(`${cat}:${item.id} 「${n}${sfx}」→ ${got}`);
    }
  }
  console.log(`    檢查 ${total} 個查詢，被劫持 ${wrong.length} 個，找不到 ${unresolved} 個`);
  assert.deepEqual(wrong.slice(0, 40), [], `共 ${wrong.length} 個`);
});

// 名稱前面接說明詞：結果只能是本物品、同名物品或 null。
// 唯一例外是查詢開頭本身就是另一件物品的完整名稱（「ethereal Edge」就是暗金 Ethereal Edge），整句較長的候選優先，列出供檢視。
const PREFIXES = ['無形 ', 'eth ', 'ethereal ', 'sup ', '6os ', '4孔 ', 'eth 6os '];
const startsWithName = (q, id) => [...idsByName].some(([n, ids]) => ids.has(id) && (norm(q) === n || norm(q).startsWith(n + ' ')));
t(`正式名稱前接說明詞（${PREFIXES.map((x) => `「${x.trim()}」`).join('')}）不被別件物品劫持`, () => {
  const wrong = [], exempt = [];
  let total = 0, unresolved = 0;
  for (const { cat, item } of ALL_ITEMS) {
    const names = new Set(NAME_FIELDS.map((f) => item[f]).filter(Boolean));
    for (const n of names) for (const pfx of PREFIXES) {
      total++;
      const got = rf(pfx + n);
      if (got === null) { unresolved++; continue; }
      if (got === item.id || idsByName.get(norm(n))?.has(got) || OVERRIDES[norm(n)]?.[0] === got) continue;
      if (startsWithName(pfx + n, got)) { exempt.push(`「${pfx}${n}」→ ${got}`); continue; }
      wrong.push(`${cat}:${item.id} 「${pfx}${n}」→ ${got}`);
    }
  }
  console.log(`    檢查 ${total} 個查詢，被劫持 ${wrong.length} 個，找不到 ${unresolved} 個`);
  for (const e of exempt) console.log(`    允許：${e}（查詢開頭就是該物品的完整名稱）`);
  assert.deepEqual(wrong.slice(0, 40), [], `共 ${wrong.length} 個`);
});
t('前接說明詞時原有候選詞都保留在前面（其他搜尋頁篩選不變少），沒有說明詞時候選詞不變', () => {
  const dropTail = (q) => { const ws = q.replace(/\s+/g, ' ').trim().split(' '); return ws.map((_, i) => ws.slice(0, ws.length - i).join(' ')); };
  const bad = [];
  for (const { item } of ALL_ITEMS) for (const n of new Set(NAME_FIELDS.map((f) => item[f]).filter(Boolean))) {
    if (/[/(（【]| 或 /.test(n)) continue; // 斜線、括號、「或」走別的分支，不在這裡比對
    for (const q of [n, n + ' eth', ...PREFIXES.map((p) => p + n)]) {
      const old = [...new Set(dropTail(q))], got = cleanSearchQuery(q);
      if (JSON.stringify(got.slice(0, old.length)) !== JSON.stringify(old)) bad.push(`${q}：${JSON.stringify(got)}`);
      // 開頭不是說明詞的查詢不得多出候選（Ethereal Edge 的 Ethereal 本身是說明詞，會多出「Edge」，屬預期）
      if (!/^(eth|ethereal|無形|sup|6os|4孔) /i.test(q) && got.length !== old.length) bad.push(`${q} 多了候選：${JSON.stringify(got)}`);
    }
  }
  assert.deepEqual(bad.slice(0, 20), [], `共 ${bad.length} 個`);
});

// 底材名接符文之語名（「Monarch Spirit」、「統盾 精神」）：查的是符文之語，不得停在較短候選命中的底材。
// 唯一例外是整句忽略空白後就是另一件物品的名稱（「Blade Bone」＝暗金 Bladebone），列出供檢視。
const looseKey = (s) => s.toLowerCase().replace(/['’`]/g, '').replace(/[\s-]+/g, '');
const idsByLoose = new Map();
for (const [n, ids] of idsByName) idsByLoose.set(looseKey(n), new Set([...(idsByLoose.get(looseKey(n)) ?? []), ...ids]));
t('底材名＋符文之語名（中文、英文各自組合）解析到該符文之語', () => {
  const plain = (n) => n && !/[/(（【]| 或 /.test(n);
  const wrong = [], exempt = [];
  let total = 0;
  for (const b of BASE_ITEMS_DATA) for (const rw of RUNEWORDS_DATA) for (const f of ['name', 'nameEn']) {
    if (!plain(b[f]) || !plain(rw[f])) continue;
    const q = `${b[f]} ${rw[f]}`, got = rf(q);
    total++;
    if (got === rw.id) continue;
    if (idsByLoose.get(looseKey(q))?.has(got)) { exempt.push(`「${q}」→ ${got}`); continue; }
    wrong.push(`「${q}」→ ${got}（應為 ${rw.id}）`);
  }
  console.log(`    檢查 ${total} 個查詢，未解析到符文之語 ${wrong.length} 個`);
  for (const e of exempt) console.log(`    允許：${e}（整句忽略空白後就是該物品的名稱）`);
  assert.deepEqual(wrong.slice(0, 40), [], `共 ${wrong.length} 個`);
});
for (const [q, id] of [['Monarch Spirit', 'spirit'], ['Phase Blade Grief', 'grief'], ['Thresher Infinity', 'infinity'], ['Archon Plate Enigma', 'enigma'],
  ['Archon Plate Chains of Honor', 'chains_of_honor'], ['Giant Thresher eth Infinity', 'infinity'], ['Blade Fury', 'fury'], ['eth Monarch Spirit', 'spirit'],
  ['統盾 精神', 'spirit'], ['幻化之刃 悔恨', 'grief'], ['統治者大盾 精神', 'spirit'], ['無形 巨型斬鐮 無限', 'infinity']])
  t(`${q} → ${id}`, () => assert.equal(rf(q), id));

console.log('【斜線、「或」、括號的選項依序處理：前一個選項完整比對完，才輪到下一個】');
for (const [q, id] of [['Infinity thresher / 安頭', 'infinity'], ['Infinity thresher 或 安頭', 'infinity'], ['Spirit shield (Monarch)', 'spirit'],
  ['巨骷髏/安頭', 'giant_skull'], ['烏鴉之霜 (Raven Frost) 無法被凍結', 'raven_frost'], ['eth Windforce (WF)', 'windforce'], ['無形 死神喪鐘 (eth)', 'the_reapers_toll']])
  t(`${q} → ${id}`, () => assert.equal(rf(q), id));
t('選項展開後，原本的各段與括號內容仍在候選詞裡（其他搜尋頁篩選不變少）', () => {
  for (const [q, old] of [['Infinity thresher / 安頭', ['Infinity thresher', '安頭']], ['Infinity thresher 或 安頭', ['Infinity thresher', '安頭']],
    ['Spirit shield (Monarch)', ['Spirit shield', 'Monarch']], ['信心 (Faith GMB)', ['信心', 'Faith GMB', 'Faith']]]) {
    const got = cleanSearchQuery(q);
    assert.deepEqual(old.filter((c) => !got.includes(c)), [], q);
  }
});

console.log('【去掉的尾巴本身是一件物品的名稱時，不改成尾巴裡的符文之語】');
for (const [q, id] of [['喬丹之石 The Stone of Jordan', 'the_stone_of_jordan'], ['Ravenlore Sky Spirit', 'ravenlore'], ['Ethereal Edge Ethereal Edge', 'ethereal_edge'],
  ['無形 Ravenlore Sky Spirit / Ravenlore', 'ravenlore'], ['Ravenlore Sky Spirit eth', 'ravenlore']])
  t(`${q} → ${id}`, () => assert.equal(rf(q), id));

console.log('【長查詢的候選詞數量有上限】');
t('200 個詞的查詢、200 個說明詞接名稱，候選詞都不超過 325 個；13 個詞以內不受上限影響', () => {
  const unknown = Array.from({ length: 200 }, (_, i) => `zzword${i}`).join(' ');
  // 一個選項最多 (1 + 2 × 12) 個起點 × 每個起點 13 個候選 = 325；200 個互不相同的孔數說明詞接 20 個未知詞剛好到上限
  const worst = `${Array.from({ length: 200 }, (_, i) => `${i}os`).join(' ')} ${Array.from({ length: 20 }, (_, i) => `zz${i}`).join(' ')}`;
  assert.equal(cleanSearchQuery(worst).length, 325);
  for (const [q, id] of [[unknown, null], [`${'eth '.repeat(200)}Windforce`, 'windforce'], [`${'eth '.repeat(1000)}Windforce`, 'windforce'], [worst, null]]) {
    assert.ok(cleanSearchQuery(q).length <= 325, `${q.slice(0, 20)}…：${cleanSearchQuery(q).length}`);
    assert.equal(rf(q), id, q.slice(0, 20));
  }
  assert.equal(cleanSearchQuery(unknown.split(' ').slice(0, 13).join(' ')).length, 13);
  const q13 = 'eth ethereal 無形 sup superior 特等 特等的 6os 4孔 5os 3孔 2os Windforce';
  assert.equal(cleanSearchQuery(q13).length, 13 * 14 / 2);
  assert.equal(rf(q13), 'windforce');
});

console.log('【開頭說明詞不論多長都整串去掉，候選上限只套用在剩下的詞】');
for (const [q, id] of [[`${'eth '.repeat(13)}Windforce`, 'windforce'], [`${'eth '.repeat(12)}Windforce eth`, 'windforce'], [`${'eth '.repeat(200)}Windforce`, 'windforce'],
  [`${'eth '.repeat(13)}無形 死神喪鐘`, 'the_reapers_toll'], [`${'eth '.repeat(20)}Ethereal Edge`, 'ethereal_edge'], [`${'6os '.repeat(30)}Monarch Spirit`, 'spirit']])
  t(`${q.slice(0, 12)}…${q.slice(-16)} → ${id}`, () => assert.equal(rf(q), id));
t('長串說明詞後面的名稱仍在候選詞裡（其他搜尋頁篩選不變少）', () => {
  for (const [q, bare] of [[`${'6os '.repeat(13)}精神`, '精神'], [`${'6os '.repeat(13)}法力`, '法力'], [`${'eth '.repeat(200)}Windforce`, 'Windforce'], [`${'eth '.repeat(13)}無形 死神喪鐘`, '死神喪鐘']])
    assert.ok(cleanSearchQuery(q).includes(bare), `${q.slice(0, 12)}… 缺少 ${bare}`);
});
for (const [q, id] of [[`6os eth ${'6os '.repeat(20)}Windforce`, 'windforce'], [`無形 eth ${'無形 '.repeat(15)}死神喪鐘`, 'the_reapers_toll'], [`eth 6os ${'eth '.repeat(30)}精神`, 'spirit']])
  t(`${q.slice(0, 12)}…${q.slice(-12)} → ${id}`, () => assert.equal(rf(q), id));
t('開頭夾著別種說明詞的長串：單獨的說明詞候選仍在（其他搜尋頁用 eth、6os 篩選不變少）', () => {
  for (const [q, word] of [[`6os eth ${'6os '.repeat(20)}Windforce`, 'eth'], [`無形 eth ${'無形 '.repeat(15)}死神喪鐘`, 'eth'], [`eth 6os ${'eth '.repeat(30)}精神`, '6os']])
    assert.ok(cleanSearchQuery(q).includes(word), `${q.slice(0, 12)}… 缺少 ${word}`);
});

console.log('【物件原型屬性名不會被當成別名或名稱】');
t('__proto__、constructor 等查詢找不到', () => {
  for (const q of ['__proto__', 'constructor', 'prototype', 'toString', 'hasOwnProperty', 'valueOf', '__proto__ eth', 'eth constructor', 'Monarch constructor'])
    assert.equal(rf(q), q === 'Monarch constructor' ? 'monarch' : null, q);
});

console.log('【本次修正：原本會被子字串或錯誤別名劫持的名稱】');
const FIXED = [
  ['Windforce', 'windforce'], ['The Stone of Jordan', 'the_stone_of_jordan'], ["Death's Fathom", 'deaths_fathom'],
  ["Death's Web", 'deaths_web'], ["Nature's Peace", 'natures_peace'], ['大自然的和平', 'natures_peace'], ['Carrion Wind', 'carrion_wind'],
  ['Bone Shield', 'bone_shield'], ['骨盾', 'bone_shield'], ['基德的運氣', 'gheeds_fortune'], ['毀滅', 'destruction'],
  ["Templar's Might", 'templars_might'], ['聖堂騎士之力', 'templars_might'], ["Ancients' Pledge", 'ancients_pledge'],
  ["The Reaper's Toll", 'the_reapers_toll'], ['死神喪鐘', 'the_reapers_toll'], ['死神的喪鐘', 'the_reapers_toll'], ['毀滅投索', 'doomslinger'],
  ["Death's Web 無形", 'deaths_web'], ['Windforce 6os', 'windforce'],
  // 名稱後接說明文字：較短的候選詞不得先被別名或符文之語名稱搶走
  ["Gheed's Wager eth", 'gheeds_wager'], ['Griffon Headdress eth', 'griffon_headdress'], ['Torch of Iro eth', 'torch_of_iro'],
  ['大自然的和平 無形', 'natures_peace'], ['死神喪鐘 無形', 'the_reapers_toll'], ["Griswold's Edge eth", 'griswolds_edge'], ['Windforce eth', 'windforce'],
  // 說明詞放在名稱前面：去掉開頭的說明詞再比對，不得被整句裡的符文之語名稱搶走
  ['無形 死神喪鐘', 'the_reapers_toll'], ['eth Windforce', 'windforce'], ['eth 6os Windforce', 'windforce'], ["無形 Griswold's Edge", 'griswolds_edge'],
  ['6os 血紅新月', 'blood_crescent'], ['sup Spirit monarch', 'spirit'], ['eth Infinity giant thresher', 'infinity'], ['4孔 Monarch', 'monarch'],
  ['eth Ethereal Edge', 'ethereal_edge'], ['ethereal Edge', 'ethereal_edge'],
];
for (const [q, id] of FIXED) t(`${q} → ${id}`, () => assert.equal(rf(q), id));

console.log('【標點與空白差異】');
for (const [q, id] of [['Deaths Web', 'deaths_web'], ['Death web', 'deaths_web'], ["Ancient's Pledge", 'ancients_pledge'], ['Griffons Eye', 'griffons_eye'], ['Natures Peace', 'natures_peace']])
  t(`${q} → ${id}`, () => assert.equal(rf(q), id));

console.log('【新增社群別名】');
const ADDED = {
  coh: 'chains_of_honor', cta: 'call_to_arms', hoz: 'herald_of_zakarum', anni: 'annihilus', torch: 'hellfire_torch',
  griffon: 'griffons_eye', griffons: 'griffons_eye', occy: 'the_oculus', oculus: 'the_oculus', botd: 'breath_of_the_dying',
  mara: 'maras_kaleidoscope', maras: 'maras_kaleidoscope', "mara's": 'maras_kaleidoscope', arach: 'arachnid_mesh',
  travs: 'war_traveler', 'war trav': 'war_traveler', wt: 'war_traveler', gores: 'gore_rider', tgods: 'thundergods_vigor',
  tgod: 'thundergods_vigor', dracs: 'draculs_grasp', gface: 'guillaumes_face', loh: 'laying_of_hands', dweb: 'deaths_web',
  andy: 'andariels_visage', andys: 'andariels_visage', 'bk ring': 'bulkathos_wedding_band', bkwb: 'bulkathos_wedding_band',
  homu: 'homunculus', eni: 'enigma', deli: 'delirium', hoj: 'hand_of_justice', tstroke: 'thunderstroke',
  nw: 'nightwings_veil', df: 'deaths_fathom', dungos: 'verdungos_hearty_cord', strings: 'string_of_ears',
  reaper: 'the_reapers_toll', 'reapers toll': 'the_reapers_toll', wisp: 'wisp_projector', vmagi: 'skin_of_the_vipermagi',
  gheed: 'gheeds_fortune', "gheed's": 'gheeds_fortune', lw: 'last_wish', fort: 'fortitude',
  '破隱': 'deaths_web', '安臉': 'andariels_visage', '蟲殼': 'duriels_shell', '婚戒': 'bulkathos_wedding_band',
  '7+': 'tal_rashas_guardianship', glf: 'griffons_eye', '銳利斧': 'thresher',
};
for (const [q, id] of Object.entries(ADDED)) t(`${q} → ${id}`, () => { assert.equal(COMMUNITY_ALIASES[q], id, '別名表'); assert.equal(rf(q), id); });

console.log('【既有行為】');
t('帶說明文字、括號、【】的裝備名仍解析到烏鴉之霜', () => {
  for (const q of ['烏鴉之霜', 'Raven Frost', '烏鴉之霜 (Raven Frost)', '烏鴉之霜 (Raven Frost) 無法被凍結', '烏鴉之霜（Raven Frost）無法凍結', '烏鴉之霜 無法被凍結', '【烏鴉之霜】'])
    assert.equal(rf(q), 'raven_frost', q);
});
t('單獨輸入的英文簡稱仍解析到該物品', () => {
  for (const [q, id] of [['torch', 'hellfire_torch'], ['Torch sorc', 'hellfire_torch'], ['griffon', 'griffons_eye'], ['griffons', 'griffons_eye'], ['gheed', 'gheeds_fortune'], ["gheed's", 'gheeds_fortune']])
    assert.equal(rf(q), id, q);
});
t('單獨輸入說明詞時維持原本結果（找不到）', () => {
  for (const q of ['eth', 'Eth', '無形', 'ethereal', 'sup', 'superior', '6os', '4孔']) assert.equal(rf(q), null, q);
});
t('不收錄貶義的 homo 簡稱', () => {
  assert.equal(COMMUNITY_ALIASES.homo, undefined);
  assert.equal(rf('homo'), null);
});
t('斜線二選一、未知名稱、空字串', () => {
  assert.equal(rf('巨骷髏/安頭'), 'giant_skull');
  assert.equal(normalizeItemQuery('這不是任何物品的名字 (Not An Item)'), null);
  assert.equal(normalizeItemQuery(''), null);
});
for (const [q, id] of [['軍帽', 'harlequin_crest'], ['shako', 'harlequin_crest'], ['soj', 'the_stone_of_jordan'], ['謎團', 'enigma'], ['銳利之斧', 'thresher'],
  ['Infinity giant thresher', 'infinity'], ['Spirit monarch', 'spirit'], ['Enigma armor', 'enigma'], ['信心 (Faith GMB)', 'faith'], ['Faith GMB', 'faith'],
  ['戰爭召喚 (Call to Arms) +1 全部技能', 'call_to_arms'], ['精神 (Spirit) 符文之語', 'spirit'], ['剛毅甲', 'fortitude']])
  t(`${q} → ${id}`, () => assert.equal(rf(q), id));
t('回傳形狀與分頁不變', () => {
  assert.deepEqual(normalizeItemQuery('Windforce'), { id: 'windforce', type: 'unique', name: '風之力', nameEn: 'Windforce', targetTab: 'items' });
  assert.equal(normalizeItemQuery('謎團').targetTab, 'runewords');
  assert.equal(normalizeItemQuery('骨盾').targetTab, 'bases');
  assert.equal(normalizeItemQuery('塔格奧').targetTab, 'items');
});

console.log(`\n${pass} 項通過${process.exitCode ? '，有失敗' : ''}`);
