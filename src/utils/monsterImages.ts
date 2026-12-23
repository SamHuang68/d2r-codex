/**
 * 怪物圖像解析：清單、任務與紅門用的單色縮圖，以及怪物圖鑑頂部魔王橫帶的原圖。
 */

import type { Monster } from '../data/codex/monsters';
import VARIANTS from '../data/monsterImageVariants.json';

type MonsterRef = Pick<Monster, 'id' | 'type' | 'kind'>;

function baseUrl(): string {
  const env = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || './';
  return env.endsWith('/') ? env : `${env}/`;
}

interface VariantEntry { key: string; w: number; h: number; widths: number[]; avif: boolean; anim: boolean }

/**
 * 縮圖：全站的怪物、任務與首領縮圖共用一套單色版畫（public/images/monsters/prints）。
 * 一般名稱是由原圖裁切的版畫（scripts/image-assets/build_monster_prints.py）；
 * `e-` 開頭是原圖不合用時的種族徽記（scripts/scene-art/emblems.mjs）。
 */
const PRINT_BY_ID: Record<string, string> = {
  andariel: 'andariel', duriel: 'duriel', mephisto: 'mephisto', diablo: 'diablo', baalcrab: 'baal', baalclone: 'baal',
  uberandariel: 'lilith', uberduriel: 'duriel', ubermephisto: 'mephisto', uberdiablo: 'diablo', diabloclone: 'diablo', uberizual: 'izual', uberbaal: 'baal',
  radament: 'radament', summoner: 'summoner', izual: 'izual', griswold: 'griswold', smith: 'smith', hephasto: 'hephasto', nihlathakboss: 'nihlathakboss',
  colossal1: 'colossal1', colossal2: 'colossal2', colossal3: 'colossal3', ancientbarb1: 'colossal1', ancientbarb2: 'colossal2', ancientbarb3: 'colossal3',
  colbarbwhirl: 'colossal1', colbarbthrow: 'colossal2', colbarbfrenzy: 'colossal3',
  baalminion1: 'megademon', baalminion2: 'megademon', baalminion3: 'megademon',
  maggot: 'sandmaggot', trappedsoul1: 'willowisp', trappedsoul2: 'willowisp',
};

/** 沒有種族的場景物件（蟲卵、鴉巢、召喚點、投石車、路障）：以代碼開頭對應 */
const PRINT_BY_PREFIX: [string, string][] = [
  ['maggotegg', 'sandmaggot'], ['crownest', 'e-wings'], ['minionspawner', 'minion'], ['catapult', 'e-blades'], ['barricade', 'e-blades'],
];

/** 遊戲 54 種 type 對應的縮圖 */
const PRINT_BY_TYPE: Record<string, string> = {
  arach: 'e-spider', baboon: 'e-claws', batdemon: 'e-wings', bighead: 'e-mask', bloodlord: 'e-horns', blunderbore: 'blunderbore', bovine: 'bovine', brute: 'e-claws',
  clawviper: 'clawviper', construct: 'e-helm', corruptrogue: 'corruptrogue', councilmember: 'councilmember', deathmauler: 'e-horns', demon: 'e-horns', doomknight: 'e-helm',
  fallen: 'fallen', fetish: 'e-mask', fingermage: 'e-skull', foulcrow: 'e-wings', frogdemon: 'e-horns', frozenhorror: 'e-hand', goatman: 'goatman', human: 'e-blades',
  imp: 'e-mask', megademon: 'megademon', minion: 'minion', mosquito: 'e-wasp', mummy: 'e-ankh', overseer: 'e-whip', pantherwoman: 'e-paw', putriddefiler: 'e-tentacle',
  quillrat: 'e-claws', regurgitator: 'e-claws', sandleaper: 'sandleaper', sandmaggot: 'sandmaggot', sandraider: 'e-blades', scarab: 'scarab', siegebeast: 'e-claws',
  skeleton: 'e-skull', snowyeti: 'e-claws', succubus: 'e-wings', swarm: 'e-wasp', tentacle: 'e-tentacle', thornhulk: 'e-thorns', undead: 'e-skull', undeadfetish: 'e-mask',
  unraveler: 'e-ankh', vampire: 'vampire', vilekind: 'e-claws', vulture: 'vulturedemon', willowisp: 'willowisp', wraith: 'willowisp', zakarum: 'e-sun', zombie: 'e-hand',
};

