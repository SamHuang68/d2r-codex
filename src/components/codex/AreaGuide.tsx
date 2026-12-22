import React, { useState, useMemo } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { AREA_LEVELS_DATA, TERROR_ZONE_GUIDE } from '../../data/areaLevels';
import { 
  Search, 
  } from 'lucide-react';
import { GameIcon } from '../common/GameIcons';
import { PageHeader } from '../common/PageHeader';
import { announceAct } from '../../utils/actMusicBus';
import { actSceneVars } from '../../utils/sceneArt';

/**
 * 五大章節原版地理環境設定
 */
interface ActGeographyHub {
  act: number;
  titleZh: string;
  titleEn: string;
  hubNameZh: string;
  hubNameEn: string;
  environmentZh: string;
  environmentEn: string;
  taglineZh: string;
  taglineEn: string;
  alvl85Count: number;
}

const translateImmunity = (im: string): string => {
  if (im === '各類混合免疫') return 'Mixed Immunities';
  if (im.includes('各波次不同')) return 'Varies by Wave (5 Minion Waves)';
  if (im.includes('無原生免疫')) return 'No Native Immunities (Non-Elites)';
  if (im.includes('艾德瑞奇')) return 'Cold Immune (Eldritch)';
  if (im.includes('山克')) return 'Various Immunities (Shenk)';
  if (im.includes('冰寒') || im.includes('寒冷')) return 'Cold';
  if (im.includes('火焰')) return 'Fire';
  if (im.includes('閃電') || im.includes('電擊')) return 'Lightning';
  if (im.includes('毒素')) return 'Poison';
  if (im.includes('物理')) return 'Physical';
  if (im.includes('魔法')) return 'Magic';
  return im;
};

const ACT_GEOGRAPHY_HUBS: ActGeographyHub[] = [
  {
    act: 1,
    titleZh: '第 1 章',
    titleEn: 'Act I',
    hubNameZh: '俠盜營地',
    hubNameEn: 'Rogue Encampment',
    environmentZh: '盲目之眼姐妹會修道院 · 潮濕荒野與幽暗密林',
    environmentEn: 'Sisterhood of the Sightless Eye Monastery · Moor & Deep Forest',
    taglineZh: '聖休亞瑞的起點，苔蘚石牆與修道院深處埋藏著無盡秘密。',
    taglineEn: 'The starting ground of Sanctuary, ancient stone walls sheltering dark secrets.',
    alvl85Count: 3,
  },
  {
    act: 2,
    titleZh: '第 2 章',
    titleEn: 'Act II',
    hubNameZh: '魯高因',
    hubNameEn: 'Lut Gholein',
    environmentZh: '沙漠明珠 · 燥熱黃沙、赫拉迪姆古墓與秘法聖殿',
    environmentEn: 'Jewel of the Desert · Arid Dunes, Ancient Tombs & Arcane Sanctuary',
    taglineZh: '烈日炙烤下的金黃王都，地下長眠著赫拉迪姆先賢與虛空星系。',
    taglineEn: 'A golden desert port under scorching sun, hiding ancient Horadric tombs.',
    alvl85Count: 2,
  },
  {
    act: 3,
    titleZh: '第 3 章',
    titleEn: 'Act III',
    hubNameZh: '庫拉斯特港口',
    hubNameEn: 'Kurast Docks',
    environmentZh: '雨林古都 · 泥濘沼澤、薩卡蘭姆神廟與憎恨囚牢',
    environmentEn: 'Jungle Port of Kurast · Swamps, Zakarum Temples & Durance of Hate',
    taglineZh: '墨菲斯托腐化力量吞噬的古老雨林，崔凡克長老固守著古都祭壇。',
    taglineEn: 'Prime Evil corruption creeping through rain-soaked jungles and ancient temples.',
    alvl85Count: 4,
  },
  {
    act: 4,
    titleZh: '第 4 章',
    titleEn: 'Act IV',
    hubNameZh: '混沌界要塞',
    hubNameEn: 'The Pandemonium Fortress',
    environmentZh: '天堂前哨 · 絕望平原、地獄熔岩血河與混沌魔殿',
    environmentEn: 'Heavenly Outpost · Plains of Despair, River of Flame & Chaos Sanctuary',
    taglineZh: '高階天堂駐守地獄咽喉的最後要塞，盡頭即是恐懼之王迪亞布羅的神殿。',
    taglineEn: 'The last divine bastion at the gates of the Burning Hells, leading to Diablo.',
    alvl85Count: 2,
  },
  {
    act: 5,
    titleZh: '第 5 章',
    titleEn: 'Act V',
    hubNameZh: '哈洛加斯',
    hubNameEn: 'Harrogath',
    environmentZh: '聖山要塞 · 亞瑞特雪峰、遠古人祭壇與世界之石要塞',
    environmentEn: 'Mount Arreat Bastion · Snowy Ridges, Arreat Summit (Ancients) & Worldstone Keep',
    taglineZh: '野蠻人家園的最後陣地，冰雪山巔直通聖休亞瑞的核心——世界之石。',
    taglineEn: 'The barbarian homeland standing against Baal, guarding the Worldstone Chamber.',
    alvl85Count: 4,
  },
];

