import React, { useId, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

/** 手機上把搜尋以外的條件收在「篩選」按鈕後面，第一屏就看得到清單；sm 以上照常攤開在同一列。`active` 為已套用的條件數 */
export const MoreFilters: React.FC<{ active: number; children: React.ReactNode }> = ({ active, children }) => {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="d2-field inline-flex shrink-0 items-center gap-2 text-sanctuary-200 sm:hidden">
        <SlidersHorizontal className="h-4 w-4 text-d2-gold" aria-hidden="true" />
        {t('篩選', 'Filters')}
        {active > 0 && <span className="font-bold text-d2-gold">{active}<span className="sr-only">{t(' 項已套用', ' active')}</span></span>}
      </button>
      <div id={id} className={open ? 'contents' : 'hidden sm:contents'}>{children}</div>
    </>
  );
};
