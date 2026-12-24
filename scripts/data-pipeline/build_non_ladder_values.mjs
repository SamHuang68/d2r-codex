// 產生「線上非天梯」用的舊數值：比對兩個版本的產出，只留下數值不同的物品與不同的欄位。
// 起因：3.4 的物品改動只適用於《術士軍臨》的線上天梯與離線模式，線上非天梯沿用舊值，所以網站要有兩套數值（切換見 src/data/valueSet.ts）。
// 用法：node scripts/data-pipeline/build_non_ladder_values.mjs <舊版產出資料夾> [新版產出資料夾，預設 src/data/game]
//   兩個資料夾都是 build_game_data.mjs 的輸出；結果寫到新版資料夾的 nonLadder.json
import fs from 'node:fs';
import path from 'node:path';

const [oldDir, newDir = 'src/data/game'] = process.argv.slice(2);
if (!oldDir) { console.error('用法：build_non_ladder_values.mjs <舊版產出資料夾> [新版產出資料夾]'); process.exit(1); }
const read = (dir, name) => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
const KINDS = ['uniques', 'runewords', 'sets', 'setItems'];
/** 天梯季數欄只記錄這一列的適用季數，不是玩家看得到的數值 */
const IGNORE = new Set(['ladderFirst', 'ladderLast']);

const out = { gameVersion: read(oldDir, 'meta.json').gameVersion };
for (const kind of KINDS) {
  const before = new Map(read(oldDir, `${kind}.json`).map((r) => [r.id, r]));
  const after = read(newDir, `${kind}.json`);
  if (before.size !== after.length || after.some((r) => !before.has(r.id))) throw new Error(`${kind}：兩版的項目不一致，要先決定新增或移除的項目在非天梯怎麼呈現`);
  out[kind] = {};
  for (const r of after) {
    const o = before.get(r.id);
    const keys = [...new Set([...Object.keys(o), ...Object.keys(r)])].filter((k) => !IGNORE.has(k) && JSON.stringify(o[k]) !== JSON.stringify(r[k]));
    if (!keys.length) continue;
    const gone = keys.filter((k) => o[k] === undefined);
    if (gone.length) throw new Error(`${kind} ${r.id}：舊版沒有欄位 ${gone.join('、')}，無法用覆寫的方式還原`);
    out[kind][r.id] = Object.fromEntries(keys.map((k) => [k, o[k]]));
  }
}
// 其他資料表不分兩套；兩版不同就提醒，由人判斷
const others = fs.readdirSync(newDir).filter((f) => f.endsWith('.json') && !['meta.json', 'nonLadder.json', ...KINDS.map((k) => `${k}.json`)].includes(f));
for (const f of others) if (fs.existsSync(path.join(oldDir, f)) && fs.readFileSync(path.join(oldDir, f), 'utf8') !== fs.readFileSync(path.join(newDir, f), 'utf8')) console.warn(`注意：${f} 兩版不同，但這份舊值檔不包含它`);

fs.writeFileSync(path.join(newDir, 'nonLadder.json'), JSON.stringify(out));
console.log(`nonLadder.json（舊值版本 ${out.gameVersion}）：`, Object.fromEntries(KINDS.map((k) => [k, Object.keys(out[k]).length])));
