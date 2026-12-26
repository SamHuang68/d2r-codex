import { ItemRoll } from '../common/ItemRoll';
import { DataVersionNote } from '../common/DataVersionNote';
import React, { useState, useMemo } from 'react';
import { RUNEWORDS_DATA, baseTypeCodes } from '../../data/runewords';
import { RUNE_BY_NUMBER } from '../../data/runes';
import { cleanSearchQuery, normalizeItemQuery } from '../../utils/itemQueryNormalizer';
import { expandLegacyQuery } from '../../utils/termAliases';
import { ItemIcon } from '../common/ItemIcon';
import { BASE_ITEMS_DATA } from '../../data/bases';
import { CategoryTiles, CategoryTile } from '../common/CategoryTiles';
import { PageHeader } from '../common/PageHeader';
import { MoreFilters } from '../common/MoreFilters';
import { TreeIndex, Crumbs, SectionHead, ViewToggle, MoreButton, crumbsOf, useDirectory, useDetailBudget } from '../common/TreeIndex';
import { TreeNode, buildTree, recount, findNode } from '../../utils/equipTaxonomy';
import { RUNEWORD_GROUPS as GROUPS, RUNEWORD_SOCKETS as SOCKETS, RUNEWORD_TREE_DEFS as TREE_DEFS, runewordGroupsOf as groupsOf } from '../../utils/runewordGroups';
import { Search, X } from 'lucide-react';
import { RunewordShowcase } from './RunewordShowcase';
import { OwnedRunes, type OwnedMode } from './OwnedRunes';
import { loadOwnedRunes, saveOwnedRunes, ownedTotal, runeSlotsCovered } from '../../utils/ownedRunes';
import { useLanguage } from '../../context/LanguageContext';
import { pathForTab } from '../../utils/routes';
import { isPlainLeftClick } from '../layout/navConfig';
import { PATCH_34_ENTRIES_BY_NAME } from '../../data/patchNotes';
import { PatchChangeNote } from '../common/PatchChangeNote';
import { FactGrid, RelatedLinks } from './DetailAside';
import { ListDetail, ListRow, useWide } from '../common/ListDetail';

export interface RunewordFinderProps {
  initialQuery?: string;
  /** 單品網址（/runewords/enigma/）指定的符文之語 id：載入時以它的名稱搜尋 */
  initialItemId?: string;
  /** 點卡片標題時前往該符文之語的單品網址（傳入 undefined 表示回到清單） */
  onOpenItem?: (id?: string) => void;
  onNavigateToRune?: (runeNumber: number) => void;
  onNavigateToBase?: (baseName: string) => void;
  onNavigatePatches?: () => void;
}

type RW = (typeof RUNEWORDS_DATA)[number];

const BASE_ZH_TO_EN: Record<string, string> = {
  '武器': 'Weapons',
  '近戰武器': 'Melee Weapons',
  '遠程武器': 'Missile Weapons',
  '弓或弩': 'Missile Weapons',
  '弓': 'Bows',
  '弩': 'Crossbows',
  '刀劍': 'Swords',
  '劍': 'Swords',
  '斧': 'Axes',
  '釘鎚': 'Maces',
  '短棒': 'Clubs',
  '重槌': 'Hammers',
  '權杖': 'Scepters',
  '長柄武器': 'Polearms',
  '長矛': 'Spears',
  '法杖': 'Staves',
  '魔杖': 'Wands',
  '匕首': 'Daggers',
  '爪或拳刃': 'Claws',
  '爪': 'Claws',
  '護甲': 'Body Armor',
  '頭盔': 'Helms',
  '盾牌': 'Shields',
  '聖騎士盾牌': 'Paladin Shields',
  '巫毒頭顱': 'Shrunken Heads',
  '魔典': 'Grimoires',
};

