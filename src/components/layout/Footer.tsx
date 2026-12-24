import React from 'react';
import meta from '../../data/game/meta.json';
import { VALUE_SET } from '../../data/valueSet';
import { useLanguage } from '../../context/LanguageContext';

export const Footer: React.FC<{ onNavigate?: (tab: string) => void }> = ({ onNavigate }) => {
  const { isEn } = useLanguage();
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };
  return (
    <footer className="relative w-full d2-stone d2-foot border-t border-black pb-20 xl:pb-4 text-xs text-sanctuary-400">
      <div className="mx-auto max-w-[90rem] px-[clamp(1rem,3vw,2.5rem)] py-7 grid gap-x-10 gap-y-4 lg:grid-cols-[auto_1fr] lg:items-center">
        <div>
          <div className="font-diablo text-base font-bold text-sanctuary-100">{isEn ? 'SANCTUARY CODEX • DIABLO II ARCHIVE' : 'SANCTUARY CODEX • 聖休亞瑞典藏中樞'}</div>
          <div className="mt-1">{isEn ? 'Diablo II: Resurrected (D2R) Sanctuary Codex & Armor Simulator' : '暗黑破壞神 II：獄火重生 (D2R) 旗艦遊戲專頁與全功能速查手冊'}</div>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 lg:justify-end">
          <span title={isEn ? 'Simulator and codex values are generated from this game data version' : '模擬器與百科的數值由此版本的遊戲資料表產生'}>
            {isEn ? `Game Data Version ${meta.gameVersion} (Built ${meta.generatedAt})` : `遊戲資料版本 ${meta.gameVersion}（${meta.generatedAt} 產生）`}
            {VALUE_SET === 'nonladder' && (isEn ? ' · Item stats: Online Non-Ladder' : '・物品數值：線上非天梯')}
          </span>
          <span>{isEn ? 'Client-side Storage (LocalStorage)' : '純本地無痕存儲 (LocalStorage)'}</span>
          <span>{isEn ? 'Full Game Database (Offline Ready)' : '完整典藏資料庫 (離線支援)'}</span>
          <span>{isEn ? "Instant Search (HotKey 'Q')" : "秒級模糊檢索 (HotKey 'Q')"}</span>
          {onNavigate && (
            <button type="button" onClick={() => onNavigate('about')} className="min-h-11 text-d2-gold underline underline-offset-4 decoration-sanctuary-600 hover:decoration-d2-gold cursor-pointer">
              {isEn ? 'Sources & Copyright' : '資料來源與版權聲明'}
            </button>
          )}
          <button type="button" onClick={scrollToTop} className="min-h-11 text-d2-gold underline underline-offset-4 decoration-sanctuary-600 hover:decoration-d2-gold cursor-pointer" title={isEn ? 'Back to top (or press Home key)' : '回到頁面頂端 (或按 Home 鍵)'}>
            {isEn ? 'Back to Top' : '回到頂端'}
          </button>
        </div>
      </div>
    </footer>
  );
};
