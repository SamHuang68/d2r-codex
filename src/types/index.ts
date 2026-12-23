/**
 * 聖休亞瑞典藏中樞 (D2R Sanctuary Codex) - 核心型別定義
 */

export type ItemRarity = 'normal' | 'magic' | 'rare' | 'set' | 'unique' | 'crafted' | 'rune';

export type GearSlot = 
  | 'weapon' 
  | 'shield' 
  | 'helm' 
  | 'armor' 
  | 'gloves' 
  | 'boots' 
  | 'belt' 
  | 'amulet' 
  | 'ring' 
  | 'charm'
  | 'jewel';

export interface BaseItem {
  id: string;
  name: string;
  nameEn: string;
  category: GearSlot;
  subCategory?: string;
  requiredLevel: number;
  requiredStr?: number;
  requiredDex?: number;
}

export interface RuneData {
  number: number;
  name: string;
  nameEn: string;
  weaponEffect: string;
  weaponEffectEn?: string;
  armorHelmEffect: string;
  armorHelmEffectEn?: string;
  shieldEffect: string;
  shieldEffectEn?: string;
  requiredLevel: number;
  cubeRecipe?: string;
  cubeRecipeEn?: string;
}

export interface RunewordData {
  id: string;
  name: string;
  nameEn: string;
  nameClassic?: string;
  runes: string[]; // e.g. ["Jah", "Ith", "Ber"]
  runeNumbers: number[]; // e.g. [31, 6, 30]
  sockets: number;
  allowedBases: string[];
  allowedBasesEn?: string[];
  /** 實際涵蓋的物品類型代碼（含上位類別，例如 pole、mele、weap）；分類與底材篩選用這個，不要用 allowedBases 的文字比對 */
  baseTypes: string[];
  requiredLevel: number;
  attributes: string[];
  attributesEn?: string[];
  ladderOnly?: boolean;
  isNewDLC?: boolean; // RotW / 2.6
  tags: string[]; // e.g. ["FCR", "Teleport", "CB", "Magic Find", "All Skills"]
  recommendedBases?: string;
  description?: string;
  imageUrl?: string;
}

export interface UniqueItemData {
  id: string;
  name: string;
  nameEn: string;
  nameClassic?: string;
  baseItem: string;
  baseItemEn?: string;
  baseItemId?: string;
  slot: GearSlot;
  requiredLevel: number;
  requiredStr?: number;
  requiredDex?: number;
  ladderOnly?: boolean;
  isNewDLC?: boolean;
  attributes: string[];
  attributesEn?: string[];
  flavorText?: string;
  tags?: string[];
  imageUrl?: string;
  grade?: 'normal' | 'exceptional' | 'elite';
  classOnly?: string | null;
  tc?: number | string;
  qlvl?: number | string;
  /** 遊戲資料表的編號與底材代碼（查掉落用） */
  gameId?: number;
  baseCode?: string;
}

export interface SetPiece {
  id: string;
  name: string;
  nameEn: string;
  nameClassic?: string;
  baseItem: string;
  baseItemEn?: string;
  baseItemId?: string;
  slot: GearSlot;
  requiredLevel: number;
  requiredStr?: number;
  requiredDex?: number;
  attributes: string[];
  attributesEn?: string[];
  setBonuses?: string[];
  imageUrl?: string;
  grade?: 'normal' | 'exceptional' | 'elite';
  classOnly?: string | null;
  tc?: number | string;
  qlvl?: number | string;
  /** 遊戲資料表的編號與底材代碼（查掉落用） */
  gameId?: number;
  baseCode?: string;
}

export interface SetItemCollection {
  id: string;
  name: string;
  nameEn: string;
  isClassSet?: boolean;
  class?: string | null;
  pieces: SetPiece[];
  partialBonusesEn?: { count: number; bonus: string }[];
  partialBonuses: { count: number; bonus: string }[];
  fullBonuses: string[];
  fullBonusesEn?: string[];
  imageUrl?: string;
}

export interface CubeRecipeData {
  id: string;
  category: 'socket' | 'upgrade' | 'repair' | 'craft' | 'misc';
  title: string;
  titleEn: string;
  inputs: string[];
  inputsEn?: string[];
  output: string;
  outputEn?: string;
  notes?: string;
  notesEn?: string;
}

export interface BreakpointData {
  characterClass: string;
  classNameEn: string;
  type: 'FCR' | 'FHR' | 'FBR' | 'IAS';
  variant?: string; // e.g. "Sorceress - Lightning/Chain Lightning" or "Paladin - Holy Shield"
  variantEn?: string;
  breakpoints: { frames: number; requiredValue: number }[];
  notes?: string;
  notesEn?: string;
}

export interface AreaLevelData {
  act: number;
  name: string;
  nameEn: string;
  areaLevel: number;
  isAlvl85: boolean;
  isTerrorZone: boolean;
  immunities: string[]; // e.g. ["Fire", "Cold"]
  chestsAndBosses?: string;
  chestsAndBossesEn?: string;
}

export interface CharacterClassData {
  id: string;
  name: string;
  nameEn: string;
  title: string;
  description: string;
  primaryAttributes: string;
  startingStats: {
    str: number;
    dex: number;
    vit: number;
    ene: number;
    life: number;
    mana: number;
  };
  statGains: {
    lifePerVit: number;
    manaPerEne: number;
    staminaPerVit: number;
  };
  skillTrees: {
    name: string;
    description: string;
    keySkills: string[];
  }[];
  popularBuilds: {
    name: string;
    tier: 'S' | 'A' | 'B';
    coreSkills: string;
    gearSummary: string;
  }[];
  isDLC?: boolean;
}

export interface HolyGrailState {
  obtainedItemIds: Record<string, boolean>; // itemId -> boolean
  etherealItemIds: Record<string, boolean>; // itemId -> boolean
  perfectRollIds: Record<string, boolean>;
  notes: Record<string, string>;
  lastUpdated: string;
}

export interface BuildPlanGear {
  helm?: string;
  armor?: string;
  weapon1?: string;
  shield1?: string;
  weapon2?: string;
  shield2?: string;
  gloves?: string;
  boots?: string;
  belt?: string;
  amulet?: string;
  ring1?: string;
  ring2?: string;
}

export interface CharacterBuildPlan {
  id: string;
  characterClass: string;
  buildName: string;
  targetLevel: number;
  gear: BuildPlanGear;
  customStats: {
    fcr: number;
    fhr: number;
    allResist: number;
    magicFind: number;
    allSkills: number;
  };
  notes?: string;
}
