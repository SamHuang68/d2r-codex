import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Navbar, SideNav } from './components/layout/Navbar';
import { MobileNav } from './components/layout/MobileNav';
import { ALL_NAV_MODULES } from './components/layout/navConfig';
import { Footer } from './components/layout/Footer';
import { BackToTop } from './components/common/BackToTop';
import { PageSkeleton } from './components/common/PageSkeleton';
import { CLASS_ZH } from './engine/slots';
import { LanguageProvider, useLanguage } from './context/LanguageContext';

import { HeroSection } from './components/portal/HeroSection';
import { KNOWN_TABS, ROUTES, parsePath, pathForTab } from './utils/routes';
import { CUBE_NAV_EVENT } from './data/cubeCategories';
import { BASES_NAV_EVENT } from './data/basesNav';
import { sceneVars } from './utils/sceneArt';
import { ACT_EVENT } from './utils/actMusicBus';
import { CategoryGrid } from './components/portal/CategoryGrid';
import { ClassShowcase } from './components/portal/ClassShowcase';
import { DLCReign } from './components/portal/DLCReign';

// 百科各頁、搜尋面板連同它們用到的資料表（合計約 1.3 MB）都只在用到時才載入，首頁不必等它們
const SkillPlanner = lazy(() => import('./components/codex/SkillPlanner').then((m) => ({ default: m.SkillPlanner })));
const RunewordFinder = lazy(() => import('./components/codex/RunewordFinder').then((m) => ({ default: m.RunewordFinder })));
const ItemCompendium = lazy(() => import('./components/codex/ItemCompendium').then((m) => ({ default: m.ItemCompendium })));
const BaseItemGuide = lazy(() => import('./components/codex/BaseItemGuide').then((m) => ({ default: m.BaseItemGuide })));
const QuestGuide = lazy(() => import('./components/codex/QuestGuide').then((m) => ({ default: m.QuestGuide })));
const RuneCompendium = lazy(() => import('./components/codex/RuneCompendium').then((m) => ({ default: m.RuneCompendium })));
const CubeLab = lazy(() => import('./components/codex/CubeLab').then((m) => ({ default: m.CubeLab })));
const BreakpointTable = lazy(() => import('./components/codex/BreakpointTable').then((m) => ({ default: m.BreakpointTable })));
const MonsterCompendium = lazy(() => import('./components/codex/MonsterCompendium').then((m) => ({ default: m.MonsterCompendium })));
const AffixCompendium = lazy(() => import('./components/codex/AffixCompendium').then((m) => ({ default: m.AffixCompendium })));
const ShrineCompendium = lazy(() => import('./components/codex/ShrineCompendium').then((m) => ({ default: m.ShrineCompendium })));
const ExperienceTable = lazy(() => import('./components/codex/ExperienceTable').then((m) => ({ default: m.ExperienceTable })));
const LevelingScenes = lazy(() => import('./components/codex/LevelingScenes').then((m) => ({ default: m.LevelingScenes })));
const UniqueUpgrades = lazy(() => import('./components/codex/UniqueUpgrades').then((m) => ({ default: m.UniqueUpgrades })));
const FarmingScenes = lazy(() => import('./components/codex/FarmingScenes').then((m) => ({ default: m.FarmingScenes })));
const AreaGuide = lazy(() => import('./components/codex/AreaGuide').then((m) => ({ default: m.AreaGuide })));
const MercenaryGuide = lazy(() => import('./components/codex/MercenaryGuide').then((m) => ({ default: m.MercenaryGuide })));
const ValuationGuide = lazy(() => import('./components/codex/ValuationGuide').then((m) => ({ default: m.ValuationGuide })));
const UberBossGuide = lazy(() => import('./components/codex/UberBossGuide').then((m) => ({ default: m.UberBossGuide })));
const HolyGrailTracker = lazy(() => import('./components/vault/HolyGrailTracker').then((m) => ({ default: m.HolyGrailTracker })));
const BuildPlanner = lazy(() => import('./components/vault/BuildPlanner').then((m) => ({ default: m.BuildPlanner })));
const CharacterGuide = lazy(() => import('./components/codex/CharacterGuide').then((m) => ({ default: m.CharacterGuide })));
const PropCompendium = lazy(() => import('./components/codex/PropCompendium').then((m) => ({ default: m.PropCompendium })));
const PatchNotes = lazy(() => import('./components/codex/PatchNotes').then((m) => ({ default: m.PatchNotes })));
const SourcesPage = lazy(() => import('./components/layout/SourcesPage').then((m) => ({ default: m.SourcesPage })));
const SearchModal = lazy(() => import('./components/layout/SearchModal').then((m) => ({ default: m.SearchModal })));
// 配裝模擬器連同遊戲資料表很大，只在進入該頁時才載入，首頁不必等它
const SimulatorV2 = lazy(() => import('./components/simulator/v2/SimulatorV2').then((m) => ({ default: m.SimulatorV2 })));

