import { CHARACTER_CLASSES_DATA } from './classes';
import { CLASS_CODE_ZH, skillById, skillNameEn, skillPointBudget } from '../engine/skills';
import { endgamePreset } from './endgame';
import { setProfile } from './套裝流派';
import { stateFromPreset } from './presetState';
import type { SimPreset } from './simulatorPresets';

// 只在建置時解析，避免首頁載入模擬器與整份物品資料。
function describe(preset: SimPreset) {
  const { snap, notes } = stateFromPreset(preset);
  const skills = Object.entries(snap.skillPoints).map(([id, n]) => {
    const s = skillById(id)!;
    return { id, n, zh: s.name ?? s.nameEn, en: skillNameEn(s)! };
  }).sort((a, b) => Number(b.id === snap.activeSkillId) - Number(a.id === snap.activeSkillId) || b.n - a.n);
  const total = skills.reduce((sum, s) => sum + s.n, 0);
  if (notes.length || total !== skillPointBudget(snap.level, snap.quests.skillPts)) {
    throw new Error(`${preset.name} 配點異常（${total}）${notes.join('、')}`);
  }
  const gear = Object.entries(snap.equipped).map(([slot, item]) => ({
    slot, zh: item.entry.name, en: item.entry.nameEn, eth: !!item.ethereal,
  }));
  return { skills, gear, total, level: snap.level };
}

export const guideProfiles: Record<string, ReturnType<typeof describe>> = {};
for (const hero of CHARACTER_CLASSES_DATA) {
  const code = Object.keys(CLASS_CODE_ZH).find(k => CLASS_CODE_ZH[k] === hero.name)!;
  for (const build of hero.popularBuilds) guideProfiles[build.name] = describe(endgamePreset(build.name, code)!);
  guideProfiles[hero.name] = describe(setProfile(code)!.preset);
}
