import hirelingJson from '../data/game/hireling.json';
import { actZh } from '../utils/actLabel';
import { expandItem, hasWeaponDamage, itemDefenseOf, perLevelAdd, setBonusEntries, weaponRangeOf } from './character';
import { CLASS_CODES, tabId } from './classes';
import { skillByName, type GameSkill } from './skills';
import type { CharacterResult, EquippedItem, GameData, StatEntry } from './types';

/**
 * 傭兵。資料來自遊戲 hireling.txt 的擴充版資料（資料管線輸出 hireling.json）。
 *
 * 成長規則：每個類型有幾個「等級檢查點」（rows）。傭兵等級落在兩個檢查點之間時，取最接近的下方檢查點，
 * 加上每級成長外推。每級成長的單位由相鄰檢查點驗證過（見 scripts/test_engine.mjs）：
 *   生命、防禦、命中 ×1；力量、敏捷 ÷8 進位；傷害 ÷8 四捨五入；抗性 ÷4 進位；技能等級 ÷32 進位；技能施放機率 ÷4 進位。
 * 外推到下一個檢查點時，防禦與抗性會有幾點的不連續（資料表本身如此），不是計算錯誤。
 * 遊戲內實測值沒有核對過；傭兵等級不能低於該難度的第一個檢查點（雇得到的最低等級）。
 */
export interface HireSkill { nameEn: string; name: string; mode: number; chance: number; chanceLvl: number; level: number; levelLvl: number }
export interface HireRow {
  level: number; hp: number; hpLvl: number; def: number; defLvl: number; str: number; strLvl: number; dex: number; dexLvl: number;
  ar: number; arLvl: number; dmgMin: number; dmgMax: number; dmgLvl: number;
  res: { fire: [number, number]; cold: [number, number]; lightning: [number, number]; poison: [number, number] };
  skills: HireSkill[];
}
export interface Hireling {
  id: number; ids: number[]; hireling: string; subType: string; act: number; difficulty: 1 | 2 | 3;
  typeZh: string; desc: string; class?: string; maxLevelDiff: number; rows: HireRow[];
}

export const HIRELINGS = hirelingJson as unknown as Hireling[];
const byId = new Map<number, Hireling>(HIRELINGS.flatMap((h) => h.ids.map((id) => [id, h] as [number, Hireling])));
export const hirelingById = (id: number): Hireling | undefined => byId.get(id);
export const DIFFICULTY_ZH: Record<number, string> = { 1: '普通', 2: '惡夢', 3: '地獄' };
export const hirelingLabel = (h: Hireling, isEn = false): string => isEn ? `Act ${h.act} ${h.hireling} · ${h.subType}` : `${actZh(h.act)} ${h.typeZh}・${h.desc}（${DIFFICULTY_ZH[h.difficulty]}）`;
/** 這個類型雇得到的最低等級（第一個檢查點） */
export const hirelingMinLevel = (h: Hireling): number => h.rows[0].level;
export const MERC_MAX_LEVEL = 99;
/** 副手能放什麼：第三章鐵狼衛士拿盾，第五章雙持型野蠻人拿第二把單手劍，其餘沒有副手（社群共識，遊戲資料表沒有這項規則） */
export const mercOffhandKind = (h: Pick<Hireling, 'act' | 'subType'>): 'shield' | 'weapon' | undefined => (h.act === 3 ? 'shield' : h.act === 5 && h.subType.startsWith('1hs') ? 'weapon' : undefined);
export const clampMercLevel = (h: Hireling, level: number): number => Math.max(hirelingMinLevel(h), Math.min(MERC_MAX_LEVEL, Math.round(level) || hirelingMinLevel(h)));

export interface MercSkillAt { nameEn: string; name: string; mode: number; level: number; chance: number; /** 裝備加的等級（已含在 level 裡）；未加裝備的原始值沒有這一欄 */ plus?: number }
export interface MercBase {
  /** 外推用的檢查點等級 */
  rowLevel: number;
  life: number; defense: number; ar: number; str: number; dex: number;
  damage: { min: number; max: number };
  resist: { fire: number; cold: number; lightning: number; poison: number };
  skills: MercSkillAt[];
}

/** 從一個檢查點往上外推到指定等級（等級不得低於該檢查點） */
export function mercBaseFromRow(row: HireRow, lv: number): MercBase {
  const dl = lv - row.level;
  const res = (p: [number, number]) => p[0] + Math.ceil((p[1] * dl) / 4);
  return {
    rowLevel: row.level,
    life: row.hp + row.hpLvl * dl, defense: row.def + row.defLvl * dl, ar: row.ar + row.arLvl * dl,
    str: row.str + Math.ceil((row.strLvl * dl) / 8), dex: row.dex + Math.ceil((row.dexLvl * dl) / 8),
    damage: { min: row.dmgMin + Math.round((row.dmgLvl * dl) / 8), max: row.dmgMax + Math.round((row.dmgLvl * dl) / 8) },
    resist: { fire: res(row.res.fire), cold: res(row.res.cold), lightning: res(row.res.lightning), poison: res(row.res.poison) },
    skills: row.skills.map((s) => ({ nameEn: s.nameEn, name: s.name, mode: s.mode, level: s.level + Math.ceil((s.levelLvl * dl) / 32), chance: s.chance + Math.ceil((s.chanceLvl * dl) / 4) })),
  };
}

