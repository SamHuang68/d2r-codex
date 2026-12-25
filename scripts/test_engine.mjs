// S2 計算引擎測試。以 esbuild 打包 src/engine 後執行：node scripts/test_engine.mjs
// 說明：本測試驗證（a）引擎與遊戲資料表一致、（b）公式實作與研究所引公式一致、（c）資料完整性（不得無聲丟棄屬性）。
// 它不能證明數值與遊戲內相同；對遊戲實測值的比對見 scripts/golden/ （待補，需遊戲內截圖）。
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'd2eng-')), 'engine.mjs');
await build({
  stdin: { contents: "export { VALUE_SET } from './src/data/valueSet'; export * from './src/engine/index'; export * from './src/engine/data'; export * from './src/engine/catalog'; export * from './src/engine/describe'; export * from './src/engine/build'; export * from './src/engine/modifiers'; export * from './src/engine/alloc'; export * from './src/data/presetResolver'; export * from './src/data/simulatorPresets'; export * from './src/engine/skills'; export * from './src/engine/calc'; export * from './src/engine/buffs'; export * from './src/engine/skillPlan'; export { itemOwnStats, expandItem } from './src/engine/character'; export * from './src/engine/armorBase'; export * from './src/engine/magicFind'; export * from './src/engine/survival'; export * from './src/engine/breakpoints'; export * from './src/engine/attackSpeed'; export * from './src/engine/attackSpeedSkills'; export * from './src/engine/leveling'; export * from './src/data/codex/farming'; export * from './src/data/codex/uniqueUpgrades'; export { AREA_LEVELS_DATA } from './src/data/areaLevels'; export * from './src/engine/customItem'; export { itemSkillSeconds } from './src/engine/describe'; export * from './src/components/simulator/v2/equipRules'; export * from './src/components/simulator/v2/engineItems'; export * from './src/data/profileStore'; export * from './src/data/presetState'; export { UNIQUE_ITEMS_DATA } from './src/data/uniqueItems'; export { SET_ITEMS_DATA, ALL_SET_PIECES } from './src/data/setItems'; export { RUNEWORDS_DATA } from './src/data/runewords'; export { BASE_ITEMS_DATA } from './src/data/bases'; export { RUNES_DATA } from './src/data/runes'; export { SKILLS_DATA } from './src/data/skills'; export { SYNERGY_RELATIONS, calculateSkillSynergies } from './src/data/skills/synergies'; export { SKILL_GRID_LAYOUT } from './src/data/skills/layout'; export { overlay as CODEX_OVERLAY } from './src/data/codex/common'; export { normalizeItemQuery } from './src/utils/itemQueryNormalizer'; export { headerLines } from './src/data/codex/itemLines'; export { buildGearTiles, buildSkillSummary } from './src/data/codex/portalTiles'; export * from './src/engine/skillEffects'; export * from './src/engine/mercenary'; export * from './src/engine/summons'; export * from './src/data/codex/monsters'; export * from './src/data/codex/magicAffixes'; export * from './src/data/codex/customItemCheck'; export * from './src/data/codex/shrines'; export * from './src/data/codex/experience'; export { MERCENARIES_DATA } from './src/data/mercenaries'; export { TIER_LABEL, TIER_META } from './src/utils/equipTaxonomy'; export { TIER_QUALITY_ZH } from './src/data/codex/common'; export { searchCodex } from './src/utils/searchCodex'; export { searchOmni } from './src/utils/search'; export { LEGACY_TERM_ALIASES, OLD_TRANSLATION_ALIASES, expandLegacyQuery } from './src/utils/termAliases'; export { actZh } from './src/utils/actLabel'; export { AMBIENT_THEMES, noteFreq, themeOfAct } from './src/utils/ambientThemes'; export { GAME_ICON_SHAPES } from './src/components/common/gameIconPaths'; export { CUBE_RECIPES_DATA } from './src/data/cubeRecipes'; export { GEMS_DATA as PROPS_GEMS_DATA, UBER_KEYS_ORGANS_DATA } from './src/data/props'; export * from './src/utils/propertyFilter'; export { isPieceSetBonus } from './src/utils/setBonusLine'; export { patchRows, countByLeaf, PATCH_TREE_DEFS } from './src/utils/patchTree'; export { PATCH_NOTES, NON_LADDER_NOW } from './src/data/patchNotes'; export { U_ENTRIES } from './src/utils/itemIndex'; export { buildTree } from './src/utils/equipTaxonomy'; export * from './src/data/mercenaryMatrix'; export * from './src/utils/mercPresetBridge'; export * from './src/data/mercAdvisor'; export { createDropCalculator, createListCalculator, dropSources, rankSources } from './src/engine/drops'; export * from './src/data/codex/runeFarming'; export { AREAS, monsterById } from './src/data/codex/monsters';", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error', loader: { '.json': 'json' },
});
const E = await import(pathToFileURL(out).href);
const { computeCharacter, resolveModifier, gameData, itemFromUnique, itemFromRuneword } = E;
const Cat = await import(pathToFileURL(out).href);
const rd = (n) => JSON.parse(fs.readFileSync(`src/data/game/${n}.json`, 'utf8'));

let pass = 0; const t = (name, fn) => { try { fn(); pass++; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, '\n   ', e.message); process.exitCode = 1; } };
const none = { str: 0, dex: 0, vit: 0, ene: 0 };
const bare = (className, level = 1, allocated = none, items = [], extra = {}) => computeCharacter(gameData, { className, level, allocated, items, ...extra });

console.log('【起始數值：與公開的 7 職業起始值（Gamer Guides）一致】');
const START = { Amazon: [50, 15, 84], Assassin: [50, 25, 95], Barbarian: [55, 10, 91], Druid: [55, 20, 84], Necromancer: [45, 25, 79], Paladin: [55, 15, 89], Sorceress: [40, 35, 74] };
for (const [cls, [life, mana, sta]] of Object.entries(START)) {
  t(`${cls} Lv1 生命${life} 法力${mana} 耐力${sta}`, () => {
    const r = bare(cls);
    assert.equal(r.life, life); assert.equal(r.mana, mana);
    // 野蠻人起始耐力：遊戲資料表為 92，公開指南為 91（資料表為準，差異已記錄於報告）
    assert.equal(r.stamina, cls === 'Barbarian' ? 92 : sta);
  });
}
t('Warlock Lv1：生命 55（hpadd30+體力25）、法力 20、耐力 86（由 charstats 推導，與 7 職業同一規則）', () => {
  const r = bare('Warlock'); assert.deepEqual([r.life, r.mana, r.stamina], [55, 20, 86]);
});

console.log('【成長：每級／每點】');
t('Sorceress Lv90、加 100 體力：生命＝40＋89×1＋100×2', () => {
  assert.equal(bare('Sorceress', 90, { ...none, vit: 100 }).life, 40 + 89 + 200);
});
t('Warlock Lv66、體力 180（加 155）、精力 30（加 10）：生命 650、法力 137（無裝備）', () => {
  const r = bare('Warlock', 66, { str: 0, dex: 0, vit: 155, ene: 10 });
  assert.equal(r.life, 55 + 65 * 2 + 155 * 3); assert.equal(r.mana, Math.floor(20 + 65 * 1.5 + 10 * 2));
});

console.log('【生命公式順序：(基礎＋固定)×(1+IML)＋依等級＋軟體力】');
t('固定+100 生命、+20% 最大生命、+依等級生命(12→1.5/級)、+10 體力（軟）', () => {
  const items = [{ slot: 'x', baseCode: 'cm1', mods: [{ code: 'hp', min: 100, max: 100 }, { code: 'hp%', min: 20, max: 20 }, { code: 'hp/lvl', par: 12 }, { code: 'vit', min: 10, max: 10 }] }];
  const base = 40 + 89 * 1 + 50 * 2; // Sorc Lv90、硬點體力 +50
  const exp = Math.floor((base + 100) * 1.2 + 135 + 10 * 2);
  assert.equal(bare('Sorceress', 90, { ...none, vit: 50 }, items).life, exp);
});

console.log('【軍帽（Harlequin Crest）逐項】');
t('Lv90：+2 全技能、MF50、減傷10、+2 全屬性、生命／法力各+135', () => {
  const r = bare('Sorceress', 90, none, [itemFromUnique('harlequin_crest_248', 'helm')]);
  assert.equal(r.skills.all, 2);
  assert.equal(r.stats.item_magicbonus, 50);
  assert.equal(r.stats.damageresist, 10);
  assert.deepEqual([r.attributes.str, r.attributes.dex, r.attributes.vit, r.attributes.ene], [12, 27, 12, 37]);
  assert.equal(r.life, Math.floor(40 + 89 + 135 + 2 * 2)); // 軟體力 +2 → +4（不被 IML 乘）
  assert.equal(r.mana, Math.floor(35 + 89 * 2 + 135 + 2 * 2));
  assert.equal(r.defense, Math.floor(141 /*Shako 上限防禦*/) + Math.floor(27 / 4));
  assert.equal(r.unhandled.length, 0);
});

console.log('【抗性：難度懲罰、安亞、上限】');
t('Hell 無裝備：-100＋30（3 次安亞）＝ -70', () => assert.equal(bare('Paladin', 90).resist.fire, -70));
t('Hell 不計安亞：-100', () => assert.equal(bare('Paladin', 90, none, [], { anyaScrolls: 0 }).resist.cold, -100));
t('Nightmare：-40＋20', () => assert.equal(bare('Paladin', 90, none, [], { difficulty: 'nightmare' }).resist.poison, -20));
t('全抗 +60 → 上限 75 截斷，rawResist 保留未截斷值', () => {
  const r = bare('Paladin', 90, none, [{ slot: 'x', baseCode: 'cm1', mods: [{ code: 'res-all', min: 60, max: 60 }] }]);
  assert.equal(r.resist.fire, -10);
  assert.equal(r.rawResist.fire, -70 + 60);
});
t('全抗 +160 → 75 上限；+最大抗性 +5 → 80 上限', () => {
  const r = bare('Paladin', 90, none, [{ slot: 'x', baseCode: 'cm1', mods: [{ code: 'res-all', min: 160, max: 160 }, { code: 'res-fire-max', min: 5, max: 5 }] }]);
  assert.equal(r.resist.cold, 75); assert.equal(r.resist.fire, 80);
});

console.log('【格擋（公式：Maxroll）】');
t('Paladin Lv90 敏捷 100 + 神聖盾牌底材：min(75, floor((盾格擋+職業30)×(敏捷−15)/(2×90)))', () => {
  const sh = gameData.bases.find((b) => b.nameEn === 'Sacred Targe');
  const items = [{ slot: 'shield', baseCode: sh.code, mods: [] }];
  const r = bare('Paladin', 90, { ...none, dex: 80 }, items); // 20+80=100
  assert.equal(r.blockChance, Math.min(75, Math.floor(((sh.block + 30) * 85) / 180)));
});
t('沒有盾牌＝0%', () => assert.equal(bare('Paladin', 90, { ...none, dex: 200 }).blockChance, 0));

console.log('【技能加成分類】');
t('謎團（Enigma）：+2 全技能、傳送 +1（單一技能）', () => {
  const r = bare('Sorceress', 90, none, [itemFromRuneword('enigma_33', 'armor', 'utp')]);
  assert.equal(r.skills.all, 2); assert.equal(r.skills.single.Teleport, 1);
});
t('職業技能：Ars Tor\'Baalos 之類含 Warlock 技能樹與單一技能', () => {
  const r = bare('Warlock', 90, none, [itemFromUnique(rd('uniques').find((u) => u.nameEn === "Ars Tor'Baalos").id, 'shield')]);
  assert.ok(Object.values(r.skills.byTab).some((v) => v >= 1)); assert.ok(Object.keys(r.skills.single).length > 0);
});


console.log('【遊戲內截圖實測（2026-10-19，Sam 提供）】');
const B = rd('bases');
t('Lv67 軍帽依等級生命／法力：提示框 +100（逐件取整，12×67/8＝100.5→100）', () => {
  const r = bare('Warlock', 67, none, [itemFromUnique('harlequin_crest_248', 'helm')]);
  const plain = bare('Warlock', 67, none, [{ slot: 'helm', baseCode: 'uap', mods: [{ code: 'hp/lvl', par: 12 }] }]);
  const noItem = bare('Warlock', 67);
  assert.equal(plain.life - noItem.life, 100);
  assert.equal(r.skills.all, 2);
});
t('巨魔重鎚（Ogre Maul）×200% 強化傷害＝231–318（與 Stone Crusher 提示框一致）', () => {
  const b = B.find((x) => x.code === '7m7'); assert.deepEqual([Math.floor(b.minDam2h * 3), Math.floor(b.maxDam2h * 3)], [231, 318]);
});
t('毒素傷害顯示＝floor(min×par/256)：塔爾符文 154×125/256＝75（精神之劍提示框 +75／5 秒）', () => assert.equal(Math.floor((154 * 125) / 256), 75));
t('精神（劍）：提示框數值落在資料範圍內，且含符文武器效果（電擊1-50、冰寒3-14、毒素、7%生命偷取）', () => {
  const sp = itemFromRuneword('spirit_130', 'weapon', 'crs');
  const r = bare('Sorceress', 27, none, [sp]);
  const m = (code) => sp.mods.find((x) => x.code === code);
  assert.ok(31 >= m('cast3').min && 31 <= m('cast3').max); assert.ok(104 >= m('mana').min && 104 <= m('mana').max); assert.ok(8 >= m('abs-mag').min && 8 <= m('abs-mag').max);
  assert.equal(r.stats.lightmaxdam, 50); assert.equal(r.stats.coldmaxdam, 14); assert.equal(r.stats.coldmindam, 3); assert.equal(r.stats.lifedrainmindam, 7);
  assert.equal(r.unhandled.length, 0);
});
t('魔法使 27 級（部分裝備）：法力 191 與截圖完全一致（35＋26×2＋Spirit 104）', () => {
  const sp = itemFromRuneword('spirit_130', 'weapon', 'crs');
  sp.mods = sp.mods.map((m) => (m.code === 'mana' ? { ...m, min: 104, max: 104 } : m));
  const r = bare('Sorceress', 27, { ...none, vit: 70 }, [sp]);
  assert.equal(r.mana, 191); assert.equal(r.attributes.vit, 102);
  assert.equal(r.life, 250); // 截圖為 270：差 20，推測為第三幕生命藥水任務（假說，見下一項）
});
t('生命藥水任務：+20／次（假說：魔法使 27 級差額 20）', () => {
  assert.equal(bare('Sorceress', 27, none, [], { quests: { lifePotions: 1 } }).life - bare('Sorceress', 27).life, 20);
});
t('魔法使 27 級「無裝備」截圖（Normal）：生命 226、法力 87、耐力 170、防禦 6、抗性 0 全部吻合；生命＝206＋生命藥水 20', () => {
  const r = bare('Sorceress', 27, { str: 60, dex: 0, vit: 70, ene: 0 }, [], { difficulty: 'normal', anyaScrolls: 0, quests: { lifePotions: 1 } });
  assert.deepEqual([r.life, r.mana, r.stamina, r.defense, r.resist.fire], [226, 87, 170, 6, 0]);
  assert.deepEqual([r.attributes.str, r.attributes.dex, r.attributes.vit, r.attributes.ene], [70, 25, 80, 35]);
});
t('撒卡蘭姆使者：自帶強化防禦 150–200% → 底材固定 maxac＋1＝169（金紋盾 144–168），百科與模擬器都是 floor(169×2.5)＝422 到 floor(169×3)＝507', () => {
  const herald = E.UNIQUE_ITEMS_DATA.find((u) => u.nameEn === 'Herald of Zakarum');
  assert.ok(herald.attributes.includes('防禦：422-507'), herald.attributes.join(' | '));
  assert.ok(E.UNIQUE_ITEMS_DATA.find((u) => u.nameEn === 'Herald of Zakarum').attributesEn.includes('Defense: 422-507'));
  const entry = E.getCatalog().find((x) => x.nameEn === 'Herald of Zakarum'); assert.equal(entry.baseAc, undefined);
  const own = (roll, extra = {}) => bare('Paladin', 90, none, [{ ...E.buildEngineItem({ entry }, 'shield', roll), ...extra }]).defense - bare('Paladin', 90).defense;
  assert.equal(own(true), 507); assert.equal(own(false), 422);
  assert.equal(own(true, { defRoll: 0 }), 507, '有強化防禦時底材不再隨機，defRoll 不影響');
  assert.equal(B.find((x) => x.code === 'pa9').minAc, 144); assert.equal(B.find((x) => x.code === 'pa9').maxAc, 168);
  const storm = E.UNIQUE_ITEMS_DATA.find((u) => u.nameEn === "Stormshield"); assert.ok(storm && /^防禦：\d+-\d+$/.test(storm.attributes.find((a) => a.startsWith('防禦：'))));
});

console.log('【強化防禦底材規則：自帶強化防禦 → 底材 maxac＋1】');
{
  const B2 = (c) => gameData.bases.find((x) => x.code === c);
  const ownDef = (item) => bare('Paladin', 90, none, [item]).defense - bare('Paladin', 90).defense - Math.floor(((bare('Paladin', 90, none, [item]).attributes.dex) - bare('Paladin', 90).attributes.dex) / 4);
  const catItem = (nm, roll = true, opts = {}) => { const entry = E.getCatalog().find((x) => x.nameEn === nm && x.kind !== 'base'); return E.buildEngineItem({ entry, ...opts }, entry.slot, roll); };
  t('armorBaseDefense：有強化防禦固定 maxac＋1（不看取值）；沒有則 minac..maxac；無形先 ×1.5 取整', () => {
    const ac = { minAc: 144, maxAc: 168 };
    assert.equal(E.armorBaseDefense(ac, true, false, 0), 169); assert.equal(E.armorBaseDefense(ac, true, false, 1), 169);
    assert.equal(E.armorBaseDefense(ac, false, false, 0), 144); assert.equal(E.armorBaseDefense(ac, false, false, 1), 168);
    assert.equal(E.armorBaseDefense(ac, true, true), 253); assert.equal(E.armorBaseDefense(ac, false, true, 1), 252);
  });
  t("亞瑞特的面容（殺手護衛 93–120，強化防禦 150–200%）：百科 floor(121×2.5)＝302 到 floor(121×3)＝363；模擬器同值", () => {
    const b = B2('baa'); assert.deepEqual([b.minAc, b.maxAc], [93, 120]);
    const lo = Math.floor((b.maxAc + 1) * 2.5); const hi = Math.floor((b.maxAc + 1) * 3);
    assert.deepEqual([lo, hi], [302, 363]);
    assert.ok(E.UNIQUE_ITEMS_DATA.find((u) => u.nameEn === "Arreat's Face").attributes.includes(`防禦：${lo}-${hi}`));
    assert.equal(ownDef(catItem("Arreat's Face", false)), lo); assert.equal(ownDef(catItem("Arreat's Face", true)), hi);
  });
  t("無形：亞瑞特的面容無形版底材 floor(121×1.5)＝181，再套強化防禦：452 到 543（無形作用在底材、先於強化防禦）", () => {
    assert.equal(ownDef(catItem("Arreat's Face", false, { ethereal: true })), Math.floor(181 * 2.5));
    assert.equal(ownDef(catItem("Arreat's Face", true, { ethereal: true })), Math.floor(181 * 3));
  });
  t('套裝件：極地毛皮（棉甲 8–11，強化防禦 275–325%）→ 底材 12：floor(12×3.75)＝45 到 floor(12×4.25)＝51', () => {
    const b = B2('qui'); assert.deepEqual([b.minAc, b.maxAc], [8, 11]);
    const set = E.SET_ITEMS_DATA.find((s) => s.nameEn === 'Arctic Furs') ?? E.ALL_SET_PIECES.find((s) => s.nameEn === 'Arctic Furs');
    assert.ok(set.attributes.includes('防禦：45-51'), set.attributes.join('|'));
    assert.equal(ownDef(catItem('Arctic Furs', false)), 45); assert.equal(ownDef(catItem('Arctic Furs', true)), 51);
  });
  t('固定防禦另外加在強化防禦之後：年紀之冠（寶冠 111–165，強化防禦 50%、+100–150 防禦）→ floor(166×1.5)＋100＝349 到 399', () => {
    assert.ok(E.UNIQUE_ITEMS_DATA.find((u) => u.nameEn === 'Crown of Ages').attributes.includes('防禦：349-399'));
  });
  t('沒有強化防禦的物品維持底材範圍：軍帽（Shako 98–141）百科 98-141、模擬器依取值 98／141', () => {
    assert.ok(E.UNIQUE_ITEMS_DATA.find((u) => u.nameEn === 'Harlequin Crest').attributes.includes('防禦：98-141'));
    const it = (defRoll) => ({ ...catItem('Harlequin Crest'), defRoll });
    assert.equal(ownDef(it(0)), 98); assert.equal(ownDef(it(1)), 141);
  });
  t('符文之語的強化防禦來自符文，底材維持一般取值；鑲嵌珠寶的強化防禦也不觸發 maxac＋1', () => {
    const entry = E.getCatalog().find((x) => x.nameEn === 'Enigma' && x.kind === 'runeword'); const b = B2(entry.baseCode);
    const rw = (defRoll) => ({ ...E.buildEngineItem({ entry }, 'body'), defRoll });
    assert.equal(rw(1).runeword, true);
    const pct = (it) => { const c = E.expandItem(gameData, it, []); assert.equal(c.ownEd, false); return c; };
    pct(rw(0)); pct(rw(1));
    assert.ok(ownDef(rw(0)) < ownDef(rw(1)), '底材取值仍影響符文之語防禦');
    const white = { slot: 'body', baseCode: b.code, mods: [], socketMods: [{ code: 'ac%', min: 15, max: 15 }], defRoll: 0 };
    assert.equal(E.expandItem(gameData, white, []).ownEd, false); assert.equal(ownDef(white), Math.floor(b.minAc * 1.15));
    assert.equal(E.expandItem(gameData, { ...white, mods: [{ code: 'ac%', min: 15, max: 15 }], socketMods: [] }, []).ownEd, true);
  });
}

console.log('【完整性：任何 modifier 都不得無聲遺失】');
const KNOWN_UNDEFINED = new Set(['Gethit-skill']);
const unresolvedAll = new Map();
for (const file of ['uniques', 'setItems', 'runewords']) {
  for (const it of rd(file)) {
    for (const m of it.mods) {
      const r = resolveModifier(m, gameData.properties, 1);
      if (r.unresolved && !KNOWN_UNDEFINED.has(m.code) && !/^Crafted /.test(it.nameEn)) (unresolvedAll.get(m.code) || unresolvedAll.set(m.code, []).get(m.code)).push(it.nameEn);
      if (!r.unresolved && r.entries.length === 0 && !r.note) (unresolvedAll.get('EMPTY:' + m.code) || unresolvedAll.set('EMPTY:' + m.code, []).get('EMPTY:' + m.code)).push(it.nameEn);
    }
  }
}
t('暗金／套裝／符文之語的每條 modifier 都能展開為 stat（或明確標記非數值）', () => assert.equal(unresolvedAll.size, 0, JSON.stringify([...unresolvedAll].slice(0, 5))));
t('每件暗金單獨穿戴都能計算且無「未處理」項（已知資料表缺口除外）', () => {
  const bad = [];
  for (const u of rd('uniques')) {
    if (/^Crafted /.test(u.nameEn)) continue;
    const r = computeCharacter(gameData, { className: 'Paladin', level: 90, allocated: none, items: [{ slot: 'x', baseCode: u.code, mods: u.mods }] });
    const un = r.unhandled.filter((x) => !KNOWN_UNDEFINED.has(x.code));
    if (un.length) bad.push(`${u.nameEn}:${un[0].code}:${un[0].reason}`);
  }
  assert.equal(bad.length, 0, bad.slice(0, 5).join(' | '));
});
t('每個出現過的 stat 都有 itemstatcost 定義或為引擎已知偽 stat', () => {
  const pseudo = new Set(['mindamage', 'maxdamage', 'item_mindamage_percent', 'item_maxdamage_percent']);
  const bad = new Set();
  for (const p of Object.values(gameData.properties)) for (const part of p.parts) if (part.stat && !gameData.stats[part.stat] && !pseudo.has(part.stat)) bad.add(part.stat);
  assert.equal(bad.size, 0, [...bad].join(','));
});

console.log(`\n通過 ${pass} 項${process.exitCode ? '，有失敗' : ''}`);

// ── 目錄與描述 ──
{
  const { getCatalog, describeModifiers } = E;
  const cat = getCatalog();
  console.log('【目錄與文字描述】');
  t('目錄：每個項目都有部位與群組；暗金＋套裝＋符文之語＋基礎皆有', () => {
    for (const k of ['unique', 'set', 'runeword', 'base']) assert.ok(cat.some((e) => e.kind === k), k);
    assert.ok(cat.every((e) => e.slot && e.group));
    console.log('    目錄筆數', cat.length, JSON.stringify(Object.fromEntries(['unique', 'set', 'runeword', 'base'].map((k) => [k, cat.filter((e) => e.kind === k).length]))));
  });
  t('目錄：符文之語皆找得到合格底材（不可有遺漏）', () => {
    const rw = rd('runewords'); const got = new Set(cat.filter((e) => e.kind === 'runeword').map((e) => e.nameEn + e.id));
    const miss = rw.filter((r) => !cat.some((e) => e.id === `runeword:${r.id}`)).map((r) => r.nameEn);
    assert.equal(miss.length, 0, miss.join(','));
  });
  t('描述：軍帽每一行都能產生繁中文字，且無未知項', () => {
    const h = cat.find((e) => e.nameEn === 'Harlequin Crest');
    const lines = describeModifiers(h.mods, 1);
    console.log('    ', lines.map((l) => l.text).join(' | '));
    assert.ok(lines.every((l) => l.known));
  });
  t('描述：任何文字都不得出現原始屬性代碼（item_／_perlevel）', () => {
    const bad = [];
    for (const e of cat.filter((x) => x.kind !== 'base')) for (const l of describeModifiers(e.mods, 1, 90)) if (l.known && /item_|_perlevel|[a-z]{4,}_[a-z]/.test(l.text)) bad.push(e.nameEn + ': ' + l.text);
    assert.equal(bad.length, 0, bad.slice(0, 5).join(' | '));
  });
  t('描述：全部暗金／套裝／符文之語，無法描述的 modifier 比例（僅統計，供追蹤）', () => {
    let total = 0, unknown = 0;
    for (const e of cat.filter((x) => x.kind !== 'base')) for (const l of describeModifiers(e.mods, 1)) { total++; if (!l.known) unknown++; }
    console.log(`    描述覆蓋 ${total - unknown}/${total}（未知 ${unknown}）`);
    assert.ok(unknown / total < 0.15, `未知比例過高 ${unknown}/${total}`);
  });
}

// ── 鑲嵌與範本 ──
{
  const { ENGINE_CLASS_BY_CODE, getCatalog, getSocketables, socketCapacity, eligibleBases, withBase, buildEngineItem, autoAllocate, resolvePreset, SIM_PRESETS, computeCharacter: cc } = E;
  console.log('【鑲嵌與範本】');
  t('鑲嵌：寶石與符文依部位取得不同效果（塔爾：武器＝毒素傷害、護甲＝毒抗 30、盾牌＝毒抗 35）', () => {
    const sk = getSocketables().find((s) => s.nameEn === 'Tal Rune');
    const entry = (n) => getCatalog().find((e) => e.id === n);
    const mk = (kind, base, slot) => ({ entry: { ...getCatalog().find((e) => e.kind === 'base' && e.slot === kind), baseCode: base }, sockets: [sk.id], slot });
    const armor = cc(gameData, { className: 'Paladin', level: 90, allocated: none, items: [buildEngineItem({ entry: getCatalog().find((e) => e.kind === 'base' && e.slot === 'body'), sockets: [sk.id] }, 'body')] });
    assert.equal(armor.stats.poisonresist, 30);
    const weap = cc(gameData, { className: 'Paladin', level: 90, allocated: none, items: [buildEngineItem({ entry: getCatalog().find((e) => e.kind === 'base' && e.slot === 'weapon'), sockets: [sk.id] }, 'weapon')] });
    assert.equal(weap.stats.poisonmaxdam, 154); void entry; void mk;
    const sh = cc(gameData, { className: 'Paladin', level: 90, allocated: none, items: [buildEngineItem({ entry: getCatalog().find((e) => e.kind === 'base' && e.slot === 'shield' && !e.classCode), sockets: [sk.id] }, 'shield')] });
    assert.equal(sh.stats.poisonresist, 35);
  });
  t('鑲嵌：暗金珠寶（彩虹刻面）只有 8 種，且 mods 直接生效', () => {
    const jw = getSocketables().filter((s) => s.kind === 'jewel'); assert.equal(jw.length, 8);
    const j = jw.find((s) => /Blizzard/.test(JSON.stringify(s.jewelMods)));
    const r = cc(gameData, { className: 'Sorceress', level: 90, allocated: none, items: [buildEngineItem({ entry: getCatalog().find((e) => e.kind === 'base' && e.slot === 'head'), sockets: [j.id] }, 'head')] });
    assert.ok((r.stats.coldmaxdam ?? 0) > 0);
  });
  t('孔數：符文之語＝符文數；暗金依「插槽」屬性；白裝由底材上限決定', () => {
    const rw = getCatalog().find((e) => e.kind === 'runeword' && e.nameEn === 'Enigma'); assert.deepEqual([socketCapacity(rw).fixed, socketCapacity(rw).count], [true, 3]);
    const sc = getCatalog().find((e) => e.nameEn === "Immortal King's Stone Crusher"); assert.equal(socketCapacity(sc).count, 2);
    const wb = getCatalog().find((e) => e.kind === 'base' && e.slot === 'body'); assert.equal(socketCapacity(wb).fixed, false); assert.ok(socketCapacity(wb).max >= 1);
  });
  t('符文之語換底材：Enigma 可選多種護甲，且預設底材不會是職業專屬', () => {
    const rw = getCatalog().find((e) => e.kind === 'runeword' && e.nameEn === 'Enigma');
    assert.ok(eligibleBases(rw).length > 5); assert.equal(rw.classCode, undefined);
    const inf = getCatalog().find((e) => e.kind === 'runeword' && e.nameEn === 'Infinity'); assert.equal(inf.classCode, undefined, '無限預設底材不應是亞馬遜長矛');
    assert.notEqual(withBase(rw, eligibleBases(rw)[1].code).baseCode, rw.baseCode);
  });
  for (const p of SIM_PRESETS) {
    t(`範本「${p.name}」：所有物品與鑲嵌皆可解析、無未處理屬性、滿足需求`, () => {
      const r = resolvePreset(p); assert.deepEqual(r.errors, []);
      const items = E.engineItemsOf(r.equipped, r.charms);
      const cs = gameData.charstats.find((c) => c.class === ENGINE_CLASS_BY_CODE[p.classCode]);
      const reqs = { str: Math.max(0, ...items.map((i) => gameData.bases.find((b) => b.code === i.baseCode)?.reqStr ?? 0)), dex: Math.max(0, ...items.map((i) => gameData.bases.find((b) => b.code === i.baseCode)?.reqDex ?? 0)) };
      const base = { className: cs.class, level: p.level, items, difficulty: 'hell', anyaScrolls: 3, quests: { lifePotions: 3 } };
      const alloc = autoAllocate(gameData, base, { totalPoints: (p.level - 1) * 5 + 15, blockTarget: p.blockTarget, rest: p.rest }, reqs);
      assert.equal(alloc.str + alloc.dex + alloc.vit + alloc.ene, (p.level - 1) * 5 + 15);
      const res = cc(gameData, { ...base, allocated: alloc });
      console.log(`    ${p.name}: 生命${res.life} 法力${res.mana} 防禦${res.defense} 格擋${res.blockChance}% 抗${res.resist.fire}/${res.resist.cold}/${res.resist.lightning}/${res.resist.poison} 配點${JSON.stringify(alloc)}`);
      assert.deepEqual(res.unhandled.filter((x) => !KNOWN_UNDEFINED.has(x.code)), []);
      assert.deepEqual(res.requirementsUnmet, [], JSON.stringify(res.requirementsUnmet));
      if (p.blockTarget) assert.ok(res.blockChance >= 75 || alloc.dex > 0);
    });
  }
}

