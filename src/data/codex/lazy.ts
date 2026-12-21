/**
 * 把「要把遊戲數值轉成文字」的欄位改成第一次讀取才計算（之後快取成一般欄位）。
 * 物品資料在模組載入時要為幾百件物品各產生中英文屬性行，成本不小；聖杯、物品索引等只用名稱與底材的頁面不該為此付出。
 * 欄位仍是可列舉、可寫入的一般屬性，展開（spread）、JSON 序列化、讀取的結果與以前完全相同。
 */
export function lazyFields<T extends object>(obj: T, fields: { [K in keyof T]?: () => T[K] }): T {
  for (const key of Object.keys(fields) as (keyof T)[]) {
    const compute = fields[key] as () => T[typeof key];
    Object.defineProperty(obj, key, {
      enumerable: true,
      configurable: true,
      get() {
        const value = compute();
        Object.defineProperty(obj, key, { value, enumerable: true, configurable: true, writable: true });
        return value;
      },
      set(value: T[typeof key]) {
        Object.defineProperty(obj, key, { value, enumerable: true, configurable: true, writable: true });
      },
    });
  }
  return obj;
}
