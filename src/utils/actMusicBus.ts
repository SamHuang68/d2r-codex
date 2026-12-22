/** 使用者在場景／任務頁選了某一章（0＝不限章節）時發出：頁首場景畫跟著換；音樂面板開了「依章節自動切換」才會理會，且只收 1–5。 */
export const ACT_EVENT = 'd2r:act';
export const announceAct = (act: number): void => {
  try { window.dispatchEvent(new CustomEvent<number>(ACT_EVENT, { detail: act })); } catch { /* 沒有 window（測試）時略過 */ }
};