// ── 流派範本與 Profile ──
{
  const { BUILDS, planSkills, stateFromPreset, toSavedData, fromSavedData, parseProfile, exportProfile, newProfile, skillByName, skillById } = E;
  console.log('【流派範本與 Profile】');
  t('流派：每個職業至少一個流派（術士除外），入門與頂裝都存在，主力技能名稱可在技能表找到', () => {
    for (const c of ['ama', 'sor', 'nec', 'pal', 'bar', 'dru', 'ass']) assert.ok(BUILDS.some((b) => b.classCode === c), c);
    for (const b of BUILDS) { assert.ok(b.start && b.bis, b.id); assert.ok(skillByName(b.skill.main), `${b.id} 主力技能「${b.skill.main}」`); assert.equal(skillByName(b.skill.main).charClass, b.classCode, b.id); }
    assert.equal(new Set(BUILDS.map((b) => b.id)).size, BUILDS.length);
  });
  for (const b of BUILDS) {
    t(`技能規劃「${b.name}」：不超過預算與滿級、前置齊全、等級足夠、沒有找不到的技能`, () => {
      const lvl = b.bis.level; const plan = planSkills(b.classCode, lvl, b.skill, 3);
      assert.ok(plan.used <= plan.budget, `${plan.used}/${plan.budget}`);
      assert.equal(plan.points[plan.mainId], 20, '主力技能應點滿');
      assert.deepEqual(plan.notes.filter((x) => x.includes('找不到') || x.includes('略過')), []);
      for (const [id, v] of Object.entries(plan.points)) {
        const sk = skillById(id); assert.ok(v >= 1 && v <= sk.maxLvl, `${sk.nameEn} ${v}/${sk.maxLvl}`); assert.ok(sk.reqLevel <= lvl, `${sk.nameEn} 需要等級 ${sk.reqLevel}`);
        for (const pre of sk.prereq) { const ps = skillByName(pre); if (ps) assert.ok(plan.points[ps.id] > 0, `${sk.nameEn} 缺前置 ${pre}`); }
      }
      assert.equal(Object.values(plan.points).reduce((a, b2) => a + b2, 0), plan.used);
    });
  }
  t('範本 → 狀態：裝備、技能點、配點齊備且無錯誤備註；總配點等於可用點數', () => {
    for (const p of E.SIM_PRESETS) {
      const { snap, notes } = stateFromPreset(p); assert.deepEqual(notes.filter((x) => !x.includes('技能點不足')), [], p.id);
      assert.equal(snap.alloc.str + snap.alloc.dex + snap.alloc.vit + snap.alloc.ene, (p.level - 1) * 5 + 15, p.id);
      assert.ok(Object.keys(snap.equipped).length >= 5 && Object.keys(snap.skillPoints).length >= 3, p.id);
    }
  });
  t('「傷害 +N」（悔恨）計入玩家武器傷害：幻化之刃 31–35 加上 340～400；雙持兩把悔恨時主手只加自己那一把；提示框與整體計算一致', () => {
    const { itemOwnStats, buildEngineItem: bei, resolvePreset, computeCharacter } = E;
    const pre = (items) => resolvePreset({ id: 't', name: 't', classCode: 'bar', level: 90, items, charms: [], notes: '', build: 't', buildName: 't', tier: 'bis', skill: { main: 'Whirlwind' } });
    const g = { nameEn: 'Grief', baseNameEn: 'Phase Blade' }; const one = pre({ weaponI: g }); const two = pre({ weaponI: g, shieldI: g }); assert.deepEqual([...one.errors, ...two.errors], []);
    const pb = gameData.bases.find((b) => b.nameEn === 'Phase Blade'); assert.deepEqual([pb.minDam, pb.maxDam], [31, 35]);
    const calc = (eq, rollMax) => computeCharacter(gameData, { className: 'Barbarian', level: 90, allocated: { str: 0, dex: 0, vit: 0, ene: 0 }, items: E.engineItemsOf(eq, [], 'I', rollMax), difficulty: 'hell', anyaScrolls: 3, quests: { lifePotions: 3 } });
    for (const [rollMax, n] of [[true, 400], [false, 340]]) {
      const r1 = calc(one.equipped, rollMax); const r2 = calc(two.equipped, rollMax);
      const noFlat = (r) => { const pct = ((pb.strBonus ?? 0) * r.attributes.str + (pb.dexBonus ?? 0) * r.attributes.dex) / 100; return [Math.floor(31 * (1 + pct / 100)), Math.floor(35 * (1 + pct / 100))]; };
      assert.deepEqual([r1.weaponDamage.min, r1.weaponDamage.max], noFlat(r1).map((v) => v + n), `單持 roll ${rollMax}`);
      assert.deepEqual([r2.weaponDamage.min, r2.weaponDamage.max], noFlat(r2).map((v) => v + n), `雙持 roll ${rollMax}：副手的 +N 不該加到主手`);
      const o = itemOwnStats(gameData, bei(one.equipped.weaponI, 'weapon', rollMax), 90, { str: r1.attributes.str, dex: r1.attributes.dex });
      assert.deepEqual([o.damage.min, o.damage.max], [r1.weaponDamage.min, r1.weaponDamage.max]);
    }
  });
  t('物品提示框數值：逐件防禦加總＋敏捷/4＝整體防禦；主手武器傷害與整體計算一致', () => {
    const { itemOwnStats, buildEngineItem: bei } = E;
    for (const id of ['sor-blizzard:bis', 'pal-hammerdin:bis', 'bar-whirlwind:bis', 'ama-lightning-fury:bis']) {
      const p = E.SIM_PRESETS.find((x) => x.id === id); const { snap } = stateFromPreset(p);
      const items = E.engineItemsOf(snap.equipped, snap.charms);
      const res = E.computeCharacter(gameData, { className: E.ENGINE_CLASS_BY_CODE[p.classCode], level: p.level, allocated: snap.alloc, items, difficulty: 'hell', anyaScrolls: 3, quests: { lifePotions: 3 } });
      const a = res.attributes; let sum = 0;
      for (const it of items) { const o = itemOwnStats(gameData, it, p.level, { str: a.str, dex: a.dex }); sum += o.defense ?? 0; }
      // 提示框只含該件自身的屬性；套裝加成（含套裝的固定防禦）不屬於任何一件，所以拿「去掉套裝資訊」的整體數值比對
      const noSet = E.computeCharacter(gameData, { className: E.ENGINE_CLASS_BY_CODE[p.classCode], level: p.level, allocated: snap.alloc, items: items.map((i) => ({ ...i, setId: undefined, setBonus: undefined })), difficulty: 'hell', anyaScrolls: 3, quests: { lifePotions: 3 } });
      assert.equal(sum + Math.floor(noSet.attributes.dex / 4), noSet.defense, `${id} 防禦`);
      // 武器傷害：提示框只含該武器自身屬性（遊戲提示框同），整體計算還含其他裝備的固定傷害，所以只拿單件比對
      const w = items.find((i) => i.slot === 'weapon');
      if (w) { const solo = E.computeCharacter(gameData, { className: E.ENGINE_CLASS_BY_CODE[p.classCode], level: p.level, allocated: snap.alloc, items: [w], difficulty: 'hell', anyaScrolls: 3, quests: { lifePotions: 3 } });
        const o = itemOwnStats(gameData, w, p.level, { str: solo.attributes.str, dex: solo.attributes.dex });
        if (solo.weaponDamage) { assert.ok(o.damage, id); assert.equal(o.damage.min, solo.weaponDamage.min, `${id} 最小傷害`); assert.equal(o.damage.max, solo.weaponDamage.max, `${id} 最大傷害`); } }
    }
  });
  t('MF 遞減公式：100% MF → 暗金 71、套裝 83、稀有 85（與社群表一致）；魔法物品無遞減；單調且邊際遞減', () => {
    const { effectiveMf, mfSummary, marginalUnique } = E;
    assert.equal(Math.floor(effectiveMf(100, 'unique')), 71); assert.equal(Math.floor(effectiveMf(100, 'set')), 83); assert.equal(Math.floor(effectiveMf(100, 'rare')), 85);
    assert.equal(effectiveMf(300, 'magic'), 300); assert.equal(effectiveMf(0, 'unique'), 0);
    assert.ok(effectiveMf(500, 'unique') < 250, '暗金有效 MF 永遠小於係數 250');
    assert.ok(marginalUnique(100) > marginalUnique(300) && marginalUnique(300) > marginalUnique(600));
    const sm = mfSummary(100); assert.equal(sm.length, 4); assert.ok(sm.every((l) => l.multiplier >= 1));
  });
  t('MF 數值與社群公認值一致：Wartraveler 50、Chance Guards 40、Nagelring 30、Gheed 40、Shako 50、Tarnhelm 50；Skullder 為每等級 1.25', () => {
    const mfOf = (nm, lvl = 90) => { const e = E.getCatalog().find((x) => x.nameEn === nm && x.kind !== 'base'); const r = E.computeCharacter(gameData, { className: 'Paladin', level: lvl, allocated: none, items: [E.buildEngineItem({ entry: e }, e.slot, true)] }); return r.stats.item_magicbonus ?? 0; };
    assert.equal(mfOf('Wartraveler'), 50); assert.equal(mfOf('Chance Guards'), 40); assert.equal(mfOf('Nagelring'), 30);
    assert.equal(mfOf("Gheed's Fortune"), 40); assert.equal(mfOf('Harlequin Crest'), 50); assert.equal(mfOf('Tarnhelm'), 50);
    assert.equal(mfOf("Skullder's Ire", 90), 112); assert.equal(mfOf("Skullder's Ire", 80), 100);
  });
  t('MF 檔位：每個流派 極致 ≥ 效率 ≥ 頂裝（MF 只增不減），極致 MF 至少 350', () => {
    const { previewPreset } = E;
    for (const b of E.BUILDS) {
      const mf = (t) => previewPreset(E.SIM_PRESETS.find((x) => x.id === `${b.id}:${t}`)).mf;
      const bis = mf('bis'); const eff = mf('mfEff'); const max = mf('mfMax');
      assert.ok(eff >= bis, `${b.id} 效率 ${eff} < 頂裝 ${bis}`); assert.ok(max >= eff, `${b.id} 極致 ${max} < 效率 ${eff}`); assert.ok(max >= 350, `${b.id} 極致 ${max}`);
    }
  });
  t('MF 檔位：效率檔只動指定欄位（保留核心件），極致檔在技能綁武器的流派保留武器', () => {
    for (const b of E.BUILDS) {
      const bis = b.bis.items; const eff = E.tierOf(b, 'mfEff').items; const max = E.tierOf(b, 'mfMax').items;
      for (const k of ['gloves', 'belt', 'weaponI', 'shieldI', 'neck', 'ring1']) assert.deepEqual(eff[k], bis[k], `${b.id} 效率檔不應動 ${k}`);
      for (const k of b.mfKeep ?? []) assert.deepEqual(eff[k], bis[k], `${b.id} mfKeep ${k}`);
      if (b.weaponBound) { assert.deepEqual(max.weaponI, bis.weaponI, b.id); assert.deepEqual(max.shieldI, bis.shieldI, b.id); } else assert.equal(max.weaponI.nameEn, 'Blade of Ali Baba');
    }
  });
  t('生存力：物理減免套 50% 上限，有效生命＝生命÷(1−減免)；抗性取最低一項', () => {
    const { survivalSummary, PDR_CAP } = E;
    assert.equal(PDR_CAP, 50);
    const mk = (stats, resist, life = 1000) => ({ life, stats, resist, blockChance: 10 });
    const a = survivalSummary(mk({ damageresist: 80 }, { fire: 75, cold: 60, lightning: 75, poison: 75 }));
    assert.equal(a.pdr, 50); assert.equal(a.pdrRaw, 80); assert.equal(a.ehpPhys, 2000); assert.equal(a.minRes, 60); assert.equal(a.ehpElem, 2500);
    const b = survivalSummary(mk({}, { fire: -30, cold: 0, lightning: 0, poison: 0 })); assert.equal(b.pdr, 0); assert.equal(b.ehpElem, 769.2, '負抗性會放大傷害，有效生命低於生命');
  });
  t('減傷資料與社群公認值一致：暴風盾 35%、亡者之耳 15%、維爾杜戈 15%、哈利昆之冠 10%', () => {
    const pdrOf = (nm) => { const e = E.getCatalog().find((x) => x.nameEn === nm && x.kind !== 'base'); const r = E.computeCharacter(gameData, { className: 'Paladin', level: 90, allocated: none, items: [E.buildEngineItem({ entry: e }, e.slot, true)] }); return r.stats.damageresist ?? 0; };
    assert.equal(pdrOf('Stormshield'), 35); assert.equal(pdrOf('String of Ears'), 15); assert.equal(pdrOf("Verdugo's Hearty Cord"), 15); assert.equal(pdrOf('Harlequin Crest'), 10);
  });
  t('平衡減傷：每個流派都滿足需求、全技能／職業／技能樹／單項技能加成與 FCR／IAS 都不低於頂裝，且有效生命不低於頂裝', () => {
    const { BUILDS, SIM_PRESETS, resolvePreset, buildEngineItem: bei, toEquipped, autoAllocate: aa, computeCharacter: cc2, survivalSummary } = E;
    const run = (p) => {
      const r = resolvePreset(p); const items = E.engineItemsOf(r.equipped, r.charms);
      const reqs = { str: Math.max(0, ...items.map((i) => gameData.bases.find((b) => b.code === i.baseCode)?.reqStr ?? 0)), dex: Math.max(0, ...items.map((i) => gameData.bases.find((b) => b.code === i.baseCode)?.reqDex ?? 0)) };
      const base = { className: E.ENGINE_CLASS_BY_CODE[p.classCode], level: p.level, items, difficulty: 'hell', anyaScrolls: 3, quests: { lifePotions: 3 } };
      const alloc = aa(gameData, base, { totalPoints: (p.level - 1) * 5 + 15, blockTarget: p.blockTarget, rest: p.rest }, reqs);
      return cc2(gameData, { ...base, allocated: alloc });
    };
    for (const b of BUILDS) {
      const bis = run(SIM_PRESETS.find((x) => x.id === `${b.id}:bis`)); const eff = run(SIM_PRESETS.find((x) => x.id === `${b.id}:tankEff`));
      assert.deepEqual(eff.requirementsUnmet, [], b.id);
      assert.ok(eff.skills.all >= bis.skills.all, `${b.id} 全技能`);
      for (const [k, v] of Object.entries(bis.skills.byClass)) assert.ok((eff.skills.byClass[k] ?? 0) >= v, `${b.id} 職業技能`);
      for (const [k, v] of Object.entries(bis.skills.byTab)) assert.ok((eff.skills.byTab[k] ?? 0) >= v, `${b.id} 技能樹`);
      for (const [k, v] of Object.entries(bis.skills.single)) assert.ok((eff.skills.single[k] ?? 0) >= v, `${b.id} 單項技能 ${k}`);
      assert.ok((eff.stats.item_fastercastrate ?? 0) >= (bis.stats.item_fastercastrate ?? 0), `${b.id} FCR`);
      assert.ok((eff.stats.item_fasterattackrate ?? 0) >= (bis.stats.item_fasterattackrate ?? 0), `${b.id} IAS`);
      const sb = survivalSummary(bis); const se = survivalSummary(eff);
      // 平衡版以「物理與元素有效生命的調和平均」為目標：整體要不低於頂裝，單一方向不能掉太多（不低於原本的 65%）
      const hm = (x) => 2 / (1 / x.ehpPhys + 1 / x.ehpElem);
      // 搜尋的評分另外加了魔法傷害減免與固定傷害減免的小量加權，所以調和平均可以略低（最多 2%）
      assert.ok(hm(se) >= hm(sb) * 0.98, `${b.id} 有效生命調和平均 ${se.ehpPhys}/${se.ehpElem} 低於頂裝 ${sb.ehpPhys}/${sb.ehpElem}`);
      assert.ok(se.ehpPhys >= sb.ehpPhys * 0.65 && se.ehpElem >= sb.ehpElem * 0.65, `${b.id} 某一方向掉太多`);
    }
  });
  t('極致減傷：未被武器綁定的流派物理減免達 50% 上限，每個流派有效生命（物理與元素的調和平均）都高於頂裝', () => {
    const { previewPreset } = E;
    for (const b of E.BUILDS) {
      const bis = previewPreset(E.SIM_PRESETS.find((x) => x.id === `${b.id}:bis`)).survival; const mx = previewPreset(E.SIM_PRESETS.find((x) => x.id === `${b.id}:tankMax`)).survival;
      if (!b.weaponBound) { assert.equal(mx.pdr, 50, `${b.id} 物理減免 ${mx.pdr}`); assert.equal(mx.block, 75, `${b.id} 格擋`); }
      const harm = (x) => 2 / (1 / x.ehpPhys + 1 / x.ehpElem);
      assert.ok(harm(mx) > harm(bis), `${b.id} 極致減傷 ${mx.ehpPhys}/${mx.ehpElem} 的調和平均未高於頂裝 ${bis.ehpPhys}/${bis.ehpElem}`);
      if (!b.weaponBound) assert.ok(mx.ehpPhys > bis.ehpPhys && mx.ehpElem > bis.ehpElem, `${b.id} 兩項有效生命都應高於頂裝`);
      assert.ok(mx.minRes >= (b.weaponBound ? 70 : 75), `${b.id} 最低抗性 ${mx.minRes}`);
    }
  });
  t('頂裝背包：每個流派帶對應屬性的破免符（至少 1 片）與技能板，技能板加在主力技能的技能頁，整包放得進 10×4 背包；自訂技能頁詞綴可存檔還原、遊戲詞綴表查得到', () => {
    const { BUILDS, SIM_PRESETS, resolvePreset, skillByName, tabId, validateCustomDef, checkCustomItem, computeCharacter: c3, toSavedData, fromSavedData, stateFromPreset } = E;
    const SUNDER = { ltng: 'Crack of the Heavens', cold: 'Cold Rupture', fire: 'Flame Rift', pois: 'Rotting Fissure', mag: 'Black Cleft' };
    for (const b of BUILDS) {
      const main = skillByName(b.skill.main); const want = SUNDER[main.elem?.type];
      assert.ok(b.sunder.length >= 1, b.id);
      // 傷害類型在技能表查得到的流派，破免符要對得上；查不到的（武器傷害、召喚）用分筋裂骨或流派自訂
      if (want && b.id !== 'bar-frenzy') assert.ok(b.sunder.includes(want), `${b.id} 應帶 ${want}`);
      for (const t of ['bis', 'mfEff', 'tankEff', 'tankMax']) {
        const p = SIM_PRESETS.find((x) => x.id === `${b.id}:${t}`); const r = resolvePreset(p); assert.deepEqual(r.errors, [], p.id);
        const names = r.charms.map((c) => c.nameEn); const skillers = r.charms.filter((c) => c.custom?.baseCode === 'cm3'); const smalls = r.charms.filter((c) => c.custom?.baseCode === 'cm1');
        assert.equal(smalls.length, 9, `${p.id} 小型咒符 9 片`); assert.ok(r.charms.reduce((a, c) => a + c.width * c.height, 0) <= 40, `${p.id} 超過背包 40 格`);
        for (const c of smalls) assert.ok(E.checkCustomItem(c.custom).fit, `${p.id} 的小型咒符詞綴在遊戲詞綴表長不出來`);
        if (t === 'tankMax') assert.ok(!b.sunder.some((x) => names.includes(x)), `${p.id} 不帶破免符`); else for (const x of b.sunder) assert.ok(names.includes(x), `${p.id} 缺 ${x}`);
        assert.equal(skillers.length, t === 'tankMax' ? 9 : 8 - b.sunder.length, p.id);
        for (const c of skillers) assert.deepEqual(c.custom.affixes, [{ code: 'skilltab', par: tabId(main.charClass, main.page), value: 1 }, { code: 'hp', value: 45 }], p.id);
        // 背包排列與介面同一套規則：每一行一片特大咒符，地獄火炬佔一行
        let col = 0;
        for (const c of r.charms) { assert.equal(c.width, 1); if (c.height >= 2) col++; }
        assert.ok(col <= 10, `${p.id} 放不進背包`);
      }
    }
    // 技能板的技能頁加成真的計入：冰暴頂裝的冰寒法術頁（魔法使頁 3）比沒有技能板時多 7
    const p = SIM_PRESETS.find((x) => x.id === 'sor-blizzard:bis'); const { snap } = stateFromPreset(p);
    const tabBonus = (charms) => { const r = c3(gameData, { className: 'Sorceress', level: p.level, allocated: snap.alloc, items: E.engineItemsOf(snap.equipped, charms, 'I', true), difficulty: 'hell' }); assert.deepEqual(r.unhandled.filter((u) => /skilltab|addskill_tab/.test(JSON.stringify(u))), []); return r; };
    const withS = tabBonus(snap.charms); const without = tabBonus(snap.charms.filter((c) => c.custom?.baseCode !== 'cm3'));
    assert.ok(withS.life - without.life >= 7 * 45, '7 片技能板各 +45 生命（另受生命百分比加成）');
    assert.equal(withS.rawResist.cold - tabBonus(snap.charms.filter((c) => c.nameEn !== 'Cold Rupture')).rawResist.cold, -70, '冰寒裂縫照實扣自己的冰抗');
    // 小型咒符把破免符扣掉的抗性補回來：每個流派頂裝的最低抗性都不低於沒放小型咒符時，且多數回到 75%
    const low = [];
    for (const b of BUILDS) { const bp = SIM_PRESETS.find((x) => x.id === `${b.id}:bis`); const a = E.previewPreset(bp).survival.minRes; const z = E.previewPreset({ ...bp, charms: bp.charms.filter((c) => !c.small) }).survival.minRes; assert.ok(a >= z, b.id); if (a < 75) low.push(b.id); }
    assert.deepEqual(low.sort(), ['ass-lightning-trap', 'ass-mosaic', 'nec-poison-nova', 'sor-blizzard', 'sor-fire'], '達不到 75% 的流派清單（有變動要同步更新範本說明）');
    assert.deepEqual(low, [...E.LOW_RES_BIS].sort(), '預留提醒位置的名單要與計算結果一致');
    // 存檔往返後技能頁編號還在
    const back = fromSavedData(JSON.parse(JSON.stringify(toSavedData(snap))));
    assert.deepEqual(back.snap.charms.filter((c) => c.custom)[0].mods[0], { code: 'skilltab', par: tabId('sor', 3), min: 1, max: 1 });
    // 定義檢查：技能頁編號不合法就拒絕；沒填視為 0
    assert.equal(typeof validateCustomDef({ baseCode: 'cm3', name: 'x', affixes: [{ code: 'skilltab', par: 99, value: 1 }] }), 'string');
    assert.equal(validateCustomDef({ baseCode: 'cm3', name: 'x', affixes: [{ code: 'skilltab', value: 1 }] }).affixes[0].par, 0);
    // 遊戲內檢查：特大咒符 +1 技能頁 +45 生命長得出來；小型咒符沒有技能頁詞綴
    const affixes = [{ code: 'skilltab', par: tabId('sor', 3), value: 1 }, { code: 'hp', value: 45 }];
    assert.ok(checkCustomItem({ baseCode: 'cm3', affixes }).fit); assert.equal(checkCustomItem({ baseCode: 'cm1', affixes }).lines[0].verdict, 'absent');
  });
  t('傭兵推薦：每個流派 × 每個目標的每個方案都解析得出傭兵與三件裝備（武器種類符合該章傭兵）；弓流派預設信心弓手、自持信心或無限時不重複推薦；鐵壁有沙薩比全套野蠻人且全套加成生效；鐵狼拿盾、雙持野蠻人拿第二把單手劍，副手劍的傷害詞綴不灌進主手；範本套用時帶入預設方案', () => {
    const { BUILDS, SIM_PRESETS, MERC_GOALS, adviseMerc, adviseMercOptions, mercStateFromAdvice, mercArchetype, goalOfTier, hirelingById, stateFromPreset, toSavedData, fromSavedData, computeMercenary } = E;
    const baseBy = new Map(gameData.bases.map((b) => [b.code, b]));
    let combos = 0;
    for (const b of BUILDS) for (const goal of MERC_GOALS) for (const a of adviseMercOptions(b, goal)) {
      combos++; const { merc, errors } = mercStateFromAdvice(a, 92); const tag = `${b.id}/${goal}/${a.titleEn}`;
      assert.ok(a.titleZh && a.titleEn, tag); assert.equal(adviseMercOptions(b, goal).filter((x) => x.titleEn === a.titleEn).length, 1, `${tag} 方案名稱重複`);
      assert.deepEqual(errors, [], tag); assert.equal(merc.on, true); assert.equal(merc.level, 92);
      const h = hirelingById(merc.id); assert.ok(h && h.difficulty === 3, tag);
      assert.deepEqual(Object.keys(merc.equipped).sort(), a.offhand ? ['body', 'head', 'shieldI', 'weaponI'] : ['body', 'head', 'weaponI'], tag); assert.equal(!!a.offhand, !!E.mercOffhandKind(h), `${tag} 副手與傭兵類型不符`);
      for (const k of ['body', 'head']) assert.ok(!merc.equipped[k].entry.classCode, `${tag} ${k} 是職業專屬`);
      const anc = baseBy.get(merc.equipped.weaponI.entry.baseCode).ancestors;
      const oneHandSword = (e) => { const bb = baseBy.get(e.baseCode); return bb.ancestors.includes('swor') && !bb.twoHanded; };
      assert.ok(h.act === 1 ? anc.includes('bow') : h.act === 5 ? anc.includes('swor') : h.act === 3 ? oneHandSword(merc.equipped.weaponI.entry) : h.act === 2 && (anc.includes('pole') || anc.includes('spea')), `${tag} 武器種類不符合第 ${h.act} 章傭兵`);
      if (a.offhand) { const o = merc.equipped.shieldI.entry; assert.ok(!o.classCode, tag); assert.ok(E.mercOffhandKind(h) === 'shield' ? o.slot === 'shield' : oneHandSword(o) && oneHandSword(merc.equipped.weaponI.entry), `${tag} 副手種類不對`); }
      assert.equal(merc.equipped.head.entry.slot, 'head'); assert.equal(merc.equipped.body.entry.slot, 'body');
      const r = computeMercenary(gameData, { hireling: h, level: merc.level, items: E.engineItemsOf(merc.equipped, [], 'I', true) }); assert.ok(r.life > 0, tag); assert.deepEqual(r.unhandled, [], tag);
      if (a.offhand) { // 拿掉副手後主手武器傷害不變（副手的傷害詞綴沒有灌進主手），而且副手的其他屬性有算進去
        const { shieldI: _o, ...noOff } = merc.equipped; const r0 = computeMercenary(gameData, { hireling: h, level: merc.level, items: E.engineItemsOf(noOff, [], 'I', true) });
        assert.deepEqual(r.weaponDamage, r0.weaponDamage, `${tag} 副手改變了主手武器傷害`); assert.notDeepEqual([r.life, r.defense, r.bonuses, r.rawResist], [r0.life, r0.defense, r0.bonuses, r0.rawResist], `${tag} 副手沒有任何效果`);
      }
      assert.ok(a.hireWhyZh && a.hireWhyEn && a.weapon.whyZh && a.weapon.whyEn && a.helm.whyEn && a.armor.whyEn, tag); assert.equal(!!a.caveatZh, !!a.caveatEn, tag);
    }
    assert.ok(combos > BUILDS.length * MERC_GOALS.length, `${combos}`);
    const w = (id, goal, o) => adviseMerc(BUILDS.find((b) => b.id === id), goal, o).weapon.nameEn;
    const titles = (id, goal, o) => adviseMercOptions(BUILDS.find((b) => b.id === id), goal, o).map((x) => x.titleEn);
    assert.equal(w('sor-blizzard', 'damage'), 'Infinity'); assert.equal(w('sor-lightning', 'damage', { playerWeaponEn: 'Infinity' }), 'Insight');
    // 弓流派預設第一章信心弓手；自己拿信心時不再推薦（狂熱不疊加）；近戰物理與召喚把它列為替代方案；死靈不列死神喪鐘
    for (const id of ['ama-strafe', 'ama-multishot']) { assert.deepEqual(titles(id, 'damage'), ['Rogue + Faith', 'Might + Pride', "Might + The Reaper's Toll", 'Frenzy Barbarian + Lawbringer + Grief']); assert.equal(titles(id, 'damage', { playerWeaponEn: 'Faith' })[0], 'Might + Pride'); assert.ok(!titles(id, 'damage', { playerWeaponEn: 'Faith' }).includes('Rogue + Faith')); }
    assert.equal(hirelingById(adviseMerc(BUILDS.find((b) => b.id === 'ama-strafe'), 'damage').hirelingId).act, 1);
    assert.deepEqual(titles('pal-zealot', 'damage'), ['Might + Pride', 'Rogue + Faith', "Might + The Reaper's Toll", 'Frenzy Barbarian + Lawbringer + Grief']); assert.deepEqual(titles('nec-summoner', 'damage'), ['Might + Pride', 'Rogue + Faith']);
    assert.equal(titles('sor-blizzard', 'damage').length, 1); assert.deepEqual(titles('sor-blizzard', 'sustain').slice(1), ['Prayer + Insight', 'Cold Iron Wolf + Spirit sword and shield']);
    assert.equal(E.mercOffhandKind(hirelingById(22)), 'shield'); assert.equal(E.mercOffhandKind(hirelingById(38)), 'weapon'); for (const id of [5, 13, 28, 35]) assert.equal(E.mercOffhandKind(hirelingById(id)), undefined, `${id}`);
    // 鐵壁的第二個方案：第五章野蠻人穿沙薩比全套，全套加成（全抗 +30、生命 +27%、物理減免 16%）有算進去，而且比第二章反抗傭兵的生命高
    for (const b of BUILDS) {
      const [def, saz] = adviseMercOptions(b, 'tank'); assert.equal(saz.titleEn, "Barbarian + full Sazabi's set", b.id);
      const calc = (a) => { const { merc } = mercStateFromAdvice(a, 92); return computeMercenary(gameData, { hireling: hirelingById(merc.id), level: merc.level, items: E.engineItemsOf(merc.equipped, [], 'I', true) }); };
      const rs = calc(saz), rd = calc(def); assert.equal(rs.hireling.act, 5); assert.deepEqual(rs.unhandled, [], b.id);
      assert.ok(rs.life >= Math.floor(rs.base.life * 1.27), b.id);
      assert.equal(rs.bonuses.find((x) => x.stat === 'damageresist')?.value, 16, b.id); assert.ok(rs.life > rd.life, `${b.id} 沙薩比野蠻人 ${rs.life} 沒有比反抗傭兵 ${rd.life} 高`);
      for (const k of ['fire', 'cold', 'lightning', 'poison']) assert.ok(rs.rawResist[k] >= rs.base.resist[k] + 30, `${b.id} ${k}`);
    }
    assert.equal(w('bar-whirlwind', 'damage'), 'Pride'); assert.equal(w('nec-summoner', 'damage'), 'Pride'); assert.equal(w('dru-tornado', 'damage'), "The Reaper's Toll");
    assert.equal(w('nec-poison-nova', 'damage'), 'Insight'); assert.equal(w('pal-hammerdin', 'damage'), 'Insight'); assert.equal(w('bar-berserk', 'damage'), 'Pride');
    assert.equal(w('pal-zealot', 'tank'), "The Reaper's Toll"); assert.equal(w('nec-bone-spear', 'tank'), 'Insight');
    assert.equal(mercArchetype(BUILDS.find((b) => b.id === 'ass-mosaic')), 'elemental');
    // 顯示用的三項：副手劍有自己的傷害（悔恨的固定傷害只算在副手）、+所有技能加進技能與原生光環等級、沒有全隊數值的光環（庇護）也列出
    {
      const run = (id, goal, title) => { const a = adviseMercOptions(BUILDS.find((b) => b.id === id), goal).find((x) => x.titleEn === title); const { merc } = mercStateFromAdvice(a, 92); const h = hirelingById(merc.id); return { merc, h, r: computeMercenary(gameData, { hireling: h, level: merc.level, items: E.engineItemsOf(merc.equipped, [], 'I', true) }) }; };
      const fz = run('bar-whirlwind', 'damage', 'Frenzy Barbarian + Lawbringer + Grief');
      assert.ok(fz.r.weaponDamage && fz.r.offhandDamage); assert.ok(fz.r.offhandDamage.min >= fz.r.weaponDamage.min + 340, `悔恨 ${fz.r.offhandDamage.min} 應比執法者 ${fz.r.weaponDamage.min} 多出固定傷害`);
      const swapped = computeMercenary(gameData, { hireling: fz.h, level: 92, items: E.engineItemsOf({ ...fz.merc.equipped, weaponI: fz.merc.equipped.shieldI, shieldI: fz.merc.equipped.weaponI }, [], 'I', true) });
      assert.deepEqual([swapped.weaponDamage, swapped.offhandDamage], [fz.r.offhandDamage, fz.r.weaponDamage], '主副手對調後兩把的傷害應該互換');
      const sanc = fz.r.auras.find((x) => x.skill.nameEn === 'Sanctuary'); assert.ok(sanc && sanc.source === 'item' && !sanc.skill.auraStats);
      assert.ok(!E.buffCandidates('bar', {}, { all: 0, classSkills: {}, tabs: {}, single: {} }, {}, fz.r.auras.map((x) => ({ skill: x.skill, level: x.level }))).some((c) => c.skill.nameEn === 'Sanctuary'), '沒有數值的光環不該進增益面板');
      const wolf = run('sor-blizzard', 'sustain', 'Cold Iron Wolf + Spirit sword and shield'); assert.equal(wolf.r.plusSkills, 7); assert.equal(wolf.r.offhandDamage, undefined);
      for (const [i, sk] of wolf.r.skills.entries()) assert.equal(sk.level, wolf.r.base.skills[i].level + 7, sk.nameEn);
      const might = run('bar-whirlwind', 'damage', 'Might + Pride'); assert.equal(might.r.plusSkills, 2); // 安達莉爾的面貌 +2 所有技能
      const nat = might.r.auras.find((x) => x.skill.nameEn === 'Might'); assert.equal(nat.level, might.r.base.skills.find((x) => x.nameEn === 'Might').level + 2);
      const conc = might.r.auras.find((x) => x.skill.nameEn === 'Concentration'); assert.ok(conc && conc.source === 'item' && conc.level <= 20, '裝備給的光環等級不受 +技能影響');
      // 職業、技能頁、單一技能的 +技能：看技能本身屬於哪個職業、哪一頁；不屬於的不加
      {
        const cat = E.getCatalog(); const it = (nameEn, slot) => E.buildEngineItem({ entry: cat.find((c) => c.nameEn === nameEn) }, slot, true);
        const plus = (id, items) => Object.fromEntries(computeMercenary(gameData, { hireling: hirelingById(id), level: 92, items }).skills.map((x) => [x.nameEn, x.plus]));
        // 亞瑞特的面容：+2 野蠻人技能、+2 戰鬥技能（技能頁）。野蠻人的猛擊、擊昏在戰鬥技能頁 → +4；戰鬥怒吼在戰吼頁 → +2
        assert.deepEqual(plus(28, [it("Arreat's Face", 'head')]), { Bash: 4, Stun: 4, 'Battle Cry': 2 });
        // 同一頂戴在第二章力量傭兵上：力量是聖騎士技能，不吃野蠻人加成
        assert.equal(plus(35, [it("Arreat's Face", 'head')]).Might, 0);
        // 萊肯德的瞄準：+2 亞馬遜技能、+2 弓與弩技能。弓手的冰箭、急凍箭 +4；內視在另一頁 → +2
        assert.deepEqual(plus(5, [it("Lycander's Aim", 'weapon')]), { 'Inner Sight': 2, 'Cold Arrow': 4, 'Freezing Arrow': 4 });
        // 單一技能：寡婦製造者 +3～5 導引箭，弓手沒有這招 → 都不加
        assert.deepEqual(plus(5, [it('Widowmaker', 'weapon')]), { 'Inner Sight': 0, 'Cold Arrow': 0, 'Freezing Arrow': 0 });
        const single = computeMercenary(gameData, { hireling: hirelingById(22), level: 92, items: [{ ...it('Harlequin Crest', 'head'), mods: [{ code: 'skill', par: 'Glacial Spike', min: 3, max: 3 }] }] });
        assert.deepEqual(single.skills.map((x) => [x.nameEn, x.plus]), [['Glacial Spike', 3], ['Chilling Armor', 0], ['Ice Blast', 0]]); assert.deepEqual(single.unhandled, []);
      }
      const bare = computeMercenary(gameData, { hireling: might.h, level: 92, items: [] }); assert.equal(bare.plusSkills, 0); assert.deepEqual(bare.skills.map((x) => [x.level, x.plus]), bare.base.skills.map((x) => [x.level, 0]));
    }
    // 範本：每一檔都帶傭兵，目標依檔位；閃電魔法使頂裝自持無限，傭兵拿靈光；存檔往返後傭兵還在
    for (const p of SIM_PRESETS) {
      const { snap, notes } = stateFromPreset(p); assert.ok(snap.merc && snap.merc.on && Object.keys(snap.merc.equipped).length >= 3, p.id); assert.ok(!notes.some((x) => x.startsWith('傭兵：')), p.id);
      const b = BUILDS.find((x) => x.id === p.build);
      assert.equal(snap.merc.id, adviseMerc(b, goalOfTier(p.tier)).hirelingId, p.id);
    }
    const sl = stateFromPreset(SIM_PRESETS.find((x) => x.id === 'sor-lightning:bis')).snap; assert.equal(sl.merc.equipped.weaponI.entry.nameEn, 'Insight');
    const back = fromSavedData(JSON.parse(JSON.stringify(toSavedData(sl)))); assert.deepEqual(back.errors, []);
    assert.deepEqual(Object.fromEntries(Object.entries(back.snap.merc.equipped).map(([k, v]) => [k, [v.entry.id, v.entry.baseCode, !!v.ethereal]])), Object.fromEntries(Object.entries(sl.merc.equipped).map(([k, v]) => [k, [v.entry.id, v.entry.baseCode, !!v.ethereal]])));
  });
  t('範本合法性：每個範本的每個槽位都通過介面同一套裝備規則（槽位種類、職業專屬、雙手武器不配盾、雙持限制）', () => {
    const { SIM_PRESETS, resolvePreset, equippedErrors } = E;
    for (const p of SIM_PRESETS) {
      const r = resolvePreset(p); assert.deepEqual(r.errors, [], p.id);
      assert.deepEqual(equippedErrors(r.equipped, E.ENGINE_CLASS_BY_CODE[p.classCode]), [], `${p.id} 有不合法的裝備組合`);
    }
  });
  t('裝備規則：雙手武器不能配盾、他職專屬不能穿、刺客雙持只能用爪、野蠻人可雙持（反向對照，確認規則真的會擋）', () => {
    const { slotPlacementError, resolvePreset } = E;
    const item = (nameEn, baseNameEn) => resolvePreset({ id: 't', name: 't', classCode: 'sor', level: 90, items: { head: { nameEn, baseNameEn } }, charms: [], notes: '', build: 't', buildName: 't', tier: 'bis', skill: { main: 'Blizzard' } }).equipped.head.entry;
    const staff = item('Heart of the Oak', 'Archon Staff'); const spirit = item('Spirit', 'Monarch'); const claw = item('Mosaic'); const sword = item('Grief');
    assert.equal(staff.twoHanded, true);
    assert.match(slotPlacementError('shieldI', spirit, { weaponI: { entry: staff } }, 'Druid') ?? '', /雙手武器無法搭配盾牌/);
    assert.equal(slotPlacementError('shieldI', spirit, { weaponI: { entry: sword } }, 'Paladin'), null);
    assert.match(slotPlacementError('weaponI', item('Herald of Zakarum'), {}, 'Sorceress') ?? '', /是盾牌，不能放在/);
    assert.match(slotPlacementError('head', item('Jalal\'s Mane'), {}, 'Sorceress') ?? '', /只有德魯伊能使用/);
    assert.match(slotPlacementError('shieldI', sword, { weaponI: { entry: sword } }, 'Assassin') ?? '', /只能使用爪類武器/);
    assert.equal(slotPlacementError('shieldI', claw, { weaponI: { entry: claw } }, 'Assassin'), null);
    assert.equal(slotPlacementError('shieldI', sword, { weaponI: { entry: sword } }, 'Barbarian'), null);
    assert.match(slotPlacementError('shieldI', sword, { weaponI: { entry: sword } }, 'Sorceress') ?? '', /是武器，不能放在/);
  });
  t('Profile 驗證：結構不對的匯入內容一律拒絕（不丟例外）；數值欄位夾進合理範圍；通過的內容還原時不會丟例外', () => {
    const { parseProfile, fromSavedData, exportProfile, newProfile, SIM_PRESETS, stateFromPreset, skillByName } = E;
    const snap = stateFromPreset(SIM_PRESETS.find((x) => x.id === 'sor-blizzard:bis')).snap;
    const base = JSON.parse(exportProfile(newProfile('x', snap)));
    const mut = (fn) => { const d = JSON.parse(JSON.stringify(base)); fn(d); return JSON.stringify(d); };
    const reject = {
      'charms 含 null': (d) => { d.data.charms = [null]; }, 'charms 不是陣列': (d) => { d.data.charms = 'x'; }, 'charms 太多': (d) => { d.data.charms = Array.from({ length: 41 }, () => ({ id: 'a' })); },
      'equipped 值為 null': (d) => { d.data.equipped.head = null; }, 'equipped 值為字串': (d) => { d.data.equipped.head = 'abc'; }, 'equipped 缺 id': (d) => { d.data.equipped.head = { baseCode: 'x' }; },
      'sockets 不是陣列': (d) => { d.data.equipped.head.sockets = 'x'; }, 'sockets 含非文字': (d) => { d.data.equipped.head.sockets = [1]; },
      '未知槽位': (d) => { d.data.equipped.nonsense = { id: 'a' }; }, '職業代碼不存在': (d) => { d.data.classCode = 'zzz'; }, '職業代碼非字串': (d) => { d.data.classCode = 5; },
      '技能點值為字串': (d) => { d.data.skillPoints = { magic_arrow: 'abc' }; }, '技能點不是物件': (d) => { d.data.skillPoints = [1]; }, '增益值非布林': (d) => { d.data.buffsOn = { a: 'yes' }; },
    };
    for (const [name, fn] of Object.entries(reject)) assert.equal(typeof parseProfile(mut(fn)), 'string', `應拒絕：${name}`);
    const big = parseProfile(mut((d) => { d.data.skillPoints = { fire_bolt: 9999, ice_bolt: -5 }; d.data.level = 'abc'; d.data.alloc = { str: -5, dex: 1e9 }; d.data.targetRes = 999; d.name = '   '; }));
    assert.equal(typeof big, 'object'); assert.equal(big.data.skillPoints.fire_bolt, skillByName('Fire Bolt').maxLvl); assert.equal(big.data.skillPoints.ice_bolt, undefined);
    assert.equal(big.data.level, 90); assert.equal(big.data.alloc.str, 0); assert.equal(big.data.alloc.dex, 999); assert.equal(big.data.targetRes, 100); assert.equal(big.name, '匯入的 Profile');
    assert.doesNotThrow(() => fromSavedData(big.data));
    const html = parseProfile(mut((d) => { d.name = '<img src=x onerror=alert(1)>'; })); assert.equal(html.name, '<img src=x onerror=alert(1)>', '名稱原樣保留（畫面以文字顯示，不當 HTML）');
  });
  t('自訂飾品：定義檢查（拒絕不認得的底材與詞綴、非數字；數值夾進範圍）、建立目錄項目、詞綴確實計入數值', () => {
    const { validateCustomDef, customEntry, CUSTOM_AFFIXES, computeCharacter: c2, buildEngineItem: bei2 } = E;
    for (const bad of [null, [], { baseCode: 'zzz', name: 'x', affixes: [] }, { baseCode: 'rin', name: 5, affixes: [] }, { baseCode: 'rin', name: 'x', affixes: 'a' }, { baseCode: 'rin', name: 'x', affixes: [null] },
      { baseCode: 'rin', name: 'x', affixes: [{ code: 'nonsense', value: 1 }] }, { baseCode: 'rin', name: 'x', affixes: [{ code: 'hp', value: '5' }] }, { baseCode: 'rin', name: 'x', affixes: Array.from({ length: 9 }, () => ({ code: 'hp', value: 1 })) }])
      assert.equal(typeof validateCustomDef(bad), 'string', JSON.stringify(bad));
    const ok = validateCustomDef({ baseCode: 'cm1', name: '  幸運小符  ', affixes: [{ code: 'mag%', value: 9999 }, { code: 'hp', value: -3 }] });
    assert.equal(ok.name, '幸運小符'); assert.equal(ok.affixes[0].value, CUSTOM_AFFIXES.find((a) => a.code === 'mag%').max); assert.equal(ok.affixes[1].value, 1);
    const e = customEntry({ baseCode: 'cm1', name: '幸運小符', affixes: [{ code: 'mag%', value: 7 }, { code: 'hp', value: 20 }, { code: 'res-all', value: 5 }] });
    assert.equal(e.slot, 'charm'); assert.equal(e.name, '幸運小符'); assert.ok(e.id.startsWith('custom:')); assert.equal(e.custom.affixes.length, 3);
    const base = c2(gameData, { className: 'Paladin', level: 90, allocated: none, items: [], difficulty: 'normal' });
    const withIt = c2(gameData, { className: 'Paladin', level: 90, allocated: none, items: [bei2({ entry: e }, 'charm0')], difficulty: 'normal' });
    assert.equal((withIt.stats.item_magicbonus ?? 0) - (base.stats.item_magicbonus ?? 0), 7); assert.equal(withIt.life - base.life, 20);
    assert.equal(withIt.rawResist.fire - base.rawResist.fire, 5); assert.deepEqual(withIt.unhandled, []);
    const ring = customEntry({ baseCode: 'rin', name: '', affixes: [] }); assert.equal(ring.slot, 'ring'); assert.equal(ring.name, '自訂戒指');
    for (const a of CUSTOM_AFFIXES) { const r = c2(gameData, { className: 'Paladin', level: 90, allocated: none, items: [bei2({ entry: customEntry({ baseCode: 'amu', name: 'x', affixes: [{ code: a.code, value: 1 }] }) }, 'neck')], difficulty: 'normal' }); assert.deepEqual(r.unhandled, [], `詞綴 ${a.code} 引擎看不懂`); }
  });
  t('自訂飾品隨 Profile 與暫存存取：護身符與戒指存檔→還原後詞綴相同；結構不對的自訂物品被拒絕', () => {
    const { customEntry, toSavedData, fromSavedData, parseProfile, exportProfile, newProfile, SIM_PRESETS, stateFromPreset } = E;
    const snap = stateFromPreset(SIM_PRESETS.find((x) => x.id === 'sor-blizzard:bis')).snap;
    const charm = customEntry({ baseCode: 'cm2', name: '抗性大符', affixes: [{ code: 'res-fire', value: 11 }, { code: 'res-cold', value: 11 }] });
    const ring = customEntry({ baseCode: 'rin', name: '稀有戒', affixes: [{ code: 'cast2', value: 10 }, { code: 'hp', value: 30 }] });
    const withCustom = { ...snap, charms: [...snap.charms, charm], equipped: { ...snap.equipped, ring2: { entry: ring } } };
    const saved = JSON.parse(JSON.stringify(toSavedData(withCustom))); const back = fromSavedData(saved);
    assert.deepEqual(back.errors, []);
    assert.deepEqual(back.snap.equipped.ring2.entry.custom, ring.custom); assert.equal(back.snap.equipped.ring2.entry.slot, 'ring');
    assert.deepEqual(back.snap.charms.at(-1).custom, charm.custom); assert.equal(back.snap.charms.length, snap.charms.length + 1);
    const prof = JSON.parse(exportProfile(newProfile('x', withCustom)));
    prof.data.equipped.ring2.custom = { baseCode: 'zzz', name: 'x', affixes: [] }; assert.equal(typeof parseProfile(JSON.stringify(prof)), 'string');
    prof.data.equipped.ring2.custom = { baseCode: 'rin', name: 'x', affixes: [{ code: 'hp', value: 'a' }] }; assert.equal(typeof parseProfile(JSON.stringify(prof)), 'string');
    const okProf = JSON.parse(exportProfile(newProfile('x', withCustom))); assert.equal(typeof parseProfile(JSON.stringify(okProf)), 'object');
  });
  t('暫存：存進去再讀出來配裝完全相同；損壞或舊版的暫存當作沒有；寫入失敗不丟例外', () => {
    const { saveDraft, loadDraft, fromSavedData, SIM_PRESETS, stateFromPreset } = E;
    const snap = stateFromPreset(SIM_PRESETS.find((x) => x.id === 'pal-hammerdin:bis')).snap;
    const store = {}; const win = { localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } };
    const old = globalThis.window; globalThis.window = win;
    try {
      assert.equal(loadDraft(), null);
      saveDraft(snap); const d = loadDraft(); assert.ok(d); const back = fromSavedData(d);
      assert.deepEqual(back.errors, []); assert.equal(back.snap.classCode, 'pal'); assert.deepEqual(back.snap.alloc, snap.alloc);
      assert.deepEqual(Object.keys(back.snap.equipped).sort(), Object.keys(snap.equipped).sort()); assert.deepEqual(back.snap.skillPoints, snap.skillPoints);
      store['d2sim.draft.v1'] = '{壞掉'; assert.equal(loadDraft(), null);
      store['d2sim.draft.v1'] = JSON.stringify({ v: 1, name: 'x', data: { classCode: 'sor', equipped: { head: null } } }); assert.equal(loadDraft(), null);
      globalThis.window = { localStorage: { getItem: () => null, setItem: () => { throw new Error('quota'); } } };
      assert.doesNotThrow(() => saveDraft(snap));
    } finally { globalThis.window = old; }
  });
  t('Profile 讀取：瀏覽器存檔中格式損壞的項目被略過並回報數量，其餘照常載入', () => {
    const { loadProfiles, exportProfile, newProfile, SIM_PRESETS, stateFromPreset } = E;
    const good = JSON.parse(exportProfile(newProfile('好的', stateFromPreset(SIM_PRESETS.find((x) => x.id === 'pal-hammerdin:bis')).snap)));
    const withStore = (v, fn) => { const old = globalThis.window; globalThis.window = { localStorage: { getItem: () => v } }; try { return fn(); } finally { globalThis.window = old; } };
    const r = withStore(JSON.stringify([good, { junk: 1 }, null, { ...good, data: { ...good.data, charms: [null] } }]), () => loadProfiles());
    assert.equal(r.list.length, 1); assert.equal(r.rejected, 3); assert.equal(r.list[0].name, '好的');
    assert.deepEqual(withStore('{壞掉', () => loadProfiles()), { list: [], rejected: 1 });
    assert.deepEqual(withStore(null, () => loadProfiles()), { list: [], rejected: 0 });
  });
  t('Profile：存檔→還原往返後裝備（含換底材、鑲嵌、無形）、護身符、技能點、配點完全相同', () => {
    const p = E.SIM_PRESETS.find((x) => x.id === 'sor-blizzard:bis'); const { snap } = stateFromPreset(p);
    const withSock = { ...snap, equipped: { ...snap.equipped, head: { ...snap.equipped.head, ethereal: true } } };
    const saved = toSavedData(withSock); const back = fromSavedData(JSON.parse(JSON.stringify(saved)));
    assert.deepEqual(back.errors, []);
    for (const k of Object.keys(snap.equipped)) { assert.equal(back.snap.equipped[k].entry.id, snap.equipped[k].entry.id, k); assert.equal(back.snap.equipped[k].entry.baseCode, snap.equipped[k].entry.baseCode, k); }
    assert.equal(back.snap.equipped.head.ethereal, true);
    // 自訂咒符（頂裝的技能板）還原時會重新編 id，所以比對它的定義；其餘咒符比對 id
    const charmKey = (c) => (c.custom ? JSON.stringify(c.custom) : c.id);
    assert.deepEqual(back.snap.charms.map(charmKey), snap.charms.map(charmKey));
    assert.deepEqual(back.snap.skillPoints, snap.skillPoints); assert.deepEqual(back.snap.alloc, snap.alloc); assert.equal(back.snap.activeSkillId, snap.activeSkillId);
  });
  t('Profile：物品不存在時列為錯誤、不丟其他件；匯入拒絕格式不符的內容', () => {
    const p = E.SIM_PRESETS.find((x) => x.id === 'sor-blizzard:bis'); const { snap } = stateFromPreset(p);
    const saved = JSON.parse(JSON.stringify(toSavedData(snap))); saved.equipped.head.id = 'unique:不存在的物品';
    const r = fromSavedData(saved); assert.equal(r.errors.length, 1); assert.ok(r.snap.equipped.body);
    assert.equal(typeof parseProfile('{壞掉'), 'string'); assert.equal(typeof parseProfile('{"v":2}'), 'string'); assert.equal(typeof parseProfile('null'), 'string');
    const ok = parseProfile(exportProfile(newProfile('測試', snap))); assert.equal(typeof ok, 'object'); assert.equal(ok.name, '測試'); assert.equal(ok.data.level, snap.level);
    const evil = parseProfile(JSON.stringify({ v: 1, name: 'x', data: { classCode: 'sor', equipped: {}, level: 'abc', alloc: { str: -5 } } }));
    assert.equal(evil.data.level, 90); assert.equal(evil.data.alloc.str, 0);
  });
}

