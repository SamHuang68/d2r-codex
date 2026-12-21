/** 中文介面的流派與技能樹名稱：去掉名稱後方整段英文括號，例如「純冰暴風雪 (Pure Blizzard)」→「純冰暴風雪」 */
export const zhName = (name: string): string => name.replace(/\s*[(（][\x20-\x7e’–—]+[)）]/g, '').trim() || name;
