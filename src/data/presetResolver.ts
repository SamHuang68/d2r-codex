import { getCatalog, eligibleBases, withBase, getSocketables, type CatalogEntry } from '../engine/catalog';
import type { Equipped, EquippedMap, DollSlot } from '../components/simulator/v2/types';
import type { PresetItem, SimPreset } from './simulatorPresets';
import { customEntry } from '../engine/customItem';
import { skillByName } from '../engine/skills';
import { CLASS_CODES, tabId, tabName } from '../engine/classes';
import skillTabsEn from './game/skillTabsEn.json';

/** 技能板：+1 指定技能所在的技能頁、+45 生命的特大咒符（魔法品質，前綴＋「活力之」後綴，遊戲詞綴表查得到） */
function skillerEntry(skillNameEn: string, errors: string[], isEn: boolean): CatalogEntry | undefined {
  const sk = skillByName(skillNameEn);
  if (!sk) { errors.push(isEn ? `Skill "${skillNameEn}" was not found` : `找不到技能「${skillNameEn}」`); return undefined; }
  const id = tabId(sk.charClass, sk.page); const cls = CLASS_CODES[Math.floor(id / 3)];
  // 英文樹名的順序與 engine/describe.ts 相同：舊 7 職業與編號相反，術士相同
  const tn = isEn ? (skillTabsEn as Record<string, string[]>)[cls]?.[cls === 'war' ? id % 3 : 2 - (id % 3)] : tabName(id);
  return customEntry({ baseCode: 'cm3', name: isEn ? `${tn} Skiller` : `${tn}技能板`, affixes: [{ code: 'skilltab', par: id, value: 1 }, { code: 'hp', value: 45 }] });
}

export interface ResolvedPreset { equipped: EquippedMap; charms: CatalogEntry[]; errors: string[] }

const norm = (s: string) => s.toLowerCase();

function resolveItem(it: PresetItem, errors: string[], isEn = false): Equipped | undefined {
  const cat = getCatalog();
  const cands = cat.filter((e) => norm(e.nameEn) === norm(it.nameEn));
  let entry = cands.find((e) => {
    if (e.kind === 'base') return false;
    if (it.baseNameEn) {
      const b = eligibleBases(e).find((x) => norm(x.nameEn) === norm(it.baseNameEn!));
      return !!b;
    }
    return true;
  }) ?? cands.find((e) => e.kind !== 'base') ?? cands[0];
  if (!entry) { errors.push(isEn ? `Item "${it.nameEn}" was not found` : `找不到物品「${it.nameEn}」`); return undefined; }
  if (it.baseNameEn) {
    const b = eligibleBases(entry).find((x) => norm(x.nameEn) === norm(it.baseNameEn!));
    if (!b) { errors.push(isEn ? `"${it.nameEn}" cannot use base "${it.baseNameEn}"` : `「${it.nameEn}」不能使用底材「${it.baseNameEn}」`); return undefined; }
    entry = withBase(entry, b.code);
  }
  const socks: string[] = [];
  for (const n of it.sockets ?? []) {
    const s = getSocketables().find((x) => norm(x.nameEn) === norm(n));
    if (!s) errors.push(isEn ? `Socketable "${n}" was not found` : `找不到鑲嵌物「${n}」`); else socks.push(s.id);
  }
  return { entry, ethereal: it.ethereal, sockets: socks.length ? socks : undefined, socketCount: it.socketCount };
}

/** 小型咒符：全抗 +5 或單項抗性 +11，加 +20 生命（魔法品質的前綴＋「活力之」後綴，都是遊戲詞綴表的上限） */
const SMALL: Record<string, { code: string; value: number; zh: string; en: string }> = {
  all: { code: 'res-all', value: 5, zh: '全抗', en: 'All Res' }, fire: { code: 'res-fire', value: 11, zh: '火抗', en: 'Fire Res' }, cold: { code: 'res-cold', value: 11, zh: '冰抗', en: 'Cold Res' },
  ltng: { code: 'res-ltng', value: 11, zh: '電抗', en: 'Lightning Res' }, pois: { code: 'res-pois', value: 11, zh: '毒抗', en: 'Poison Res' },
};
function smallCharmEntry(kind: string, isEn: boolean): CatalogEntry | undefined {
  const k = SMALL[kind]; if (!k) return undefined;
  return customEntry({ baseCode: 'cm1', name: isEn ? `${k.en} Life Small Charm` : `${k.zh}生命小符`, affixes: [{ code: k.code, value: k.value }, { code: 'hp', value: 20 }] });
}

export function resolvePreset(p: SimPreset, isEn = false): ResolvedPreset {
  const errors: string[] = []; const equipped: EquippedMap = {};
  (Object.keys(p.items) as DollSlot[]).forEach((k) => { const r = resolveItem(p.items[k]!, errors, isEn); if (r) equipped[k] = r; });
  const charms: CatalogEntry[] = [];
  p.charms.forEach((c) => {
    if (c.small) { const e = smallCharmEntry(c.small, isEn); if (e) charms.push(e); else errors.push(isEn ? `Unknown small charm "${c.small}"` : `不認得的小型咒符「${c.small}」`); return; }
    if (c.skillerOf) { const e = skillerEntry(c.skillerOf, errors, isEn); if (e) charms.push(e); return; }
    const r = resolveItem(c, errors, isEn); if (r) charms.push(r.entry);
  });
  return { equipped, charms, errors };
}
