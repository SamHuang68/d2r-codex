/**
 * 版本改動頁的樹狀分類：暗金與套裝沿用裝備寶典的分類（itemIndex），符文之語沿用符文之語頁的分類（runewordGroups），
 * 同一件物品在各頁的位置才會一致。
 */
import { RUNEWORD_ALIASES, type PatchEntry, type PatchVersion } from '../data/patchNotes';
import { RUNEWORDS_DATA } from '../data/runewords';
import { EQUIP_DEFS, JEWELRY_DEF, TaxDef, TierKey, leafOfItem, prefixDefs, resolveGameBase, tierOfBase } from './equipTaxonomy';
import { ITEM_TREE_DEFS, S_ENTRIES, U_ENTRIES } from './itemIndex';
import { resolvedNonLadder, resolvedPatchNotes, type ResolvedRef } from './patchResolve';
import { RUNEWORD_TREE_DEFS, runewordGroupsOf } from './runewordGroups';

export const PATCH_TREE_DEFS: TaxDef[] = [
  ...ITEM_TREE_DEFS,
  { id: 'r', label: '符文之語', en: 'Runewords', children: prefixDefs(RUNEWORD_TREE_DEFS, 'r') },
  // 非天梯清單裡本站資料還沒有的名稱；目前沒有，有的時候才會出現
  { id: 'x', label: '本站尚未收錄', en: 'Not in this site yet' },
];

/** 改動的來源區塊：兩個版本，加上「非天梯新增」 */
export type PatchGroup = PatchVersion | 'nonladder';

export interface PatchRow {
  group: PatchGroup;
  nameEn: string;
  ref?: ResolvedRef;
  /** 分類樹的葉節點 */
  leaf: string;
  /** 底材分級；飾品、整套與符文之語沒有 */
  tier?: TierKey;
  /** 物品類型（頭盔、刀劍…）；整套與符文之語沒有 */
  type?: { zh: string; en: string };
  entry?: PatchEntry;
  aliasNote?: { zh: string; en: string };
}

const TYPE_DEF = new Map<string, TaxDef>();
const leafOrder = new Map<string, number>();
const walk = (defs: TaxDef[], visit: (d: TaxDef) => void) => defs.forEach((d) => { if (d.children) walk(d.children, visit); else visit(d); });
walk([...EQUIP_DEFS, JEWELRY_DEF], (d) => TYPE_DEF.set(d.id, d));
walk(PATCH_TREE_DEFS, (d) => leafOrder.set(d.id, leafOrder.size));

type Place = Pick<PatchRow, 'leaf' | 'tier' | 'type'>;
const gear = (item: { slot: string; baseItemId?: string; baseItem?: string; grade?: string }): Omit<Place, 'leaf'> => {
  const rel = leafOfItem(item);
  const d = TYPE_DEF.get(rel);
  return {
    type: d && { zh: d.label, en: d.en ?? d.label },
    tier: rel.startsWith('jewelry/') ? undefined : tierOfBase(resolveGameBase({ id: item.baseItemId, name: item.baseItem }), item.grade),
  };
};

const placeOf = (ref: ResolvedRef): Place => {
  if (ref.tab === 'runewords') {
    const rw = RUNEWORDS_DATA.find((x) => x.id === ref.id);
    // 可用在多種底材的符文之語只放一處（第一個分組），清單才不會重複；別名的武器版／護甲版各自指定
    const group = RUNEWORD_ALIASES[ref.nameEn]?.group ?? (rw && runewordGroupsOf(rw)[0]?.id);
    if (rw && group) return { leaf: `r/${group}/${rw.sockets}` };
  } else {
    const u = U_ENTRIES.find((e) => e.item.id === ref.id);
    if (u) return { leaf: u.leaf, ...gear(u.item) };
    for (const s of S_ENTRIES) {
      if (s.set.id === ref.id) return { leaf: s.leaf };
      const piece = s.set.pieces.find((p) => p.id === ref.id);
      if (piece) return { leaf: s.leaf, ...gear(piece) };
    }
  }
  throw new Error(`版本改動的項目沒有分類：${ref.nameEn}`);
};

/** 全部改動，依分類樹的順序排列（同一類維持清單原本的順序，整套排在部件前） */
export function patchRows(): PatchRow[] {
  const nl = resolvedNonLadder();
  const rows: PatchRow[] = [
    ...resolvedPatchNotes().map(({ entry, ...ref }) => ({ group: entry.version, nameEn: ref.nameEn, ref, entry, ...placeOf(ref) })),
    ...[...nl.items, ...nl.runewords].map(({ nameEn, ref, aliasNote }) => ({ group: 'nonladder' as const, nameEn, ref, aliasNote, ...(ref ? placeOf(ref) : { leaf: 'x' }) })),
  ];
  return rows.sort((a, b) => leafOrder.get(a.leaf)! - leafOrder.get(b.leaf)!);
}

/** 各葉節點有幾件物品（同一件出現在多個區塊只算一次） */
export function countByLeaf(rows: PatchRow[]): Map<string, number> {
  const names = new Map<string, Set<string>>();
  for (const r of rows) names.set(r.leaf, (names.get(r.leaf) ?? new Set()).add(r.nameEn));
  return new Map([...names].map(([leaf, s]) => [leaf, s.size]));
}

/** 內容區的分段節點：暗金到分級（飾品自成一段）、套裝到等級帶或職業、符文之語到底材類型 */
export const sectionOf = (leaf: string) => leaf.split('/').slice(0, leaf.startsWith('s/') ? 3 : 2).join('/');