// ── 套裝加成 ──
{
  const { getCatalog, buildEngineItem: bei, computeCharacter: cc } = E;
  const sets = rd('sets'); const setItems = rd('setItems').filter((x) => !x.disabled);
  console.log('【套裝加成】');
  const mk = (names) => names.map((n) => bei({ entry: getCatalog().find((e) => e.kind === 'set' && e.nameEn === n) }, getCatalog().find((e) => e.kind === 'set' && e.nameEn === n).slot, true));
  const run = (items) => cc(gameData, { className: 'Sorceress', level: 90, allocated: none, items, difficulty: 'normal' });
  /** 套裝帶來的差額＝整組數值 − 各件單獨數值的加總（只看某個 stat） */
  const delta = (names, stat) => { const items = mk(names); return (run(items).stats[stat] ?? 0) - items.reduce((a, it) => a + (run([it]).stats[stat] ?? 0), 0); };
  /** 從遊戲資料直接算出預期值：套裝層級（≤件數）加上各件層級（件數≥pieces）的某些屬性代碼 */
  const expected = (setId, names, codes, full) => {
    const set = sets.find((x) => x.id === setId); const n = names.length; let v = 0;
    for (const m of set.partial) if (m.pieces <= n && codes.includes(m.code)) v += m.max;
    if (full) for (const m of set.full) if (codes.includes(m.code)) v += m.max;
    for (const it of setItems.filter((x) => names.includes(x.nameEn))) for (const b of it.setBonusByCount) if (b.slot + 1 <= n && codes.includes(b.code)) v += b.max;
    return v;
  };
  const TAL = ["Tal Rasha's Horadric Crest", "Tal Rasha's Howling Wind", "Tal Rasha's Fire-Spun Cloth", "Tal Rasha's Adjudication"];

  t('套裝資料完整：每個套裝的件數＝資料中的套裝件數，partial 與各件加成的件數門檻都不超過全套件數', () => {
    assert.equal(gameData.sets.length, sets.length);
    for (const d of gameData.sets) {
      const n = setItems.filter((x) => x.set === d.id).length; assert.equal(d.size, n, d.nameEn); assert.ok(n >= 2, d.nameEn);
      for (const p of d.partial) assert.ok(p.pieces <= d.size, `${d.nameEn} partial ${p.pieces}`);
    }
    // 各件加成的門檻是「第 N 組＝N+1 件」。資料裡唯一超出全套件數的是赫拉森之領的第 5 組（要 6 件，但套裝只有 5 件），永遠不會生效，與遊戲資料一致
    const over = setItems.flatMap((it) => it.setBonusByCount.filter((b) => b.slot + 1 > gameData.sets.find((x) => x.id === it.set).size).map((b) => `${it.nameEn}#${b.slot}`));
    assert.deepEqual(over, ["Horazon's Dominion#5"]);
  });
  t('塔拉夏套裝：3 件才有 +65% MF（2 件沒有）；審判項鍊的 +10% 快速施法要 4 件才生效（兩個社群來源一致）', () => {
    assert.equal(delta(TAL.slice(0, 2), 'item_magicbonus'), 0);
    assert.equal(delta(TAL.slice(0, 3), 'item_magicbonus'), 65);
    assert.equal(expected('tal_rasha_s_wrappings', TAL.slice(0, 3), ['mag%']), 65);
    assert.equal(delta([TAL[0], TAL[1], TAL[3]], 'item_fastercastrate'), expected('tal_rasha_s_wrappings', [TAL[0], TAL[1], TAL[3]], ['cast1', 'cast2', 'cast3']));
    assert.equal(delta(TAL, 'item_fastercastrate'), expected('tal_rasha_s_wrappings', TAL, ['cast1', 'cast2', 'cast3']));
    assert.ok(delta(TAL, 'item_fastercastrate') >= 10, '4 件時審判項鍊的快速施法生效');
    assert.ok(delta(TAL, 'item_fastercastrate') > delta([TAL[0], TAL[1], TAL[3]], 'item_fastercastrate'));
  });
  t('全套加成：希弗柏全套（3 件）力量＋15、電抗＋25；缺一件不生效；摘要顯示 3/3', () => {
    const CIV = ["Civerb's Ward", "Civerb's Icon", "Civerb's Cudgel"];
    assert.equal(delta(CIV, 'strength'), expected('civerb_s_vestments', CIV, ['str'], true));
    assert.equal(delta(CIV, 'strength'), 15);
    assert.equal(delta(CIV.slice(0, 2), 'strength'), 0);
    const r = run(mk(CIV)); assert.deepEqual(r.sets.map((x) => [x.id, x.count, x.size, x.full]), [['civerb_s_vestments', 3, 3, true]]);
    const r2 = run(mk(CIV.slice(0, 2))); assert.equal(r2.sets[0].full, false); assert.deepEqual(r2.sets[0].activePieces, [2]);
  });
  t('套裝加成：同一件穿兩次只算一件；不同套裝各算各的；非套裝物品不受影響', () => {
    const one = mk(["Tal Rasha's Horadric Crest"]);
    assert.equal(run([...one, ...one]).sets[0].count, 1);
    assert.equal((run([...one, ...one]).stats.item_magicbonus ?? 0), 2 * (run(one).stats.item_magicbonus ?? 0), '重複件只有自身屬性相加，沒有套裝加成');
    const mixed = run(mk(["Tal Rasha's Horadric Crest", "Civerb's Ward"])); assert.equal(mixed.sets.length, 2); assert.ok(mixed.sets.every((x) => x.count === 1 && x.activePieces.length === 0));
    assert.deepEqual(run([]).sets, []);
  });
  t('套裝全穿：每個套裝穿滿後沒有新的未處理屬性，且套裝固定防禦有加進防禦', () => {
    for (const d of gameData.sets) {
      const names = setItems.filter((x) => x.set === d.id).map((x) => x.nameEn); const items = mk(names);
      const r = run(items); assert.equal(r.sets[0].full, true, d.nameEn);
      assert.deepEqual(r.unhandled.filter((x) => !KNOWN_UNDEFINED.has(x.code) && x.slot.startsWith('套裝：')), [], d.nameEn);
    }
    const WRAP = [...TAL, "Tal Rasha's Lidless Eye"];
    const items = mk(WRAP); const noSet = items.map((it) => ({ ...it, setId: undefined, setBonus: undefined }));
    assert.equal(run(items).defense - run(noSet).defense, expected('tal_rasha_s_wrappings', WRAP, ['ac'], true), '全套固定防禦 150 ＋ 各件在 2～5 件時的固定防禦');
    assert.ok(expected('tal_rasha_s_wrappings', WRAP, ['ac'], true) >= 150);
  });
}

// ── 斷點 ──
{
  const { BREAKPOINTS, bpStatus } = E;
  console.log('【FCR／FHR／FBR 斷點（社群表）】');
  const get = (kind, cls, id) => BREAKPOINTS[kind][cls].find((x) => (id ? x.id === id : true));
  t('斷點表結構：從 0% 開始、百分比嚴格遞增、影格不增加、兩個陣列等長；沒有術士資料', () => {
    for (const [kind, byClass] of Object.entries(BREAKPOINTS)) for (const [cls, tables] of Object.entries(byClass)) for (const tb of tables) {
      const id = `${kind}/${cls}/${tb.id}`;
      assert.equal(tb.thresholds[0], 0, id); assert.equal(tb.thresholds.length, tb.frames.length, id);
      for (let i = 1; i < tb.thresholds.length; i++) { assert.ok(tb.thresholds[i] > tb.thresholds[i - 1], `${id} 百分比`); assert.ok(tb.frames[i] <= tb.frames[i - 1] && tb.frames[i - 1] - tb.frames[i] <= 1, `${id} 影格`); }
    }
    for (const kind of ['fcr', 'fhr', 'fbr']) assert.equal(BREAKPOINTS[kind].war, undefined);
    assert.deepEqual(Object.keys(BREAKPOINTS.fcr).sort(), ['ama', 'ass', 'bar', 'dru', 'nec', 'pal', 'sor']);
  });
  t('斷點計算：魔法使一般法術 8%→13 影格、9%→12、62%→10、63%→9、105%→8、200%→7；下一格與差距正確；超過最高仍是最高', () => {
    const sor = get('fcr', 'sor', 'regular');
    for (const [v, f] of [[0, 13], [8, 13], [9, 12], [19, 12], [20, 11], [62, 10], [63, 9], [104, 9], [105, 8], [200, 7], [999, 7], [-5, 13]]) assert.equal(bpStatus(sor, v).frames, f, `FCR ${v}`);
    assert.deepEqual(bpStatus(sor, 95).next, { threshold: 105, frames: 8, missing: 10 });
    assert.equal(bpStatus(sor, 200).next, undefined);
    assert.equal(bpStatus(sor, 95.9).current, 63, '小數捨去');
  });
  t('斷點與 DiabloBytes 的常用目標一致：魔法使 63%＝9 影格、死靈法師 125%＝9、聖騎士 75%＝10 與 125%＝9、野蠻人 63%＝9、刺客 102%＝10', () => {
    assert.equal(bpStatus(get('fcr', 'sor', 'regular'), 63).frames, 9); assert.equal(bpStatus(get('fcr', 'nec', 'normal'), 125).frames, 9);
    assert.equal(bpStatus(get('fcr', 'pal'), 75).frames, 10); assert.equal(bpStatus(get('fcr', 'pal'), 125).frames, 9);
    assert.equal(bpStatus(get('fcr', 'bar'), 63).frames, 9); assert.equal(bpStatus(get('fcr', 'ass'), 102).frames, 10);
  });
  t('其他斷點：魔法使 FHR 142%→6 影格；狼人 FHR 86%→3；人形德魯伊 FBR 52%→6；來源缺漏補上的最後一格有標示', () => {
    assert.equal(bpStatus(get('fhr', 'sor'), 142).frames, 6); assert.equal(bpStatus(get('fhr', 'dru', 'wolf'), 86).frames, 3); assert.equal(bpStatus(get('fbr', 'dru', 'human'), 52).frames, 6);
    const inferred = ['fhr/dru/other', 'fhr/nec/normal', 'fhr/pal/spear'];
    for (const id of inferred) { const [k, c, i] = id.split('/'); assert.equal(get(k, c, i).inferredLast, true, id); assert.equal(get(k, c, i).frames.at(-1), 4, id); }
  });
}

// ── 練等場景（等級差經驗倍率）──
{
  const { levelDiffRatio, lateLevelFactor, levelingRows, LATE_LEVEL_FACTOR, AREAS } = E;
  console.log('【練等場景】');
  t('等級差倍率：差 0～5 級全額；低 6～9 級 81／62／43／24%、低 10 級以上 5%（對照 Arreat Summit 表）', () => {
    for (const [c, m, r] of [[40, 40, 1], [40, 35, 1], [40, 34, 0.81], [40, 33, 0.62], [40, 32, 0.43], [40, 31, 0.24], [40, 30, 0.05], [40, 1, 0.05], [80, 70, 0.05]]) assert.equal(levelDiffRatio(c, m), r, `角色 ${c} 怪物 ${m}`);
  });
  t('怪物高於角色：25 級以上是角色等級÷怪物等級；25 級以下依表（高 1～5 級全額，6～9 級 88／68／36／15%，10 級以上 2%）', () => {
    assert.equal(levelDiffRatio(40, 50), 0.8); assert.equal(levelDiffRatio(25, 26), 25 / 26); assert.equal(levelDiffRatio(90, 99), 90 / 99);
    for (const [m, r] of [[15, 1], [20, 1], [21, 0.88], [22, 0.68], [23, 0.36], [24, 0.15], [25, 0.02], [40, 0.02]]) assert.equal(levelDiffRatio(15, m), r, `角色 15 怪物 ${m}`);
  });
  t('70 級以上的固定折扣：69 級以下 1、70 級 95.31%、85 級 25%、98 級 0.59%，逐級遞減', () => {
    assert.equal(lateLevelFactor(1), 1); assert.equal(lateLevelFactor(69), 1); assert.equal(lateLevelFactor(70), 0.9531); assert.equal(lateLevelFactor(85), 0.25); assert.equal(lateLevelFactor(98), 0.0059);
    for (let l = 70; l < 98; l++) assert.ok(LATE_LEVEL_FACTOR[l] > LATE_LEVEL_FACTOR[l + 1], `${l} 級`);
    assert.equal(Object.keys(LATE_LEVEL_FACTOR).length, 29);
  });
  t('場景清單：只列該難度有怪物與怪物等級的場景，依倍率由高到低；倍率隨角色等級合理移動', () => {
    for (const d of [0, 1, 2]) {
      const rows = levelingRows(AREAS, 60, d);
      assert.ok(rows.length > 20, `難度 ${d} 只有 ${rows.length} 個`);
      for (const r of rows) { assert.ok(r.area.mon[d].length > 0 && r.mlvl === r.area.mlvl[d] && r.ratio > 0 && r.ratio <= 1); }
      for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].ratio >= rows[i].ratio, '沒有由高到低');
    }
    // 惡夢 60 級、地獄 60 級：該難度場景等級的範圍不同，全額經驗場景數也不同
    const full = (c, d) => levelingRows(AREAS, c, d).filter((r) => r.ratio >= 1).length;
    assert.ok(full(5, 0) > 0, '普通 5 級應有全額場景'); assert.equal(full(95, 0), 0, '普通 95 級不該有全額場景'); assert.ok(full(85, 2) > 0, '地獄 85 級應有全額場景');
    assert.ok(full(60, 1) > 0 || full(60, 2) > 0, '60 級在惡夢或地獄應有全額場景');
  });
}

// ── 打寶場景（階段 A：依流派避開免疫）──
{
  const { BUILD_ELEMENT, FARM_NOTE_AREA, farmingRows, BUILDS, AREAS, AREA_LEVELS_DATA, ELEMS } = E;
  console.log('【打寶場景】');
  t('每個流派都有主要元素（或明確標示混合）；沒有多的鍵；元素是合法的', () => {
    assert.deepEqual(Object.keys(BUILD_ELEMENT).sort(), BUILDS.map((b) => b.id).sort());
    for (const [id, e] of Object.entries(BUILD_ELEMENT)) assert.ok(e === null || ELEMS.includes(e), id);
    assert.equal(BUILD_ELEMENT['sor-blizzard'], 'cold'); assert.equal(BUILD_ELEMENT['pal-hammerdin'], 'magic'); assert.equal(BUILD_ELEMENT['ama-strafe'], 'physical');
  });
  t('備註對照：每個編號都是存在的場景，且「場景恐區」頁的場景等級等於該場景地獄難度的怪物等級', () => {
    for (const [nameEn, id] of Object.entries(FARM_NOTE_AREA)) {
      const cur = AREA_LEVELS_DATA.find((x) => x.nameEn === nameEn); assert.ok(cur, `場景恐區頁沒有 ${nameEn}`);
      const area = AREAS.find((a) => a.id === id); assert.ok(area, `編號 ${id} 不存在`);
      assert.equal(area.mlvl[2], cur.areaLevel, `${nameEn} ↔ ${area.nameEn}`);
    }
  });
  t('場景清單：地獄、怪物等級達標、有怪物；選了元素就依免疫比例由低到高；85 級場景是 83 級以上的子集', () => {
    const all = farmingRows(85, null); assert.ok(all.length >= 25, `${all.length}`);
    for (const r of all) { assert.ok(r.mlvl >= 85 && r.total > 0 && r.area.mon[2].length > 0); assert.equal(r.immune, 0); }
    const cold = farmingRows(85, 'cold'); assert.equal(cold.length, all.length);
    const share = (r) => r.immune / r.total;
    for (let i = 1; i < cold.length; i++) assert.ok(share(cold[i - 1]) <= share(cold[i]), '沒有由低到高');
    assert.ok(cold.some((r) => r.immune > 0) && cold.some((r) => r.immune === 0));
    assert.ok(farmingRows(83, null).length > all.length); assert.ok(farmingRows(75, null).length >= farmingRows(83, null).length);
    const ids = new Set(farmingRows(83, null).map((r) => r.area.id)); for (const r of all) assert.ok(ids.has(r.area.id));
    assert.ok(all.some((r) => r.note), '至少有一個場景帶備註');
  });
}

// ── 暗金升級 ──
{
  const { UPGRADE_RECIPES, UPGRADE_ROWS, upgradeRowOf, upgradeLevel, etherealAdvice, buildsUsing, MERC_PICKS, LEVEL_HIGH, LEVEL_MID } = E;
  console.log('【暗金升級】');
  t('四條升級配方：普通→擴充（武器 Ral＋Sol＋完美翡翠、防具 Tal＋Shael＋完美鑽石）、擴充→傳奇（武器 Lum＋Pul＋完美翡翠、防具 Ko＋Lem＋完美鑽石）；需求等級 +5／+7', () => {
    assert.equal(UPGRADE_RECIPES.length, 4);
    const key = (r) => `${r.kind}/${r.step}`; const by = Object.fromEntries(UPGRADE_RECIPES.map((r) => [key(r), r]));
    const names = (r) => r.inputs.map((i) => i.nameEn);
    assert.deepEqual(names(by['weapon/exceptional']), ['Ral Rune', 'Sol Rune', 'Perfect Emerald']); assert.deepEqual(names(by['armor/exceptional']), ['Tal Rune', 'Shael Rune', 'Perfect Diamond']);
    assert.deepEqual(names(by['weapon/elite']), ['Lum Rune', 'Pul Rune', 'Perfect Emerald']); assert.deepEqual(names(by['armor/elite']), ['Ko Rune', 'Lem Rune', 'Perfect Diamond']);
    assert.equal(by['armor/exceptional'].levelReq, 5); assert.equal(by['armor/elite'].levelReq, 7);
  });
  t('蛇魔法師之皮：海蛇皮甲→蛇龍皮甲；強化防禦 120% 使底材固定 maxac＋1：目前 127×2.2＝279、升級後 471×2.2＝1036、無形 floor(471×1.5)＝706×2.2＝1553；力量需求 43→84；需求等級 +7', () => {
    const r = upgradeRowOf('Skin of the Vipermagi');
    assert.equal(r.from.nameEn, 'Serpentskin Armor'); assert.equal(r.to.nameEn, 'Wyrmhide'); assert.equal(r.fromTier, 'exceptional');
    assert.deepEqual(r.now, { min: 279, max: 279 }); assert.deepEqual(r.after, { min: 1036, max: 1036 }); assert.deepEqual(r.afterEth, { min: 1553, max: 1553 });
    const show = fs.readFileSync('src/components/codex/CubeCraftShowcase.tsx', 'utf8'); const hz = upgradeRowOf('Herald of Zakarum');
    assert.ok(show.includes(`從 ${r.now.max} 暴增至 ${r.after.max} 點`) && show.includes(`從 ${hz.now.min} ~ ${hz.now.max} 提升至 ${hz.after.min} ~ ${hz.after.max} 點`), '方塊工坊展示文字要與升級表計算一致');
    assert.deepEqual(r.reqStr, [43, 84]); assert.equal(r.levelReqAfter, r.levelReq + 7); assert.equal(r.level, 'high');
  });
  t('普通底材的暗金要升兩階：需求等級 +12；腰帶格數 12→16 算在提升幅度裡', () => {
    const m = upgradeRowOf('Magefist'); assert.equal(m.fromTier, 'normal'); assert.equal(m.to.tier, 'elite'); assert.equal(m.levelReqAfter, m.levelReq + 12);
    assert.equal(m.oneStep.base.tier, 'exceptional'); assert.equal(m.oneStep.levelReqAfter, m.levelReq + 5); assert.ok(m.oneStep.reqStr < m.reqStr[1]); assert.equal(upgradeRowOf('Skin of the Vipermagi').oneStep, undefined, '擴充底材沒有只升一階');
    const g = upgradeRowOf('Goldwrap'); assert.deepEqual(g.beltSlots, [12, 16]); assert.equal(g.level, 'high'); assert.match(g.reason.zh, /腰帶 \+4 格/);
  });
  t('提升幅度分級：防禦或傷害 +100 以上為大、+50 以上為中、其餘有限；腰帶 +4 格直接算大', () => {
    const mk = (g, slots) => ({ kind: 'armor', now: { min: 0, max: 0 }, after: { min: g, max: g }, beltSlots: slots });
    assert.equal(LEVEL_HIGH, 100); assert.equal(LEVEL_MID, 50);
    assert.equal(upgradeLevel(mk(100)).level, 'high'); assert.equal(upgradeLevel(mk(99)).level, 'mid'); assert.equal(upgradeLevel(mk(50)).level, 'mid'); assert.equal(upgradeLevel(mk(49)).level, 'low');
    assert.equal(upgradeLevel(mk(0, [12, 16])).level, 'high'); assert.equal(upgradeLevel(mk(0, [8, 12])).level, 'high'); assert.equal(upgradeLevel(mk(0, [12, 12])).level, 'low');
  });
  t('無形建議：傭兵一律建議；角色只有本身不可摧毀的才行，其餘因耐久減半且不能修理而不建議', () => {
    assert.equal(etherealAdvice({ indestructible: false }, 'merc').ok, true); assert.equal(etherealAdvice({ indestructible: true }, 'player').ok, true); assert.equal(etherealAdvice({ indestructible: false }, 'player').ok, false);
    assert.ok(etherealAdvice({ indestructible: true }, 'player').note); assert.equal(etherealAdvice({ indestructible: false }, 'player').note, undefined); assert.equal(etherealAdvice({ indestructible: false }, 'merc').note, undefined);
  });
  t('全部可升級暗金：升級後底材一定是傳奇、防禦不會變少（武器看平均傷害，最小或最大傷害單看可能變低，例如雷霆巨錘）、無形版比一般版高；本站流派範本用到的與傭兵推薦的都在裡面', () => {
    assert.ok(UPGRADE_ROWS.length >= 200, `${UPGRADE_ROWS.length}`);
    for (const r of UPGRADE_ROWS) {
      assert.equal(r.to.tier, 'elite', r.nameEn); assert.notEqual(r.from.tier, 'elite', r.nameEn); assert.ok(r.name && r.nameEn);
      assert.ok(r.kind === 'weapon' ? r.after.min + r.after.max >= r.now.min + r.now.max : r.after.max >= r.now.max && r.after.min >= r.now.min, `${r.nameEn} 升級後數值變少`); assert.ok(r.afterEth.max >= r.after.max && r.nowEth.max >= r.now.max, `${r.nameEn} 無形沒有比較高`);
    }
    for (const p of MERC_PICKS) { const r = upgradeRowOf(p.nameEn); assert.ok(r, `傭兵推薦 ${p.nameEn} 不在可升級清單`); assert.ok(r.type === 'tors' || r.type === 'helm', `${p.nameEn} 不是頭盔或護甲`); }
    const used = buildsUsing(); assert.ok(used.size >= 10, `${used.size}`);
    for (const [id, bs] of used) { assert.ok(UPGRADE_ROWS.some((r) => r.id === id), id); assert.ok(bs.length > 0); }
    assert.ok([...used.keys()].includes(upgradeRowOf('Skin of the Vipermagi').id));
  });
}

