import { clampMercLevel, hirelingById } from '../engine/mercenary';
import { resolveMercItem } from '../utils/mercPresetBridge';
import type { EquippedMap, MercState } from '../components/simulator/v2/types';
import type { BuildDef, PresetTier } from './simulatorPresets';

/**
 * 傭兵推薦：依「流派的傷害類型 × 目標」給出傭兵類型與三件裝備，並說明理由。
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
  hireWhyZh: string; hireWhyEn: string;
  weapon: MercGearAdvice; helm: MercGearAdvice; armor: MercGearAdvice;
  /** 這個目標在這個流派上的限制（例如傭兵沒辦法提高毒素傷害） */
  caveatZh?: string; caveatEn?: string;
}

// 第二章沙漠傭兵（地獄）：反抗 13、神聖冰凍 34、力量 35（engine/mercenary 的 hireling id）
const HIRE = { defiance: 13, holyFreeze: 34, might: 35 };

const g = (nameEn: string, whyZh: string, whyEn: string, baseNameEn?: string, ethereal = true): MercGearAdvice => ({ nameEn, baseNameEn, ethereal, whyZh, whyEn });
const INFINITY = g('Infinity', '信念靈氣降低敵人的火、冰、電抗性，配合破免符直接放大你的元素傷害', 'Conviction lowers enemy fire, cold, and lightning resistance, multiplying your elemental damage alongside a Sunder Charm', 'Giant Thresher');
const PRIDE = g('Pride', '專注靈氣提高全隊（含召喚物）的物理傷害，和力量靈氣可以同時生效', 'Concentration raises physical damage for the whole party, minions included, and stacks with Might', 'Giant Thresher');
const REAPER = g("The Reaper's Toll", '攻擊時觸發衰老：敵人物理抗性 −50%、變慢、傷害降低', 'Casts Decrepify on striking: enemies take 50% more physical damage, move slower, and hit softer');
const INSIGHT = g('Insight', '冥想靈氣回復法力，技能可以不停施放', 'Meditation restores mana so you can cast without stopping', 'Thresher');
const ANDY = g("Andariel's Visage", '攻速、吸血與力量，傭兵打得快也補得回來', 'Attack speed, life steal, and strength keep the mercenary fast and healthy');
const GAZE = g('Vampiregaze', '物理減免加雙吸，傭兵自己就站得住', 'Physical damage reduction with life and mana steal keeps the mercenary standing');
const FORT = g('Fortitude', '+300% 傷害、全抗與大量防禦，傷害與生存兼顧', '+300% damage, all resistances, and heavy defense cover both damage and survival', 'Sacred Armor');
const TREACHERY = g('Treachery', '被打時觸發影散：全抗與物理減免，另有攻速', 'Fade triggers when struck for resistances and damage reduction, with attack speed on top', 'Archon Plate');

export function adviseMerc(b: Pick<BuildDef, 'id' | 'sunder' | 'classCode'>, goal: MercGoal, opts: { playerHasConviction?: boolean } = {}): MercAdvice {
  const archetype = mercArchetype(b);
  if (goal === 'tank') {
    // 死靈法師自己下詛咒，死神喪鐘的衰老會把它蓋掉，所以改拿靈光
    const curseClash = b.classCode === 'nec';
    return {
      goal, archetype, hirelingId: HIRE.defiance,
      hireWhyZh: '反抗靈氣大幅提高全隊防禦，傭兵被打中的次數變少', hireWhyEn: 'Defiance greatly raises party defense, so the mercenary is hit less often',
      weapon: curseClash ? INSIGHT : REAPER, helm: GAZE, armor: FORT,
      ...(curseClash ? { caveatZh: '死神喪鐘的衰老會蓋掉你自己下的詛咒，所以武器改用靈光。', caveatEn: "The Reaper's Toll would overwrite your own curses with Decrepify, so the weapon is Insight instead." } : {}),
    };
  }
  if (goal === 'sustain') {
    return {
      goal, archetype, hirelingId: HIRE.holyFreeze,
      hireWhyZh: '神聖冰凍靈氣讓周圍敵人緩速（冰免疫的怪也會變慢），你和傭兵都更安全', hireWhyEn: 'Holy Freeze slows nearby enemies, cold immunes included, keeping you and the mercenary safer',
      weapon: INSIGHT, helm: ANDY, armor: TREACHERY,
    };
  }
  const might = { hirelingId: HIRE.might, hireWhyZh: '力量靈氣提高全隊的物理傷害', hireWhyEn: 'Might raises physical damage for the whole party' };
  const base = { goal, archetype, helm: ANDY, armor: FORT };
  switch (archetype) {
    case 'elemental':
      if (opts.playerHasConviction) return { ...base, ...might, weapon: INSIGHT, caveatZh: '你自己拿著無限，信念靈氣不會疊加，傭兵改拿靈光讓你不停施放。', caveatEn: 'You already wield Infinity and Conviction does not stack, so the mercenary carries Insight to keep you casting.' };
      return { ...base, ...might, hireWhyZh: '力量靈氣讓傭兵自己多打一點；真正的增傷來自武器的信念靈氣', hireWhyEn: 'Might adds to the mercenary’s own hits; the real boost comes from Conviction on the weapon', weapon: INFINITY };
    case 'physical': case 'summon':
      return { ...base, ...might, weapon: PRIDE };
    case 'physSpell':
      return { ...base, ...might, weapon: REAPER, caveatZh: '這個流派的主力是物理法術，靈氣的強化傷害對它沒用；衰老降低敵人物理抗性才有效。', caveatEn: 'The main skill is a physical spell, so damage auras do not affect it; lowering enemy physical resistance with Decrepify does.' };
    case 'poison':
      return { ...base, ...might, weapon: INSIGHT, caveatZh: '傭兵沒有辦法直接提高毒素傷害（信念靈氣不降毒抗），所以改成讓你不停施放。', caveatEn: 'A mercenary cannot directly raise poison damage because Conviction does not lower poison resistance, so this keeps you casting instead.' };
    default:
      return { ...base, ...might, weapon: INSIGHT, caveatZh: '傭兵沒有辦法直接提高魔法傷害（沒有降低魔法抗性的靈氣），所以改成讓你不停施放。', caveatEn: 'A mercenary cannot directly raise magic damage because no aura lowers magic resistance, so this keeps you casting instead.' };
  }
}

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
