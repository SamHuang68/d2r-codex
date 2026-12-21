import { clampMercLevel, hirelingById } from '../engine/mercenary';
import { resolveMercItem } from '../utils/mercPresetBridge';
import type { EquippedMap, MercState } from '../components/simulator/v2/types';
import type { BuildDef, PresetTier } from './simulatorPresets';

/**
 * 傭兵推薦：依「流派的傷害類型 × 目標」給出一到數個方案（傭兵類型與三件裝備），並說明理由。
 * 這是社群常見搭配整理成的規則，不是引擎算出來的最佳解：傭兵的攻速、詛咒與光環對玩家傷害的實際加成沒有模擬。
 * 百科的「傭兵搭配矩陣」（data/mercenaryMatrix.ts）是另一份逐流派的文字攻略，只涵蓋部分流派、分入門／打寶／頂規三檔；
 * 這裡涵蓋配裝器的全部流派，分的是目標，裝備解析沿用同一支程式（utils/mercPresetBridge.ts）。
 */
export type MercGoal = 'damage' | 'tank' | 'sustain';
export const MERC_GOALS: MercGoal[] = ['damage', 'tank', 'sustain'];
export const MERC_GOAL_LABEL: Record<MercGoal, { zh: string; en: string; hintZh: string; hintEn: string }> = {
  damage: { zh: '傷害最大化', en: 'Max Damage', hintZh: '讓你的流派打得更痛', hintEn: 'Make your build hit harder' },
  tank: { zh: '鐵壁', en: 'Iron Wall', hintZh: '傭兵最不容易死，替你扛怪', hintEn: 'A mercenary that survives and holds the line' },
  sustain: { zh: '續航控場', en: 'Sustain & Control', hintZh: '回魔、緩速，打得久又安全', hintEn: 'Mana, slows, and safer long runs' },
};

/** 流派的傷害類型（決定傭兵能怎麼幫上忙） */
export type MercArchetype = 'elemental' | 'poison' | 'magic' | 'physical' | 'physSpell' | 'summon';
const ARCHETYPE_OVERRIDE: Record<string, MercArchetype> = {
  'bar-berserk': 'physical', // 狂暴之擊把物理傷害轉成魔法，力量與專注一樣有用
  'dru-tornado': 'physSpell', // 龍捲風是物理法術：光環的強化傷害沒用，降物理抗性才有用
  'nec-summoner': 'summon', 'war-demon-enslavement': 'summon',
};
const BY_SUNDER: Record<string, MercArchetype> = {
  'Crack of the Heavens': 'elemental', 'Cold Rupture': 'elemental', 'Flame Rift': 'elemental',
  'Rotting Fissure': 'poison', 'Black Cleft': 'magic', 'Bone Break': 'physical',
};
export const mercArchetype = (b: Pick<BuildDef, 'id' | 'sunder'>): MercArchetype => ARCHETYPE_OVERRIDE[b.id] ?? BY_SUNDER[b.sunder[0]] ?? 'physical';

export interface MercGearAdvice { nameEn: string; baseNameEn?: string; ethereal?: boolean; whyZh: string; whyEn: string }
export interface MercAdvice {
  goal: MercGoal; archetype: MercArchetype; hirelingId: number;
  /** 方案名稱（同一個目標有多個方案時用來區分） */
  titleZh: string; titleEn: string;
  hireWhyZh: string; hireWhyEn: string;
  weapon: MercGearAdvice; helm: MercGearAdvice; armor: MercGearAdvice;
  /** 這個方案在這個流派上的限制（例如傭兵沒辦法提高毒素傷害） */
  caveatZh?: string; caveatEn?: string;
}

// 地獄難度的傭兵（engine/mercenary 的 hireling id）：第一章冰箭 5；第二章反抗 13、祈禱 12、神聖冰凍 34、力量 35；第五章猛擊 28
const HIRE = { rogueCold: 5, prayer: 12, defiance: 13, holyFreeze: 34, might: 35, barbBash: 28 };
/** 主力是弓的流派：第一章弓手配信心是首選 */
const BOW_BUILDS = new Set(['ama-strafe', 'ama-multishot']);

