import React from 'react';
import { getMonsterImageSet } from '../../utils/monsterImages';

type MonsterRef = Parameters<typeof getMonsterImageSet>[0];

/**
 * 怪物圖像：以 <picture> 提供 avif／webp 縮圖 srcset，清單永遠不載入原圖。
 * `sizes` 為實際顯示寬度（CSS px）；`animated` 時動圖改用小型 webp 循環（僅詳情使用）。
 */
export const MonsterPicture: React.FC<{
  monster: MonsterRef;
  alt: string;
  sizes: string;
  className?: string;
  eager?: boolean;
  animated?: boolean;
}> = ({ monster, alt, sizes, className, eager, animated }) => {
  const img = getMonsterImageSet(monster);
  const loading = eager ? 'eager' : 'lazy';
  if (animated && img.animSrc) {
    return <img src={img.animSrc} alt={alt} width={img.width} height={img.height} className={className} loading={loading} decoding="async" />;
  }
  return (
    <picture className="contents">
      {img.avifSrcSet && <source type="image/avif" srcSet={img.avifSrcSet} sizes={sizes} />}
      {img.webpSrcSet && <source type="image/webp" srcSet={img.webpSrcSet} sizes={sizes} />}
      <img src={img.src} alt={alt} width={img.width} height={img.height} className={className} loading={loading} decoding="async" />
    </picture>
  );
};
