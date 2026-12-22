import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { ItemIcon, ItemIconProps } from './ItemIcon';

export type TileTone = 'unique' | 'set' | 'rune' | 'magic' | 'rare' | 'neutral';

export interface CategoryTile {
  id: string;
  label: string;
  labelEn?: string;
  sub?: string;
  subEn?: string;
  count?: number;
  icon: ItemIconProps;
  tone?: TileTone;
  /** 覆寫單一磚的圖示尺寸（本機小尺寸 sprite 不宜過度放大） */
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const TONE: Record<TileTone, string> = {
  unique: 'text-d2-unique', set: 'text-d2-set', rune: 'text-d2-rune', magic: 'text-d2-magic', rare: 'text-d2-rare', neutral: 'text-sanctuary-100',
};

interface CategoryTilesProps {
  tiles: CategoryTile[];
  activeId?: string | null;
  onSelect: (id: string) => void;
  /** sm：清單頁上方的精簡列；md 以上：以圖為主的入口 */
  iconSize?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/** 大圖分類：同一條石框裡的格子，大尺寸物品圖示 + 色碼名稱 + 數量，點擊切換分類 */
export const CategoryTiles: React.FC<CategoryTilesProps> = ({
  tiles,
  activeId,
  onSelect,
  iconSize = 'lg',
  className = 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7',
}) => {
  const { isEn } = useLanguage();
  return (
  <div className={`d2-case grid pl-px pt-px bg-black ${className}`}>
    {tiles.map((t) => {
      const tone = TONE[t.tone ?? 'unique'];
      const active = activeId === t.id;
      const sub = isEn && t.subEn ? t.subEn : t.sub;
      // 精簡列的副標若只是重複分類名稱就不再寫一次
      const showSub = sub && !(iconSize === 'sm' && sub === (isEn && t.labelEn ? t.labelEn : t.label));
      return (
        <button
          key={t.id}
          type="button"
          onClick={() => onSelect(t.id)}
          aria-pressed={activeId == null ? undefined : active}
          className={`relative -ml-px -mt-px flex flex-col items-center justify-end gap-1 border px-1.5 text-center ${iconSize === 'sm' ? 'py-2' : 'py-3'} transition-colors ${
            active
              ? 'z-10 border-d2-gold bg-[radial-gradient(75%_55%_at_50%_38%,#54401f,#17110a_90%)]'
              : 'border-sanctuary-750 bg-[radial-gradient(80%_60%_at_50%_40%,#1d160d,#0c0906_85%)] hover:bg-[radial-gradient(75%_55%_at_50%_38%,#54401f,#17110a_90%)]'
          }`}
        >
          <div className="flex items-end justify-center flex-1">
            <ItemIcon {...t.icon} size={t.size ?? iconSize} showBorder={false} />
          </div>
          <div className={`font-diablo font-bold leading-tight ${iconSize === 'sm' ? 'text-base' : 'text-base sm:text-lg'} ${tone}`}>{isEn && t.labelEn ? t.labelEn : t.label}</div>
          {(showSub || t.count !== undefined) && (
            <div className="text-xs text-sanctuary-400">
              {showSub ? sub : ''}
              {showSub && t.count !== undefined ? ' · ' : ''}
              {t.count !== undefined ? (isEn ? `${t.count} items` : `${t.count} 項`) : ''}
            </div>
          )}
        </button>
      );
    })}
  </div>
  );
};
