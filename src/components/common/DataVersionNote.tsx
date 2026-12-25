import React from 'react';
import meta from '../../data/game/meta.json';
import { useLanguage } from '../../context/LanguageContext';
import { NON_LADDER_VERSION, VALUE_SET } from '../../data/valueSet';
import { pathForTab } from '../../utils/routes';
import { MobileFold } from './MobileFold';
import { VALUE_SET_LABEL, ValueSetSwitch } from './ValueSetSwitch';

export const DataVersionNote: React.FC<{ calculation?: boolean; beforeSwitch?: () => boolean }> = ({ calculation = false, beforeSwitch }) => {
  const { t, isEn } = useLanguage();
  const old = VALUE_SET === 'nonladder';
  return <aside className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-sanctuary-400 ${calculation ? 'mb-4 px-4' : ''}`} aria-label={t('資料版本依據', 'Data version reference')}>
    <MobileFold summary={<>{calculation ? t('計算採用', 'Calculations use') : t('物品數值', 'Item stats')} {meta.gameVersion}<span aria-hidden="true"> · </span><b className="text-sanctuary-100">{VALUE_SET_LABEL[VALUE_SET][isEn ? 'en' : 'zh']}</b></>}>
    <ValueSetSwitch beforeSwitch={beforeSwitch} />
    <p className="min-w-0 flex-1 basis-72">
      <strong className="text-sanctuary-200">{calculation ? t('計算採用', 'Calculations use') : t('物品數值採用', 'Item stats use')} {meta.gameVersion}</strong>
      （{t('資料產生日期', 'Data generated')} {meta.generatedAt}）{' '}
      {old
        ? t(`3.4 版調整過的物品改用 ${NON_LADDER_VERSION} 的舊值，因為新值不適用於線上非天梯。`, `Items changed in patch 3.4 show their old ${NON_LADDER_VERSION} values, because the new ones do not apply to Online Non-Ladder.`)
        : t('3.4 版的物品改動只適用於《術士軍臨》的線上天梯與離線模式；玩線上非天梯請切換成舊值。', 'Patch 3.4 item changes apply only to Online Ladder and Offline in "Reign of the Warlock". Playing Online Non-Ladder? Switch to see the old values.')}{' '}
      <a className="text-d2-gold underline underline-offset-2" href={pathForTab('patches')}>{t('查看版本改動', 'View patch changes')}</a>
      <span aria-hidden="true"> · </span>
      <a className="text-d2-gold underline underline-offset-2" href={pathForTab('about')}>{t('資料來源與適用範圍', 'Sources and scope')}</a>
    </p>
    </MobileFold>
  </aside>;
};