// ── 攻擊速度（IAS）──
{
  const { ANIMATIONS, ATTACK_CLASSES, BREAKPOINTS, effectiveRate, speedBonus, framesFor, animBreakpoints, attackResult, weaponAnimClass, siasOf, SIAS_SKILLS, gameData } = E;
  console.log('【攻擊速度（IAS）】');
  t('邊際遞減 EIAS＝floor(120×IAS÷(120+IAS))：0→0、40→30、100→54、200→75；速度加成夾在 −85～75', () => {
    for (const [v, e] of [[0, 0], [40, 30], [100, 54], [200, 75], [-10, 0], [40.9, 30]]) assert.equal(effectiveRate(v), e, `IAS ${v}`);
    assert.equal(speedBonus(200, 60, 0), 75); assert.equal(speedBonus(0, 0, 20), -20); assert.equal(speedBonus(0, -200, 0), -85);
  });
  t('影格公式（手算）：16 影格的動畫 0 加成→15；WSM +20→20；加成 17→13；加成 75→9；動畫速度 208（11 影格）→13', () => {
    const hand = (len, speed, b) => Math.ceil((len * 256) / Math.floor((speed * (100 + b)) / 100)) - 1;
    for (const [len, speed, b, want] of [[16, 256, 0, 15], [16, 256, -20, 20], [16, 256, 17, 13], [16, 256, 75, 9], [11, 208, 0, 13]]) {
      assert.equal(hand(len, speed, b), want, `手算 ${len}/${speed}/${b}`); assert.equal(framesFor([len, speed], b), want, `framesFor ${len}/${speed}/${b}`);
    }
  });
  t('同一組公式與遊戲動畫資料重現社群 FCR 斷點表（魔法使一般法術、死靈法師一般型態、亞馬遜弓）：社群表只列到實務上限，是我們算出的前段', () => {
    for (const [cls, id, rec] of [['sor', 'regular', ANIMATIONS.sor.SC.hth], ['nec', 'normal', ANIMATIONS.nec.SC.hth], ['ama', 'bow', ANIMATIONS.ama.SC.bow]]) {
      const tb = BREAKPOINTS.fcr[cls].find((x) => x.id === id); const mine = animBreakpoints(rec, 0, 0);
      assert.deepEqual(mine.slice(0, tb.thresholds.length).map((b) => b.ias), tb.thresholds, `${cls}/${id} 百分比`);
      assert.deepEqual(mine.slice(0, tb.frames.length).map((b) => b.frames), tb.frames, `${cls}/${id} 影格`);
    }
  });
  t('7 個職業都有 8 種武器類別的 A1 攻擊動畫；A1、A2 都有時影格數為正', () => {
    assert.deepEqual(Object.keys(ANIMATIONS).sort(), [...ATTACK_CLASSES].sort());
    for (const c of ATTACK_CLASSES) {
      for (const wc of ['hth', '1hs', '1ht', '2hs', '2ht', 'stf', 'bow', 'xbw']) assert.ok(ANIMATIONS[c].A1[wc]?.[0] > 0, `${c} A1 ${wc}`);
      for (const mode of ['A1', 'A2']) for (const rec of Object.values(ANIMATIONS[c][mode] ?? {})) assert.ok(rec[0] > 0 && rec[1] > 0);
    }
  });
  t('武器動作類別：大劍雙手→2hs、單手持握→1hs；手斧→1hs；弓→bow；雙爪不支援；空手→hth；防具不支援', () => {
    const by = (n) => gameData.bases.find((b) => b.nameEn === n);
    assert.equal(weaponAnimClass(by('Giant Sword')), '2hs'); assert.equal(weaponAnimClass(by('Giant Sword'), true), '1hs');
    assert.equal(weaponAnimClass(by('Hand Axe')), '1hs'); assert.equal(weaponAnimClass(by('Short Bow')), 'bow');
    assert.equal(weaponAnimClass(gameData.bases.find((b) => b.type === 'h2h')), undefined);
    assert.equal(weaponAnimClass(undefined), 'hth'); assert.equal(weaponAnimClass(gameData.bases.find((b) => b.kind === 'armor')), undefined);
    for (const b of gameData.bases.filter((x) => x.kind === 'weapon')) { const wc = weaponAnimClass(b); if (wc) assert.ok(ANIMATIONS.ama.A1[wc], `${b.nameEn} 的類別 ${wc}`); }
  });
  t('攻擊結果：亞馬遜單手武器 0 IAS→15 影格（25÷15 次／秒）、20 IAS→13；斷點由小到大、影格遞減；下一檔差距正確；聖騎士雙手劍 A1／A2 影格不同分成兩列', () => {
    const r0 = attackResult('ama', '1hs', 0, 0, 0); assert.equal(r0.rows.length, 1); assert.deepEqual(r0.rows[0].modes, ['A1', 'A2']);
    assert.equal(r0.rows[0].frames, 15); assert.ok(Math.abs(r0.rows[0].perSecond - 25 / 15) < 1e-9);
    const r20 = attackResult('ama', '1hs', 20, 0, 0); assert.equal(r20.eias, 17); assert.equal(r20.rows[0].frames, 13);
    const bps = r20.rows[0].breakpoints; assert.equal(bps[0].ias, 0);
    for (let i = 1; i < bps.length; i++) { assert.ok(bps[i].ias > bps[i - 1].ias); assert.ok(bps[i].frames < bps[i - 1].frames); }
    assert.equal(r20.rows[0].next.frames, 12); assert.equal(r20.rows[0].next.missing, r20.rows[0].next.ias - 20);
    const pal = attackResult('pal', '2hs', 0, 0, 0); assert.equal(pal.rows.length, 2); assert.deepEqual(pal.rows.map((x) => x.frames), [17, 18]);
    assert.equal(attackResult('ama', 'ht1', 0, 0, 0), undefined);
  });
  t('加成到達上限 75：capped，沒有下一檔；WSM 負值（快速武器）讓同樣 IAS 的影格更少', () => {
    const top = attackResult('sor', '1hs', 300, 0, 0); assert.equal(top.bonus, 75); assert.equal(top.capped, true); assert.equal(top.rows[0].next, undefined);
    const slow = attackResult('ama', '1hs', 0, 0, 10).rows[0].frames, fast = attackResult('ama', '1hs', 0, 0, -10).rows[0].frames;
    assert.ok(fast < slow, `${fast} < ${slow}`);
  });
  t('技能攻速：狂熱、狂亂連擊、速度爆發在 1～20 級都有值，隨等級不減，不超過 75', () => {
    for (const { skillEn } of SIAS_SKILLS) {
      let prev = 0;
      for (let lv = 1; lv <= 20; lv++) { const v = siasOf(skillEn, lv); assert.ok(v !== undefined && v >= prev && v <= 75, `${skillEn} Lv${lv}=${v}`); prev = v; }
      assert.ok(prev > 0, skillEn);
    }
    assert.equal(siasOf('No Such Skill', 1), undefined);
  });
}

// ── 屬性描述完整性 ──
{
  const { getCatalog, describeModifiers } = E;
  console.log('【屬性描述】');
  t('所有暗金／套裝／符文之語的屬性都有繁中描述（只有已知未定義的代碼例外），耐久度與鑲孔不再顯示成紅色未知行', () => {
    const bad = new Map();
    for (const e of getCatalog()) { if (e.kind === 'base') continue; for (const l of describeModifiers(e.mods, 1, 90)) if (!l.known) bad.set(l.text.split(' ')[0], (bad.get(l.text.split(' ')[0]) ?? 0) + 1); }
    assert.deepEqual([...bad.keys()].filter((k) => !KNOWN_UNDEFINED.has(k)), [], '未知描述：' + JSON.stringify([...bad]));
    const rake = getCatalog().find((x) => x.nameEn === 'Rakescar'); assert.ok(describeModifiers(rake.mods, 1, 90).some((l) => l.text === '+38 毒素傷害，時效 3 秒'), '毒素傷害＝每幀傷害×持續幀數÷256（128×75÷256≈38），持續 75 幀＝3 秒');
    const withSock = getCatalog().find((x) => x.kind === 'unique' && x.mods.some((m) => m.code === 'sock')); assert.ok(withSock, '資料裡有帶鑲孔的暗金');
    assert.ok(!describeModifiers(withSock.mods, 1, 90).some((l) => /sock/.test(l.text)));
  });
}

// ── 屬性描述：百科頁共用的轉譯（區間、合併、特殊屬性）──
{
  const { getCatalog, describeModifiers, describeRanges, describeEntry, evalCalc, GAME_SKILLS, synergySources } = E;
  const cat = getCatalog(); const by = (n) => cat.find((x) => x.nameEn === n);
  const txt = (e, ranged = false) => (ranged ? describeRanges(e.mods) : describeModifiers(e.mods, 1, 90)).map((l) => l.text);
  console.log('【屬性描述：百科用】');
  t('怪物逃跑％依 descfunc 5 換算（遊戲以 128 為 100%）：怒號長牙 33→25%、鐵刺棒 96→75%', () => {
    assert.ok(txt(by('Howltusk')).includes('+25% 機率擊中使怪物逃跑'));
    assert.ok(txt(by('Steelgoad')).includes('+75% 機率擊中使怪物逃跑'));
  });
  t('技能參數為技能 id 時顯示技能名稱：不死皇冠 +3 骷髏專精、地獄火炬觸發火焰風暴', () => {
    assert.ok(txt(by('Undead Crown')).some((l) => l === '+3 至骷髏專精 （只限死靈法師）'), txt(by('Undead Crown')).join('|'));
    assert.ok(txt(by('Hellfire Torch')).some((l) => /等級 10 火焰風暴/.test(l)), txt(by('Hellfire Torch')).join('|'));
  });
  t('觸發技能、充能、靈氣、鑲孔、永不毀損、無形：不得出現 %d、代碼或「非數值屬性」', () => {
    for (const e of cat.filter((x) => x.kind !== 'base')) for (const l of describeModifiers(e.mods, 1, 90)) {
      if (!l.known) continue;
      assert.ok(!/%d|%s|非數值屬性|^[a-z-]+ \d|[+]\d+ \d+$/.test(l.text), e.nameEn + '：' + l.text);
    }
    assert.ok(txt(by('Spellsteel')).includes('等級 1 傳送術（20 次）'));
    assert.ok(txt(by('Crown of Ages')).includes('永不毀損') && txt(by('Crown of Ages')).includes('鑲孔（2）'));
  });
  t('最小／最大傷害成對合併；相同時寫成「+N」；四抗、四圍相同時合併', () => {
    assert.ok(txt(by('Stormspike')).includes('附加 1 - 120 電擊傷害'));
    assert.ok(txt(by('Coldkill')).includes('附加 80 - 100 冰寒傷害'));
    assert.deepEqual(describeModifiers([{ code: 'dmg-cold', par: 50, min: 40, max: 40 }]).map((l) => l.text), ['+40 冰寒傷害']); // 冷殺 3.4 以前的寫法
    assert.ok(txt(by('Veil of Steel')).includes('所有抗性 +50'));
    assert.ok(txt(by('Harlequin Crest')).includes('+2 所有屬性'));
  });
  t('百科用區間：下限～上限；依等級的屬性寫成算式（不假設角色等級）', () => {
    const r = txt(by('Tomb Reaver'), true);
    assert.ok(r.includes('+200-280% 傷害強化') && r.includes('鑲孔（1-3）') && r.includes('所有抗性 +30-50'), r.join('|'));
    assert.ok(txt(by('Harlequin Crest'), true).includes('+(1-148) 生命 （依角色等級而定） [1.5 * clvl]'));
  });
  t('多個來源的毒素傷害：每幀傷害相加、持續時間取平均（劇毒 273 點／6 秒）', () => {
    const rw = cat.find((x) => x.kind === 'runeword' && x.nameEn === 'Venom');
    const gem = E.gameData.gems; const mods = [...rw.mods, ...rw.sockets.flatMap((c) => gem.find((g) => g.code === c).weapon)];
    assert.ok(describeRanges(mods).some((l) => l.text === '+273 毒素傷害，時效 6 秒'), describeRanges(mods).map((l) => l.text).join('|'));
  });
  t('屬性代碼不分大小寫（Gethit-skill）；套裝全套的外觀狀態有文字', () => {
    const d = rd('uniques').find((x) => x.nameEn === "Defender's Bile"); assert.ok(d, '遊戲表有防禦者的膽汁'); const lines = describeModifiers(d.mods, 1, 90).map((l) => l.text);
    assert.ok(lines.some((l) => /被擊中時有 1% 機率施展等級 25 骸骨護甲/.test(l)), lines.join('|'));
    assert.equal(describeModifiers([{ code: 'state', par: 'fullsetgeneric', min: 1, max: 1 }]).map((l) => l.text)[0], '角色顯示光環效果');
  });
  t('計算式：結尾缺右括號、skill(名稱.parN／.lnXY)、pa10 簡寫；遊戲表所有協同式都能求值', () => {
    const ctx = { params: { 8: 4, 10: 3 }, lvl: 5, blvl: 5, skill: () => ({ lvl: 2, blvl: 2 }), skillParams: () => ({ 1: 10, 2: 5, 8: 6 }) };
    assert.equal(evalCalc("(skill('A'.blvl)*par8+skill('B'.blvl)*par8", ctx), 16);
    assert.equal(evalCalc("skill('A'.ln12)", ctx), 15); assert.equal(evalCalc("skill('A'.par8)", ctx), 6); assert.equal(evalCalc('pa10*2', ctx), 6);
    for (const g of GAME_SKILLS) for (const x of synergySources(g, {}).sources) assert.ok(!Number.isNaN(x.perPoint), `${x.skill.nameEn}→${g.nameEn}`);
  });
}

// ── 百科頁資料層：由遊戲資料表產生，且舊 id 不得失效 ──
{
  const { UNIQUE_ITEMS_DATA, SET_ITEMS_DATA, ALL_SET_PIECES, RUNEWORDS_DATA, BASE_ITEMS_DATA, RUNES_DATA, SKILLS_DATA, SYNERGY_RELATIONS, calculateSkillSynergies, SKILL_GRID_LAYOUT, CODEX_OVERLAY, normalizeItemQuery, GAME_SKILLS } = E;
  console.log('【百科頁資料層】');
  const ids = (a) => a.map((x) => x.id);
  t('各類 id 在類別內不重複；覆蓋層記錄的舊 id（聖杯存檔、社群別名使用）全部仍在資料裡', () => {
    for (const [label, list] of [['暗金', UNIQUE_ITEMS_DATA], ['套裝', SET_ITEMS_DATA], ['套裝件', ALL_SET_PIECES], ['符文之語', RUNEWORDS_DATA], ['底材', BASE_ITEMS_DATA]]) assert.equal(new Set(ids(list)).size, list.length, label + ' id 重複');
    const has = (list, o) => Object.values(o).filter((v) => v.id).every((v) => ids(list).includes(v.id));
    assert.ok(has(UNIQUE_ITEMS_DATA, CODEX_OVERLAY.uniques), '暗金舊 id'); assert.ok(has(ALL_SET_PIECES, CODEX_OVERLAY.setItems), '套裝件舊 id');
    assert.ok(has(SET_ITEMS_DATA, CODEX_OVERLAY.sets), '套裝舊 id'); assert.ok(has(RUNEWORDS_DATA, CODEX_OVERLAY.runewords), '符文之語舊 id'); assert.ok(has(BASE_ITEMS_DATA, CODEX_OVERLAY.bases), '底材舊 id');
    console.log(`    舊 id 對照：暗金 ${Object.keys(CODEX_OVERLAY.uniques).length}、套裝件 ${Object.keys(CODEX_OVERLAY.setItems).length}、套裝 ${Object.keys(CODEX_OVERLAY.sets).length}、符文之語 ${Object.keys(CODEX_OVERLAY.runewords).length}、底材 ${Object.keys(CODEX_OVERLAY.bases).length}`);
  });
  t('資料筆數：遊戲表全部掉落暗金／套裝／符文之語都收錄（排除任務物品與不掉落者）', () => {
    const gu = rd('uniques'); const quest = new Set(['Amulet of the Viper', 'Staff of Kings', 'Horadric Staff', 'Hell Forge Hammer', 'KhalimFlail', 'SuperKhalimFlail']);
    const expect = gu.filter((u) => CODEX_OVERLAY.uniques[u.id]?.id || (!quest.has(u.nameEn) && u.spawnable !== false)).length;
    assert.equal(UNIQUE_ITEMS_DATA.length, expect); assert.equal(ALL_SET_PIECES.length, rd('setItems').length); assert.equal(SET_ITEMS_DATA.length, rd('sets').length); assert.equal(RUNEWORDS_DATA.length, rd('runewords').length - 1); // 98 組：歇斯底里護甲版與武器版（狂躁）統一為一筆
    console.log(`    暗金 ${UNIQUE_ITEMS_DATA.length}、套裝 ${SET_ITEMS_DATA.length} 套／${ALL_SET_PIECES.length} 件、符文之語 ${RUNEWORDS_DATA.length}、底材 ${BASE_ITEMS_DATA.length}、符文 ${RUNES_DATA.length}`);
  });
  t('部位：底材類型屬珠寶系（含 Rainbow Facet 變體用的 cjw）的暗金一律歸在 jewel，不得落到預設的 weapon', () => {
    const jewels = UNIQUE_ITEMS_DATA.filter((u) => /Facet|Defender's|Guardian's|Protector's/.test(u.nameEn));
    assert.ok(jewels.length >= 14, '珠寶類暗金筆數 ' + jewels.length);
    assert.deepEqual(jewels.filter((u) => u.slot !== 'jewel').map((u) => u.nameEn), []);
  });
  t('符文之語：歇斯底里（Hustle）同時具備護甲／武器雙重組成與獨立屬性', () => {
    const rw = (n) => RUNEWORDS_DATA.find((r) => r.nameEn === n);
    assert.deepEqual(rw("Ancients' Pledge").attributes.filter((l) => /抗性/.test(l)).sort(), ['冰寒抗性 +43%', '毒素抗性 +48%', '火焰抗性 +48%', '電擊抗性 +48%'].sort());
    assert.deepEqual(rw('Spirit').runes, ['Tal', 'Thul', 'Ort', 'Amn']);

    const hustle = rw('Hustle');
    assert.ok(hustle, '歇斯底里存在');
    assert.equal(hustle.name, '歇斯底里');
    assert.deepEqual(hustle.allowedBases.sort(), ['武器', '護甲'].sort(), '歇斯底里可用底材同時具備武器與護甲');
    assert.ok(hustle.attributes.some((l) => l.includes('【護甲】')), '歇斯底里有【護甲】區塊');
    assert.ok(hustle.attributes.some((l) => l.includes('【武器】')), '歇斯底里有【武器】區塊');
    assert.ok(hustle.attributes.some((l) => l.includes('【共通】')), '歇斯底里有【共通】區塊');
    assert.ok(hustle.attributes.some((l) => l.includes('+65% 跑步 / 行走速度')), '護甲版跑速屬性');
    assert.ok(hustle.attributes.some((l) => l.includes('狂熱靈氣')), '武器版狂熱靈氣');
    assert.ok(hustle.attributes.some((l) => l.includes('速度爆發')), '武器版速度爆發');
    assert.ok(hustle.attributes.some((l) => l.includes('+10 敏捷')), '共通敏捷屬性');
  });

  t('符文之語底材分類看實際涵蓋的物品類型：3 孔長柄武器＝新月、怨恨、歇斯底里、劇毒、狂怒（與 d2r.world 一致）', () => {
    const names = (type, sockets) => RUNEWORDS_DATA.filter((r) => r.sockets === sockets && r.baseTypes.includes(type)).map((r) => r.nameEn).sort();
    assert.deepEqual(names('pole', 3), ['Crescent Moon', 'Fury', 'Hustle', 'Malice', 'Venom']);
    // 上位類別（武器、近戰武器）要涵蓋底下所有類型；專屬類型不能外溢
    for (const n of ['Malice', 'Fury', 'Venom']) assert.ok(RUNEWORDS_DATA.find((r) => r.nameEn === n).baseTypes.includes('pole'), n + ' 可鑲長柄武器');
    assert.ok(!RUNEWORDS_DATA.find((r) => r.nameEn === 'Malice').baseTypes.includes('bow'), '怨恨（近戰武器）不能鑲弓');
    assert.ok(RUNEWORDS_DATA.find((r) => r.nameEn === 'Venom').baseTypes.includes('bow'), '劇毒（武器）可鑲弓');
    assert.ok(!RUNEWORDS_DATA.find((r) => r.nameEn === 'Crescent Moon').baseTypes.includes('mace'), '新月不能鑲釘鎚');
    assert.ok(names('tors', 3).includes('Enigma') && !names('tors', 3).includes('Malice'), '護甲分類不含武器符文之語');
  });

  t('符文之語跨部位屬性分離：剛毅、精神、鳳凰、變化完整分區塊呈現', () => {
    const rw = (n) => RUNEWORDS_DATA.find((r) => r.nameEn === n);

    // 剛毅 (Fortitude)
    const fort = rw('Fortitude');
    assert.deepEqual(fort.allowedBases.sort(), ['武器', '護甲'].sort());
    assert.ok(fort.attributes.some((l) => l.includes('【護甲】') || l.includes('傷害降低 7')));
    assert.ok(fort.attributes.some((l) => l.includes('【武器】') || l.includes('+9 最小傷害')));

    // 精神 (Spirit)
    const spirit = rw('Spirit');
    assert.deepEqual(spirit.allowedBases.sort(), ['刀劍', '盾牌'].sort());
    assert.ok(spirit.attributes.some((l) => l.includes('【盾牌】') || l.includes('冰寒抗性 +35%')));
    assert.ok(spirit.attributes.some((l) => l.includes('【武器】') || l.includes('附加 1 - 50 電擊傷害')));

    // 鳳凰 (Phoenix)
    const phoenix = rw('Phoenix');
    assert.deepEqual(phoenix.allowedBases.sort(), ['武器', '盾牌'].sort());
    assert.ok(phoenix.attributes.some((l) => l.includes('【盾牌】') || l.includes('+50 生命')));
    assert.ok(phoenix.attributes.some((l) => l.includes('【武器】') || l.includes('無視目標防禦')));

    // 變化 (Metamorphosis)
    const meta = rw('Metamorphosis');
    assert.ok(meta.attributes.some((l) => l.includes('【狼之印記】')));
    assert.ok(meta.attributes.some((l) => l.includes('【熊之印記】')));
  });

  t('模擬器目錄：跨部位符文之語（剛毅、精神、鳳凰、飛龍、夢境、歇斯底里）在各相容槽位皆可選用', () => {
    const cat = E.getCatalog();
    const entriesOf = (n) => cat.filter((e) => e.nameEn === n && e.kind === 'runeword');

    // 剛毅：武器與胸甲
    const fortEntries = entriesOf('Fortitude');
    assert.ok(fortEntries.some((e) => e.slot === 'weapon'), '剛毅武器槽位可選');
    assert.ok(fortEntries.some((e) => e.slot === 'body'), '剛毅護甲槽位可選');

    // 精神：武器與盾牌
    const spiritEntries = entriesOf('Spirit');
    assert.ok(spiritEntries.some((e) => e.slot === 'weapon'), '精神武器槽位可選');
    assert.ok(spiritEntries.some((e) => e.slot === 'shield'), '精神盾牌槽位可選');

    // 鳳凰：武器與盾牌
    const phoenixEntries = entriesOf('Phoenix');
    assert.ok(phoenixEntries.some((e) => e.slot === 'weapon'), '鳳凰武器槽位可選');
    assert.ok(phoenixEntries.some((e) => e.slot === 'shield'), '鳳凰盾牌槽位可選');

    // 飛龍：護甲與盾牌
    const dragonEntries = entriesOf('Dragon');
    assert.ok(dragonEntries.some((e) => e.slot === 'body'), '飛龍護甲槽位可選');
    assert.ok(dragonEntries.some((e) => e.slot === 'shield'), '飛龍盾牌槽位可選');

    // 夢境：頭盔與盾牌
    const dreamEntries = entriesOf('Dream');
    assert.ok(dreamEntries.some((e) => e.slot === 'head'), '夢境頭盔槽位可選');
    assert.ok(dreamEntries.some((e) => e.slot === 'shield'), '夢境盾牌槽位可選');

    // 歇斯底里：護甲與武器
    const hustleEntries = cat.filter((e) => e.name.includes('歇斯底里') && e.kind === 'runeword');
    assert.ok(hustleEntries.some((e) => e.slot === 'body'), '歇斯底里護甲槽位可選');
    assert.ok(hustleEntries.some((e) => e.slot === 'weapon'), '歇斯底里武器槽位可選');
  });
  t('表頭行：防禦區間、無形物品 ×1.5 與需求 −10、盾牌依職業分組的格擋、投擲武器堆疊', () => {
    const u = (n) => UNIQUE_ITEMS_DATA.find((x) => x.nameEn === n).attributes;
    assert.ok(u('Duskdeep').includes('防禦：45-60'), u('Duskdeep').join('|')); // 全盔 23–26，強化防禦 30–50% → 底材 27：floor(27×1.3)+10＝45、floor(27×1.5)+20＝60
    assert.ok(u('Ghostflame').some((l) => /需要力量：55/.test(l)));
    assert.ok(u('Herald of Zakarum').some((l) => /^格擋機率：\d+%$/.test(l)), '職業專屬盾牌只列該職業的格擋');
    assert.ok(u('The Ward').filter((l) => /^格擋機率：/.test(l)).length === 3);
    assert.ok(u("Demon's Arch").some((l) => /^最大堆疊：/.test(l)) && !u("Demon's Arch").some((l) => /^耐久度/.test(l)));
  });
  t('舊 BuildPlanner／搜尋的社群別名全部對得到資料（目標 id 不得失效）', () => {
    const src = fs.readFileSync('src/utils/itemQueryNormalizer.ts', 'utf8'); const m = [...src.matchAll(/'([^']+)':\s*'([a-z0-9_]+)'/g)];
    const all = new Set([...ids(UNIQUE_ITEMS_DATA), ...ids(SET_ITEMS_DATA), ...ids(ALL_SET_PIECES), ...ids(RUNEWORDS_DATA), ...ids(BASE_ITEMS_DATA)]);
    assert.ok(m.length > 100, '別名表筆數'); assert.deepEqual([...new Set(m.map((x) => x[2]))].filter((id) => !all.has(id)), []);
    for (const [q, id] of [['軍帽', 'harlequin_crest'], ['soj', 'the_stone_of_jordan'], ['謎團', 'enigma']]) assert.equal(normalizeItemQuery(q)?.id, id, q);
  });
  t('技能：8 職業×3 樹×10 招；格位在 6×3 內且不重複；前置都能解析；協同端點存在；110 點預算＝引擎預算', () => {
    assert.equal(SKILLS_DATA.length, 8);
    const all = SKILLS_DATA.flatMap((c) => c.trees.map((tr) => { assert.equal(tr.skills.length, 10, c.characterClass + tr.name); return tr; }));
    assert.equal(all.length, 24); const sid = new Set(all.flatMap((tr) => tr.skills.map((s) => s.id))); assert.equal(sid.size, 240);
    for (const tr of all) { const seen = new Set(); for (const s of tr.skills) { const p = SKILL_GRID_LAYOUT[s.id]; assert.ok(p && p.row >= 0 && p.row <= 5 && p.col >= 0 && p.col <= 2, s.id); const k = p.row * 3 + p.col; assert.ok(!seen.has(k), '格位重複 ' + s.id); seen.add(k); for (const pre of s.prerequisites) assert.ok(sid.has(pre), s.id + '←' + pre); } }
    for (const r of SYNERGY_RELATIONS) assert.ok(sid.has(r.sourceId) && sid.has(r.targetId), r.sourceId + '→' + r.targetId);
    assert.equal(E.skillPointBudget(99, 3), 110);
    const fb = SKILLS_DATA.flatMap((c) => c.trees.flatMap((tr) => tr.skills)).find((s) => s.nameEn === 'Fire Ball'); const prof = calculateSkillSynergies(fb.id, { fire_bolt: 10 });
    assert.ok(prof.incoming.some((i) => i.skillId === 'fire_bolt' && i.percentPerPoint === 14 && i.totalPercent === 140), JSON.stringify(prof.incoming));
  });
  t('技能：每個舊技能（名稱、俗稱）仍能被搜尋到；遊戲表沒有依據的舊協同保留並標示', () => {
    const all = SKILLS_DATA.flatMap((c) => c.trees.flatMap((tr) => tr.skills));
    assert.ok(all.some((s) => (s.aliases ?? []).includes('冰彈')) && all.some((s) => (s.aliases ?? []).some((a) => /BO/.test(a))));
    assert.ok(all.filter((s) => s.details).length >= 200, '戰術解析');
    const legacy = SYNERGY_RELATIONS.filter((r) => /舊版資料/.test(r.displayText)); assert.equal(legacy.length, CODEX_OVERLAY.legacySynergies.length);
    assert.equal(GAME_SKILLS.length, 240);
  });
}

// ── 物品數值兩套：天梯與離線用 3.4 新值，線上非天梯用舊值（src/data/valueSet.ts）──
{
  console.log('【物品數值兩套】');
  // 模式在模組載入時決定，所以把同一份打包檔在「已選線上非天梯」的環境再載入一次
  globalThis.window = { localStorage: { getItem: (k) => (k === 'd2r_value_set' ? 'nonladder' : null) }, location: { pathname: '/' } };
  const O = await import(`${pathToFileURL(out).href}?nonladder`);
  delete globalThis.window;
  const nl = rd('nonLadder');
  const text = (M) => new Map([
    ...M.UNIQUE_ITEMS_DATA.map((u) => [`unique:${u.nameEn}`, [...u.attributes, u.requiredLevel].join('\n')]),
    ...M.RUNEWORDS_DATA.map((r) => [`runeword:${r.nameEn}`, [...r.attributes, ...r.allowedBases].join('\n')]),
    ...M.SET_ITEMS_DATA.flatMap((x) => [[`set:${x.nameEn}`, [...x.partialBonuses.map((b) => b.bonus), ...x.fullBonuses].join('\n')], ...x.pieces.map((p) => [`setItem:${p.nameEn}`, p.attributes.join('\n')])]),
  ]);
  const now = text(E); const old = text(O);
  t('預設是天梯與離線；兩套只差版本改動頁列的 24 筆 3.4 改動', () => {
    assert.equal(E.VALUE_SET, 'ladder'); assert.equal(O.VALUE_SET, 'nonladder');
    const diff = [...now.keys()].filter((k) => now.get(k) !== old.get(k)).sort();
    assert.deepEqual(diff, E.PATCH_NOTES.filter((p) => p.version === '3.4').map((p) => `${p.kind}:${p.nameEn}`).sort());
    assert.equal(diff.length, 24);
  });
  t('舊值檔的項目都存在，換回後與舊欄位相同；配裝目錄的項目與 id 兩套一致（存檔與分享連結通用）', () => {
    for (const kind of ['uniques', 'runewords', 'sets', 'setItems']) for (const id of Object.keys(nl[kind])) assert.ok(rd(kind).some((r) => r.id === id), id);
    assert.deepEqual(O.getCatalog().map((e) => e.id), E.getCatalog().map((e) => e.id));
    const veil = (M) => M.getCatalog().find((e) => e.nameEn === 'Veil of Steel').mods;
    assert.deepEqual(veil(O), nl.uniques.veil_of_steel_249.mods); assert.ok(veil(E).some((m) => m.code === 'allskills') && !veil(O).some((m) => m.code === 'allskills'));
    const full = (M) => M.gameData.sets.find((x) => x.nameEn === "Isenhart's Armory").full;
    assert.ok(full(E).some((m) => m.code === 'balance1') && !full(O).some((m) => m.code === 'balance1'));
  });
  t('永恆：屬性組展開成攻速、每級最大傷害與永不毀損；新值可用在弓弩，舊值只有近戰', () => {
    assert.match(now.get('runeword:Eternity'), /攻擊速度 \+30%/); assert.match(now.get('runeword:Eternity'), /\(3-297\) 最大傷害/); assert.match(now.get('runeword:Eternity'), /永不毀損/);
    const bases = (M) => M.eligibleBases(M.getCatalog().find((e) => e.nameEn === 'Eternity')).some((b) => b.ancestors.includes('miss'));
    assert.ok(bases(E) && !bases(O));
  });
  t('和官方公告一致：劍衛防禦 7–779（存檔上限 63）、刺穿者 4 秒修復 1 點；盜賊之弓列出冷霜箭或火焰箭', () => {
    assert.match(now.get('unique:Swordguard'), /\(7-779\) 防禦/); assert.match(old.get('unique:Swordguard'), /\(5-495\) 防禦/);
    assert.match(now.get('unique:The Impaler'), /每 4 秒修復 1 點耐久度/);
    assert.match(now.get("unique:Rogue's Bow"), /\+1-3 冷霜箭或火焰箭（只限亞馬遜）/);
  });
}

// ── 隨機屬性（暗黑火炬、奧姆斯長袍）與物品技能持續時間 ──
{
  const { getCatalog, buildEngineItem: bei, computeCharacter: cc, describeEntry, itemSkillSeconds } = E;
  console.log('【隨機屬性與物品技能】');
  const find = (nm) => getCatalog().find((e) => e.nameEn === nm && e.kind !== 'base');
  const run = (className, items) => cc(gameData, { className, level: 90, allocated: none, items, difficulty: 'normal' });
  t('暗黑火炬：+3 職業技能依目前職業計算（原本把職業編號當成數值、再加給聖騎士）', () => {
    const torch = bei({ entry: find('Hellfire Torch') }, 'charm0');
    for (const cls of ['Amazon', 'Sorceress', 'Paladin', 'Barbarian', 'Druid', 'Assassin']) {
      const r = run(cls, [torch]);
      assert.equal(r.skills.byClass[cls], 3, `${cls} 應 +3`);
      assert.deepEqual(Object.keys(r.skills.byClass), [cls], `${cls} 不應有其他職業的加成`);
    }
    assert.deepEqual(run('Sorceress', [bei({ entry: find('Annihilus') }, 'charm0')]).skills.byClass, {}, '殲滅小符沒有職業技能');
    assert.equal(run('Paladin', [torch]).unhandled.length, 0);
  });
  t('奧姆斯長袍：+3 隨機魔法使技能由使用者選；沒選就不計入（原本把技能編號當成 +60 級加給不存在的技能）', () => {
    const robe = find("Ormus' Robes");
    const none0 = run('Sorceress', [bei({ entry: robe }, 'body')]); assert.deepEqual(none0.skills.single, {}, '沒選技能不加');
    const pick = run('Sorceress', [bei({ entry: robe, randomSkill: 'Blizzard' }, 'body')]); assert.deepEqual(pick.skills.single, { Blizzard: 3 });
    const mod = robe.mods.find((m) => m.code === 'skill-rand'); assert.ok(mod.min <= 36 && mod.max >= 60);
    const ids = new Set(E.GAME_SKILLS.filter((x) => x.gameId >= mod.min && x.gameId <= mod.max).map((x) => x.charClass)); assert.deepEqual([...ids], ['sor'], '範圍內只有魔法使技能');
    assert.ok(E.GAME_SKILLS.some((x) => x.nameEn === 'Blizzard' && x.gameId >= mod.min && x.gameId <= mod.max));
  });
  t('隨機技能隨 Profile 存取（含驗證）', () => {
    const { toSavedData, fromSavedData, parseProfile, exportProfile, newProfile, SIM_PRESETS, stateFromPreset } = E;
    const snap = stateFromPreset(SIM_PRESETS.find((x) => x.id === 'sor-blizzard:bis')).snap;
    const withRobe = { ...snap, equipped: { ...snap.equipped, body: { entry: find("Ormus' Robes"), randomSkill: 'Blizzard' } } };
    const back = fromSavedData(JSON.parse(JSON.stringify(toSavedData(withRobe)))); assert.deepEqual(back.errors, []); assert.equal(back.snap.equipped.body.randomSkill, 'Blizzard');
    const bad = JSON.parse(exportProfile(newProfile('x', withRobe))); bad.data.equipped.body.randomSkill = 5; assert.equal(typeof parseProfile(JSON.stringify(bad)), 'string');
    const unknown = JSON.parse(exportProfile(newProfile('x', withRobe))); unknown.data.equipped.body.randomSkill = 'No Such Skill';
    assert.equal(fromSavedData(parseProfile(JSON.stringify(unknown)).data).snap.equipped.body.randomSkill, undefined, '不認得的技能名稱不還原');
  });
  t('掉落時抽一條的屬性：百科標明擇一並列出每種結果，數值與 propertygroups.txt 相同', () => {
    const groups = rd('rollGroups'); const of = (nm) => E.UNIQUE_ITEMS_DATA.find((u) => u.nameEn === nm);
    assert.deepEqual(groups['skilltab-war'].map((o) => [o.par, o.min, o.max]), [[21, 1, 1], [22, 1, 1], [23, 1, 1]]);
    const picks = (nm, l) => of(nm)[l === 'en' ? 'attributesEn' : 'attributes'].filter((x) => x.startsWith(l === 'en' ? 'One at random: ' : '隨機擇一：'));
    assert.deepEqual(picks('Wraithstep'), ['隨機擇一：+1 惡魔（只限術士）或 +1 邪異（只限術士）或 +1 混沌（只限術士）']);
    assert.deepEqual(picks('Wraithstep', 'en'), ['One at random: +1 to Demon (Warlock Only) or +1 to Eldritch (Warlock Only) or +1 to Chaos (Warlock Only)']);
    assert.deepEqual(picks('Opalvein'), ['隨機擇一：+3-5% 魔法技能傷害 或 +20-40% 傷害強化 或 +3-5% 火焰技能傷害 或 +3-5% 冰寒技能傷害 或 +3-5% 閃電技能傷害 或 +3-5% 毒素技能傷害']);
    const charms = E.UNIQUE_ITEMS_DATA.filter((u) => u.nameEn.startsWith('Renewed ')); assert.equal(charms.length, 6);
    for (const c of charms) for (const l of ['zh', 'en']) assert.deepEqual(picks(c.nameEn, l).map((x) => x.split(l === 'en' ? ' or ' : / ?或 /).length), [3, 2, 2, 2, 2], c.nameEn);
    assert.ok(of('Renewed Bone Break').attributes.includes('受到的物理傷害提高 10%'), '負的物理減傷寫成「提高」');
    // 機會不均等的只有破免的第四組（1：3：1），標出各條的機率；其餘各組不寫
    const weighted = Object.entries(groups).filter(([, l]) => l.some((o) => 'chance' in o)); assert.equal(weighted.length, 6);
    for (const [code, l] of weighted) { assert.match(code, /-Affix4$/); assert.deepEqual(l.map((o) => o.chance), [1, 3, 1], code); }
    for (const c of charms) for (const l of ['zh', 'en']) assert.deepEqual(picks(c.nameEn, l).map((x) => (x.match(/\d+(?=%）|% chance\))/g) ?? []).join()).filter(Boolean), ['20,60,20'], c.nameEn);
    for (const u of E.UNIQUE_ITEMS_DATA) for (const x of [...u.attributes, ...u.attributesEn]) assert.ok(!/-Affix|magdam-rand|skilltab-war/.test(x), `${u.nameEn}：${x}`);
  });
  t('掉落時抽一條的屬性：模擬器選了才計入，沒選不計入，提示框只顯示選中的那一條', () => {
    const boots = find('Wraithstep'); const ring = find('Opalvein'); const bow = find('Piercerib');
    const none0 = run('Warlock', [bei({ entry: boots }, 'boots'), bei({ entry: ring }, 'ring1')]); assert.deepEqual(none0.skills.byTab, {}); assert.deepEqual(none0.unhandled, []);
    for (const tab of [21, 22, 23]) assert.deepEqual(run('Warlock', [bei({ entry: boots, randomRoll: `skilltab:${tab}` }, 'boots')]).skills.byTab, { [tab]: 1 });
    const fire = (rollMax) => run('Sorceress', [bei({ entry: ring, randomRoll: 'extra-fire' }, 'ring1', rollMax)]).stats;
    assert.equal(fire(true).passive_fire_mastery, 5); assert.equal(fire(false).passive_fire_mastery, 3); assert.equal(fire(true).passive_cold_mastery, undefined);
    assert.equal(run('Sorceress', [bei({ entry: ring, randomRoll: 'dmg%' }, 'ring1')]).stats.item_maxdamage_percent, 40);
    assert.deepEqual(run('Amazon', [bei({ entry: bow, randomRoll: 'skill:Cold Arrow' }, 'weapon')]).skills.single, { 'Cold Arrow': 3 });
    const text = E.describeModifiers(E.applyRoll(boots.mods, 'skilltab:22'), 1, 90).map((l) => l.text); assert.ok(text.includes('+1 邪異（只限術士）') && !text.some((x) => /隨機擇一|惡魔|混沌/.test(x)));
    for (const e of getCatalog()) assert.ok(e.mods.filter((m) => E.rollOptions(m.code)).length <= 1, `${e.nameEn} 有兩組抽選，存檔只記得一個`);
  });
  t('抽選結果隨 Profile 存取（含驗證）；沒有這個欄位的舊存檔照常還原', () => {
    const { toSavedData, fromSavedData, parseProfile, exportProfile, newProfile, SIM_PRESETS, stateFromPreset } = E;
    const snap = stateFromPreset(SIM_PRESETS.find((x) => x.id === 'sor-blizzard:bis')).snap;
    const withRoll = (randomRoll) => ({ ...snap, equipped: { ...snap.equipped, boots: { entry: find('Wraithstep'), randomRoll } } });
    const back = (s) => fromSavedData(JSON.parse(JSON.stringify(s))); const saved = toSavedData(withRoll('skilltab:23'));
    assert.deepEqual(back(saved).errors, []); assert.equal(back(saved).snap.equipped.boots.randomRoll, 'skilltab:23');
    const old = JSON.parse(JSON.stringify(saved)); delete old.equipped.boots.randomRoll; assert.deepEqual(back(old).errors, []); assert.equal(back(old).snap.equipped.boots.randomRoll, undefined);
    const text = JSON.parse(exportProfile(newProfile('x', withRoll('skilltab:23')))); assert.equal(fromSavedData(parseProfile(JSON.stringify(text)).data).snap.equipped.boots.randomRoll, 'skilltab:23');
    text.data.equipped.boots.randomRoll = 5; assert.equal(typeof parseProfile(JSON.stringify(text)), 'string');
    text.data.equipped.boots.randomRoll = 'extra-fire'; assert.equal(fromSavedData(parseProfile(JSON.stringify(text)).data).snap.equipped.boots.randomRoll, undefined, '別件物品的結果不還原');
  });
  t('熊人／狼人印記的持續時間來自遊戲資料表（4500 影格 ÷ 25 ＝ 180 秒），不再寫死', () => {
    assert.equal(itemSkillSeconds('Mark of the Bear'), 180); assert.equal(itemSkillSeconds('mark of the wolf'), 180); assert.equal(itemSkillSeconds('Health Link'), 20);
    assert.equal(itemSkillSeconds('Nonexistent'), undefined);
    const raw = rd('itemSkills'); for (const [nm, v] of Object.entries(raw)) assert.equal(v.seconds, v.frames / 25, nm);
    const line = describeEntry({ stat: 'item_skillonattack', value: 10, level: 5, param: 'Mark of the Bear' }, 90);
    assert.match(line, /熊人變化的攻擊會賦予印記，持續 180 秒/);
  });
}