/** 傭兵等級 → 基礎數值（未穿裝備）：取最接近的下方檢查點外推 */
export function mercBaseAt(h: Hireling, level: number): MercBase {
  const lv = clampMercLevel(h, level);
  let row = h.rows[0];
  for (const r of h.rows) if (r.level <= lv) row = r;
  return mercBaseFromRow(row, lv);
}

export interface MercAura { skill: GameSkill; level: number; source: 'native' | 'item' }
export interface MercResult {
  hireling: Hireling; level: number; base: MercBase;
  life: number; defense: number; ar: number; str: number; dex: number;
  /** 抗性（已套用上限 75＋最大抗性加成） */
  resist: { fire: number; cold: number; lightning: number; poison: number };
  /** 未截斷的抗性（基礎＋裝備） */
  rawResist: { fire: number; cold: number; lightning: number; poison: number };
  /** 武器傷害（含強化傷害、力量敏捷加成）；沒武器時沒有 */
  weaponDamage?: { min: number; max: number; twoHanded: boolean };
  /** 副手武器的傷害（雙持野蠻人的第二把劍），算法同主手 */
  offhandDamage?: { min: number; max: number; twoHanded: boolean };
  /** 裝備給的「+所有技能」（每個技能都加的部分）；各技能實際加了多少看 skills[].plus */
  plusSkills: number;
  /** 傭兵的技能（等級已含 +所有技能）；base.skills 是未加裝備的原始值 */
  skills: MercSkillAt[];
  /** 其他裝備提供的數值（已合計），供顯示 */
  bonuses: StatEntry[];
  auras: MercAura[];
  unhandled: CharacterResult['unhandled'];
}

const RES = [['fire', 'fireresist', 'maxfireresist'], ['cold', 'coldresist', 'maxcoldresist'], ['lightning', 'lightresist', 'maxlightresist'], ['poison', 'poisonresist', 'maxpoisonresist']] as const;
const RES_CAP = 75;
/** 顯示「其他裝備提供的數值」時要列出的屬性（沒有對應欄位的才列，生命／防禦／抗性／力敏另有專屬欄） */
const BONUS_STATS = ['item_fasterattackrate', 'item_fastergethitrate', 'lifedrainmindam', 'manadrainmindam', 'item_crushingblow', 'item_deadlystrike', 'item_openwounds', 'item_magicbonus', 'damageresist', 'normal_damage_reduction', 'magic_damage_reduction', 'item_cannotbefrozen', 'item_slow', 'item_attackertakesdamage', 'item_tohit_percent'];

/**
 * 傭兵 ＋ 裝備（頭盔、護甲、武器，以及鐵狼的盾或雙持野蠻人的副手劍）→ 數值。主手與副手劍各自只吃自己的傷害強化與固定傷害，其餘屬性共用。裝備展開、防禦與武器傷害和玩家共用同一組公式。
 * 沒有納入的規則（遊戲內有，但沒有可核對的來源）：敏捷帶來的防禦、命中率公式、傭兵本身傷害與武器傷害如何合併。
 */
