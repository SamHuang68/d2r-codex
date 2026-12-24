/**
 * 物品數值分兩套：3.4 的物品改動只適用於《術士軍臨》的線上天梯與離線模式（官方公告），線上非天梯、經典版與《毀滅之王》沿用舊值。
 * - 主資料（game/uniques.json 等）是新值；game/nonLadder.json 只存有改動的物品的舊欄位（build_non_ladder_values.mjs 產生）。
 * - 模式在模組載入時讀一次，百科、篩選、搜尋與配裝計算都用同一套；切換後重新載入頁面，不會有一半新一半舊的畫面。
 */
import nonLadder from './game/nonLadder.json';

export type ValueSet = 'ladder' | 'nonladder';
type Kind = 'uniques' | 'runewords' | 'sets' | 'setItems';

const KEY = 'd2r_value_set';
const readSet = (): ValueSet => {
  try { return typeof window !== 'undefined' && window.localStorage.getItem(KEY) === 'nonladder' ? 'nonladder' : 'ladder'; } catch { return 'ladder'; }
};

/** 目前使用的數值：ladder＝天梯與離線（新值，預設）、nonladder＝線上非天梯（舊值） */
export const VALUE_SET: ValueSet = readSet();
export const NON_LADDER_VERSION: string = nonLadder.gameVersion;

/**
 * 依目前模式取得資料列：天梯與離線原樣回傳；線上非天梯把有改動的物品換回舊欄位。
 * 標明沒有副作用：各模組在最上層呼叫它，沒標的話打包工具會把用不到的物品資料也留下來（底材頁、技能頁會多載 290 kB）。
 */
/* @__NO_SIDE_EFFECTS__ */
export function withValueSet<T>(rows: T, kind: Kind): T {
  if (VALUE_SET === 'ladder') return rows;
  const old = nonLadder[kind] as Record<string, object>;
  return (rows as { id: string }[]).map((r) => (old[r.id] ? { ...r, ...old[r.id] } : r)) as T;
}

/** 記住選擇並重新載入；瀏覽器不允許儲存時回傳 false，由呼叫端告知使用者 */
export function switchValueSet(next: ValueSet): boolean {
  try { window.localStorage.setItem(KEY, next); } catch { return false; }
  window.location.reload();
  return true;
}
