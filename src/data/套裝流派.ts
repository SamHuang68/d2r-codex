import { getCatalog } from '../engine/catalog';
import { gameData } from '../engine/data';
import { SIM_PRESETS, type SimPreset } from './simulatorPresets';
import { DOLL_SLOT_KIND, type DollSlot } from '../components/simulator/v2/types';

const routes: Record<string, [string, string, string, string]> = {
  ama: ['m_avina_s_battle_hymn', 'ama-strafe', '用冰凍箭控場，冷霜箭強化範圍傷害，穿透讓箭矢可接續命中。', 'Freeze packs with Freezing Arrow. Cold Arrow boosts damage and Pierce helps hit successive targets.'],
  sor: ['tal_rasha_s_wrappings', 'sor-blizzard', '先用冰暴覆蓋怪群，再用傳送調整位置，冰寒專精削弱敵人冰抗。', 'Cast Blizzard over packs, reposition with Teleport and use Cold Mastery to lower cold resistance.'],
  pal: ['griswold_s_legacy', 'pal-zealot', '用狂熱靈氣加快熱忱打擊，神聖之盾維持近戰格擋。', 'Use Fanaticism to speed up Zeal and Holy Shield for melee blocking.'],
  nec: ['trang_oul_s_avatar', 'nec-poison-nova', '先施放降低抗性，再用劇毒新星覆蓋周圍敵人，最後以屍爆清場。', 'Cast Lower Resist before Poison Nova, then finish packs with Corpse Explosion.'],
  bar: ['immortal_king', 'bar-whirlwind', '先開戰鬥命令，再用旋風斬穿過怪群。套裝使用雙手鎚，優先投入釘鎚專精。', 'Use Battle Orders before Whirlwind. Invest in Mace Mastery for the two-handed set maul.'],
  dru: ['aldur_s_watchtower', 'dru-fury', '變身狼人後以狂怒連擊，搭配狼獾之心提高物理輸出。', 'Shift into Werewolf and chain Fury attacks with Heart of Wolverine for physical damage.'],
  ass: ['natalya_s_odium', 'ass-blade-fury', '以狂怒旋刃遠距攻擊，爪專精搭配套裝爪，能量消解補足防禦。', 'Use Blade Fury at range, Claw Mastery for the set claw and Fade for defense.'],
  war: ['horazon_s_splendor', 'war-eldritch-blade', '套裝魔典搭配單手武器，以邪異轟擊輸出，靈能護盾支援近戰。', 'Pair the set grimoire with a one-handed weapon. Attack with Eldritch Blast and defend with Psychic Ward.'],
};

export function setProfile(code: string) {
  const route = routes[code];
  if (!route) return;
  const [id, build, zh, en] = route;
  const base = SIM_PRESETS.find(p => p.build === build && p.tier === 'bis')!;
  const set = gameData.sets?.find(s => s.id === id);
  if (!set) return;
  const pieces = getCatalog().filter(e => e.setId === id);
  const items = { ...base.items };
  for (const piece of pieces) {
    const slot = (Object.keys(DOLL_SLOT_KIND) as DollSlot[]).find(k => DOLL_SLOT_KIND[k] === piece.slot)!;
    items[slot] = { nameEn: piece.nameEn };
    if (piece.twoHanded) delete items.shieldI;
  }
  const preset: SimPreset = { ...base, id: 'set:' + id, name: set.name ?? set.nameEn, items, notes: zh };
  if (code === 'pal') preset.skill = { ...base.skill, fill: ['Vigor', 'Sacrifice'] };
  if (code === 'nec') preset.skill = { ...base.skill, fill: [...(base.skill.fill ?? []), 'Corpse Explosion'] };
  if (code === 'ass') preset.skill = { ...base.skill, synergy: false, fill: ['Blade Sentinel', 'Blade Shield'] };
  if (code === 'war') preset.skill = { ...base.skill, synergy: false, fill: ['Hex Purge', 'Cleave', 'Blade Warp', 'Hex Bane'] };
  if (code === 'bar') preset.skill = { main: 'Whirlwind', extra: { 'Mace Mastery': 20, 'Battle Orders': 20, 'Natural Resistance': 1 }, fill: ['Shout', 'Iron Skin'] };
  if (code === 'ama') {
    preset.rest = 'vit';
    preset.skill = { main: 'Freezing Arrow', extra: { 'Cold Arrow': 20, Pierce: 8 }, fill: ['Ice Arrow', 'Valkyrie', 'Pierce'] };
    preset.charms = base.charms.map(c => c.nameEn === 'Bone Break' ? { nameEn: 'Cold Rupture' } : c.skillerOf ? { ...c, skillerOf: 'Freezing Arrow' } : c);
  }
  return { preset, pieces, set, zh, en };
}
