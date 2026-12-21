import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { getClassImage, getClassImageSrcSet } from '../../utils/classImages';

interface ClassStripProps {
  /** id 可用英文代號或中文職業名稱（classImages 兩者皆認得） */
  classes: { id: string; label: string; note?: string }[];
  selected: string;
  onSelect: (id: string) => void;
}

/** 八位職業的立像列：角色、技能與斷點頁共用的職業切換 */
export const ClassStrip: React.FC<ClassStripProps> = ({ classes, selected, onSelect }) => {
  const { isEn } = useLanguage();
  return (
    <div className="d2-classes" role="group" aria-label={isEn ? 'Class' : '職業'}>
      {classes.map((c) => (
        <button key={c.id} type="button" aria-pressed={c.id === selected} onClick={() => onSelect(c.id)}>
          <img src={getClassImage(c.id)} srcSet={getClassImageSrcSet(c.id)} sizes="420px" width={834} height={470} alt="" decoding="async" />
          <b>{c.label}{c.note && <small>{c.note}</small>}</b>
        </button>
      ))}
    </div>
  );
};
