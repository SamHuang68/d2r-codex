import React, { useState, useEffect, useRef } from 'react';
import { Play, X, Search } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { CHARACTER_CLASSES_DATA } from '../../data/classes';
import { getClassImage, getClassImageSrcSet } from '../../utils/classImages';
import { isPlainLeftClick, tabHref } from '../layout/navConfig';

interface HeroSectionProps {
  onNavigateTab: (tab: string) => void;
  onOpenSearch: () => void;
  classId: string;
  onSelectClass: (id: string) => void;
}

/** 營火前的站位：左右身形交錯，術士（新職業）與聖騎士居中 */
const LINEUP = ['amazon', 'sorceress', 'necromancer', 'paladin', 'warlock', 'barbarian', 'druid', 'assassin'];

const QUICK_TASKS: [string, string, string][] = [
  ['items', '查裝備', 'Find equipment'],
  ['runewords', '找符文之語', 'Find runewords'],
  ['planner', '調整配裝', 'Plan a build'],
  ['farming', '查打寶地點', 'Find farming areas'],
];

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigateTab, onOpenSearch, classId, onSelectClass }) => {
  const { t, isEn } = useLanguage();
  const [showVideoModal, setShowVideoModal] = useState(false);
  const lineRef = useRef<HTMLDivElement>(null);

  // 手機上八人橫向捲動：進頁時先把目前選取的職業捲到中間
  useEffect(() => {
    const line = lineRef.current;
    const picked = line?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (line && picked && line.scrollWidth > line.clientWidth) line.scrollLeft = picked.offsetLeft - (line.clientWidth - picked.offsetWidth) / 2;
  }, []);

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
    <section className="d2-hero">
      <div className="relative z-10 grid gap-x-10 gap-y-3 lg:grid-cols-2 items-end px-[clamp(1rem,3vw,2.5rem)] pt-7 lg:pt-9">
        <h1 className="font-diablo text-[2rem] sm:text-[2.75rem] xl:text-[3.375rem] font-bold leading-[1.12] text-sanctuary-100">
          {isEn ? <>The Fate of Sanctuary, <span className="whitespace-nowrap">In Your Hands</span></> : <>聖休亞瑞的命運，<br />由你執掌</>}
        </h1>
        <div className="min-w-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="w-full flex items-center gap-3 min-h-14 border border-sanctuary-600 bg-[#080604] px-4 text-left text-base text-sanctuary-300 hover:border-d2-gold transition-colors"
          >
            <Search aria-hidden="true" className="w-5 h-5 text-d2-gold shrink-0" />
            <span className="flex-1">{t('搜尋資料庫', 'Search Database')}</span>
            <kbd className="border border-sanctuary-600 px-2 text-xs text-d2-gold">Q /</kbd>
          </button>
          <nav aria-label={t('快速任務', 'Quick tasks')} className="mt-1 flex flex-wrap gap-x-5">
            {QUICK_TASKS.map(([id, zh, en]) => (
              <a
                key={id}
                href={tabHref(id)}
                onClick={(e) => { if (!isPlainLeftClick(e)) return; e.preventDefault(); onNavigateTab(id); }}
                className="inline-flex items-center min-h-11 text-d2-gold hover:text-amber-200 underline underline-offset-[6px] decoration-sanctuary-600"
              >
                {t(zh, en)}
              </a>
            ))}
            <button type="button" onClick={() => setShowVideoModal(true)} className="inline-flex items-center gap-1.5 min-h-11 text-sanctuary-300 hover:text-amber-200">
              <Play aria-hidden="true" className="w-4 h-4" />
              {t('宣傳影片', 'Official Trailer')}
            </button>
          </nav>
        </div>
      </div>

      <div ref={lineRef} role="group" aria-label={t('選擇職業', 'Choose a class')} className="d2-lineup">
        {LINEUP.map((id) => {
          const cls = CHARACTER_CLASSES_DATA.find((c) => c.id === id);
          if (!cls) return null;
          return (
            <button key={id} type="button" aria-pressed={id === classId} onClick={() => onSelectClass(id)}>
              <img src={getClassImage(id)} srcSet={getClassImageSrcSet(id)} sizes="834px" width={834} height={470} alt="" decoding="async" draggable={false} />
              <b>{isEn ? cls.nameEn : cls.name}</b>
            </button>
          );
        })}
      </div>

      {/* Video Modal (Blizzard Official Trailer) */}
      {showVideoModal && (
        <dialog
          ref={videoRef}
          aria-labelledby="portal-video-title"
          onCancel={(e) => { e.preventDefault(); setShowVideoModal(false); }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowVideoModal(false); }}
          className="m-auto w-[calc(100%-2rem)] max-w-4xl max-h-[90dvh] overflow-y-auto p-0 bg-transparent text-sanctuary-100 backdrop:bg-black/90"
        >
          <div className="relative w-full max-w-4xl bg-sanctuary-950 border border-sanctuary-600 overflow-hidden">
            <div className="flex items-center justify-between gap-3 p-4 border-b border-sanctuary-700 d2-stone">
              <span id="portal-video-title" className="font-diablo font-bold text-base">
                {t('《暗黑破壞神 II：獄火重生》實機展示影片', 'Diablo II: Resurrected Official Trailer')}
              </span>
              <button
                autoFocus
                aria-label={t('關閉影片', 'Close video')}
                onClick={() => setShowVideoModal(false)}
                className="shrink-0 p-3 text-sanctuary-400 hover:text-white hover:bg-sanctuary-800"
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
