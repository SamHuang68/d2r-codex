import { SIM_PRESETS, type SimPreset } from './simulatorPresets';

// 以原始流派名稱對應，避免首頁排序或語系改變時套錯範本。
const templates: Record<string, string> = {
  '惡魔使役流 (Demon Commander)': 'war-demon-enslavement',
  '混沌火影術士 (Chaos Pyromancer)': 'war-chaos-apocalypse',
  '邪異虛空近戰流 (Eldritch Blade)': 'war-eldritch-blade',
  '純冰暴風雪 (Pure Blizzard)': 'sor-blizzard',
  '無限電法 (Lightning Infinity)': 'sor-lightning',
  '隕石火球法 (Meteor & Fireball)': 'sor-fire',
  '祝槌騎 (Hammerdin)': 'pal-hammerdin',
  '盾牌重擊騎 (Smiter)': 'pal-zealot',
  '天神之拳聖騎士 (FoHdin)': 'pal-foh',
  '純召死靈 (Fishymancer)': 'nec-summoner',
  '毒死靈 (Poison Nova Necro)': 'nec-poison-nova',
  '純骨矛死靈 (Bone Spear Necro)': 'nec-bone-spear',
  '標槍電馬 (Javazon)': 'ama-lightning-fury',
  '信心多重箭弓馬 (Multi-Shot Bowazon)': 'ama-multishot',
  '砲轟弓馬 (Strafe Bowazon)': 'ama-strafe',
  '打寶翻屍狂 (Horker / Gold Find Barb)': 'bar-whirlwind',
  '狂暴近戰野蠻人 (Berserk Barb)': 'bar-berserk',
  '雙悔恨旋風野蠻人 (Whirlwind Barb)': 'bar-whirlwind',
  '嵌飾武學刺客 (Mosaic Martial Arts)': 'ass-mosaic',
  '電陷阱刺客 (Trapasin)': 'ass-lightning-trap',
  '狂怒旋刃飛鏢刺客 (Blade Fury Sin)': 'ass-blade-fury',
  '風德 (Wind Druid)': 'dru-tornado',
  '狂怒變形狼德 (Fury Wolf)': 'dru-fury',
  '裂地火德 (Fire Druid)': 'dru-fire',
};

export function endgamePreset(name: string, code: string): SimPreset | undefined {
  const base = SIM_PRESETS.find(p => p.classCode === code && p.build === templates[name] && p.tier === 'bis');
  if (!base) return undefined;
  if (name === '盾牌重擊騎 (Smiter)') return {
    ...base, id: 'pal-smiter:bis', name,
    skill: { main: 'Smite', extra: { Fanaticism: 20, 'Holy Shield': 20 }, fill: ['Defiance'] },
    items: { ...base.items, body: { nameEn: 'Fortitude', baseNameEn: 'Archon Plate' }, gloves: { nameEn: "Dracul's Grasp" } },
  };
  if (name === '打寶翻屍狂 (Horker / Gold Find Barb)') return {
    ...base, id: 'bar-horker:bis', name,
    skill: { main: 'Whirlwind', extra: { 'Find Potion': 20, 'Find Item': 15, 'Battle Orders': 20 }, fill: ['Blade Mastery'] },
    items: { ...base.items, head: { nameEn: "Arreat's Face" }, weaponII: { nameEn: 'Blade of Ali Baba' } },
  };
  if (name === '雙悔恨旋風野蠻人 (Whirlwind Barb)') return {
    ...base, items: { ...base.items, shieldI: { nameEn: 'Grief' } },
  };
  return base;
}
