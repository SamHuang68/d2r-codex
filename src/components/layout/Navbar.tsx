import React from 'react';
import { ChevronsLeft, ChevronsRight, Search } from 'lucide-react';
import { GameIcon } from '../common/GameIcons';
import { NAV_GROUPS, ALL_NAV_MODULES, isPlainLeftClick, tabHref } from './navConfig';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageToggle } from '../common/LanguageToggle';
import { BackToTop } from '../common/BackToTop';
import { MusicControl } from '../common/MusicControl';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenSearch: () => void;
}

/** 頂部列：品牌、目前所在頁、語言切換、搜尋；桌面版的完整分頁導覽由 SideNav 提供 */
export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, onOpenSearch }) => {
  const { t } = useLanguage();
  const current = ALL_NAV_MODULES.find((m) => m.id === activeTab);
  const [scrollPercent, setScrollPercent] = React.useState(0);

  React.useEffect(() => {
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const currentY = window.scrollY || document.documentElement.scrollTop;
      setScrollPercent(total > 0 ? Math.min(100, Math.max(0, (currentY / total) * 100)) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 w-full d2-stone border-b border-black shadow-[inset_0_1px_0_rgba(235,214,160,0.06),0_1px_0_#4a3e27,0_10px_24px_-14px_#000]">
      <div className="px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <a
          href={tabHref('overview')}
          onClick={(e) => { if (!isPlainLeftClick(e)) return; e.preventDefault(); setActiveTab('overview'); }}
          className="flex items-center gap-2.5 cursor-pointer group shrink-0 min-h-11 min-w-11"
        >
          <GameIcon name="gate" priority className={activeTab === 'planner' ? 'w-7 h-7 min-[560px]:hidden' : 'w-7 h-7 min-[440px]:hidden'} />
          <span className={`${activeTab === 'planner' ? 'max-[559px]:hidden' : 'max-[439px]:hidden'} font-brand text-lg font-bold tracking-wide text-d2-gold group-hover:text-amber-200 transition-colors`}>Sanctuary Codex</span>
          <span className="sr-only">{t('回到主頁', 'Back to Home')}</span>
        </a>

        {current && (
          <button
            type="button"
            onClick={scrollToTop}
            className="hidden md:flex items-center gap-2 min-h-11 text-sm text-sanctuary-300 min-w-0 hover:text-d2-unique transition-colors cursor-pointer group rounded-lg"
            title={t('點擊回到頂端', 'Scroll to top')}
          >
            <span aria-hidden="true" className="text-sanctuary-500">/</span>
            <span className="group-hover:underline underline-offset-4 truncate">{t(current.label, current.labelEn)}</span>
          </button>
        )}

        <div className="flex items-center justify-end gap-2 flex-1 min-w-0">
          {activeTab === 'planner' && <BackToTop docked onOpenSearch={onOpenSearch} />}
          {/* 全域搜尋：桌面是一整條輸入框樣式，手機只留圖示 */}
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center justify-center md:justify-start gap-2.5 min-h-11 min-w-11 px-3 md:flex-1 md:max-w-md border border-sanctuary-600 bg-[#080604] shadow-[inset_0_2px_5px_#000] text-sm text-sanctuary-400 hover:border-d2-gold hover:text-sanctuary-200 transition-colors"
            title={t('按下 Q 或 / 鍵快速搜尋', 'Press Q or / to search')}
          >
            <Search aria-hidden="true" className="w-4 h-4 shrink-0 text-d2-gold" />
            <span className="sr-only md:hidden">{t('搜尋資料庫', 'Search Database')}</span>
            <span className="hidden md:inline flex-1 text-left truncate">{t('搜尋裝備、符文之語、怪物、場景', 'Search items, runewords, monsters, areas')}</span>
            <kbd aria-hidden="true" className="hidden md:inline border border-sanctuary-600 px-1.5 text-xs text-d2-gold">Q</kbd>
          </button>

          {/* 背景音樂開關（預設關閉） */}
          <MusicControl />

          {/* 中／英雙語切換按鈕 */}
          <LanguageToggle />

        </div>
      </div>
      {/* 頂部閱讀滾動進度條 */}
      <div
        className="absolute bottom-0 left-0 h-[2px] bg-d2-gold pointer-events-none"
        style={{ width: `${scrollPercent}%` }}
        role="progressbar"
        aria-label={t('閱讀進度', 'Reading progress')}
        aria-valuenow={Math.round(scrollPercent)}
        aria-valuemin={0}
        aria-valuemax={100}
      />
    </header>
  );
};

/** 桌面側邊導覽：5 組分頁全部常駐可見，純文字；收合後是一條窄圖示欄（偏好會記住） */
const COLLAPSE_KEY = 'sanctuary.sidenav.collapsed';
const readCollapsed = () => {
  try { return window.localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; }
};

export const SideNav: React.FC<{ activeTab: string; setActiveTab: (tab: string) => void }> = ({
  activeTab,
  setActiveTab,
}) => {
  const { t } = useLanguage();
  const [collapsed, setCollapsed] = React.useState<boolean>(readCollapsed);
  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { window.localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0'); } catch { /* 無痕或封鎖時略過 */ }
  };

  return (
    <aside aria-label={t('全站功能列', 'Site Navigation')} className={`hidden lg:block shrink-0 border-r border-black d2-stone d2-stone-side transition-[width] duration-150 ${collapsed ? 'w-11' : 'w-44'}`}>
      <nav
        aria-label={t('全站分頁', 'Site Tabs')}
        className={`sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto no-scrollbar pb-3`}
      >
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? t('展開側邊欄', 'Expand sidebar') : t('收合側邊欄', 'Collapse sidebar')}
          title={collapsed ? t('展開側邊欄', 'Expand sidebar') : t('收合側邊欄', 'Collapse sidebar')}
          className={`w-full flex items-center min-h-9 text-xs text-sanctuary-400 hover:text-amber-200 transition-colors ${collapsed ? 'justify-center' : 'gap-1.5 px-4'}`}
        >
          {collapsed ? (
            <ChevronsRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronsLeft className="w-4 h-4" />
              <span>{t('收合側邊欄', 'Collapse')}</span>
            </>
          )}
        </button>
        {NAV_GROUPS.map((group, gi) => (
          <div key={group.category} role="group" aria-label={t(group.category, group.categoryEn)} className={gi === 0 ? '' : collapsed ? 'mt-1 pt-1 border-t border-sanctuary-750' : 'mt-2'}>
            <div className={collapsed ? 'sr-only' : 'flex items-center gap-2 pl-[1.125rem] text-xs leading-5 text-sanctuary-400 whitespace-nowrap after:h-px after:flex-1 after:bg-gradient-to-r after:from-[#423623] after:to-transparent'}>
              {t(group.category, group.categoryEn)}
            </div>
            <div>
              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                const label = t(item.label, item.labelEn);
                const desc = t(item.desc, item.descEn);
                return (
                  <a
                    key={item.id}
                    href={tabHref(item.id)}
                    onClick={(e) => {
                      if (!isPlainLeftClick(e)) return;
                      e.preventDefault();
                      setActiveTab(item.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    title={collapsed ? `${label}：${desc}` : desc}
                    aria-label={label}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center min-h-[26px] [@media(min-height:980px)]:min-h-[30px] text-sm leading-6 text-left transition-colors ${collapsed ? 'justify-center' : 'px-[1.125rem]'} ${
                      isActive ? 'd2-picked font-bold' : 'text-sanctuary-300 hover:text-amber-200 hover:bg-white/[0.03]'
                    }`}
                  >
                    {collapsed ? item.icon : <span className="truncate">{label}</span>}
                  </a>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
};
