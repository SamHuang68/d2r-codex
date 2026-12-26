import { ItemRoll } from './ItemRoll';
import React from 'react';
import { ItemRarity } from '../../types';
import { ItemIcon } from './ItemIcon';
import { useLanguage } from '../../context/LanguageContext';
import { isPieceSetBonus } from '../../utils/setBonusLine';

interface ItemTooltipProps {
  title: string;
  titleEn?: string;
  baseItem?: string;
  baseItemEn?: string;
  rarity?: ItemRarity;
  requiredLevel?: number;
  requiredStr?: number;
  requiredDex?: number;
  attributes: string[];
  setBonuses?: { count: number; bonus: string }[];
  fullSetBonuses?: string[];
  flavorText?: string;
  className?: string;
  onNavigateToBase?: (baseName: string) => void;
  imageUrl?: string;
  /** stack：圖在上（預設）；row：圖在左、文字在右，適合清單卡 */
  layout?: 'stack' | 'row';
  badges?: string[];
  /** 標題改成指向單品網址的連結（一般點擊交給 onTitleClick 在站內換頁） */
  titleHref?: string;
  onTitleClick?: () => void;
  /** 右側補充區塊（例如放置在原物品說明右側的 S16 改動面板） */
  rightAddon?: React.ReactNode;
}

