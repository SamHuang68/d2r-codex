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
    skill: { main: 'Smite', extra: { Fanaticism: 20, 'Holy Shield': 20, Salvation: 1 }, fill: ['Defiance', 'Resist Lightning'] },
    items: { ...base.items, body: { nameEn: 'Fortitude', baseNameEn: 'Archon Plate' }, gloves: { nameEn: "Dracul's Grasp" } },
  };
  if (name === '打寶翻屍狂 (Horker / Gold Find Barb)') return {
    ...base, id: 'bar-horker:bis', name,
    skill: { main: 'Whirlwind', extra: { 'Find Potion': 20, 'Find Item': 15, 'Battle Orders': 20 }, fill: ['Blade Mastery'] },
    items: { ...base.items, head: { nameEn: "Arreat's Face" }, weaponII: { nameEn: 'Blade of Ali Baba' } },
  };
  if (name === '雙悔恨旋風野蠻人 (Whirlwind Barb)') return {
    ...base, items: { ...base.items, shieldI: { nameEn: 'Grief' }, head: { nameEn: "Arreat's Face" }, boots: { nameEn: 'Gorerider' } },
    skill: { main: 'Whirlwind', extra: { 'Blade Mastery': 20, 'Battle Orders': 20, 'Iron Skin': 20, 'Natural Resistance': 1 }, fill: ['Shout'] },
  };
  // 職業圖鑑的核心技能優先於通用頂裝的剩餘點數與協同順序。
  const gear = (nameEn: string, baseNameEn?: string) => ({ nameEn, baseNameEn });
  const armor = gear('Fortitude', 'Archon Plate');
  const oak = gear('Heart of the Oak', 'Scourge');
  const spirit = gear('Spirit', 'Monarch');
  const griffon = gear("Griffon's Eye");
  const gore = gear('Gorerider');
  const changes: Record<string, { items?: SimPreset['items']; skill?: Partial<SimPreset['skill']> }> = {
    'ama-lightning-fury': { items: { head: griffon, weaponI: { ...base.items.weaponI!, ethereal: true } } },
    'ama-multishot': {
      items: { weaponI: gear('Faith', 'Grand Matron Bow'), body: armor, head: gear("Andariel's Visage") },
      skill: { extra: { 'Guided Arrow': 20, 'Critical Strike': 20, Valkyrie: 20, Pierce: 1 }, fill: ['Pierce', 'Penetrate'] },
    },
    'ama-strafe': { items: { body: armor, neck: gear("Atma's Scarab"), boots: gore } },
    'sor-blizzard': { items: { body: gear('Skin of the Vipermagi') }, skill: { extra: { Teleport: 1, 'Cold Mastery': 20 }, synergy: false, fill: ['Glacial Spike', 'Ice Blast', 'Ice Bolt'] } },
    'sor-lightning': { skill: { extra: { ...base.skill.extra, Warmth: 1, 'Static Field': 2 } }, items: { head: griffon, body: gear('Enigma', 'Dusk Shroud') } },
    'sor-fire': { items: { weaponI: oak, body: gear('Skin of the Vipermagi') }, skill: { extra: { Teleport: 1, 'Fire Mastery': 20, Warmth: 20, 'Fire Ball': 20 }, synergy: false, fill: ['Fire Bolt'] } },
    'nec-summoner': { items: { weaponI: gear('Arm of King Leoric') }, skill: { extra: { 'Skeleton Mastery': 20, 'Corpse Explosion': 20, 'Amplify Damage': 1, 'Raise Skeletal Mage': 20 }, fill: ['Golem Mastery', 'Revive'] } },
    'nec-bone-spear': { skill: { fill: ['Corpse Explosion'] } },
    'nec-poison-nova': { skill: { fill: [...(base.skill.fill ?? []), 'Corpse Explosion'] }, items: { gloves: gear("Trang-Oul's Claws"), belt: gear("Trang-Oul's Girth"), shieldI: gear("Trang-Oul's Wing") } },
    'pal-hammerdin': { skill: { synergy: false, fill: ['Blessed Aim'] } },
    'pal-foh': { skill: { extra: { 'Holy Bolt': 20, Conviction: 20, 'Holy Shield': 1 }, synergy: false, fill: ['Holy Shock', 'Holy Shield'] } },
    'bar-berserk': { items: { body: armor, boots: gore } },
    'ass-lightning-trap': { skill: { fill: ['Death Sentry', 'Fire Trauma'] } },
    'ass-mosaic': { items: { shieldI: gear('Mosaic'), head: griffon }, skill: { extra: { 'Dragon Talon': 1, 'Dragon Claw': 1, 'Claw Mastery': 20, Fade: 1 } } },
    'ass-blade-fury': { skill: { synergy: false, fill: ['Blade Sentinel', 'Blade Shield'] } },
    'dru-tornado': { skill: { fill: ['Oak Sage', 'Summon Spirit Wolf'] }, items: { weaponI: oak, shieldI: spirit } },
    'dru-fire': { items: { weaponI: oak, shieldI: spirit }, skill: { extra: { 'Oak Sage': 20, Volcano: 20, Armageddon: 20 }, synergy: false, fill: ['Molten Boulder', 'Firestorm'] } },
    'war-chaos-apocalypse': { items: { weaponI: gear('Wizardspike'), head: griffon } },
    'war-eldritch-blade': { items: { gloves: gear("Dracul's Grasp") }, skill: { synergy: false, fill: ['Blade Warp', 'Hex Purge', 'Cleave'] } },
  };
  const change = changes[base.build];
  if (change) return { ...base, items: { ...base.items, ...change.items }, skill: { ...base.skill, ...change.skill } };

  return base;
}
