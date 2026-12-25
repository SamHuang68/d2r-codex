// 掉落表（drops.json）：treasureclassex.txt、itemratio.txt、superuniques.txt 與 monstats.txt 的掉落欄位，供 src/engine/drops.ts 計算機率。
// 邪惡威脅區域（資料表稱 Desecrated）只收地獄難度：勇士與精英的專用表只有地獄有，等級上下限也只有地獄和公開資料完全對得上。先驅怪沒有收。
// 計算不需要分辨的東西（金幣、藥水、寶石、鑰匙、消耗品等）合併成一個 '-'：它們仍然占一次掉落，只是不查它們的機率。

/** 有名字的精英出沒的場景（areas.json／levels.txt 的編號）。資料表沒有這個欄位（位置寫在地圖檔裡），所以人工對照。
 *  null＝資料表有但遊戲裡沒有放出來的。不收：古代野蠻人（不掉東西）、烏柏與宏偉山巔的首領（固定掉落，不是一般打寶）。 */
const SUPER_AREA = {
  Bishibosh: 3, Bonebreak: 18, Coldcrow: 9, Rakanishu: 4, 'Treehead WoodFist': 5, Griswold: 38, 'The Countess': 25, 'Pitspawn Fouldog': 30, 'Flamespike the Crawler': null, Boneash: 33,
  Radament: 49, 'Bloodwitch the Wild': 60, Fangskin: 61, Beetleburst: 43, Leatherarm: 59, 'Coldworm the Burrower': 64, 'Fire Eye': 54, 'Dark Elder': 44, 'The Summoner': 74, 'Ancient Kaa the Soulless': 66, 'The Smith': 28,
  'Web Mage the Burning': 85, 'Witch Doctor Endugu': 91, Stormtree: 79, 'Sarina the Battlemaid': 94, 'Icehawk Riftwing': 92,
  'Ismail Vilehand': 83, 'Geleb Flamefinger': 83, 'Bremm Sparkfist': 102, 'Toorc Icefist': 83, 'Wyand Voidfinger': 102, 'Maffer Dragonhand': 102,
  'Winged Death': null, 'The Tormentor': null, Taintbreeder: null, 'Riftwraith the Cannibal': null, 'Infector of Souls': 108, 'Lord De Seis': 108, 'Grand Vizier of Chaos': 108, 'The Cow King': 39, Corpsefire: 8, 'The Feature Creep': 107,
  'Siege Boss': 110, 'Axe Dweller': null, 'Bonesaw Breaker': 115, 'Dac Farren': 110, 'Megaflow Rectifier': 111, 'Eyeback Unleashed': 111, 'Threash Socket': 112, Pindleskin: 121, 'Snapchip Shatter': 119, 'Anodized Elite': null, 'Vinvear Molech': null,
  'Sharp Tooth Sayer': 111, 'Magma Torquer': null, 'Blaze Ripper': null, Frozenstein: 114, 'Nihlathak Boss': 124,
  'Baal Subject 1': 131, 'Baal Subject 2': 131, 'Baal Subject 3': 131, 'Baal Subject 4': 131, 'Baal Subject 5': 131,
};
/** 固定等級的首領（monstats 的 boss）：出沒場景 */
const BOSS_AREA = { bloodraven: 17, andariel: 37, duriel: 73, mephisto: 102, izual: 105, diablo: 108, baalcrab: 132 };
/** 魔母巢穴、遺忘沙漠、苦痛熔爐：只有地獄難度能用鑰匙開門進去，普通與惡夢雖然也有怪物清單 */
export const KEY_AREAS = [133, 134, 135];
/** 沃特之廳：隨機精英的上限是空的，但地圖檔（ds1）放了四組勇士（place_champion） */
const PLACED_ELITES = 124;

