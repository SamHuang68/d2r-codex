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
import { GameIcon } from '../common/GameIcons';
import { TreeIndex, Crumbs, SectionHead, DirChip, ViewToggle, MoreButton, crumbsOf, useDirectory, useDetailBudget } from '../common/TreeIndex';
import { TaxDef, TreeNode, buildTree, recount, findNode } from '../../utils/equipTaxonomy';
import { Search, Sparkles, Filter, X, ArrowRight } from 'lucide-react';
import { RunewordShowcase } from './RunewordShowcase';
import { useLanguage } from '../../context/LanguageContext';
import { pathForTab } from '../../utils/routes';
import { isPlainLeftClick } from '../layout/navConfig';
import { PATCH_34_ENTRIES_BY_NAME } from '../../data/patchNotes';
import { PatchChangeNote } from '../common/PatchChangeNote';
import { FactGrid, RelatedLinks } from './DetailAside';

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

// 以可鑲嵌底材分組：看符文之語實際涵蓋的物品類型（baseTypes，含上位類別），不比對底材的顯示文字。
// 「近戰武器」「武器」這類上位類別的符文之語（怨恨、狂怒、劇毒…）會涵蓋所有近戰底材，同一組符文之語可能出現在多個分組。
const GROUPS: { id: string; label: string; labelEn: string; types: string[]; rep: string }[] = [
  { id: 'armor', label: '護甲', labelEn: 'Body Armor', types: ['tors'], rep: 'Archon Plate' },
  { id: 'helm', label: '頭盔', labelEn: 'Helms', types: ['helm'], rep: 'Shako' },
  { id: 'shield', label: '盾牌', labelEn: 'Shields', types: ['shld'], rep: 'Monarch' },
  { id: 'melee', label: '近戰武器', labelEn: 'Melee Weapons', types: ['swor', 'axe', 'mace', 'club', 'hamm', 'scep'], rep: 'Phase Blade' },
  { id: 'bow', label: '弓或弩', labelEn: 'Missile Weapons', types: ['bow', 'xbow'], rep: 'Hydra Bow' },
  { id: 'staff', label: '法杖・魔杖', labelEn: 'Staves & Wands', types: ['staf', 'wand'], rep: 'Archon Staff' },
  { id: 'polearm', label: '長柄・長矛', labelEn: 'Polearms & Spears', types: ['pole', 'spea'], rep: 'Thresher' },
  { id: 'claw', label: '爪・匕首', labelEn: 'Claws & Daggers', types: ['h2h', 'knif'], rep: 'Runic Talons' },
];
const SOCKETS = [2, 3, 4, 5, 6];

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

