import { useState } from 'react';

/**
 * 舊物品圖 images/items/<分類>/<檔名> → 同名的遊戲原生透明圖 images/items-hd/<分類>/<檔名>.webp。
 * 只靠路徑慣例、不帶網址索引（索引會讓首頁多載約 18 KB）；每張舊圖都有對應檔，由 scripts/check_item_images.mjs 把關。
 * 底材、暗金、道具裡直接以 WebP 新增的圖（舊圖庫沒有的物品）本身就是原生圖，不在此列。
 */
const OLD_ART = /(^|\/)images\/items\/((?:uniques|sets|bases|charms|jewels|props)\/[\w.-]+?\.(?:gif|jpe?g|png)|props\/(?:essence_\w+|token_of_absolution)\.webp|runes\/r\d\d\.webp)$/;

export function useItemArt(original: string) {
  const [failed, setFailed] = useState('');
  const hd = /^(?:https?:)?\/\//i.test(original) ? original
    : original.replace(OLD_ART, (_, head: string, file: string) => `${head}images/items-hd/${file.replace(/\.\w+$/, '')}.webp`);
  const src = failed === hd ? original : hd;
  return { src, upgraded: src !== original, fallback: () => setFailed(src) };
}