// ── 百科搜尋：帶說明文字的裝備名 ──
{
  const { normalizeItemQuery } = E;
  console.log('【百科搜尋：帶說明文字的裝備名】');
  t('裝備名後面接說明文字、括號在句中、有全形括號或【】時，仍能找到物品（原本只有「名稱 (英文)」結尾剛好是括號才行）', () => {
    const rf = (q) => normalizeItemQuery(q)?.id;
    for (const q of ['烏鴉之霜', 'Raven Frost', '烏鴉之霜 (Raven Frost)', '烏鴉之霜 (Raven Frost) 無法被凍結', '烏鴉之霜  (Raven Frost) 魔法屬性', '烏鴉之霜（Raven Frost）無法凍結', '烏鴉之霜 無法被凍結', '【烏鴉之霜】', '烏鴉之霜 (Raven Frost)\n⬩+150-250 準確率'])
      assert.equal(rf(q), 'raven_frost', JSON.stringify(q));
    assert.equal(rf('戰爭召喚 (Call to Arms) +1 全部技能'), 'call_to_arms'); assert.equal(rf('精神 (Spirit) 符文之語'), 'spirit');
    assert.equal(rf('巨骷髏/安頭')?.length > 0, true, '斜線二選一照舊');
    assert.equal(normalizeItemQuery('這不是任何物品的名字 (Not An Item)'), null);
    assert.equal(normalizeItemQuery(''), null);
  });
}

// ── 技能（遊戲技能表）──
{
  const { GAME_SKILLS, treesOf, skillByName, skillDamage, manaCost, synergySources, effectiveLevel, tabName, tabId, evalCalc, bracketValue, CLASS_CODES } = E;
  console.log('【技能：由遊戲技能表建立】');
  t('計算式求值：四則、par、skill()、min/max', () => {
    const ctx = { params: { 8: 5 }, lvl: 10, blvl: 8, skill: (n) => (n === 'A' ? { lvl: 3, blvl: 2 } : undefined) };
    assert.equal(evalCalc("(skill('A'.blvl)+skill('A'.lvl))*par8", ctx), 25);
    assert.equal(evalCalc('min(lvl,5)+max(1,2)*3', ctx), 11);
    assert.throws(() => evalCalc("skill('Zzz'.lvl)", ctx)); assert.throws(() => evalCalc('foo+1', ctx));
  });
  t('8 職業×3 樹×10 招，格位不重複，前置技能都存在且在同一職業', () => {
    for (const c of CLASS_CODES) {
      const trees = treesOf(c); assert.equal(trees.length, 3);
      for (const tr of trees) { assert.equal(tr.skills.length, 10, `${c}/${tr.page}`); assert.ok(tr.name && !/技能樹 \d/.test(tr.name), `${c} 樹名`);
        assert.equal(new Set(tr.skills.map((x) => `${x.row},${x.col}`)).size, 10); }
    }
    for (const s of GAME_SKILLS) for (const p of s.prereq) { const q = skillByName(p); assert.ok(q && q.charClass === s.charClass, `${s.nameEn}←${p}`); }
  });
  t('樹名與內容一致：術士（左→右）混沌、邪異、惡魔；魔法使 冰寒、閃電、火焰（寒冰彈在冰寒）', () => {
    assert.deepEqual(treesOf('war').map((x) => x.name), ['混沌', '邪異', '惡魔']); assert.deepEqual(treesOf('sor').map((x) => x.name), ['冰寒法術', '閃電法術', '火焰法術']);
    const nm = (c, i) => treesOf(c)[i].skills.map((x) => x.nameEn);
    assert.ok(nm('war', 0).includes('Miasma Bolt') && nm('war', 2).includes('Summon Goatman') && nm('sor', 0).includes('Blizzard') && nm('sor', 2).includes('Fire Bolt') && nm('pal', 2).includes('Smite') && nm('ama', 2).includes('Magic Arrow'));
  });
  t('裝備「技能樹」編號：撒卡蘭姆使者的 skilltab 9 ＝ 遊戲提示框「戰鬥技能（只限聖騎士）」；描述文字與截圖一致', () => {
    assert.equal(tabName(9), '戰鬥技能'); assert.equal(tabId('pal', 1), 9); assert.equal(tabName(tabId('sor', 1)), '火焰法術'); assert.equal(tabName(tabId('war', 3)), '混沌');
    const { describeModifiers } = E; const h = E.getCatalog().find((x) => x.nameEn === 'Herald of Zakarum');
    assert.ok(describeModifiers(h.mods, 1, 90).some((l) => l.text === '+2 戰鬥技能（只限聖騎士）'), describeModifiers(h.mods, 1, 90).map((l) => l.text).join('|'));
  });
  t('所有技能的傷害協同計算式都能求值（不得出現無法計算）', () => {
    const bad = [];
    for (const s of GAME_SKILLS) { const r = synergySources(s, {}); const syn = s.elem?.syn ?? s.phys?.syn; if (syn && Number.isNaN(r.totalPct)) bad.push(s.nameEn); }
    assert.deepEqual(bad, []);
  });
  // 術士傷害表（DiabloBytes，第三方單一來源；與遊戲表推導值逐級比對）
  const TBL = {
    'Miasma Bolt': ['1-2 2-3 3-4 4-5 5-6 6-7 7-8 8-9 9-10 10-11 11-12 12-13 13-14 14-15 15-16 16-17 17-19 19-21 20-23 22-25'],
    'Ring of Fire': ['6-10 12-17 18-24 24-31 30-38 36-45 42-52 48-59 56-68 64-77 72-86 80-95 88-104 96-113 104-122 112-131 122-142 132-153 142-164 152-175'],
    'Flame Wave': ['13-17 21-26 29-35 37-44 45-53 53-62 61-71 69-80 81-94 93-108 105-122 117-136 129-150 141-164 153-178 165-192 182-210 199-228 216-246 233-264'],
    'Abyss': ['20-40 23-44 26-48 29-52 32-56 35-60 38-64 41-68 47-76 53-84 59-92 65-100 71-108 77-116 83-124 89-132 98-144 107-156 116-168 125-180'],
  };
  for (const [name, [row]] of Object.entries(TBL)) {
    t(`${name} 第 1–20 級傷害與遊戲表推導值一致（無協同）`, () => {
      const sk = skillByName(name); const got = [];
      for (let L = 1; L <= 20; L++) { const d = skillDamage(sk, L, {}); got.push(`${d.min}-${d.max}`); }
      assert.equal(got.join(' '), row);
    });
  }
  t('Miasma Chain 傷害表（第 1、8、9、20 級）與魔力消耗（Miasma Bolt 第 1 級 2、第 20 級 11.5）', () => {
    const ch = skillByName('Miasma Chains'); const f = (L) => { const d = skillDamage(ch, L, {}); return `${d.min}-${d.max}`; };
    assert.deepEqual([f(1), f(8), f(9), f(20)], ['6-9', '20-23', '23-26', '56-59']);
    const mb = skillByName('Miasma Bolt'); assert.deepEqual([manaCost(mb, 1), manaCost(mb, 20)], [2, 11.5]);
  });
  t('協同：暴風雪（冰彈／冰風暴／冰尖柱各 20 點）＝ +300%，傷害依此放大', () => {
    const bl = skillByName('Blizzard'); const pts = { ice_bolt: 20, ice_blast: 20, glacial_spike: 20, blizzard: 20 };
    const r = synergySources(bl, pts); assert.equal(r.totalPct, 300); assert.equal(r.sources.length, 3);
    const lv = {}; for (const s of GAME_SKILLS) if (pts[s.id]) lv[s.nameEn] = { lvl: pts[s.id], blvl: pts[s.id] };
    const base = skillDamage(bl, 20, {}); const withSyn = skillDamage(bl, 20, lv);
    assert.equal(withSyn.min, Math.floor(bracketValue(bl.elem.min, 20) * 4)); assert.ok(withSyn.min > base.min * 3.9);
  });
  t('有效等級：只有至少 1 點硬點才吃裝備加成；協同不吃軟點', () => {
    const bl = skillByName('Blizzard'); const b = { all: 2, byClass: 1, byTab: { [tabId('sor', 3)]: 3 }, single: {} };
    assert.equal(effectiveLevel(bl, 0, b), 0); assert.equal(effectiveLevel(bl, 10, b), 16);
  });
}

// ── 專精、光環、技能點預算 ──
{
  const { skillByName, passiveMods, auraEffects, skillDamage, buffCandidates, applyBuffs, skillPointBudget, computeCharacter: cc, gameData: gd, itemFromRuneword: irw } = E;
  console.log('【專精、增益、技能點】');
  const zero = { all: 0, byClass: 0, byTab: {}, single: {} };
  t('專精（lnXY 線性）：火焰專精 1 級 30%、20 級 163%；閃電專精 20 級 278%；冰寒專精為穿透 20＋5/級', () => {
    const at = (id, n) => passiveMods({ [id]: n }, zero);
    assert.equal(at('fire_mastery', 1).mastery.fire, 30); assert.equal(at('fire_mastery', 20).mastery.fire, 163);
    assert.equal(at('lightning_mastery', 20).mastery.ltng, 278); assert.equal(at('cold_mastery', 20).pierce.cold, 115);
  });
  t('光環（lnXY）：Might 1 級 +40%、20 級 +230% 傷害；Concentration 20 級 +345%；Battle Orders 依資料 35＋3/級', () => {
    const v = (n, L, stat) => auraEffects(skillByName(n), L).find((e) => e.stat === stat).value;
    assert.equal(v('Might', 1, 'damagepercent'), 40); assert.equal(v('Might', 20, 'damagepercent'), 230);
    assert.equal(v('Concentration', 20, 'damagepercent'), 345); assert.equal(v('Battle Orders', 20, 'item_maxhp_percent'), 35 + 3 * 19);
  });
  t('dm（遞減）公式：依遊戲 skillcalc 的定義、整數運算。閃躲 1 級 18%、20 級 56%；致命攻勢 20 級 68%；自然抵抗 20 級 67%；神聖之盾 20 級格擋 +35%；救贖 20 級全抗 +109', () => {
    const pe = (n, L, stat) => E.passiveEffects(skillByName(n), L).find((e) => e.stat === stat).value;
    const ae = (n, L, stat) => auraEffects(skillByName(n), L).find((e) => e.stat === stat).value;
    assert.equal(pe('Dodge', 1, 'passive_dodge'), 18); assert.equal(pe('Dodge', 20, 'passive_dodge'), 56);
    assert.equal(pe('Critical Strike', 20, 'passive_critical_strike'), 68); assert.equal(pe('Natural Resistance', 20, 'fireresist'), 67);
    assert.equal(ae('Holy Shield', 20, 'toblock'), 35); assert.equal(ae('Salvation', 20, 'fireresist'), 109);
  });
  t('遊戲定義的函式：技能表裡出現的每個 lnXY／dmXY 都有定義（skillCalc.json 來自遊戲 skillcalc.txt）', () => {
    const defs = rd('skillCalc'); const used = new Set();
    const scan = (v) => { if (typeof v === 'string') for (const m of v.matchAll(/\b(ln|dm)\d\d\b/g)) used.add(m[0]); else if (v && typeof v === 'object') Object.values(v).forEach(scan); };
    rd('skills').forEach(scan);
    assert.ok(used.size >= 8, `用到的函式 ${[...used].join(',')}`);
    for (const k of used) assert.ok(defs[k], `skillCalc.json 缺少 ${k}`);
  });
  t('ln91／ln21／dm91 不是字面上的第 9／1、第 2／1 個參數，而是 par9／par10 與 par11／par12（遊戲定義）', () => {
    const ctx = (params, lvl) => ({ params, lvl, skill: () => undefined });
    assert.equal(E.evalCalc('ln91', ctx({ 9: 100, 10: 20, 1: 7 }, 5)), 100 + 4 * 20);
    assert.equal(E.evalCalc('ln21', ctx({ 11: 5, 12: 3, 1: 99, 2: 99 }, 3)), 5 + 2 * 3);
    assert.equal(E.evalCalc('dm91', ctx({ 9: 0, 10: 66 }, 20)), Math.trunc((110 * 20 * 66) / (100 * 26)));
  });
  t('整數運算：除法往零的方向捨去（7/2＝3、−7/2＝−3），和遊戲的計算式一致', () => {
    const ctx = { params: {}, skill: () => undefined };
    assert.equal(E.evalCalc('7/2', ctx), 3); assert.equal(E.evalCalc('-7/2', ctx), -3); assert.equal(E.evalCalc('10/4*4', ctx), 8);
  });
  t('別的技能的 dm：skill(\'X\'.dm34) 用那個技能的參數與等級', () => {
    const ctx = { params: {}, lvl: 1, skill: () => ({ lvl: 20, blvl: 20 }), skillParams: () => ({ 3: 0, 4: 40 }) };
    assert.equal(E.evalCalc("skill('Golem Mastery'.dm34)", ctx), Math.trunc((110 * 20 * 40) / (100 * 26)));
  });
  t('抗火被動：最大火焰抗性＝抗火硬點÷2（取整），公式引用自己的硬點', () => {
    const lv = E.skillLevelsFrom({ resist_fire: 5 }, zero);
    assert.equal(E.passiveEffects(skillByName('Resist Fire'), 5, lv).find((x) => x.stat === 'maxfireresist').value, 2);
    assert.equal(E.passiveEffects(skillByName('Resist Fire'), 20, E.skillLevelsFrom({ resist_fire: 20 }, zero)).find((x) => x.stat === 'maxfireresist').value, 10);
  });
  t('被動技能：自然抵抗計入四種抗性、抗火被動計入最大火焰抗性、提高速度計入技能跑速；閃躲只列出不計入', () => {
    const hard = { natural_resistance: 20, dodge: 20, resist_fire: 5, increased_speed: 20 };
    const ps = E.passiveSummary(hard, zero, E.skillLevelsFrom(hard, zero));
    const sum = (stat) => ps.self.filter((e) => e.stat === stat).reduce((a, e) => a + e.value, 0);
    for (const st of ['fireresist', 'coldresist', 'lightresist', 'poisonresist']) assert.equal(sum(st), 67, st);
    assert.equal(sum('maxfireresist'), 2); assert.equal(sum('skill_frw'), 43);
    const dodge = ps.lines.find((l) => l.stat === 'passive_dodge');
    assert.ok(dodge && dodge.applied === false && dodge.value === 56 && /閃躲近戰/.test(dodge.text), JSON.stringify(dodge));
    assert.ok(ps.lines.filter((l) => l.applied).every((l) => ['fireresist', 'coldresist', 'lightresist', 'poisonresist', 'maxfireresist', 'velocitypercent'].includes(l.stat)));
  });
  t('光環套用：神聖之盾→格擋、狂熱→技能攻速、活力→技能跑速、救贖→元素抗性', () => {
    const hard = { holy_shield: 20, fanaticism: 20, vigor: 20, salvation: 20 };
    const ap = applyBuffs(buffCandidates('pal', hard, zero, {}), E.skillLevelsFrom(hard, zero));
    const v = (stat) => ap.self.filter((e) => e.stat === stat).reduce((a, e) => a + e.value, 0);
    assert.equal(v('toblock'), 35); assert.equal(v('skill_ias'), 35); assert.equal(v('skill_frw'), 43); assert.equal(v('fireresist'), 109);
  });
  t('神聖之盾計入格擋：同一面盾牌，開啟神聖之盾後格擋機率提高', () => {
    const sh = gd.bases.find((b) => b.nameEn === 'Sacred Targe');
    const items = [{ slot: 'shield', baseCode: sh.code, mods: [] }];
    const base = { className: 'Paladin', level: 90, allocated: { str: 0, dex: 80, vit: 0, ene: 0 }, items };
    const off = cc(gd, base);
    const on = cc(gd, { ...base, extraStats: [{ stat: 'toblock', value: 35 }] });
    assert.ok(on.blockChance > off.blockChance, `${off.blockChance}→${on.blockChance}`);
    assert.equal(on.blockChance, Math.min(75, Math.floor(((sh.block + 35 + 30) * 85) / 180)));
  });
  t('自然抵抗進入角色抗性：開啟前後差 67 點（未截斷的值）', () => {
    const base = { className: 'Barbarian', level: 90, allocated: { str: 0, dex: 0, vit: 0, ene: 0 }, items: [] };
    const off = cc(gd, base); const on = cc(gd, { ...base, extraStats: [{ stat: 'fireresist', value: 67 }] });
    assert.equal(on.rawResist.fire - off.rawResist.fire, 67);
  });
  t('增益套用：Might 疊進武器傷害；Conviction 降低敵人抗性且取最大不疊加；戰爭召喚的 Battle Orders 計入生命', () => {
    const hard = { might: 20 }; const b = { all: 0, byClass: 0, byTab: {}, single: {} };
    const cands = buffCandidates('pal', { ...hard, conviction: 20 }, b, {});
    const might = cands.find((c) => c.skill.nameEn === 'Might'); const conv = cands.find((c) => c.skill.nameEn === 'Conviction');
    const ap = applyBuffs([might, conv]);
    assert.equal(ap.self.find((e) => e.stat === 'item_maxdamage_percent').value, 230);
    assert.ok(ap.enemyResReduction.fire > 0 && ap.enemyResReduction.cold === ap.enemyResReduction.fire);
    // 戰爭召喚（符文之語）給外職業的 Battle Orders：魔法使可勾選，並提高生命
    const entry = E.getCatalog().find((x) => x.nameEn === 'Call to Arms'); const item = E.buildEngineItem({ entry }, 'weapon');
    const r = cc(gd, { className: 'Sorceress', level: 90, allocated: { str: 0, dex: 0, vit: 0, ene: 0 }, items: [item] });
    const bo = buffCandidates('sor', {}, { all: r.skills.all, byClass: 0, byTab: {}, single: r.skills.single }, r.stats).find((c) => c.skill.nameEn === 'Battle Orders');
    assert.ok(bo && bo.level >= 1, 'CTA 應提供 Battle Orders');
    const ap2 = applyBuffs([bo]); const r2 = cc(gd, { className: 'Sorceress', level: 90, allocated: { str: 0, dex: 0, vit: 0, ene: 0 }, items: [item], extraStats: ap2.self });
    assert.ok(r2.life > r.life, `BO 後生命 ${r.life}→${r2.life}`);
  });
  t('技能點預算：等級−1＋每難度任務 4 點（魔物巢穴 1、拉瑪達 1、伊祖爾 2）', () => { assert.equal(skillPointBudget(90, 3), 89 + 12); assert.equal(skillPointBudget(1, 0), 0); });
  t('對目標抗性：傷害×(1−(抗性−穿透)/100)，抗性可被穿透壓到負值，上下限 ±100', () => {
    const bl = skillByName('Blizzard'); const base = skillDamage(bl, 20, {}, { targetRes: 50 }).target; const full = skillDamage(bl, 20, {}, { targetRes: 0 });
    assert.equal(base.min, Math.floor(full.min * 0.5)); const pierced = skillDamage(bl, 20, {}, { targetRes: 50, pierce: 70 }).target; assert.equal(pierced.res, -20);
    assert.equal(skillDamage(bl, 20, {}, { targetRes: 100 }).target.min, 0);
    assert.equal(skillDamage(bl, 20, {}, { masteryPct: 100 }).min, full.min * 2);
  });
}

console.log('【首頁分類磚：預先算好的小檔要和現在的資料一致】');
t('portalSummary.json 與 buildGearTiles(現在的資料) 一致（資料更新後要重跑 npm run data:portal）', () => {
  const fresh = JSON.parse(JSON.stringify(E.buildGearTiles({ uniques: E.UNIQUE_ITEMS_DATA, sets: E.SET_ITEMS_DATA, bases: E.BASE_ITEMS_DATA, runewords: E.RUNEWORDS_DATA, runes: E.RUNES_DATA })));
  const saved = JSON.parse(fs.readFileSync('src/data/codex/portalSummary.json', 'utf8'));
  assert.deepEqual(saved, { gearTiles: fresh, skills: E.buildSkillSummary(E.SKILLS_DATA) });
});
t('首頁分類磚的筆數就是資料筆數（暗金／套裝／符文之語／底材／符文）', () => {
  const saved = JSON.parse(fs.readFileSync('src/data/codex/portalSummary.json', 'utf8'));
  const count = (id) => saved.gearTiles.find((x) => x.id === id).count;
  assert.equal(count('items'), E.UNIQUE_ITEMS_DATA.length); assert.equal(count('sets'), E.SET_ITEMS_DATA.length);
  assert.equal(count('runewords'), E.RUNEWORDS_DATA.length); assert.equal(count('bases'), E.BASE_ITEMS_DATA.length); assert.equal(count('runes'), E.RUNES_DATA.length);
});

console.log('【物品描述不載入整份技能表：技能名稱表自帶職業】');
t('skillNames.json 的 charClass 與 skills.json 一致（職業技能 240 個都有，其餘沒有）', () => {
  const names = rd('skillNames'); const skills = rd('skills');
  const classOf = new Map(skills.map((x) => [x.gameId, x.charClass]));
  for (const n of names) assert.equal(n.charClass, classOf.get(n.gameId), `${n.nameEn} (#${n.gameId})`);
  for (const sk of skills) assert.ok(names.some((n) => n.gameId === sk.gameId), `skillNames 缺少職業技能 ${sk.nameEn}`);
});

console.log('【武器傷害：只有雙手欄位的武器】');
t('所有有傷害的武器底材都算得出武器傷害（含只有雙手欄位的 119 種：弓、弩、長柄、矛、大斧、錘、法杖）', () => {
  const miss = []; let n = 0; let only2h = 0;
  for (const b of gameData.bases.filter((x) => x.kind === 'weapon' && (x.maxDam !== undefined || x.maxDam2h !== undefined))) {
    n++; if (b.maxDam === undefined) only2h++;
    const r = bare('Barbarian', 90, none, [{ slot: 'weapon', baseCode: b.code, mods: [] }]);
    if (!r.weaponDamage || !(r.weaponDamage.max > 0)) miss.push(b.nameEn);
  }
  assert.deepEqual(miss, []); assert.ok(n >= 250 && only2h >= 100, `武器 ${n} 種，其中只有雙手欄位 ${only2h} 種`);
});
t('槍斧（只有雙手欄位 6–21）：傷害＝雙手值 ×（1＋力量加成%）', () => {
  const v = gameData.bases.find((b) => b.nameEn === 'Voulge');
  const r = bare('Barbarian', 90, none, [{ slot: 'weapon', baseCode: v.code, mods: [] }]);
  const pct = (v.strBonus * r.attributes.str + (v.dexBonus ?? 0) * r.attributes.dex) / 100;
  assert.equal(r.weaponDamage.min, Math.floor(v.minDam2h * (1 + pct / 100))); assert.equal(r.weaponDamage.max, Math.floor(v.maxDam2h * (1 + pct / 100)));
});

console.log('【傭兵（hireling.txt）】');
{
  const { HIRELINGS, hirelingById, mercBaseAt, mercBaseFromRow, computeMercenary, clampMercLevel, hirelingMinLevel, getCatalog, withBase, eligibleBases, toEquipped, buffCandidates, applyBuffs, skillByName, skillLevelsFrom, auraEffects } = E;
  const gd = E.gameData; const zero = { all: 0, byClass: 0, byTab: {}, single: {} };
  const merc = (id, level, items = []) => computeMercenary(gd, { hireling: hirelingById(id), level, items });
  t('資料：36 組傭兵（第一幕 6、第二幕 15、第三幕 9、第五幕 6），每組至少一個等級檢查點，Id 都查得到', () => {
    assert.equal(HIRELINGS.length, 36);
    const byAct = {}; for (const h of HIRELINGS) byAct[h.act] = (byAct[h.act] ?? 0) + 1;
    assert.deepEqual(byAct, { 1: 6, 2: 15, 3: 9, 5: 6 });
    for (const h of HIRELINGS) { assert.ok(h.rows.length >= 1); for (const id of h.ids) assert.equal(hirelingById(id), h); }
    assert.deepEqual(hirelingById(25), hirelingById(24)); // 兩個完全相同的雙手劍野蠻人合併成一組
  });
  t('每級成長的單位由相鄰檢查點驗證：生命、命中、力量、敏捷、傷害從前一個檢查點外推，正好等於下一個檢查點', () => {
    let n = 0;
    for (const h of HIRELINGS) for (let i = 0; i + 1 < h.rows.length; i++) {
      const a = h.rows[i]; const b = h.rows[i + 1]; const x = mercBaseFromRow(a, b.level); n++;
      const where = `${h.subType} ${a.level}→${b.level}`;
      assert.equal(x.life, b.hp, `生命 ${where}`); assert.equal(x.ar, b.ar, `命中 ${where}`);
      assert.equal(x.str, b.str, `力量 ${where}`); assert.equal(x.dex, b.dex, `敏捷 ${where}`);
      assert.equal(x.damage.min, b.dmgMin, `最小傷害 ${where}`); assert.equal(x.damage.max, b.dmgMax, `最大傷害 ${where}`);
      // 防禦與抗性在檢查點之間有幾點不連續（資料表本身如此），只要求落在合理範圍內
      assert.ok(Math.abs(x.defense - b.def) / b.def < 0.1, `防禦 ${where}：${x.defense} vs ${b.def}`);
      for (const k of ['fire', 'cold', 'lightning', 'poison']) assert.ok(Math.abs(x.resist[k] - b.res[k][0]) <= 2, `抗性 ${k} ${where}`);
    }
    assert.ok(n >= 30, `比對了 ${n} 組相鄰檢查點`);
  });
  t('傭兵等級不能低於該難度的第一個檢查點；超過檢查點用每級成長外推', () => {
    const h = hirelingById(13); // 第二幕 地獄 反抗（檢查點只有 75）
    assert.equal(hirelingMinLevel(h), 75); assert.equal(clampMercLevel(h, 1), 75); assert.equal(clampMercLevel(h, 500), 99);
    const b75 = mercBaseAt(h, 75); const b85 = mercBaseAt(h, 85);
    assert.equal(b85.life, b75.life + 10 * h.rows[0].hpLvl); assert.equal(b85.rowLevel, 75);
    assert.deepEqual(mercBaseAt(h, 3), b75);
  });
  t('地獄 第二幕 反抗傭兵 75 級：原生光環是反抗，等級來自資料表', () => {
    const r = merc(13, 75); const expect = hirelingById(13).rows[0].skills.find((x) => x.nameEn === 'Defiance').level;
    const a = r.auras.find((x) => x.skill.nameEn === 'Defiance'); assert.ok(a && a.source === 'native' && a.level === expect, JSON.stringify(a && a.level));
    assert.ok(!r.auras.some((x) => x.skill.nameEn === 'Jab'));
  });
  t('裝備數值：+生命、+抗性、+防禦%、強化傷害都依公式計入；沒有裝備時等於基礎值', () => {
    const none = merc(35, 80); assert.equal(none.life, none.base.life); assert.equal(none.defense, none.base.defense);
    const helm = gd.bases.find((b) => b.nameEn === 'Shako' || b.nameEn === 'Cap');
    const item = { slot: 'head', baseCode: helm.code, mods: [{ code: 'hp', min: 50, max: 50 }, { code: 'res-all', min: 20, max: 20 }, { code: 'str', min: 10, max: 10 }] };
    const r = merc(35, 80, [item]);
    assert.equal(r.life, none.life + 50); assert.equal(r.rawResist.fire, none.rawResist.fire + 20); assert.equal(r.rawResist.poison, none.rawResist.poison + 20);
    assert.equal(r.str, none.str + 10);
    const own = E.itemOwnStats(gd, item, 80, { str: r.str, dex: r.dex });
    assert.equal(r.defense, none.defense + own.defense, '防禦＝基礎＋該件自身防禦（和玩家共用公式）');
  });
  t('抗性上限 75（加上最大抗性）；生命% 作用在（基礎＋固定加成）上', () => {
    const none = merc(35, 80);
    const cap = merc(35, 80, [{ slot: 'head', baseCode: 'cap', mods: [{ code: 'res-all', min: 200, max: 200 }] }]);
    assert.equal(cap.resist.fire, 75); assert.ok(cap.rawResist.fire > 75);
    const pct = merc(35, 80, [{ slot: 'body', baseCode: 'qui', mods: [{ code: 'hp', min: 100, max: 100 }, { code: 'hp%', min: 10, max: 10 }] }]);
    assert.equal(pct.life, Math.floor((none.base.life + 100) * 1.1));
  });
  t('武器傷害：用傭兵的力量與敏捷，無裝備武器時沒有；傭兵本身傷害另列', () => {
    const w = gd.bases.find((b) => b.nameEn === 'Voulge');
    const r = merc(35, 80, [{ slot: 'weapon', baseCode: w.code, mods: [{ code: 'dmg%', min: 100, max: 100 }] }]);
    assert.ok(r.weaponDamage && r.weaponDamage.min > 0 && r.weaponDamage.max >= r.weaponDamage.min);
    const statPct = ((w.strBonus ?? 0) * r.str + (w.dexBonus ?? 0) * r.dex) / 100;
    const maxBase = w.twoHanded && w.minDam2h !== undefined ? w.maxDam2h : w.maxDam; // 長柄武器的傷害在 maxDam；單手也能雙手持的才有 2h 欄位
    assert.equal(r.weaponDamage.max, Math.floor(maxBase * (1 + (100 + statPct) / 100)));
    assert.equal(merc(35, 80).weaponDamage, undefined); assert.ok(r.base.damage.max > 0);
  });
  t('無限（符文之語）裝在長柄武器上：傭兵得到信念光環 12 級；原生的力量光環也在', () => {
    const inf = getCatalog().find((e) => e.kind === 'runeword' && e.nameEn === 'Infinity');
    const base = eligibleBases(inf).find((b) => b.ancestors.includes('pole'));
    const item = toEquipped(withBase(inf, base.code), 'weapon', { roll: 1 });
    const r = merc(35, 85, [item]);
    const conv = r.auras.find((a) => a.skill.nameEn === 'Conviction'); assert.ok(conv && conv.source === 'item' && conv.level === 12, JSON.stringify(conv && conv.level));
    assert.ok(r.auras.some((a) => a.skill.nameEn === 'Might' && a.source === 'native'));
  });
  t('傭兵光環成為玩家的增益：恆啟用、獨立一列；同種光環取最高等級不疊加（信念降低敵人抗性取最大）', () => {
    const conv = skillByName('Conviction'); const might = skillByName('Might');
    const hard = { conviction: 20 };
    const cands = buffCandidates('pal', hard, zero, {}, [{ skill: conv, level: 12 }, { skill: might, level: 15 }]);
    const mc = cands.find((c) => c.rowId === 'merc:conviction'); const own = cands.find((c) => c.rowId === 'conviction');
    assert.ok(mc && mc.alwaysOn && mc.source === 'mercenary' && own && !own.alwaysOn, JSON.stringify(cands.map((c) => c.rowId)));
    const lv = skillLevelsFrom(hard, zero);
    const only = applyBuffs([mc], lv); const both = applyBuffs([mc, { ...own, alwaysOn: true }], lv); const mightOnly = applyBuffs([cands.find((c) => c.rowId === 'merc:might')], lv);
    assert.ok(both.enemyResReduction.fire > only.enemyResReduction.fire, '自己 20 級比傭兵 12 級高，取高者');
    const ownOnly = applyBuffs([{ ...own, alwaysOn: true }], lv);
    assert.deepEqual(both.enemyResReduction, ownOnly.enemyResReduction);
    assert.ok(mightOnly.self.some((e) => e.stat === 'item_maxdamage_percent'), '力量光環的傷害加成進入玩家數值');
  });
  t('存檔：傭兵狀態可存可還原；舊存檔沒有傭兵欄位照常載入；傭兵穿不合法的格子會被拒絕', () => {
    const ent = getCatalog().find((e) => e.kind === 'unique' && e.slot === 'head' && !e.classCode);
    const snap = { classCode: 'pal', level: 90, difficulty: 'hell', quests: { lifePotions: 3, anya: 3, lamEsen: 3, skillPts: 3 }, alloc: { str: 0, dex: 0, vit: 0, ene: 0 }, equipped: {}, charms: [], swap: 'I', skillPoints: {}, activeSkillId: '', buffsOn: {}, targetRes: 0, rollMax: true, merc: { on: true, id: 13, level: 80, equipped: { head: { entry: ent } } } };
    const text = E.exportProfile(E.newProfile('傭兵測試', snap));
    const back = E.parseProfile(text); assert.equal(typeof back, 'object', String(back));
    const re = E.fromSavedData(back.data); assert.deepEqual(re.errors, []);
    assert.ok(re.snap.merc.on && re.snap.merc.id === 13 && re.snap.merc.level === 80 && re.snap.merc.equipped.head.entry.id === ent.id);
    const { merc: _m, ...old } = snap; const oldText = E.exportProfile(E.newProfile('舊存檔', old));
    const oldBack = E.parseProfile(oldText); assert.equal(typeof oldBack, 'object'); assert.equal(E.fromSavedData(oldBack.data).snap.merc, undefined);
    const bad = JSON.parse(text); bad.data.merc.equipped = { ring1: bad.data.merc.equipped.head };
    assert.match(String(E.parseProfile(JSON.stringify(bad))), /傭兵不能穿戴/);
  });
}