// 分類樹：底材類型 → 孔數（孔數越多越晚期；同孔數依需求等級排序）
const TREE_DEFS: TaxDef[] = GROUPS.map((g) => ({
  id: g.id,
  label: g.label,
  en: g.labelEn,
  children: SOCKETS.map((n) => ({ id: `${g.id}/${n}`, label: `${n} 孔`, en: `${n} Sockets` })),
}));
const groupsOf = (rw: RW) => GROUPS.filter((g) => g.types.some((t) => rw.baseTypes.includes(t)));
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
  const filteredRunewords = useMemo(() => {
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

  const dir = useDirectory(sel, `${searchQuery}|${selectedSockets}|${selectedBase}|${selectedTag}|${onlyLadder}|${onlyDLC}|${onlyS16}`);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedSockets('all');
    setSelectedBase('all');
    setSelectedTag('all');
    setOnlyLadder(false);
    setOnlyDLC(false);
    setOnlyS16(false);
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
  const dirMode = dir.isDir(isLeaf, here.length);
  // 詳細模式分批畫卡（每批 48 張），換節點或篩選就回到第一批
  const budget = useDetailBudget(`${sel}|${searchQuery}|${selectedSockets}|${selectedBase}|${selectedTag}|${onlyLadder}|${onlyDLC}|${dirMode}`);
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

  const rwChip = (rw: RW) => {
    const g = selGroup ?? groupsOf(rw)[0];
    return (
      <DirChip
        key={rw.id}
        tone="rune"
        icon={<ItemIcon {...repFor(rw)} rarity="runeword" size="sm" showBorder={false} imageUrl={rw.imageUrl || repFor(rw).imageUrl} />}
        title={isEn ? rw.nameEn : rw.name}
        sub={`Lv${rw.requiredLevel} · ${rw.runes.join(' ')}`}
        hint={isEn ? `${rw.nameEn} | ${rw.sockets} Sockets | ${isEn && rw.allowedBasesEn ? rw.allowedBasesEn.join(', ') : rw.allowedBases.join('、')}` : `${rw.name}（${rw.nameEn}）｜${rw.sockets} 孔｜${rw.allowedBases.join('、')}`}
        onClick={() => dir.jump(`rw-${rw.id}`, `${g?.id ?? 'melee'}/${rw.sockets}`, go)}
      />
    );
  };

  const runewordCard = (rw: RW) => {
    const patch34 = PATCH_34_ENTRIES_BY_NAME[rw.nameEn];
    return (
      <div
        key={rw.id}
        id={`rw-${rw.id}`}
        className={`bg-sanctuary-950 border border-sanctuary-800 hover:border-d2-unique/50 rounded-xl p-5 shadow-lg transition-all duration-200 flex flex-col justify-between group scroll-mt-20 ${dir.flash === `rw-${rw.id}` ? 'ring-2 ring-d2-unique' : ''} ${patch34 ? 'xl:col-span-2' : ''}`}
      >
        <div>
          {/* Header: Title & Runes Badges */}
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-sanctuary-850">
            <div className="flex items-start gap-3 min-w-0">
              <ItemIcon
                {...repFor(rw)}
                rarity="runeword"
                size="lg"
                imageUrl={rw.imageUrl || repFor(rw).imageUrl}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-x-2 gap-y-0.5 flex-wrap">
                  <h3 className="font-diablo text-lg font-bold text-d2-unique group-hover:text-amber-300 transition-colors break-normal">
                    <a
                      href={pathForTab('runewords', rw.id)}
                      onClick={(e) => { if (!onOpenItem || !isPlainLeftClick(e)) return; e.preventDefault(); onOpenItem(rw.id); }}
                      className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d2-gold rounded"
                    >
                      {isEn && rw.nameEn ? rw.nameEn : rw.name}
                    </a>
                  </h3>
                  {!isEn && rw.nameEn && (
                    <span className="text-xs text-sanctuary-400 font-mono italic whitespace-nowrap">
                      {rw.nameEn}
                    </span>
                  )}
                </div>
                {/* 短數值列：等級／孔數為不可拆單位，每個底材名稱 nowrap，只在底材之間換行 */}
                <div className="text-xs text-sanctuary-300 mt-1 flex items-center gap-1.5 flex-wrap">
                  <span className="whitespace-nowrap">{isEn ? 'Req Level:' : '需求等級:'} <strong className="text-sanctuary-100">{rw.requiredLevel}</strong> • {rw.sockets} {isEn ? 'Sockets' : '孔'}</span>
                  <span>(</span>
                  {rw.allowedBases.map((base, bIdx) => (
                    <React.Fragment key={bIdx}>
                      {bIdx > 0 && <span className="text-sanctuary-500">/</span>}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigateToBase?.(base);
                        }}
                        className="text-sanctuary-300 hover:text-d2-socket hover:underline cursor-pointer transition-colors whitespace-nowrap"
                        title={isEn ? `Click to view [${rw.allowedBasesEn?.[bIdx] ?? base}] Runeword Base Guide` : `點擊查看【${base}】頂級符文底材指南`}
                      >
                        {isEn && rw.allowedBasesEn?.[bIdx] ? rw.allowedBasesEn[bIdx] : base}
                      </button>
                    </React.Fragment>
                  ))}
                  <span>)</span>
                </div>
              </div>
            </div>

            {/* Badges */}
            <div className="flex flex-col items-end gap-1 shrink-0">
              {patch34 && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-purple-900/60 text-purple-200 border border-purple-500/40 font-semibold font-mono whitespace-nowrap">
                  {isEn ? 'S16 Preview' : 'S16 改動預覽'}
                </span>
              )}
              {rw.isNewDLC && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-d2-fire/20 text-d2-fire border border-d2-fire/40 font-bold font-mono whitespace-nowrap">
                  RotW DLC
                </span>
              )}
              {rw.ladderOnly && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-d2-unique/20 text-d2-unique border border-d2-unique/40 font-medium whitespace-nowrap">
                  {isEn ? 'Ladder Only' : '天梯限定'}
                </span>
              )}
            </div>
          </div>

                {/* Rune Inscription Sockets Sequence */}
                <div className="my-3 p-3 rounded-xl bg-sanctuary-950/90 border border-sanctuary-800 shadow-inner">
                  {/* 兩段提示各自 nowrap；放不下時右側提示整段換到下一行 */}
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-sanctuary-400 font-mono mb-2">
                    <span className="flex items-center gap-1.5 font-bold text-d2-rune whitespace-nowrap">
                      <Sparkles className="w-3.5 h-3.5 text-d2-rune shrink-0" />
                      {isEn ? 'Socket Inscription Order:' : '符文鑲嵌槽位先後順序：'}
                    </span>
                    <span className="text-[10px] text-amber-500/80 font-mono whitespace-nowrap">
                      {isEn ? '⚠ Strict Order Required' : '⚠ 必須依序鑲嵌・順序錯誤無法成形'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {rw.runes.map((r, i) => {
                      const runeNum = rw.runeNumbers[i];
                      const authRune = RUNE_BY_NUMBER.get(runeNum);
                      const runeZh = authRune?.name ?? r;
                      const runeEn = authRune?.nameEn ?? r;
                      return (
                      <React.Fragment key={i}>
                        {i > 0 && (
                          <ArrowRight aria-hidden="true" className="w-3.5 h-3.5 text-d2-rune/60 shrink-0" />
                        )}
                        <button
                          key={i}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateToRune?.(runeNum);
                          }}
                          className="group/rune flex flex-col items-center gap-1 px-2.5 pt-1.5 pb-2 rounded-lg bg-sanctuary-900/90 hover:bg-d2-rune/20 border border-sanctuary-750 hover:border-d2-rune transition-all hover:scale-105 cursor-pointer min-w-[66px] shadow-sm"
                          title={isEn ? `Click to view Rune #${runeNum} details & recipes` : `點擊跳轉查看 ${runeNum}號 符文詳細屬性與方塊合成`}
                        >
                          <span className="text-[9px] font-mono text-sanctuary-500 leading-none group-hover/rune:text-amber-300">
                            #{i + 1}
                          </span>
                          <ItemIcon runeNumber={runeNum} name={runeZh} nameEn={runeEn} size="sm" showBorder={false} />
                          <span className="text-[11px] font-mono font-bold text-d2-rune group-hover/rune:text-white leading-none mt-0.5 whitespace-nowrap">
                            {runeNum}# {isEn ? runeEn : `${runeZh} (${runeEn})`}
                          </span>
                        </button>
                      </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                {/* Description / Playstyle */}
                {rw.description && (
                  <p className="text-xs text-sanctuary-300 italic bg-sanctuary-900/60 p-2.5 rounded-lg border border-sanctuary-850 mb-3">
                    {isEn && rw.id === 'hustle' ? 'Added in patch 2.6. The weapon grants Fanaticism and casts Burst of Speed on striking, making it useful for prebuffing or early progression. The armor provides high movement speed, attack speed, and hit recovery.' : rw.description}
                  </p>
                )}

                {/* Attributes List & S16 Note */}
                <div className={patch34 ? "grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 items-start" : "space-y-1 text-xs text-d2-magic font-sans pt-1"}>
                  <div className="space-y-1 text-xs text-d2-magic font-sans min-w-0">
                    {(isEn ? rw.attributesEn ?? rw.attributes : rw.attributes).map((attr, idx) => {
                      const isSection = /^【.+】$/.test(attr);
                      if (isSection) {
                        return (
                          <div key={idx} className="text-amber-400 font-bold font-diablo text-xs pt-2 pb-0.5 border-b border-sanctuary-850/60 first:pt-0">
                            {attr}
                          </div>
                        );
                      }
                      return (
                        <div key={idx} className="leading-relaxed pl-1">
                          • {attr}
                        </div>
                      );
                    })}
                  </div>

                  {/* S16 改動預覽附註（置於原物品說明右側） */}
                  {patch34 && (
                    <div className="min-w-0">
                      <PatchChangeNote entry={patch34} onOpenPatches={onNavigatePatches} />
                    </div>
                  )}
                </div>
              </div>

              {/* Recommended Bases & Tags Footer */}
              <div className="mt-4 pt-3 border-t border-sanctuary-850/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-sanctuary-400">
                {rw.recommendedBases ? (
                  <div
                    className="truncate min-w-0"
                    title={`${isEn ? 'Recommended Bases: ' : '推薦底材：'}${isEn && rw.id === 'hustle' ? 'Phase Blade / Archon Plate / Dusk Shroud' : rw.recommendedBases}`}
                  >
                    <strong className="text-sanctuary-300">{isEn ? 'Recommended Bases: ' : '推薦底材：'}</strong>
                    <span className="text-d2-white font-medium">{isEn && rw.id === 'hustle' ? 'Phase Blade / Archon Plate / Dusk Shroud' : rw.recommendedBases}</span>
                  </div>
                ) : <div />}
                <div className="flex items-center gap-1 flex-wrap shrink-0">
                  {rw.tags.map((t, i) => (
                    <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-sanctuary-900 text-sanctuary-400 border border-sanctuary-800 whitespace-nowrap">
                      #{isEn ? ({ '攻速': 'IAS', '靈氣': 'Aura', '跑步速度': 'FRW', '打擊恢復': 'FHR' } as Record<string, string>)[t] ?? t : t}
                    </span>
                  ))}
                </div>
              </div>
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

  return (
    <div className="py-8 max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8">
      <DataVersionNote />
      {detailRw && (
        <section aria-label={isEn ? detailRw.nameEn : `${detailRw.name} ${detailRw.nameEn}`} className="mb-8 rounded-2xl border border-d2-rune/40 bg-sanctuary-900/70 p-4 sm:p-6 shadow-2xl space-y-4">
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

          <h1 className="font-diablo text-2xl sm:text-3xl font-bold text-d2-unique flex flex-wrap items-baseline gap-x-3">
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

          {runewordCard(detailRw)}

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
        </section>
      )}

      <PageHeader
        headingTag={detailRw ? 'h2' : 'h1'}
        icon={<GameIcon name="rune" className="w-7 h-7" />}
        title={t('符文之語全能檢索手冊', 'Runewords Complete Codex')}
        desc={t('包含全經典、天梯限定及最新《術士軍臨》DLC 符文之語，支援按底材孔數與關鍵屬性即時交叉篩選。依「底材類型 → 孔數」分層，每層內依需求等級排序。', 'Complete database of Classic, Ladder-only, and Reign of the Warlock DLC runewords with multi-dimensional filtering by sockets, bases, and affixes.')}
        right={
          <div className="text-xs text-sanctuary-400 font-mono self-start max-w-full px-3 py-1.5 rounded-lg bg-sanctuary-900 border border-sanctuary-800">
            {isEn ? (
              <>Recorded <span className="text-d2-unique font-bold">{RUNEWORDS_DATA.length}</span> • Matched <span className="text-d2-set font-bold">{filteredRunewords.length}</span></>
            ) : (
              <>已收錄 <span className="text-d2-unique font-bold">{RUNEWORDS_DATA.length}</span> 組 • 篩選符合 <span className="text-d2-set font-bold">{filteredRunewords.length}</span> 組</>
            )}
          </div>
        }
      />

      {/* 四大終極信仰神裝名人堂 & 四大平民拓荒神器展廳 */}
      <RunewordShowcase
        onSelectRuneword={(rwId, sockets) => {
          const targetRw = RUNEWORDS_DATA.find((r) => r.id === rwId);
          if (!targetRw) return;
          resetFilters();
          const g = groupsOf(targetRw)[0];
          dir.jump(`rw-${targetRw.id}`, `${g?.id ?? 'melee'}/${sockets}`, go);
        }}
        onNavigateToRune={onNavigateToRune}
        onNavigateToBase={onNavigateToBase}
      />

      <div className="sticky top-14 z-30 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-2 mb-3 bg-sanctuary-950/95 backdrop-blur-md border-b border-sanctuary-800/70">
        <div className="relative">
          <Search aria-hidden="true" className="w-4 h-4 text-sanctuary-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label={t('搜尋符文之語', 'Search Runewords')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('快速搜尋符文之語 (例如：謎團、精神、悔恨、Jah、FCR、Teleport...)', 'Search Runewords (e.g. Enigma, Spirit, Grief, Jah, FCR, Teleport...)')}
            className="w-full min-h-11 bg-sanctuary-950 border border-sanctuary-750 rounded-lg pl-10 pr-12 py-2 text-sm text-sanctuary-100 placeholder-sanctuary-500 focus:outline-none focus:border-d2-unique/60 focus-visible:ring-2 focus-visible:ring-d2-gold"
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
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-xl bg-sanctuary-900/90 border border-sanctuary-800 shadow-xl space-y-4 mb-8">
        {/* Filter Selectors */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 text-xs">
          {/* Socket Filter */}
          <div>
            <label className="block text-sanctuary-400 mb-1 font-medium">{t('孔數 (Sockets)', 'Sockets')}</label>
            <select
              aria-label={t('孔數 (Sockets)', 'Sockets')}
              value={selectedSockets}
              onChange={(e) => setSelectedSockets(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              className="w-full min-h-11 bg-sanctuary-950 border border-sanctuary-750 rounded px-2.5 py-1.5 text-sanctuary-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-d2-gold"
            >
              <option value="all">{isEn ? 'All Sockets' : '全部孔數'}</option>
              <option value="2">2 {isEn ? 'Sockets' : '孔'}</option>
              <option value="3">3 {isEn ? 'Sockets' : '孔'}</option>
              <option value="4">4 {isEn ? 'Sockets' : '孔'}</option>
              <option value="5">5 {isEn ? 'Sockets' : '孔'}</option>
              <option value="6">6 {isEn ? 'Sockets' : '孔'}</option>
            </select>
          </div>

          {/* Base Type Filter */}
          <div>
            <label className="block text-sanctuary-400 mb-1 font-medium">{t('底材類別 (Bases)', 'Bases')}</label>
            <select
              aria-label={t('底材類別 (Bases)', 'Bases')}
              value={selectedBase}
              onChange={(e) => setSelectedBase(e.target.value)}
              className="w-full min-h-11 bg-sanctuary-950 border border-sanctuary-750 rounded px-2.5 py-1.5 text-sanctuary-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-d2-gold"
            >
              <option value="all">{isEn ? 'All Bases' : '全部底材'}</option>
              {allBases.map((b) => (
                <option key={b} value={b}>{isEn ? (BASE_ZH_TO_EN[b] ?? b) : b}</option>
              ))}
            </select>
          </div>

          {/* Tag Filter */}
          <div>
            <label className="block text-sanctuary-400 mb-1 font-medium">{t('核心詞綴 (Tags)', 'Key Affixes')}</label>
            <select
              aria-label={t('核心詞綴 (Tags)', 'Key Affixes')}
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="w-full min-h-11 bg-sanctuary-950 border border-sanctuary-750 rounded px-2.5 py-1.5 text-sanctuary-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-d2-gold"
            >
              <option value="all">{isEn ? 'All Tags' : '全部標籤'}</option>
              {allTags.map((t) => (
                <option key={t} value={t}>{isEn ? (TAG_ZH_TO_EN[t] ?? t) : t}</option>
              ))}
            </select>
          </div>

          {/* Ladder toggle */}
          <div className="flex items-end pb-1.5">
            <label className="flex items-center gap-2 cursor-pointer select-none text-sanctuary-300 min-h-11">
              <input
                type="checkbox"
                aria-label={isEn ? 'Ladder Only' : '只看天梯限定 (Ladder)'}
                checked={onlyLadder}
                onChange={(e) => setOnlyLadder(e.target.checked)}
                className="w-5 h-5 rounded bg-sanctuary-950 border-sanctuary-700 text-d2-unique focus:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-d2-gold"
              />
              <span>{isEn ? 'Ladder Only' : '天梯限定 (Ladder)'}</span>
            </label>
          </div>

          {/* DLC RotW toggle */}
          <div className="flex items-end pb-1.5">
            <label className="flex items-center gap-2 cursor-pointer select-none text-d2-fire min-h-11">
              <input
                type="checkbox"
                aria-label={isEn ? 'Reign of the Warlock (RotW)' : '只看術士軍臨 (RotW)'}
                checked={onlyDLC}
                onChange={(e) => setOnlyDLC(e.target.checked)}
                className="w-5 h-5 rounded bg-sanctuary-950 border-sanctuary-700 text-d2-fire focus:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-d2-gold"
              />
              <span>{isEn ? 'Reign of the Warlock (RotW)' : '術士軍臨 (RotW)'}</span>
            </label>
          </div>

          {/* S16 Patch 3.4 toggle */}
          <div className="flex items-end pb-1.5">
            <label className="flex items-center gap-2 cursor-pointer select-none text-purple-300 min-h-11">
              <input
                type="checkbox"
                aria-label={isEn ? 'S16 Changes' : '只看 S16 改動'}
                checked={onlyS16}
                onChange={(e) => {
                  const next = e.target.checked;
                  setOnlyS16(next);
                  if (next) setSel('all');
                }}
                className="w-5 h-5 rounded bg-sanctuary-950 border-sanctuary-700 text-purple-400 focus:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-d2-gold"
              />
              <span>{isEn ? 'S16 Changes' : '只看 S16 改動'}</span>
            </label>
          </div>

          {/* Reset Filters */}
          <div className="flex items-end">
            <button
              onClick={resetFilters}
              className="w-full min-h-11 px-3 rounded bg-sanctuary-800 hover:bg-sanctuary-750 text-sanctuary-300 text-xs flex items-center justify-center gap-1.5 border border-sanctuary-700"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{t('清除篩選', 'Reset')}</span>
            </button>
          </div>
        </div>
      </div>

      <TreeIndex title={t('底材索引', 'Base Index')} rootLabel={t('全部符文之語', 'All Runewords')} rootCount={root.count} nodes={tree} activeId={node.id} onSelect={go} tone="rune" initialOpen="none">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Crumbs crumbs={crumbs} onSelect={go} tone="rune" />
            {!isLeaf && here.length > 0 && <ViewToggle dir={dirMode} onChange={dir.setView} />}
          </div>

          {tiles.length > 0 && (
            <CategoryTiles
              tiles={tiles}
              activeId={null}
              onSelect={go}
              iconSize="lg"
              className={tiles.length <= 5 ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-8'}
            />
          )}

          {here.length === 0 ? (
            <div className="p-12 text-center text-sanctuary-400 bg-sanctuary-900/40 rounded-xl border border-sanctuary-800 space-y-3">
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
            <>
            {sections.map(({ n, rows: allRows }) => {
              const take = Math.min(allRows.length, left);
              if (take <= 0) return null;
              left -= take; shownN += take;
              const rows = allRows.slice(0, take);
              return (
              <section key={n} id={`sec-${selGroupId || 'all'}-${n}`} className="mb-9 scroll-mt-20">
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">{rows.map(rwChip)}</div>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">{rows.map(runewordCard)}</div>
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
            </>
          )}
        </div>
      </TreeIndex>
    </div>
  );
};