export function computeMercenary(data: GameData, input: { hireling: Hireling; level: number; items: EquippedItem[] }): MercResult {
  const { hireling } = input; const level = clampMercLevel(hireling, input.level);
  const base = mercBaseAt(hireling, level);
  const unhandled: CharacterResult['unhandled'] = [];
  const calcs = input.items.map((item) => expandItem(data, item, unhandled));
  const setBonus = setBonusEntries(data, input.items, unhandled);
  const bag: Record<string, number> = {}; const perLevelLife = { hp: 0 };
  const add = (k: string, v: number) => { bag[k] = (bag[k] ?? 0) + v; };
  const auraLevels = new Map<string, number>();
  // 職業、技能頁、單一技能的 +技能（param 分別是職業編號、技能頁編號、技能名），和玩家端同一種分法
  const plusClass: Record<number, number> = {}; const plusTab: Record<number, number> = {}; const plusSingle: Record<string, number> = {};
  for (const e of [...calcs.flatMap((c) => c.entries), ...setBonus.entries]) {
    if (e.stat === 'item_addclassskills') { const k = Number(e.param); plusClass[k] = (plusClass[k] ?? 0) + e.value; continue; }
    if (e.stat === 'item_addskill_tab') { const k = Number(e.param); plusTab[k] = (plusTab[k] ?? 0) + e.value; continue; }
    if (e.stat === 'item_singleskill' || e.stat === 'item_nonclassskill') { const k = String(e.param); plusSingle[k] = (plusSingle[k] ?? 0) + e.value; continue; }
    if (e.stat === 'item_aura' && typeof e.param === 'string') { auraLevels.set(e.param, Math.max(auraLevels.get(e.param) ?? 0, e.value)); continue; }
    const pl = perLevelAdd(data, e.stat, e.value, level);
    if (pl) { if (pl.target === 'maxhp') perLevelLife.hp += pl.add; else add(pl.target, pl.add); continue; }
    if (e.param !== undefined) continue;
    add(e.stat, e.value);
  }
  const baseByCode = new Map(data.bases.map((b) => [b.code, b]));
  let gearDefense = 0;
  for (const c of calcs) gearDefense += itemDefenseOf(data, baseByCode.get(c.item.baseCode), c, level);
  // 套裝加成的固定防禦不屬於任何一件，另外加上
  const setDefense = setBonus.entries.filter((e) => e.stat === 'armorclass').reduce((s, e) => s + e.value, 0);

  const str = base.str + Math.floor(bag.strength ?? 0); const dex = base.dex + Math.floor(bag.dexterity ?? 0);
  const life = Math.floor((base.life + (bag.maxhp ?? 0)) * (1 + (bag.item_maxhp_percent ?? 0) / 100) + perLevelLife.hp);
  const ar = Math.floor((base.ar + (bag.tohit ?? 0)) * (1 + (bag.item_tohit_percent ?? 0) / 100));

  const resist = {} as MercResult['resist']; const rawResist = {} as MercResult['rawResist'];
  for (const [k, stat, maxStat] of RES) {
    rawResist[k] = base.resist[k] + (bag[stat] ?? 0);
    resist[k] = Math.min(RES_CAP + (bag[maxStat] ?? 0), rawResist[k]);
  }

  // 每把武器只吃自己的傷害詞綴：另一把（主手看副手、副手看主手）的強化傷害與固定傷害要扣掉
  const own = (c: (typeof calcs)[number] | undefined, stat: string) => (c ? c.entries.filter((e) => e.stat === stat && e.param === undefined).reduce((s, e) => s + e.value, 0) : 0);
  const damageOf = (slot: 'weapon' | 'weapon2'): MercResult['weaponDamage'] => {
    const c = calcs.find((x) => x.item.slot === slot); const wb = c && baseByCode.get(c.item.baseCode);
    if (!c || !hasWeaponDamage(wb)) return undefined;
    const other = calcs.find((x) => x.item.slot === (slot === 'weapon' ? 'weapon2' : 'weapon'));
    const v = (stat: string) => (bag[stat] ?? 0) - own(other, stat);
    // item_normaldamage＝「傷害 +N」（悔恨），最小與最大傷害各加 N
    return { ...weaponRangeOf(wb, c.item.ethereal, str, dex, { minPct: v('item_mindamage_percent'), maxPct: v('item_maxdamage_percent'), minFlat: v('mindamage') + v('item_normaldamage'), maxFlat: v('maxdamage') + v('item_normaldamage') }), twoHanded: !!(wb.twoHanded && wb.minDam2h !== undefined) };
  };
  const weaponDamage = damageOf('weapon'); const offhandDamage = damageOf('weapon2');

  // 裝備的 +技能會提高傭兵自己的技能與原生光環等級（裝備給的光環等級固定，不受影響）。
  // 「+所有技能」每個技能都加；職業、技能頁、單一技能的加成看技能本身屬於哪個職業、哪一頁（例如鐵狼的冰川之槍吃 +魔法使技能、+冰寒法術、+冰川之槍）。
  // 遊戲內傭兵是否真的吃職業類加成沒有可核對的來源，這裡是照技能歸屬推定。
  const plusSkills = Math.floor(bag.item_allskills ?? 0);
  const plusOf = (nameEn: string): number => {
    const sk = skillByName(nameEn); if (!sk) return plusSkills;
    return plusSkills + (plusClass[CLASS_CODES.indexOf(sk.charClass)] ?? 0) + (plusTab[tabId(sk.charClass, sk.page)] ?? 0) + (plusSingle[sk.nameEn] ?? 0);
  };
  const skills = base.skills.map((s) => { const plus = plusOf(s.nameEn); return { ...s, level: s.level + plus, plus }; });
  const auras: MercAura[] = [];
  const addAura = (name: string, lvl: number, source: MercAura['source']) => {
    // 沒有全隊數值的光環（例如庇護：只對不死怪物有效）也列出來，才看得到傭兵身上有它
    const sk = skillByName(name); if (!sk || !(sk.auraStats || sk.aura)) return;
    const cur = auras.find((a) => a.skill.id === sk.id);
    if (cur) { if (lvl > cur.level) { cur.level = lvl; cur.source = source; } } else auras.push({ skill: sk, level: lvl, source });
  };
  for (const s of skills) if (s.mode === 1) addAura(s.nameEn, s.level, 'native');
  for (const [name, lvl] of auraLevels) addAura(name, lvl, 'item');

  const bonuses = BONUS_STATS.map((stat) => ({ stat, value: bag[stat] ?? 0 })).filter((b) => b.value);
  return { hireling, level, base, life, defense: base.defense + gearDefense + setDefense, ar, str, dex, resist, rawResist, weaponDamage, offhandDamage, plusSkills, skills, bonuses, auras, unhandled };
}
