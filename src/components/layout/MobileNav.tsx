import React, { useEffect, useRef, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { GameIcon } from '../common/GameIcons';

import { NAV_GROUPS, isPlainLeftClick, tabHref } from './navConfig';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageToggle } from '../common/LanguageToggle';

interface MobileNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenSearch: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenSearch,
}) => {
  const { t } = useLanguage();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  // 抽屜開啟：焦點移到關閉鈕；Esc 關閉；Tab 在抽屜內循環；關閉後焦點回到「全站功能」鈕
  useEffect(() => {
    if (isDrawerOpen) {
      wasOpen.current = true;
      closeRef.current?.focus();
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') { setIsDrawerOpen(false); return; }
        if (e.key !== 'Tab' || !drawerRef.current) return;
        const f = Array.from(drawerRef.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled])')).filter((el) => el.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      };
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    }
    if (wasOpen.current) { wasOpen.current = false; toggleRef.current?.focus(); }
    return undefined;
  }, [isDrawerOpen]);

  // 底部快捷直達鍵 (最常用的 5 大模組)
  const quickTabs = [
    { id: 'overview', label: '主頁', labelEn: 'Home', icon: <GameIcon name="gate" className="w-5 h-5" /> },
    { id: 'characters', label: '英雄', labelEn: 'Heroes', icon: <GameIcon name="helm" className="w-5 h-5 text-d2-fire" /> },
    { id: 'skills', label: '技能樹', labelEn: 'Skills', icon: <GameIcon name="tree" className="w-5 h-5 text-d2-gold" /> },
    { id: 'runewords', label: '符文語', labelEn: 'Runewords', icon: <GameIcon name="rune" className="w-5 h-5 text-d2-unique" /> },
    { id: 'items', label: '裝備', labelEn: 'Items', icon: <GameIcon name="sword" className="w-5 h-5 text-d2-unique" /> },
  ];

  // 全站 21 大功能完整分類模組（與桌面側邊欄共用同一份設定）
  const allModules = NAV_GROUPS;

  const handleSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    setIsDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* 底部浮動導航條 (Mobile Dock) */}
      <nav aria-label={t('快速導覽', 'Quick navigation')} className="lg:hidden fixed bottom-0 left-0 right-0 z-40 d2-stone border-t border-sanctuary-600 px-1 grid grid-cols-7 items-stretch safe-area-pb">
        {quickTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <a
              key={tab.id}
              href={tabHref(tab.id)}
              onClick={(e) => { if (!isPlainLeftClick(e)) return; e.preventDefault(); handleSelectTab(tab.id); }}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-14 min-w-0 pt-1.5 px-0.5 rounded-xl transition-all duration-150 shrink-0 ${
                isActive
                  ? 'text-amber-200 font-bold shadow-[inset_0_3px_0_#d2b877]'
                  : 'text-sanctuary-300 hover:text-amber-200'
              }`}
            >
              {tab.icon}
              <span className="text-[13px] leading-5 whitespace-nowrap">{t(tab.label, tab.labelEn)}</span>
            </a>
          );
        })}

        {/* 更多模組抽屜切換鍵 */}
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={isDrawerOpen}
          aria-controls="mobile-drawer"
          onClick={() => setIsDrawerOpen(!isDrawerOpen)}
          className={`flex flex-col items-center justify-center min-h-14 min-w-0 pt-1.5 px-0.5 rounded-xl transition-all duration-150 shrink-0 ${
            isDrawerOpen ? 'text-d2-gold font-bold' : 'text-sanctuary-300 hover:text-amber-200'
          }`}
        >
          {isDrawerOpen ? <X className="w-5 h-5 text-d2-gold" /> : <Menu className="w-5 h-5" />}
          <span className="text-[13px] leading-5 whitespace-nowrap">{t('全站功能', 'Menu')}</span>
        </button>

        {/* 全域快速搜尋按鈕 */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex flex-col items-center justify-center min-h-14 min-w-0 pt-1.5 px-0.5 text-d2-unique rounded-xl shrink-0"
        >
          <Search aria-hidden="true" className="w-5 h-5" />
          <span className="text-[13px] leading-5 whitespace-nowrap font-bold">{t('搜尋', 'Search')}</span>
        </button>
      </nav>

      {/* 全功能清單抽屜面板 (Mobile Drawer) */}
      {isDrawerOpen && (
        <div id="mobile-drawer" ref={drawerRef} role="dialog" aria-label={t('全站功能選單', 'Site menu')} className="lg:hidden fixed inset-0 z-30 bg-black/80 flex flex-col justify-end animate-fade-in">
          <div 
            className="flex-1"
            onClick={() => setIsDrawerOpen(false)}
          />

          <div className="bg-sanctuary-950 border-t border-sanctuary-600 max-h-[80vh] overflow-y-auto p-5 pb-24 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-sanctuary-800 pb-3">
              <div>
                <div className="font-brand text-lg font-bold text-d2-gold">Sanctuary Codex</div>
              </div>
              <div className="flex items-center gap-2">
                <LanguageToggle />
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  aria-label={t('關閉選單', 'Close menu')}
                  className="w-11 h-11 border border-sanctuary-600 flex items-center justify-center text-sanctuary-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 模組分類網格 */}
            <div className="space-y-5">
              {allModules.map((cat, cIdx) => (
                <div key={cIdx} className="space-y-2">
                  <div className="font-diablo font-bold text-d2-gold border-b border-sanctuary-700 pb-1.5">
                    {t(cat.category, cat.categoryEn)}
                  </div>
                  <div className="grid grid-cols-2 gap-x-4">
                    {cat.items.map((item) => {
                      const isCurrent = activeTab === item.id;
                      const label = t(item.label, item.labelEn);
                      const desc = t(item.desc, item.descEn);
                      return (
                        <a
                          key={item.id}
                          href={tabHref(item.id)}
                          onClick={(e) => { if (!isPlainLeftClick(e)) return; e.preventDefault(); handleSelectTab(item.id); }}
                          aria-current={isCurrent ? 'page' : undefined}
                          className={`min-h-12 py-1.5 flex items-center gap-2.5 text-left border-b border-sanctuary-800 ${isCurrent ? 'text-amber-200' : 'text-sanctuary-100 hover:text-amber-200'}`}
                        >
                          <span className="shrink-0 [&_img]:w-6 [&_img]:h-6">{item.icon}</span>
                          <span className="min-w-0">
                            <span className="block font-bold truncate">{label}</span>
                            <span className="block text-xs text-sanctuary-400 line-clamp-2">{desc}</span>
                          </span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