/**
 * 網址決定分頁：/planner/ 直接開啟配裝模擬器。舊的 #planner 形式仍然有效：載入時由 canonicalizeLegacyHash 轉成新路徑。
 * hash 優先（同一頁內改 hash 要跳到那一頁，網址路徑還是上一頁的），其次才看路徑（兩者都沒有就是首頁）。
 */
const tabFromLocation = (): string => {
  if (typeof window === 'undefined') return 'overview';
  const h = window.location.hash.replace(/^#/, '');
  if (KNOWN_TABS.includes(h)) return h;
  return parsePath(window.location.pathname).tab ?? 'overview';
};
/** 網址 /runewords/enigma/ 的單品 id（hash 形式或沒有單品時為 undefined） */
const itemFromLocation = (): string | undefined => {
  if (typeof window === 'undefined') return undefined;
  if (KNOWN_TABS.includes(window.location.hash.replace(/^#/, ''))) return undefined;
  return parsePath(window.location.pathname).item;
};
/** 網址是舊式 #分頁 時，改寫成真正的路徑（保留查詢字串），不新增歷史紀錄 */
const canonicalizeLegacyHash = () => {
  const h = window.location.hash.replace(/^#/, '');
  if (!KNOWN_TABS.includes(h)) return;
  window.history.replaceState(window.history.state, '', pathForTab(h) + window.location.search);
};

/**
 * 一次「導覽」的完整狀態。每次點進另一頁都會在瀏覽器歷史紀錄新增一筆（history.pushState）並帶著這份狀態，
 * 所以上一頁／下一頁（滑鼠側鍵、手機返回）會回到前後的分頁，連同當時帶進來的搜尋字串、樹節點、符文編號與職業。
 */
interface NavState { tab: string; query: string; node?: string; runeNumber?: number; cls?: string; item?: string }
const NAV_KEY = 'd2nav';
const sameNav = (a: NavState, b: NavState) => a.tab === b.tab && a.query === b.query && a.node === b.node && a.runeNumber === b.runeNumber && a.cls === b.cls && a.item === b.item;


const AppContent: React.FC = () => {
  const { t, isEn } = useLanguage();
  const [activeTab, setActiveTab] = useState<string>(tabFromLocation);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [searchLoaded, setSearchLoaded] = useState<boolean>(false);
  useEffect(() => { if (isSearchOpen) setSearchLoaded(true); }, [isSearchOpen]);
  /** 使用者選過的職業；還沒選過就是 undefined（各頁自己用預設職業，配裝模擬器則還原上次的配裝，不論職業） */
  const [selectedInitialClass, setSelectedInitialClassState] = useState<string | undefined>();
  const [targetQuery, setTargetQuery] = useState<string>('');
  /** 裝備寶典要停在的樹節點（首頁「成套裝備」磚傳 's'、「暗金裝備」磚傳 'u'）；沒有就用預設的暗金·菁英 */
  // 首頁營火選角目前選取的職業
  const [homeClassId, setHomeClassId] = useState<string>('warlock');
  const [itemsNode, setItemsNode] = useState<string | undefined>();
  /** 單品網址（/runewords/enigma/）指定的單品 id */
  const [itemId, setItemId] = useState<string | undefined>(itemFromLocation);
  const [targetRuneNumber, setTargetRuneNumber] = useState<number | undefined>();
  const [plannerSubMode, setPlannerSubMode] = useState<'armory' | 'notes'>('armory');
  const [simInitialTab, setSimInitialTab] = useState<'stats' | 'gear' | 'skills' | 'merc' | undefined>();

  // 目前這一筆導覽的狀態（用 ref 記，pushState 時才拿得到「剛剛才設定」的職業）
  const navRef = useRef<NavState>({ tab: activeTab, query: '', item: itemFromLocation() });
  const setSelectedInitialClass = (cls: string) => {
    navRef.current = { ...navRef.current, cls };
    // 同步寫回這一筆歷史紀錄：否則按上一頁再回來會拿到舊職業，配裝模擬器會把職業不符的暫存當成別的配裝而丟掉
    window.history.replaceState({ ...(window.history.state ?? {}), [NAV_KEY]: navRef.current }, '');
    setSelectedInitialClassState(cls);
  };
  const applyNav = (n: NavState) => {
    navRef.current = n;
    setActiveTab(n.tab); setTargetQuery(n.query); setItemsNode(n.node); setTargetRuneNumber(n.runeNumber); setItemId(n.item);
    if (n.cls) setSelectedInitialClassState(n.cls);
  };

  // 分頁與網址 hash 同步，方便直接連結與重新整理後停留原頁；上一頁／下一頁依歷史紀錄裡的狀態還原
  useEffect(() => {
    // 第一筆歷史紀錄補上狀態，之後回到它才知道當時的分頁與搜尋字串
    canonicalizeLegacyHash();
    window.history.replaceState({ [NAV_KEY]: navRef.current }, '', window.location.href);
    const onPop = (e: PopStateEvent) => {
      const saved = (e.state as { [NAV_KEY]?: NavState; scrollY?: number } | null);
      // 沒有狀態＝使用者直接改了網址列的 hash：只看分頁
      applyNav(saved?.[NAV_KEY] ?? { tab: tabFromLocation(), query: '', cls: navRef.current.cls, item: itemFromLocation() });
      const y = saved?.scrollY ?? 0;
      // 分頁內容是延遲載入的，高度不是一次到位：還原捲動位置分幾次嘗試。
      // 位置和上一次嘗試後不同，代表使用者已經自己捲動，就不再拉回去（按下與放開之間被拉走，點擊會落到別的元素上）
      let left: number | null = null;
      [0, 150, 500].forEach((ms) => window.setTimeout(() => {
        if (left !== null && Math.abs(window.scrollY - left) > 1) return;
        window.scrollTo(0, y);
        left = window.scrollY;
      }, ms));
    };
    // 同一頁內改 #分頁（手動改網址列、舊連結被點到）：只換頁，不改寫網址。
    // 不能在 hashchange 裡呼叫 history.replaceState：WebKit 上會讓 React 的 Suspense 停在「載入中」不再恢復（冒煙測試約一半機率重現）；
    // 載入時的轉址（canonicalizeLegacyHash）在 effect 裡做，沒有這個問題
    const onHash = () => {
      const h = window.location.hash.replace(/^#/, '');
      if (!KNOWN_TABS.includes(h)) return;
      applyNav({ tab: h, query: '', cls: navRef.current.cls });
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onHash);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 頁首場景畫：任務、場景頁選了某一章就換成該章的景；換頁時歸零
  const [sceneAct, setSceneAct] = useState(0);
  useEffect(() => {
    setSceneAct(0);
    const onAct = (e: Event) => setSceneAct((e as CustomEvent<number>).detail);
    window.addEventListener(ACT_EVENT, onAct);
    return () => window.removeEventListener(ACT_EVENT, onAct);
  }, [activeTab]);

  // 分頁標題：瀏覽器的歷史紀錄清單、分頁列才看得出是哪一頁
  useEffect(() => {
    const mod = ALL_NAV_MODULES.find((m) => m.id === activeTab);
    // 不在導覽列的分頁（資料來源與版權聲明）用路由表的標題
    const label = mod ? (isEn ? mod.labelEn : mod.label) : isEn ? '' : (ROUTES.find((r) => r.id === activeTab)?.title ?? '');
    const base = isEn ? 'Sanctuary Codex | D2R Database' : '聖休亞瑞典藏中樞 | D2R Sanctuary Codex';
    if (itemId) return; // 單品網址的標題由該頁自己設定（用單品名稱）
    document.title = activeTab === 'overview' || !label ? base : `${label} | ${base}`;
  }, [activeTab, isEn, itemId]);

  // Global hotkey 'Q' or '/' to open search modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input/textarea
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return;
      }

      if (e.key === 'q' || e.key === 'Q' || e.key === '/' || (e.ctrlKey && e.key === 'k')) {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNavigate = (tab: string, query?: string, runeNumber?: number, node?: string, item?: string) => {
    const effectiveTab = tab === 'sets' ? 'items' : tab;
    // 沒帶搜尋字串的導覽（側欄、首頁磚）要清掉上一次跨頁帶來的搜尋字串，否則各清單頁會帶著舊關鍵字重新載入
    const next: NavState = { tab: effectiveTab, query: query ?? '', node: node ?? (tab === 'sets' ? 's' : undefined), runeNumber, cls: navRef.current.cls, item };
    // 已在方塊工坊某個分類（#cube-socket 等）再點「方塊工坊」：導覽狀態相同，但仍要回到無 hash 的總目錄
    const leaveCubeHash = effectiveTab === 'cube' && window.location.hash !== '';
    // 底材寶典同理（#base-armor-body 等再點「底材寶典」回總目錄）；帶搜尋字串的同一筆導覽不清 hash，停在原本打開的那一件
    const leaveBasesHash = effectiveTab === 'bases' && !query && window.location.hash !== '';
    if (!sameNav(navRef.current, next) || leaveCubeHash || leaveBasesHash) {
      // 離開之前先把目前這一筆的捲動位置存進去，按上一頁時回到原本看的位置
      window.history.replaceState({ ...(window.history.state ?? {}), [NAV_KEY]: navRef.current, scrollY: window.scrollY }, '');
      window.history.pushState({ [NAV_KEY]: next }, '', pathForTab(effectiveTab, item));
    }
    applyNav(next);
    // pushState 不會觸發 hashchange / popstate：通知方塊工坊重新讀取網址
    if (effectiveTab === 'cube') window.dispatchEvent(new Event(CUBE_NAV_EVENT));
    if (effectiveTab === 'bases') window.dispatchEvent(new Event(BASES_NAV_EVENT));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleItemOrRunewordNavigate = async (rawName: string) => {
    const cleanName = rawName.replace(/[【】]/g, '').trim();
    // 比對用的資料表很大，點了連結才載入
    const [{ normalizeItemQuery }, { RUNEWORDS_DATA }] = await Promise.all([import('./utils/itemQueryNormalizer'), import('./data/runewords')]);
    const normalized = normalizeItemQuery(cleanName);

    if (normalized) {
      handleNavigate(normalized.targetTab, normalized.name);
      return;
    }

    const isRuneword = RUNEWORDS_DATA.some(
      (rw) => rw.name.includes(cleanName) || cleanName.includes(rw.name)
    );

    if (isRuneword) {
      handleNavigate('runewords', cleanName);
    } else {
      handleNavigate('items', cleanName);
    }
  };

  const handleSelectSearchResult = (
    targetTab: string,
    _itemId: string,
    itemTitle?: string,
    runeNumber?: number
  ) => {
    handleNavigate(targetTab, itemTitle, runeNumber);
  };

  const handleCheckClassBreakpoints = (className: string) => {
    setSelectedInitialClass(className);
    handleNavigate('breakpoints');
  };

  return (
    <div className="min-h-screen bg-sanctuary-950 text-sanctuary-100 flex flex-col font-sans selection:bg-d2-unique/25 selection:text-d2-unique">
      {/* 鍵盤使用者：Tab 第一站，直接跳到主要內容 */}
      <a
        // 頁面有 <base href>，單純的 "#main-content" 會解析成網站根目錄；用目前的路徑組出完整連結，開新分頁、複製連結與 JS 尚未載入時按 Enter 才會指對地方
        href={`${window.location.pathname}${window.location.search}#main-content`}
        onClick={(e) => { e.preventDefault(); const m = document.getElementById('main-content'); m?.focus(); m?.scrollIntoView({ block: 'start' }); }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-3 focus:rounded-lg focus:bg-sanctuary-900 focus:text-d2-unique focus:border focus:border-d2-gold"
      >
        {t('跳到主要內容', 'Skip to main content')}
      </a>
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={(t) => handleNavigate(t)}
        onOpenSearch={() => setIsSearchOpen(true)}
      />

      <div className="flex-1 flex min-w-0">
      <SideNav activeTab={activeTab} setActiveTab={(t) => handleNavigate(t)} />
      {/* Main Content Area */}
      <main id="main-content" tabIndex={-1} style={sceneVars(activeTab, sceneAct)} className="d2-scene focus:outline-none scroll-mt-14 flex-1 min-w-0 pb-16 lg:pb-0 min-h-[calc(100svh-3.5rem)]">
        <Suspense fallback={<PageSkeleton />}>
        {activeTab === 'overview' && (
          <div>
            <HeroSection onNavigateTab={(tab) => handleNavigate(tab)} onOpenSearch={() => setIsSearchOpen(true)} classId={homeClassId} onSelectClass={setHomeClassId} />
            <ClassShowcase
              classId={homeClassId}
              onCheckBreakpoints={handleCheckClassBreakpoints}
              onExploreSkills={(cls) => {
                setSelectedInitialClass(cls);
                handleNavigate('skills');
              }}
              onExploreBuilds={(cls, build) => {
                setSelectedInitialClass(cls);
                setPlannerSubMode('armory');
                setSimInitialTab('stats');
                handleNavigate('planner', build);
              }}
              onNavigateItem={handleItemOrRunewordNavigate}
            />
            <CategoryGrid onNavigateTab={(tab, node) => handleNavigate(tab, undefined, undefined, node)} />
            <DLCReign 
              onExploreDLCItems={() => handleNavigate('runewords')}
              onNavigateToRuneword={(rw) => handleNavigate('runewords', rw)}
              onNavigateItem={handleItemOrRunewordNavigate}
            />
          </div>
        )}

        {activeTab === 'characters' && (
          <CharacterGuide 
            onNavigateToSkills={(cls) => {
              setSelectedInitialClass(cls);
              handleNavigate('skills');
            }}
            onNavigateToBreakpoints={(cls) => {
              setSelectedInitialClass(cls);
              handleNavigate('breakpoints');
            }}
            onNavigateToPlanner={(cls, build) => {
              setSelectedInitialClass(cls);
              if (build) { setPlannerSubMode('armory'); setSimInitialTab('stats'); }
              handleNavigate('planner', build);
            }}
            onNavigateToRunewords={handleItemOrRunewordNavigate}
            onNavigateToItems={handleItemOrRunewordNavigate}
          />
        )}
        {activeTab === 'skills' && <SkillPlanner initialClass={selectedInitialClass} />}
        {activeTab === 'runewords' && (
          <RunewordFinder 
            initialQuery={targetQuery}
            initialItemId={itemId}
            onOpenItem={(id) => handleNavigate('runewords', undefined, undefined, undefined, id)}
            onNavigateToRune={(n) => handleNavigate('runes', undefined, n)}
            onNavigateToBase={(base) => handleNavigate('bases', base)}
            onNavigatePatches={() => handleNavigate('patches')}
          />
        )}
        {activeTab === 'items' && (
          <ItemCompendium 
            initialQuery={targetQuery}
            initialNode={itemsNode}
            initialItemId={itemId}
            onOpenItem={(id) => handleNavigate('items', undefined, undefined, undefined, id)}
            onNavigateToBase={(base) => handleNavigate('bases', base)}
            onNavigatePatches={() => handleNavigate('patches')}
          />
        )}
        {activeTab === 'props' && (
          <PropCompendium 
            onNavigateToRunes={() => handleNavigate('runes')}
            onNavigateToCube={() => handleNavigate('cube')}
            onNavigateToRunewords={(rw) => handleNavigate('runewords', rw)}
          />
        )}
        {activeTab === 'bases' && (
          <BaseItemGuide 
            initialQuery={targetQuery}
            onNavigateToRuneword={handleItemOrRunewordNavigate}
          />
        )}
        {activeTab === 'quests' && <QuestGuide />}
        {activeTab === 'runes' && (
          <RuneCompendium 
            targetRuneNumber={targetRuneNumber}
            onNavigateToRuneword={(rw) => handleNavigate('runewords', rw)}
          />
        )}
        {activeTab === 'cube' && (
          <CubeLab 
            initialQuery={targetQuery}
            onNavigateToRune={(n) => handleNavigate('runes', undefined, n)}
          />
        )}
        {activeTab === 'breakpoints' && (
          <BreakpointTable initialClass={selectedInitialClass} />
        )}
        {activeTab === 'areas' && <AreaGuide />}
        {activeTab === 'farming' && <FarmingScenes />}
        {activeTab === 'upgrades' && <UniqueUpgrades />}
        {activeTab === 'monsters' && <MonsterCompendium initialQuery={targetQuery} />}
        {activeTab === 'affixes' && <AffixCompendium initialQuery={targetQuery} />}
        {activeTab === 'shrines' && <ShrineCompendium initialQuery={targetQuery} />}
        {activeTab === 'experience' && <ExperienceTable />}
        {activeTab === 'leveling' && <LevelingScenes />}
        {activeTab === 'patches' && <PatchNotes onOpenItem={(tab, id) => handleNavigate(tab, undefined, undefined, undefined, id)} />}
        {activeTab === 'about' && <SourcesPage />}
        {activeTab === 'mercenaries' && (
          <MercenaryGuide
            onNavigateItem={handleItemOrRunewordNavigate}
            onNavigateToSimulator={(_tier, classCode) => {
              if (classCode && CLASS_ZH[classCode]) {
                setSelectedInitialClass(CLASS_ZH[classCode]);
              }
              setPlannerSubMode('armory');
              setSimInitialTab('merc');
              handleNavigate('planner');
            }}
          />
        )}
        {activeTab === 'valuation' && <ValuationGuide />}
        {activeTab === 'uber' && <UberBossGuide />}
        {activeTab === 'grail' && <HolyGrailTracker onOpenItem={(id) => handleNavigate('items', undefined, undefined, undefined, id)} />}
        {activeTab === 'planner' && (
          <div className="space-y-4">
            <div className="max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 flex flex-wrap items-end justify-between gap-3">
              <h1 className="d2-h1 text-balance min-w-0">
                {plannerSubMode === 'armory'
                  ? t('1:1 配裝模擬器', 'Armory Planner')
                  : t('配裝筆記工坊', 'Legacy Build Notes')}
              </h1>
              <button
                type="button"
                onClick={() => setPlannerSubMode(plannerSubMode === 'armory' ? 'notes' : 'armory')}
                className="d2-btn font-normal text-sanctuary-200"
                title={plannerSubMode === 'armory'
                  ? t('查看舊版純文字流派筆記清單（保留原存檔）', 'Open legacy text-only build notes (preserves old notes)')
                  : t('返回 1:1 全息配裝模擬器', 'Back to 1:1 Armory Simulator')}
              >
                {plannerSubMode === 'armory'
                  ? t('舊版純文字筆記 ↗', 'Legacy Build Notes ↗')
                  : t('← 返回 1:1 配裝模擬器', '← Back to Armory Simulator')}
              </button>
            </div>

            {plannerSubMode === 'armory' ? (
              <Suspense fallback={<PageSkeleton />}>
                <SimulatorV2 initialBuild={targetQuery} initialClass={selectedInitialClass} initialTab={simInitialTab} onNavigateItem={handleItemOrRunewordNavigate} onClassChange={setSelectedInitialClass} />
              </Suspense>
            ) : (
              <BuildPlanner 
                onNavigateToSkills={(cls) => {
                  setSelectedInitialClass(cls);
                  handleNavigate('skills');
                }}
                onNavigateItem={handleItemOrRunewordNavigate}
              />
            )}
          </div>
        )}
        </Suspense>
      </main>
      </div>

      {/* Search Modal */}
      {searchLoaded && (
        <Suspense fallback={null}>
          <SearchModal
            isOpen={isSearchOpen}
            onClose={() => setIsSearchOpen(false)}
            onSelectResult={handleSelectSearchResult}
          />
        </Suspense>
      )}

      {/* Mobile Bottom Dock */}
      <MobileNav
        activeTab={activeTab}
        setActiveTab={(t) => handleNavigate(t)}
        onOpenSearch={() => setIsSearchOpen(true)}
      />

      {/* 浮動返回頂端按鈕 (帶環形滾動進度條與快速搜尋) */}
      {activeTab !== 'planner' && <BackToTop onOpenSearch={() => setIsSearchOpen(true)} />}

      {/* Global Footer */}
      <Footer onNavigate={(tab) => handleNavigate(tab)} />
    </div>
  );
};

export const App: React.FC = () => (
  <LanguageProvider>
    <AppContent />
  </LanguageProvider>
);

export default App;
