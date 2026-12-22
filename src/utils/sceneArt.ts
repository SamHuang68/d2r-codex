import type { CSSProperties } from 'react';

/** 場景畫：scripts/scene-art 算圖產生。每張有 1920 寬與 1100 寬兩個檔，窄畫面用後者（見 index.css 的 --art） */
const FILES = import.meta.glob<string>('../assets/scenes/*.webp', { eager: true, query: '?url', import: 'default' });

const TAB_SCENE: Record<string, string> = {
  overview: 'sanctuary', patches: 'library', about: 'library',
  characters: 'camp', mercenaries: 'camp', skills: 'arcane', planner: 'armory', breakpoints: 'gears', experience: 'mountain', leveling: 'jungle',
  items: 'armory', upgrades: 'forge', bases: 'forge', runewords: 'stones', runes: 'stones', props: 'hoard',
  cube: 'alchemy', affixes: 'alchemy', valuation: 'hoard', grail: 'hoard',
  quests: 'moor', areas: 'desert', farming: 'depths', monsters: 'lair', shrines: 'shrine', uber: 'portal',
};
/** 五大章節的代表場景（索引 0 不用） */
const ACT_SCENE = ['', 'moor', 'desert', 'jungle', 'hell', 'mountain'];

/** 每張圖主體的高度不同：橫幅只露出一段，往上裁掉的比例 */
const CROP: Record<string, number> = {
  camp: 0.28, stones: 0.04, hell: 0.24, library: 0.3, armory: 0.18, forge: 0.24, arcane: 0.05, gears: 0.2, alchemy: 0.3, hoard: 0.2,
  moor: 0.2, desert: 0.18, jungle: 0.28, mountain: 0.28, depths: 0.18, lair: 0.1, shrine: 0.15, portal: 0.1,
};

const vars = (id: string): CSSProperties => {
  // 用絕對網址：自訂屬性裡的相對 url() 會以樣式表所在位置解析，各瀏覽器行為不一
  const url = (file: string) => `url("${new URL(FILES[`../assets/scenes/${file}.webp`], document.baseURI).href}")`;
  return { '--scene': url(id), '--scene-sm': url(`${id}-1100`), '--sy': CROP[id] ?? 0 } as CSSProperties;
};

/** 給某一分頁的場景畫 CSS 變數；任務、場景頁選了章節時換成該章的場景 */
export const sceneVars = (tab: string, act = 0): CSSProperties => vars(((tab === 'quests' || tab === 'areas') && ACT_SCENE[act]) || TAB_SCENE[tab] || 'library');
export const actSceneVars = (act: number): CSSProperties => vars(ACT_SCENE[act]);
