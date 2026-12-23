import React from 'react';
import { bossImage, printAnimation, printImage } from '../../utils/monsterImages';

/** 魔王橫帶用的原圖：以 <picture> 提供 avif／webp，單色效果由 .d2-boss 的 CSS 處理 */
export const BossPicture: React.FC<{ id: string; sizes: string }> = ({ id, sizes }) => {
  const img = bossImage(id);
  return (
    <picture className="contents">
      {img.avifSrcSet && <source type="image/avif" srcSet={img.avifSrcSet} sizes={sizes} />}
      <source type="image/webp" srcSet={img.webpSrcSet} sizes={sizes} />
      <img src={img.src} alt="" width={img.width} height={img.height} loading="eager" decoding="async" />
    </picture>
  );
};

/**
 * 單色縮圖（怪物清單、任務、紅門共用）。`print` 為 public/images/monsters/prints 下的名稱，`size` 為顯示寬度（CSS px）。
 * `animated`：該怪物有遊戲動圖時改播動圖（僅怪物詳情使用）。
 */
export const PrintPicture: React.FC<{ print: string; alt: string; size: number; className?: string; animated?: boolean }> = ({ print, alt, size, className = '', animated }) => {
  const anim = animated ? printAnimation(print) : undefined;
  if (anim) {
    return (
      <span className="d2-mono block h-full w-full">
        <img loading="lazy" decoding="async" src={anim} alt={alt} width={size} height={size} className="h-full w-full object-cover object-top" />
      </span>
    );
  }
  const img = printImage(print);
  // loading、sizes、srcSet 要排在 src 前面：React 依序設定屬性，順序反了瀏覽器會先抓一次 src
  return <img loading="lazy" decoding="async" sizes={`${size}px`} srcSet={img.srcSet} src={img.src} alt={alt} width={size} height={size} className={`object-cover ${className}`} />;
};