console.log('【召喚物與計算式的完整度】');
{
  const { evalCalc, CalcError, GAME_SKILLS, skillByName, skillLevelsFrom, skillVars, petCount, passiveEffects, auraEffects, summonInfo, summonMonsterOf, SUMMON_MONSTERS } = E;
  const zero = { all: 0, byClass: 0, byTab: {}, single: {} };
  const ctx = (o = {}) => ({ params: {}, skill: () => undefined, ...o });
  t('比較與三元運算：遊戲表的寫法（lvl < 4）? 甲 : 乙，條件為真取前者；比較結果是 1／0', () => {
    assert.equal(evalCalc('(1 < 2) ? 5 : 7', ctx()), 5); assert.equal(evalCalc('(3 < 2) ? 5 : 7', ctx()), 7);
    assert.equal(evalCalc('(2 >= 2) + (2 <= 1) + (3 == 3) + (3 != 3)', ctx()), 2);
    const pet = '(lvl < 4) ?lvl:(2+lvl/3)'; // 骷髏戰士的數量算式
    assert.equal(evalCalc(pet, ctx({ lvl: 3 })), 3); assert.equal(evalCalc(pet, ctx({ lvl: 20 })), 8); assert.equal(evalCalc(pet, ctx({ lvl: 4 })), 3);
  });
  t('stat(\'X\'.accr) 是擁有者（玩家）的屬性；沒提供擁有者就算不出來，不當成 0。資料表沒填的參數格讀成 0（遊戲行為）', () => {
    assert.equal(evalCalc("stat('item_pierce_cold_immunity'.accr)", ctx({ stat: (n) => (n === 'item_pierce_cold_immunity' ? 20 : undefined) })), 20);
    assert.throws(() => evalCalc("stat('item_pierce_cold_immunity'.accr)", ctx()), CalcError);
    assert.equal(evalCalc("stat('x'.accr", ctx({ stat: () => 7 })), 7, '遊戲表有一條缺右括號（刀刃哨衛）');
    assert.equal(evalCalc('par7 + 5', ctx()), 5); assert.equal(evalCalc("skill('X'.par3)", ctx({ skill: () => ({ lvl: 1, blvl: 1 }), skillParams: () => ({}) })), 0);
  });
  t('技能衍生數值：骷髏戰士的 edmn（無元素類型但有 EMin 欄位）20 級＝0＋8×1＋4×2＝16；元素技能含協同；toht＝命中加成', () => {
    const rs = skillByName('Raise Skeleton'); const v = skillVars(rs, 20, skillLevelsFrom({ raise_skeleton: 20 }, zero));
    assert.equal(v.edmn, 16); assert.equal(v.edns, 16 * 256);
    const fa = skillByName('Fire Arrow'); const lv = skillLevelsFrom({ fire_arrow: 10 }, zero); const lv2 = skillLevelsFrom({ fire_arrow: 10, exploding_arrow: 10 }, zero);
    assert.ok(skillVars(fa, 10, lv2).edmn > skillVars(fa, 10, lv).edmn, '協同讓 edmn 變大');
    const en = skillByName('Enchant'); assert.equal(skillVars(en, 10, skillLevelsFrom({ enchant: 10 }, zero)).toht, (en.toHit ?? 0) + 9 * (en.levToHit ?? 0));
  });
  t('全職業被動／光環計算式的完整度：409 條裡算不出來的只剩 10 條（6 條本來就沒有計算式、其餘 4 條需要遊戲沒有公開的變數）；這個數字只能降不能升', () => {
    let total = 0; const bad = [];
    for (const s of GAME_SKILLS) {
      const levels = skillLevelsFrom({ [s.id]: 10 }, zero);
      for (const [lines, f] of [[s.auraStats, auraEffects], [s.passiveStats, passiveEffects]]) {
        if (!lines) continue;
        f(s, 10, levels, { owner: {} }).forEach((e, i) => { total++; if (!e.supported) bad.push(`${s.nameEn}:${lines[i].stat}`); });
      }
    }
    assert.equal(total, 409); assert.ok(bad.length <= 10, `算不出 ${bad.length} 條：${bad.join('、')}`);
  });
  t('召喚數量（petmax 算式）：骷髏 20 級 8 隻、靈狼 20 級 5 隻、烏鴉 20 級 5 隻、魔像 1 隻；32 個召喚技能有 30 個算得出', () => {
    const cnt = (n, L) => { const s = skillByName(n); return petCount(s, L, skillLevelsFrom({ [s.id]: L }, zero)); };
    assert.equal(cnt('Raise Skeleton', 20), 8); assert.equal(cnt('Raise Skeleton', 3), 3); assert.equal(cnt('Summon Spirit Wolf', 20), 5); assert.equal(cnt('Raven', 20), 5); assert.equal(cnt('Clay Golem', 20), 1);
    const sm = GAME_SKILLS.filter((s) => s.summonId); assert.equal(sm.length, 32);
    assert.ok(sm.filter((s) => petCount(s, 20, skillLevelsFrom({ [s.id]: 20 }, zero)) !== undefined).length >= 30);
  });
  t('骷髏戰士 20 級＋骷髏專精 20 級：生命 +160、固定傷害 +56、傷害強化 +119%（skill 表的計算式逐項算出），怪物基礎值生命 21', () => {
    const s = skillByName('Raise Skeleton'); const hard = { raise_skeleton: 20, skeleton_mastery: 20 };
    const info = summonInfo(s, 20, skillLevelsFrom(hard, zero), {}, 2);
    assert.equal(info.count, 8); assert.deepEqual(info.unsupported, []);
    assert.ok(info.lines.includes('生命 +160'), info.lines.join('|')); assert.ok(info.lines.some((l) => /^傷害 \+56/.test(l)), info.lines.join('|'));
    assert.ok(info.lines.some((l) => /\+119% 傷害強化/.test(l)), info.lines.join('|'));
    assert.ok(info.base.includes('生命 21'), info.base.join('|'));
  });
  t('繼承：靈狼繼承玩家的冰寒穿透免疫；玩家沒有就不列。魔像的怪物資料大小寫不同也找得到', () => {
    const s = skillByName('Summon Spirit Wolf'); const lv = skillLevelsFrom({ summon_spirit_wolf: 20 }, zero);
    assert.ok(summonInfo(s, 20, lv, { item_pierce_cold_immunity: 20 }, 2).inherited.length > 0);
    assert.equal(summonInfo(s, 20, lv, {}, 2).inherited.length, 0);
    const g = skillByName('Clay Golem'); assert.ok(summonMonsterOf(g), 'ClayGolem → claygolem');
    assert.ok(GAME_SKILLS.filter((x) => x.summonId && summonMonsterOf(x)).length >= 25 && SUMMON_MONSTERS.length === 31);
  });
  t('術士召喚物：ln91／ln21／dm91 在召喚技能上算得出（之前引用的是錯的參數）；沒有技能點或沒有召喚物的技能回傳 undefined', () => {
    const s = skillByName('Summon Goatman'); const lv = skillLevelsFrom({ summon_goatman: 20, demonic_mastery: 20 }, zero);
    const info = summonInfo(s, 20, lv, {}, 2); assert.ok(info && info.unsupported.length === 0 && info.lines.length >= 5, JSON.stringify(info && info.unsupported));
    assert.equal(summonInfo(skillByName('Fire Arrow'), 20, skillLevelsFrom({ fire_arrow: 20 }, zero), {}, 2), undefined);
    assert.equal(summonInfo(s, 0, lv, {}, 2), undefined);
  });
}

console.log('【怪物圖鑑與場景免疫（monstats／levels）】');
{
  const { MONSTERS, AREAS, ELEMS, monsterById, isImmune, resistOf, immunitiesOf, areasOfMonster, areaImmunity, areaLevel } = E;
  t('資料結構：每隻怪物有名稱、三個難度的等級與六種抗性（各 3 格），每個場景引用的怪物都存在', () => {
    assert.ok(MONSTERS.length >= 500 && AREAS.length >= 100, `${MONSTERS.length} 隻、${AREAS.length} 個場景`);
    for (const m of MONSTERS) {
      assert.ok(m.id && m.name && m.nameEn, m.id); assert.equal(m.levels.length, 3, m.id); assert.equal(m.drain.length, 3, m.id);
      for (const e of ELEMS) assert.equal(m.res[e].length, 3, `${m.id} ${e}`);
    }
    for (const a of AREAS) { assert.equal(a.mon.length, 3, a.nameEn); assert.ok(a.name, a.nameEn); for (const id of a.mon.flat()) assert.ok(monsterById(id), `${a.nameEn} 引用了不存在的怪物 ${id}`); }
  });
  t('資料表的值：安達莉爾地獄 火焰 −50（弱點）、閃電／冰寒／毒素 66、物理 66；首領旗標；玩家召喚物（骷髏、魔像…）與沒有中文名的陷阱、哨衛不收錄', () => {
    const an = monsterById('andariel');
    assert.deepEqual([an.res.fire[2], an.res.lightning[2], an.res.cold[2], an.res.poison[2], an.res.physical[2]], [-50, 66, 66, 66, 66]);
    assert.ok(an.boss && an.primeEvil && an.levels.join() === '12,49,75');
    for (const id of ['necroskeleton', 'claygolem', 'valkyrie', 'spiritwolf', 'turret1', 'lightningsentry', 'bladecreeper']) assert.equal(monsterById(id), undefined, id);
  });
  t('免疫：抗性 ≥100 才算（99 不算）；資料表沒填的抗性格是 0；吸取沒填保持 null 不當成 0', () => {
    assert.ok(isImmune(100) && isImmune(130) && !isImmune(99) && !isImmune(-50));
    const z = monsterById('zombie1'); assert.equal(resistOf(z, 'fire', 2), 0);
    assert.ok(MONSTERS.some((m) => m.drain.some((v) => v === null)), '有吸取沒填的怪物');
    const f = monsterById('fallen3'); assert.deepEqual(immunitiesOf(f, 2), ['fire']);
  });
  t('分類：殭屍屬亡靈、沉淪魔與安達莉爾屬惡魔（montype 的相等關係）', () => {
    assert.equal(monsterById('zombie1').kind, 'undead'); assert.equal(monsterById('fallen1').kind, 'demon'); assert.equal(monsterById('andariel').kind, 'demon');
  });
  t('場景免疫：地穴第一層（地獄）怪物等級 85，火焰、冰寒、閃電都有怪物免疫，物理／魔法／毒素沒有；免疫與可放心使用的元素互補', () => {
    const pit = AREAS.find((a) => a.nameEn === 'Pit Level 1'); assert.equal(areaLevel(pit, 2), 85);
    const info = areaImmunity(pit, 2);
    assert.deepEqual(info.immune, ['fire', 'lightning', 'cold']); assert.deepEqual(info.safe, ['physical', 'magic', 'poison']);
    assert.equal(info.immune.length + info.safe.length, 6); assert.equal(info.monsters.length, 4);
    for (const e of ELEMS) assert.equal(info.immuneCount[e], info.monsters.filter((m) => isImmune(resistOf(m, e, 2))).length);
  });
  t('場景英文顯示名：每個場景都有遊戲內的英文名；內部名稱（Hell1、Cellar of Pity）顯示成遊戲內名稱，沒有內部名稱的殘留', () => {
    const { areaNameEn } = E;
    for (const a of AREAS) assert.ok(a.nameEnUS && a.nameEnUS.trim(), `${a.nameEn} 沒有英文顯示名`);
    const by = (en) => [...AREAS, areasOfMonster('ancientbarb1')[0].area].find((a) => a.nameEn === en);
    for (const [en, shown] of [['Hell1', 'Abaddon'], ['Hell2', 'Pit of Acheron'], ['Hell3', 'Infernal Pit'], ['Cellar of Pity', 'Frozen River'], ['Rocky Summit', 'Arreat Summit'], ['Chaos Sanctum', 'The Chaos Sanctuary'], ['Pit Level 1', 'Pit Level 1']]) assert.equal(areaNameEn(by(en)), shown, en);
    assert.equal(areaNameEn({ nameEn: 'X' }), 'X', '沒有顯示名時退回內部名稱');
    for (const a of AREAS) assert.ok(!/^Hell\d$|^Pandemonium Run \d$/.test(areaNameEn(a)), `${a.id} 仍是內部名稱 ${areaNameEn(a)}`);
  });
  t('怪物英文顯示名：絕大多數怪物有遊戲內英文名；內部名稱（SpikeFiend、BrambleHulk）顯示成 Spike Fiend、Bramble Hulk，沒有駝峰式內部名稱的殘留', () => {
    const { monsterNameEn } = E;
    const missing = MONSTERS.filter((m) => !m.nameEnUS || !m.nameEnUS.trim());
    assert.ok(missing.length <= 2, `沒有英文顯示名：${missing.map((m) => m.id).join(', ')}`);
    for (const [id, shown] of [['quillrat2', 'Spike Fiend'], ['thornhulk2', 'Bramble Hulk'], ['minion5', 'Hell Spawn'], ['deathmauler3', 'Death Slasher'], ['willowisp8', 'Burning Soul'], ['andariel', 'Andariel']]) assert.equal(monsterNameEn(monsterById(id)), shown, id);
    assert.equal(monsterNameEn({ id: 'x', nameEn: 'Raw', name: '甲' }), 'Raw', '沒有顯示名時退回內部名稱');
    assert.equal(monsterNameEn({ id: 'x', nameEn: '', name: '甲' }), '甲', '兩者都沒有時退回中文名');
    // 遊戲自己的字串（RatMan Shaman）有中間大寫，是原文不是殘留；其餘不該有「小寫接大寫」的內部名稱寫法
    const camel = MONSTERS.filter((m) => /[a-z][A-Z]/.test(monsterNameEn(m)) && m.nameEnUS !== 'RatMan Shaman');
    assert.deepEqual(camel.map((m) => `${m.id}:${monsterNameEn(m)}`), []);
  });
  t('場景清單只列進得去、會隨機生怪的：沒有塔拉夏的密室與亞瑞特山巔；鑰匙開門的三處只在地獄；打寶與練等用同一份', () => {
    const { levelingRows, farmingRows } = E;
    const lists = [0, 1, 2].map((d) => [AREAS.filter((a) => a.mon[d].length).map((a) => a.id), levelingRows(AREAS, 60, d).map((x) => x.area.id)]);
    lists[2].push(farmingRows(75, null).map((x) => x.area.id));
    lists.forEach((l, d) => l.forEach((ids) => {
      for (const id of [73, 120]) assert.ok(!ids.includes(id), `難度 ${d} 不該有 ${id}`);
      for (const id of [133, 134, 135]) assert.equal(ids.includes(id), d === 2, `難度 ${d} 場景 ${id}`);
    }));
    assert.deepEqual(lists.map((l) => l[0].length), [121, 121, 124]);
    // 三位古代野蠻人的怪物卡仍要寫出沒在亞瑞特山巔
    for (const id of ['ancientbarb1', 'ancientbarb2', 'ancientbarb3']) assert.deepEqual(areasOfMonster(id).map((x) => [x.area.id, x.diffs.join()]), [[120, '0,1,2']]);
  });
  t('出現場景與場景清單互為反向：怪物的出現場景一定包含列出它的場景與難度', () => {
    let n = 0;
    for (const a of AREAS) a.mon.forEach((ids, d) => ids.forEach((id) => { n++; const hit = areasOfMonster(id).find((x) => x.area.id === a.id); assert.ok(hit && hit.diffs.includes(d), `${id} @ ${a.nameEn} ${d}`); }));
    assert.ok(n > 1500, `${n} 筆`);
  });
}


console.log('【詞綴寶典（magicprefix／magicsuffix／automagic）】');
{
  const { AFFIXES, AFFIX_KINDS, ITEM_TYPE_GROUPS, typeAncestry, affixAppliesToType, affixAvailableAt, affixesFor, weightShare, affixLines, affixClass, classZh, hasNegativeCharges, isUnknownType, itemTypeLabel, describeRanges } = E;
  const byId = (id) => AFFIXES.find((a) => a.id === id);
  t('資料完整性：id 不重複、每個詞綴至少一條屬性、權重為正、物品類型清單不為空、屬性說明沒有未知項也不是空的', () => {
    assert.equal(new Set(AFFIXES.map((a) => a.id)).size, AFFIXES.length);
    assert.deepEqual(AFFIX_KINDS.map((k) => AFFIXES.filter((a) => a.kind === k).length), [517, 474, 44]);
    for (const a of AFFIXES) {
      assert.ok(a.mods.length >= 1 && a.frequency > 0 && a.itypes.length >= 1 && Number.isInteger(a.level) && a.levelReq >= 0, a.id);
      const d = describeRanges(a.mods);
      assert.ok(d.length >= 1 && d.every((l) => l.known && !/undefined|NaN/.test(l.text)), `${a.id} ${a.nameEn}`);
      assert.deepEqual(affixLines(a), d.map((l) => l.text));
    }
  });
  t('物品類型繼承：大型護身符也是護身符與雜項、盾牌也是所有盾牌與所有防具、亞馬遜弓也是弓與武器；自己永遠包含在內', () => {
    assert.ok(['lcha', 'char', 'misc'].every((c) => typeAncestry('lcha').has(c)));
    assert.ok(['shie', 'shld', 'armo'].every((c) => typeAncestry('shie').has(c)));
    assert.ok(['abow', 'bow', 'miss', 'weap'].every((c) => typeAncestry('abow').has(c)));
    assert.ok(typeAncestry('nonexistent').has('nonexistent') && typeAncestry('nonexistent').size === 1);
  });
  t('適用判定：堅實（armo）可出現在盔甲、頭盔、盾牌，不會出現在戒指或刀劍', () => {
    const a = byId('p143');
    assert.equal(a.nameEn, 'Sturdy');
    for (const ty of ['tors', 'helm', 'shie', 'glov', 'boot', 'belt', 'circ']) assert.ok(affixAppliesToType(a, ty), ty);
    for (const ty of ['ring', 'amul', 'swor', 'jewl', 'lcha']) assert.ok(!affixAppliesToType(a, ty), ty);
  });
  t('排除類型：鈷藍（武器版）出現在刀劍但排除法球；護身符三種尺寸各只有自己的那一組數值', () => {
    const wep = byId('p354');
    assert.ok(affixAppliesToType(wep, 'swor') && !affixAppliesToType(wep, 'orb'));
    const cobalt = (ty) => affixesFor(ty, 99).filter((a) => a.nameEn === 'Cobalt' && a.kind === 'prefix');
    assert.deepEqual([cobalt('scha'), cobalt('mcha'), cobalt('lcha')].map((l) => l.map((a) => `${a.mods[0].min}-${a.mods[0].max}`)), [['8-9'], ['11-12'], ['21-25']]);
  });
  t('物品等級範圍：下限含、上限含；上限沒填＝不限', () => {
    const s = byId('p146'); // Glorious 防禦強化，最低物品等級 19
    assert.ok(!affixAvailableAt(s, s.level - 1) && affixAvailableAt(s, s.level) && affixAvailableAt(s, 99));
    const capped = AFFIXES.find((a) => a.maxLevel);
    assert.ok(affixAvailableAt(capped, capped.maxLevel) && !affixAvailableAt(capped, capped.maxLevel + 1) && affixAvailableAt(capped, capped.level));
  });
  t('資料表筆誤的類型代碼（staff、「ring 」）永遠不符合：燃燒不出現在法杖（staf）但出現在法球與項鍊；新星之盾不出現在戒指', () => {
    assert.ok(isUnknownType('staff') && isUnknownType('ring ') && !isUnknownType('staf'));
    const burning = byId('p445');
    assert.ok(burning.itypes.includes('staff') && !affixAppliesToType(burning, 'staf') && affixAppliesToType(burning, 'orb') && affixAppliesToType(burning, 'amul'));
    const nova = byId('s434');
    assert.ok(nova.itypes.includes('ring ') && !affixAppliesToType(nova, 'ring') && affixAppliesToType(nova, 'tors'));
  });
  t('權重占比：同種類、同物品類型、同物品等級的候選詞綴占比加總為 1；不適用的詞綴沒有占比', () => {
    for (const [ty, lv] of [['ring', 50], ['amul', 80], ['scha', 30], ['swor', 99]]) {
      for (const k of AFFIX_KINDS) {
        const pool = affixesFor(ty, lv, k);
        if (!pool.length) continue;
        const sum = pool.reduce((s, a) => s + weightShare(a, ty, lv), 0);
        assert.ok(Math.abs(sum - 1) < 1e-9, `${ty} ${lv} ${k} ${sum}`);
      }
    }
    assert.equal(weightShare(byId('p143'), 'ring', 99), undefined);
  });
  t('職業欄位：前綴／自動詞綴用 classspecific（造箭師＝亞馬遜）；後綴用 class＋classlevelreq（魔法箭之＝亞馬遜、等級需求 1）', () => {
    const f = byId('p430'); assert.equal(f.classOnly, 'ama'); assert.equal(affixClass(f), 'ama'); assert.equal(classZh('ama'), '亞馬遜');
    const m = byId('s458'); assert.equal(m.class, 'ama'); assert.equal(m.classLevelReq, 1); assert.equal(affixClass(m), 'ama');
    assert.ok(AFFIXES.filter((a) => a.classOnly).every((a) => a.kind !== 'suffix') && AFFIXES.filter((a) => a.class).every((a) => a.kind === 'suffix'));
  });
  t('充能數值為負的後綴 112 個，全部是職業專用後綴；一般詞綴不受影響', () => {
    const neg = AFFIXES.filter(hasNegativeCharges);
    assert.equal(neg.length, 112);
    assert.ok(neg.every((a) => a.kind === 'suffix' && a.class));
    assert.ok(!hasNegativeCharges(byId('p143')));
  });
  t('物品類型名稱與篩選清單：沿用裝備分類與底材資料的中文名；清單內每個類型都有詞綴、飾品含戒指／項鍊／三種護身符／珠寶', () => {
    assert.equal(itemTypeLabel('lcha'), '特大咒符'); assert.equal(itemTypeLabel('tors'), '盔甲'); assert.equal(itemTypeLabel('armo'), '所有防具'); assert.match(itemTypeLabel('staff'), /筆誤/);
    const codes = ITEM_TYPE_GROUPS.flatMap((g) => g.options.map((o) => o.code));
    assert.equal(new Set(codes).size, codes.length);
    for (const c of ['ring', 'amul', 'scha', 'mcha', 'lcha', 'jewl', 'tors', 'swor', 'staf', 'wand', 'orb', 'abow']) assert.ok(codes.includes(c), c);
    for (const c of codes) assert.ok(affixesFor(c).length > 0, `${c} 沒有任何詞綴`);
  });
}

console.log('【自訂飾品的遊戲內檢查（對照魔法詞綴表）】');
{
  const { checkCustomItem, statKey, CUSTOM_BASE_TYPE, CUSTOM_BASES, CUSTOM_AFFIXES, describeModifiers } = E;
  const chk = (baseCode, ...affixes) => checkCustomItem({ baseCode, affixes: affixes.map(([code, value]) => ({ code, value })) });
  t('底材對照：戒指＝ring、項鍊＝amul、小／大／特大護身符＝scha／mcha／lcha；每個自訂底材都有對照', () => {
    assert.deepEqual(['rin', 'amu', 'cm1', 'cm2', 'cm3'].map((c) => CUSTOM_BASE_TYPE[c]), ['ring', 'amul', 'scha', 'mcha', 'lcha']);
    for (const b of CUSTOM_BASES) assert.ok(CUSTOM_BASE_TYPE[b.code], b.code);
  });
  t('屬性比對用遊戲屬性而不是代碼字串：施法速度 cast1／cast2／cast3 是同一個屬性，職業技能各自不同', () => {
    assert.equal(statKey('cast1'), statKey('cast2')); assert.equal(statKey('cast2'), statKey('cast3'));
    assert.equal(statKey('swing1'), statKey('swing3')); assert.equal(statKey('move2'), statKey('move3'));
    assert.notEqual(statKey('ama'), statKey('sor')); assert.notEqual(statKey('block'), statKey('block2'));
  });
  t('戒指 +10% 施法速度：資料表的詞綴是「學徒之」只有 10，物品等級 ≥ 5；+11 超出、+30 生命要老虎之（物品等級 ≥ 51）', () => {
    const r = chk('rin', ['cast2', 10]);
    assert.equal(r.lines[0].verdict, 'ok'); assert.deepEqual(r.lines[0].ranges, [[10, 10]]);
    assert.equal(r.fit.quality, 'magic'); assert.equal(r.fit.minIlvl, 5);
    const bad = chk('rin', ['cast2', 11]); assert.equal(bad.lines[0].verdict, 'value'); assert.equal(bad.fit, undefined);
    const hp = chk('rin', ['hp', 30]); assert.equal(hp.fit.minIlvl, 51); assert.equal(hp.fit.rows[0].nameEn, 'of the Tiger');
  });
  t('戒指生命各階範圍（1–40）合併成一段；41 超出', () => {
    assert.deepEqual(chk('rin', ['hp', 1]).lines[0].ranges, [[1, 40]]);
    assert.equal(chk('rin', ['hp', 41]).lines[0].verdict, 'value');
  });
  t('這種飾品沒有的屬性：戒指沒有全技能、攻擊速度；護身符沒有職業技能', () => {
    assert.equal(chk('rin', ['allskills', 1]).lines[0].verdict, 'absent');
    assert.equal(chk('rin', ['swing2', 10]).lines[0].verdict, 'absent');
    assert.equal(chk('cm1', ['ama', 1]).lines[0].verdict, 'absent');
    assert.equal(chk('amu', ['ama', 1]).lines[0].verdict, 'ok');
  });
  t('個數上限：魔法最多 1 前綴＋1 後綴；稀有戒指可以三抗，護身符不行', () => {
    const ring = chk('rin', ['res-fire', 30], ['res-cold', 30], ['res-ltng', 30]);
    assert.equal(ring.fit.quality, 'rare'); assert.equal(ring.fit.rows.length, 3); assert.equal(ring.fit.minIlvl, 18);
    const charm = chk('cm2', ['res-fire', 11], ['res-cold', 11]);
    assert.equal(charm.fit, undefined); assert.match(charm.conflict, /護身符只會是魔法品質/);
    const eight = chk('amu', ...['hp', 'mana', 'str', 'dex', 'enr', 'res-fire', 'res-cold', 'res-ltng'].map((c) => [c, 10]));
    assert.equal(eight.fit, undefined); assert.match(eight.conflict, /個數超過上限|詞綴個數超過上限/);
  });
  t('單一詞綴與兩條能湊成一件的組合：特大護身符 +40 生命要 77 級；項鍊 +1 亞馬遜技能＋30% 魔法物品要 36 級', () => {
    const c = chk('cm3', ['hp', 40]); assert.equal(c.fit.minIlvl, 77); assert.equal(c.fit.quality, 'magic');
    const a = chk('amu', ['ama', 1], ['mag%', 30]); assert.equal(a.fit.quality, 'magic'); assert.equal(a.fit.minIlvl, 36);
    assert.deepEqual(a.fit.rows.map((r) => r.kind).sort(), ['prefix', 'suffix']);
  });
  t('測試用的範例「幸運小符」（+7% 魔法物品、+20 生命、+5% 全抗）在遊戲裡湊不出來：需要 2 個後綴', () => {
    const r = chk('cm1', ['mag%', 7], ['hp', 20], ['res-all', 5]);
    assert.ok(r.lines.every((l) => l.verdict === 'ok')); assert.equal(r.fit, undefined); assert.match(r.conflict, /後綴/);
  });
  t('沒有詞綴時只回傳空的逐條結果；任何一條超出或不存在時不做組合判定', () => {
    const e = chk('rin'); assert.deepEqual(e.lines, []); assert.equal(e.fit, undefined); assert.equal(e.conflict, undefined);
    const m = chk('rin', ['hp', 30], ['allskills', 1]); assert.equal(m.fit, undefined); assert.equal(m.conflict, undefined);
  });
  t('術士職業技能可以選：自訂詞綴清單含 war，描述為術士技能', () => {
    assert.ok(CUSTOM_AFFIXES.some((a) => a.code === 'war'));
    assert.match(describeModifiers([{ code: 'war', min: 1, max: 1 }], 1, 90)[0].text, /術士/);
  });
  t('所有自訂詞綴代碼、每種底材都能跑完檢查（不丟例外、不超出搜尋上限），單次檢查 50 ms 內', () => {
    for (const b of CUSTOM_BASES) for (const a of CUSTOM_AFFIXES) {
      const t0 = performance.now(); const r = chk(b.code, [a.code, 1]);
      assert.ok(['ok', 'absent', 'value'].includes(r.lines[0].verdict)); assert.ok(!r.undecided); assert.ok(performance.now() - t0 < 50, `${b.code} ${a.code}`);
    }
  });
}

console.log('【聖壇（shrines.txt）與經驗值表（experience.txt）】');
{
  const { SHRINES, SHRINE_TYPES, SHRINE_TYPE_ZH, durationSeconds, shrineSummary, EXP, MAX_LEVEL, expToReach, expForLevel, expBetween, progressOf } = E;
  const sh = (code) => SHRINES.find((s) => s.code === code);
  t('聖壇資料：22 種（不含空白的 None）、編號 1~22 不重複、每種有繁中名稱、類型與效果文字；三個標「(Not Used)」的保留並標記', () => {
    assert.equal(SHRINES.length, 22); assert.deepEqual(SHRINES.map((s) => s.code), Array.from({ length: 22 }, (_, i) => i + 1));
    for (const s of SHRINES) { assert.ok(s.name && s.nameEn && s.effect, String(s.code)); assert.ok(SHRINE_TYPES.includes(s.type) && SHRINE_TYPE_ZH[s.type]); assert.ok(shrineSummary(s).length > 0); }
    assert.deepEqual(SHRINES.filter((s) => s.unused).map((s) => s.code), [4, 5, 16]);
    assert.ok(SHRINES.filter((s) => !s.unused).every((s) => !/Not Used/.test(s.effect)));
  });
  t('增益聖壇：護甲 +100% 防禦持續 96 秒、抗火 +75% 持續 144 秒、技能 +2、經驗 +50%（資料表影格 ÷ 25）；非增益類不顯示持續秒數', () => {
    assert.equal(sh(6).name, '護甲聖壇'); assert.equal(shrineSummary(sh(6)), '防禦 +100%'); assert.equal(durationSeconds(sh(6)), 96);
    assert.equal(shrineSummary(sh(8)), '火焰抗性 +75%'); assert.equal(durationSeconds(sh(8)), 144);
    assert.equal(shrineSummary(sh(12)), '所有技能 +2'); assert.equal(shrineSummary(sh(15)), '擊殺怪物的經驗 +50%');
    assert.equal(shrineSummary(sh(7)), '物理傷害 +200%、命中率 +200%');
    assert.equal(durationSeconds(sh(19)), undefined); assert.equal(durationSeconds(sh(2)), undefined);
    for (const s of SHRINES.filter((x) => x.type === 'Booster')) assert.ok(durationSeconds(s) > 0, s.nameEn);
  });
  t('聖壇的最低場景等級與重置時間取自資料表：寶石聖壇 4、抗寒 26、抗電 32；增益類重置 5 分鐘、回復聖壇 2 分鐘', () => {
    assert.deepEqual([sh(18).levelMin, sh(9).levelMin, sh(10).levelMin], [4, 26, 32]);
    assert.equal(sh(6).reset, 5); assert.equal(sh(1).reset, 2);
  });
  t('經驗值表：0~99 級共 100 筆、嚴格遞增、1 級 500、99 級累計 3,837,739,017（與公開的 D2 經驗表一致）', () => {
    assert.equal(EXP.length, 100); assert.equal(MAX_LEVEL, 99); assert.equal(EXP[0], 0); assert.equal(EXP[1], 500); assert.equal(EXP[99], 3837739017);
    for (let i = 1; i < EXP.length; i++) assert.ok(EXP[i] > EXP[i - 1], String(i));
  });
  t('經驗值計算：單級＝相鄰累計之差、區間＝兩端累計之差且各單級加總相同；超出範圍夾在 0~99', () => {
    assert.equal(expForLevel(1), 500); assert.equal(expForLevel(99), EXP[99] - EXP[98]); assert.equal(expForLevel(0), 0); assert.equal(expForLevel(100), 0);
    let sum = 0; for (let l = 86; l <= 90; l++) sum += expForLevel(l); assert.equal(expBetween(85, 90), sum);
    assert.equal(expBetween(90, 85), 0); assert.equal(expToReach(150), EXP[99]); assert.equal(expToReach(-3), 0);
  });
  t('由累計經驗算等級：剛好在門檻是該級、差 1 是前一級；滿級後超出的算在滿級；進度與剩餘互補', () => {
    assert.equal(progressOf(0).level, 0); assert.equal(progressOf(499).level, 0); assert.equal(progressOf(500).level, 1);
    assert.equal(progressOf(EXP[50]).level, 50); assert.equal(progressOf(EXP[50] - 1).level, 49);
    const p = progressOf(EXP[80] + 1000); assert.equal(p.level, 80); assert.equal(p.into, 1000); assert.equal(p.into + p.remaining, expForLevel(81)); assert.equal(p.toMax, EXP[99] - EXP[80] - 1000);
    const m = progressOf(EXP[99] + 5); assert.equal(m.level, 99); assert.equal(m.remaining, 0); assert.equal(m.fraction, 1); assert.equal(m.toMax, 0);
  });
}

console.log('【傭兵寶典的資料表數值與手寫敘述】');
{
  const { HIRELINGS, mercBaseAt, hirelingMinLevel, MERCENARIES_DATA, skillByName, auraEffects, skillEffectText } = E;
  const descs = (act, diff) => HIRELINGS.filter((h) => h.act === act && h.difficulty === diff).map((h) => h.desc);
  t('傭兵寶典的四個分頁（第 1、2、3、5 幕）在資料表裡都有對應的類型，三個難度都雇得到', () => {
    assert.deepEqual(MERCENARIES_DATA.map((m) => m.act).sort(), [1, 2, 3, 5]);
    for (const m of MERCENARIES_DATA) for (const d of [1, 2, 3]) assert.ok(descs(m.act, d).length > 0, `第 ${m.act} 幕難度 ${d}`);
  });
  t('第二幕：普通只有祈禱、反抗、精準祝福；惡夢與地獄都是六種（再加荊棘、神聖冰凍、力量）', () => {
    const six = ['祈禱', '反抗', '精準祝福', '荊棘', '神聖冰凍', '力量'];
    assert.deepEqual(descs(2, 1).sort(), ['反抗', '祈禱', '精準祝福'].sort());
    assert.deepEqual(descs(2, 2).sort(), [...six].sort()); assert.deepEqual(descs(2, 3).sort(), [...six].sort());
  });
  t('第三幕冰寒型的技能是冰川之槍、寒冰甲、寒冰球，各難度各檢查點都沒有暴風雪', () => {
    const cold = HIRELINGS.filter((h) => h.act === 3 && h.desc === '冰寒');
    assert.equal(cold.length, 3);
    for (const h of cold) for (const r of h.rows) assert.deepEqual(r.skills.map((s) => s.nameEn).sort(), ['Chilling Armor', 'Glacial Spike', 'Ice Blast']);
  });
  t('各類型從最低等級到 99 級都算得出數值：生命、傷害不遞減，技能等級不遞減，沒有 NaN', () => {
    for (const h of HIRELINGS) {
      let prev;
      for (let lv = hirelingMinLevel(h); lv <= 99; lv += 7) {
        const b = mercBaseAt(h, lv);
        for (const v of [b.life, b.defense, b.ar, b.str, b.dex, b.damage.min, b.damage.max, ...Object.values(b.resist), ...b.skills.flatMap((s) => [s.level, s.chance])]) assert.ok(Number.isFinite(v), `${h.id} ${lv}`);
        assert.ok(b.damage.max >= b.damage.min && b.skills.length >= 1);
        if (prev) { assert.ok(b.life >= prev.life, `${h.id} ${lv} 生命`); b.skills.forEach((s, i) => assert.ok(s.level >= prev.skills[i].level, `${h.id} ${lv} 技能`)); }
        prev = b;
      }
    }
  });
  t('傭兵光環的每一行效果都有說法（沒有未翻譯的屬性代碼）：生命回復與反傷照原值註明單位未驗證，其他動作速度是百分比', () => {
    assert.equal(skillEffectText('hitpoints', 5376), '生命回復：5376（資料表原值，單位未驗證）');
    assert.equal(skillEffectText('thorns_percent', 1210), '反傷：1210（資料表原值，單位未驗證）');
    assert.equal(skillEffectText('other_animrate', -53), '其他動作速度：-53%');
    let n = 0;
    for (const h of HIRELINGS) for (const s of mercBaseAt(h, hirelingMinLevel(h)).skills.filter((x) => x.mode === 1)) {
      const sk = skillByName(s.nameEn); assert.ok(sk && sk.auraStats, s.nameEn);
      for (const l of auraEffects(sk, s.level)) { n++; assert.ok(l.supported && l.value !== undefined, `${s.nameEn} ${l.stat} 公式未支援`); assert.ok(skillEffectText(l.stat, l.value, 85), `${s.nameEn} ${l.stat}`); }
    }
    assert.ok(n >= 6);
  });
  t('傭兵寶典的手寫敘述與資料表一致：第二幕普通只列三種光環、惡夢與地獄列六種；第三幕冰寒型是冰川之槍、寒冰甲、寒冰球，整段第三幕敘述沒有暴風雪', () => {
    const a2 = MERCENARIES_DATA.find((m) => m.act === 2); const a3 = MERCENARIES_DATA.find((m) => m.act === 3);
    const [normal, upper] = a2.nativeAurasOrSkills;
    assert.ok(normal.includes('普通') && !normal.includes('惡夢') && !normal.includes('地獄'));
    assert.ok(['祈禱', '反抗', '精準祝福'].every((x) => normal.includes(x)) && ['荊棘', '神聖冰凍', '力量'].every((x) => !normal.includes(x)));
    assert.ok(upper.includes('惡夢與地獄') && upper.includes('六種') && ['荊棘', '神聖冰凍', '力量'].every((x) => upper.includes(x)));
    const cold = a3.nativeAurasOrSkills.find((x) => x.startsWith('冰寒型'));
    assert.ok(['冰川之槍', '寒冰甲', '寒冰球'].every((x) => cold.includes(x)));
    const all = JSON.stringify(a3); for (const bad of ['暴風雪', 'Blizzard', '冰風暴', '冰尖柱']) assert.ok(!all.includes(bad), bad);
  });
}