/**
 * TC87 五大頂級聖地資訊定義
 */
interface SuperFarmingArea {
  id: string;
  act: number;
  nameZh: string;
  nameEn: string;
  locationZh: string;
  locationEn: string;
  alvl: number;
  difficulty: number; // 1 to 5
  immunitiesZh: string[];
  immunitiesEn: string[];
  recommendedBuildsZh: { name: string; tag: string }[];
  recommendedBuildsEn: { name: string; tag: string }[];
  keyDropsZh: string;
  keyDropsEn: string;
  tacticalTipZh: string;
  tacticalTipEn: string;
}

const SUPER_FARMING_AREAS: SuperFarmingArea[] = [
  {
    id: 'the_pit',
    act: 1,
    nameZh: '地穴',
    nameEn: 'The Pit',
    locationZh: '第 1 章 · 泰摩高地',
    locationEn: 'Act I · Tamoe Highland',
    alvl: 85,
    difficulty: 2,
    immunitiesZh: ['火焰免疫', '冰寒免疫', '閃電免疫 (偶爾)'],
    immunitiesEn: ['Fire Immune', 'Cold Immune', 'Light Immune (rare)'],
    recommendedBuildsZh: [
      { name: '閃電標馬', tag: 'Javazon' },
      { name: '物理弓馬', tag: 'Bowazon' },
      { name: '劇毒死靈', tag: 'Poison Necro' },
      { name: '雙熱聖騎', tag: 'Zealot' },
    ],
    recommendedBuildsEn: [
      { name: 'Lightning Javazon', tag: 'Javazon' },
      { name: 'Physical Bowazon', tag: 'Bowazon' },
      { name: 'Poison Necromancer', tag: 'Poison Necro' },
      { name: 'Zealot Paladin', tag: 'Zealot' },
    ],
    keyDropsZh: 'TC87 頂級神裝（風之力、獅鷲之眼）、高階符文組頂級白裝/無形底材',
    keyDropsEn: 'TC87 Uniques (Windforce, Griffon), High Runes, Elite Eth Runeword Bases',
    tacticalTipZh: '全暗黑怪密最高、怪物血量偏低之打寶聖殿！物理與投擲極速清場，第 2 層必設輝煌金色寶箱。',
    tacticalTipEn: 'Dense, fragile monster packs perfect for fast clears. Guaranteed glittering chest on Level 2.',
  },
  {
    id: 'ancient_tunnels',
    act: 2,
    nameZh: '古代通道',
    nameEn: 'Ancient Tunnels',
    locationZh: '第 2 章 · 失落古城',
    locationEn: 'Act II · Lost City',
    alvl: 85,
    difficulty: 2,
    immunitiesZh: ['閃電免疫', '火焰免疫', '毒素免疫 (★ 0 原生冰免)'],
    immunitiesEn: ['Light Immune', 'Fire Immune', 'Poison Immune (★ 0 Cold Immune)'],
    recommendedBuildsZh: [
      { name: '純冰暴風雪法師', tag: 'Blizzard Sorc' },
      { name: '冰封球法師', tag: 'Orb Sorc' },
      { name: '純骨死靈', tag: 'Bone Necro' },
      { name: '祝福之鎚聖騎', tag: 'Hammerdin' },
    ],
    recommendedBuildsEn: [
      { name: 'Blizzard Sorceress', tag: 'Blizzard Sorc' },
      { name: 'Frozen Orb Sorceress', tag: 'Orb Sorc' },
      { name: 'Bone Necromancer', tag: 'Bone Necro' },
      { name: 'Hammerdin', tag: 'Hammerdin' },
    ],
    keyDropsZh: '泰瑞爾之力、死亡之網、次元碎片、年歲之冠等 TC87 終極暗金',
    keyDropsEn: "Tyrael's Might, Death's Web, Death's Fathom, Crown of Ages",
    tacticalTipZh: '85 級地城中少數完全沒有原生冰冷免疫怪物的區域！純冰暴風雪法師拓荒的第一朝聖首選。',
    tacticalTipEn: 'One of the few Level 85 areas with zero native Cold Immunes. Blizzard Sorceress holy grail haven.',
  },
  {
    id: 'travincal',
    act: 3,
    nameZh: '崔凡克',
    nameEn: 'Travincal',
    locationZh: '第 3 章 · 評議會神廟',
    locationEn: 'Act III · Zakarum Temple',
    alvl: 82,
    difficulty: 3,
    immunitiesZh: ['火焰免疫', '閃電免疫 (多隨機雙抗)'],
    immunitiesEn: ['Fire Immune', 'Light Immune (Random Affixes)'],
    recommendedBuildsZh: [
      { name: '打錢翻屍野蠻人', tag: 'Horker Barb' },
      { name: '盾擊/雙熱聖騎', tag: 'Smiter / Zeal' },
      { name: '祝福之鎚聖騎', tag: 'Hammerdin' },
    ],
    recommendedBuildsEn: [
      { name: 'Find Item Horker Barb', tag: 'Horker Barb' },
      { name: 'Smiter / Zealot', tag: 'Smiter / Zeal' },
      { name: 'Hammerdin', tag: 'Hammerdin' },
    ],
    keyDropsZh: '高級符文 (喬 Jah / 貝 Ber / 羅 Lo)、喬丹之石、馬拉的萬花筒、百萬金幣',
    keyDropsEn: 'High Runes (Jah/Ber/Lo), Stone of Jordan, Mara, Million Gold Stashes',
    tacticalTipZh: '瘸子議會成員固定掉落池＋翻屍雙倍判定！符文與暗金首飾產出之巔；務必堆疊 75% 火抗以防九頭蛇。',
    tacticalTipEn: 'High Council members drop exceptional runes and jewelry. Max Fire Res is vital vs Hydras.',
  },
  {
    id: 'chaos_sanctuary',
    act: 4,
    nameZh: '混沌魔殿',
    nameEn: 'The Chaos Sanctuary',
    locationZh: '第 4 章 · 熔岩地獄深處',
    locationEn: 'Act IV · River of Flame Terminal',
    alvl: 85,
    difficulty: 4,
    immunitiesZh: ['火焰免疫 (毒魔領主)', '冰寒免疫 (遺忘騎士)', '閃電免疫 (暴風施術者)'],
    immunitiesEn: ['Fire (Venom Lord)', 'Cold (Oblivion Knight)', 'Light (Storm Caster)'],
    recommendedBuildsZh: [
      { name: '祝福之鎚聖騎', tag: 'Hammerdin' },
      { name: '無限電標馬', tag: 'Infinity Javazon' },
      { name: '新星/電法', tag: 'Nova / Light Sorc' },
      { name: '雙夢熱誠聖騎', tag: 'Dual Dream' },
    ],
    recommendedBuildsEn: [
      { name: 'Blessed Hammer Paladin', tag: 'Hammerdin' },
      { name: 'Infinity Javazon', tag: 'Infinity Javazon' },
      { name: 'Nova / Light Sorc', tag: 'Nova / Light Sorc' },
      { name: 'Dual Dream Paladin', tag: 'Dual Dream' },
    ],
    keyDropsZh: '全暗黑 TC87 裝備庫、迪亞布羅燃燒精華 (重置徽章材料)、90+ 級極限經驗',
    keyDropsEn: 'Full TC87 Drop Pool, Burning Essence of Terror, 90+ Fast Leveling',
    tacticalTipZh: '解開 5 大封印並擊殺大臣召喚暗黑破壞神迪亞布羅！怪密極高，需注意遺忘騎士之衰老詛咒。',
    tacticalTipEn: 'Break 5 seals and slay grand viziers to summon Diablo. High density and extreme rewards.',
  },
  {
    id: 'worldstone_keep',
    act: 5,
    nameZh: '世界之石要塞 & 毀滅王座',
    nameEn: 'Worldstone Keep & Throne',
    locationZh: '第 5 章 · 亞瑞特聖山之巔',
    locationEn: 'Act V · Mount Arreat Summit',
    alvl: 85,
    difficulty: 5,
    immunitiesZh: ['全元素混合極限免疫', '電鬼 (閃電齊射)', '娃娃 (近戰自爆)'],
    immunitiesEn: ['Mixed Extreme Immunities', 'Black Souls (Lightning)', 'Stygian Dolls (Death Explosion)'],
    recommendedBuildsZh: [
      { name: '終極全能畢業流派', tag: 'Endgame All-Rounder' },
      { name: '神裝標馬', tag: 'Geared Javazon' },
      { name: '謎團祝槌騎', tag: 'Enigma Hammerdin' },
      { name: '召喚死靈軍團', tag: 'Summon Army' },
    ],
    recommendedBuildsEn: [
      { name: 'Endgame All-Rounder', tag: 'Endgame All-Rounder' },
      { name: 'High-End Javazon', tag: 'Geared Javazon' },
      { name: 'Enigma Hammerdin', tag: 'Enigma Hammerdin' },
      { name: 'Summoner Necromancer', tag: 'Summon Army' },
    ],
    keyDropsZh: '毀滅精華 (巴爾)、泰瑞爾之力、全 D2R 頂裝掉落終點站、99 級衝榜殿堂',
    keyDropsEn: 'Destruction Essence (Baal), Tyrael, Highest Endgame Items, Level 99 Grind',
    tacticalTipZh: '全遊戲最致命高危戰區！五波僕從狂潮與巴爾王座，需極致電抗防止黑魂秒殺並防禦娃娃自爆。',
    tacticalTipEn: 'Most dangerous zone in Sanctuary. 5 waves of Baal minions offering the pinnacle of experience.',
  },
];

