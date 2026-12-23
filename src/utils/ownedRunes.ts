/** 手上的符文：符文編號（1–33）→ 顆數 */
export type OwnedRunes = Record<number, number>;

const KEY = 'd2r_sanctuary_runes_v1';

export const loadOwnedRunes = (): OwnedRunes => {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (!raw || typeof raw !== 'object') return {};
    return Object.fromEntries(Object.entries(raw).map(([k, v]) => [Number(k), Number(v)]).filter(([k, v]) => k >= 1 && k <= 33 && Number.isInteger(k) && Number.isInteger(v) && v > 0));
  } catch { return {}; }
};

export const saveOwnedRunes = (owned: OwnedRunes): void => {
  try { localStorage.setItem(KEY, JSON.stringify(owned)); } catch { /* 無痕或封鎖時略過，仍可在本次使用 */ }
};

export const ownedTotal = (owned: OwnedRunes): number => Object.values(owned).reduce((a, b) => a + b, 0);

/** 配方每一格的符文手上夠不夠（同一種要兩顆就得有兩顆），順序與配方相同 */
export const runeSlotsCovered = (runeNumbers: number[], owned: OwnedRunes): boolean[] => {
  const left = { ...owned };
  return runeNumbers.map((n) => { if (!left[n]) return false; left[n] -= 1; return true; });
};