export const ItemTooltip: React.FC<ItemTooltipProps> = ({
  title,
  titleEn,
  baseItem,
  baseItemEn,
  rarity = 'unique',
  requiredLevel,
  requiredStr,
  requiredDex,
  attributes,
  setBonuses,
  fullSetBonuses,
  flavorText,
  className = '',
  onNavigateToBase,
  imageUrl,
  layout = 'stack',
  badges,
  titleHref,
  onTitleClick,
  rightAddon,
}) => {
  const { isEn } = useLanguage();
  const primaryTitle = isEn && titleEn ? titleEn : title;
  const secondaryTitle = isEn ? undefined : (titleEn && titleEn !== title ? titleEn : undefined);
  const primaryBase = isEn && baseItemEn ? baseItemEn : baseItem;
  const secondaryBase = isEn ? undefined : (baseItemEn && baseItemEn !== baseItem ? baseItemEn : undefined);

  // Title color according to rarity
  const getTitleColor = () => {
    switch (rarity) {
      case 'unique':
        return 'text-d2-unique';
      case 'set':
        return 'text-d2-set';
      case 'rune':
      case 'crafted':
        return 'text-d2-rune';
      case 'rare':
        return 'text-d2-rare';
      case 'magic':
        return 'text-d2-magic';
      default:
        return 'text-d2-white';
    }
  };

  const row = layout === 'row';

  const header = (
    <>
      <div className={`font-diablo font-bold leading-tight ${row ? 'text-xl' : 'text-[1.625rem]'} ${getTitleColor()}`}>
        {titleHref ? (
          <a
            href={titleHref}
            onClick={(e) => { if (!onTitleClick || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onTitleClick(); }}
            className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d2-gold rounded"
          >
            {primaryTitle}
          </a>
        ) : primaryTitle}
      </div>
      {secondaryTitle && (
        <div className="text-sm text-sanctuary-400">
          {secondaryTitle}
        </div>
      )}

      {primaryBase && (
        <div className="text-sm text-sanctuary-200">
          {onNavigateToBase ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNavigateToBase(baseItem || primaryBase);
              }}
              className="hover:text-d2-socket hover:underline cursor-pointer transition-colors inline-flex flex-wrap max-w-full items-center gap-1 min-h-11 group/base"
              title={isEn ? `Click to view base item guide` : `點擊查看【${baseItem}】符文底材指南`}
            >
              <span>{primaryBase}</span>
              {secondaryBase && <span className="text-sanctuary-400">({secondaryBase})</span>}
              <span className="text-xs text-d2-socket opacity-60 group-hover/base:opacity-100">↗</span>
            </button>
          ) : (
            <span>
              {primaryBase} {secondaryBase && <span className="text-sanctuary-400">({secondaryBase})</span>}
            </span>
          )}
        </div>
      )}

      {badges && badges.length > 0 && (
        <div className={`flex flex-wrap gap-1 pt-1.5 ${row ? '' : 'justify-center'}`}>
          {badges.map((b) => (
            <span key={b} className="d2-tag text-d2-gold">
              {b}
            </span>
          ))}
        </div>
      )}

      <div className={`text-sm text-sanctuary-400 py-1.5 flex flex-wrap gap-x-4 ${row ? '' : 'justify-center'}`}>
        {requiredLevel !== undefined && requiredLevel > 0 && (
          <span>{isEn ? 'Required Level: ' : '需求等級: '}<strong className="text-sanctuary-200">{requiredLevel}</strong></span>
        )}
        {requiredStr !== undefined && requiredStr > 0 && (
          <span>{isEn ? 'Required Strength: ' : '需求力量: '}<strong className="text-sanctuary-200">{requiredStr}</strong></span>
        )}
        {requiredDex !== undefined && requiredDex > 0 && (
          <span>{isEn ? 'Required Dexterity: ' : '需求敏捷: '}<strong className="text-sanctuary-200">{requiredDex}</strong></span>
        )}
      </div>

      <div className={`border-t border-[#5a4c2f] pt-3 ${rightAddon ? `grid gap-4 items-start ${row ? 'md:grid-cols-2' : ''}` : ''}`}>
        <div className={`space-y-0.5 text-sm text-d2-magic min-w-0 ${row ? '' : 'text-center'}`}>
          {attributes.map((attr, idx) => (
            <div key={idx} className={`leading-snug ${rarity === 'set' && isPieceSetBonus(attr) ? 'text-d2-set' : ''}`}>
              <ItemRoll text={attr} isEn={isEn} />
            </div>
          ))}

          {setBonuses && setBonuses.length > 0 && (
            <div className="mt-3 pt-2 border-t border-d2-set/30 space-y-0.5">
              <div className="text-d2-set font-semibold">{isEn ? 'Partial Set Bonuses:' : '部分套裝獎勵:'}</div>
              {setBonuses.map((sb, idx) => (
                <div key={idx} className="text-d2-set">
                  ({sb.count} {isEn ? 'Items' : '件'}) <ItemRoll text={sb.bonus} isEn={isEn} />
                </div>
              ))}
            </div>
          )}

          {fullSetBonuses && fullSetBonuses.length > 0 && (
            <div className="mt-2 pt-1 border-t border-d2-set/30 space-y-0.5">
              <div className="text-d2-set font-bold">{isEn ? 'Full Set Bonuses:' : '完整套裝獎勵:'}</div>
              {fullSetBonuses.map((fb, idx) => (
                <div key={idx} className="text-d2-set font-medium">
                  <ItemRoll text={fb} isEn={isEn} />
                </div>
              ))}
            </div>
          )}

          {flavorText && (
            <div className="mt-3 pt-2 border-t border-sanctuary-800 text-sanctuary-400">
              "{flavorText}"
            </div>
          )}
        </div>

        {rightAddon && (
          <div className="min-w-0 flex flex-col justify-start">
            {rightAddon}
          </div>
        )}
      </div>
    </>
  );

  const icon = <ItemIcon name={title} nameEn={titleEn} baseItem={baseItem} rarity={rarity} size={row ? 'lg' : 'xl'} showBorder={false} imageUrl={imageUrl} />;
  return (
    <div className={`d2-tip p-5 ${className}`}>
      {row ? (
        <div className="flex items-start gap-4">
          <div className="shrink-0 max-w-[42%] w-32 flex justify-center">{icon}</div>
          <div className="flex-1 min-w-0">{header}</div>
        </div>
      ) : (
        <div className="text-center">
          <div className="flex justify-center mb-2">{icon}</div>
          {header}
        </div>
      )}
    </div>
  );
};