/** 免疫清單：以元素色標示，不加外框 */
const Immunities: React.FC<{ list: string[] }> = ({ list }) => (
  <>
    {list.map((im) => (
      <span key={im} className={`font-bold ${
        /冰寒|寒冷|Cold/.test(im) ? 'text-d2-cold'
        : /火焰|Fire/.test(im) ? 'text-d2-fire'
        : /閃電|Light/.test(im) ? 'text-d2-lightning'
        : /毒素|Poison/.test(im) ? 'text-d2-poison'
        : 'text-sanctuary-200'}`}>{im}</span>
    ))}
  </>
);

export const AreaGuide: React.FC = () => {
  const { t, isEn } = useLanguage();
  const [selectedAct, setSelectedActRaw] = useState<number | 'all'>('all');
  const setSelectedAct = (a: number | 'all') => { setSelectedActRaw(a); announceAct(a === 'all' ? 0 : a); };
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [onlyAlvl85, setOnlyAlvl85] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<'areas' | 'terror_zone'>('areas');
  const [activeSuperAreaId, setActiveSuperAreaId] = useState<string | null>(null);

  // Filtered areas
  const filteredAreas = useMemo(() => {
    return AREA_LEVELS_DATA.filter((area) => {
      // Act filter
      if (selectedAct !== 'all' && area.act !== selectedAct) return false;

      // 85 filter
      if (onlyAlvl85 && !area.isAlvl85) return false;

      // Search term
      if (searchTerm.trim() !== '') {
        const term = searchTerm.toLowerCase();
        const matchName = area.name.toLowerCase().includes(term);
        const matchNameEn = area.nameEn.toLowerCase().includes(term);
        const matchImmunities = area.immunities.some((im) => im.toLowerCase().includes(term));
        const matchNotes = area.chestsAndBosses?.toLowerCase().includes(term);
        if (!matchName && !matchNameEn && !matchImmunities && !matchNotes) {
          return false;
        }
      }

      return true;
    });
  }, [selectedAct, onlyAlvl85, searchTerm]);

  return (
    <div className="d2-page">
      <PageHeader
        icon={<GameIcon name="map" className="w-8 h-8" />}
        eyebrow="Endgame Farming & Terror Zones"
        title={t('場景寶典與邪惡威脅區域', 'Area Levels & Terror Zones Guide')}
        desc="Database of Area Level 85 zones (TC87 drop tables), monster immunities, and Terror Zone scaling tiers."
        right={
          <div className="d2-seg shrink-0">
            <button onClick={() => setActiveSubTab('areas')} aria-pressed={activeSubTab === 'areas'}>{isEn ? 'Level 85 Areas' : '85 級打寶場景'}</button>
            <button onClick={() => setActiveSubTab('terror_zone')} aria-pressed={activeSubTab === 'terror_zone'}>{isEn ? 'Terror Zones Guide' : '邪惡威脅區域攻略指南'}</button>
          </div>
        }
      />

      {/* ── SubTab 1: 85 場景檢索 ── */}
      {activeSubTab === 'areas' && (
        <div className="space-y-8">
          {/* ── 五大章節：點選即篩選 ── */}
          <div className="d2-acts" role="group" aria-label={isEn ? 'Sanctuary World Map & Acts' : '聖休亞瑞五大章節'}>
            {ACT_GEOGRAPHY_HUBS.map((hub) => {
              const isSelected = selectedAct === hub.act;
              return (
                <button key={hub.act} type="button" style={actSceneVars(hub.act)} aria-pressed={isSelected} title={isEn ? 'Click an Act to filter' : '點擊章節即可快速切換過濾'} onClick={() => setSelectedAct(isSelected ? 'all' : hub.act)}>
                  <span className="flex items-baseline justify-between gap-2 text-sm text-sanctuary-400">
                    <span>{isEn ? hub.titleEn : hub.titleZh}</span>
                    <span>alvl 85 ({hub.alvl85Count})</span>
                  </span>
                  <span className="block font-diablo text-lg font-black text-sanctuary-100">{isEn ? hub.hubNameEn : hub.hubNameZh}</span>
                  {!isEn && <span className="block text-sm text-sanctuary-400">{hub.hubNameEn}</span>}
                  <span className="block text-sm text-sanctuary-300 mt-1 leading-snug">{isEn ? hub.environmentEn : hub.environmentZh}</span>
                </button>
              );
            })}
          </div>

          {/* ── TC87 五大頂級聖地 ── */}
          <div className="d2-sec">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="d2-h2">{isEn ? 'TC87 Big Five Super-Areas' : 'TC87 五大終極頂級聖地天梯榜'}</h2>
              {selectedAct !== 'all' && (
                <button type="button" onClick={() => setSelectedAct('all')} className="text-sm text-d2-gold underline underline-offset-4 decoration-sanctuary-600 hover:decoration-d2-gold">
                  {isEn ? 'Show All Acts' : '重設回全部章節'}
                </button>
              )}
            </div>
            <p className="text-sm text-sanctuary-300">
              {isEn
                ? 'The most iconic farming grounds in D2R history. Drop up to TC87 / qlvl 87 god-tier items and all high runes up to #33 Zod!'
                : '二十載歷久不衰的五大終極打寶殿堂！掉落全遊戲最高階 TC87 裝備與最高 32 號查姆、33 號薩德 (Zod) 終極符文。'}
            </p>

            <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-x-6">
              {SUPER_FARMING_AREAS.map((area) => {
                const isExpanded = activeSuperAreaId === area.id;
                return (
                  <article key={area.id} className={`flex flex-col border-t py-4 text-sm leading-relaxed ${isExpanded ? 'border-d2-gold bg-[#2c2418] px-3' : 'border-sanctuary-700'}`}>
                    <h3 className="font-diablo text-lg font-black leading-tight text-sanctuary-100">{isEn ? area.nameEn : area.nameZh}</h3>
                    {!isEn && <div className="text-sanctuary-400">{area.nameEn}</div>}
                    <div className="text-sanctuary-300">{isEn ? area.locationEn : area.locationZh}</div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sanctuary-400">{isEn ? 'Danger Rating' : '危險難度'}</span>
                      <span role="img" aria-label={`${area.difficulty} / 5`} className="tracking-widest">
                        <span className="text-d2-gold">{'★'.repeat(area.difficulty)}</span><span className="text-sanctuary-700">{'★'.repeat(5 - area.difficulty)}</span>
                      </span>
                    </div>
                    <dl className="mt-2 space-y-2 flex-1">
                      <div>
                        <dt className="text-sanctuary-400">{isEn ? 'Native Immunities' : '原生怪物免疫'}</dt>
                        <dd className="flex flex-wrap gap-x-3"><Immunities list={isEn ? area.immunitiesEn : area.immunitiesZh} /></dd>
                      </div>
                      <div>
                        <dt className="text-sanctuary-400">{isEn ? 'Recommended Builds' : '首選推薦拓荒/刷寶流派'}</dt>
                        <dd className="text-sanctuary-100">{(isEn ? area.recommendedBuildsEn : area.recommendedBuildsZh).map((b) => b.name).join(isEn ? ', ' : '、')}</dd>
                      </div>
                      <div>
                        <dt className="text-sanctuary-400">{isEn ? 'Key Drops' : '核心收穫'}</dt>
                        <dd className="text-sanctuary-200">{isEn ? area.keyDropsEn : area.keyDropsZh}</dd>
                      </div>
                      <div>
                        <dt className="text-sanctuary-400">{isEn ? 'Tactics' : '戰術策略'}</dt>
                        <dd className="text-sanctuary-200">{isEn ? area.tacticalTipEn : area.tacticalTipZh}</dd>
                      </div>
                    </dl>
                    <div className="mt-3 flex items-center justify-between">
                      <button type="button" onClick={() => setSelectedAct(area.act)} className="min-h-8 text-d2-gold underline underline-offset-4 decoration-sanctuary-600 hover:decoration-d2-gold">
                        {isEn ? `Filter Act ${area.act}` : `篩選第 ${area.act} 章`}
                      </button>
                      <button type="button" aria-pressed={isExpanded} onClick={() => setActiveSuperAreaId(isExpanded ? null : area.id)} className="min-h-8 text-sanctuary-300 hover:text-sanctuary-100">
                        {isExpanded ? (isEn ? 'Highlighting' : '高亮中') : (isEn ? 'Highlight' : '點擊高亮')}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* ── 篩選列 ── */}
          <div className="d2-bar">
            <div className="d2-seg" role="group" aria-label={isEn ? 'Acts' : '章節'}>
              {(['all', 1, 2, 3, 4, 5] as const).map((act) => (
                <button key={act} onClick={() => setSelectedAct(act)} aria-pressed={selectedAct === act}>
                  {act === 'all' ? (isEn ? 'All Acts' : '全部章節') : (isEn ? `Act ${act}` : `第 ${act} 章`)}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-sanctuary-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={t('搜尋場景名稱或免疫...', 'Search area name or immunities...')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="d2-field w-full pl-9"
              />
            </div>
            <label className="d2-check">
              <input type="checkbox" checked={onlyAlvl85} onChange={() => setOnlyAlvl85(!onlyAlvl85)} />
              {isEn ? `Level 85 Only (${AREA_LEVELS_DATA.filter((a) => a.isAlvl85).length})` : `僅顯示 85 級場景 (${AREA_LEVELS_DATA.filter((a) => a.isAlvl85).length})`}
            </label>
            <span className="ml-auto text-sm text-sanctuary-400">{isEn ? `Showing ${filteredAreas.length} Areas` : `顯示 ${filteredAreas.length} 個場景資料`}</span>
          </div>

          {/* ── 場景清單 ── */}
          <div className="border-t border-sanctuary-600 !mt-2">
            {filteredAreas.map((area) => {
              const isSuperArea = ['地穴 第 1 層', '古代通道', '崔凡克 (最高議會瘸子群)', '混沌魔殿 (暗黑殿堂)', '世界之石要塞 第 2 層', '毀滅王座'].some((n) => area.name.includes(n) || n.includes(area.name));
              const note = isEn ? area.chestsAndBossesEn : area.chestsAndBosses;
              return (
                <div key={`${area.act}-${area.nameEn}`} className="grid gap-x-5 gap-y-1 border-b border-sanctuary-750 px-2 py-2.5 text-sm md:grid-cols-[4.5rem_minmax(0,13rem)_5.5rem_minmax(0,1fr)_minmax(0,1.5fr)] md:items-center">
                  <span className="text-sanctuary-400">{isEn ? `Act ${area.act}` : `第 ${area.act} 章`}</span>
                  <div className="min-w-0">
                    <h3 className="font-diablo text-base font-bold leading-snug text-sanctuary-100">
                      {isEn && area.nameEn ? area.nameEn : area.name}
                      {isSuperArea && <span className="ml-2 font-sans text-sm text-d2-fire">{isEn ? 'Super-Area' : '終極聖地'}</span>}
                    </h3>
                    {!isEn && <div className="text-sanctuary-400">{area.nameEn}</div>}
                  </div>
                  <span className={area.isAlvl85 ? 'font-bold text-d2-gold' : 'text-sanctuary-300'} title={area.isAlvl85 ? (isEn ? 'TC87 Lvl 85' : 'TC87 85級') : undefined}>
                    alvl {area.areaLevel}{area.isAlvl85 && <span className="block text-sm font-normal">TC87</span>}
                  </span>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                    {area.immunities.length === 0
                      ? <span className="text-sanctuary-400">{isEn ? 'No fixed immunities' : '無明顯固定免疫'}</span>
                      : <Immunities list={area.immunities.map((im) => (isEn ? translateImmunity(im) : im))} />}
                  </div>
                  {note && <p className="text-sanctuary-300 leading-relaxed">{note}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── SubTab 2: 邪惡威脅區域 (Terror Zone) 攻略指南 ── */}
      {activeSubTab === 'terror_zone' && (
        <div className="space-y-8">
          {/* Mechanics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TERROR_ZONE_GUIDE.mechanics.map((item, idx) => (
              <div
                key={idx}
                className="border-t border-sanctuary-600 pt-4 flex gap-3.5 items-start"
              >
                <div>
                  <h4 className="text-base font-bold text-sanctuary-100 mb-1">
                    {isEn ? (item.titleEn || item.title) : item.title}
                  </h4>
                  <p className="text-xs text-sanctuary-400 leading-relaxed">
                    {isEn ? (item.contentEn || item.content) : item.content}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Tier List */}
          <div className="space-y-4">
            <h3 className="d2-h2">
              {isEn ? "Terror Zones (TZ) Farming Efficiency Tier List" : "邪惡威脅區域 (TZ) 輪替刷取效率梯隊排行榜"}
            </h3>

            <div className="space-y-4">
              {TERROR_ZONE_GUIDE.tiers.map((tierData) => {
                let badgeClass = "bg-sanctuary-800 text-sanctuary-300 border-sanctuary-700";
                if (tierData.tier === 'S') badgeClass = "bg-d2-gold/20 text-d2-gold border-d2-gold/40 shadow-glow-gold";
                if (tierData.tier === 'A') badgeClass = "bg-d2-fire/20 text-d2-fire border-d2-fire/40";
                if (tierData.tier === 'B') badgeClass = "bg-d2-unique/20 text-d2-unique border-d2-unique/40";
                if (tierData.tier === 'C') badgeClass = "bg-sanctuary-800 text-sanctuary-400 border-sanctuary-700";

                return (
                  <div
                    key={tierData.tier}
                    className="border-t border-sanctuary-600 pt-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-3">
                        <span className={`w-8 h-8 rounded-xl font-diablo font-bold text-lg flex items-center justify-center border ${badgeClass}`}>
                          {tierData.tier}
                        </span>
                        <div>
                          <h4 className="text-base font-bold text-sanctuary-100">
                            {isEn ? (tierData.titleEn || tierData.title) : tierData.title}
                          </h4>
                          <p className="text-xs text-sanctuary-400">
                            {isEn ? (tierData.descriptionEn || tierData.description) : tierData.description}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-3 pt-3 border-t border-sanctuary-800/60">
                      {(isEn && tierData.areasEn ? tierData.areasEn : tierData.areas).map((areaName, i) => (
                        <div
                          key={i}
                          className="text-sm text-sanctuary-200"
                        >
                          <span>{areaName}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
