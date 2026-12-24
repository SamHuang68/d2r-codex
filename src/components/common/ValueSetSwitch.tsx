import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { switchValueSet, VALUE_SET, type ValueSet } from '../../data/valueSet';

export const VALUE_SET_LABEL: Record<ValueSet, { zh: string; en: string }> = {
  ladder: { zh: '天梯・離線', en: 'Ladder & Offline' },
  nonladder: { zh: '線上非天梯', en: 'Online Non-Ladder' },
};

/** 切換物品數值的適用模式（全站共用一個設定）。切換會重新載入頁面；beforeSwitch 給需要先存檔的頁面（配裝模擬器） */
export const ValueSetSwitch: React.FC<{ beforeSwitch?: () => void }> = ({ beforeSwitch }) => {
  const { t, isEn } = useLanguage();
  const [failed, setFailed] = React.useState(false);
  const pick = (v: ValueSet) => {
    if (v === VALUE_SET) return;
    beforeSwitch?.();
    if (!switchValueSet(v)) setFailed(true);
  };
  return (
    <>
      <div className="d2-seg w-fit shrink-0" role="group" aria-label={t('物品數值適用的模式', 'Game mode for item values')}>
        {(Object.keys(VALUE_SET_LABEL) as ValueSet[]).map((v) => (
          <button key={v} type="button" aria-pressed={v === VALUE_SET} onClick={() => pick(v)}>{VALUE_SET_LABEL[v][isEn ? 'en' : 'zh']}</button>
        ))}
      </div>
      {failed && <span role="status" className="text-amber-300">{t('這個瀏覽器不允許儲存設定，無法切換。', 'This browser does not allow saving settings, so the mode cannot be switched.')}</span>}
    </>
  );
};
