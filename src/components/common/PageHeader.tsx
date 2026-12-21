import React from 'react';
import { HeadingText } from './HeadingText';
import { useLanguage } from '../../context/LanguageContext';

interface PageTitleProps {
  icon: React.ReactNode;
  title: string;
  /** 說明：英文介面顯示；中文介面標題即可辨識，不再佔第一屏（keepDesc 例外） */
  desc?: string;
  /** 英文介面標題上方的小標 */
  eyebrow?: string;
  headingTag?: 'h1' | 'h2';
  keepDesc?: boolean;
}

/** 頁面標題：圖示加骨白標題一行。全站分頁共用 */
export const PageTitle: React.FC<PageTitleProps> = ({ icon, title, desc, eyebrow, headingTag = 'h1', keepDesc }) => {
  const { isEn } = useLanguage();
  const Tag = headingTag;
  return (
    <div className="min-w-0">
      {isEn && eyebrow && <div className="text-xs text-sanctuary-400 mb-1">{eyebrow}</div>}
      <Tag className="font-diablo text-[1.625rem] sm:text-[2.125rem] font-bold leading-tight text-sanctuary-100 flex items-center gap-3 min-w-0 text-balance">
        <span className="shrink-0">{icon}</span>
        <span className="min-w-0 flex-1"><HeadingText text={title} /></span>
      </Tag>
      {desc && (isEn || keepDesc) && <p className="text-sm text-sanctuary-400 mt-1 max-w-3xl">{desc}</p>}
    </div>
  );
};

/** 標題列：左標題、右側放筆數或子分頁切換 */
export const PageHeader: React.FC<PageTitleProps & { right?: React.ReactNode }> = ({ right, ...title }) => (
  <div className="d2-fade-in flex flex-col md:flex-row md:items-center justify-between gap-x-6 gap-y-3">
    <PageTitle {...title} />
    {right}
  </div>
);
