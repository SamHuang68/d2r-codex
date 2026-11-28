/**
 * App 以 history.pushState 改了底材寶典的網址（例如從 #base-… 分類回到無 hash 的總目錄）之後送出的事件。
 * pushState 不會觸發 hashchange / popstate，BaseItemGuide 聽這個事件重新「讀取」window.location.hash（不可在處理器裡呼叫 history API）。
 * 放在獨立的小模組，App 不必為了一個字串載入底材寶典的延遲載入 chunk。
 */
export const BASES_NAV_EVENT = 'd2codex:bases-nav';

/** 底材寶典 hash 前綴；`#bases` 是分頁 hash（KNOWN_TABS），分類與單件一律用 `#base-…`，不可重用 */
export const BASE_HASH_PREFIX = 'base-';