export function buildDrops({ tsv, num, bases, monStrings, levelStrings, monsterAreas, terrorZones }) {
  const tcRows = tsv('treasureclassex.txt').filter((r) => r['Treasure Class']);
  const byName = new Map(tcRows.map((r) => [r['Treasure Class'], r]));
  const groups = new Map();
  for (const r of tcRows) if (r.group && r.level !== undefined) (groups.get(r.group) ?? groups.set(r.group, []).get(r.group)).push(r);
  const itemtypes = new Map(tsv('itemtypes.txt').filter((r) => r.Code).map((r) => [r.Code, r]));

  // 自動分組：weap3＝等級 1~3 的武器、armo87＝等級 85~87 的防具…，權重是物品類型的 Rarity
  // 投擲藥水（tpot）算武器，但遊戲建立分組時會跳過它們（D2MOO 的 DATATBLS_CreateItemTypeTreasureClasses）；公開的掉落計算器有算進去，兩邊會差一成左右
  const equips = bases.filter((b) => b.kind !== 'misc' && b.spawnable && b.level > 0 && !b.ancestors.includes('tpot'));
  const auto = {}; const baseInfo = {};
  const ratioIdx = (b) => (b.tier === 'exceptional' || b.tier === 'elite' ? 1 : 0) + (b.class ? 2 : 0);
  const noteBase = (b) => { baseInfo[b.code] = [b.level, ratioIdx(b)]; };
  const autoGroup = (code) => {
    const m = /^(weap|armo|bow|mele)(\d+)$/.exec(code); if (!m) return false;
    auto[code] ??= equips.filter((b) => b.ancestors.includes(m[1]) && b.level > m[2] - 3 && b.level <= +m[2]).map((b) => { noteBase(b); return [b.code, num(itemtypes.get(b.type).Rarity)]; });
    return true;
  };
  const JEWELRY = new Set(['rin', 'amu', 'jew', 'cm1', 'cm2', 'cm3']);

  const index = new Map(); const tc = [];
  const use = (name) => {
    const row = byName.get(name); if (!row) throw new Error(`掉落表找不到 ${name}`);
    // 有分組的掉落表會依怪物等級升級，同組的都要收
    for (const r of row.group && row.level !== undefined ? groups.get(row.group) : [row]) add(r);
    return add(row);
  };
  /** 有條件的掉落表（都是地獄的消耗品與世界之石碎片）：'+'＝只在邪惡威脅區域掉、'_'＝只在區域外掉；undefined＝沒有條件 */
  const conditional = (r) => {
    const c = r.ConditionCalc; if (!c) return undefined;
    if (!/cond\('Desecrated'\)/.test(c)) throw new Error(`${r['Treasure Class']} 有沒看過的條件 ${c}`);
    const misc = (x) => (num(x.Picks) ?? 1) === 1 && !num(x.NoDrop) && [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((k) => { const it = x[`Item${k}`]; return !it || !num(x[`Prob${k}`]) || (byName.has(it) ? misc(byName.get(it)) : !autoGroup(it) && !JEWELRY.has(it) && !/^r\d\d$/.test(it)); });
    if (!misc(r)) throw new Error(`${r['Treasure Class']} 是有條件的掉落表，但不只是消耗品，要改成完整處理`);
    return /==0/.test(c) ? '_' : '+';
  };
  const add = (r) => {
    const name = r['Treasure Class'];
    if (index.has(name)) return index.get(name);
    const i = tc.length; index.set(name, i); tc.push(null);
    const items = [];
    for (let k = 1; k <= 10; k++) {
      const it = r[`Item${k}`]; const p = num(r[`Prob${k}`]); if (!it || !p) continue;
      const child = byName.get(it);
      if (child) items.push(conditional(child) ?? add(child), p);
      else if (autoGroup(it) || JEWELRY.has(it) || /^r\d\d$/.test(it)) items.push(it, p);
      else items.push('-', p);
    }
    // 同一張表裡的 '-' 合併（picks 是負數時順序有意義，不合併）
    const picks = num(r.Picks) ?? 1;
    const merged = [];
    for (let k = 0; k < items.length; k += 2) { const at = picks > 0 && items[k] === '-' ? merged.indexOf('-') : -1; if (at >= 0) merged[at + 1] += items[k + 1]; else merged.push(items[k], items[k + 1]); }
    tc[i] = [r.group && r.level !== undefined ? num(r.group) : 0, num(r.level) ?? 0, picks, num(r.Unique) ?? 0, num(r.Set) ?? 0, num(r.NoDrop) ?? 0, merged];
    return i;
  };
  for (const c of JEWELRY) noteBase(bases.find((b) => b.code === c));

  /** 邪惡威脅區域用的掉落表。大多只是把原本那張包一層、分組與等級也相同，結果和原本一樣，傳回 undefined；首領與少數精英另有內容，傳回編號 */
  const terrorTc = (name, base) => {
    if (!name) return undefined;
    const row = byName.get(name); const from = byName.get(base);
    const sole = (r) => (num(r.Picks) < 0 && !r.Item2 && r.Prob1 === '1' ? byName.get(r.Item1) : undefined);
    const steps = (r) => (r.group ? groups.get(r.group).filter((x) => num(x.level) >= num(r.level)) : [r]);
    const same = sole(row) === from && steps(row).map((r) => sole(r)?.['Treasure Class']).join() === steps(from).map((r) => r['Treasure Class']).join();
    return same ? undefined : use(name);
  };

  // --- 來源 ---
  const ms = new Map(tsv('monstats.txt').map((r) => [r.Id, r]));
  const three = (r, k) => [r[k], r[`${k}(N)`], r[`${k}(H)`]].map((v) => (v ? use(v) : null));
  const lvl3 = (r) => [r.Level, r['Level(N)'], r['Level(H)']].map(num);
  const areaRows = new Map(tsv('levels.txt').map((r) => [num(r.Id), r]));
  const named = [];
  for (const [id, area] of Object.entries(BOSS_AREA)) {
    const r = ms.get(id); const quest = three(r, 'TreasureClassQuest'); const std = three(r, 'TreasureClass');
    named.push({ id, name: monStrings.get(r.NameStr)?.zhTW, nameEn: monStrings.get(r.NameStr)?.enUS, area, lvl: lvl3(r), tc: std, quest: quest.some((q, i) => q !== null && q !== std[i]) ? quest : undefined, tz: terrorTc(r['TreasureClassDesecrated(H)'], r['TreasureClass(H)']) });
  }
  for (const r of tsv('superuniques.txt').filter((x) => x.Class)) {
    if (!r.TC) continue;
    if (!(r.Superunique in SUPER_AREA)) throw new Error(`superuniques.txt 有新的精英 ${r.Superunique}，請補上出沒場景`);
    const area = SUPER_AREA[r.Superunique]; if (area === null) continue;
    const m = ms.get(r.Class); const a = areaRows.get(area);
    // 惡夢與地獄用場景等級，monstats 標成 boss 的用自己的等級；有名字的精英再加 3。
    // 召喚者例外：地圖上放的是一般怪物 summoner（monpreset.txt），沒有精英的等級加成
    const bonus = r.Superunique === 'The Summoner' ? 0 : 3;
    const lvl = (m.boss === '1' ? lvl3(m) : [m.Level, a['MonLvlEx(N)'], a['MonLvlEx(H)']].map(num)).map((v) => v + bonus);
    // 尼拉塞克在怪物字串表裡沒有名字
    const str = monStrings.get(r.Name) ?? (r.Superunique === 'Nihlathak Boss' ? { zhTW: '尼拉塞克', enUS: 'Nihlathak' } : {});
    named.push({ id: `su${r.hcIdx}`, name: str.zhTW, nameEn: str.enUS, area, lvl, tc: [r.TC, r['TC(N)'], r['TC(H)']].map((v) => use(v)), tz: terrorTc(r['TC(H) Desecrated'], r['TC(H)']) });
  }
  // --- 勇士與精英的例外：場景清單（areas.json）之外的規則，每個難度各一份 ---
  const noElite = [[], [], []]; const normalElite = {};
  for (const a of monsterAreas) {
    const r = areaRows.get(a.id);
    ['', '(N)', '(H)'].forEach((d, k) => {
      const dense = num(r[`MonDen${d}`]) > 0;
      // 勇士與精英只在隨機生怪時出現，數量上限是 MonUMax；密度 0 的場景只有地圖上放好的怪
      if (a.mon[k].length && a.id !== PLACED_ELITES && !(dense && num(r[`MonUMax${d}`]) > 0 && (k || a.elite.length))) noElite[k].push(a.id);
    });
    // 普通難度的勇士與精英另有一份清單（umon）；惡夢與地獄和一般怪同一份
    if (a.elite.join() !== a.mon[0].join() && !noElite[0].includes(a.id)) normalElite[a.id] = a.elite;
  }
  // --- 隨便一隻精英是哪一種怪：[普通, 惡夢與地獄]，順序同 normalElite 或 areas.json 的清單；每種機會相同的不寫 ---
  // 普通難度直接從 umon 均勻抽一格。惡夢與地獄每一場先從 nmon 均勻抽 NumMon 格（不放回；rangedspawn＝第一種一定是遠程怪），
  // 生怪時再從抽中的幾種依 Rarity 加權。清單裡重複的格子各算一格（對照公開的 1.10 版遊戲邏輯重建 D2MOO）
  const eliteShare = [{}, {}];
  for (const a of monsterAreas) {
    const r = areaRows.get(a.id);
    const pool = (pre) => Array.from({ length: 25 }, (_, i) => r[`${pre}${i + 1}`]).filter(Boolean);
    const add = (k, list, shares) => {
      if (Object.keys(shares).some((id) => !list.includes(id))) throw new Error(`${r.LevelName} 的精英清單和怪物清單不一致`);
      const w = list.map((id) => Number((shares[id] ?? 0).toFixed(4)));
      if (w.some((x) => Math.abs(x - 1 / list.length) > 1e-4)) eliteShare[k][a.id] = w;
    };
    if (a.elite.length && !noElite[0].includes(a.id)) { const p = {}; const all = pool('umon'); for (const id of all) p[id] = (p[id] ?? 0) + 1 / all.length; add(0, a.elite, p); }
    if (noElite[2].includes(a.id)) continue;
    const p = {}; const all = pool('nmon'); const n = Math.min(num(r.NumMon), all.length);
    const pickTypes = (left, chosen, chance) => {
      if (chosen.length === n) { const sum = chosen.reduce((x, id) => x + num(ms.get(id).Rarity), 0); for (const id of chosen) p[id] = (p[id] ?? 0) + (chance * num(ms.get(id).Rarity)) / sum; return; }
      const ranged = !chosen.length && r.rangedspawn === '1' ? left.filter((id) => ms.get(id).rangedtype === '1') : [];
      const from = ranged.length ? ranged : left;
      for (const id of from) { const rest = [...left]; rest.splice(rest.indexOf(id), 1); pickTypes(rest, [...chosen, id], chance / from.length); }
    };
    pickTypes(all, [], 1); add(1, a.mon[2], p);
  }
  const monsters = {};
  for (const id of new Set([...monsterAreas.flatMap((a) => a.mon.flat()), ...Object.values(normalElite).flat()])) {
    const r = ms.get(id); if (!r.TreasureClass) continue;
    monsters[id] = [three(r, 'TreasureClass'), three(r, 'TreasureClassChamp'), three(r, 'TreasureClassUnique')];
    for (const k of ['', 'Champ', 'Unique']) if (terrorTc(r[`TreasureClassDesecrated${k}(H)`], r[`TreasureClass${k}(H)`]) !== undefined) throw new Error(`${id} 在邪惡威脅區域有自己的掉落表，目前只有首領與有名字的精英支援`);
  }
  // 沒列在場景清單（areas.json，只收有隨機怪物的場景）裡的地點：中文名、英文名、第幾章
  const extraAreas = {};
  for (const n of named) if (!monsterAreas.some((a) => a.id === n.area)) { const r = areaRows.get(n.area); const k = r.LevelName; extraAreas[n.area] = [levelStrings.get(k)?.zhTW, levelStrings.get(k)?.enUS, num(r.Act) + 1]; }

  // --- 品質與挑選 ---
  const ratioRows = tsv('itemratio.txt').filter((r) => r.Version === '1');
  const ratio = (k) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, c]) => { const r = ratioRows.find((x) => x.Uber === String(u) && x['Class Specific'] === String(c)); return [num(r[k]), num(r[`${k}Divisor`]), num(r[`${k}Min`])]; });
  const pick = (file, codeCol) => {
    const out = {};
    for (const r of tsv(file)) if (r[codeCol] && r.spawnable === '1' && r.rarity) (out[r[codeCol]] ??= []).push([num(r['*ID']), num(r.lvl) ?? 0, num(r.rarity), ...(/hell/.test(r.DropConditionCalc ?? '') ? [1] : [])]);
    return out;
  };
  return { ratio: { unique: ratio('Unique'), set: ratio('Set') }, tc, auto, base: baseInfo, uniques: pick('uniqueitems.txt', 'code'), sets: pick('setitems.txt', 'item'), named, monsters, noElite, normalElite, eliteShare, keyAreas: KEY_AREAS, extraAreas, terrorZones };
}
