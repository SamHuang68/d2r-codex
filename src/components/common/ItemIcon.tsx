import { useItemArt } from './useItemArt';
import { useLanguage } from '../../context/LanguageContext';
import React, { useState } from 'react';
import { GearSlot, ItemRarity } from '../../types';
import { resolveItemImagePath } from '../../utils/itemImageResolver';

export interface ItemIconProps {
  /** 收藏等按鈕內使用 span，讓所有 HTML 容器保持 phrasing content。 */
  as?: 'div' | 'span';
  name?: string;
  nameEn?: string;
  baseItem?: string;
  slot?: GearSlot | string;
  rarity?: ItemRarity | 'unique' | 'set' | 'runeword' | 'rune' | 'charm' | 'gem' | 'prop' | 'rare' | 'magic' | 'crafted';
  runeNumber?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** natural：依高度縮放、寬度依原圖比例；fill：填滿父層（裝備欄位用），皆保留長寬比 */
  fit?: 'natural' | 'fill';
  className?: string;
  showBorder?: boolean;
  imageUrl?: string;
  /** true：沒有 imageUrl 時不用名稱關鍵字猜圖，直接顯示文字佔位（模擬器目錄用，避免錯圖） */
  noGuess?: boolean;
}

/**
 * 聖休亞瑞暗黑物品真實遊戲立繪圖片渲染元件
 * 採用遊戲原版真實提取物品貼圖（Sprites），結合復古像素銳化渲染與動態品質光暈
 */