const TAG_ZH_TO_EN: Record<string, string> = {
  '謎團': 'Enigma',
  '無限': 'Infinity',
  '悔恨': 'Grief',
  '剛毅': 'Fortitude',
  '精神': 'Spirit',
  '靈光': 'Insight',
  '信心': 'Faith',
  '野獸': 'Beast',
  '流亡': 'Exile',
  '末日': 'Doom',
  '夢境': 'Dream',
  '榮耀之鍊': 'CoH',
  '鳳凰': 'Phoenix',
  '最後遺願': 'Last Wish',
  '死神': 'Death',
  '誓約': 'Oath',
  '執法者': 'Lawbringer',
  '強制': 'Duress',
  '石塊': 'Stone',
  '背信': 'Treachery',
  '煙霧': 'Smoke',
  '獅子心': 'Lionheart',
  '神聖雷霆': 'Holy Thunder',
  '黑色': 'Black',
  '記憶': 'Memory',
  '葉子': 'Leaf',
  '白骨': 'White',
  '微風': 'Zephyr',
  '怨恨': 'Malice',
  '鋼鐵': 'Steel',
  '隱密': 'Stealth',
  '學識': 'Lore',
  '天底': 'Nadir',
  '光輝': 'Radiance',
  '韻律': 'Rhyme',
  '燦爛': 'Splendor',
  '古代人的誓約': "Ancient's Pledge",
  '和平': 'Peace',
  '神話': 'Myth',
  '原則': 'Principle',
  '開明': 'Enlightenment',
  '骨頭': 'Bone',
  '雨雲': 'Rain',
  '催眠': 'Delirium',
  '閃爍火焰': 'Flickering Flame',
  '迷霧': 'Mist',
  '執念': 'Obsession',
  '典範': 'Pattern',
  '瘟疫': 'Plague',
  '不屈意志': 'Unbending Will',
  '智慧': 'Wisdom',
  '壓碎性打擊': 'Crushing Blow',
  '致命攻勢': 'Deadly Strike',
  '撕裂傷口': 'Open Wounds',
  '偷取生命': 'Life Steal',
  '偷取法力': 'Mana Steal',
  '快速施法速度': 'Faster Cast Rate',
  '快速打擊恢復': 'Faster Hit Recovery',
  '快速格擋速度': 'Faster Block Rate',
  '增加格擋機率': 'Increased Chance of Blocking',
  '攻擊速度': 'Attack Speed',
  '攻速': 'Attack Speed',
  '靈氣': 'Aura',
  '跑步速度': 'Faster Run/Walk',
  '跑速': 'Faster Run/Walk',
  '打擊恢復': 'Faster Hit Recovery',
  '減傷': 'Damage Reduced',
  '魔減': 'Magic Damage Reduced',
  '全抗': 'All Resistances',
  '無法被凍結': 'Cannot Be Frozen',
  '衰老': 'Decrepify',
  '傳送術': 'Teleport',
};

const byLevel = (a: RW, b: RW) => a.requiredLevel - b.requiredLevel || a.name.localeCompare(b.name, 'zh-Hant');

