import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { BASE_ITEMS_DATA, BaseItemData } from '../../data/bases';
import { BASES_NAV_EVENT, BASE_HASH_PREFIX } from '../../data/basesNav';
import { ItemIcon } from '../common/ItemIcon';
import { GameIcon } from '../common/GameIcons';
import { PageHeader } from '../common/PageHeader';
import { useLanguage } from '../../context/LanguageContext';
import { SectionHead, DirChip, MoreButton, useDetailBudget } from '../common/TreeIndex';
import {
  TierKey, TIER_LABEL, TIER_LABEL_EN, TIER_META, TIER_ORDER, TreeNode, TaxDef, EQUIP_DEFS,
  buildTree, findNode, pathTo, leavesOf, inNode, leafOfBase, resolveGameBase, tierOfBase,
} from '../../utils/equipTaxonomy';
import type { BaseItem } from '../../engine/types';
import {
  Search,
  Sparkles,
  Layers,
  CheckCircle2,
  Zap,
  HelpCircle,
  Gem
} from 'lucide-react';

import { BaseItemShowcase } from './BaseItemShowcase';

export interface BaseItemGuideProps {
  initialQuery?: string;
  onNavigateToRuneword?: (runewordName: string) => void;
}

const hasDmg = (v?: string) => !!v && v !== '-';
const isShield = (i: BaseItemData) => i.category === 'armor' && i.name.includes('盾');

// ------------------------------------------------------------
// 資訊架構：類型優先（防具／武器 → 部位 → 類型），品階是類型頁內的篩選與升級鏈對照，不是進版預設的傾倒軸。
// 分類定義沿用裝備寶典共用的 EQUIP_DEFS，底材的類型與品階都由遊戲資料表（game/bases.json）決定。
// ------------------------------------------------------------

/** 升級鏈：同一系列的一般／進階／菁英底材共用 normcode（遊戲資料的 normcode／ubercode／ultracode） */
type ChainBase = BaseItem & { normcode?: string };

interface BEntry { item: BaseItemData; rel: string; tier: TierKey; fam: string }

const B_ENTRIES: BEntry[] = BASE_ITEMS_DATA.map((item) => {
  const gb = resolveGameBase({ id: item.id, nameEn: item.nameEn, name: item.name }) as ChainBase | undefined;
  const tier = tierOfBase(gb, item.grade);
  const rel = leafOfBase(gb) ?? (isShield(item) ? 'armor/shield/shie' : item.category === 'armor' ? 'armor/body' : 'weapon/melee/swor');
  return { item, rel, tier, fam: gb?.normcode || gb?.code || item.id };
}).sort((a, b) => a.item.requiredLevel - b.item.requiredLevel || a.item.reqStr - b.item.reqStr || a.item.name.localeCompare(b.item.name, 'zh-Hant'));

const ENTRY_BY_ID = new Map(B_ENTRIES.map((e) => [e.item.id, e]));

/** 未篩選時的分類樹（只含有底材的節點），數量全部由資料計算 */
const BASE_TREE: TreeNode[] = (() => {
  const counts = new Map<string, number>();
  B_ENTRIES.forEach((e) => counts.set(e.rel, (counts.get(e.rel) ?? 0) + 1));
  return buildTree(EQUIP_DEFS, counts);
})();
const ALL_LEAVES: TreeNode[] = BASE_TREE.flatMap(leavesOf);

const TIER_COUNT_BY_REL = (() => {
  const m = new Map<string, Record<TierKey, number>>();
  B_ENTRIES.forEach((e) => {
    const c = m.get(e.rel) ?? { normal: 0, exceptional: 0, elite: 0 };
    c[e.tier] += 1;
    m.set(e.rel, c);
  });
  return m;
})();
const TIER_TOTAL: Record<TierKey, number> = { normal: 0, exceptional: 0, elite: 0 };
B_ENTRIES.forEach((e) => { TIER_TOTAL[e.tier] += 1; });