console.log('【底材級別用字：全站統一為「一般／進階／菁英」】');
{
  const { TIER_ZH, TIER_LABEL, TIER_META, TIER_QUALITY_ZH } = E;
  const want = ['一般', '進階', '菁英'];
  t('各處的級別用字一致，都是「一般／進階／菁英」（使用者指定；與遊戲字串 NormalQuality／ExceptionalQuality／EliteQuality 的「普通／卓越／精英」不同）', () => {
    for (const m of [TIER_ZH, TIER_LABEL, TIER_QUALITY_ZH]) assert.deepEqual([m.normal, m.exceptional, m.elite], want);
    assert.deepEqual(TIER_META.map((x) => x.label), want);
  });
  t('原始碼裡不再出現舊的級別用字「卓越」（遊戲資料檔、舊譯名別名檔除外；詞綴「卓越之」是遊戲詞綴名）', () => {
    const hits = [];
    const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (p.split(path.sep).join('/').endsWith('src/data/game')) continue; walk(p); } else if (/\.(ts|tsx|json)$/.test(f.name)) { const s = fs.readFileSync(p, 'utf8'); if (/卓越/.test(s) && !/termAliases\.ts$/.test(p) && !/data[\\/]codex[\\/]overlay\.json$/.test(p)) hits.push(p); } } };
    walk('src'); assert.deepEqual(hits, [], '級別用字請用「一般／進階／菁英」');
  });
}

