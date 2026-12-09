import React, { useState, useEffect, useRef } from 'react';
import { Play, Sparkles, ArrowRight, X, Search } from 'lucide-react';
import portalSummary from '../../data/codex/portalSummary.json';
import meta from '../../data/game/meta.json';
import { useLanguage } from '../../context/LanguageContext';

// 與首頁分類磚共用預先產生的小摘要，不在首頁載入百科大資料。
const runewordCount = portalSummary.gearTiles.find((tile) => tile.id === 'runewords')!.count;
const { classCount: skillClassCount, treeCount: skillTreeCount } = portalSummary.skills;

interface HeroSectionProps {
  onNavigateTab: (tab: string) => void;
  onOpenSearch: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigateTab, onOpenSearch }) => {
  const { t, isEn } = useLanguage();
  const [showVideoModal, setShowVideoModal] = useState(false);

  const videoRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!showVideoModal) return;
    const dialog = videoRef.current;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [showVideoModal]);

  return (
    <section className="relative overflow-hidden pt-8 pb-10 md:pt-10 md:pb-12 border-b border-sanctuary-800">
      {/* Background Decorative Layer */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-d2-fire/10 rounded-full blur-[140px] opacity-60" />
        <div className="absolute top-20 -left-20 w-80 h-80 bg-d2-unique/5 rounded-full blur-[100px]" />
        <div className="absolute top-40 -right-20 w-80 h-80 bg-d2-blood/10 rounded-full blur-[100px]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Top Announcement Pill */}
        <div className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-3 py-1.5 rounded-2xl sm:rounded-full bg-sanctuary-900 border border-d2-unique/30 text-xs text-d2-unique mb-4 shadow-glow-gold/40">
          <Sparkles aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
          <span className="font-semibold tracking-wide">
            {isEn ? (
              <>
                DLC <span className="whitespace-nowrap">REIGN OF THE WARLOCK</span>{' '}
                <span className="whitespace-nowrap">Included</span>
              </>
            ) : (
              <>
                DLC《術士軍臨》 <span className="whitespace-nowrap">REIGN OF THE WARLOCK</span>{' '}
                <span className="whitespace-nowrap">全新收錄</span>
              </>
            )}
          </span>
          <span className="inline-flex items-center gap-2 whitespace-nowrap sm:border-l sm:border-sanctuary-700 sm:pl-2">
            <span className="text-sanctuary-400 font-mono whitespace-nowrap">
              {t('網站 v2.6+', 'Site v2.6+')}
            </span>
            <span className="text-sanctuary-300 font-mono border-l border-sanctuary-700 pl-2 whitespace-nowrap">
              {t(`遊戲資料 ${meta.gameVersion}`, `Game Data ${meta.gameVersion}`)}
            </span>
          </span>
        </div>

        {/* Hero Title */}
        <h1 className={`font-diablo text-3xl sm:text-5xl lg:text-5xl font-extrabold tracking-wider text-sanctuary-100 max-w-4xl mx-auto leading-tight text-balance ${isEn ? 'min-h-[3lh] sm:min-h-[2lh]' : ''}`}>
          {isEn ? 'The Fate of Sanctuary, ' : <>聖休亞瑞的<span className="whitespace-nowrap">命運，</span></>}
          <span className="whitespace-nowrap bg-gradient-to-r from-d2-unique via-amber-200 to-d2-fire bg-clip-text text-transparent drop-shadow-sm">
            {isEn ? 'In Your Hands' : '由你執掌'}
          </span>
        </h1>

        <p className="mt-4 text-sm sm:text-base text-sanctuary-300 max-w-2xl mx-auto font-sans leading-relaxed">
          {t(
            '歷久不衰的動作角色扮演傳奇。打造專屬於你的極速查裝工具、符文之語配裝矩陣、FCR/FHR 幀數斷點計算機與聖杯打寶挑戰追蹤器。',
            'The timeless ARPG legend. Featuring build armory simulator, runeword matrix, breakpoint calculators, and Holy Grail drop tracker.'
          )}
        </p>

        <button
          type="button"
          onClick={onOpenSearch}
          className="mt-6 mx-auto w-full max-w-2xl flex items-center gap-3 rounded-2xl border border-d2-unique/50 bg-sanctuary-900 px-4 sm:px-5 py-4 text-left shadow-glow-gold hover:border-d2-gold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-d2-gold focus-visible:outline-offset-4"
        >
          <Search aria-hidden="true" className="w-5 h-5 text-d2-unique shrink-0" />
          <span className="flex-1 text-sm sm:text-base text-sanctuary-200">{t('搜尋資料庫', 'Search Database')}</span>
          <kbd className="rounded border border-sanctuary-700 px-2 py-1 text-xs text-d2-unique">Q /</kbd>
          <ArrowRight aria-hidden="true" className="w-4 h-4 text-sanctuary-400" />
        </button>

        <nav aria-label={t('快速任務', 'Quick tasks')} className="mt-3 flex flex-wrap justify-center gap-2">
          {[['items', '查裝備', 'Find equipment'], ['runewords', '找符文之語', 'Find runewords'], ['planner', '調整配裝', 'Plan a build'], ['farming', '查打寶地點', 'Find farming areas']].map(([id, zh, en]) => <button key={id} type="button" onClick={() => onNavigateTab(id)} className="rounded-lg border border-sanctuary-700 px-3 min-h-11 text-sm text-sanctuary-200 hover:border-d2-gold focus-visible:outline">{t(zh, en)}</button>)}
        </nav>
        {/* Action CTAs */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => onNavigateTab('skills')}
            className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-d2-gold to-amber-500 hover:from-amber-400 hover:to-d2-gold text-sanctuary-950 font-bold text-sm tracking-wide shadow-glow-gold transition-all duration-200 hover:scale-[1.02]"
          >
            <Sparkles className="w-4 h-4 text-sanctuary-950" />
            <span>{t('職業技能樹模擬器', 'Skill Trees Simulator')}</span>
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>

          <button
            onClick={() => onNavigateTab('runewords')}
            className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-sanctuary-900 hover:bg-sanctuary-850 border border-sanctuary-750 text-d2-unique font-medium text-sm transition-all duration-200 hover:scale-[1.02]"
          >
            <span>{t(`符文之語（${runewordCount} 組）`, `Runewords (${runewordCount})`)}</span>
          </button>

          <button
            onClick={() => onNavigateTab('bases')}
            className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-sanctuary-900 hover:bg-sanctuary-850 border border-sanctuary-750 text-d2-socket font-medium text-sm transition-all duration-200 hover:scale-[1.02]"
          >
            <span>{t('頂級底材寶典', 'Base Items Guide')}</span>
          </button>

          <button
            onClick={() => onNavigateTab('quests')}
            className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-sanctuary-900 hover:bg-sanctuary-850 border border-sanctuary-750 text-sanctuary-200 font-medium text-sm transition-all duration-200 hover:scale-[1.02]"
          >
            <span>{t('全章節任務', 'All Quests & Events')}</span>
          </button>

          <button
            onClick={() => setShowVideoModal(true)}
            className="flex items-center gap-2 px-4 py-3.5 rounded-xl bg-sanctuary-950 hover:bg-sanctuary-900 border border-sanctuary-800 text-sanctuary-400 hover:text-white text-sm transition-all duration-200"
          >
            <Play className="w-4 h-4 text-d2-fire fill-d2-fire" />
            <span>{t('宣傳影片', 'Official Trailer')}</span>
          </button>
        </div>

        {/* Feature Stat Matrix */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-4xl mx-auto pt-6 border-t border-sanctuary-800/60">
          <div className="p-4 rounded-xl bg-sanctuary-900/50 border border-sanctuary-800">
            <div className="font-diablo text-2xl font-bold text-d2-gold">
              {t(`${skillTreeCount} 系技能樹`, `${skillTreeCount} Skill Trees`)}
            </div>
            <div className="text-xs text-sanctuary-400 mt-1">
              {t(`${skillClassCount} 職業技能資料・110 點配點`, `${skillClassCount} Classes · 110 Points Budget`)}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-sanctuary-900/50 border border-sanctuary-800">
            <div className="font-diablo text-2xl font-bold text-d2-unique">
              {t(`${runewordCount} 組`, `${runewordCount} Runewords`)}
            </div>
            <div className="text-xs text-sanctuary-400 mt-1">
              {t('已收錄符文之語・與寶典同步', 'Complete Runewords Database')}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-sanctuary-900/50 border border-sanctuary-800">
            <div className="font-diablo text-2xl font-bold text-d2-socket">
              {t('27 任務', '27 Quests')}
            </div>
            <div className="text-xs text-sanctuary-400 mt-1">
              {t('永久+12技能/+15屬性/+30全抗', 'Permanent +12 Skills / +15 Stats / +30 Res')}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-sanctuary-900/50 border border-sanctuary-800">
            <div className="font-diablo text-2xl font-bold text-d2-fire">
              {t('4 大事件', '4 Endgame Events')}
            </div>
            <div className="text-xs text-sanctuary-400 mt-1">
              {t('紅門六王·地表大菠蘿·牛關·TZ', 'Uber Tristram · D-Clone · Cow · TZ')}
            </div>
          </div>
        </div>

        {/* Platforms Badges */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs text-sanctuary-400">
          <span className="text-sanctuary-500 uppercase tracking-widest font-mono text-[11px]">
            {t('支援平台:', 'Platforms:')}
          </span>
          <span className="px-2.5 py-1 rounded bg-sanctuary-900/80 border border-sanctuary-800">PC (Battle.net & Steam)</span>
          <span className="px-2.5 py-1 rounded bg-sanctuary-900/80 border border-sanctuary-800">PlayStation 5 | PS4</span>
          <span className="px-2.5 py-1 rounded bg-sanctuary-900/80 border border-sanctuary-800">Xbox Series X|S | Xbox One</span>
          <span className="px-2.5 py-1 rounded bg-sanctuary-900/80 border border-sanctuary-800">Nintendo Switch</span>
        </div>
      </div>

      {/* Video Modal (Blizzard Official Trailer) */}
      {showVideoModal && (
        <dialog
          ref={videoRef}
          aria-labelledby="portal-video-title"
          onCancel={(e) => { e.preventDefault(); setShowVideoModal(false); }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowVideoModal(false); }}
          className="m-auto w-[calc(100%-2rem)] max-w-4xl max-h-[90dvh] overflow-y-auto p-0 bg-transparent text-sanctuary-100 backdrop:bg-black/90 backdrop:backdrop-blur-md"
        >
          <div className="relative w-full max-w-4xl bg-sanctuary-950 border border-sanctuary-700 rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-sanctuary-800 bg-sanctuary-900">
              <span id="portal-video-title" className="font-diablo font-bold text-d2-unique text-base">
                {t('《暗黑破壞神 II：獄火重生》實機展示影片', 'Diablo II: Resurrected Official Trailer')}
              </span>
              <button
                autoFocus
                aria-label={t('關閉影片', 'Close video')}
                onClick={() => setShowVideoModal(false)}
                className="shrink-0 p-3 rounded-lg text-sanctuary-400 hover:text-white hover:bg-sanctuary-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-d2-gold"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video w-full">
              <iframe
                src="https://www.youtube-nocookie.com/embed/iKMh4dRPXa8?autoplay=1"
                title="Diablo II Resurrected Trailer"
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </dialog>
      )}
    </section>
  );
};
