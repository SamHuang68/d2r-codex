import React from 'react';
import { HeadingText } from './HeadingText';
import { useLanguage } from '../../context/LanguageContext';

interface PageTitleProps {
  title: string;
  /** 說明：英文介面顯示；中文介面標題即可辨識，不再佔第一屏（keepDesc 例外） */
  desc?: string;
  /** 英文介面標題上方的小標 */
  eyebrow?: string;
  headingTag?: 'h1' | 'h2';
  keepDesc?: boolean;
}

/** 頁面標題：骨白標題一行。全站分頁共用 */
export const PageTitle: React.FC<PageTitleProps> = ({ title, desc, eyebrow, headingTag = 'h1', keepDesc }) => {
  const { isEn } = useLanguage();
  const Tag = headingTag;
  return (
    <div className="min-w-0">
      {isEn && eyebrow && <div className="text-xs text-sanctuary-200 mb-1 [text-shadow:0_1px_2px_#000,0_0_8px_#000]">{eyebrow}</div>}
      <Tag className="d2-h1 min-w-0 text-balance"><HeadingText text={title} /></Tag>
      {desc && (isEn || keepDesc) && <p className="text-sm text-sanctuary-200 mt-1 max-w-3xl [text-shadow:0_1px_2px_#000,0_0_6px_#000,0_0_12px_#000]">{desc}</p>}
    </div>
  );
};

/** 標題列：左標題、右側放筆數或子分頁切換 */
export const PageHeader: React.FC<PageTitleProps & { right?: React.ReactNode }> = ({ right, ...title }) => (
  <div className="d2-fade-in d2-head flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-3">
    <PageTitle {...title} />
    {right}
  </div>
);