export const ItemIcon: React.FC<ItemIconProps> = ({
  as: Container = 'div',
  name = '',
  nameEn = '',
  baseItem = '',
  slot = '',
  rarity = 'unique',
  runeNumber,
  size = 'md',
  fit = 'natural',
  className = '',
  showBorder = true,
  imageUrl,
  noGuess = false,
}) => {
  // 以「失敗／已平滑的圖片網址」記錄狀態：換圖時不需要 effect 重置，也不會在換圖的那一次 render 閃出舊的失敗狀態
  const [failedSrc, setFailedSrc] = useState('');
  const [smoothSrc, setSmoothSrc] = useState('');
  const n = `${name} ${nameEn} ${baseItem}`.toLowerCase();
  const envBase = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || './';
  const baseUrl = envBase.endsWith('/') ? envBase : `${envBase}/`;

  // 1. 決定尺寸（依高度，寬度依圖片原始比例，不拉伸）
  const heightMap: Record<string, number> = { xs: 36, sm: 56, md: 96, lg: 128, xl: 176 };
  const px = heightMap[size] ?? heightMap.md;

  // 2. 決定稀有度光暈色彩
  const getColors = () => {
    if (
      rarity === 'set' ||
      n.includes('套裝') ||
      n.includes('tal rasha') ||
      n.includes('immortal king') ||
      n.includes('natalya') ||
      n.includes('guillaume') ||
      n.includes('aldur') ||
      n.includes('trang-oul') ||
      n.includes('m\'avina') ||
      n.includes('griswold') ||
      n.includes('sigon')
    ) {
      return {
        border: 'border-emerald-500/60 hover:border-emerald-400',
        bg: 'bg-emerald-950/40',
        glow: 'shadow-emerald-950/40',
        accent: '#10b981',
      };
    }
    if (
      rarity === 'rune' ||
      runeNumber !== undefined ||
      n.includes('符文') ||
      n.includes('runeword') ||
      rarity === 'runeword'
    ) {
      return {
        border: 'border-amber-500/70 hover:border-amber-400',
        bg: 'bg-amber-950/40',
        glow: 'shadow-amber-950/40',
        accent: '#f59e0b',
      };
    }
    if (rarity === 'magic' || n.includes('魔法') || n.includes('藍色')) {
      return {
        border: 'border-sky-500/60 hover:border-sky-400',
        bg: 'bg-sky-950/40',
        glow: 'shadow-sky-950/40',
        accent: '#38bdf8',
      };
    }
    if (rarity === 'rare' || n.includes('亮金')) {
      return {
        border: 'border-yellow-400/70 hover:border-yellow-300',
        bg: 'bg-yellow-950/40',
        glow: 'shadow-yellow-950/40',
        accent: '#facc15',
      };
    }
    // 預設暗金 (Unique)
    return {
      border: 'border-sanctuary-700 hover:border-d2-unique',
      bg: 'bg-[radial-gradient(#0a0806_45%,#241d13)]',
      glow: 'shadow-amber-900/30',
      accent: '#c79b32',
    };
  };

  const colorConfig = getColors();

  // 3. 呼叫專屬模組解析真實遊戲立繪圖片路徑
  const original = noGuess && !(imageUrl && imageUrl.trim()) ? '' : resolveItemImagePath({
    name,
    nameEn,
    baseItem,
    slot,
    rarity,
    runeNumber,
    baseUrl,
    imageUrl,
  });

  const { src: imageSrc, upgraded, fallback } = useItemArt(original);
  const transparent = upgraded || /\/items\/(?!runes\/).*\.webp$/i.test(imageSrc);

  // 圖片載入失敗時改顯示文字佔位，不留破圖
  const handleLoadError = () => upgraded ? fallback() : setFailedSrc(imageSrc);
  const imgError = failedSrc === imageSrc;
  const smooth = smoothSrc === imageSrc;
  const setSmooth = (_on: boolean) => setSmoothSrc(imageSrc);

  const isRemote = /^https?:/.test(imageSrc);
  const fill = fit === 'fill';
  // 符文石是去背的高解析圖（64／160px 兩種），不需要黑底混合與像素銳化
  const isRune = !upgraded && /\/runes\/r\d\d\.webp$/.test(imageSrc);
  const boxStyle: React.CSSProperties = fill
    ? {}
    : { height: px, minWidth: Math.round(px * 0.6), maxWidth: `min(100%, ${px}px)` };
  const { isEn } = useLanguage();
  const alt = (
    runeNumber !== undefined || rarity === 'rune'
      ? (isEn ? (nameEn || name) : (name && nameEn && name !== nameEn ? `${name} ${nameEn}` : (name || nameEn)))
      : (isEn ? nameEn || name : name || nameEn)
  ) || 'Item';

  return (
    <Container
      className={`relative flex items-center justify-center select-none overflow-hidden ${
        fill ? 'w-full h-full' : 'shrink-0'
      } ${showBorder ? `border ${colorConfig.border} ${colorConfig.bg} ${colorConfig.glow}` : ''} ${className}`}
      style={boxStyle}
      title={alt}
    >
      {!imgError && imageSrc ? (
        <img
          // 以下四項要排在 src 前面：React 依序設定屬性，順序反了瀏覽器會先抓一次 src
          loading="lazy"
          decoding="async"
          sizes={isRune ? `${fill ? 48 : px}px` : undefined}
          srcSet={isRune ? `${imageSrc.replace('.webp', '-s.webp')} 64w, ${imageSrc} 160w` : undefined}
          src={imageSrc}
          data-sash={imageSrc.endsWith("/arachnid_mesh.gif") || undefined}
          alt={alt}
          referrerPolicy={isRemote ? 'no-referrer' : undefined}
          onLoad={(e) => {
            // 小尺寸本機 sprite 放大超過 2.5 倍時改用平滑縮放，避免大面積馬賽克
            const el = e.currentTarget;
            if (!isRemote && !fill && el.naturalHeight > 0 && px / el.naturalHeight > 2.5) setSmooth(true);
          }}
          className={`relative object-contain ${!isRemote && imageSrc.endsWith(".gif") ? "item-ink" : ""} ${isRune ? '' : transparent ? 'item-hd p-1' : 'd2-art p-1'} ${
            transparent || isRemote || smooth || isRune ? '' : '[image-rendering:pixelated]'
          } ${
            fill ? 'w-full h-full' : 'h-full w-auto max-w-full'
          }`}
          onError={handleLoadError}
        />
      ) : (
        // 沒有圖（或載入失敗）：以物品名稱作為無障礙名稱的文字佔位，不輸出 <img>，因此不會有破圖
        <span role="img" aria-label={alt} className="relative z-10 font-bold font-serif text-amber-300/80 uppercase" style={{ fontSize: fill ? 11 : Math.max(10, px / 4) }}>
          <span aria-hidden>◇</span>
        </span>
      )}
    </Container>
  );
};