const g = (nameEn: string, whyZh: string, whyEn: string, baseNameEn?: string, ethereal = true): MercGearAdvice => ({ nameEn, baseNameEn, ethereal, whyZh, whyEn });
const INFINITY = g('Infinity', '信念靈氣降低敵人的火、冰、電抗性，配合破免符直接放大你的元素傷害', 'Conviction lowers enemy fire, cold, and lightning resistance, multiplying your elemental damage alongside a Sunder Charm', 'Giant Thresher');
const PRIDE = g('Pride', '專注靈氣提高全隊（含召喚物）的物理傷害，和力量靈氣可以同時生效', 'Concentration raises physical damage for the whole party, minions included, and stacks with Might', 'Giant Thresher');
const REAPER = g("The Reaper's Toll", '攻擊時觸發衰老：敵人物理抗性 −50%、變慢、傷害降低', 'Casts Decrepify on striking: enemies take 50% more physical damage, move slower, and hit softer');
const INSIGHT = g('Insight', '冥想靈氣回復法力，技能可以不停施放', 'Meditation restores mana so you can cast without stopping', 'Thresher');
// 弓不會損耗耐久，也沒有無形的必要，所以不勾無形
const FAITH = g('Faith', '狂熱靈氣同時提高全隊（含召喚物）的傷害、攻擊速度與命中率', 'Fanaticism raises damage, attack speed, and attack rating for the whole party, minions included', 'Grand Matron Bow', false);
const ANDY = g("Andariel's Visage", '攻速、吸血與力量，傭兵打得快也補得回來', 'Attack speed, life steal, and strength keep the mercenary fast and healthy');
const GAZE = g('Vampiregaze', '物理減免加雙吸，傭兵自己就站得住', 'Physical damage reduction with life and mana steal keeps the mercenary standing');
const FORT = g('Fortitude', '+300% 傷害、全抗與大量防禦，傷害與生存兼顧', '+300% damage, all resistances, and heavy defense cover both damage and survival', 'Sacred Armor');
const TREACHERY = g('Treachery', '被打時觸發影散：全抗與物理減免，另有攻速', 'Fade triggers when struck for resistances and damage reduction, with attack speed on top', 'Archon Plate');
// 沙薩比的崇高禮讚：三件剛好佔滿傭兵的三個欄位，套裝物品沒有無形版
const SAZABI_SWORD = g("Sazabi's Cobalt Redeemer", '套裝的武器；三件湊齊才有全套加成', 'The set weapon; all three pieces are needed for the full set bonus', undefined, false);
const SAZABI_HELM = g("Sazabi's Mental Sheath", '套裝的頭盔，本身帶火抗與電抗', 'The set helm, with fire and lightning resistance of its own', undefined, false);
const SAZABI_ARMOR = g("Sazabi's Ghost Liberator", '套裝的護甲；全套加成：全抗 +30、生命 +27%、吸血 15%、物理減免 16%', 'The set armor; full set bonus: +30 all resistances, +27% life, 15% life steal, 16% physical damage reduction', undefined, false);

export interface MercAdviceOpts { /** 玩家主手武器的英文名：自己已有同一個靈氣時不重複推薦（靈氣不疊加） */ playerWeaponEn?: string }

