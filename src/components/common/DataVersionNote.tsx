import React from 'react';
import meta from '../../data/game/meta.json';
import { useLanguage } from '../../context/LanguageContext';
import { pathForTab } from '../../utils/routes';

export const DataVersionNote: React.FC<{ calculation?: boolean }> = ({ calculation = false }) => {
  const { t } = useLanguage();
  return <aside className="mb-4 rounded-lg border border-sanctuary-700 bg-sanctuary-900/70 p-3 text-xs leading-relaxed text-sanctuary-300" aria-label={t('資料版本依據', 'Data version reference')}>
    <strong className="text-sanctuary-100">{calculation ? t('計算採用', 'Calculations use') : t('基本數值採用', 'Base stats use')} {meta.gameVersion}</strong>
    <span> · {t('資料產生日期', 'Data generated')} {meta.generatedAt}</span>
    <p>{t('3.4／天梯第 16 季的調整預覽另列，尚未套用至這組基本數值或配裝計算。', 'Patch 3.4 / Ladder Season 16 adjustments are shown separately and are not applied to these base stats or build calculations.')}</p>
    <a className="text-d2-gold underline underline-offset-2" href={pathForTab('patches')}>{t('查看版本改動', 'View patch changes')}</a>
    <span aria-hidden="true"> · </span>
    <a className="text-d2-gold underline underline-offset-2" href={pathForTab('about')}>{t('資料來源與適用範圍', 'Sources and scope')}</a>
  </aside>;
};
