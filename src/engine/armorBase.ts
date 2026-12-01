/**
 * 防具的底材防禦（套用強化防禦％之前的數值）。
 *
 * 遊戲規則（D2／D2R）：物品生成時自帶「強化防禦％」（item_armor_percent，屬性碼 ac%）的防具，
 * 底材防禦不再在 minac..maxac 之間隨機，而是固定為 maxac＋1。沒有強化防禦的物品仍是 minac..maxac。
 * 最終防禦＝floor(底材 × (1＋強化防禦％/100))＋固定防禦＋每等級防禦。
 *  - 無形：底材先 ×1.5 取整，再套強化防禦（無形加成作用在底材上）。
 *  - 符文之語：強化防禦來自鑲入的符文，底材是鑲嵌前已生成的白色物品，維持原本的 minac..maxac 取值，不套 maxac＋1。
 *  - 珠寶／寶石鑲嵌帶來的強化防禦同理，不改變底材防禦。
 * 例：撒卡蘭姆使者（金紋盾 144–168，強化防禦 150–200%）→ 底材 169，防禦 floor(169×2.5)＝422 到 floor(169×3)＝507。
 *
 * @param roll 沒有強化防禦時的底材取值（0＝下限、1＝上限）
 */
export function armorBaseDefense(base: { minAc: number; maxAc: number }, hasEd: boolean, ethereal = false, roll = 1): number {
  const b = hasEd ? base.maxAc + 1 : Math.floor(base.minAc + (base.maxAc - base.minAc) * roll);
  return ethereal ? Math.floor(b * 1.5) : b;
}
