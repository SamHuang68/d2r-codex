/**
 * 套裝部件的屬性行是不是「湊齊件數才生效」的加成：行尾標 (2)～(5) 或 (全套)，格式由 data/setItems.ts 產生。
 * 英文的鑲孔「Socketed (3)」也以括號數字結尾，但屬於固有屬性，要排除。
 */
export const isPieceSetBonus = (line: string): boolean => !line.startsWith('Socketed ') && /\((\d+|全套|Full Set)\)$/.test(line);
