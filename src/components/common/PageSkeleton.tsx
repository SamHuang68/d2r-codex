import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

/**
 * 分頁延遲載入時的骨架：標題列 + 篩選列 + 卡片佔位。
 * 尺寸貼近真實內容（最小高度約一個視窗），載入完成時不會讓頁尾或內容跳動。
 * 「載入中…」文字以 sr-only 保留：讀屏軟體會唸出，冒煙測試／量測腳本也靠它判斷尚在載入。
 * 動畫只用 opacity，並在 prefers-reduced-motion 下關閉（見 index.css 的 .d2-skeleton）。
 */
export const PageSkeleton: React.FC = () => {
  const { t } = useLanguage();
  const label = t('載入中…', 'Loading…');
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 min-h-[calc(100vh-8rem)]"
    >
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">
        <div className="mb-5 space-y-2">
          <div className="d2-skeleton h-8 sm:h-9 w-2/3 max-w-sm rounded-md" />
          <div className="d2-skeleton h-4 w-full max-w-xl rounded" />
        </div>
        <div className="d2-skeleton h-11 w-full rounded-lg mb-5" />
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="rounded-xl border border-sanctuary-800 bg-sanctuary-900/40 p-4 space-y-3">
              <div className="d2-skeleton h-5 w-1/2 rounded" />
              <div className="d2-skeleton h-3.5 w-full rounded" />
              <div className="d2-skeleton h-3.5 w-5/6 rounded" />
              <div className="d2-skeleton h-3.5 w-2/3 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