const PRINT_BY_KIND: Record<string, string> = { demon: 'e-horns', undead: 'e-skull', insect: 'e-spider', human: 'e-blades', construct: 'e-helm' };

/** 依專屬 ID → 代碼開頭 → 種族 type → 大類 kind，解析出縮圖名稱 */
export function monsterPrint(m: MonsterRef): string {
  const id = m.id.toLowerCase().trim();
  return PRINT_BY_ID[id]
    ?? PRINT_BY_PREFIX.find(([head]) => id.startsWith(head))?.[1]
    ?? PRINT_BY_TYPE[(m.type ?? '').toLowerCase().trim()]
    ?? PRINT_BY_KIND[(m.kind ?? '').toLowerCase().trim()]
    ?? 'e-claws';
}

/** 縮圖檔的網址與兩種寬度；徽記大圖 240px、版畫大圖 360px，小圖都是 96px */
export function printImage(print: string): { src: string; srcSet: string } {
  const dir = `${baseUrl()}images/monsters/prints/${print}`;
  return { src: `${dir}-s.webp`, srcSet: `${dir}-s.webp 96w, ${dir}.webp ${print.startsWith('e-') ? 240 : 360}w` };
}

/** 原圖就是該怪物本身的遊戲動圖時，回傳小型 webp 循環；徽記代表的種族沒有合用的動圖 */
export function printAnimation(print: string): string | undefined {
  const v = (VARIANTS as Record<string, VariantEntry>)[print];
  return v?.anim ? `${baseUrl()}images/monsters/variants/${v.key}-anim.webp` : undefined;
}

/** 魔王橫帶的響應式圖像來源，由 scripts/image-assets/build_monster_variants.py 產生 */
export function bossImage(id: string) {
  const v = (VARIANTS as Record<string, VariantEntry>)[id];
  const dir = `${baseUrl()}images/monsters/variants/${v.key}`;
  const set = (ext: string) => v.widths.map((w) => `${dir}-${w}w.${ext} ${w}w`).join(', ');
  return { src: `${dir}-${v.widths[0]}w.webp`, webpSrcSet: set('webp'), avifSrcSet: v.avif ? set('avif') : undefined, width: v.w, height: v.h };
}

/** 怪物圖鑑頂部魔王橫帶的首領 */
export interface BossSpotlightItem {
  id: string;
  name: string;
  nameEn: string;
  act: number;
  title: string;
  titleEn: string;
}

export const MAJOR_BOSS_SPOTLIGHT: BossSpotlightItem[] = [
  { id: 'andariel', name: '安達莉爾', nameEn: 'Andariel', act: 1, title: '苦痛女王 (Act I)', titleEn: 'Maiden of Anguish' },
  { id: 'duriel', name: '都瑞爾', nameEn: 'Duriel', act: 2, title: '痛苦之王 (Act II)', titleEn: 'Lord of Pain' },
  { id: 'mephisto', name: '墨菲斯托', nameEn: 'Mephisto', act: 3, title: '憎恨之王 (Act III)', titleEn: 'Lord of Hatred' },
  { id: 'diablo', name: '迪亞布羅', nameEn: 'Diablo', act: 4, title: '恐懼之王 (Act IV)', titleEn: 'Lord of Terror' },
  { id: 'baalcrab', name: '巴爾', nameEn: 'Baal', act: 5, title: '毀滅之王 (Act V)', titleEn: 'Lord of Destruction' },
  { id: 'uberandariel', name: '莉莉絲', nameEn: 'Lilith', act: 5, title: '超級紅門女魔 (Lilith)', titleEn: 'Matron of Anguish' },
];