// ------------------------------------------------------------
// 網址：#base-armor-body（類型或部位，對應 EQUIP_DEFS 的相對路徑）、#base-tier-elite（依品階）、#base-{id}（單件）。
// `#bases` 是分頁 hash，不能當分類；也不用 /bases/<id>/ 路徑（ITEM_TABS 不含底材）。
// ------------------------------------------------------------
const relKey = (rel: string) => rel.replace(/\//g, '-');
const REL_BY_KEY = (() => {
  const m = new Map<string, string>();
  const walk = (defs: TaxDef[]) => defs.forEach((d) => { m.set(relKey(d.id), d.id); if (d.children) walk(d.children); });
  walk(EQUIP_DEFS);
  return m;
})();
const typeHash = (rel: string) => `${BASE_HASH_PREFIX}${relKey(rel)}`;
const tierHash = (t: TierKey) => `${BASE_HASH_PREFIX}tier-${t}`;
const itemHash = (id: string) => `${BASE_HASH_PREFIX}${id}`;

type View =
  | { kind: 'dir' }
  | { kind: 'type'; rel: string }
  | { kind: 'tier'; tier: TierKey }
  | { kind: 'item'; e: BEntry };

const parseHash = (h: string): View => {
  let s = '';
  try { s = decodeURIComponent(h.replace(/^#/, '')); } catch { return { kind: 'dir' }; }
  if (!s.startsWith(BASE_HASH_PREFIX)) return { kind: 'dir' };
  const k = s.slice(BASE_HASH_PREFIX.length);
  const rel = REL_BY_KEY.get(k);
  if (rel && findNode(BASE_TREE, rel)) return { kind: 'type', rel };
  if (k.startsWith('tier-')) {
    const t = k.slice(5) as TierKey;
    if (TIER_ORDER.includes(t)) return { kind: 'tier', tier: t };
  }
  const e = ENTRY_BY_ID.get(k);
  if (e) return { kind: 'item', e };
  return { kind: 'dir' };
};

/** 分類磚的代表底材（以相對路徑查；該分類沒有這件時改用分類內最高需求等級、有圖的那件） */
const REP_BASE_REL: Record<string, string> = {
  'armor/body': 'Archon Plate', 'armor/head/helm': 'Shako', 'armor/shield/shie': 'Monarch',
  'weapon/melee/swor': 'Phase Blade', 'weapon/polearm/pole': 'Thresher', 'weapon/ranged/bow': 'Hydra Bow',
  'weapon/caster/staf': 'Archon Staff', 'weapon/class/h2h': 'Runic Talons',
};
const repOf = (rel: string): BaseItemData | undefined => {
  const pool = B_ENTRIES.filter((e) => inNode(e.rel, rel));
  const want = REP_BASE_REL[rel];
  return ((want && pool.find((e) => e.item.nameEn === want && e.item.imageUrl)) ||
    [...pool].filter((e) => e.item.imageUrl).sort((a, b) => b.item.requiredLevel - a.item.requiredLevel)[0] || pool[0])?.item;
};

/** 英文標籤與上層同名時改用較明確的說法（防具底下的「盔甲」英文也叫 Armor） */
const EN_LABEL: Record<string, string> = { 'armor/body': 'Body Armor' };

/**
 * 進版分組：有子節點的部位（頭部、盾牌、近戰武器…）各自一組；直接掛在防具底下的單一類型（盔甲、手套、靴子、腰帶）
 * 併成一組放在第一個出現的位置，標題就是這幾個類型名稱本身，不另造分類名。
 */
interface LandingGroup { key: string; label: [string, string]; leaves: TreeNode[] }
const LANDING: { root: TreeNode; groups: LandingGroup[] }[] = BASE_TREE.map((root) => {
  const groups: LandingGroup[] = [];
  let loose: LandingGroup | null = null;
  (root.children ?? []).forEach((c) => {
    if (c.children) {
      groups.push({ key: c.id, label: [c.label, c.en ?? c.label], leaves: c.children });
      return;
    }
    if (!loose) {
      loose = { key: `${root.id}/loose`, label: ['', ''], leaves: [] };
      groups.push(loose);
    }
    loose.leaves.push(c);
  });
  groups.forEach((g) => {
    if (g.label[0] === '') g.label = [g.leaves.map((l) => l.label).join('・'), g.leaves.map((l) => EN_LABEL[l.id] ?? l.en ?? l.label).join(', ')];
  });
  return { root, groups };
});

type Hand = 'all' | '1h' | '2h';
type TierFilter = 'all' | TierKey;

export const BaseItemGuide: React.FC<BaseItemGuideProps> = ({
  initialQuery = "",
  onNavigateToRuneword,
}) => {
  const { t, isEn } = useLanguage();
  const [hash, setHash] = useState(() => (typeof window !== 'undefined' ? window.location.hash : ''));
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterEthOnly, setFilterEthOnly] = useState<boolean>(false);
  const [filterSuperiorOnly, setFilterSuperiorOnly] = useState<boolean>(false);
  const [hand, setHand] = useState<Hand>('all');
  const [tierF, setTierF] = useState<TierFilter>('all');
  const [flash, setFlash] = useState('');
  const pendingScroll = useRef<string | null>(null);
  const lastQuery = useRef<string | undefined>(undefined);

  const view = useMemo(() => parseHash(hash), [hash]);

  useEffect(() => {
    const sync = () => setHash(window.location.hash);
    // 只讀網址、不呼叫 history API；App 以 pushState 導覽後送出 BASES_NAV_EVENT（pushState 不觸發 hashchange / popstate）
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    window.addEventListener(BASES_NAV_EVENT, sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
      window.removeEventListener(BASES_NAV_EVENT, sync);
    };
  }, []);

  /** 進入分類或單件：pushState 新增一筆歷史紀錄（上一頁回到上一層或總目錄） */
  const go = useCallback((h: string, scrollId?: string) => {
    const url = h
      ? `${window.location.pathname}${window.location.search}#${h}`
      : `${window.location.pathname}${window.location.search}`;
    window.history.pushState(window.history.state, '', url);
    pendingScroll.current = scrollId ?? 'bases-top';
    setHash(h ? `#${h}` : '');
  }, []);

  useEffect(() => {
    const id = pendingScroll.current ?? (view.kind === 'item' ? `base-${view.e.item.id}` : null);
    if (!id) return;
    const timer = window.setTimeout(() => {
      pendingScroll.current = null;
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (id.startsWith('base-')) setFlash(id);
    }, 80);
    return () => window.clearTimeout(timer);
  }, [view, hash]);
  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(''), 1800);
    return () => window.clearTimeout(timer);
  }, [flash]);

  const resetFilters = () => {
    setFilterEthOnly(false);
    setFilterSuperiorOnly(false);
    setHand('all');
    setTierF('all');
  };
  const openItem = useCallback((id: string) => {
    // 單件一律可見：清掉會把它藏起來的篩選
    setFilterEthOnly(false);
    setFilterSuperiorOnly(false);
    setHand('all');
    setTierF('all');
    go(itemHash(id), `base-${id}`);
  }, [go]);

  // 全站搜尋或其他頁帶進來的名稱：完全符合某件底材就直接打開那一件，否則放進進版查找框
  useEffect(() => {
    const q = initialQuery?.trim();
    if (!q) {
      lastQuery.current = undefined;
      return;
    }
    if (lastQuery.current === q) return;
    lastQuery.current = q;
    const lq = q.toLowerCase();
    const hit = B_ENTRIES.find((e) => e.item.id === lq || e.item.name === q || e.item.nameEn.toLowerCase() === lq);
    if (hit) {
      openItem(hit.item.id);
      return;
    }
    setSearchQuery(q);
    if (window.location.hash) go('');
  }, [initialQuery, go, openItem]);

  const q = searchQuery.trim();

  // ---------------- 目前畫面的範圍與篩選 ----------------
  const scope: BEntry[] = useMemo(() => {
    if (view.kind === 'type') return B_ENTRIES.filter((e) => inNode(e.rel, view.rel));
    if (view.kind === 'item') return B_ENTRIES.filter((e) => e.rel === view.e.rel);
    if (view.kind === 'tier') return B_ENTRIES.filter((e) => e.tier === view.tier);
    if (!q) return [];
    const lq = q.toLowerCase();
    return B_ENTRIES.filter(({ item }) => {
      const matchName = item.name.toLowerCase().includes(lq) || item.nameEn.toLowerCase().includes(lq);
      const matchType = (item.itemType || '').toLowerCase().includes(lq);
      const matchRW = (item.recommendedRunewords || []).some((rw: string) => rw.toLowerCase().includes(lq));
      const matchNotes = (item.tacticalNotes || '').toLowerCase().includes(lq);
      return matchName || matchType || matchRW || matchNotes;
    });
  }, [view, q]);
  const scopeHasWeapons = scope.some((e) => e.item.category === 'weapon');
  const effHand: Hand = scopeHasWeapons ? hand : 'all';
  const effTier: TierFilter = view.kind === 'tier' ? 'all' : tierF;

  const filtered = useMemo(() => scope.filter(({ item, tier }) => {
    // 握持：只看單手／雙手時僅列武器（與舊版「單手武器／雙手武器」分類相同）
    if (effHand === '1h' && !(item.category === 'weapon' && hasDmg(item.damage1h))) return false;
    if (effHand === '2h' && !(item.category === 'weapon' && hasDmg(item.damage2h))) return false;
    if (effTier !== 'all' && tier !== effTier) return false;
    if (filterEthOnly && !item.isEthPreferred) return false;
    if (filterSuperiorOnly && !item.isSuperiorValued) return false;
    return true;
  }), [scope, effHand, effTier, filterEthOnly, filterSuperiorOnly]);

  const filterKey = `${hash}|${q}|${effHand}|${effTier}|${filterEthOnly}|${filterSuperiorOnly}`;
  const budget = useDetailBudget(filterKey);

  // ---------------- 連結 ----------------
  const href = (h: string) => {
    const path = typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/bases/';
    return h ? `${path}#${h}` : path;
  };
  const link = (h: string, scrollId?: string, before?: () => void) => ({
    href: href(h),
    onClick: (e: React.MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      before?.();
      go(h, scrollId);
    },
  });

  const nodeLabel = (n: { id: string; label: string; en?: string }) => (isEn ? EN_LABEL[n.id] ?? n.en ?? n.label : n.label);
  const tierLabel = (tk: TierKey) => (isEn ? TIER_LABEL_EN[tk] : TIER_LABEL[tk]);
  const slotOf = (i: BaseItemData) => (isShield(i) ? 'shield' : i.category === 'armor' ? 'armor' : 'weapon');

  const badge = (n: number, on: boolean) => (
    <span
      className={`ml-2 inline-block min-w-[1.75rem] px-1.5 py-0.5 rounded-md text-xs font-mono tabular-nums text-center ${
        on ? 'bg-d2-socket text-sanctuary-950' : 'bg-sanctuary-950 text-sanctuary-300'
      }`}
    >
      {n}
    </span>
  );

  // ---------------- 底材卡（欄位與舊版相同） ----------------
  const baseCard = ({ item }: BEntry) => (
          <div
            key={item.id}
            id={`base-${item.id}`}
            className={`bg-sanctuary-900/80 border border-sanctuary-800 rounded-2xl p-5 flex flex-col justify-between hover:border-sanctuary-700 transition-all duration-200 space-y-4 group shadow-xl scroll-mt-36 min-w-0 ${flash === `base-${item.id}` ? 'ring-2 ring-d2-socket' : ''}`}
          >
            {/* 卡片頭部 */}
            <div className="space-y-2">
              <div className="flex items-start gap-3">
                <ItemIcon
                  name={item.name}
                  nameEn={item.nameEn}
                  baseItem={item.name}
                  slot={slotOf(item)}
                  rarity="normal"
                  size="lg"
                  imageUrl={item.imageUrl}
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div>
                    <h3 className="text-lg font-diablo font-bold text-sanctuary-100 group-hover:text-d2-socket transition-colors leading-tight break-words">
                      {isEn && item.nameEn ? item.nameEn : item.name}
                    </h3>
                    {!isEn && item.nameEn && (
                      <div className="text-xs font-mono text-sanctuary-400 break-words">
                        {item.nameEn}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-sanctuary-400">
                    <span className="px-1.5 py-0.5 rounded bg-sanctuary-800 text-sanctuary-300">
                      {item.category === 'weapon' ? (isEn ? 'Weapon' : '武器') : (isEn ? 'Armor' : '防具')} · {item.itemType}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-d2-gold/10 text-d2-gold border border-d2-gold/20 whitespace-nowrap">
                      {isEn ? (TIER_LABEL_EN[item.grade as TierKey] || item.grade) : `${TIER_LABEL[item.grade as TierKey] ?? item.qualityTier}品階`}
                    </span>
                    {/* 最大孔數徽章 */}
                    <span className="px-2 py-0.5 rounded-lg bg-sanctuary-800/90 border border-sanctuary-700 text-d2-socket font-bold whitespace-nowrap">
                      {isEn ? `Max ${item.maxSockets} Sockets` : `最多 ${item.maxSockets} 孔`}
                    </span>
                  </div>
                </div>
              </div>

              {/* 核心屬性網格 */}
              <div className="grid grid-cols-2 gap-2 bg-sanctuary-950/70 p-3 rounded-xl border border-sanctuary-800/80 text-xs font-mono">
                <div>
                  <span className="text-sanctuary-500">{isEn ? 'Req: ' : '需求: '}</span>
                  <span className="text-sanctuary-200 font-bold">
                    {item.reqStr > 0 ? (isEn ? `${item.reqStr} Str` : `${item.reqStr} 力量`) : (isEn ? 'None' : '無力需')}
                    {item.reqDex > 0 ? (isEn ? ` / ${item.reqDex} Dex` : ` / ${item.reqDex} 敏捷`) : ''}
                  </span>
                </div>
                <div>
                  <span className="text-sanctuary-500">{isEn ? 'Larzuk: ' : '拉蘇克打孔: '}</span>
                  <span className="text-d2-gold font-bold">{isEn ? `${item.larzukSockets} Sockets` : `${item.larzukSockets} 孔`}</span>
                </div>
                {item.baseDamage && (
                  <div>
                    <span className="text-sanctuary-500">{isEn ? 'Base Damage: ' : '基礎傷害: '}</span>
                    <span className="text-amber-300">{item.baseDamage}</span>
                  </div>
                )}
                {item.baseDefense && (
                  <div>
                    <span className="text-sanctuary-500">{isEn ? 'Base Def: ' : '基礎防禦: '}</span>
                    <span className="text-sky-300">{item.baseDefense}</span>
                  </div>
                )}
                <div className="col-span-2">
                  <span className="text-sanctuary-500">{isEn ? 'WSM Speed: ' : '攻速基準 (WSM): '}</span>
                  <span className="text-sanctuary-200">{item.speedGrade}</span>
                </div>
              </div>
            </div>

            {/* 推薦符文之語 */}
            {item.recommendedRunewords && item.recommendedRunewords.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono text-sanctuary-400 flex items-center gap-1">
                  <Layers className="w-3 h-3 text-d2-gold" />
                  {isEn ? 'Recommended Runewords:' : '推薦頂級符文之語:'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {item.recommendedRunewords.map((rw: string) => (
                      <button
                        key={rw}
                        type="button"
                        onClick={() => onNavigateToRuneword?.(rw)}
                        className="group/rw px-2 py-0.5 rounded-lg bg-sanctuary-800 hover:bg-sanctuary-750 border border-sanctuary-750 hover:border-d2-gold text-[11px] font-mono text-d2-gold hover:text-white transition-all flex items-center gap-1 cursor-pointer shadow-sm hover:scale-105"
                        title={isEn ? `Click to view [${rw}] Runeword recipe & stats` : `點擊查看【${rw}】完整組成符文與屬性`}
                      >
                        <span>{rw}</span>
                        <span className="text-[9px] text-d2-gold/60 group-hover/rw:text-d2-gold">↗</span>
                      </button>
                  ))}
                </div>
              </div>
            )}

            {/* 戰術圖說與評析 */}
            {item.tacticalNotes && (
              <div className="bg-sanctuary-950/90 p-3 rounded-xl border border-sanctuary-800/90 space-y-2 text-xs">
                <div className="flex items-center gap-1 text-[11px] font-mono text-d2-socket font-bold">
                  <Zap className="w-3.5 h-3.5 text-d2-socket" />
                  {isEn ? 'Tactical Guide & Meta Notes' : '打寶與戰術圖說'}
                </div>
                <p className="text-sanctuary-300 leading-relaxed text-[11px]">
                  {item.tacticalNotes}
                </p>
                {item.dropRecommendation && (
                  <div className="text-[10px] text-sanctuary-400 pt-1 border-t border-sanctuary-800/60 font-mono">
                    <span className="text-sanctuary-500">{isEn ? 'Drop Areas: ' : '掉落地點: '}</span>
                    {item.dropRecommendation}
                  </div>
                )}
              </div>
            )}

            {/* 底部特性標籤 */}
            <div className="flex items-center justify-between pt-1 border-t border-sanctuary-800/60 text-[11px] font-mono">
              <span className={`flex items-center gap-1 ${item.isEthPreferred ? 'text-d2-cold font-bold' : 'text-sanctuary-500'}`}>
                <CheckCircle2 className="w-3.5 h-3.5" />
                {item.isEthPreferred ? (isEn ? "Ethereal Preferred" : "推薦無形 (Ethereal)") : (isEn ? "Self-use Non-Eth" : "自穿非無形")}
              </span>

              <span className={`flex items-center gap-1 ${item.isSuperiorValued ? 'text-d2-gold font-bold' : 'text-sanctuary-500'}`}>
                <CheckCircle2 className="w-3.5 h-3.5" />
                {item.isSuperiorValued ? (isEn ? "15% ED Superior Highly Valued" : "特等的 15%ED 天價") : (isEn ? "Standard Base" : "普通白板即可")}
              </span>
            </div>
          </div>
  );

  const baseChip = (e: BEntry) => (
    <DirChip
      key={e.item.id}
      tone="socket"
      icon={<ItemIcon name={e.item.name} nameEn={e.item.nameEn} baseItem={e.item.name} slot={slotOf(e.item)} rarity="normal" size="sm" imageUrl={e.item.imageUrl} showBorder={false} />}
      title={isEn ? e.item.nameEn : e.item.name}
      sub={isEn ? `${tierLabel(e.tier)} · Max ${e.item.maxSockets} Sockets · ${e.item.reqStr > 0 ? `Str ${e.item.reqStr}` : 'No Str Req'}` : `${tierLabel(e.tier)} · 最多 ${e.item.maxSockets} 孔 · ${e.item.reqStr > 0 ? `力 ${e.item.reqStr}` : '無力需'}`}
      hint={isEn ? e.item.nameEn : `${e.item.name}（${e.item.nameEn}）`}
      onClick={() => openItem(e.item.id)}
    />
  );

  // ---------------- 篩選列（只在類型、品階與搜尋結果出現） ----------------
  const pill = (on: boolean, onClick: () => void, label: string, key: string) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`min-h-11 px-3.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap flex items-center ${
        on ? 'bg-d2-socket text-sanctuary-950 font-bold shadow-md shadow-d2-socket/20' : 'text-sanctuary-300 hover:text-white hover:bg-sanctuary-800/60'
      }`}
    >
      {label}
    </button>
  );
  const filterGroup = (label: string, children: React.ReactNode) => (
    <div role="group" aria-label={label} className="flex items-center gap-1 bg-sanctuary-900/80 p-1.5 rounded-2xl border border-sanctuary-800 overflow-x-auto no-scrollbar min-w-0 max-w-full">
      <span className="pl-2 pr-1 text-sm text-sanctuary-400 whitespace-nowrap">{label}</span>
      {children}
    </div>
  );
  const filterBar = (
    <div className="flex flex-wrap items-center gap-2 min-w-0">
      {view.kind !== 'tier' &&
        filterGroup(
          isEn ? 'Tier' : '品階',
          (['all', ...TIER_ORDER] as TierFilter[]).map((tk) =>
            pill(tierF === tk, () => setTierF(tk), tk === 'all' ? (isEn ? 'All' : '全部') : tierLabel(tk), `tier-${tk}`),
          ),
        )}
      {scopeHasWeapons &&
        filterGroup(
          isEn ? 'Grip (Weapons)' : '握持（僅武器）',
          ([
            ['all', isEn ? 'All' : '全部'],
            ['1h', isEn ? '1-Hand' : '單手'],
            ['2h', isEn ? '2-Hand' : '雙手'],
          ] as [Hand, string][]).map(([id, label]) => pill(hand === id, () => setHand(id), label, `hand-${id}`)),
        )}
      <button
        type="button"
        onClick={() => setFilterEthOnly(!filterEthOnly)}
        aria-pressed={filterEthOnly}
        className={`min-h-11 px-3 rounded-xl text-sm font-mono transition-all border flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
          filterEthOnly
            ? 'bg-sanctuary-800 border-d2-cold text-d2-cold font-bold'
            : 'bg-sanctuary-900 border-sanctuary-800 text-sanctuary-300 hover:text-white'
        }`}
      >
        <Sparkles className="w-3.5 h-3.5" />
        {isEn ? 'Eth Preferred' : '偏好無形 (Eth)'}
      </button>
      <button
        type="button"
        onClick={() => setFilterSuperiorOnly(!filterSuperiorOnly)}
        aria-pressed={filterSuperiorOnly}
        className={`min-h-11 px-3 rounded-xl text-sm font-mono transition-all border flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
          filterSuperiorOnly
            ? 'bg-sanctuary-800 border-d2-gold text-d2-gold font-bold'
            : 'bg-sanctuary-900 border-sanctuary-800 text-sanctuary-300 hover:text-white'
        }`}
      >
        <Gem className="w-3.5 h-3.5" />
        {isEn ? 'Superior 15%ED' : '特等的 15%ED 尊貴'}
      </button>
    </div>
  );

  const empty = (
    <div className="text-center py-12 bg-sanctuary-900/40 rounded-2xl border border-sanctuary-800 space-y-3">
      <HelpCircle className="w-10 h-10 text-sanctuary-500 mx-auto" />
      <h3 className="text-lg font-diablo text-sanctuary-300">{isEn ? 'No matching bases found' : '未找到符合條件的底材'}</h3>
      <p className="text-sm text-sanctuary-400">
        {isEn
          ? `${scope.length} bases here; the current filters hide all of them.`
          : `這裡共有 ${scope.length} 款底材，目前的篩選把它們全部排除了。`}
      </p>
      {scope.length > 0 && (
        <button type="button" onClick={resetFilters} className="min-h-11 px-4 rounded-lg bg-sanctuary-800 border border-sanctuary-700 text-sm text-sanctuary-100 hover:border-d2-socket">
          {isEn ? 'Clear filters' : '清除篩選'}
        </button>
      )}
    </div>
  );

  // ---------------- 升級家族（同一 normcode 的一般／進階／菁英） ----------------
  const families = (rows: BEntry[]) => {
    const order: string[] = [];
    const byFam = new Map<string, BEntry[]>();
    rows.forEach((e) => {
      if (!byFam.has(e.fam)) { byFam.set(e.fam, []); order.push(e.fam); }
      byFam.get(e.fam)!.push(e);
    });
    return order.map((f) => {
      const shown = byFam.get(f)!;
      // 標題列出整條升級鏈（不受篩選影響），卡片只畫符合篩選的那幾件
      const chain = B_ENTRIES.filter((e) => e.fam === f && e.rel === shown[0].rel)
        .sort((a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier) || a.item.requiredLevel - b.item.requiredLevel);
      shown.sort((a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier) || a.item.requiredLevel - b.item.requiredLevel);
      return { key: f, chain, shown };
    });
  };
  const familyBlock = ({ key, chain, shown }: { key: string; chain: BEntry[]; shown: BEntry[] }) => (
    <section key={key} aria-label={chain.map((e) => (isEn ? e.item.nameEn : e.item.name)).join(' → ')} className="min-w-0">
      <h3 className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-base text-sanctuary-200 mb-3">
        {chain.map((e, i) => (
          <React.Fragment key={e.item.id}>
            {i > 0 && <span aria-hidden="true" className="text-sanctuary-500">→</span>}
            <a className="whitespace-nowrap hover:text-white hover:underline" {...link(itemHash(e.item.id), `base-${e.item.id}`)}>
              <span className="text-xs text-d2-gold mr-1">{tierLabel(e.tier)}</span>
              <span className="font-diablo font-bold">{isEn ? e.item.nameEn : e.item.name}</span>
            </a>
          </React.Fragment>
        ))}
      </h3>
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-5">{shown.map(baseCard)}</div>
    </section>
  );

  // ---------------- 麵包屑與黏性分類目錄 ----------------
  const crumbTrail: { label: string; h?: string }[] = (() => {
    if (view.kind === 'tier') return [{ label: isEn ? 'By tier' : '依品階' }, { label: tierLabel(view.tier) }];
    const rel = view.kind === 'type' ? view.rel : view.kind === 'item' ? view.e.rel : '';
    const chain = pathTo(BASE_TREE, rel).map((n) => ({ label: nodeLabel(n), h: typeHash(n.id) }));
    if (view.kind === 'item') return [...chain, { label: isEn ? view.e.item.nameEn : view.e.item.name }];
    return chain.map((c, i) => (i === chain.length - 1 ? { label: c.label } : c));
  })();
  const breadcrumb = (
    <nav aria-label={isEn ? 'Breadcrumb' : '麵包屑導覽'} className="flex flex-wrap items-center gap-1.5 text-sm text-sanctuary-400">
      <a className="whitespace-nowrap hover:text-white" {...link('')}>
        {t('底材寶典', 'Base Items')}
      </a>
      {crumbTrail.map((c, i) => (
        <React.Fragment key={`${c.label}-${i}`}>
          <span aria-hidden="true">›</span>
          {c.h ? (
            <a className="whitespace-nowrap hover:text-white" {...link(c.h)}>{c.label}</a>
          ) : (
            <span className="whitespace-nowrap text-sanctuary-200" aria-current="page">{c.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );

  const activeLeaf = view.kind === 'type' ? view.rel : view.kind === 'item' ? view.e.rel : null;
  const dirLink = 'shrink-0 snap-start min-h-11 px-3 rounded-xl border flex items-center whitespace-nowrap text-sm font-medium';
  const stickyNav = (
    <nav
      aria-label={isEn ? 'Base item categories' : '底材分類目錄'}
      className="sticky top-14 z-30 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-2 bg-sanctuary-950/95 backdrop-blur-md border-b border-sanctuary-800/70"
    >
      <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar snap-x">
        <a className={`${dirLink} border-sanctuary-800 bg-sanctuary-900/70 text-sanctuary-300 hover:text-white hover:border-d2-socket/40`} {...link('')}>
          {isEn ? '← All categories' : '← 總目錄'}
        </a>
        {ALL_LEAVES.map((l) => {
          const on = l.id === activeLeaf;
          return (
            <a
              key={l.id}
              aria-current={on ? 'location' : undefined}
              className={`${dirLink} ${on ? 'bg-d2-socket/15 text-d2-socket border-d2-socket/60' : 'bg-sanctuary-900/70 text-sanctuary-300 border-sanctuary-800 hover:text-white hover:border-d2-socket/40'}`}
              {...link(typeHash(l.id))}
            >
              <span className="whitespace-nowrap">{nodeLabel(l)}</span>
              {badge(l.count, on)}
            </a>
          );
        })}
        {TIER_ORDER.map((tk) => {
          const on = view.kind === 'tier' && view.tier === tk;
          return (
            <a
              key={tk}
              aria-current={on ? 'location' : undefined}
              className={`${dirLink} ${on ? 'bg-d2-gold/15 text-d2-gold border-d2-gold/60' : 'bg-sanctuary-900/70 text-sanctuary-300 border-sanctuary-800 hover:text-white hover:border-d2-gold/40'}`}
              {...link(tierHash(tk))}
            >
              <span className="whitespace-nowrap">{isEn ? `${TIER_LABEL_EN[tk]} tier` : `${TIER_LABEL[tk]}品階`}</span>
              {badge(TIER_TOTAL[tk], on)}
            </a>
          );
        })}
      </div>
    </nav>
  );

  // ---------------- 各畫面 ----------------
  const leafCard = (l: TreeNode) => {
    const rep = repOf(l.id);
    const tc = TIER_COUNT_BY_REL.get(l.id) ?? { normal: 0, exceptional: 0, elite: 0 };
    return (
      <li key={l.id} className="min-w-0">
        <a
          {...link(typeHash(l.id))}
          className="h-full min-w-0 flex items-center gap-3 rounded-2xl border border-sanctuary-800 bg-sanctuary-950/80 p-3 hover:border-d2-socket/50 transition-colors"
        >
          <ItemIcon name={rep?.name} nameEn={rep?.nameEn} baseItem={rep?.name} slot={rep ? slotOf(rep) : undefined} rarity="normal" size="md" imageUrl={rep?.imageUrl} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2 min-w-0">
              <span className="min-w-0 truncate whitespace-nowrap font-diablo font-bold text-d2-socket" title={nodeLabel(l)}>{nodeLabel(l)}</span>
              <span className="shrink-0 text-sm font-mono tabular-nums text-sanctuary-300">{l.count}</span>
            </div>
            {!isEn && l.en && <div className="truncate text-xs font-mono text-sanctuary-400">{EN_LABEL[l.id] ?? l.en}</div>}
            <div className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-sanctuary-400 tabular-nums">
              {TIER_ORDER.filter((tk) => tc[tk] > 0).map((tk) => (
                <span key={tk} className="whitespace-nowrap">{tierLabel(tk)} {tc[tk]}</span>
              ))}
            </div>
          </div>
        </a>
      </li>
    );
  };

  const armorCount = B_ENTRIES.filter((e) => e.item.category === 'armor').length;
  const weaponCount = B_ENTRIES.length - armorCount;

  let body: React.ReactNode;
  if (view.kind === 'dir') {
    const shownResults = filtered.slice(0, budget.n);
    body = (
      <>
        <div className="min-w-0 max-w-xl">
          <label className="block text-sm text-sanctuary-300" htmlFor="bases-lookup">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              {isEn ? 'Find a base' : '查找底材'}
            </span>
          </label>
          <input
            id="bases-lookup"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('底材名稱、英文名或推薦符文之語 (如: 悔恨、謎團)', 'Base name, English name, or runeword (e.g. Grief, Enigma)')}
            className="mt-1 w-full min-h-11 bg-sanctuary-900 border border-sanctuary-800 rounded-xl px-3 py-2 text-sm text-sanctuary-100 placeholder-sanctuary-500 focus:outline-none focus:border-d2-socket transition-colors"
          />
        </div>

        {q && (
          <section aria-labelledby="bases-results-head" className="space-y-4 min-w-0">
            <SectionHead id="bases-results-head" title={isEn ? 'Search results' : '查找結果'} count={filtered.length} shown={shownResults.length < filtered.length ? shownResults.length : undefined} tone="socket" />
            {filterBar}
            {filtered.length === 0 ? (
              scope.length === 0 ? (
                <p className="text-sm text-sanctuary-400">{isEn ? 'No base in this codex matches that text.' : '本典沒有符合這段文字的底材。'}</p>
              ) : empty
            ) : (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-5">{shownResults.map(baseCard)}</div>
                {shownResults.length < filtered.length && (
                  <MoreButton
                    onClick={budget.more}
                    label={isEn ? `Show more (${shownResults.length} / ${filtered.length} shown)` : `顯示更多（已顯示 ${shownResults.length} / ${filtered.length} 款）`}
                  />
                )}
              </>
            )}
          </section>
        )}

        {LANDING.map(({ root, groups }) => (
          <section key={root.id} aria-labelledby={`bases-idx-${root.id}`} className="space-y-4 min-w-0">
            <SectionHead id={`bases-idx-${root.id}`} title={nodeLabel(root)} sub={isEn ? undefined : root.en} count={root.count} tone="socket" />
            {groups.map((g) => (
              <div key={g.key} className="min-w-0">
                <h3 className="text-sm font-semibold text-sanctuary-200 mb-2 text-pretty">{isEn ? g.label[1] : g.label[0]}</h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">{g.leaves.map(leafCard)}</ul>
              </div>
            ))}
          </section>
        ))}

        <section aria-labelledby="bases-idx-tier" className="space-y-3 min-w-0">
          <SectionHead id="bases-idx-tier" title={isEn ? 'Browse by tier' : '依品階瀏覽'} count={B_ENTRIES.length} tone="socket" />
          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {TIER_META.map((m) => (
              <li key={m.key} className="min-w-0">
                <a
                  {...link(tierHash(m.key))}
                  className="block min-w-0 rounded-2xl border border-sanctuary-800 bg-sanctuary-950/80 p-4 hover:border-d2-gold/50 transition-colors"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="whitespace-nowrap font-diablo font-bold text-d2-gold">{isEn ? m.en : `${m.label}品階`}</span>
                    <span className="shrink-0 text-sm font-mono tabular-nums text-sanctuary-300">{TIER_TOTAL[m.key]}</span>
                  </div>
                  {!isEn && <div className="text-sm text-sanctuary-400">{m.sub}</div>}
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* 頂級符文之語底材與護甲重量科學展廳：預設收合 */}
        <BaseItemShowcase
          defaultExpanded={false}
          onNavigateToRuneword={onNavigateToRuneword}
          onScrollToBase={openItem}
        />
      </>
    );
  } else if (view.kind === 'tier' || (view.kind === 'type' && findNode(BASE_TREE, view.rel)?.children)) {
    // 品階或上層部位：每個類型一段，只列名稱與小圖（點進去看完整卡片），避免一次攤開上百張大卡
    const node = view.kind === 'type' ? findNode(BASE_TREE, view.rel)! : null;
    const leaves = node ? leavesOf(node) : ALL_LEAVES;
    const title = view.kind === 'tier' ? (isEn ? `${TIER_LABEL_EN[view.tier]} tier` : `${TIER_LABEL[view.tier]}品階`) : nodeLabel(node!);
    body = (
      <>
        <SectionHead title={title} sub={isEn || !node ? undefined : node.en} count={filtered.length} tone="socket" />
        {filterBar}
        {filtered.length === 0 ? empty : leaves.map((l) => {
          const rows = filtered.filter((e) => e.rel === l.id);
          if (rows.length === 0) return null;
          const tierView = view.kind === 'tier' ? view.tier : null;
          return (
            <section key={l.id} className="min-w-0">
              <SectionHead
                title={nodeLabel(l)}
                sub={isEn ? undefined : l.en}
                count={rows.length}
                tone="socket"
                level={3}
                onOpen={() => { setTierF(tierView ?? tierF); go(typeHash(l.id)); }}
                openLabel={isEn ? `Open ${nodeLabel(l)}` : `進入「${l.label}」`}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">{rows.map(baseChip)}</div>
            </section>
          );
        })}
      </>
    );
  } else {
    // 單一類型（或單件所在的類型）：依升級家族對照一般／進階／菁英
    const rel = view.kind === 'type' ? view.rel : view.e.rel;
    const leaf = findNode(BASE_TREE, rel)!;
    const fams = families(filtered);
    body = (
      <>
        <SectionHead title={nodeLabel(leaf)} sub={isEn ? undefined : leaf.en} count={filtered.length} tone="socket" />
        <p className="text-sm text-sanctuary-400 leading-relaxed">
          {isEn
            ? `${scope.length} bases, grouped by upgrade line (Normal → Exceptional → Elite) from the game data.`
            : `共 ${scope.length} 款，依遊戲資料的升級鏈（一般 → 進階 → 菁英）分組對照。`}
        </p>
        {filterBar}
        {filtered.length === 0 ? empty : <div className="space-y-9">{fams.map(familyBlock)}</div>}
      </>
    );
  }

  return (
    <div id="bases-top" className="max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in min-w-0 scroll-mt-20">
      <PageHeader
        icon={<GameIcon name="shield" className="w-7 h-7" />}
        tone="text-d2-socket"
        title={t('頂級符文之語底材與打孔寶典', 'Best-in-Slot Runeword Bases & Sockets Guide')}
        desc={view.kind === 'dir'
          ? t(
              `收錄 ${B_ENTRIES.length} 款可打孔的白色底材（防具 ${armorCount}、武器 ${weaponCount}）。先選類型，類型頁再依一般／進階／菁英升級鏈對照，並可篩選品階、單雙手、無形與特等。`,
              `${B_ENTRIES.length} socketable white bases (${armorCount} armor, ${weaponCount} weapons). Pick a type first; each type page lines up the Normal / Exceptional / Elite upgrade chain and filters by tier, grip, ethereal and superior.`,
            )
          : undefined}
        right={
          <div className="flex items-center gap-3 bg-sanctuary-900/80 p-2.5 rounded-2xl border border-sanctuary-800 shrink-0 self-start">
            <div className="text-right px-3 border-r border-sanctuary-800">
              <div className="text-xs text-sanctuary-400 font-mono whitespace-nowrap">{isEn ? 'Recorded Bases' : '收錄經典底材'}</div>
              <div className="text-xl font-bold font-mono text-d2-socket whitespace-nowrap">{BASE_ITEMS_DATA.length} {isEn ? 'Items' : '款'}</div>
            </div>
            <div className="text-right px-3">
              <div className="text-xs text-sanctuary-400 font-mono whitespace-nowrap">{isEn ? 'Matching' : '符合條件'}</div>
              <div className="text-xl font-bold font-mono text-d2-gold whitespace-nowrap">{view.kind === 'dir' && !q ? B_ENTRIES.length : filtered.length} {isEn ? 'Items' : '款'}</div>
            </div>
          </div>
        }
      />
      {view.kind !== 'dir' && (
        <>
          {breadcrumb}
          {stickyNav}
        </>
      )}
      {body}
    </div>
  );
};
