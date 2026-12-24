import type { CatalogEntry, SlotKind } from '../../../engine/catalog';

/** 紙娃娃上的實體槽位（武器 I／II 各有主手與副手） */
export type DollSlot = 'head' | 'neck' | 'body' | 'gloves' | 'belt' | 'ring1' | 'ring2' | 'boots' | 'weaponI' | 'shieldI' | 'weaponII' | 'shieldII';

export interface Equipped {
  entry: CatalogEntry;
  ethereal?: boolean;
  /** 使用者鑲嵌的寶石／符文／珠寶（Socketable id）。符文之語自身的符文不在此 */
  sockets?: string[];
  /** 白裝底材的孔數（暗金／套裝／符文之語為固定） */
  socketCount?: number;
  /** 「隨機單一技能」類屬性（奧姆斯長袍）由使用者選的技能英文名稱 */
  randomSkill?: string;
  /** 「掉落時抽一條」的屬性（怨靈步伐、蛋白石脈、俠盜之弓）由使用者選的結果（engine/modifiers 的 rollKey） */
  randomRoll?: string;
}

export type EquippedMap = Partial<Record<DollSlot, Equipped>>;

export const DOLL_SLOT_KIND: Record<DollSlot, SlotKind> = {
  head: 'head', neck: 'neck', body: 'body', gloves: 'gloves', belt: 'belt', ring1: 'ring', ring2: 'ring', boots: 'boots',
  weaponI: 'weapon', shieldI: 'shield', weaponII: 'weapon', shieldII: 'shield',
};

export const DOLL_SLOT_ZH: Record<DollSlot, string> = {
  head: '頭盔', neck: '護身符', body: '護甲', gloves: '手套', belt: '腰帶', ring1: '左戒指', ring2: '右戒指', boots: '鞋靴',
  weaponI: '主手武器 I', shieldI: '副手 I', weaponII: '主手武器 II', shieldII: '副手 II',
};

export const DOLL_SLOT_EN: Record<DollSlot, string> = {
  head: 'Helm', neck: 'Amulet', body: 'Armor', gloves: 'Gloves', belt: 'Belt', ring1: 'Left Ring', ring2: 'Right Ring', boots: 'Boots',
  weaponI: 'Main Hand I', shieldI: 'Off Hand I', weaponII: 'Main Hand II', shieldII: 'Off Hand II',
};

export type TabKey = 'stats' | 'gear' | 'skills' | 'merc';
export type Difficulty = 'normal' | 'nightmare' | 'hell';
export interface Quests { lifePotions: number; anya: number; lamEsen: number; skillPts: number }
export interface Alloc { str: number; dex: number; vit: number; ene: number }

/**
 * 傭兵（配裝模擬）。on＝計入傭兵的光環；equipped 用 head／body／weaponI，加上副手 shieldI（只有第三章鐵狼衛士的盾、第五章雙持野蠻人的第二把單手劍用得到），
 * 沿用紙娃娃的 Equipped 型別，存檔與引擎轉換都共用同一套。id 是 hireling.txt 的 Id（hireling.json 的 ids）。
 */
export interface MercState { on: boolean; id: number; level: number; equipped: EquippedMap }
export const MERC_SLOTS = ['head', 'body', 'weaponI', 'shieldI'] as const;
export type MercSlot = (typeof MERC_SLOTS)[number];
export const MERC_SLOT_ZH: Record<MercSlot, string> = { head: '頭盔', body: '護甲', weaponI: '武器', shieldI: '副手' };
export const MERC_SLOT_EN: Record<MercSlot, string> = { head: 'Helm', body: 'Armor', weaponI: 'Weapon', shieldI: 'Off-hand' };
export const DEFAULT_MERC: MercState = { on: false, id: 35, level: 80, equipped: {} };