/** 這個流派、這個目標的全部方案；第一個是預設（範本帶入的就是它） */
export function adviseMercOptions(b: Pick<BuildDef, 'id' | 'sunder' | 'classCode'>, goal: MercGoal, opts: MercAdviceOpts = {}): MercAdvice[] {
  const archetype = mercArchetype(b);
  // 死靈法師自己下詛咒，死神喪鐘的衰老會把它蓋掉
  const curseClash = b.classCode === 'nec';
  if (goal === 'tank') {
    return [{
      goal, archetype, hirelingId: HIRE.defiance, titleZh: '反抗傭兵＋死神喪鐘', titleEn: "Defiance + The Reaper's Toll",
      hireWhyZh: '反抗靈氣大幅提高全隊防禦，傭兵被打中的次數變少', hireWhyEn: 'Defiance greatly raises party defense, so the mercenary is hit less often',
      weapon: curseClash ? INSIGHT : REAPER, helm: GAZE, armor: FORT,
      ...(curseClash ? { titleZh: '反抗傭兵＋靈光', titleEn: 'Defiance + Insight', caveatZh: '死神喪鐘的衰老會蓋掉你自己下的詛咒，所以武器改用靈光。', caveatEn: "The Reaper's Toll would overwrite your own curses with Decrepify, so the weapon is Insight instead." } : {}),
    }, {
      goal, archetype, hirelingId: HIRE.barbBash, titleZh: '野蠻人＋沙薩比全套', titleEn: "Barbarian + full Sazabi's set",
      hireWhyZh: '第五章野蠻人的基礎生命是所有傭兵裡最高的，還會用戰鬥怒吼降低敵人的傷害與防禦', hireWhyEn: 'The Act 5 Barbarian has the highest base life of any mercenary and uses Battle Cry to lower enemy damage and defense',
      weapon: SAZABI_SWORD, helm: SAZABI_HELM, armor: SAZABI_ARMOR,
      caveatZh: '沒有靈氣可以分給你，純粹是傭兵自己很難死。套裝好湊，不需要高階符文。', caveatEn: 'It shares no aura with you; the mercenary is simply very hard to kill. The set is easy to collect and needs no high runes.',
    }];
  }
  if (goal === 'sustain') {
    return [{
      goal, archetype, hirelingId: HIRE.holyFreeze, titleZh: '神聖冰凍傭兵＋靈光', titleEn: 'Holy Freeze + Insight',
      hireWhyZh: '神聖冰凍靈氣讓周圍敵人緩速（冰免疫的怪也會變慢），你和傭兵都更安全', hireWhyEn: 'Holy Freeze slows nearby enemies, cold immunes included, keeping you and the mercenary safer',
      weapon: INSIGHT, helm: ANDY, armor: TREACHERY,
    }, {
      goal, archetype, hirelingId: HIRE.prayer, titleZh: '祈禱傭兵＋靈光', titleEn: 'Prayer + Insight',
      hireWhyZh: '祈禱靈氣持續補血；配上靈光的冥想靈氣，全隊（含召喚物）同時回血又回魔', hireWhyEn: 'Prayer heals over time; with Meditation from Insight the whole party, minions included, regains life and mana together',
      weapon: INSIGHT, helm: ANDY, armor: TREACHERY,
      caveatZh: '沒有緩速，適合不怕被近身、或帶一群召喚物的打法。', caveatEn: 'No slow, so it suits builds that do not mind being approached or that field a pack of minions.',
    }];
  }
  const base = { goal, archetype, helm: ANDY, armor: FORT };
  const might = { ...base, hirelingId: HIRE.might, hireWhyZh: '力量靈氣提高全隊的物理傷害', hireWhyEn: 'Might raises physical damage for the whole party' };
  const pride: MercAdvice = { ...might, titleZh: '力量傭兵＋驕傲', titleEn: 'Might + Pride', weapon: PRIDE };
  const reaper: MercAdvice = { ...might, titleZh: '力量傭兵＋死神喪鐘', titleEn: "Might + The Reaper's Toll", weapon: REAPER };
  const faith: MercAdvice = {
    ...base, hirelingId: HIRE.rogueCold, titleZh: '弓手＋信心', titleEn: 'Rogue + Faith', weapon: FAITH,
    hireWhyZh: '第一章弓手站在遠處射擊，不容易死；冰箭還會讓敵人緩速', hireWhyEn: 'The Act 1 Rogue shoots from range and rarely dies; her cold arrows also chill enemies',
  };
  switch (archetype) {
    case 'elemental':
      if (opts.playerWeaponEn === 'Infinity') return [{ ...might, titleZh: '力量傭兵＋靈光', titleEn: 'Might + Insight', weapon: INSIGHT, caveatZh: '你自己拿著無限，信念靈氣不會疊加，傭兵改拿靈光讓你不停施放。', caveatEn: 'You already wield Infinity and Conviction does not stack, so the mercenary carries Insight to keep you casting.' }];
      return [{ ...might, titleZh: '力量傭兵＋無限', titleEn: 'Might + Infinity', hireWhyZh: '力量靈氣讓傭兵自己多打一點；真正的增傷來自武器的信念靈氣', hireWhyEn: 'Might adds to the mercenary’s own hits; the real boost comes from Conviction on the weapon', weapon: INFINITY }];
    case 'physical': case 'summon': {
      // 自己拿信心時狂熱靈氣不疊加，不再推薦信心弓手；死靈自己下詛咒，不推薦死神喪鐘
      const list = BOW_BUILDS.has(b.id) ? [faith, pride, reaper] : [pride, faith, reaper];
      return list.filter((x) => !(x === faith && opts.playerWeaponEn === 'Faith') && !(x === reaper && curseClash));
    }
    case 'physSpell':
      return [{ ...reaper, caveatZh: '這個流派的主力是物理法術，靈氣的強化傷害對它沒用；衰老降低敵人物理抗性才有效。', caveatEn: 'The main skill is a physical spell, so damage auras do not affect it; lowering enemy physical resistance with Decrepify does.' }];
    case 'poison':
      return [{ ...might, titleZh: '力量傭兵＋靈光', titleEn: 'Might + Insight', weapon: INSIGHT, caveatZh: '傭兵沒有辦法直接提高毒素傷害（信念靈氣不降毒抗），所以改成讓你不停施放。', caveatEn: 'A mercenary cannot directly raise poison damage because Conviction does not lower poison resistance, so this keeps you casting instead.' }];
    default:
      return [{ ...might, titleZh: '力量傭兵＋靈光', titleEn: 'Might + Insight', weapon: INSIGHT, caveatZh: '傭兵沒有辦法直接提高魔法傷害（沒有降低魔法抗性的靈氣），所以改成讓你不停施放。', caveatEn: 'A mercenary cannot directly raise magic damage because no aura lowers magic resistance, so this keeps you casting instead.' }];
  }
}
/** 預設方案 */
export const adviseMerc = (b: Pick<BuildDef, 'id' | 'sunder' | 'classCode'>, goal: MercGoal, opts: MercAdviceOpts = {}): MercAdvice => adviseMercOptions(b, goal, opts)[0];

/** 流派範本各檔位預設帶的傭兵目標 */
export const goalOfTier = (t: PresetTier): MercGoal => (t === 'bis' ? 'damage' : t === 'tankEff' || t === 'tankMax' ? 'tank' : 'sustain');

/** 建議 → 配裝器的傭兵狀態（開啟、等級跟玩家、三件裝備）。找不到的裝備列在 errors */
export function mercStateFromAdvice(a: MercAdvice, playerLevel: number): { merc: MercState; errors: string[] } {
  const errors: string[] = []; const equipped: EquippedMap = {};
  const put = (slot: 'weaponI' | 'head' | 'body', kind: 'weapon' | 'head' | 'body', x: MercGearAdvice) => {
    const r = resolveMercItem({ name: '', nameEn: x.nameEn, baseNameEn: x.baseNameEn, ethereal: x.ethereal }, kind, errors); if (r) equipped[slot] = r;
  };
  put('weaponI', 'weapon', a.weapon); put('head', 'head', a.helm); put('body', 'body', a.armor);
  const h = hirelingById(a.hirelingId);
  return { merc: { on: true, id: a.hirelingId, level: h ? clampMercLevel(h, playerLevel) : playerLevel, equipped }, errors };
}