console.log('【方塊配方：手寫文字對照遊戲 cubemain.txt】');
{
  const { CUBE_RECIPES_DATA, PROPS_GEMS_DATA, UBER_KEYS_ORGANS_DATA, CODEX_OVERLAY } = E;
  const cube = rd('cube');
  const byRow = (n, desc) => { const r = cube.find((x) => x.row === n); assert.ok(r, `cubemain 第 ${n} 列不存在或未啟用`); assert.match(r.description, desc, `cubemain 第 ${n} 列不是預期的配方（資料表更新後列號可能位移）`); return r; };

  // 遊戲側：輸入欄 → 材料記號（符文、寶石、珠寶）與數量；物品類型條件（"weap,nor,nos"…）不比對
  const add = (m, k, q) => m.set(k, (m.get(k) ?? 0) + q);
  const GEM_LETTER = { v: '紫', r: '紅', b: '藍', y: '黃', g: '綠', w: '鑽' };
  const gameTokens = (r) => {
    const m = new Map();
    for (const raw of r.inputs) {
      const [code, ...flags] = raw.replace(/"/g, '').split(',');
      const q = Number((flags.find((f) => f.startsWith('qty=')) ?? 'qty=1').slice(4));
      let x;
      if ((x = /^r(\d\d)$/.exec(code))) add(m, `符文${Number(x[1])}`, q);
      else if ((x = /^g([cfslzp])([vrbywg])$/.exec(code))) add(m, `${{ c: '碎裂', f: '瑕疵', s: '標準', l: '無瑕', z: '無瑕', p: '完美' }[x[1]]}${GEM_LETTER[x[2]]}`, q);
      else if (code === 'skz') add(m, '完美骷髏', q);
      else if (code === 'gem0') add(m, '碎裂任意', q);
      else if (code === 'gem1') add(m, '瑕疵任意', q);
      else if (code === 'jew') add(m, '珠寶', q);
    }
    return m;
  };
  // 手寫側：「1x Ral (8#)」「17# 盧姆」「完美紫寶石／水晶」「碎裂寶石」「3顆 完美骷髏」「任意珠寶」
  const ZH_GEM = { 紫: '紫', 紅: '紅', 藍: '藍', 黃: '黃', 綠: '綠', 鑽石: '鑽' };
  const textTokens = (s) => {
    const m = new Map();
    const q = Number((/^(\d+)(?:x|顆)/.exec(s.trim()) ?? [0, 1])[1]);
    for (const x of s.matchAll(/(\d+)#/g)) add(m, `符文${Number(x[1])}`, 1);
    const g = /(無瑕疵?|瑕疵|碎裂|完美)?(紫|紅|藍|黃|綠)(?:寶石|水晶)|(無瑕疵?|瑕疵|碎裂|完美)?(鑽石)/.exec(s);
    if (g) { const quality = (g[1] ?? g[3]) ?? '標準'; add(m, `${quality.replace('無瑕疵', '無瑕')}${ZH_GEM[g[2] ?? g[4]]}`, q); }
    if (/完美骷髏/.test(s)) add(m, '完美骷髏', q);
    if (/碎裂寶石/.test(s) && !g) add(m, '碎裂任意', q);
    if (/瑕疵寶石/.test(s) && !g) add(m, '瑕疵任意', q);
    if (/珠寶/.test(s)) add(m, '珠寶', q);
    return m;
  };
  const merge = (list) => { const m = new Map(); for (const x of list) for (const [k, v] of x) add(m, k, v); return m; };
  const show = (m) => [...m.entries()].sort().map(([k, v]) => `${k}×${v}`).join(' ');

  // 方塊工坊（cubeRecipes.ts）每一筆的材料 ＝ 遊戲對應那一列的材料
  const MAP = {
    socket_weapon: [126, /Normal Weapon -> Socketed Weapon/], socket_armor: [125, /Normal Torso Armor -> Socketed Torso Armor/], socket_helm: [127, /Normal Helm -> Socketed Helm/], socket_shield: [128, /Normal Shield -> Socketed Shield/],
    upgrade_unique_weapon_norm_to_excep: [131, /Normal Unique Weapon -> Exceptional Unique Weapon/], upgrade_unique_weapon_excep_to_elite: [133, /Exceptional Unique Weapon -> Elite Unique Weapon/],
    upgrade_unique_armor_norm_to_excep: [132, /Normal Unique Armor -> Exceptional Unique Armor/], upgrade_unique_armor_excep_to_elite: [134, /Exceptional Unique Armor -> Elite Unique Armor/],
    upgrade_rare_weapon_norm_to_excep: [135, /Normal Rare Weapon -> Exceptional Rare Weapon/], upgrade_rare_weapon_excep_to_elite: [137, /Exceptional Rare Weapon -> Elite Rare Weapon/],
    upgrade_rare_armor_norm_to_excep: [136, /Normal Rare Armor -> Exceptional Rare Armor/], upgrade_rare_armor_excep_to_elite: [138, /Exceptional Rare Armor -> Elite Rare Armor/],
    craft_caster_amulet: [90, /Caster Amulet/], craft_blood_gloves: [77, /Blood Gloves/], craft_caster_ring: [91, /Caster Ring/], craft_hit_power_gloves: [68, /Hit Power Gloves/], craft_caster_belt: [87, /Caster Belt/], craft_blood_ring: [82, /Blood Ring/],
    repair_weapon: [139, /Fully Repaired Weapon/], repair_armor: [140, /Fully Repaired Armor/], repair_weapon_recharge: [141, /Repaired and Recharged Weapon/], repair_armor_recharge: [142, /Repaired and Recharged Armor/],
    unsocket_item: [143, /Clear Sockets/], reroll_rare_item: [63, /Low Quality Rare/],
  };
  t('方塊工坊的材料逐筆等於遊戲配方：符文編號、寶石種類與品質、珠寶、骷髏數量（修理配方的武器是 Ort、防具是 Ral）', () => {
    for (const [id, [n, desc]] of Object.entries(MAP)) {
      const rec = CUBE_RECIPES_DATA.find((x) => x.id === id); assert.ok(rec, id);
      assert.equal(show(merge(rec.inputs.map(textTokens))), show(gameTokens(byRow(n, desc))), `${id}（cubemain 第 ${n} 列）`);
    }
    const ids = CUBE_RECIPES_DATA.map((x) => x.id);
    assert.ok(['repair_weapon', 'repair_armor'].every((i) => ids.includes(i)));
  });
  t('手工配方的輸出屬性範圍與遊戲相同，且用字對（施法戒指是 +1-5 能量、血腥戒指是 +1-5 力量）', () => {
    const CRAFT = { craft_caster_amulet: 90, craft_blood_gloves: 77, craft_caster_ring: 91, craft_hit_power_gloves: 68, craft_caster_belt: 87, craft_blood_ring: 82 };
    for (const [id, n] of Object.entries(CRAFT)) {
      const rec = CUBE_RECIPES_DATA.find((x) => x.id === id);
      for (const m of cube.find((x) => x.row === n).mods) if (m.code !== 'gethit-skill' && m.min !== m.max) assert.ok(rec.output.includes(`${m.min}-${m.max}`), `${id} 缺 ${m.code} ${m.min}-${m.max}`);
    }
    const ring = CUBE_RECIPES_DATA.find((x) => x.id === 'craft_caster_ring').output;
    assert.ok(ring.includes('+1-5 能量') && !ring.includes('+1-5 生命'));
    assert.ok(CUBE_RECIPES_DATA.find((x) => x.id === 'craft_blood_ring').output.includes('+1-5 力量'));
  });
  t('重骰與等級公式：重骰稀有 ilvl＝0.4×玩家等級＋0.4×原物品；手工配方 0.5＋0.5；重骰魔法物品維持原物品等級（資料表百分比欄）', () => {
    const r = byRow(63, /Low Quality Rare/); assert.deepEqual([r.plvl, r.ilvl], [40, 40]);
    assert.ok(CUBE_RECIPES_DATA.find((x) => x.id === 'reroll_rare_item').output.includes('0.4 * clvl + 0.4 * 原 ilvl'));
    for (const n of [90, 77, 91, 68, 87, 82]) { const c = cube.find((x) => x.row === n); assert.deepEqual([c.plvl, c.ilvl], [50, 50], String(n)); }
    assert.equal(byRow(62, /Re-rolled Magic Item/).ilvl, 100);
  });
  t('符文升級配方（符文寶庫）：每一階的數量與寶石都等於遊戲配方（1~32 號符文）', () => {
    const runes = CODEX_OVERLAY.runes;
    for (let n = 1; n <= 32; n++) {
      const out = `r${String(n + 1).padStart(2, '0')}`;
      const game = cube.filter((x) => x.output === out && x.inputs.some((i) => i.replace(/"/g, '').startsWith(`r${String(n).padStart(2, '0')}`)));
      assert.equal(game.length, 1, `遊戲沒有唯一的 ${n} → ${n + 1} 配方`);
      const text = runes[n].cubeRecipe; const m = /^(\d)x \w+(?: \+ 1x (.+))? -> 1x \w+$/.exec(text); assert.ok(m, text);
      const hand = new Map([[`符文${n}`, Number(m[1])]]);
      if (m[2]) for (const [k, v] of textTokens(m[2])) add(hand, k, v);
      assert.equal(show(hand), show(gameTokens(game[0])), `${n} 號：${text}`);
    }
  });
  t('道具頁（props.ts）的升級與打孔配方：進階→菁英的暗金武器用綠寶石、防具用鑽石，材料等於遊戲；骷髏加孔要 3 顆；紅門三處地圖用遊戲名稱', () => {
    const gem = (id) => PROPS_GEMS_DATA.find((g) => g.id === id);
    const line = (g, re) => { const l = gem(g).craftingUses.find((x) => re.test(x)); assert.ok(l, `${g} 沒有 ${re}`); return l; };
    assert.equal(show(textTokens(line('gem_perfect_emerald', /暗金武器/))), show(gameTokens(byRow(133, /Exceptional Unique Weapon -> Elite Unique Weapon/))));
    assert.equal(show(textTokens(line('gem_perfect_diamond', /暗金防具/))), show(gameTokens(byRow(134, /Exceptional Unique Armor -> Elite Unique Armor/))));
    for (const [g, n, d] of [['gem_perfect_amethyst', 126, /Socketed Weapon/], ['gem_perfect_topaz', 125, /Socketed Torso Armor/], ['gem_perfect_ruby', 128, /Socketed Shield/], ['gem_perfect_sapphire', 127, /Socketed Helm/]]) {
      assert.equal(show(textTokens(line(g, /打孔配方/))), show(gameTokens(byRow(n, d))), g);
    }
    const sk = line('gem_perfect_skull', /增添 1 孔/); assert.ok(sk.includes('3顆 完美骷髏') && sk.includes('喬丹之石'));
    assert.equal(show(textTokens('3顆 完美骷髏')), show(gameTokens(byRow(65, /Add 1 Socket to Rare Item/))).replace(/ ?珠寶×\d/, ''));
    const keys = UBER_KEYS_ORGANS_DATA.filter((k) => /隨機開啟/.test(k.usageFormula ?? ''));
    assert.ok(keys.length >= 1); for (const k of keys) { assert.ok(['魔母巢穴', '遺忘沙漠', '苦痛熔爐'].every((x) => k.usageFormula.includes(x)) && !k.usageFormula.includes('苦難熔爐')); }
    assert.ok(CUBE_RECIPES_DATA.find((x) => x.id === 'uber_tristram_portals').output.includes('魔母巢穴'));
  });
}

console.log('【小紅門三處地圖名稱：遊戲字串「魔母巢穴／遺忘沙漠／苦痛熔爐」】');
{
  const { UBER_KEYS_ORGANS_DATA } = E;
  const areas = rd('areas');
  const run = (n) => areas.find((a) => a.nameEn === `Pandemonium Run ${n}`);
  const EN = ["Matron's Den", 'Forgotten Sands', 'Furnace of Pain'];
  t('器官條目的掉落地點：中文名等於遊戲場景名稱，且與括號內的英文名對得上（墨菲斯托的大腦＝魔母巢穴、巴爾的眼睛＝遺忘沙漠、暗黑破壞神之角＝苦痛熔爐）', () => {
    assert.deepEqual([1, 2, 3].map((n) => run(n).name), ['魔母巢穴', '遺忘沙漠', '苦痛熔爐']);
    const organ = (id) => UBER_KEYS_ORGANS_DATA.find((x) => x.id === id);
    [['mephistos_brain', 1], ['baals_eye', 2], ['diablos_horn', 3]].forEach(([id, n]) => {
      assert.equal(organ(id).location, `小紅門：${run(n).name} (${EN[n - 1]})`, id);
    });
    assert.ok(organ('mephistos_brain').tacticalTips.startsWith('魔母巢穴'));
  });
  t('原始碼（遊戲資料檔除外）不再出現小紅門地圖的錯誤寫法「苦難熔爐」「女先知巢穴」', () => {
    const hits = [];
    const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (p.split(path.sep).join('/').endsWith('src/data/game')) continue; walk(p); } else if (/\.(ts|tsx|json)$/.test(f.name) && /苦難熔爐|女先知/.test(fs.readFileSync(p, 'utf8'))) hits.push(p); } };
    walk('src'); assert.deepEqual(hits, [], '請用遊戲字串：魔母巢穴／遺忘沙漠／苦痛熔爐');
  });
}

console.log('【全域搜尋：怪物、詞綴、聖壇、經驗值表】');
{
  const { searchCodex, MONSTERS, AFFIXES, SHRINES, EXP } = E;
  const ta = async (name, fn) => { try { await fn(); pass++; console.log('  ✓', name); } catch (e) { console.error('  ✗', name, e.message); process.exitCode = 1; } };
  const hits = async (q, type) => (await searchCodex(q)).filter((r) => !type || r.type === type);
  await ta('空白與找不到的關鍵字沒有結果；結果的 id 不重複，每一類最多 6 筆（聖壇 4 筆）', async () => {
    assert.deepEqual(await searchCodex(''), []); assert.deepEqual(await searchCodex('   '), []);
    assert.deepEqual(await searchCodex('zzzzqqqq不存在'), []);
    const r = await searchCodex('的'); assert.equal(new Set(r.map((x) => x.id)).size, r.length);
    for (const ty of ['monster', 'affix']) assert.ok(r.filter((x) => x.type === ty).length <= 6);
    assert.ok(r.filter((x) => x.type === 'shrine').length <= 4);
  });
  await ta('怪物：搜「安達莉爾」找得到首領、目標分頁是怪物圖鑑；說明含地獄等級與免疫；英文與代碼也搜得到', async () => {
    const r = await hits('安達莉爾', 'monster'); assert.ok(r.length >= 1);
    const an = r.find((x) => x.titleEn === 'Andariel'); assert.ok(an, JSON.stringify(r.map((x) => x.title)));
    assert.equal(an.badge, '首領'); assert.equal(an.targetTab, 'monsters'); assert.match(an.preview, /地獄 Lv 75/);
    assert.ok((await hits('andariel', 'monster')).some((x) => x.id === an.id)); assert.ok((await hits('zombie1', 'monster')).length >= 1);
    assert.ok(MONSTERS.length > 500);
  });
  await ta('怪物：英文搜尋「spike fiend」（遊戲內顯示名）與「spikefiend」（內部名稱）都找得到，顯示的英文名是遊戲內寫法', async () => {
    for (const q of ['spike fiend', 'spikefiend']) {
      const r = await hits(q, 'monster'); const sf = r.find((x) => x.id === 'monster:quillrat2');
      assert.ok(sf, `${q}: ${JSON.stringify(r.map((x) => x.id))}`); assert.equal(sf.titleEn, 'Spike Fiend');
    }
  });
  await ta('詞綴：搜「老虎之」後綴只有一筆（各階與各物品類型合併成一筆，另有同名的自動詞綴一筆）、搜屬性文字也找得到；目標分頁是詞綴寶典', async () => {
    const r = await hits('老虎之', 'affix'); const tiger = r.find((x) => x.titleEn === 'of the Tiger'); assert.ok(tiger, JSON.stringify(r.map((x) => x.title)));
    const tiers = AFFIXES.filter((a) => a.nameEn === 'of the Tiger' && a.kind === 'suffix').length; assert.ok(tiers >= 2);
    assert.match(tiger.preview, new RegExp(`${tiers} 階`)); assert.equal(tiger.targetTab, 'affixes');
    assert.equal(r.filter((x) => x.titleEn === 'of the Tiger' && /後綴/.test(x.category)).length, 1); assert.equal(r.filter((x) => x.titleEn === 'of the Tiger').length, 2); // 後綴與同名的自動詞綴各一筆
    assert.ok((await hits('施法速度', 'affix')).length >= 1);
  });
  await ta('聖壇：搜名稱與效果（「護甲聖壇」「經驗」）找得到；增益聖壇的說明帶持續秒數', async () => {
    const a = await hits('護甲聖壇', 'shrine'); assert.equal(a.length, 1); assert.match(a[0].preview, /防禦 \+100%（96 秒）/); assert.equal(a[0].targetTab, 'shrines');
    assert.ok((await hits('經驗', 'shrine')).some((x) => x.titleEn === 'Experience Shrine'));
    assert.equal(SHRINES.length, 22);
  });
  await ta('經驗值：問「經驗」「升級」給經驗值表；帶 1~99 的數字給那一級的累計與單級數值；沒有「經驗」字樣的數字不觸發', async () => {
    const r = await hits('經驗', 'exp'); assert.equal(r.length, 1); assert.equal(r[0].targetTab, 'experience'); assert.match(r[0].preview, /3,837,739,017/);
    const l = await hits('85 級經驗', 'exp'); assert.equal(l.length, 2); assert.ok(l[1].preview.includes((EXP[85]).toLocaleString('en-US')));
    assert.equal((await hits('升級 100', 'exp')).length, 1); assert.equal((await hits('1000經驗', 'exp')).length, 1);
    assert.equal((await hits('85', 'exp')).length, 0);
  });
}

console.log('【詞綴名稱：不得有空值（先前 8 個詞綴沒有中文名，搜尋與依名稱排序會出錯）】');
{
  const { AFFIXES } = E;
  const raw = rd('affixes');
  t('每個詞綴都有名稱；字串表的鍵大小寫不同的（of Darkness＝黑暗之）有中文名；字串表真的沒有的 7 個詞綴顯示英文名', () => {
    assert.ok(AFFIXES.every((a) => typeof a.name === 'string' && a.name.length > 0));
    assert.equal(AFFIXES.find((a) => a.nameEn === 'of Darkness').name, '黑暗之');
    const missing = [...new Set(raw.filter((a) => !a.name).map((a) => a.nameEn))].sort();
    assert.deepEqual(missing, ['of Cinders', 'of Despair', 'of Ember', 'of Flames', 'of Inferno', 'of Nightmares', 'of Shadows']);
    for (const n of missing) assert.ok(AFFIXES.filter((a) => a.nameEn === n).every((a) => a.name === n));
  });
  t('依名稱排序不會出錯（含沒有中文名的詞綴）', () => {
    const sorted = [...AFFIXES].sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
    assert.equal(sorted.length, AFFIXES.length);
  });
}

console.log('【全站用字：遊戲字串的寫法（舊寫法不得再出現）】');
{
  const { LEGACY_TERM_ALIASES, expandLegacyQuery } = E;
  const BANNED = {"暗黑破壞神行走於大地上":"迪亞布羅現身地表","暗黑破壞神逼近庇護之地":"迪亞布羅現身地表","沙薩比的幽靈釋放者":"沙薩比的解靈框體","沙薩比的鈷藍救贖者":"沙薩比的救贖鈷劍","海法斯特盔甲製作者":"護甲鍛造師海法斯特","跛足跛行者議會議員":"議會成員","全面恢復活力藥劑":"全效活力藥水","亞瑞特山上的救援":"亞瑞特山的救援行動","受詛咒的加漢尼斯":"混沌首相","紅門地獄火炬挑戰":"群魔亂舞事件","充能的憎恨精華":"充盈的憎恨精華","安達利爾的面容":"安達莉爾的面貌","扭曲的痛苦精華":"扭曲的苦怨精華","李奧瑞克王魔杖":"李奧瑞克王的手骨","毒蛇魔法師長袍":"蛇魔法師之皮","殺戮者防護面甲":"殺手護盔","超級暗黑破壞神":"超級迪亞布羅","塔·拉夏的古墓":"塔拉夏的古墓","暗黑破壞神之角":"迪亞布羅之角","毀滅的毀滅精華":"潰爛的毀滅精華","赫拉迪姆魔法錘":"赫拉迪姆之鎚","墨菲斯托的大腦":"墨菲斯托之腦","墨菲斯托靈魂石":"墨菲斯托的靈魂石","大自然之和平":"自然祥和","大自然的和平":"自然祥和","巴特克的猛擊":"霸圖克的割喉爪","世界之石大廳":"世界之石大殿","充能憎恨精華":"充盈的憎恨精華","尼拉塞克門廊":"尼拉塞克的神殿","尼拉塞克神殿":"尼拉塞克的神殿","全面恢復藥劑":"全效活力藥水","地獄熔爐鐵錘":"地獄熔爐之鎚","克林姆的意志":"克林姆的遺願","利爪蝮蛇神廟":"利爪蛇魔神殿","巫師會吉布斯":"巫醫印都古","扭曲痛苦精華":"扭曲的苦怨精華","狂怒的薩莉娜":"戰場女傑莎莉娜","防止怪物治療":"防止怪物自療","亞瑞特的臉容":"亞瑞特的面容","迪亞布羅的角":"迪亞布羅之角","庫拉斯特之盾":"庫拉斯特盾","庫拉斯特海港":"庫拉斯特港口","庫拉斯特商場":"庫拉斯特市集","庫拉斯特集市":"庫拉斯特市集","泰瑞爾的力量":"泰瑞爾之力","秘密母牛關卡":"秘密乳牛關","秘密乳牛關卡":"秘密乳牛關","被玷污的神殿":"蔽日黑暗","被遺忘的寺院":"遺忘神殿","圍攻哈洛加斯":"哈洛加斯圍城戰","塔·拉夏古墓":"塔拉夏的古墓","赫拉迪姆法杖":"赫拉迪姆之杖","憎恨的守護者":"守護者","蝮蛇法師之皮":"蛇魔法師之皮","燃燒恐懼精華":"燃燒的恐懼精華","鐵匠海法斯特":"護甲鍛造師海法斯特","上庫拉斯特":"庫拉斯特上層","大院長之弓":"主母之弓","女族長之弓":"女傑之弓","女族長標槍":"女傑標槍","巴爾的眼睛":"巴爾之眼","加爾的長髮":"加爾的鬃毛","古巫醫印道":"巫醫印都古","冰凍的囚牢":"冰凍囚牢","死神的喪鐘":"死神喪鐘","自然的和平":"自然祥和","西希斯領主":"迪塞斯勳爵","克林姆之眼":"克林姆的眼球","吸血鬼手套":"吸血鬼骸骨手套","吸血鬼腰帶":"吸血鬼牙腰帶","巫師會匕首":"巫師之刺","沉淪魔巫師":"沉淪魔薩滿","狂戰士之斧":"狂戰斧","亞瑞特山頂":"亞瑞特山巔","卓古拉之握":"德古拉之握","迪卡·凱恩":"迪卡‧凱恩","修道院兵營":"兵營","修道院軍營":"兵營","恐怖的終結":"恐懼的終結","格利風之眼":"獅鷲之眼","格里芬之眼":"獅鷲之眼","格里風之眼":"獅鷲之眼","特大護身符":"特大咒符","神秘避難所":"秘法聖殿","執政官鎧甲":"統御者鎧甲","屠殺的修女":"為姐妹們復仇","混沌避難所":"混沌魔殿","符咒護身符":"咒符","被遺忘的塔":"遺忘之塔","凱恩的搜救":"尋找凱恩","殘破的寺院":"荒廢的寺院","統治者大盾":"君主盾","雄偉的大魔":"靈魂傳播者","塔拉夏古墓":"塔拉夏的古墓","塔格奧之手":"塔格奧之爪","毀滅的殿堂":"毀滅的前夕","精英、冠軍":"精英","輕型金屬靴":"輕鎧靴","輕型鐵手套":"輕型護手","憎恨的牢房":"憎恨囚牢","燃燒者韋伯":"灼熱的斯札克","矯正者怪異":"矯正者艾德瑞奇","薩卡蘭姆盾":"撒卡蘭姆盾","轉移的黑廟":"晦影神殿","懷特的屍體":"維特的屍體","懷特的義肢":"維特的腿","羅格弓箭手":"俠盜斥候","七個古墓":"七座古墓","九頭海蛇":"多頭蛇","亡者之耳":"長串之耳","大地靈魂":"地土靈獸帽","小護身符":"小型咒符","厄運騎士":"末日騎士","天破之擊":"天堂裂擊","火焰復甦":"焰痕衛哨","火焰裂痕":"火焰裂隙","古龍皮甲":"龍皮甲","失落城市":"失落古城","巨神之刃":"巨神刃","巨鷹之爪":"巨鷹爪","母牛之王":"牛王","玉制小鳥":"翠玉塑像","瓦特之廳":"沃特之廳","生命之液":"生命藥水","生命藥劑":"生命藥水","白骨長矛":"骨矛","白骨盾牌":"骨盾","石塊荒野":"亂石曠野","石塊曠野":"亂石曠野","交易工具":"工欲善其事","先祖之誓":"先祖之契","冰冷蠕蟲":"冰蟲鑽地者","冰凍法術":"冰寒法術","冰凍專精":"冰寒專精","冰霜技能":"冰寒技能","冰霜專精":"冰寒專精","地獄之吻":"地獄犬之咬","安達利爾":"安達莉爾","年紀之冠":"歲月之冠","旭日東昇":"旭日東升","死亡哨塔":"死亡衛哨","作戰技能":"戰鬥技能","吶喊技能":"戰吼","吸魂手套":"護臂","狂怒飛刃":"狂怒旋刃","狂暴之怒":"憤怒","狂戰士斧":"狂戰斧","武學藝術":"武學技藝","法力藥劑":"法力藥水","金色包袱":"黃金裹腰","屍體發火":"屍火","盾擊重擊":"盾牌重擊","穿刺腰帶":"鯊皮腰帶","耐力藥劑":"精力藥水","致命攻擊":"致命攻勢","重型手套":"厚皮手套","飛龍皮靴":"龍皮靴","冥河女妖":"冥怒女妖","冥河娃娃":"冥河鬼娃","剝皮地窖":"剝皮地牢","家臣之盾":"祭司首級","恐怖領域":"邪惡威脅區域","恐懼區域":"邪惡威脅區域","恐懼領域":"邪惡威脅區域","狼灌之心":"狼獾之心","祝福之槌":"祝福之鎚","神罰之城":"罪罰之城","能量消解":"影散","閃電狂怒":"閃電烈怒","閃電哨塔":"雷光衛哨","乾燥高地":"乾土高地","強制之球":"強制魔珠","眼睛蛇擊":"靈蛇擊","祭典標槍":"儀禮標槍","蛇人神廟":"利爪蛇魔神殿","術士峽谷":"賢者之谷","最後希望":"最後遺願","寒冰裂隙":"冰寒裂縫","惡魔機器":"惡魔機弩","晶化通道":"水晶通道","痛苦之廳":"怨慟之廳","蛛網腰帶":"蜘蛛之網","進攻靈氣":"攻擊靈氣","搖曳之焰":"閃爍火焰","搖曳焰火":"閃爍火焰","暗黑火炬":"地獄火炬","群魔堡壘":"混沌界要塞","解毒藥劑":"解毒藥水","解凍藥劑":"融冰藥水","運氣手套":"運氣守護","雷光陷阱":"雷光衛哨","雷電守衛":"雷光衛哨","雷霆之怒":"閃電烈怒","雷霆之錘":"雷霆重鎚","飾金盾牌":"撒卡蘭姆使者","榮耀之鏈":"榮耀之鍊","維特之腳":"維特的腿","遠古之路":"先祖之路","鳳凰攻擊":"鳳凰擊","劇毒匕首":"淬毒匕首","廢墟神廟":"荒廢的神殿","影子大師":"暗影宗師","影子訓練":"暗影修行","暴風法師":"暴風施術者","暴躁外皮":"暴皮","銳利之斧":"絕秘斧","骷髏支配":"骷髏專精","骷髏復甦":"復生骷髏","魯·高因":"魯高因","戰鬥支配":"戰鬥專精","戰場手套":"戰鬥護手","樹木拳頭":"樹頭木拳","橡樹智者":"橡木智者","鋼鐵石魔":"鋼鐵魔像","頭部頭盔":"頭盔","臨終之息":"死亡呼吸","鮮血荒野":"鮮血荒地","鎖鏈手套":"鍊甲手套","龐大濕地":"大沼澤","懷特的腿":"維特的腿","懷特屍體":"維特的屍體","羅格射手":"俠盜斥候","羅格營地":"俠盜營地","鐵狼法師":"鐵狼衛士","魔法之槌":"祝福之鎚","魔法之錘":"祝福之鎚","蘿格營地":"俠盜營地","變形頭盔":"變化","十字弓":"弩","十字弩":"弩","大笨獸":"烏爾達巨怪","大陵寢":"大陵墓","召喚者":"召喚師","巨骷髏":"巨大顱骨","伊祖爾":"伊卒爾","衣卒爾":"伊卒爾","斧專精":"斧術專精","阿特瑪":"亞特瑪","格利風":"獅鷲之眼","閃電術":"閃電箭","符文爪":"符紋爪","第一幕":"第一章","第二幕":"第二章","第三幕":"第三章","第五幕":"第五章","第四幕":"第四章","蛇皮甲":"蛇魔法師之皮","傑海因":"傑恩","無瑕疵":"無瑕","紫水晶":"紫寶石","蛛網靴":"勇士護脛","超強的":"特等的","督瑞爾":"都瑞爾","聖盾術":"神聖之盾","飾金盾":"金紋盾","蜘蛛窟":"蜘蛛巢穴","輕扣帶":"輕腰帶","暴風盾":"暴風之盾","藍晶石":"碧藍怒火","爆炸箭":"爆裂箭"};
  const SKIP = [/^scripts\//, /^src\/data\/game\//, /^src\/utils\/(itemImageResolver|itemQueryNormalizer|search|searchCodex|termAliases)\.ts$/, /^src\/data\/catalogImageMap\.json$/];
  t('站內文字（對照／別名表與遊戲資料檔除外，overlay 的舊譯名欄除外）不再出現已更正的舊寫法', () => {
    const hits = [];
    const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { walk(p); continue; } if (!/\.(ts|tsx|json)$/.test(f.name)) continue; const rel = p.split(path.sep).join('/'); if (SKIP.some((re) => re.test(rel))) continue; let text = fs.readFileSync(p, 'utf8');
      if (rel.endsWith('src/data/codex/overlay.json')) { const strs = []; (function w(v, k) { if (typeof v === 'string') { if (k !== 'nameClassic') strs.push(v); } else if (v && typeof v === 'object') for (const kk of Object.keys(v)) w(v[kk], kk); })(JSON.parse(text), ''); text = strs.join('\n'); }
      for (const [o, n] of Object.entries(BANNED)) if (text.includes(o)) hits.push(rel + '：「' + o + '」應寫成「' + n + '」'); } };
    walk('src'); assert.deepEqual(hits, [], '請用遊戲字串的寫法');
  });
  t('舊寫法仍搜得到：查詢字串裡的舊寫法會換成遊戲寫法再搜一次（原查詢在前）；沒有舊寫法的查詢不變', () => {
    assert.deepEqual(expandLegacyQuery('謎團 符文'), ['謎團 符文']);
    // 別名表只留有本專案來源證據的條目（docs/term-aliases-provenance.md），不再要求每個禁用舊寫法都有別名；有別名的要對到同一個遊戲寫法
    for (const [o, n] of LEGACY_TERM_ALIASES) if (BANNED[o]) assert.equal(n, BANNED[o], o);
    for (const [o, n] of LEGACY_TERM_ALIASES) { const q = expandLegacyQuery(o); assert.equal(q[0], o); assert.ok(q.length === 2 && q[1].includes(n), o); }
  });
}
{
  const { actZh, hirelingLabel, HIRELINGS } = E;
  t('章節名用遊戲字串：第一章～第五章（levels.json act1～act5），傭兵標籤跟著用', () => {
    assert.deepEqual([1, 2, 3, 4, 5].map(actZh), ['第一章', '第二章', '第三章', '第四章', '第五章']);
    const h = HIRELINGS[0]; assert.ok(hirelingLabel(h).startsWith(actZh(h.act) + ' '), hirelingLabel(h));
    assert.ok(!HIRELINGS.some((x) => /幕/.test(hirelingLabel(x))));
  });
}
{
  const { searchOmni } = E;
  t('搜尋結果的章節與恐怖區域用遊戲寫法；「第二幕」的別名已刪除（目標「第二章」不在 src/data/game，見 docs/term-aliases-provenance.md）', () => {
    const area = searchOmni('第二章').filter((r) => r.type === 'area'); assert.ok(area.length > 0);
    assert.ok(area.every((r) => /^第[一二三四五]章 · 區域等級/.test(r.category)), area[0].category);
    assert.ok(area.some((r) => r.category.startsWith('第二章 · ')));
    const quest = searchOmni('第二章').filter((r) => r.type === 'quest'); assert.ok(quest.length > 0);
    assert.ok(quest.every((r) => /^第[一二三四五]章 任務/.test(r.category)), quest[0].category);
    assert.equal(searchOmni('第2幕').filter((r) => r.type === 'area').length, area.length);
    assert.deepEqual(E.expandLegacyQuery('第二幕'), ['第二幕']);
    assert.ok(![...searchOmni('地穴'), ...searchOmni('第二章'), ...searchOmni('第2幕')].some((r) => /幕|恐懼領域/.test(r.category + r.badge)));
  });
}
{
  t('巨型斬鐮的說明拿來比的是斬鐮（速度 -10），不是絕秘斧（速度 +10）：舊版譯名「銳利之斧」是斬鐮', () => {
    const bases = rd('bases'); const spd = (n) => bases.find((b) => b.nameEn === n).speed;
    assert.equal(spd('Thresher'), -10); assert.equal(spd('Cryptic Axe'), 10);
    assert.ok(JSON.stringify(E.CODEX_OVERLAY).includes('兼具斬鐮的 -10 極速'));
  });
}

{
  const {
    getAllUnifiedItems,
    filterUnifiedItems,
  } = E;

  console.log('【跨裝備（暗金、套裝、符文之語）特殊屬性篩選】');

  t('資料筆數整合：暗金 409 + 套裝配件 140 + 符文之語 98 = 647 筆', () => {
    const all = getAllUnifiedItems();
    assert.equal(all.length, 647);
    const uCount = all.filter((i) => i.rarity === 'unique').length;
    const sCount = all.filter((i) => i.rarity === 'set').length;
    const rCount = all.filter((i) => i.rarity === 'runeword').length;
    assert.equal(uCount, 409);
    assert.equal(sCount, 140);
    assert.equal(rCount, 98);
  });

  t('永不毀損篩選：涵蓋暗金與符文之語（泰瑞爾之力、死神、死亡呼吸等）', () => {
    const all = getAllUnifiedItems();
    const hits = filterUnifiedItems(all, { selectedPropertyIds: ['indestructible'] });
    assert.ok(hits.length >= 10, '命中數應大於等於 10');
    const names = hits.map((i) => i.name);
    assert.ok(names.includes('泰瑞爾之力'), '應含泰瑞爾之力');
    assert.ok(names.includes('死神'), '應含死神 (Death)');
    assert.ok(names.includes('死亡呼吸'), '應含死亡呼吸 (Breath of the Dying)');
  });

  t('增加所有技能等級篩選：跨暗金、套裝與符文組（軍帽、謎團、榮耀之鍊、馬拉、精神等）', () => {
    const all = getAllUnifiedItems();
    const hits = filterUnifiedItems(all, { selectedPropertyIds: ['all_skills'] });
    const names = hits.map((i) => i.name);
    assert.ok(names.includes('諧角之冠'), '應含諧角之冠 (Harlequin Crest)');
    assert.ok(names.includes('謎團'), '應含謎團');
    assert.ok(names.includes('榮耀之鍊'), '應含榮耀之鍊');
    assert.ok(names.includes('馬拉的萬花筒'), '應含馬拉的萬花筒');
    assert.ok(names.includes('精神'), '應含精神');
  });

  t('所有抗性 (全抗) 篩選：涵蓋暗金、套裝配件與符文組', () => {
    const all = getAllUnifiedItems();
    const hits = filterUnifiedItems(all, { selectedPropertyIds: ['all_res'] });
    const names = hits.map((i) => i.name);
    assert.ok(names.includes('馬拉的萬花筒'), '應含馬拉的萬花筒');
    assert.ok(names.includes('蛇魔法師之皮'), '應含蛇魔法師之皮');
    assert.ok(names.includes('榮耀之鍊'), '應含榮耀之鍊');
    assert.ok(names.includes('橡樹之心'), '應含橡樹之心');
  });

  t('尋獲魔法物品機率 (MF) 篩選：涵蓋軍帽、戰爭旅者、基德、謎團、財富等', () => {
    const all = getAllUnifiedItems();
    const hits = filterUnifiedItems(all, { selectedPropertyIds: ['mf'] });
    const names = hits.map((i) => i.name);
    assert.ok(names.includes('諧角之冠'), '應含諧角之冠 (Harlequin Crest)');
    assert.ok(names.includes('戰爭旅者'), '應含戰爭旅者');
    assert.ok(names.includes('基德的財運'), '應含基德的財運 (Gheed\'s Fortune)');
    assert.ok(names.includes('謎團'), '應含謎團');
    assert.ok(names.includes('財富'), '應含財富');
  });

  t('無法凍結篩選：涵蓋烏鴉之霜、泰瑞爾之力、押韻等', () => {
    const all = getAllUnifiedItems();
    const hits = filterUnifiedItems(all, { selectedPropertyIds: ['cannot_be_frozen'] });
    const names = hits.map((i) => i.name);
    assert.ok(names.includes('烏鴉之霜'), '應含烏鴉之霜');
    assert.ok(names.includes('泰瑞爾之力'), '應含泰瑞爾之力');
    assert.ok(names.includes('聲韻'), '應含聲韻 (Rhyme)');
  });

  t('複合篩選（品質、部位、文字搜尋）精確無誤', () => {
    const all = getAllUnifiedItems();
    const rwOnly = filterUnifiedItems(all, { rarity: 'runeword' });
    assert.equal(rwOnly.length, 98);
    const armorRes = filterUnifiedItems(all, { slot: 'armor', selectedPropertyIds: ['all_res'] });
    assert.ok(armorRes.every((i) => i.applicableSlots.includes('armor')));
    assert.ok(armorRes.some((i) => i.name === '蛇魔法師之皮'));
    assert.ok(armorRes.some((i) => i.name === '榮耀之鍊'));
    const weaponHits = filterUnifiedItems(all, { slot: 'weapon', selectedPropertyIds: ['all_res'] });
    assert.ok(weaponHits.some((i) => i.name === '剛毅'), '武器部位應能篩出剛毅');
    assert.ok(armorRes.some((i) => i.name === '剛毅'), '護甲部位應能篩出剛毅');
    // 別名搜尋：搜「軍帽」應能查得「諧角之冠」，搜「押韻」應能查得「聲韻」
    const shakoAliasHits = filterUnifiedItems(all, { searchQuery: '軍帽' });
    assert.ok(shakoAliasHits.some((i) => i.name === '諧角之冠'), '搜尋「軍帽」應查出諧角之冠');
    const rhymeAliasHits = filterUnifiedItems(all, { searchQuery: '押韻' });
    assert.ok(rhymeAliasHits.some((i) => i.name === '聲韻'), '搜尋「押韻」應查出聲韻');

  });
}

console.log('【傭兵與職業／流派搭配矩陣 (Mercenary Matrix & Preset Bridge)】');
{
  const { MERCENARY_MATRIX_DATA, resolveMercenaryEquipment, applyMercenaryPresetToSimulator, loadDraft } = E;

  t('矩陣資料涵蓋 8 大職業，共 16 款主流流派且無缺漏', () => {
    assert.equal(MERCENARY_MATRIX_DATA.length, 16);
    const classes = new Set(MERCENARY_MATRIX_DATA.map((e) => e.classCode));
    assert.deepEqual(
      [...classes].sort(),
      ['ama', 'ass', 'bar', 'dru', 'nec', 'pal', 'sor', 'war'].sort()
    );
  });

  t('每個流派皆具備「全裝成形」「打寶專精」「頂規畢業」三段配置與光環定義', () => {
    for (const entry of MERCENARY_MATRIX_DATA) {
      assert.ok(entry.tiers.start, `${entry.id} 缺少 start 配置`);
      assert.ok(entry.tiers.mf, `${entry.id} 缺少 mf 配置`);
      assert.ok(entry.tiers.bis, `${entry.id} 缺少 bis 配置`);

      for (const key of ['start', 'mf', 'bis']) {
        const tier = entry.tiers[key];
        assert.ok(tier.hirelingId > 0, `${entry.id} ${key} 缺少 hirelingId`);
        assert.ok(tier.weapon && tier.weapon.name, `${entry.id} ${key} 缺少武器`);
        assert.ok(tier.helm && tier.helm.name, `${entry.id} ${key} 缺少頭盔`);
        assert.ok(tier.armor && tier.armor.name, `${entry.id} ${key} 缺少護甲`);
        assert.ok(Array.isArray(tier.keyAuras) && tier.keyAuras.length > 0, `${entry.id} ${key} 缺少核心光環`);
      }
    }
  });

  t('每套配置的 hirelingId 指向遊戲資料中章節與光環吻合的地獄傭兵', () => {
    const actNo = (s) => '一二三四五'.indexOf((s.match(/第(.)章/) ?? [])[1]) + 1;
    const auraKeys = [['祈禱靈氣', '祈禱'], ['力量靈氣', '力量'], ['神聖冰凍', '神聖冰凍'], ['冰箭型', '寒冰箭'], ['狂亂野蠻人', '狂亂連擊']];
    for (const entry of MERCENARY_MATRIX_DATA) {
      for (const key of ['start', 'mf', 'bis']) {
        const tier = entry.tiers[key];
        const h = E.hirelingById(tier.hirelingId);
        assert.ok(h, `${entry.id} ${key} 的 hirelingId ${tier.hirelingId} 不存在於遊戲資料`);
        assert.equal(h.difficulty, 3, `${entry.id} ${key} 應為地獄難度傭兵`);
        assert.equal(h.act, actNo(tier.mercTypeZh), `${entry.id} ${key} 的章節與「${tier.mercTypeZh}」不符`);
        const hit = auraKeys.find(([label]) => tier.mercTypeZh.includes(label));
        if (hit) assert.ok(h.desc.includes(hit[1]), `${entry.id} ${key}「${tier.mercTypeZh}」對應到「${h.desc}」`);
      }
    }
  });

  t('全數 48 套傭兵配置均可精確解析裝備與合法底材 (resolveMercenaryEquipment)', () => {
    let resolvedCount = 0;
    for (const entry of MERCENARY_MATRIX_DATA) {
      for (const key of ['start', 'mf', 'bis']) {
        const tier = entry.tiers[key];
        const { equipped, errors } = resolveMercenaryEquipment(tier);
        assert.deepEqual(errors, [], `解析 ${entry.id} (${key}) 時發生錯誤: ${errors.join(', ')}`);
        assert.ok(equipped.weaponI, `${entry.id} (${key}) 武器未解析成功`);
        assert.ok(equipped.head, `${entry.id} (${key}) 頭盔未解析成功`);
        assert.ok(equipped.body, `${entry.id} (${key}) 護甲未解析成功`);
        resolvedCount++;
      }
    }
    assert.equal(resolvedCount, 48);
  });

  t('一鍵帶入模擬器 (applyMercenaryPresetToSimulator) 能正確注入傭兵神裝並啟用光環', () => {
    const store = {};
    const oldWin = globalThis.window;
    globalThis.window = {
      localStorage: {
        getItem: (k) => store[k] ?? null,
        setItem: (k, v) => { store[k] = String(v); },
        removeItem: (k) => { delete store[k]; },
        clear: () => { for (const k in store) delete store[k]; },
      },
    };

    try {
      const blizzardSor = MERCENARY_MATRIX_DATA.find((e) => e.id === 'sor-blizzard');
      assert.ok(blizzardSor);
      const res = applyMercenaryPresetToSimulator(blizzardSor.tiers.mf, blizzardSor.classCode);
      assert.equal(res.success, true);

      const draft = loadDraft();
      assert.ok(draft, '應成功寫入模擬器暫存草稿');
      assert.equal(draft.classCode, 'sor');
      assert.ok(draft.merc, '暫存草稿應包含傭兵配置');
      assert.equal(draft.merc.on, true);
      assert.equal(draft.merc.id, 12); // 第二章沙漠守衛 · 祈禱靈氣（Comb-Hell）
      assert.ok(draft.merc.equipped.weaponI, '傭兵應裝備武器 (靈光)');
      assert.ok(draft.merc.equipped.head, '傭兵應裝備頭盔 (治癒)');
      assert.ok(draft.merc.equipped.body, '傭兵應裝備護甲 (背信)');
    } finally {
      globalThis.window = oldWin;
    }
  });
}
{
  const { OLD_TRANSLATION_ALIASES: OLD, expandLegacyQuery, searchOmni } = E;
  t('舊版繁中譯名（底材、技能）的別名：每一條展開後都含目標寫法，且用目標寫法搜得到結果；原查詢的結果不變、排在前面', () => {
    assert.equal(OLD.length, 57, '只留有本專案來源證據的條目，見 docs/term-aliases-provenance.md');
    for (const [o, n] of OLD) { const q = expandLegacyQuery(o); assert.equal(q[0], o); assert.ok(q.length === 2 && q[1].includes(n), `${o} → ${q[1]}`); assert.ok(searchOmni(q[1]).length > 0, `${n} 搜不到`); }
    assert.deepEqual(expandLegacyQuery('惡魔頭蓋骨面具'), ['惡魔頭蓋骨面具', '惡魔頭骨']);
    assert.deepEqual(expandLegacyQuery('高級頭盔'), ['高級頭盔'], '沒有本專案來源證據的舊譯名已刪除');
    assert.deepEqual(expandLegacyQuery('謎團'), ['謎團']);
    assert.equal(new Set(OLD.map(([o]) => o)).size, OLD.length);
  });
}
{
  t('野蠻人頭盔說明的技能要和遊戲資料一致：亞瑞特的面容 +2 野蠻人技能與 +2 技能樹，海拉柏德的國度 +1~2 戰鬥命令／戰鬥指揮', () => {
    const u = rd('uniques'); const m = (n) => u.find((x) => x.nameEn === n).mods;
    assert.ok(m("Arreat's Face").some((x) => x.code === 'bar' && x.min === 2) && m("Arreat's Face").some((x) => x.code === 'skilltab' && x.min === 2));
    for (const sk of ['Battle Orders', 'Battle Command']) assert.ok(m("Halaberd's Reign").some((x) => x.code === 'skill' && x.par === sk && x.min === 1 && x.max === 2));
  });
}
{
  const { AMBIENT_THEMES: TH, noteFreq, themeOfAct } = E;
  t('氛圍音樂：五章各有一組參數（音階與和弦在範圍內、和弦最多三音、間隔與音量合理）；A4＝440Hz', () => {
    assert.deepEqual(TH.map((x) => x.act), [1, 2, 3, 4, 5]);
    assert.equal(noteFreq(69), 440); assert.ok(Math.abs(noteFreq(81) - 880) < 1e-9);
    for (const x of TH) {
      assert.ok(x.scale[0] === 0 && x.scale.every((s, i) => i === 0 || s > x.scale[i - 1]) && x.scale.at(-1) < 12, `第${x.act}章音階`);
      assert.ok(x.chords.length >= 2 && x.chords.every((c) => c.length >= 1 && c.length <= 3), `第${x.act}章和弦`);
      assert.ok(x.pluck.every[0] > 0 && x.pluck.every[0] < x.pluck.every[1] && x.pluck.decay > 0 && x.pluck.gain > 0 && x.pluck.gain <= 0.2, `第${x.act}章點綴音`);
      assert.ok(x.padGain > 0 && x.padGain <= 0.1 && x.noise.gain > 0 && x.noise.gain <= 0.1 && noteFreq(x.root) > 30 && noteFreq(x.root) < 400, `第${x.act}章音量與根音`);
      assert.ok(x.zh.includes('第') && x.en.startsWith('Act'));
    }
    assert.equal(themeOfAct(3).act, 3); assert.equal(themeOfAct(99).act, 1);
  });
}
{
  const { GAME_ICON_SHAPES: SH } = E;
  t('導覽列圖示：25 個模組各用一個不同的圖示，名稱都存在、路徑是合法的 SVG 指令且座標在 24×24 格內；每個都有對應且存在的遊戲內圖樣', () => {
    const src = fs.readFileSync('src/components/layout/navConfig.tsx', 'utf8');
    const names = [...src.matchAll(/<GameIcon name="([a-z]+)"/g)].map((m) => m[1]);
    assert.equal(names.length, 25); assert.equal(new Set(names).size, 25, '有兩個模組用了同一個圖示');
    for (const n of names) assert.ok(SH[n], `沒有圖示 ${n}`);
    const imgSrc = fs.readFileSync('src/components/common/gameIconImages.ts', 'utf8');
    const imgs = Object.fromEntries([...imgSrc.matchAll(/^\s+([a-z]+): '([^']+)'/gm)].map((m) => [m[1], m[2]]));
    for (const n of names) {
      assert.ok(imgs[n], `模組圖示 ${n} 沒有對應的遊戲內圖樣`);
      assert.ok(fs.existsSync(`public/images/${imgs[n]}`), `圖示 ${n} 的圖檔不存在：${imgs[n]}`);
    }
    assert.equal(new Set(names.map((n) => imgs[n])).size, 25, '有兩個模組用了同一張遊戲圖樣');
    for (const [n, sh] of Object.entries(SH)) for (const d of [...sh.stroke, ...(sh.fill ?? [])]) {
      assert.match(d, /^[MmLlHhVvCcSsQqTtAaZz0-9 ,.-]+$/, `${n} 路徑含不合法字元`);
      for (const num of d.match(/-?[0-9]+(?:[.][0-9]+)?/g)) assert.ok(Math.abs(Number(num)) <= 24, `${n} 數值超出格子：${num}`);
    }
  });
}
{
  const { ALL_SET_PIECES, isPieceSetBonus, describeRanges } = E;
  t('套裝部件的件數加成辨識（介面用綠字區隔固有屬性）：中英文都只認出湊齊件數才生效的行，且固有屬性沒有被誤認', () => {
    const rows = rd('setItems');
    for (const [key, lang] of [['attributes', 'zh'], ['attributesEn', 'en']]) {
      const expect = rows.reduce((n, r) => n + r.setBonusByCount.reduce((k, m) => k + describeRanges([m], { lang }).length, 0), 0);
      let found = 0;
      for (const p of ALL_SET_PIECES) {
        const flags = p[key].map(isPieceSetBonus); const first = flags.indexOf(true);
        if (first >= 0) assert.ok(flags.slice(first).every(Boolean), `${p.nameEn} ${key} 加成行沒有連續排在最後`);
        found += flags.filter(Boolean).length;
      }
      assert.ok(expect > 0); assert.equal(found, expect, key);
    }
  });
}
{
  const { patchRows, countByLeaf, PATCH_TREE_DEFS, PATCH_NOTES, NON_LADDER_NOW, U_ENTRIES, buildTree } = E;
  t('版本改動的樹狀分類：每一筆都在樹上且沒有少，暗金的位置與分級和裝備寶典一致，同名的符文之語依武器版／護甲版分開', () => {
    const rows = patchRows();
    assert.equal(rows.filter((r) => r.group !== 'nonladder').length, PATCH_NOTES.length);
    assert.equal(rows.filter((r) => r.group === 'nonladder').length, NON_LADDER_NOW.items.length + NON_LADDER_NOW.runewords.length);
    // 樹的總數＝不重複的物品數：有葉節點不在樹上就會少算
    const total = buildTree(PATCH_TREE_DEFS, countByLeaf(rows)).reduce((n, x) => n + x.count, 0);
    assert.equal(total, new Set(rows.map((r) => r.nameEn)).size);
    for (const r of rows.filter((x) => x.entry?.kind === 'unique')) {
      assert.equal(r.leaf, U_ENTRIES.find((e) => e.item.id === r.ref.id).leaf, r.nameEn);
      assert.equal(r.tier, r.leaf.startsWith('u/jewelry/') ? undefined : r.leaf.split('/')[1], r.nameEn);
    }
    for (const r of rows.filter((x) => x.entry?.kind === 'setItem')) assert.ok(r.tier && r.type, `${r.nameEn} 沒有分級或類型`);
    const leafOf = (n) => rows.find((r) => r.nameEn === n).leaf;
    assert.equal(leafOf('Mania'), 'r/melee/3'); assert.equal(leafOf('Hysteria'), 'r/armor/3'); assert.equal(leafOf('Eternity'), 'r/melee/5'); assert.equal(leafOf('Metamorphosis'), 'r/helm/3');
  });
}

console.log('【掉落機率：drops.json 與 engine/drops】');
{
  const { createDropCalculator, createListCalculator, dropSources, rankSources, AREAS, monsterById, BOSS_RUNE_DROP_CAPS, RUNE_FARMING_SOURCES, RUNE_MILESTONE_BADGES, coversRune, RUNES_DATA, UNIQUE_ITEMS_DATA, ALL_SET_PIECES } = E;
  const D = rd('drops');
  const rune = (n) => ({ kind: 'rune', code: `r${String(n).padStart(2, '0')}` });
  const named = (en) => D.named.find((x) => x.nameEn === en);
  const isBoss = (n) => !!monsterById(n.id)?.boss;
  const kill = (target, en, opts, quest) => { const n = named(en); return createDropCalculator(D, target, { players: 1, mf: 0, ...opts })((quest ? n.quest : n.tc)[opts.diff], n.lvl[opts.diff], isBoss(n)); };
  const near = (p, oneIn) => assert.ok(Math.abs(p * oneIn - 1) < 0.01, `1：${(1 / p).toFixed(1)}，應為 1：${oneIn}`);
  const shako = { kind: 'unique', ...(({ baseCode, gameId }) => ({ code: baseCode, gameId }))(UNIQUE_ITEMS_DATA.find((u) => u.nameEn === 'Harlequin Crest')) };
  const all = (target, diff) => { const r = dropSources(D, target, { diff, players: 1, mf: 0 }, AREAS, monsterById); return r.named.length + r.areas.length; };

  t('軍帽在地獄墨菲斯托的機率（已和公開計算器與獨立模擬核對過的值），尋寶率越高越容易掉', () => {
    near(kill(shako, 'Mephisto', { diff: 2 }, true), 1147);
    near(kill(shako, 'Mephisto', { diff: 2 }), 1780);
    assert.ok(kill(shako, 'Mephisto', { diff: 2, mf: 300 }) > 2 * kill(shako, 'Mephisto', { diff: 2 }));
  });
  t('一隻怪最多掉 6 件：女伯爵先掉裝備再掉符文，8 人時藍姆反而比 1 人少', () => {
    near(kill(rune(20), 'The Countess', { diff: 2 }), 99.1);
    near(kill(rune(20), 'The Countess', { diff: 2, players: 8 }), 178.8);
  });
  t('掉落表依怪物等級升級只發生在惡夢與地獄，首領不升級', () => {
    const i = D.monsters.zombie1[0][0]; // 第一章最低的一張，等級 99 時同組有更高的可升
    const at = (diff, boss) => Array.from({ length: 33 }, (_, n) => createDropCalculator(D, rune(n + 1), { diff, players: 1, mf: 0 })(i, 99, boss));
    assert.deepEqual(at(0), at(1, true)); assert.notDeepEqual(at(0), at(1));
  });
  t('每件暗金、套裝都對得到掉落資料，只有不靠怪物掉的 17 件例外；活動才有的滅絕與地獄火炬沒有怪物來源', () => {
    const missing = (list, table) => list.filter((x) => !(table[x.baseCode] ?? []).some((r) => r[0] === x.gameId)).map((x) => x.nameEn).sort();
    assert.deepEqual(missing(UNIQUE_ITEMS_DATA, D.uniques), ["Defender's Bile", "Defender's Fire", "Guardian's Light", "Guardian's Thunder", "Protector's Frost", "Protector's Stone", 'Renewed Black Cleft', 'Renewed Bone Break', 'Renewed Cold Rupture', 'Renewed Crack of the Heavens', 'Renewed Flame Rift', 'Renewed Rotting Fissure']);
    assert.deepEqual(missing(ALL_SET_PIECES, D.sets), ["Warlord's Authority", "Warlord's Conquest", "Warlord's Crushers", "Warlord's Lust", "Warlord's Mantle"]);
    for (const en of ['Annihilus', 'Hellfire Torch']) { const u = UNIQUE_ITEMS_DATA.find((x) => x.nameEn === en); assert.equal(all({ kind: 'unique', code: u.baseCode, gameId: u.gameId }, 2), 0, en); }
  });
  t('只在地獄掉落的破免疫護符，普通與惡夢都沒有來源', () => {
    const rows = Object.entries(D.uniques).flatMap(([code, l]) => l.filter((x) => x[3]).map((x) => ({ kind: 'unique', code, gameId: x[0] })));
    assert.equal(rows.length, 6);
    for (const r of rows) { assert.equal(all(r, 0) + all(r, 1), 0); assert.ok(all(r, 2) > 0); }
  });
  t('有條件的附屬掉落表：條件不成立的項目不佔次數，列在後面的低階裝備仍然會掉', () => {
    // Act 1 Worldstone Shard Parent Uitem A：抽 2 次、列 3 項，前兩項（世界之石碎片）一個只在邪惡威脅區域掉、一個只在外面掉
    const i = D.tc.findIndex((r) => r[2] === -2 && r[6][0] === '_' && r[6][2] === '+'); const last = D.tc[i][6][4];
    for (const tz of [undefined, 94]) { const c = createDropCalculator(D, { kind: 'rune', code: 'xrn' }, { diff: 2, players: 1, mf: 0, tz }); assert.ok(c(last, 0) > 0); near(c(i, 0), 1 / c(last, 0)); }
  });
  t('邪惡威脅區域（地獄）：首領與有名字的精英，和公開掉落計算器的數字相符', () => {
    const uq = (en) => { const u = UNIQUE_ITEMS_DATA.find((x) => x.nameEn === en); return { kind: 'unique', code: u.baseCode, gameId: u.gameId }; };
    const at = (item, tz) => { const r = dropSources(D, uq(item), { diff: 2, players: 1, mf: 0, tz }, AREAS, monsterById).named; return (en) => r.find((x) => x.id === named(en).id); };
    // [物品, 開房者等級, 怪物, 1：N]
    for (const [item, tz, en, n] of [
      ['Alma Negra', 80, 'The Summoner', 36514], ['Alma Negra', 80, 'Pindleskin', 52373], ['Alma Negra', 88, 'The Countess', 41341], ['Alma Negra', 90, 'Griswold', 68619], ['Alma Negra', 91, 'The Cow King', 15478], ['Alma Negra', 95, 'Geleb Flamefinger', 189875],
      ["Griffon's Eye", 88, 'Rakanishu', 569664], ["Griffon's Eye", 91, 'Rakanishu', 62932], ["Griffon's Eye", 95, 'Blood Raven', 71277], ["Griffon's Eye", 95, 'Lister the Tormentor', 366093], ['The Stone of Jordan', 95, 'Radament', 53973],
    ]) near(at(item, tz)(en).p, n);
    // 首領也會升級：墨菲斯托在開房者 91 級（怪物 96 級）時換成最高的一張
    assert.ok(at("Griffon's Eye", 91)('Mephisto').p > 9 * at("Griffon's Eye", 90)('Mephisto').p);
  });
  t('邪惡威脅區域的怪物等級：開房者加 5 最高 99，不低於原本；94 級以上結果相同；只列會受到威脅的場景', () => {
    const run = (tz) => dropSources(D, shako, { diff: 2, players: 1, mf: 0, tz }, AREAS, monsterById); const zones = new Set(D.terrorZones.flat());
    assert.deepEqual(run(94), run(99)); assert.notDeepEqual(run(94), run(93));
    for (const tz of [1, 80, 94]) {
      const r = run(tz); const lv = (en) => r.named.find((x) => x.id === named(en).id).level;
      assert.equal(lv('Baal'), 99); assert.equal(lv('Andariel'), Math.max(75, Math.min(99, tz + 5)));
      assert.ok(r.areas.every((x) => zones.has(x.area) && x.level >= AREAS.find((a) => a.id === x.area).mlvl[2] && x.level <= 96)); assert.ok(r.named.every((x) => zones.has(x.area) && !x.quest));
    }
    assert.equal(D.terrorZones.length, 34);
  });
  /** 某個場景的隨機怪機率（場景用編號；七座古墓合併成一列，用第一座） */
  const area = (target, diff, id) => dropSources(D, target, { diff, players: 1, mf: 0 }, AREAS, monsterById).areas.find((x) => x.area === id);
  t('場景怪物：地獄和惡夢是同一份清單（levels.txt 的 nmon），用審查時獨立算出的機率核對', () => {
    for (const a of AREAS) if (!D.keyAreas.includes(a.id)) assert.deepEqual(a.mon[2], a.mon[1], a.nameEn);
    near(area(rune(30), 2, 113).normal, 356143); // 水晶通道
    // 精英與勇士的值含附屬掉落表的最後一項（條件不成立的項目不佔次數；算它佔一次會是 69390、133430）
    const foothills = area(rune(24), 2, 110); near(foothills.unique, 67922); near(foothills.champion, 131058); near(foothills.normal, 276051);
  });
  t('沒有隨機怪、進不去、或沒有隨機精英的場景，不會列出打不到的機率', () => {
    // 都瑞爾的房間 73、亞瑞特山巔 120 沒有隨機怪；133～135 要在地獄用鑰匙開門
    for (let n = 1; n <= 33; n++) for (const d of [0, 1, 2]) for (const id of d === 2 ? [73, 120] : [73, 120, ...D.keyAreas]) assert.equal(area(rune(n), d, id), undefined, `${n}# 難度 ${d} 場景 ${id}`);
    for (const id of D.keyAreas) assert.ok(area(rune(24), 2, id));
    // 邪惡洞窟、埋骨之地、後宮第二層
    for (const d of [0, 1, 2]) for (const id of [8, 17, 51]) for (const n of [8, 16]) { const x = area(rune(n), d, id); if (x) assert.equal(x.champion + x.unique, 0); else assert.ok(d < 2); }
    // 尼拉塞克那一層的勇士是地圖放好的，照樣要有
    assert.ok(area(rune(24), 2, 124).unique > 0);
  });
  t('同名、同等級、機率也相同的場景合併成一列（七座塔拉夏的古墓）', () => {
    const rows = dropSources(D, rune(8), { diff: 0, players: 1, mf: 0 }, AREAS, monsterById).areas.filter((x) => AREAS.find((a) => a.id === x.area).nameEn === "Tal Rasha's Tomb");
    assert.deepEqual(rows.map((x) => x.count), [7]);
  });
  t('召喚者是一般怪物，不加精英的 3 級；投擲藥水不算在武器分組裡；首領的地點都查得到章節', () => {
    assert.deepEqual(named('The Summoner').lvl, monsterById('summoner').levels);
    assert.ok(Object.values(D.auto).flat().every(([code]) => !['opl', 'opm', 'ops', 'gpl', 'gpm', 'gps'].includes(code)));
    for (const n of D.named) assert.ok(AREAS.some((a) => a.id === n.area) || D.extraAreas[n.area]?.[2] > 0, n.nameEn);
  });
  const listed = [...UNIQUE_ITEMS_DATA.map((x) => ({ kind: 'unique', code: x.baseCode, gameId: x.gameId, nameEn: x.nameEn })), ...ALL_SET_PIECES.map((x) => ({ kind: 'set', code: x.baseCode, gameId: x.gameId, nameEn: x.nameEn }))];
  t('聖杯的整份清單計算：各件機率與逐件計算相差不到 1%，總和等於各件相加', () => {
    for (const opts of [{ diff: 2, players: 1, mf: 0 }, { diff: 2, players: 8, mf: 300 }, { diff: 0, players: 3, mf: 100 }, { diff: 2, players: 1, mf: 0, tz: 94 }]) {
      const run = createListCalculator(D, listed, opts).pick(new Set(listed)); const d = opts.diff;
      const from = [...['Mephisto', 'The Countess', 'Pindleskin'].map((en) => { const n = named(en); return [n.tc[d], n.lvl[d], isBoss(n)]; }), [D.monsters.zombie1[2][d], 88, false]];
      let seen = 0;
      for (const [k, f] of from.entries()) {
        const each = new Map(run.each([[f, 1]]));
        assert.ok(Math.abs([...each.values()].reduce((a, x) => a + x, 0) / run.total(...f) - 1) < 1e-9);
        for (const target of listed.filter((_, i) => i % 23 === k)) {
          const p = createDropCalculator(D, target, opts)(...f); const q = each.get(target) ?? 0;
          if (p || q) { seen++; assert.ok(Math.abs(q / p - 1) < 0.01, `${target.nameEn} 逐件 ${p}，整份 ${q}`); }
        }
      }
      assert.ok(seen >= 10, `只比到 ${seen} 件`);
    }
  });
  t('聖杯的整份清單計算：勾掉的件不再計入，全部收集後是 0；地獄打怪掉不到的只有那 17 件加滅絕與地獄火炬', () => {
    const calc = createListCalculator(D, listed, { diff: 2, players: 1, mf: 0 });
    const rank = (list) => rankSources(D, calc.pick(new Set(list)).total, { diff: 2 }, AREAS, monsterById);
    const top = rank(listed).named[0]; const got = calc.pick(new Set(listed)).each([[top.from, 1]]);
    const less = calc.pick(new Set(listed.filter((x) => x !== got[0][0])));
    assert.ok(Math.abs(less.total(...top.from) - (top.p - got[0][1])) < 1e-12); assert.equal(less.each([[top.from, 1]]).length, got.length - 1);
    assert.deepEqual(rank([]), { named: [], areas: [] });
    assert.equal(listed.length - calc.reachable.size, 19);
    assert.ok(['Annihilus', 'Hellfire Torch'].every((en) => !calc.reachable.has(listed.find((x) => x.nameEn === en))));
  });
  t('場景裡隨便一隻精英的機率：依各種怪的出現比例平均，不是取最容易掉的那一種', () => {
    // 亞瑞特高原 10 種怪每場抽 3 種，第一種一定是遠程怪（4 種之一），再依稀有度加權：overseer5 只能在第二、三種抽到
    assert.deepEqual(D.eliteShare[1][112], [0.0718, 0.1111, 0.0718, 0.0718, 0.1325, 0.1325, 0.1325, 0.1325, 0.0718, 0.0718]);
    for (const [k, shares] of D.eliteShare.entries()) for (const [id, w] of Object.entries(shares)) {
      const a = AREAS.find((x) => x.id === +id); assert.equal(w.length, (k ? a.mon[2] : D.normalElite[id] ?? a.mon[0]).length, a.nameEn);
      assert.ok(Math.abs(w.reduce((x, y) => x + y, 0) - 1) < 1e-3, a.nameEn);
    }
    const wind = listed.find((x) => x.nameEn === 'Windforce'); const opts = { diff: 2, players: 1, mf: 0 };
    const run = createListCalculator(D, listed, opts).pick(new Set([wind])); const rows = rankSources(D, run.total, opts, AREAS, monsterById).areas;
    for (const x of rows) { assert.ok(x.avg <= x.unique); if (x.from.every(([f]) => run.total(...f) === x.unique)) assert.equal(x.avg, x.unique); assert.ok(Math.abs((run.each(x.from)[0]?.[1] ?? 0) - x.avg) < 1e-12); }
    // 風之力：高原只有 overseer5 容易掉，用最容易掉的那一種來比會誤排第一
    const packs = (x) => AREAS.find((a) => a.id === x.area).packs[2].reduce((a, b) => a + b); const by = (f) => rows.filter(packs).sort((x, y) => f(y) * packs(y) - f(x) * packs(x))[0].area;
    assert.equal(by((x) => x.unique), 112); assert.notEqual(by((x) => x.avg), 112);
  });
  t('每個場景都有三個難度的每場精英隊伍數（levels.txt）；是 0 的只有本來就沒有隨機精英的場景，與隊伍由地圖放好的沃特大廳', () => {
    for (const a of AREAS) { assert.equal(a.packs?.length, 3, a.nameEn); for (const [lo, hi] of a.packs) assert.ok(lo >= 0 && lo <= hi, a.nameEn); }
    for (const d of [1, 2]) assert.deepEqual(AREAS.filter((a) => !a.packs[d][1]).map((a) => a.id), [8, 17, 51, 124]);
    for (const a of AREAS) if (!a.packs[0][1]) assert.ok(D.noElite[0].includes(a.id) || D.keyAreas.includes(a.id) || a.id === 124, a.nameEn);
  });
  t('符文產地：女伯爵兩份表取高的上限，任務獎勵有下限；徽章寫的上限和來源卡一致', () => {
    const src = (id) => RUNE_FARMING_SOURCES.find((s) => s.id === id); const drop = (id, d) => src(id).drops.find((x) => x.difficulty === d);
    assert.ok(coversRune(drop('countess', 'hell'), 28) && !coversRune(drop('countess', 'hell'), 29));
    assert.deepEqual([6, 7, 9, 10].map((n) => coversRune(src('qual_kehk').drops[0], n)), [false, true, true, false]);
    assert.deepEqual([14, 15, 25, 26].map((n) => coversRune(drop('hellforge', 'hell'), n)), [false, true, true, false]);
    // 下庫拉斯特的箱子（Act 3 Chest A～C）：8#、20#、30#
    assert.deepEqual(src('lower_kurast').drops.map((x) => x.maxRuneNumber), [8, 20, 30]);
    for (const [n, list] of Object.entries(RUNE_MILESTONE_BADGES)) for (const b of list) {
      assert.equal(b.runeNumber, +n);
      // 惡夢乳牛關寫的是一般母牛的上限，勇士與精英更高（來源卡寫 26#）
      if (/上限$/.test(b.badgeZh) && b.badgeZh !== '乳牛關(惡夢)上限') assert.ok(src(b.sourceId).drops.some((x) => [x.maxRuneNumber, x.specialMaxRuneNumber].includes(+n)), b.badgeZh);
    }
  });
  t('符文產地頁的首領符文上限與掉落表算出的一致，等級與符文名稱也是', () => {
    const who = { pindleskin: ['Pindleskin'], shenk_eldritch: ['Shenk the Overseer', 'Eldritch the Rectifier'], nihlathak: ['Nihlathak'], mephisto: ['Mephisto'], andariel: ['Andariel'], duriel: ['Duriel'], summoner: ['The Summoner'] };
    assert.deepEqual(BOSS_RUNE_DROP_CAPS.map((b) => b.id).sort(), Object.keys(who).sort());
    for (const b of BOSS_RUNE_DROP_CAPS) {
      ['normal', 'nightmare', 'hell'].forEach((d, diff) => {
        let cap = 33; while (cap && !who[b.id].some((en) => kill(rune(cap), en, { diff }) || (named(en).quest && kill(rune(cap), en, { diff }, true)))) cap--;
        const r = RUNES_DATA.find((x) => x.nameEn === b[`${d}MaxRuneEn`].split(' ')[1]);
        assert.equal(b[`${d}MaxRune`], cap, `${b.nameZh} ${d}`);
        assert.equal(b[`${d}MaxRuneZh`], `${cap}# ${r.name} (${r.nameEn})`); assert.equal(b[`${d}MaxRuneEn`], `${cap}# ${r.nameEn}`);
      });
      assert.equal(b.mlvlHell, Math.max(...who[b.id].map((en) => named(en).lvl[2])), b.nameZh);
    }
  });
}
