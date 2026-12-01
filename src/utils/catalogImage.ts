import type { CatalogEntry } from '../engine/catalog';
import imageMap from '../data/catalogImageMap.json';

/**
 * 模擬器目錄項目（引擎的 getCatalog）→ 物品圖片。
 *
 * 對照表 src/data/catalogImageMap.json 由 scripts/image-assets/build_catalog_image_map.mjs 以遊戲資料表產生，
 * 只指向本站 public/images/items/ 的圖：
 * - 暗金／套裝：英文名對應專屬圖；沒有專屬圖時用底材的圖
 * - 符文之語／白裝底材：用底材（baseCode）的圖，所以換底材後要重新取
 * 數值為 null 表示確定沒有圖，呼叫端應顯示文字佔位，而不是退回關鍵字猜圖。
 */
type MapShape = { byId: Record<string, string | null>; byBaseCode: Record<string, string | null> };
const MAP = imageMap as MapShape;

const absolute = (v: string): string => {
  const env = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || './';
  return `${env.endsWith('/') ? env : `${env}/`}${v}`;
};

/** 回傳圖片網址；沒有對應時回傳空字串（呼叫端應顯示佔位，不要再猜） */
export function imageForEntry(e: Pick<CatalogEntry, 'id' | 'kind' | 'baseCode'>): string {
  const byBase = MAP.byBaseCode[e.baseCode];
  const v = e.kind === 'runeword' || e.kind === 'base'
    ? byBase
    : (e.id in MAP.byId ? MAP.byId[e.id] : byBase);
  return v ? absolute(v) : '';
}
