/** 符文之語的分類（底材類型 → 孔數）：符文之語頁與版本改動頁共用 */
import type { TaxDef } from './equipTaxonomy';

// 以可鑲嵌底材分組：看符文之語實際涵蓋的物品類型（baseTypes，含上位類別），不比對底材的顯示文字。
// 「近戰武器」「武器」這類上位類別的符文之語（怨恨、狂怒、劇毒…）會涵蓋所有近戰底材，同一組符文之語可能出現在多個分組。
export const RUNEWORD_GROUPS: { id: string; label: string; labelEn: string; types: string[]; rep: string }[] = [
  { id: 'armor', label: '護甲', labelEn: 'Body Armor', types: ['tors'], rep: 'Archon Plate' },
  { id: 'helm', label: '頭盔', labelEn: 'Helms', types: ['helm'], rep: 'Shako' },
  { id: 'shield', label: '盾牌', labelEn: 'Shields', types: ['shld'], rep: 'Monarch' },
  { id: 'melee', label: '近戰武器', labelEn: 'Melee Weapons', types: ['swor', 'axe', 'mace', 'club', 'hamm', 'scep'], rep: 'Phase Blade' },
  { id: 'bow', label: '弓或弩', labelEn: 'Missile Weapons', types: ['bow', 'xbow'], rep: 'Hydra Bow' },
  { id: 'staff', label: '法杖・魔杖', labelEn: 'Staves & Wands', types: ['staf', 'wand'], rep: 'Archon Staff' },
  { id: 'polearm', label: '長柄・長矛', labelEn: 'Polearms & Spears', types: ['pole', 'spea'], rep: 'Thresher' },
  { id: 'claw', label: '爪・匕首', labelEn: 'Claws & Daggers', types: ['h2h', 'knif'], rep: 'Runic Talons' },
];
export const RUNEWORD_SOCKETS = [2, 3, 4, 5, 6];

// 分類樹：底材類型 → 孔數（孔數越多越晚期；同孔數依需求等級排序）
export const RUNEWORD_TREE_DEFS: TaxDef[] = RUNEWORD_GROUPS.map((g) => ({
  id: g.id,
  label: g.label,
  en: g.labelEn,
  children: RUNEWORD_SOCKETS.map((n) => ({ id: `${g.id}/${n}`, label: `${n} 孔`, en: `${n} Sockets` })),
}));
export const runewordGroupsOf = (rw: { baseTypes: string[] }) => RUNEWORD_GROUPS.filter((g) => g.types.some((t) => rw.baseTypes.includes(t)));
