import React from 'react';
import meta from '../../data/game/meta.json';
import { useLanguage } from '../../context/LanguageContext';
import { pathForTab } from '../../utils/routes';

export const DataVersionNote: React.FC<{ calculation?: boolean }> = ({ calculation = false }) => {
  const { t } = useLanguage();
  return <aside className={`text-xs text-sanctuary-400 ${calculation ? 'mb-4 px-4' : ''}`} aria-label={t('資料版本依據', 'Data version reference')}>
    <strong className="text-sanctuary-200">{calculation ? t('計算採用', 'Calculations use') : t('基本數值採用', 'Base stats use')} {meta.gameVersion}</strong>
    （{t('資料產生日期', 'Data generated')} {meta.generatedAt}）{' '}
    {t('3.4 版（天梯第 16 季）已上線，只影響天梯與離線模式；新值另列，還沒算進這組數值與配裝計算。', 'Patch 3.4 (Ladder Season 16) is live and only affects Ladder and Offline. Its new values are listed separately and are not yet part of these base stats or build calculations.')}{' '}
    <a className="text-d2-gold underline underline-offset-2" href={pathForTab('patches')}>{t('查看版本改動', 'View patch changes')}</a>
    <span aria-hidden="true"> · </span>
    <a className="text-d2-gold underline underline-offset-2" href={pathForTab('about')}>{t('資料來源與適用範圍', 'Sources and scope')}</a>
  </aside>;
};
