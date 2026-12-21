import React, { useMemo } from 'react';
import { ELEMS, ELEM_ZH, areaImmunity, isImmune, type Area, type Diff, type ElemKey } from '../../data/codex/monsters';
import { useLanguage } from '../../context/LanguageContext';
import { ELEM_EN } from './monsterLabels';

/** 抗性矩陣的一格。免疫實底、50 以上淡底、負值外框；顏色依元素（index.css 的 .d2-res） */
export const ResCell: React.FC<{ elem: ElemKey; value: number; /** 格內顯示元素名稱（沒有表頭時用） */ label?: boolean }> = ({ elem, value, label }) => {
  const { isEn } = useLanguage();
  const name = isEn ? ELEM_EN[elem] : ELEM_ZH[elem];
  const imm = isImmune(value);
  const level = imm ? 'im' : value >= 50 ? 'hi' : value < 0 ? 'wk' : value === 0 ? 'z' : 'md';
  const note = imm ? (isEn ? ' (Immune)' : '（免疫）') : value < 0 ? (isEn ? ' (Weak)' : '（弱點）') : '';
  return (
    <span className="d2-res" data-e={elem} data-l={level} title={isEn ? `${name} Res ${value}%${note}` : `${name}抗性 ${value}%${note}`}>
      <span className={label ? 'block text-xs font-normal opacity-90' : 'sr-only'}>{name}</span>
      {value}
      {note && <span className="sr-only">{note}</span>}
    </span>
  );
};

/** 欄名列：捲動時留在頂欄下方；上方有黏附的篩選列時傳 underBar */
export const MatrixHead: React.FC<{ first: string; last: string; underBar?: boolean }> = ({ first, last, underBar }) => {
  const { isEn } = useLanguage();
  return (
    <div className={`d2-mx d2-mx-head ${underBar ? 'under-bar' : ''}`} aria-hidden="true">
      <span className="d2-mx-name">{first}</span>
      <span className="d2-mx-lv">Lv</span>
      {ELEMS.map((e) => <span key={e} className="d2-res d2-res-head" data-e={e}>{isEn ? ELEM_EN[e] : ELEM_ZH[e]}</span>)}
      <span className="d2-mx-end">{last}</span>
    </div>
  );
};

/** 一個場景在該難度的六格免疫：分母是該場景的怪物種類數，不是出現比例。選了主要傷害元素時，沒有免疫的那格標綠 */
export const ImmunityCells: React.FC<{ area: Area; diff: Diff; elem?: ElemKey | 'any' }> = ({ area, diff, elem }) => {
  const { isEn, t } = useLanguage();
  const info = useMemo(() => areaImmunity(area, diff), [area, diff]);
  const total = info.monsters.length;
  return (
    <>
      {ELEMS.map((e) => {
        const n = info.immuneCount[e];
        const el = isEn ? ELEM_EN[e] : ELEM_ZH[e];
        return (
          <span key={e} className="d2-res" data-e={e} data-l={n === 0 ? (e === elem ? 'safe' : 'z') : n === total ? 'im' : 'hi'}
            title={n ? t(`${total} 種怪物中有 ${n} 種免疫${el}`, `${n} of ${total} monsters are immune to ${el}`) : t(`沒有任何怪物免疫${el}`, `No monster is immune to ${el}`)}>
            <span className="sr-only">{el}</span>
            {n ? `${n}/${total}` : t('無', 'None')}
          </span>
        );
      })}
    </>
  );
};
