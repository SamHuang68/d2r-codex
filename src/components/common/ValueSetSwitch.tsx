import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { switchValueSet, VALUE_SET, type ValueSet } from '../../data/valueSet';

export const VALUE_SET_LABEL: Record<ValueSet, { zh: string; en: string }> = {
  ladder: { zh: '天梯・離線', en: 'Ladder & Offline' },
  nonladder: { zh: '線上非天梯', en: 'Online Non-Ladder' },
};

/** 切換物品數值的適用模式（全站共用一個設定）。切換會重新載入頁面；beforeSwitch 給需要先存檔的頁面（配裝模擬器），回傳 false＝沒存成，就不切換 */
export const ValueSetSwitch: React.FC<{ beforeSwitch?: () => boolean }> = ({ beforeSwitch }) => {
  const { t, isEn } = useLanguage();
  const [failed, setFailed] = React.useState('');
  const pick = (v: ValueSet) => {
    if (v === VALUE_SET) return;
    if (beforeSwitch && !beforeSwitch()) setFailed(t('這個瀏覽器無法暫存目前的配裝，切換會弄丟它，所以沒有切換。請先從 Profile 匯出備份。', 'This browser cannot save the current build, and switching would lose it, so the mode was not changed. Export a backup from Profile first.'));
    else if (!switchValueSet(v)) setFailed(t('這個瀏覽器不允許儲存設定，無法切換。', 'This browser does not allow saving settings, so the mode cannot be switched.'));
  };
  return (
    <>
      <div className="d2-seg w-fit shrink-0" role="group" aria-label={t('物品數值適用的模式', 'Game mode for item values')}>
        {(Object.keys(VALUE_SET_LABEL) as ValueSet[]).map((v) => (
          <button key={v} type="button" aria-pressed={v === VALUE_SET} onClick={() => pick(v)}>{VALUE_SET_LABEL[v][isEn ? 'en' : 'zh']}</button>
        ))}
      </div>
      {failed && <span role="status" className="text-amber-300">{failed}</span>}
    </>
  );
};
