/**
 * 任務寶典：27 個任務與 4 個世界事件的代表縮圖與主題名稱。
 */

export interface QuestVisualInfo {
  /** 縮圖名稱，見 monsterImages.ts 的 printImage */
  print: string;
  subjectZh: string;
  subjectEn: string;
  isBoss?: boolean;
}

const QUEST_VISUAL_MAP: Record<string, QuestVisualInfo> = {
  // ── ACT 1 ──
  act1_q1: {
    print: 'e-hand',
    subjectZh: '殭屍與屍火',
    subjectEn: 'Zombies & Corpsefire',
  },
  act1_q2: {
    print: 'bloodraven',
    subjectZh: '血鴉 (墮落俠盜)',
    subjectEn: 'Blood Raven',
    isBoss: true,
  },
  act1_q3: {
    print: 'griswold',
    subjectZh: '格里斯瓦德 (崔斯特姆)',
    subjectEn: 'Griswold',
    isBoss: true,
  },
  act1_q4: {
    print: 'countess',
    subjectZh: '女伯爵 (符文寶庫)',
    subjectEn: 'The Countess',
    isBoss: true,
  },
  act1_q5: {
    print: 'smith',
    subjectZh: '鐵匠 (恰西的魔法槌)',
    subjectEn: 'The Smith',
    isBoss: true,
  },
  act1_q6: {
    print: 'andariel',
    subjectZh: '安達莉爾 (苦痛女王)',
    subjectEn: 'Andariel',
    isBoss: true,
  },

  // ── ACT 2 ──
  act2_q1: {
    print: 'radament',
    subjectZh: '羅達門特 (木乃伊領主)',
    subjectEn: 'Radament',
    isBoss: true,
  },
  act2_q2: {
    print: 'e-cube',
    subjectZh: '赫拉迪姆方塊與法杖',
    subjectEn: 'Horadric Cube & Staff',
  },
  act2_q3: {
    print: 'clawviper',
    subjectZh: '利爪蝮蛇神殿',
    subjectEn: 'Claw Viper Temple',
  },
  act2_q4: {
    print: 'willowisp',
    subjectZh: '秘法聖殿幽靈',
    subjectEn: 'Arcane Specters',
  },
  act2_q5: {
    print: 'summoner',
    subjectZh: '召喚師 (赫拉森法師)',
    subjectEn: 'The Summoner',
    isBoss: true,
  },
  act2_q6: {
    print: 'duriel',
    subjectZh: '都瑞爾 (痛苦之王)',
    subjectEn: 'Duriel',
    isBoss: true,
  },

  // ── ACT 3 ──
  act3_q1: {
    print: 'e-bird',
    subjectZh: '黃金鳥 (海法斯巫師)',
    subjectEn: 'The Golden Bird',
  },
  act3_q2: {
    print: 'e-dagger',
    subjectZh: '吉得賓匕首守護者',
    subjectEn: 'The Gidbinn Guardian',
  },
  act3_q3: {
    print: 'e-tome',
    subjectZh: '藍伊森之書 (殘破神殿)',
    subjectEn: "Lam Esen's Tome",
  },
  act3_q4: {
    print: 'e-whip',
    subjectZh: '克林姆的連枷與遺願',
    subjectEn: "Khalim's Will",
  },
  act3_q5: {
    print: 'councilmember',
    subjectZh: '崔凡克瘸子最高議會',
    subjectEn: 'High Council of Travincal',
    isBoss: true,
  },
  act3_q6: {
    print: 'mephisto',
    subjectZh: '墨菲斯托 (憎恨之王)',
    subjectEn: 'Mephisto',
    isBoss: true,
  },

  // ── ACT 4 ──
  act4_q1: {
    print: 'izual',
    subjectZh: '墮落大天使 伊卒爾',
    subjectEn: 'Izual (Fallen Angel)',
    isBoss: true,
  },
  act4_q2: {
    print: 'hephasto',
    subjectZh: '海法斯特 (地獄熔爐鐵匠)',
    subjectEn: 'Hephasto the Armorer',
    isBoss: true,
  },
  act4_q3: {
    print: 'diablo',
    subjectZh: '迪亞布羅 (恐懼之王)',
    subjectEn: 'Diablo (Lord of Terror)',
    isBoss: true,
  },

  // ── ACT 5 ──
  act5_q1: {
    print: 'e-whip',
    subjectZh: '督軍 山克 (圍城投石車)',
    subjectEn: 'Shenk the Overseer',
    isBoss: true,
  },
  act5_q2: {
    print: 'e-blades',
    subjectZh: '亞瑞特高地野蠻人戰俘',
    subjectEn: 'Mount Arreat Captives',
  },
  act5_q3: {
    print: 'e-ice',
    subjectZh: '冰霜女魔與安亞 (冰凍囚牢)',
    subjectEn: 'Frozen Anya & Yeti',
  },
  act5_q4: {
    print: 'nihlathakboss',
    subjectZh: '尼拉塞克 (沃特之廳屍爆)',
    subjectEn: 'Nihlathak',
    isBoss: true,
  },
  act5_q5: {
    print: 'colossal1',
    subjectZh: '遠古人三大野蠻人祖靈',
    subjectEn: 'The Ancients (Talic/Madawc/Korlic)',
    isBoss: true,
  },
  act5_q6: {
    print: 'baal',
    subjectZh: '巴爾 (毀滅之王)',
    subjectEn: 'Baal (Lord of Destruction)',
    isBoss: true,
  },
};

const WORLD_EVENT_VISUAL_MAP: Record<string, QuestVisualInfo> = {
  secret_cow_level: {
    print: 'bovine',
    subjectZh: '地獄母牛與母牛王',
    subjectEn: 'The Secret Cow Level (Hell Bovine)',
    isBoss: true,
  },
  uber_tristram: {
    print: 'e-torch',
    subjectZh: '紅門六王與地獄火炬',
    subjectEn: 'Pandemonium Event & Hellfire Torch',
    isBoss: true,
  },
  diablo_clone: {
    print: 'diablo',
    subjectZh: '地表暗黑破壞神 (喬丹祭儀)',
    subjectEn: 'Diablo Clone (Stone of Jordan)',
    isBoss: true,
  },
  terror_zones: {
    print: 'e-horns',
    subjectZh: '邪惡威脅區域 (Terror Zones)',
    subjectEn: 'Terror Zones (TZ Dynamic Scaling)',
  },
};

/** 任務的縮圖與首領資訊 */
export function getQuestVisual(questId: string): QuestVisualInfo {
  return QUEST_VISUAL_MAP[questId] ?? { print: 'e-horns', subjectZh: '任務目標', subjectEn: 'Quest Objective' };
}

/** 世界事件的縮圖 */
export function getWorldEventVisual(eventId: string): QuestVisualInfo {
  return WORLD_EVENT_VISUAL_MAP[eventId] ?? { print: 'e-horns', subjectZh: '世界事件', subjectEn: 'World Event' };
}