export const RunewordFinder: React.FC<RunewordFinderProps> = ({
  initialQuery = '',
  initialItemId,
  onOpenItem,
  onNavigateToRune,
  onNavigateToBase,
  onNavigatePatches,
}) => {
  const { t, isEn } = useLanguage();
  // 單品網址的頁面：下方清單不帶預填搜尋（否則清單只剩這一組，跟上方詳情重複）
  const [searchQuery, setSearchQuery] = useState(initialItemId ? '' : initialQuery);
  const [selectedSockets, setSelectedSockets] = useState<number | 'all'>('all');
  const [selectedBase, setSelectedBase] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [onlyLadder, setOnlyLadder] = useState<boolean>(false);
  const [onlyDLC, setOnlyDLC] = useState<boolean>(false);
  const [onlyS16, setOnlyS16] = useState<boolean>(false);
  const [sel, setSel] = useState<string>('all');
  // 手上符文反查：面板打開且至少選了一顆才會影響清單
  const [owned, setOwned] = useState(loadOwnedRunes);
  const [ownedOpen, setOwnedOpen] = useState(false);
  const [ownedMode, setOwnedMode] = useState<OwnedMode>('make');
  const ownedN = ownedTotal(owned);
  const byOwned = ownedOpen && ownedN > 0;
  const changeOwned = (next: typeof owned) => { setOwned(next); saveOwnedRunes(next); };

  const baseImg = (nameEn: string) => {
    const b = BASE_ITEMS_DATA.find((i) => i.nameEn === nameEn);
    return { name: b?.name, nameEn: b?.nameEn, baseItem: b?.name, rarity: 'normal' as const, imageUrl: b?.imageUrl };
  };
  const repFor = (rw: RW) => {
    const g = groupsOf(rw)[0];
    return baseImg(g ? g.rep : 'Phase Blade');
  };

  // 單品網址：把分頁標題改成它的名稱
  React.useEffect(() => {
    if (!initialItemId) return;
    const rw = RUNEWORDS_DATA.find((x) => x.id === initialItemId);
    if (!rw) return;
    document.title = isEn ? `${rw.nameEn} Runeword | Sanctuary Codex | D2R Database` : `${rw.name}（${rw.nameEn}）符文之語配方 | 聖休亞瑞典藏中樞 | D2R Sanctuary Codex`;
  }, [initialItemId, isEn]);

  // 單品網址：下方清單不預填搜尋（否則只剩這一組、與上方詳情重複），改停在它所屬的「底材 → 孔數」分類，照常列出同分類
  React.useEffect(() => {
    if (!initialItemId) return;
    const rw = RUNEWORDS_DATA.find((x) => x.id === initialItemId);
    if (!rw) return;
    const g = groupsOf(rw)[0];
    setSearchQuery('');
    setSel(g ? `${g.id}/${rw.sockets}` : 'all');
  }, [initialItemId]);

  // Sync initialQuery when prop changes（單品網址時不套用，理由同上）
  React.useEffect(() => {
    if (initialItemId) return;
    if (initialQuery !== undefined) {
      setSearchQuery(initialQuery);
      if (initialQuery) setSel('all');
    }
  }, [initialQuery, initialItemId]);

  // Extract all unique bases & tags
  const allBases = useMemo(() => {
    const set = new Set<string>();
    RUNEWORDS_DATA.forEach((rw) => rw.allowedBases.forEach((b) => set.add(b)));
    return Array.from(set);
  }, []);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    RUNEWORDS_DATA.forEach((rw) => rw.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, []);

  // Filter logic（搜尋與篩選；分類由分類索引負責）
  const matchedRunewords = useMemo(() => {
    // 搜尋字串只解析一次，不在每一件符文之語的篩選裡重算
    const hasQuery = Boolean(searchQuery.trim());
    const norm = hasQuery ? normalizeItemQuery(searchQuery) : null;
    const queryTerms = hasQuery ? Array.from(new Set(expandLegacyQuery(searchQuery).flatMap((q) => cleanSearchQuery(q)))) : [];
    return RUNEWORDS_DATA.filter((rw) => {
      // Search
      if (hasQuery) {
        if (norm && norm.type === 'runeword' && rw.id === norm.id) {
          // Exact alias or normalized match (e.g. 剛毅甲 -> fortitude, 信心弓 -> faith)
        } else {
          const matchesQuery = queryTerms.some((term) => {
            const q = term.toLowerCase().trim();
            const matchesName = rw.name.toLowerCase().includes(q) || 
                                rw.nameEn.toLowerCase().includes(q) ||
                                (rw.nameClassic && rw.nameClassic.toLowerCase().includes(q));
            const matchesRunes = rw.runes.some((r) => r.toLowerCase().includes(q)) ||
                                 rw.runeNumbers.some((n) => (RUNE_BY_NUMBER.get(n)?.name ?? '').toLowerCase().includes(q));
            const matchesAttrs = [...rw.attributes, ...(rw.attributesEn ?? [])].some((a) => a.toLowerCase().includes(q));
            const matchesBases = rw.allowedBases.some((b) => b.toLowerCase().includes(q));
            return matchesName || matchesRunes || matchesAttrs || matchesBases;
          });
          if (!matchesQuery) return false;
        }
      }

      // Sockets
      if (selectedSockets !== 'all' && rw.sockets !== selectedSockets) return false;
      // Base
      if (selectedBase !== 'all' && !baseTypeCodes(selectedBase).some((t) => rw.baseTypes.includes(t))) return false;
      // Tag
      if (selectedTag !== 'all' && !rw.tags.includes(selectedTag)) return false;
      // Ladder Only
      if (onlyLadder && !rw.ladderOnly) return false;
      // RotW DLC
      if (onlyDLC && !rw.isNewDLC) return false;
      // S16 Patch 3.4 Changes
      if (onlyS16 && !PATCH_34_ENTRIES_BY_NAME[rw.nameEn]) return false;

      return true;
    });
  }, [searchQuery, selectedSockets, selectedBase, selectedTag, onlyLadder, onlyDLC, onlyS16]);

  const { filteredRunewords, ownedCounts } = useMemo(() => {
    const lacking = (n: number) => matchedRunewords.filter((rw) => runeSlotsCovered(rw.runeNumbers, owned).filter((ok) => !ok).length === n);
    const lists: Record<OwnedMode, RW[]> = { make: byOwned ? lacking(0) : [], one: byOwned ? lacking(1) : [], all: matchedRunewords };
    return { filteredRunewords: byOwned ? lists[ownedMode] : matchedRunewords, ownedCounts: { make: lists.make.length, one: lists.one.length, all: lists.all.length } };
  }, [matchedRunewords, owned, byOwned, ownedMode]);
  const ownedKey = byOwned ? `${ownedMode}${JSON.stringify(owned)}` : '';

  const dir = useDirectory(sel, `${searchQuery}|${selectedSockets}|${selectedBase}|${selectedTag}|${onlyLadder}|${onlyDLC}|${onlyS16}|${ownedKey}`);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedSockets('all');
    setSelectedBase('all');
    setSelectedTag('all');
    setOnlyLadder(false);
    setOnlyDLC(false);
    setOnlyS16(false);
    setOwnedOpen(false);
    setSel('all');
  };

  // 樹的結構固定（依全部資料），數量隨搜尋與篩選即時變動
  const baseTree = useMemo(() => {
    const counts = new Map<string, number>();
    RUNEWORDS_DATA.forEach((rw) => groupsOf(rw).forEach((g) => counts.set(`${g.id}/${rw.sockets}`, (counts.get(`${g.id}/${rw.sockets}`) ?? 0) + 1)));
    return buildTree(TREE_DEFS, counts);
  }, []);
  const tree = useMemo(() => {
    const counts = new Map<string, number>();
    filteredRunewords.forEach((rw) => groupsOf(rw).forEach((g) => counts.set(`${g.id}/${rw.sockets}`, (counts.get(`${g.id}/${rw.sockets}`) ?? 0) + 1)));
    return recount(baseTree, counts);
  }, [baseTree, filteredRunewords]);
  const root: TreeNode = useMemo(() => ({ id: 'all', label: isEn ? 'All Runewords' : '全部符文之語', count: filteredRunewords.length, children: tree }), [tree, filteredRunewords.length, isEn]);
  const node = sel === 'all' ? root : findNode(tree, sel) ?? root;
  // 目前節點一筆都沒有、但別處有符合（搜尋或篩選的結果落在別的分類）時，自動放寬到全部
  React.useEffect(() => {
    if (node.id !== 'all' && node.count === 0 && root.count > 0) setSel('all');
  }, [node.id, node.count, root.count]);
  const [selGroupId, selSockets] = node.id === 'all' ? ['', 0] : node.id.split('/');
  const selGroup = GROUPS.find((g) => g.id === selGroupId);
  const isLeaf = !!selSockets;

  // 目前節點內的符文之語（一組可能同屬多個底材分組，全部視圖只算一次）
  const here = useMemo(() => filteredRunewords
    .filter((rw) => (!selGroup || selGroup.types.some((t) => rw.baseTypes.includes(t))) && (!selSockets || rw.sockets === Number(selSockets)))
    .sort(byLevel), [filteredRunewords, selGroup, selSockets]);
  // 預設一律是清單（點一列看提示框）；切到「詳細」才攤開整張卡
  const dirMode = dir.view !== 'detail';
  const wide = useWide();
  const [picked, setPicked] = useState<string | null>(null);
  const pickedRw = here.find((rw) => rw.id === picked) ?? (wide || here.length === 1 ? here[0] : undefined);
  // 詳細模式分批畫卡（每批 48 張），換節點或篩選就回到第一批
  const budget = useDetailBudget(`${sel}|${searchQuery}|${selectedSockets}|${selectedBase}|${selectedTag}|${onlyLadder}|${onlyDLC}|${ownedKey}|${dirMode}`);
  let left = dirMode ? Infinity : budget.n;
  let shownN = 0;
  const go = (id: string) => setSel(id);
  const crumbs = crumbsOf(isEn ? 'All Runewords' : '全部符文之語', tree, sel, isEn);

  // 區段：依孔數；全部視圖與底材分組視圖都是 2→6 孔，進入葉節點後只剩一段
  const sections = SOCKETS
    .map((n) => ({ n, rows: here.filter((rw) => rw.sockets === n) }))
    .filter((x) => x.rows.length > 0);

  const tiles: CategoryTile[] = (node.children ?? []).filter((c) => c.count > 0).map((c) => {
    const g = GROUPS.find((x) => x.id === c.id.split('/')[0]);
    return {
      id: c.id,
      label: c.label,
      labelEn: c.en,
      sub: selGroup ? (isEn && selGroup.labelEn ? selGroup.labelEn : selGroup.label) : (isEn && g?.labelEn ? g.labelEn : g?.label),
      subEn: selGroup ? selGroup.labelEn : g?.labelEn,
      count: c.count,
      tone: 'rune',
      icon: baseImg(g ? g.rep : 'Phase Blade'),
    };
  });

  const rwRow = (rw: RW) => {
    const open = pickedRw?.id === rw.id;
    const bases = isEn && rw.allowedBasesEn ? rw.allowedBasesEn : rw.allowedBases;
    // 反查時：手上沒有的符文淡掉，並寫出缺哪幾顆
    const have = byOwned ? runeSlotsCovered(rw.runeNumbers, owned) : null;
    const lack = have ? rw.runeNumbers.filter((_, i) => !have[i]) : [];
    return (
      <ListRow
        key={rw.id}
        id={`rw-${rw.id}`}
        href={pathForTab('runewords', rw.id)}
        open={open}
        wide={wide}
        onPick={() => setPicked(open && !wide ? null : rw.id)}
        onOpen={onOpenItem && (() => onOpenItem(rw.id))}
        hint={`${isEn ? rw.nameEn : `${rw.name}（${rw.nameEn}）`}｜${rw.runes.join(' ')}`}
        className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[9.5rem_minmax(0,1.3fr)_minmax(0,1fr)_2.5rem] items-center gap-x-3"
        detail={() => runewordCard(rw)}
      >
        <span className="flex row-start-2 col-start-1 sm:row-start-1">
          {rw.runeNumbers.map((n, i) => <span key={i} className={`w-6 h-7 ${have && !have[i] ? 'opacity-30' : ''}`}><ItemIcon as="span" runeNumber={n} name={RUNE_BY_NUMBER.get(n)?.name} nameEn={rw.runes[i]} fit="fill" showBorder={false} className="[&_img]:!p-0" /></span>)}
        </span>
        <span className="col-start-1 sm:col-start-2 row-start-1 min-w-0">
          <span className="font-diablo text-lg font-bold leading-snug text-d2-unique">{isEn ? rw.nameEn : rw.name}</span>
          {!isEn && <span className="ml-2 text-xs text-sanctuary-400">{rw.nameEn}</span>}
          {rw.isNewDLC && <span className="ml-2 text-xs text-d2-fire whitespace-nowrap">RotW</span>}
          {rw.ladderOnly && <span className="ml-2 text-xs text-d2-gold whitespace-nowrap">{t('天梯', 'Ladder')}</span>}
          {PATCH_34_ENTRIES_BY_NAME[rw.nameEn] && <span className="ml-2 text-xs text-purple-300 whitespace-nowrap">S16</span>}
          {lack.length > 0 && <span className="ml-2 inline-block text-sm text-d2-fire">{t('缺 ', 'Need ')}{lack.map((n) => (isEn ? RUNE_BY_NUMBER.get(n)?.nameEn : RUNE_BY_NUMBER.get(n)?.name) ?? n).join(t('、', ', '))}</span>}
        </span>
        <span className="row-start-2 sm:row-start-1 col-start-2 sm:col-start-3 text-xs text-sanctuary-300 text-right sm:text-left">{bases.join(isEn ? ', ' : '、')}</span>
        <span className="row-start-1 col-start-2 sm:col-start-4 text-sm text-right"><span className="sm:sr-only text-sanctuary-400">{t('需求等級 ', 'Req Lv ')}</span>{rw.requiredLevel}</span>
      </ListRow>
    );
  };

  /** Head：單品頁的卡片直接接在 h1 後面用 h2；清單裡的在孔數（h2）底下用 h3 */
  const runewordCard = (rw: RW, Head: 'h2' | 'h3' = 'h3') => {
    const patch34 = PATCH_34_ENTRIES_BY_NAME[rw.nameEn];
    return (
      <div
        key={rw.id}
        id={dirMode ? undefined : `rw-${rw.id}`}
        className={`d2-tip px-5 py-6 scroll-mt-40 ${dir.flash === `rw-${rw.id}` ? 'outline outline-2 outline-d2-gold' : ''}`}
      >
        <div className="text-center">
          <ItemIcon {...repFor(rw)} rarity="runeword" size="md" showBorder={false} imageUrl={rw.imageUrl || repFor(rw).imageUrl} className="mx-auto" />
          <Head className="mt-1 font-diablo text-[1.625rem] font-bold leading-tight text-d2-unique">
            <a
              href={pathForTab('runewords', rw.id)}
              onClick={(e) => { if (!onOpenItem || !isPlainLeftClick(e)) return; e.preventDefault(); onOpenItem(rw.id); }}
              className="hover:underline underline-offset-4"
            >
              {isEn ? rw.nameEn : rw.name}
            </a>
          </Head>
          {!isEn && <div className="text-xs text-sanctuary-400">{rw.nameEn}</div>}
          {(patch34 || rw.isNewDLC || rw.ladderOnly) && (
            <div className="mt-1 flex flex-wrap justify-center gap-x-3 text-xs font-bold">
              {patch34 && <span className="text-purple-300">{t('S16 改動', 'S16 changes')}</span>}
              {rw.isNewDLC && <span className="text-d2-fire">RotW DLC</span>}
              {rw.ladderOnly && <span className="text-d2-gold">{t('天梯限定', 'Ladder Only')}</span>}
            </div>
          )}

          {/* 符文順序：由左到右 */}
          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {rw.runes.map((r, i) => {
              const runeNum = rw.runeNumbers[i];
              const authRune = RUNE_BY_NUMBER.get(runeNum);
              const runeZh = authRune?.name ?? r;
              const runeEn = authRune?.nameEn ?? r;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onNavigateToRune?.(runeNum); }}
                  title={isEn ? `Click to view Rune #${runeNum} details & recipes` : `點擊跳轉查看 ${runeNum}號 符文詳細屬性與方塊合成`}
                  className="group/rune flex flex-col items-center px-1 pb-1 min-w-[3.25rem] border border-sanctuary-700 bg-[radial-gradient(#0a0806_45%,#241d13)] hover:border-d2-rune"
                >
                  <span className="text-xs text-sanctuary-400">{i + 1}</span>
                  <ItemIcon runeNumber={runeNum} name={runeZh} nameEn={runeEn} size="xs" showBorder={false} />
                  <span className="text-xs leading-tight text-d2-rune group-hover/rune:underline">{isEn ? runeEn : runeZh}</span>
                  {!isEn && <span className="text-xs leading-tight text-sanctuary-400">{runeEn}</span>}
                  <span className="text-xs leading-tight text-sanctuary-400">{runeNum}#</span>
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-d2-gold">{t('必須依序鑲嵌，順序錯誤無法成形', 'Strict order required')}</p>

          <p className="mt-3 text-sm">
            {rw.allowedBases.map((base, bIdx) => (
              <React.Fragment key={bIdx}>
                {bIdx > 0 && t('、', ', ')}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onNavigateToBase?.(base); }}
                  title={isEn ? `Click to view [${rw.allowedBasesEn?.[bIdx] ?? base}] Runeword Base Guide` : `點擊查看【${base}】頂級符文底材指南`}
                  className="whitespace-nowrap underline underline-offset-4 decoration-sanctuary-600 hover:text-amber-200"
                >
                  {isEn && rw.allowedBasesEn?.[bIdx] ? rw.allowedBasesEn[bIdx] : base}
                </button>
              </React.Fragment>
            ))}
            {t(`・${rw.sockets} 孔`, ` · ${rw.sockets} sockets`)}
            <br />
            {t('需求等級：', 'Required level: ')}{rw.requiredLevel}
          </p>
        </div>

        <ul className="mt-3.5 pt-3.5 border-t border-sanctuary-600 text-center text-base text-d2-magic">
          {(isEn ? rw.attributesEn ?? rw.attributes : rw.attributes).map((attr, idx) => (
            <li key={idx} className={/^【.+】$/.test(attr) ? 'text-d2-gold font-bold pt-1.5 first:pt-0' : undefined}><ItemRoll text={attr} isEn={isEn} /></li>
          ))}
        </ul>

        {patch34 && <div className="mt-4"><PatchChangeNote entry={patch34} onOpenPatches={onNavigatePatches} /></div>}
        {rw.description && (
          <p className="mt-4 text-sm text-sanctuary-200">
            {isEn && rw.id === 'hustle' ? 'Added in patch 2.6. The weapon grants Fanaticism and casts Burst of Speed on striking, making it useful for prebuffing or early progression. The armor provides high movement speed, attack speed, and hit recovery.' : rw.description}
          </p>
        )}
        {rw.recommendedBases && (
          <p className="mt-3 text-sm"><span className="text-sanctuary-400">{t('推薦底材：', 'Recommended bases: ')}</span>{isEn && rw.id === 'hustle' ? 'Phase Blade / Archon Plate / Dusk Shroud' : rw.recommendedBases}</p>
        )}
        {rw.tags.length > 0 && (
          <p className="mt-2 text-xs text-sanctuary-400">
            {rw.tags.map((tag) => `#${isEn ? ({ '攻速': 'IAS', '靈氣': 'Aura', '跑步速度': 'FRW', '打擊恢復': 'FHR' } as Record<string, string>)[tag] ?? tag : tag}`).join('　')}
          </p>
        )}
      </div>
    );
  };

  const detailRw = useMemo(
    () => (initialItemId ? RUNEWORDS_DATA.find((x) => x.id === initialItemId) ?? null : null),
    [initialItemId],
  );
  const detailCrumbs = useMemo(() => {
    if (!detailRw) return [];
    const g = groupsOf(detailRw)[0];
    return crumbsOf(isEn ? 'All Runewords' : '全部符文之語', baseTree, g ? `${g.id}/${detailRw.sockets}` : 'all', isEn);
  }, [detailRw, baseTree, isEn]);

  const handleBackToList = (targetNode?: string) => {
    setSearchQuery('');
    setSel(targetNode ?? 'all');
    onOpenItem?.(undefined);
  };

  // 四大終極信仰神裝名人堂與四大平民拓荒神器展廳。手機上排在清單後面，讓清單早點出現
  const phone = !useWide('(min-width: 640px)');
  const showcase = (
    <RunewordShowcase
      key="showcase"
      onSelectRuneword={(rwId, sockets) => {
        const targetRw = RUNEWORDS_DATA.find((r) => r.id === rwId);
        if (!targetRw) return;
        resetFilters();
        const g = groupsOf(targetRw)[0];
        setPicked(targetRw.id);
        dir.jump(`rw-${targetRw.id}`, `${g?.id ?? 'melee'}/${sockets}`, go);
      }}
      onNavigateToRune={onNavigateToRune}
      onNavigateToBase={onNavigateToBase}
    />
  );

  return (
    <div className="d2-page">
      {detailRw && (
        <section aria-label={isEn ? detailRw.nameEn : `${detailRw.name} ${detailRw.nameEn}`} className="space-y-4 border-b border-sanctuary-600 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav aria-label={isEn ? 'Breadcrumb' : '麵包屑導覽'} className="flex flex-wrap items-center gap-1.5 text-xs text-sanctuary-400">
              {/* 根層「全部符文之語」就是 /runewords/ 的預設畫面，可用真連結；底材、孔數等分類節點沒有自己的網址，用按鈕切換下方清單 */}
              {detailCrumbs.map((c, idx) => (
                <React.Fragment key={c.id}>
                  {idx > 0 && <span aria-hidden="true">›</span>}
                  {c.id === 'all' ? (
                    <a
                      href={pathForTab('runewords')}
                      onClick={(e) => {
                        if (!isPlainLeftClick(e)) return;
                        e.preventDefault();
                        handleBackToList('all');
                      }}
                      className="whitespace-nowrap hover:text-d2-rune hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d2-gold"
                    >
                      {c.label}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleBackToList(c.id)}
                      className="whitespace-nowrap hover:text-d2-rune hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d2-gold"
                    >
                      {c.label}
                    </button>
                  )}
                </React.Fragment>
              ))}
              <span aria-hidden="true">›</span>
              <span aria-current="page" className="whitespace-nowrap text-sanctuary-200 font-semibold">
                {isEn ? detailRw.nameEn : detailRw.name}
              </span>
            </nav>

            <a
              href={pathForTab('runewords')}
              onClick={(e) => {
                if (!isPlainLeftClick(e)) return;
                e.preventDefault();
                handleBackToList('all');
              }}
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sanctuary-950 border border-sanctuary-700 hover:border-d2-rune text-xs text-sanctuary-200 hover:text-d2-rune transition-colors"
            >
              ← {t('回到清單', 'Back to list')}
            </a>
          </div>

          <h1 className="font-diablo text-[1.625rem] sm:text-[2.125rem] font-bold leading-tight text-d2-unique flex flex-wrap items-baseline gap-x-3">
            {isEn ? (
              detailRw.nameEn
            ) : (
              <>
                {/* 中文名不在字中間斷；英文名較長，維持在空白處換行，避免 390px 溢出 */}
                <span className="whitespace-nowrap">{detailRw.name}</span>
                <span className="min-w-0">{detailRw.nameEn}</span>
              </>
            )}
          </h1>

          <FactGrid
            accent="text-d2-rune/80"
            rows={[
              { label: t('需求等級', 'Required Level'), value: String(detailRw.requiredLevel) },
              { label: t('孔數', 'Sockets'), value: String(detailRw.sockets) },
              { label: t('可用底材', 'Allowed bases'), value: (isEn ? detailRw.allowedBasesEn ?? detailRw.allowedBases : detailRw.allowedBases).join(isEn ? ' / ' : '、') },
              {
                label: t('符文順序', 'Rune order'),
                value: detailRw.runeNumbers.map((num, index) => {
                  const rune = RUNE_BY_NUMBER.get(num);
                  const en = rune?.nameEn ?? detailRw.runes[index];
                  const zh = rune?.name ?? detailRw.runes[index];
                  return isEn ? en : `${zh} (${en})`;
                }).join(' → '),
              },
            ]}
          />

          <div className="grid gap-6 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] items-start">
          {runewordCard(detailRw, 'h2')}

          <div className="space-y-4">
            {(() => {
              const seen = new Set<number>();
              return detailRw.runeNumbers.map((num, index) => {
                if (seen.has(num)) return null;
                seen.add(num);
                const rune = RUNE_BY_NUMBER.get(num);
                const en = rune?.nameEn ?? detailRw.runes[index];
                const zh = rune?.name ?? detailRw.runes[index];
                const others = RUNEWORDS_DATA.filter((other) => other.id !== detailRw.id && other.runeNumbers.includes(num));
                return (
                  <RelatedLinks
                    key={num}
                    title={t(`也使用${zh}（${en}）的符文之語`, `Other runewords using ${en}`)}
                    links={others.map((other) => ({
                      key: `${num}-${other.id}`,
                      href: pathForTab('runewords', other.id),
                      label: isEn ? other.nameEn : `${other.name} (${other.nameEn})`,
                      tone: 'text-d2-rune',
                      onClick: (event) => {
                        if (!onOpenItem || !isPlainLeftClick(event)) return;
                        event.preventDefault();
                        onOpenItem(other.id);
                      },
                    }))}
                  />
                );
              });
            })()}
          </div>
          </div>
        </section>
      )}

      <PageHeader
        headingTag={detailRw ? 'h2' : 'h1'}
        title={t('符文之語全能檢索手冊', 'Runewords Complete Codex')}
        desc={t('包含全經典、天梯限定及最新《術士軍臨》DLC 符文之語，支援按底材孔數與關鍵屬性即時交叉篩選。依「底材類型 → 孔數」分層，每層內依需求等級排序。', 'Complete database of Classic, Ladder-only, and Reign of the Warlock DLC runewords with multi-dimensional filtering by sockets, bases, and affixes.')}
        right={
          <div className="text-sm text-sanctuary-400">
            {isEn ? (
              <>Recorded <span className="text-d2-unique font-bold">{RUNEWORDS_DATA.length}</span> • Matched <span className="text-d2-set font-bold">{filteredRunewords.length}</span></>
            ) : (
              <>已收錄 <span className="text-d2-unique font-bold">{RUNEWORDS_DATA.length}</span> 組 • 篩選符合 <span className="text-d2-set font-bold">{filteredRunewords.length}</span> 組</>
            )}
          </div>
        }
      />

      <DataVersionNote />

      {!phone && showcase}

      <OwnedRunes open={ownedOpen} onToggle={() => { setOwnedOpen(!ownedOpen); setSel('all'); }} owned={owned} onChange={changeOwned} mode={ownedMode} onMode={setOwnedMode} counts={ownedCounts} />

      <div className="d2-bar lg:sticky lg:top-14 z-30">
        <div className="relative basis-40 sm:basis-44 grow sm:max-w-sm">
          <Search aria-hidden="true" className="w-4 h-4 text-d2-gold absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label={t('搜尋符文之語', 'Search Runewords')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('搜尋名稱、符文或屬性', 'Search name, rune or stat')}
            className="d2-field w-full pl-9 pr-11"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label={t('清除搜尋', 'Clear search')}
              onClick={() => setSearchQuery('')}
              className="absolute right-0 top-1/2 -translate-y-1/2 min-w-11 min-h-11 flex items-center justify-center text-sanctuary-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <MoreFilters active={[selectedSockets, selectedBase, selectedTag].filter((v) => v !== 'all').length + [onlyLadder, onlyDLC, onlyS16].filter(Boolean).length}>
        <div className="d2-seg" role="group" aria-label={t('孔數', 'Sockets')}>
          {(['all', 2, 3, 4, 5, 6] as const).map((n) => (
            <button key={n} type="button" aria-pressed={selectedSockets === n} onClick={() => setSelectedSockets(n)} className="!px-3">
              {n === 'all' ? t('全部孔數', 'All sockets') : n}
            </button>
          ))}
        </div>
        <select aria-label={t('底材類別', 'Bases')} value={selectedBase} onChange={(e) => setSelectedBase(e.target.value)} className="d2-field">
              <option value="all">{isEn ? 'All Bases' : '全部底材'}</option>
              {allBases.map((b) => (
                <option key={b} value={b}>{isEn ? (BASE_ZH_TO_EN[b] ?? b) : b}</option>
              ))}
        </select>
        <select aria-label={t('核心詞綴', 'Key Affixes')} value={selectedTag} onChange={(e) => setSelectedTag(e.target.value)} className="d2-field">
              <option value="all">{isEn ? 'All Tags' : '全部標籤'}</option>
              {allTags.map((t) => (
                <option key={t} value={t}>{isEn ? (TAG_ZH_TO_EN[t] ?? t) : t}</option>
              ))}
        </select>
        <label className="d2-check">
          <input type="checkbox" checked={onlyLadder} onChange={(e) => setOnlyLadder(e.target.checked)} />
          {t('天梯限定', 'Ladder only')}
        </label>
        <label className="d2-check">
          <input type="checkbox" checked={onlyDLC} onChange={(e) => setOnlyDLC(e.target.checked)} />
          {t('術士軍臨', 'Reign of the Warlock')}
        </label>
        <label className="d2-check">
          <input
            type="checkbox"
            checked={onlyS16}
            onChange={(e) => {
              setOnlyS16(e.target.checked);
              if (e.target.checked) setSel('all');
            }}
          />
          {t('S16 改動', 'S16 changes')}
        </label>
        <button type="button" onClick={resetFilters} className="min-h-11 px-1 text-sm text-d2-gold underline underline-offset-4 decoration-sanctuary-600 hover:text-amber-200">{t('清除篩選', 'Reset')}</button>
        </MoreFilters>
      </div>

      <TreeIndex title={t('底材索引', 'Base Index')} rootLabel={t('全部符文之語', 'All Runewords')} rootCount={root.count} nodes={tree} activeId={node.id} onSelect={go} tone="rune" initialOpen="none">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Crumbs crumbs={crumbs} onSelect={go} tone="rune" />
            {here.length > 0 && <ViewToggle dir={dirMode} onChange={dir.setView} />}
          </div>

          {tiles.length > 0 && (
            <CategoryTiles
              tiles={tiles}
              activeId={null}
              onSelect={go}
              iconSize="sm"
              className={tiles.length <= 5 ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-4 xl:grid-cols-8'}
            />
          )}

          {here.length === 0 ? (
            <div className="p-12 text-center text-sanctuary-400 bg-sanctuary-900/40 border border-sanctuary-750 space-y-3">
              <div>
                {root.count > 0 && node.id !== 'all'
                  ? (isEn ? `No runewords matching in "${node.en || node.label}", ${root.count} match in other categories.` : `「${node.label}」底下沒有符合目前條件的符文之語，其他分類共 ${root.count} 組符合，請看分類索引的數量。`)
                  : (isEn ? 'No runewords found matching current criteria.' : '查無符合目前條件的符文之語，請嘗試放寬篩選條件。')}
              </div>
              {root.count > 0 && node.id !== 'all' && (
                <button type="button" onClick={() => go('all')} className="px-4 py-2 rounded-lg bg-sanctuary-800 border border-sanctuary-700 text-sm text-sanctuary-100 hover:border-d2-unique">
                  {isEn ? 'Back to "All Runewords"' : '回到「全部符文之語」'}
                </button>
              )}
            </div>
          ) : (
            <ListDetail wide={wide && dirMode} label={t('符文之語詳情', 'Runeword details')} detail={pickedRw && runewordCard(pickedRw)}>
            {sections.map(({ n, rows: allRows }) => {
              const take = Math.min(allRows.length, left);
              if (take <= 0) return null;
              left -= take; shownN += take;
              const rows = allRows.slice(0, take);
              return (
              <section key={n} id={`sec-${selGroupId || 'all'}-${n}`} className="mb-7 scroll-mt-40">
                <SectionHead
                  title={isEn ? `${n} Sockets` : `${n} 孔`}
                  sub={selGroup ? (isEn ? selGroup.labelEn : selGroup.label) : undefined}
                  count={allRows.length}
                  shown={rows.length < allRows.length ? rows.length : undefined}
                  tone="rune"
                  onOpen={selGroup && !isLeaf ? () => go(`${selGroup.id}/${n}`) : undefined}
                  openLabel={isEn ? `Enter "${selGroup?.labelEn ?? selGroup?.label ?? ''} ${n} Sockets"` : `進入「${selGroup?.label ?? ''} ${n} 孔」`}
                />
                {dirMode ? (
                  <div>{rows.map(rwRow)}</div>
                ) : (
                  <div className="mt-4 grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">{rows.map((rw) => runewordCard(rw))}</div>
                )}
              </section>
              );
            })}
            {!dirMode && shownN < here.length && (
              <MoreButton
                onClick={budget.more}
                label={isEn ? `Show more (${shownN} / ${here.length} shown)` : `顯示更多（已顯示 ${shownN} / ${here.length} 組）`}
              />
            )}
            </ListDetail>
          )}
        </div>
      </TreeIndex>

      {phone && showcase}
    </div>
  );
};
