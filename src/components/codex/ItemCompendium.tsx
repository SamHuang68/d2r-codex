import { ItemRoll } from '../common/ItemRoll';
import { DataVersionNote } from '../common/DataVersionNote';
import React, { lazy, Suspense, useState, useMemo } from 'react';
import { cleanSearchQuery, normalizeItemQuery } from '../../utils/itemQueryNormalizer';
import { ItemTooltip } from '../common/ItemTooltip';
import { ItemIcon } from '../common/ItemIcon';
import { Search, X, ArrowUpDown, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { CategoryTiles, CategoryTile } from '../common/CategoryTiles';
import { ListDetail, ListRow, useWide } from '../common/ListDetail';
import { PageHeader } from '../common/PageHeader';
import { MoreFilters } from '../common/MoreFilters';
import { TreeIndex, Crumbs, SectionHead, ViewToggle, MoreButton, crumbsOf, useDirectory, useDetailBudget } from '../common/TreeIndex';
import type { SetItemCollection, UniqueItemData, GearSlot } from '../../types';
import { CLASS_ZH_TO_EN } from '../../engine/slots';
import { TIER_LABEL, TIER_LABEL_EN, DEFAULT_TIER, TreeNode, buildTree, recount, findNode, leavesOf, inNode, relPath } from '../../utils/equipTaxonomy';
import { sameBaseItems } from '../../utils/sameBaseItems';
import { isPieceSetBonus } from '../../utils/setBonusLine';
import { FactGrid, RelatedLinks, type RelatedLink } from './DetailAside';
import { ITEM_TREE_DEFS, CHARM_LABEL, CHARM_LABEL_EN, U_ENTRIES, S_ENTRIES, UEntry, SEntry } from '../../utils/itemIndex';
import { CrossPropertyFilterBar } from './CrossPropertyFilterBar';
import { CrossItemCard } from './CrossItemCard';
import { useLanguage } from '../../context/LanguageContext';
import { pathForTab } from '../../utils/routes';
import { isPlainLeftClick } from '../layout/navConfig';
import { UNIQUE_ITEMS_DATA } from '../../data/uniqueItems';
import { SET_ITEMS_DATA } from '../../data/setItems';
import { PATCH_34_ENTRIES_BY_NAME, PATCH_ITEM_ALIASES } from '../../data/patchNotes';
import { PatchChangeNote } from '../common/PatchChangeNote';
import {
  getAllUnifiedItems,
  filterUnifiedItems,
  getPropertyHitCounts,
  SPECIAL_PROPERTIES,
  UnifiedItemRarity,
} from '../../utils/propertyFilter';

/** 掉落表另外載入，只有打開單品頁才需要 */
const DropSources = lazy(() => import('./DropSources').then((m) => ({ default: m.DropSources })));

export interface ItemCompendiumProps {
  initialQuery?: string;
  /** 一進頁面就停在的樹節點（例如首頁「成套裝備」磚傳 's'）；沒給就停在暗金·菁英 */
  initialNode?: string;
  /** 單品網址（/items/<id>/）指定的暗金、套裝部件或整組套裝 id */
  initialItemId?: string;
  /** 點卡片標題時前往該單品網址（傳入 undefined 表示回到清單） */
  onOpenItem?: (id?: string) => void;
  onNavigateToBase?: (baseName: string) => void;
  onNavigateToRune?: (runeNumber: number) => void;
  onNavigatePatches?: () => void;
}

/** 分類磚的代表圖（以去掉品階後的相對路徑查；該節點內沒有這件時，改用節點內最高等級者） */
const REP_BY_REL: Record<string, string> = {
  u: "Tyrael's Might", armor: "Tyrael's Might", weapon: 'Windforce',
  'armor/head': 'Harlequin Crest', 'armor/body': 'Skin of the Vipermagi', 'armor/shield': 'Stormshield',
  'armor/gloves': "Dracul's Grasp", 'armor/boots': 'War Traveler', 'armor/belt': 'Arachnid Mesh',
  'u/jewelry': 'The Stone of Jordan', 'u/jewelry/ring': 'The Stone of Jordan', 'u/jewelry/amulet': "Mara's Kaleidoscope",
  'u/jewelry/charm': 'Annihilus', 'u/jewelry/jewel': 'Rainbow Facet',
};
const relOf = (id: string) => id.replace(/^u\/(normal|exceptional|elite)(\/|$)/, (_m, _t, tail) => (tail ? '' : 'u'));

/** 搜尋條件每個字串只需正規化一次：先算好別名比對與關鍵字，再回傳逐件比對的函式（避免每件都掃一次全資料） */
const makeUniqueMatcher = (q: string) => {
  const norm = normalizeItemQuery(q);
  const terms = cleanSearchQuery(q).map((term) => term.toLowerCase().trim());
  return (item: UniqueItemData) => {
    if (norm && norm.type === 'unique' && item.id === norm.id) return true;
    return terms.some((t) => {
      const aliasName = PATCH_ITEM_ALIASES[item.nameEn];
      const matchName = item.name.toLowerCase().includes(t) || item.nameEn.toLowerCase().includes(t) ||
        (aliasName ? aliasName.toLowerCase().includes(t) : false) ||
        (item.nameClassic && item.nameClassic.toLowerCase().includes(t));
      const matchBase = item.baseItem.toLowerCase().includes(t) || (item.baseItemEn ? item.baseItemEn.toLowerCase().includes(t) : false);
      const matchAttr = [...item.attributes, ...(item.attributesEn ?? [])].some((a) => a.toLowerCase().includes(t));
      return matchName || matchBase || matchAttr;
    });
  };
};

const makeSetMatcher = (q: string) => {
  const norm = normalizeItemQuery(q);
  const terms = cleanSearchQuery(q).map((term) => term.toLowerCase().trim());
  return (set: SetItemCollection) => {
    if (norm && norm.type === 'set' && (set.id === norm.id || set.pieces.some((p) => p.id === norm.id))) return true;
    return terms.some((t) => {
      const matchSetName = set.name.toLowerCase().includes(t) || set.nameEn.toLowerCase().includes(t);
      const matchPieces = set.pieces.some((p) =>
        p.name.toLowerCase().includes(t) || p.nameEn.toLowerCase().includes(t) ||
        (p.nameClassic && p.nameClassic.toLowerCase().includes(t)) || [...p.attributes, ...(p.attributesEn ?? [])].some((a) => a.toLowerCase().includes(t)));
      return matchSetName || matchPieces;
    });
  };
};

const CLASS_NAME_EN: Record<string, string> = {
  '亞馬遜': 'Amazon',
  '刺客': 'Assassin',
  '野蠻人': 'Barbarian',
  '德魯伊': 'Druid',
  '聖騎士': 'Paladin',
  '死靈法師': 'Necromancer',
  '魔法使': 'Sorceress',
  '術士': 'Warlock',
};

export const ItemCompendium: React.FC<ItemCompendiumProps> = ({
  initialQuery = '',
  initialNode,
  initialItemId,
  onOpenItem,
  onNavigateToBase,
  onNavigateToRune,
  onNavigatePatches,
}) => {
  const { t, isEn } = useLanguage();
  const [sel, setSel] = useState<string>(initialNode ?? `u/${DEFAULT_TIER}`);
  // 單品網址的頁面：下方清單不帶預填搜尋（否則清單只剩這一件，跟上方詳情重複）
  const [searchQuery, setSearchQuery] = useState(initialItemId ? '' : initialQuery);
  const [onlyS16, setOnlyS16] = useState<boolean>(false);
  const [isCrossOpen, setIsCrossOpen] = useState<boolean>(false);

  // 跨裝備特殊屬性篩選 State
  const [selectedPropertyIds, setSelectedPropertyIds] = useState<string[]>([]);
  const [selectedRarity, setSelectedRarity] = useState<'all' | UnifiedItemRarity>('all');
  const [selectedSlot, setSelectedSlot] = useState<'all' | GearSlot | 'multiple'>('all');
  const wide = useWide();
  const [picked, setPicked] = useState<string | null>(null);
  const [crossSortBy, setCrossSortBy] = useState<'level-desc' | 'level-asc' | 'name'>('level-desc');

  const handleToggleProperty = (propId: string) => {
    setSelectedPropertyIds((prev) =>
      prev.includes(propId) ? prev.filter((id) => id !== propId) : [...prev, propId]
    );
  };

  const handleClearCrossFilters = () => {
    setSelectedPropertyIds([]);
    setSelectedRarity('all');
    setSelectedSlot('all');
  };

  // 跨裝備屬性篩選面板收合時完全用不到這份索引（要讀每件物品的全部屬性文字，成本高），展開或啟用篩選才建立
  const crossActive = isCrossOpen || selectedPropertyIds.length > 0 || selectedRarity !== 'all' || selectedSlot !== 'all';
  const allUnifiedItems = useMemo(() => (crossActive ? getAllUnifiedItems() : []), [crossActive]);

  // 當前部位與搜尋字串下的裝備池（用於屬性數量統計）
  const contextUnifiedItems = useMemo(() => {
    return filterUnifiedItems(allUnifiedItems, {
      slot: selectedSlot,
      searchQuery: searchQuery.trim(),
    });
  }, [allUnifiedItems, selectedSlot, searchQuery]);

  // 各特殊屬性的命中件數
  const propertyCounts = useMemo(() => {
    return getPropertyHitCounts(contextUnifiedItems);
  }, [contextUnifiedItems]);

  // 各品質的命中件數（在當前屬性、部位與搜尋字串下）
  const rarityCounts = useMemo(() => {
    const base = filterUnifiedItems(allUnifiedItems, {
      selectedPropertyIds,
      slot: selectedSlot,
      searchQuery: searchQuery.trim(),
    });
    return {
      all: base.length,
      unique: base.filter((i) => i.rarity === 'unique').length,
      set: base.filter((i) => i.rarity === 'set').length,
      runeword: base.filter((i) => i.rarity === 'runeword').length,
    };
  }, [allUnifiedItems, selectedPropertyIds, selectedSlot, searchQuery]);

  // 跨裝備過濾結果清單
  const filteredCrossItems = useMemo(() => {
    const base = filterUnifiedItems(allUnifiedItems, {
      selectedPropertyIds,
      rarity: selectedRarity,
      slot: selectedSlot,
      searchQuery: searchQuery.trim(),
    });
    const items = onlyS16 ? base.filter((i) => Boolean(PATCH_34_ENTRIES_BY_NAME[i.nameEn])) : base;

    return [...items].sort((a, b) => {
      if (crossSortBy === 'level-desc') return b.requiredLevel - a.requiredLevel || a.name.localeCompare(b.name, 'zh-Hant');
      if (crossSortBy === 'level-asc') return a.requiredLevel - b.requiredLevel || a.name.localeCompare(b.name, 'zh-Hant');
      return a.name.localeCompare(b.name, 'zh-Hant');
    });
  }, [allUnifiedItems, selectedPropertyIds, selectedRarity, selectedSlot, searchQuery, crossSortBy, onlyS16]);

  // 目前活躍的特殊屬性定義
  const activePropertyDefs = useMemo(() => {
    return SPECIAL_PROPERTIES.filter((p) => selectedPropertyIds.includes(p.id));
  }, [selectedPropertyIds]);

  // 是否進入跨裝備屬性檢索模式
  const isCrossPropertyMode = selectedPropertyIds.length > 0 || selectedRarity === 'runeword';

  // 單品網址：把分頁標題改成它的名稱
  React.useEffect(() => {
    if (!initialItemId) return;
    const u = UNIQUE_ITEMS_DATA.find((x) => x.id === initialItemId);
    const piece = u ? undefined : SET_ITEMS_DATA.flatMap((s) => s.pieces.map((p) => ({ p, s }))).find((x) => x.p.id === initialItemId);
    const set = u || piece ? undefined : SET_ITEMS_DATA.find((s) => s.id === initialItemId);
    const hit = u ?? piece?.p ?? set;
    if (!hit) return;
    const kind = u ? '暗金裝備' : piece ? `套裝裝備－${piece.s.name}` : '套裝';
    document.title = isEn ? `${hit.nameEn} | Sanctuary Codex | D2R Database` : `${hit.name}（${hit.nameEn}）${kind} | 聖休亞瑞典藏中樞 | D2R Sanctuary Codex`;
  }, [initialItemId, isEn]);

  // 單品網址：下方清單不預填搜尋（否則只剩這一件、與上方詳情重複），改停在該單品所屬分類，照常列出同分類的裝備
  React.useEffect(() => {
    if (!initialItemId) return;
    const leaf = U_ENTRIES.find((e) => e.item.id === initialItemId)?.leaf
      ?? S_ENTRIES.find((e) => e.set.id === initialItemId || e.set.pieces.some((p) => p.id === initialItemId))?.leaf;
    if (!leaf) return;
    setSearchQuery('');
    setSel(leaf);
  }, [initialItemId]);

  // Sync initialQuery when prop changes（單品網址時不套用，理由同上）
  React.useEffect(() => {
    if (initialItemId) return;
    if (initialQuery !== undefined && initialQuery !== '') {
      setSearchQuery(initialQuery);
      setSel('all');
    }
  }, [initialQuery, initialItemId]);

  const hasS16Set = (s: SetItemCollection) =>
    Boolean(PATCH_34_ENTRIES_BY_NAME[s.nameEn] || s.pieces.some((p) => PATCH_34_ENTRIES_BY_NAME[p.nameEn]));
  const s16TotalCount = useMemo(
    () => U_ENTRIES.filter((e) => Boolean(PATCH_34_ENTRIES_BY_NAME[e.item.nameEn])).length + S_ENTRIES.filter((e) => hasS16Set(e.set)).length,
    [],
  );

  const q = searchQuery.trim();
  const dir = useDirectory(sel, `${q}|${onlyS16 ? 's16' : ''}`);
  const uList = useMemo(() => {
    const base = onlyS16 ? U_ENTRIES.filter((e) => Boolean(PATCH_34_ENTRIES_BY_NAME[e.item.nameEn])) : U_ENTRIES;
    if (!q) return base;
    const match = makeUniqueMatcher(q);
    return base.filter((e) => match(e.item));
  }, [q, onlyS16]);
  const sList = useMemo(() => {
    const base = onlyS16 ? S_ENTRIES.filter((e) => hasS16Set(e.set)) : S_ENTRIES;
    if (!q) return base;
    const match = makeSetMatcher(q);
    return base.filter((e) => match(e.set));
  }, [q, onlyS16]);

  // 樹的結構固定（依全部資料），數量隨搜尋即時變動
  const baseTree = useMemo(() => {
    const counts = new Map<string, number>();
    U_ENTRIES.forEach((e) => counts.set(e.leaf, (counts.get(e.leaf) ?? 0) + 1));
    S_ENTRIES.forEach((e) => counts.set(e.leaf, (counts.get(e.leaf) ?? 0) + 1));
    return buildTree(ITEM_TREE_DEFS, counts);
  }, []);
  const tree = useMemo(() => {
    if (!q && !onlyS16) return baseTree;
    const counts = new Map<string, number>();
    uList.forEach((e) => counts.set(e.leaf, (counts.get(e.leaf) ?? 0) + 1));
    sList.forEach((e) => counts.set(e.leaf, (counts.get(e.leaf) ?? 0) + 1));
    return recount(baseTree, counts);
  }, [q, onlyS16, baseTree, uList, sList]);

  const root: TreeNode = useMemo(
    () => ({ id: 'all', label: isEn ? 'All Equipment' : '全部裝備', count: tree.reduce((s, n) => s + n.count, 0), children: tree }),
    [tree, isEn],
  );
  const node = sel === 'all' ? root : findNode(tree, sel) ?? root;
  // 目前節點一筆都沒有、但別處有符合（例如在預設的菁英底下搜尋套裝名或戒指）時，自動放寬到全部，搜尋才不會死在預設節點
  React.useEffect(() => {
    if (node.id !== 'all' && node.count === 0 && root.count > 0) setSel('all');
  }, [node.id, node.count, root.count]);
  const isSetBranch = node.id === 's' || node.id.startsWith('s/');

  // 目前節點底下的內容
  const uHere = useMemo(() => uList.filter((e) => inNode(e.leaf, node.id)), [uList, node.id]);
  const sHere = useMemo(() => sList.filter((e) => inNode(e.leaf, node.id)), [sList, node.id]);
  const leaves = useMemo(() => leavesOf(node).filter((l) => l.count > 0), [node]);
  const isLeaf = !node.children;
  const total = uHere.length + sHere.length;
  const dirMode = dir.isDir(isLeaf, total);
  // 詳細模式分批畫卡：一組套裝的卡比單件暗金大很多，算 3 份額度
  const budget = useDetailBudget(`${sel}|${q}|${dirMode}`);
  let left = dirMode ? Infinity : budget.n;
  let shownN = 0;

  // 目錄模式的選取：寬畫面右側一定有一件，沒選過或已被篩掉時用第一列；窄畫面只剩一筆結果時直接展開
  const autoPick = dirMode && (wide || total === 1);
  const pickedUnique = dirMode ? uHere.find((e) => e.item.id === picked) : undefined;
  const pickedSet = dirMode && !pickedUnique ? sHere.find((r) => r.set.id === picked) : undefined;
  const firstLeaf = leaves[0]?.id;
  const panelUnique = pickedUnique ?? (autoPick && !pickedSet ? uHere.find((e) => e.leaf === firstLeaf) : undefined);
  const panelSet = panelUnique ? undefined : pickedSet ?? (autoPick ? sHere.find((r) => r.leaf === firstLeaf) : undefined);
  const pickedId = panelUnique?.item.id ?? panelSet?.set.id ?? null;

  // 分類磚的代表圖
  const repIcon = (n: TreeNode): CategoryTile['icon'] => {
    if (n.id === 's' || n.id.startsWith('s/')) {
      const s = S_ENTRIES.find((e) => inNode(e.leaf, n.id))?.set;
      const p = s?.pieces.find((x) => x.imageUrl) ?? s?.pieces[0];
      return { name: p?.name, nameEn: p?.nameEn, baseItem: p?.baseItem, slot: p?.slot, rarity: 'set', imageUrl: p?.imageUrl };
    }
    const pool = U_ENTRIES.filter((e) => inNode(e.leaf, n.id) && e.item.imageUrl);
    const want = REP_BY_REL[relOf(n.id)];
    const rep = (want && pool.find((e) => e.item.nameEn === want)) ||
      [...pool].sort((a, b) => b.item.requiredLevel - a.item.requiredLevel)[0] || U_ENTRIES.find((e) => inNode(e.leaf, n.id));
    const it = rep?.item;
    return { name: it?.name, nameEn: it?.nameEn, baseItem: it?.baseItem, slot: it?.slot, rarity: 'unique', imageUrl: it?.imageUrl };
  };
  // 最上層只有「暗金／套裝」兩顆磚太空曠，直接展開成第二層（品階、飾品、職業套裝、通用套裝）
  const tileNodes = node.id === 'all' ? tree.flatMap((t) => t.children ?? []) : node.children ?? [];
  const tiles: CategoryTile[] = tileNodes.filter((c) => c.count > 0).map((c) => ({
    id: c.id, label: c.label, labelEn: c.en, sub: c.en, subEn: c.en, count: c.count,
    tone: c.id === 's' || c.id.startsWith('s/') ? 'set' : 'unique',
    icon: repIcon(c),
  }));

  const labelPath = (leafId: string) => relPath(tree, leafId, node.id, isEn);

  const crumbs = crumbsOf(isEn ? 'All Equipment' : '全部裝備', tree, sel, isEn);
  const go = (id: string) => setSel(id);

  /** 名稱連結到單品網址：一般點擊在站內換頁，Ctrl／⌘／中鍵開新分頁 */
  const itemLink = (id: string, label: string) => (
    <a
      href={pathForTab('items', id)}
      onClick={(e) => { if (!onOpenItem || !isPlainLeftClick(e)) return; e.preventDefault(); onOpenItem(id); }}
      className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d2-gold rounded"
    >
      {label}
    </a>
  );

  const dropSection = (kind: 'unique' | 'set', item: { gameId?: number; baseCode?: string }) => item.baseCode && item.gameId !== undefined && (
    <Suspense fallback={<div className="min-h-[24rem]" role="status"><span className="sr-only">{t('載入中…', 'Loading…')}</span></div>}>
      <DropSources target={{ kind, code: item.baseCode, gameId: item.gameId }} />
    </Suspense>
  );

  const flashCls = (id: string) => (dir.flash === id ? 'ring-2 ring-d2-unique rounded-xl transition-shadow' : '');

  const uniqueCard = (e: UEntry, _i?: number, _all?: UEntry[], panel = false) => {
    const item = e.item;
    const aid = `item-${item.id}`;
    const patch34 = PATCH_34_ENTRIES_BY_NAME[item.nameEn];
    return (
      <div key={item.id} id={panel ? undefined : aid} className={panel ? undefined : `scroll-mt-40 ${flashCls(aid)} ${patch34 ? 'xl:col-span-2' : ''}`}>
        <ItemTooltip
          layout={panel ? 'stack' : 'row'}
          title={item.name}
          titleEn={item.nameEn}
          titleHref={pathForTab('items', item.id)}
          onTitleClick={onOpenItem ? () => onOpenItem(item.id) : undefined}
          baseItem={item.baseItem}
          baseItemEn={item.baseItemEn}
          rarity="unique"
          requiredLevel={item.requiredLevel}
          requiredStr={item.requiredStr}
          requiredDex={item.requiredDex}
          attributes={isEn ? item.attributesEn ?? item.attributes : item.attributes}
          flavorText={item.flavorText}
          onNavigateToBase={onNavigateToBase}
          imageUrl={item.imageUrl}
          badges={[
            // 飾品的 grade 只是資料裡的預設值，樹裡飾品不分品階，所以不顯示品階標籤
            ...(item.grade && !e.leaf.startsWith('u/jewelry/') ? [isEn ? (item.grade.charAt(0).toUpperCase() + item.grade.slice(1)) : (TIER_LABEL[item.grade] || item.grade)] : []),
            ...(item.classOnly ? [isEn ? `${CLASS_ZH_TO_EN[item.classOnly] || item.classOnly} Only` : `${item.classOnly}專用`] : []),
            ...(item.ladderOnly ? [isEn ? 'Ladder Only' : '天梯限定'] : []),
            ...(item.isNewDLC ? ['RotW DLC'] : []),
            ...(patch34 ? [isEn ? 'S16 changes' : 'S16 改動'] : []),
          ]}
          rightAddon={patch34 ? <PatchChangeNote entry={patch34} onOpenPatches={onNavigatePatches} /> : undefined}
          className={panel ? '' : 'h-full'}
        />
      </div>
    );
  };

  /** 目錄模式的一列：小圖、名稱、底材、需求等級；選取後詳情顯示在右側（窄畫面在列下方） */
  const row = (id: string, anchor: string, tone: string, icon: React.ReactNode, name: string, nameEn: string, flags: React.ReactNode, base: string, lv: number, detail: () => React.ReactNode) => (
    <ListRow
      key={id}
      id={anchor}
      href={pathForTab('items', id)}
      open={pickedId === id}
      wide={wide}
      onPick={() => setPicked(pickedId === id && !wide ? null : id)}
      onOpen={onOpenItem && (() => onOpenItem(id))}
      hint={`${isEn ? nameEn : `${name}（${nameEn}）`}｜${base}`}
      className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] sm:grid-cols-[2.75rem_minmax(0,1.4fr)_minmax(0,1fr)_2.5rem] items-center gap-x-3"
      detail={detail}
    >
      <span className="d2-inlay row-span-2 sm:row-span-1">{icon}</span>
      <span className="min-w-0">
        <span className={`font-diablo text-lg font-bold leading-snug ${tone}`}>{isEn ? nameEn : name}</span>
        {!isEn && <span className="ml-2 text-xs text-sanctuary-400">{nameEn}</span>}
        {flags}
      </span>
      <span className="col-start-2 sm:col-start-3 row-start-2 sm:row-start-1 min-w-0 text-xs text-sanctuary-300">{base}</span>
      <span className="col-start-3 sm:col-start-4 row-start-1 text-sm text-right"><span className="sm:sr-only text-sanctuary-400">{t('需求等級 ', 'Req Lv ')}</span>{lv}</span>
    </ListRow>
  );
  const flag = (text: string, tone = 'text-sanctuary-400') => <span className={`ml-2 text-xs whitespace-nowrap ${tone}`}>{text}</span>;

  const uniqueRow = (e: UEntry) => {
    const item = e.item;
    return row(
      item.id, `item-${item.id}`, 'text-d2-unique',
      <ItemIcon name={item.name} nameEn={item.nameEn} baseItem={item.baseItem} slot={item.slot} rarity="unique" size="sm" imageUrl={item.imageUrl} showBorder={false} />,
      item.name, item.nameEn,
      <>
        {item.classOnly && flag(isEn ? (CLASS_ZH_TO_EN[item.classOnly] || item.classOnly) : item.classOnly)}
        {item.ladderOnly && flag(t('天梯', 'Ladder'), 'text-d2-gold')}
        {item.isNewDLC && flag('RotW', 'text-d2-fire')}
        {PATCH_34_ENTRIES_BY_NAME[item.nameEn] && flag('S16', 'text-purple-300')}
      </>,
      isEn && item.baseItemEn ? item.baseItemEn : item.baseItem,
      item.requiredLevel,
      () => uniqueCard(e, 0, [], true),
    );
  };

  const setRow = (r: SEntry) => {
    const p = r.set.pieces.find((x) => x.imageUrl) ?? r.set.pieces[0];
    return row(
      r.set.id, `set-${r.set.id}`, 'text-d2-set',
      <ItemIcon name={p?.name} nameEn={p?.nameEn} baseItem={p?.baseItem} slot={p?.slot} rarity="set" size="sm" imageUrl={p?.imageUrl} showBorder={false} />,
      r.set.name, r.set.nameEn,
      <>
        {r.set.class && flag(isEn ? (CLASS_ZH_TO_EN[r.set.class] || r.set.class) : r.set.class)}
        {hasS16Set(r.set) && flag('S16', 'text-purple-300')}
      </>,
      t(`${r.set.pieces.length} 件`, `${r.set.pieces.length} Pieces`),
      r.minLv,
      () => setCard(r.set, true),
    );
  };

  const setCard = (set: SetItemCollection, panel = false) => {
    const setPatch34 = PATCH_34_ENTRIES_BY_NAME[set.nameEn];
    return (
      <div key={set.id} id={panel ? undefined : `set-${set.id}`} className={`d2-tip p-5 scroll-mt-40 ${dir.flash === `set-${set.id}` ? 'outline outline-2 outline-d2-set' : ''}`}>
        {/* Set Header */}
        <div className="border-b border-[#5a4c2f] pb-3 mb-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-diablo text-[1.625rem] font-bold leading-tight text-d2-set">{itemLink(set.id, isEn && set.nameEn ? set.nameEn : set.name)}</h3>
              {setPatch34 && (
                <span className="d2-tag font-mono text-purple-200 font-semibold">
                  {isEn ? 'S16 changes' : 'S16 改動'}
                </span>
              )}
            </div>
            <div className="text-sm text-sanctuary-400">
              {isEn ? '' : (set.nameEn ? `${set.nameEn} • ` : '')}{isEn ? `${set.pieces.length} Pieces` : `${set.pieces.length} 件套裝`}{set.class ? ` • ${isEn ? `${CLASS_NAME_EN[set.class] || set.class} Only` : `${set.class}專用`}` : ''}
            </div>
          </div>
        </div>

        {/* Set Pieces Grid */}
        <div className={panel ? 'mb-3' : 'grid xl:grid-cols-2 gap-x-8 mb-3'}>
          {set.pieces.map((piece) => {
            const piecePatch34 = PATCH_34_ENTRIES_BY_NAME[piece.nameEn];
            return (
              <div key={piece.id} className="py-3 border-b border-sanctuary-800 text-sm">
                <div className="flex gap-3 items-start">
                  <ItemIcon
                    name={piece.name}
                    nameEn={piece.nameEn}
                    baseItem={piece.baseItem}
                    slot={piece.slot}
                    rarity="set"
                    size="lg"
                    imageUrl={piece.imageUrl}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-diablo font-bold text-d2-set text-lg leading-snug flex items-center justify-between gap-1 flex-wrap">
                      <span>{itemLink(piece.id, isEn && piece.nameEn ? piece.nameEn : piece.name)} {!isEn && piece.nameEn && <span className="font-sans text-xs text-sanctuary-400 font-normal">({piece.nameEn})</span>}</span>
                      {piecePatch34 && (
                        <span className="d2-tag font-mono text-purple-300">
                          {isEn ? 'S16' : 'S16 改動'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-sanctuary-400 mb-2 font-medium">
                      {onNavigateToBase ? (
                        <button
                          type="button"
                          onClick={() => onNavigateToBase(piece.baseItem)}
                          className="hover:text-d2-socket hover:underline cursor-pointer transition-colors inline-flex items-center gap-0.5"
                          title={isEn ? `Click to view base item guide` : `點擊查看【${piece.baseItem}】符文底材指南`}
                        >
                          <span>{isEn && piece.baseItemEn ? piece.baseItemEn : piece.baseItem}</span>
                          <span className="text-xs text-d2-socket">↗</span>
                        </button>
                      ) : (
                        <span>{isEn && piece.baseItemEn ? piece.baseItemEn : piece.baseItem}</span>
                      )}{' '}
                      ({isEn ? 'Req Level:' : '需求等級:'} {piece.requiredLevel})
                    </div>
                    <div className={piecePatch34 && !panel ? 'grid md:grid-cols-2 gap-3 items-start' : 'space-y-2'}>
                      <div className="space-y-0.5 text-d2-magic min-w-0">
                        {(isEn ? piece.attributesEn ?? piece.attributes : piece.attributes).map((attr, i) => (
                          <div key={i} className={isPieceSetBonus(attr) ? 'text-d2-set' : undefined}>• <ItemRoll text={attr} isEn={isEn} /></div>
                        ))}
                      </div>
                      {piecePatch34 && (
                        <div className="min-w-0">
                          <PatchChangeNote entry={piecePatch34} compact onOpenPatches={onNavigatePatches} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Set Bonuses Footer */}
        <div className="text-sm">
          <div className={setPatch34 && !panel ? 'grid lg:grid-cols-2 gap-6 items-start' : 'space-y-4'}>
            <div className={`grid gap-4 min-w-0 ${panel ? '' : 'md:grid-cols-2'}`}>
              <div>
                <div className="text-d2-set font-bold mb-1">{isEn ? 'Partial Set Bonuses:' : '部分套裝加成效果:'}</div>
                {(isEn ? set.partialBonusesEn ?? set.partialBonuses : set.partialBonuses).map((pb, idx) => (
                  <div key={idx} className="text-d2-set">({pb.count} {isEn ? 'Pieces' : '件'}) <ItemRoll text={pb.bonus} isEn={isEn} /></div>
                ))}
              </div>
              <div>
                <div className="text-d2-set font-bold mb-1">{isEn ? 'Complete Set Bonuses:' : '完整全套套裝加成:'}</div>
                {(isEn ? set.fullBonusesEn ?? set.fullBonuses : set.fullBonuses).map((fb, idx) => (
                  <div key={idx} className="text-d2-set font-medium">• <ItemRoll text={fb} isEn={isEn} /></div>
                ))}
              </div>
            </div>
            {setPatch34 && (
              <div className="min-w-0">
                <PatchChangeNote entry={setPatch34} onOpenPatches={onNavigatePatches} />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const LIST_GRID = 'mt-4 grid grid-cols-1 xl:grid-cols-2 gap-5';

  /** 一個葉節點的暗金段落：目錄模式只列名稱小圖；詳細模式列完整卡片（咒符再依尺寸分段） */
  const uniqueSection = (leaf: TreeNode) => {
    const allRows = uHere.filter((e) => e.leaf === leaf.id);
    if (allRows.length === 0) return null;
    const take = Math.min(allRows.length, left);
    if (take <= 0) return null;
    left -= take; shownN += take;
    const rows = allRows.slice(0, take);
    const secs: { key: string; label: string; rows: UEntry[] }[] = [];
    for (const e of rows) {
      let sec = secs.find((x) => x.key === e.sec);
      if (!sec) {
        sec = { key: e.sec, label: (isEn ? CHARM_LABEL_EN[e.sec] : CHARM_LABEL[e.sec]) ?? '', rows: [] };
        secs.push(sec);
      }
      sec.rows.push(e);
    }
    const showSecHeads = secs.some((x) => x.label);
    return (
      <section key={leaf.id} id={`sec-${leaf.id}`} className="mb-7 scroll-mt-40">
        <SectionHead
          title={isEn ? (leaf.en || leaf.label) : (isLeaf ? leaf.label : labelPath(leaf.id))}
          sub={isEn ? undefined : leaf.en}
          count={allRows.length}
          shown={rows.length < allRows.length ? rows.length : undefined}
          tone="unique"
          onOpen={isLeaf ? undefined : () => go(leaf.id)}
          openLabel={isEn ? `Enter "${leaf.en || leaf.label}"` : `進入「${leaf.label}」`}
        />
        {!dirMode && showSecHeads && secs.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 mt-3 text-xs">
            <span className="text-sanctuary-500">{isEn ? 'Jump to:' : '跳到：'}</span>
            {secs.map((x) => (
              <button
                key={x.key}
                type="button"
                onClick={() => document.getElementById(`sec-${leaf.id}-${x.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="min-h-9 px-2.5 border border-sanctuary-700 text-sanctuary-200 hover:border-d2-unique"
              >
                {x.label} <span className="font-mono text-sanctuary-500">{x.rows.length}</span>
              </button>
            ))}
          </div>
        )}
        {secs.map((x) => (
          <div key={x.key} id={`sec-${leaf.id}-${x.key}`} className="mb-5 last:mb-0 scroll-mt-20">
            {showSecHeads && x.label && (
              <SectionHead title={x.label} count={x.rows.length} tone="unique" level={3} />
            )}
            <div className={dirMode ? undefined : LIST_GRID}>{x.rows.map(dirMode ? uniqueRow : uniqueCard)}</div>
          </div>
        ))}
      </section>
    );
  };

  const setSection = (leaf: TreeNode) => {
    const allRows = sHere.filter((e) => e.leaf === leaf.id);
    if (allRows.length === 0) return null;
    const take = dirMode ? allRows.length : Math.min(allRows.length, Math.ceil(left / 3));
    if (take <= 0) return null;
    left -= take * 3; shownN += take;
    const rows = allRows.slice(0, take);
    return (
      <section key={leaf.id} id={`sec-${leaf.id}`} className="mb-7 scroll-mt-40">
        <SectionHead
          title={isEn ? (leaf.en || leaf.label) : (isLeaf ? leaf.label : labelPath(leaf.id))}
          count={allRows.length}
          shown={rows.length < allRows.length ? rows.length : undefined}
          tone="set"
          onOpen={isLeaf ? undefined : () => go(leaf.id)}
          openLabel={isEn ? `Enter "${leaf.en || leaf.label}"` : `進入「${leaf.label}」`}
        />
        {dirMode ? (
          <div>{rows.map(setRow)}</div>
        ) : (
          <>
            {/* 套裝目錄：快速跳到該套裝 */}
            {rows.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 mt-3 text-xs">
                <span className="text-sanctuary-500">{isEn ? 'Sets in section:' : '本段套裝：'}</span>
                {rows.map((r) => (
                  <button
                    key={r.set.id}
                    type="button"
                    onClick={() => document.getElementById(`set-${r.set.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                    className="min-h-9 px-2.5 border border-sanctuary-700 text-d2-set hover:border-d2-set"
                  >
                    {isEn && r.set.nameEn ? r.set.nameEn : r.set.name} <span className="font-mono text-sanctuary-500">Lv{r.minLv}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="space-y-6">{rows.map((r) => setCard(r.set))}</div>
          </>
        )}
      </section>
    );
  };

  const detailHit = useMemo(() => {
    if (!initialItemId) return null;
    const uEntry = U_ENTRIES.find((e) => e.item.id === initialItemId);
    if (uEntry) {
      return { kind: 'unique' as const, leaf: uEntry.leaf, name: uEntry.item.name, nameEn: uEntry.item.nameEn, uEntry };
    }
    for (const sEntry of S_ENTRIES) {
      const piece = sEntry.set.pieces.find((p) => p.id === initialItemId);
      if (piece) {
        return { kind: 'piece' as const, leaf: sEntry.leaf, name: piece.name, nameEn: piece.nameEn, piece, sEntry };
      }
      if (sEntry.set.id === initialItemId) {
        return { kind: 'set' as const, leaf: sEntry.leaf, name: sEntry.set.name, nameEn: sEntry.set.nameEn, sEntry };
      }
    }
    return null;
  }, [initialItemId]);

  const detailCrumbs = useMemo(() => {
    if (!detailHit) return [];
    return crumbsOf(isEn ? 'All Equipment' : '全部裝備', baseTree, detailHit.leaf, isEn);
  }, [detailHit, baseTree, isEn]);

  const SLOT_LABEL: Record<string, { zh: string; en: string }> = {
    weapon: { zh: '武器', en: 'Weapon' },
    shield: { zh: '盾牌', en: 'Shield' },
    helm: { zh: '頭盔', en: 'Helm' },
    armor: { zh: '護甲', en: 'Body Armor' },
    gloves: { zh: '手套', en: 'Gloves' },
    boots: { zh: '靴子', en: 'Boots' },
    belt: { zh: '腰帶', en: 'Belt' },
    amulet: { zh: '護身符', en: 'Amulet' },
    ring: { zh: '戒指', en: 'Ring' },
    charm: { zh: '咒符', en: 'Charm' },
    jewel: { zh: '珠寶', en: 'Jewel' },
  };

  const itemFacts = (item: { requiredLevel: number; requiredStr?: number; requiredDex?: number; slot: string; grade?: string; baseItem: string; baseItemEn?: string; classOnly?: string | null }) => [
    { label: t('需求等級', 'Required Level'), value: item.requiredLevel > 0 ? String(item.requiredLevel) : '' },
    { label: t('需求力量', 'Required Strength'), value: item.requiredStr ? String(item.requiredStr) : '' },
    { label: t('需求敏捷', 'Required Dexterity'), value: item.requiredDex ? String(item.requiredDex) : '' },
    { label: t('部位', 'Slot'), value: SLOT_LABEL[item.slot] ? (isEn ? SLOT_LABEL[item.slot].en : SLOT_LABEL[item.slot].zh) : item.slot },
    { label: t('品階', 'Tier'), value: item.grade ? (isEn ? (TIER_LABEL_EN[item.grade as keyof typeof TIER_LABEL_EN] ?? item.grade) : (TIER_LABEL[item.grade as keyof typeof TIER_LABEL] ?? item.grade)) : '' },
    { label: t('底材', 'Base'), value: isEn ? (item.baseItemEn || item.baseItem) : item.baseItem },
    { label: t('職業限定', 'Class only'), value: item.classOnly ? (isEn ? (CLASS_ZH_TO_EN[item.classOnly] || item.classOnly) : item.classOnly) : '' },
  ];

  const itemHref = (id: string, name: string, nameEn: string, tone: string): RelatedLink => ({
    key: id,
    href: pathForTab('items', id),
    label: isEn ? nameEn : `${name} (${nameEn})`,
    tone,
    onClick: (event) => {
      if (!onOpenItem || !isPlainLeftClick(event)) return;
      event.preventDefault();
      onOpenItem(id);
    },
  });

  const handleBackToList = (targetNode?: string) => {
    setSearchQuery('');
    setSel(targetNode ?? `u/${DEFAULT_TIER}`);
    onOpenItem?.(undefined);
  };

  return (
    <div className="d2-page">
      {detailHit && (
        <section aria-label={isEn ? detailHit.nameEn : `${detailHit.name} ${detailHit.nameEn}`} className="mb-8 pb-8 border-b border-sanctuary-600 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label={isEn ? 'Breadcrumb' : '麵包屑導覽'} className="flex flex-wrap items-center gap-1.5 text-xs text-sanctuary-400">
              {/* 分類節點沒有自己的網址（/items/ 本身停在暗金·菁英，不是「全部裝備」），所以用按鈕切換下方清單，不放會導到別處的 href */}
              {detailCrumbs.map((c, idx) => (
                <React.Fragment key={c.id}>
                  {idx > 0 && <span aria-hidden="true">›</span>}
                  <button
                    type="button"
                    onClick={() => handleBackToList(c.id)}
                    className="whitespace-nowrap hover:text-d2-unique hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d2-gold"
                  >
                    {c.label}
                  </button>
                </React.Fragment>
              ))}
              {detailHit.kind === 'piece' && (
                <>
                  <span aria-hidden="true">›</span>
                  <a
                    href={pathForTab('items', detailHit.sEntry.set.id)}
                    onClick={(e) => {
                      if (!onOpenItem || !isPlainLeftClick(e)) return;
                      e.preventDefault();
                      onOpenItem(detailHit.sEntry.set.id);
                    }}
                    className="whitespace-nowrap hover:text-d2-set hover:underline"
                  >
                    {isEn ? detailHit.sEntry.set.nameEn : detailHit.sEntry.set.name}
                  </a>
                </>
              )}
              <span aria-hidden="true">›</span>
              <span aria-current="page" className="whitespace-nowrap text-sanctuary-200 font-semibold">
                {isEn ? detailHit.nameEn : detailHit.name}
              </span>
            </nav>

            <a
              href={pathForTab('items')}
              onClick={(e) => {
                if (!isPlainLeftClick(e)) return;
                e.preventDefault();
                // 與 href（/items/ 預設停在暗金·菁英）一致，一般點擊與另開分頁到同一個畫面
                handleBackToList();
              }}
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sanctuary-950 border border-sanctuary-700 hover:border-d2-unique text-xs text-sanctuary-200 hover:text-d2-unique transition-colors"
            >
              ← {t('回到清單', 'Back to list')}
            </a>
          </div>

          <h1 className={`font-diablo text-2xl sm:text-3xl font-bold break-words flex flex-wrap items-baseline gap-x-3 ${detailHit.kind === 'unique' ? 'text-d2-unique' : 'text-d2-set'}`}>
            {isEn ? (
              detailHit.nameEn
            ) : (
              <>
                {/* 中文名不在字中間斷；英文名較長，維持在空白處換行，避免 390px 溢出 */}
                <span className="whitespace-nowrap">{detailHit.name}</span>
                <span className="min-w-0">{detailHit.nameEn}</span>
              </>
            )}
          </h1>

          {detailHit.kind === 'unique' && (
            <>
              <FactGrid rows={itemFacts(detailHit.uEntry.item)} />
              <RelatedLinks
                title={t('同底材的其他裝備', 'Other items on this base')}
                links={sameBaseItems(detailHit.uEntry.item.baseItem, detailHit.uEntry.item.baseItemId, detailHit.uEntry.item.id).map((hit) => itemHref(hit.id, hit.name, hit.nameEn, hit.kind === 'set' ? 'text-d2-set' : 'text-d2-unique'))}
              />
              {uniqueCard(detailHit.uEntry)}
              {dropSection('unique', detailHit.uEntry.item)}
            </>
          )}
          {detailHit.kind === 'set' && setCard(detailHit.sEntry.set)}
          {detailHit.kind === 'piece' && (() => {
            const { piece, sEntry } = detailHit;
            const piecePatch34 = PATCH_34_ENTRIES_BY_NAME[piece.nameEn] ?? PATCH_34_ENTRIES_BY_NAME[sEntry.set.nameEn];
            return (
              <div className="space-y-3">
                <FactGrid rows={itemFacts(piece)} accent="text-d2-set/80" />
                <RelatedLinks
                  title={t('同套裝的其他部件', 'Other pieces in this set')}
                  links={sEntry.set.pieces.filter((other) => other.id !== piece.id).map((other) => itemHref(other.id, other.name, other.nameEn, 'text-d2-set'))}
                />
                <RelatedLinks
                  title={t('同底材的其他裝備', 'Other items on this base')}
                  links={sameBaseItems(piece.baseItem, piece.baseItemId, piece.id).map((hit) => itemHref(hit.id, hit.name, hit.nameEn, hit.kind === 'set' ? 'text-d2-set' : 'text-d2-unique'))}
                />
                <ItemTooltip
                  layout="row"
                  title={piece.name}
                  titleEn={piece.nameEn}
                  titleHref={pathForTab('items', piece.id)}
                  onTitleClick={onOpenItem ? () => onOpenItem(piece.id) : undefined}
                  baseItem={piece.baseItem}
                  baseItemEn={piece.baseItemEn}
                  rarity="set"
                  requiredLevel={piece.requiredLevel}
                  attributes={isEn ? piece.attributesEn ?? piece.attributes : piece.attributes}
                  setBonuses={isEn ? sEntry.set.partialBonusesEn ?? sEntry.set.partialBonuses : sEntry.set.partialBonuses}
                  fullSetBonuses={isEn ? sEntry.set.fullBonusesEn ?? sEntry.set.fullBonuses : sEntry.set.fullBonuses}
                  onNavigateToBase={onNavigateToBase}
                  imageUrl={piece.imageUrl}
                  badges={[
                    isEn ? sEntry.set.nameEn : sEntry.set.name,
                    ...(piecePatch34 ? [isEn ? 'S16 changes' : 'S16 改動'] : []),
                  ]}
                  rightAddon={piecePatch34 ? <PatchChangeNote entry={piecePatch34} onOpenPatches={onNavigatePatches} /> : undefined}
                />
                <div className="text-xs text-sanctuary-300">
                  {t('所屬完整套裝：', 'Part of full set: ')}
                  <a
                    href={pathForTab('items', sEntry.set.id)}
                    onClick={(e) => {
                      if (!onOpenItem || !isPlainLeftClick(e)) return;
                      e.preventDefault();
                      onOpenItem(sEntry.set.id);
                    }}
                    className="text-d2-set hover:underline font-semibold"
                  >
                    {isEn ? sEntry.set.nameEn : `${sEntry.set.name} (${sEntry.set.nameEn})`}
                  </a>
                </div>
                {dropSection('set', piece)}
              </div>
            );
          })()}
        </section>
      )}

      <PageHeader
        headingTag={detailHit ? 'h2' : 'h1'}
        title={t('裝備寶典', 'Equipment Codex (Uniques · Sets · Runewords)')}
        desc={t('收錄暗黑破壞神二代各部位指標性暗金裝備、全套套裝與經典符文之語，支援跨裝備特殊屬性（永不毀損、+全技能、全抗、MF 等）一鍵篩選。未選取特殊屬性時保留階層式分類樹。', 'Comprehensive codex of iconic Unique gear, complete Sets, and Runewords. Supports one-click cross-equipment filtering by key special properties (Indestructible, +All Skills, All Res, MF, etc.).')}
        right={
          <div className="text-sm text-sanctuary-400">
            {isCrossPropertyMode
              ? (isEn ? `Matched: ${filteredCrossItems.length} (Uniques ${rarityCounts.unique} · Sets ${rarityCounts.set} · Runewords ${rarityCounts.runeword})` : `跨裝備符合: ${filteredCrossItems.length} (暗金 ${rarityCounts.unique} · 套裝 ${rarityCounts.set} · 符文組 ${rarityCounts.runeword})`)
              : (isEn ? `Category: Uniques ${uHere.length} · Sets ${sHere.length}` : `目前分類：暗金 ${uHere.length} ・ 套裝 ${sHere.length}`)}
          </div>
        }
      />

      <DataVersionNote />

      <div className="d2-bar lg:sticky lg:top-14 z-30">
        <div className="relative grow basis-40 sm:basis-64">
          <Search aria-hidden="true" className="w-4 h-4 text-sanctuary-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label={t('搜尋暗金、套裝或符文之語', 'Search Uniques, Sets, or Runewords')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('搜尋名稱、底材或屬性', 'Search name, base, or affix')}
            className="d2-field w-full pl-9 pr-12"
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} aria-label={isEn ? "Clear search" : "清除搜尋"} className="absolute right-0 top-1/2 -translate-y-1/2 min-w-11 min-h-11 flex items-center justify-center text-sanctuary-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <MoreFilters active={selectedPropertyIds.length + [selectedRarity, selectedSlot].filter((v) => v !== 'all').length + (onlyS16 ? 1 : 0)}>
        <label className="d2-check" title={t('僅顯示天梯第 16 季（Patch 3.4）有數值調整的暗金與套裝', 'Show only Unique & Set items adjusted in Ladder Season 16 (Patch 3.4)')}>
          <input
            type="checkbox"
            checked={onlyS16}
            onChange={(e) => { setOnlyS16(e.target.checked); if (e.target.checked) setSel('all'); }}
          />
          {t(`只看 S16 改動 (${s16TotalCount})`, `S16 Changes (${s16TotalCount})`)}
        </label>
        <button type="button" aria-expanded={crossActive} aria-controls="items-cross-filter" onClick={() => { if (crossActive) { setIsCrossOpen(false); handleClearCrossFilters(); } else setIsCrossOpen(true); }} className="d2-field inline-flex items-center gap-2 text-sanctuary-200 hover:border-d2-gold">
          <SlidersHorizontal className="w-4 h-4 text-d2-gold" aria-hidden="true" />
          {t('特殊屬性篩選', 'Special properties')}
          {(selectedPropertyIds.length > 0 || selectedRarity !== 'all' || selectedSlot !== 'all') && <span className="text-d2-gold">{t('已套用', 'active')}</span>}
        </button>
        </MoreFilters>
      </div>
      <p className="!mt-2 text-xs text-sanctuary-400">
        {t('範例：軍帽、獅鷲、塔拉夏、精神、謎團、SOJ；索引數量會即時對應。特殊屬性篩選可跨暗金、套裝與符文之語找永不毀損、全技能、全抗、MF 等。', 'Examples: Shako, Griffon, Tal Rasha, Spirit, Enigma, SOJ; tree counts update live.')}
      </p>

      {/* 跨裝備特殊屬性篩選：展開時才掛載，收合時不建立索引 */}
      <div id="items-cross-filter" hidden={!crossActive}>
        {crossActive && (
          <div>
            <CrossPropertyFilterBar
              selectedPropertyIds={selectedPropertyIds}
              onToggleProperty={handleToggleProperty}
              selectedRarity={selectedRarity}
              onSelectRarity={setSelectedRarity}
              selectedSlot={selectedSlot}
              onSelectSlot={setSelectedSlot}
              onClearFilters={handleClearCrossFilters}
              totalHits={filteredCrossItems.length}
              propertyCounts={propertyCounts}
              rarityCounts={rarityCounts}
            />
          </div>
        )}
      </div>

      {isCrossPropertyMode ? (
        <div className="space-y-4">
          {/* 跨裝備檢索工具列 */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sanctuary-200">
                {isEn ? `Found ${filteredCrossItems.length} matching items` : `共找到 ${filteredCrossItems.length} 件符合條件的裝備`}
              </span>
              <span className="text-sanctuary-400">
                {isEn ? `(Uniques ${rarityCounts.unique} · Sets ${rarityCounts.set} · Runewords ${rarityCounts.runeword})` : `(暗金 ${rarityCounts.unique} · 套裝 ${rarityCounts.set} · 符文組 ${rarityCounts.runeword})`}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearCrossFilters}
                className="d2-field inline-flex items-center gap-2 hover:border-d2-gold"
              >
                <RotateCcw className="w-3 h-3 text-d2-unique" />
                <span>{t('返回分類樹', 'Back to Tree')}</span>
              </button>

              <div className="flex items-center gap-1 border-l border-sanctuary-800 pl-2">
                <ArrowUpDown aria-hidden="true" className="w-3.5 h-3.5 text-sanctuary-400" />
                <select
                  aria-label={t('排序方式', 'Sort items')}
                  value={crossSortBy}
                  onChange={(e) => setCrossSortBy(e.target.value as any)}
                  className="d2-field"
                >
                  <option value="level-desc">{isEn ? 'Req Level (High to Low)' : '需求等級 (高至低)'}</option>
                  <option value="level-asc">{isEn ? 'Req Level (Low to High)' : '需求等級 (低至高)'}</option>
                  <option value="name">{isEn ? 'Name (A to Z)' : '名稱筆劃排序'}</option>
                </select>
              </div>
            </div>
          </div>

          {/* 裝備卡片清單 */}
          {filteredCrossItems.length === 0 ? (
            <div className="p-12 text-center text-sanctuary-400 bg-sanctuary-900/40 rounded-xl border border-sanctuary-800 space-y-3">
              <div>{isEn ? 'No equipment found matching current filters.' : '查無同時符合目前特殊屬性、品質與部位的裝備。'}</div>
              <button
                type="button"
                onClick={handleClearCrossFilters}
                className="px-4 py-2 rounded-lg bg-sanctuary-800 border border-sanctuary-700 text-sm text-sanctuary-100 hover:border-d2-unique cursor-pointer"
              >
                {isEn ? 'Reset Property Filters' : '重置屬性篩選'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {filteredCrossItems.map((item) => (
                <CrossItemCard
                  key={item.id}
                  item={item}
                  activePropertyDefs={activePropertyDefs}
                  onNavigateToBase={onNavigateToBase}
                  onNavigateToRune={onNavigateToRune}
                  onNavigatePatches={onNavigatePatches}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <TreeIndex
          title={isEn ? "Item Index" : "裝備索引"}
          rootLabel={isEn ? "All Equipment" : "全部裝備"}
          rootCount={root.count}
          nodes={tree}
          activeId={node.id}
          onSelect={go}
          tone={isSetBranch ? 'set' : 'unique'}
        >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Crumbs crumbs={crumbs} onSelect={go} tone={isSetBranch ? 'set' : 'unique'} />
            {!isLeaf && total > 0 && <ViewToggle dir={dirMode} onChange={dir.setView} />}
          </div>

          {tiles.length > 0 && (
            <CategoryTiles
              tiles={tiles}
              activeId={null}
              onSelect={go}
              iconSize="lg"
              className={
                tiles.length <= 2 ? 'grid-cols-2' : tiles.length === 3 ? 'grid-cols-3'
                  : tiles.length === 4 ? 'grid-cols-2 sm:grid-cols-4'
                  : tiles.length === 5 ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-5'
                  : 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-6'
              }
            />
          )}

          {total === 0 ? (
            <div className="p-12 text-center text-sanctuary-400 bg-sanctuary-900/40 rounded-xl border border-sanctuary-800 space-y-3">
              <div>
                {q && root.count > 0
                  ? (isEn ? `No equipment matching "${q}" in "${node.en || node.label}", but ${root.count} items match in other categories.` : `「${node.label}」底下沒有符合「${q}」的裝備，但其他分類共有 ${root.count} 件符合，請看分類索引的數量。`)
                  : (isEn ? 'No equipment found matching current criteria.' : '查無符合目前條件的裝備，請更換分類或清除搜尋關鍵字。')}
              </div>
              {q && root.count > 0 && node.id !== 'all' && (
                <button type="button" onClick={() => go('all')} className="px-4 py-2 rounded-lg bg-sanctuary-800 border border-sanctuary-700 text-sm text-sanctuary-100 hover:border-d2-unique">
                  {isEn ? 'Back to "All Equipment"' : '回到「全部裝備」'}
                </button>
              )}
            </div>
          ) : (
            <ListDetail wide={wide && dirMode} label={t('裝備詳情', 'Item details')} detail={panelUnique ? uniqueCard(panelUnique, 0, [], true) : panelSet && setCard(panelSet.set, true)}>
              {leaves.map((l) => (l.id.startsWith('s/') ? setSection(l) : uniqueSection(l)))}
              {!dirMode && shownN < total && (
                <MoreButton
                  onClick={budget.more}
                  label={isEn ? `Show more (${shownN} / ${total} shown)` : `顯示更多（已顯示 ${shownN} / ${total} 件）`}
                />
              )}
            </ListDetail>
          )}
        </div>
        </TreeIndex>
      )}
    </div>
  );
};
