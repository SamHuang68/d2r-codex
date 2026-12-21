import React, { useId, useState } from 'react';
import { ItemIcon } from '../common/ItemIcon';
import { BASE_ITEMS_DATA } from '../../data/bases';
import { RUNE_BY_NUMBER } from '../../data/runes';
import { ShieldCheck, ArrowRight, Flame } from 'lucide-react';
import { ShowcaseHeader } from '../common/ShowcaseHeader';
import { useLanguage } from '../../context/LanguageContext';

export interface RunewordShowcaseProps {
  onSelectRuneword: (runewordId: string, sockets: number) => void;
  onNavigateToRune?: (runeNumber: number) => void;
  onNavigateToBase?: (baseName: string) => void;
}

interface ShowcaseItem {
  id: string;
  name: string;
  nameEn: string;
  alias?: string;
  category: 'iconic' | 'starter';
  sockets: number;
  runes: { num: number; nameZh: string; nameEn: string }[];
  allowedBasesZh: string;
  allowedBasesEn: string;
  reqLevel: number;
  highlightTag: string;
  highlightTagEn: string;
  quote: string;
  quoteEn: string;
  keyAffixes: string[];
  keyAffixesEn: string[];
  recommendedBase: string;
  recommendedBaseEn: string;
  baseRepEn: string;
  accentColor: 'gold' | 'emerald' | 'cyan' | 'purple';
}

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  // 四大終極信仰神裝 (Iconic Endgame)
  {
    id: 'enigma',
    name: '謎團',
    nameEn: 'Enigma',
    category: 'iconic',
    sockets: 3,
    runes: [
      { num: 31, nameZh: '喬', nameEn: 'Jah' },
      { num: 6, nameZh: '伊司', nameEn: 'Ith' },
      { num: 30, nameZh: '貝', nameEn: 'Ber' },
    ],
    allowedBasesZh: '護甲 (3 孔)',
    allowedBasesEn: 'Body Armor (3 Sockets)',
    reqLevel: 65,
    highlightTag: '全職業自由傳送・刷怪質變天花板',
    highlightTagEn: 'Universal Teleportation & Endgame Quality of Life',
    quote: '賦予所有職業法師專屬的傳送術，改寫暗黑破壞神二代生態的無上神甲。',
    quoteEn: 'Grants Teleport to any class, completely redefining the Diablo II endgame meta.',
    keyAffixes: [
      '+1 傳送 (Teleport)',
      '+2 所有技能',
      '+0.75 力量 (依角色等級)',
      '受到的物理傷害降低 8%',
      '尋獲魔法物品機率提高 1% 每級 (MF)',
    ],
    keyAffixesEn: [
      '+1 to Teleport',
      '+2 to All Skills',
      '+0.75 to Strength (Based on Character Level)',
      'Damage Reduced by 8%',
      '1% Better Chance of Getting Magic Items per Level (MF)',
    ],
    recommendedBase: '法師鎧甲 / 統御者鎧甲',
    recommendedBaseEn: 'Mage Plate / Archon Plate',
    baseRepEn: 'Archon Plate',
    accentColor: 'gold',
  },
  {
    id: 'infinity',
    name: '無限',
    nameEn: 'Infinity',
    category: 'iconic',
    sockets: 4,
    runes: [
      { num: 30, nameZh: '貝', nameEn: 'Ber' },
      { num: 23, nameZh: '馬爾', nameEn: 'Mal' },
      { num: 30, nameZh: '貝', nameEn: 'Ber' },
      { num: 24, nameZh: '伊司特', nameEn: 'Ist' },
    ],
    allowedBasesZh: '長柄武器 / 長矛 (4 孔)',
    allowedBasesEn: 'Polearms / Spears (4 Sockets)',
    reqLevel: 63,
    highlightTag: '12 級審判靈氣・元素破免終極神兵',
    highlightTagEn: 'Level 12 Conviction Aura & Elemental Resistance Breaker',
    quote: '法系純電與元素流派的絕對終點，極大化傭兵輸出與全屏破抗能力。',
    quoteEn: 'The pinnacle weapon for lightning & elemental builds, stripping enemy immunities across the screen.',
    keyAffixes: [
      '裝備時賦予 12 級審判靈氣 (降低敵人抗性與防禦)',
      '-45% 至 -55% 敵人電擊抗性',
      '40% 機率造成壓碎打擊 (CB)',
      '+35% 高速跑步 / 行走',
      '+255-325% 強化傷害',
    ],
    keyAffixesEn: [
      'Level 12 Conviction Aura When Equipped (-85% Enemy Resists)',
      '-45% to -55% to Enemy Lightning Resistance',
      '40% Chance of Crushing Blow (CB)',
      '+35% Faster Run/Walk',
      '+255-325% Enhanced Damage (ED)',
    ],
    recommendedBase: '無形斬鐮 / 無形巨長斧',
    recommendedBaseEn: 'Eth Thresher / Eth Giant Thresher',
    baseRepEn: 'Thresher',
    accentColor: 'purple',
  },
  {
    id: 'grief',
    name: '悔恨',
    nameEn: 'Grief',
    category: 'iconic',
    sockets: 5,
    runes: [
      { num: 5, nameZh: '愛斯', nameEn: 'Eth' },
      { num: 3, nameZh: '特爾', nameEn: 'Tir' },
      { num: 28, nameZh: '羅', nameEn: 'Lo' },
      { num: 23, nameZh: '馬爾', nameEn: 'Mal' },
      { num: 8, nameZh: '拉爾', nameEn: 'Ral' },
    ],
    allowedBasesZh: '刀劍 / 斧 (5 孔)',
    allowedBasesEn: 'Swords / Axes (5 Sockets)',
    reqLevel: 59,
    highlightTag: '近戰白字直傷之神・熱誠狂熱雙天花板',
    highlightTagEn: '+400 Flat Damage & Melee Physical Apex',
    quote: '直接賦予高達 +400 點絕對傷害疊加，近戰物理系無可爭議的唯一頂級神器。',
    quoteEn: 'Adds massive +400 flat damage directly to attacks and Smite, unrivaled by any other melee weapon.',
    keyAffixes: [
      '傷害 +340 到 +400 (白字實傷直接疊加)',
      '+30% 到 +40% 攻擊速度 (IAS)',
      '無視目標防禦',
      '20% 機率造成致命打擊 (DS)',
      '-25% 目標防禦',
    ],
    keyAffixesEn: [
      'Damage +340 to +400 (Flat Damage added to attacks/Smite)',
      '+30% to +40% Increased Attack Speed (IAS)',
      'Ignore Target\'s Defense',
      '20% Deadly Strike (DS)',
      '-25% Target Defense',
    ],
    recommendedBase: '幻化之刃 / 狂戰斧',
    recommendedBaseEn: 'Phase Blade / Berserker Axe',
    baseRepEn: 'Phase Blade',
    accentColor: 'emerald',
  },
  {
    id: 'fortitude',
    name: '剛毅',
    nameEn: 'Fortitude',
    category: 'iconic',
    sockets: 4,
    runes: [
      { num: 1, nameZh: '艾爾', nameEn: 'El' },
      { num: 12, nameZh: '索爾', nameEn: 'Sol' },
      { num: 14, nameZh: '多爾', nameEn: 'Dol' },
      { num: 28, nameZh: '羅', nameEn: 'Lo' },
    ],
    allowedBasesZh: '武器 / 護甲 (4 孔)',
    allowedBasesEn: 'Weapons / Body Armor (4 Sockets)',
    reqLevel: 59,
    highlightTag: '+300% 強化傷害・近戰與傭兵不敗堡壘',
    highlightTagEn: '+300% Enhanced Damage & Ironclad Defense',
    quote: '無可比擬的 300% 強化傷害、巨額全抗與寒冰裝甲，兼顧極致輸出與鋼鐵生存。',
    quoteEn: 'Colossal +300% ED, massive All Resistances, and Chilling Armor proc: the ultimate armor for mercenaries and physical warriors.',
    keyAffixes: [
      '+300% 強化傷害 (ED)',
      '全屬性抗性 +25 到 +30',
      '受擊時 20% 機率施展 15 級寒冰裝甲',
      '+1 到 1.5 生命 (依角色等級)',
      '+200% 防禦強化',
    ],
    keyAffixesEn: [
      '+300% Enhanced Damage (ED)',
      'All Resistances +25 to +30',
      '20% Chance to Cast Level 15 Chilling Armor When Struck',
      '+1 to 1.5 Life per Level',
      '+200% Enhanced Defense',
    ],
    recommendedBase: '無形神聖鎧甲 / 統御者鎧甲',
    recommendedBaseEn: 'Eth Sacred Armor / Archon Plate',
    baseRepEn: 'Archon Plate',
    accentColor: 'cyan',
  },

  // 四大平民拓荒神器 (Starter MVPs)
  {
    id: 'spirit',
    name: '精神',
    nameEn: 'Spirit',
    category: 'starter',
    sockets: 4,
    runes: [
      { num: 7, nameZh: '塔爾', nameEn: 'Tal' },
      { num: 10, nameZh: '書爾', nameEn: 'Thul' },
      { num: 9, nameZh: '歐特', nameEn: 'Ort' },
      { num: 11, nameZh: '安姆', nameEn: 'Amn' },
    ],
    allowedBasesZh: '刀劍 / 盾牌 (4 孔)',
    allowedBasesEn: 'Swords / Shields (4 Sockets)',
    reqLevel: 25,
    highlightTag: '雙精神成形質變・全法系拓荒無冕之王',
    highlightTagEn: '+2 All Skills & 35% FCR Caster Milestone',
    quote: '25 級即可裝備，超平民符文卻擁有媲美頂級暗金的 +2 全技能與巨額施法速度。',
    quoteEn: 'Wearable at level 25 using common runes, yet rivaling elite uniques with +2 Skills, 35% FCR, and 55% FHR.',
    keyAffixes: [
      '+2 所有技能',
      '+25% 到 +35% 快速施法速度 (FCR)',
      '+55% 快速打擊恢復 (FHR)',
      '+89 到 +112 法力',
      '盾牌版：電/冰/毒抗各 +35% (劍版含物理吸血與元素傷)',
    ],
    keyAffixesEn: [
      '+2 to All Skills',
      '+25% to +35% Faster Cast Rate (FCR)',
      '+55% Faster Hit Recovery (FHR)',
      '+89 to +112 Mana',
      'Shield: Cold/Lightning/Poison Res +35% (Sword: Leech & Elemental Dmg)',
    ],
    recommendedBase: '水晶劍 (4孔) / 君主盾',
    recommendedBaseEn: 'Crystal Sword (4s) / Monarch',
    baseRepEn: 'Monarch',
    accentColor: 'cyan',
  },
  {
    id: 'insight',
    name: '靈光',
    nameEn: 'Insight',
    alias: '眼光',
    category: 'starter',
    sockets: 4,
    runes: [
      { num: 8, nameZh: '拉爾', nameEn: 'Ral' },
      { num: 3, nameZh: '特爾', nameEn: 'Tir' },
      { num: 7, nameZh: '塔爾', nameEn: 'Tal' },
      { num: 12, nameZh: '索爾', nameEn: 'Sol' },
    ],
    allowedBasesZh: '長柄武器 / 法杖 / 弓 (4 孔)',
    allowedBasesEn: 'Polearms / Staves / Bows (4 Sockets)',
    reqLevel: 27,
    highlightTag: '冥想靈氣無限泉湧・拓荒必備永動機',
    highlightTagEn: 'Meditation Aura Infinite Mana & Starter MVP',
    quote: '讓米山傭兵為全隊提供每秒巨額法力回復，徹底告別拓荒回魔焦慮。',
    quoteEn: 'Gives your hireling Meditation aura for rapid mana regeneration, ending potion dependency forever.',
    keyAffixes: [
      '裝備時賦予 12 到 17 級冥想靈氣 (法力回復 +575~700%)',
      '+200% 到 +260% 強化傷害 (ED)',
      '+1 到 +6 至致命攻勢 (Critical Strike)',
      '+35% 快速施法速度 (FCR)',
      '23% 尋獲魔法物品機率提高 (MF)',
    ],
    keyAffixesEn: [
      'Level 12 to 17 Meditation Aura When Equipped (+575-700% Mana Regen)',
      '+200% to +260% Enhanced Damage (ED)',
      '+1 to +6 to Critical Strike',
      '+35% Faster Cast Rate (FCR)',
      '23% Better Chance of Getting Magic Items (MF)',
    ],
    recommendedBase: '巨神之斧 / 戰鬥長柄武器 / 巨神之弩',
    recommendedBaseEn: 'Colossus Voulge / Thresher / Colossus Crossbow',
    baseRepEn: 'Thresher',
    accentColor: 'emerald',
  },
  {
    id: 'smoke',
    name: '煙霧',
    nameEn: 'Smoke',
    category: 'starter',
    sockets: 2,
    runes: [
      { num: 4, nameZh: '那夫', nameEn: 'Nef' },
      { num: 17, nameZh: '盧姆', nameEn: 'Lum' },
    ],
    allowedBasesZh: '護甲 (2 孔)',
    allowedBasesEn: 'Body Armor (2 Sockets)',
    reqLevel: 37,
    highlightTag: '+50 全抗救急・進軍地獄首選防暴斃甲',
    highlightTagEn: '+50 All Resistances & Hell Survival Armor',
    quote: '僅需一顆 17 號中階符文，立即補足進入地獄難度時急缺的 50 點全屬性抗性。',
    quoteEn: 'Using only a mid Lum rune, instantly supplies +50 All Resistances to survive entering Hell difficulty.',
    keyAffixes: [
      '所有屬性抗性 +50',
      '+20% 快速打擊恢復 (FHR)',
      '+280 對遠程攻擊防禦',
      '+10 活力',
      '-1 照亮範圍 (弱化受敵視距)',
    ],
    keyAffixesEn: [
      'All Resistances +50',
      '+20% Faster Hit Recovery (FHR)',
      '+280 Defense vs. Missile',
      '+10 to Energy',
      '-1 to Light Radius',
    ],
    recommendedBase: '法師鎧甲 / 幽靈之鎧 / 統御者鎧甲',
    recommendedBaseEn: 'Mage Plate / Ghost Armor / Archon Plate',
    baseRepEn: 'Archon Plate',
    accentColor: 'gold',
  },
  {
    id: 'treachery',
    name: '背信',
    nameEn: 'Treachery',
    alias: '背叛',
    category: 'starter',
    sockets: 3,
    runes: [
      { num: 13, nameZh: '夏', nameEn: 'Shael' },
      { num: 10, nameZh: '書爾', nameEn: 'Thul' },
      { num: 20, nameZh: '藍姆', nameEn: 'Lem' },
    ],
    allowedBasesZh: '護甲 (3 孔)',
    allowedBasesEn: 'Body Armor (3 Sockets)',
    reqLevel: 43,
    highlightTag: '45% 攻速狂飆・受擊觸發影散',
    highlightTagEn: '+45% IAS & Fade Proc Mercenary Armor',
    quote: '受擊時 5% 觸發 15 級影散，提供高達 15% 物理減傷與 61 點全抗，傭兵終極戰甲。',
    quoteEn: 'Procs Level 15 Fade (+61 All Res & 15% Physical DR) with +45% IAS, making it an extraordinary mercenary armor.',
    keyAffixes: [
      '受擊時 5% 機率施展 15 級影散 (Fade)',
      '【影散效果】+61 全抗性、15% 物理減傷、縮短詛咒時間 79%',
      '+45% 增加攻擊速度 (IAS)',
      '+20% 快速打擊恢復 (FHR)',
      '+2 刺客技能',
    ],
    keyAffixesEn: [
      '5% Chance to Cast Level 15 Fade When Struck',
      '[Fade Buff] +61 All Res, 15% Damage Reduction, -79% Curse Duration',
      '+45% Increased Attack Speed (IAS)',
      '+20% Faster Hit Recovery (FHR)',
      '+2 to Assassin Skills',
    ],
    recommendedBase: '無形漆甲 / 灰暮罩衣 / 法師鎧甲',
    recommendedBaseEn: 'Eth Lacquered Plate / Dusk Shroud / Mage Plate',
    baseRepEn: 'Archon Plate',
    accentColor: 'purple',
  },
];

// 分頁標籤：nowrap 不拆字；窄螢幕縮 padding 並保留約 44px 觸控高度
export const RunewordShowcase: React.FC<RunewordShowcaseProps> = ({
  onSelectRuneword,
  onNavigateToRune,
  onNavigateToBase,
}) => {
  const { isEn } = useLanguage();
  const [activeTab, setActiveTab] = useState<'all' | 'iconic' | 'starter'>('all');
  // 預設收合：只顯示頂欄（標題、分頁、切換鈕），使用者主動展開才渲染八張卡片
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const panelId = `runeword-showcase-panel-${useId().replace(/:/g, '')}`;
  const toggleLabel = isExpanded
    ? (isEn ? 'Collapse Showcase' : '收合展廳')
    : (isEn ? 'Expand Showcase' : '展開展廳');

  // 收合狀態下點選分頁，視為想看該分類 → 一併展開
  const selectTab = (tab: 'all' | 'iconic' | 'starter') => {
    setActiveTab(tab);
    setIsExpanded(true);
  };

  const filteredItems = SHOWCASE_ITEMS.filter((item) => {
    if (activeTab === 'iconic') return item.category === 'iconic';
    if (activeTab === 'starter') return item.category === 'starter';
    return true;
  });

  const baseImg = (nameEn: string) => {
    const b = BASE_ITEMS_DATA.find((i) => i.nameEn === nameEn);
    return { name: b?.name, nameEn: b?.nameEn, baseItem: b?.name, rarity: 'normal' as const, imageUrl: b?.imageUrl };
  };

  return (
    <div>
      <ShowcaseHeader
        title={isEn ? 'Runeword Hall of Fame & Inscription Orders' : '符文之語殿堂神裝與拓荒神器展廳'}
        desc={isEn ? 'Iconic Big Four endgame runewords & MVP starter gears. Inscription sockets order visualized.' : '四大終極信仰神裝與四大平民拓荒神器全貌，依序標註符文插槽順序與核心戰略價值。'}
        tabsLabel={isEn ? 'Showcase categories' : '展廳分類'}
        tabs={[
          { id: 'all' as const, label: isEn ? 'All (8)' : '全部 (8)' },
          { id: 'iconic' as const, label: isEn ? 'Endgame Big 4' : '四大終極信仰' },
          { id: 'starter' as const, label: isEn ? 'Starter MVPs' : '四大平民拓荒' },
        ]}
        active={activeTab}
        onSelect={selectTab}
        expanded={isExpanded}
        onToggle={() => setIsExpanded((prev) => !prev)}
        toggleLabel={toggleLabel}
        panelId={panelId}
      />

      {/* 展廳內容主體：容器常駐（供 aria-controls 指向），收合時不渲染卡片 */}
      <div id={panelId} role="region" aria-label={isEn ? 'Runeword Hall of Fame' : '符文之語殿堂展廳'} hidden={!isExpanded}>
      {isExpanded && (
        <div className="pt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {filteredItems.map((item) => {
            return (
              <div
                key={item.id}
                className="d2-tip p-5 flex flex-col justify-between"
              >

                <div>
                  {/* 卡片標題與代表裝備圖標 */}
                  {/* 徽章放進可換行的標題列（不再與標題搶同一列的固定寬度）：窄卡片時自動換到標題下一行，不會被卡片邊緣裁掉或壓到標題 */}
                  <div className="pb-3 border-b border-sanctuary-800">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <ItemIcon
                        {...baseImg(item.baseRepEn)}
                        rarity="runeword"
                        size="md"
                        showBorder={true}
                        className="shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-x-2 gap-y-1 flex-wrap">
                          {/* 不加 break-words / min-w-0：保持完整單字，只在單字邊界換行（flex item 預設 min-width:auto 不會切開單字） */}
                          <h3 className={`font-diablo text-xl font-bold text-d2-unique break-normal`}>
                            {isEn ? item.nameEn : item.name}
                          </h3>
                          {/* 徽章與標題同在 flex-wrap 列：空間不足時整顆換到下一行，不壓縮標題、不被卡片 overflow-hidden 裁切 */}
                          <span className={`text-xs font-bold shrink-0 whitespace-nowrap text-d2-gold`}>
                            {item.category === 'iconic' ? (isEn ? 'ENDGAME' : '終極神裝') : (isEn ? 'STARTER' : '平民神器')}
                          </span>
                          {!isEn && item.nameEn && (
                            <span className="text-xs text-sanctuary-400 font-mono italic whitespace-nowrap">
                              ({item.nameEn})
                            </span>
                          )}
                          {item.alias && !isEn && (
                            <span className="text-xs px-1.5 py-0.2 rounded bg-sanctuary-800 text-sanctuary-300 font-medium whitespace-nowrap">
                              俗稱 {item.alias}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  {/* 短 meta 列移到圖示下方佔滿卡片寬度（窄四欄時不再被擠成 "Body / Armor (3 / Sockets)"）；
                      底材與等級各為 nowrap 單位，仍放不下時底材以 ellipsis 截斷，title 顯示全文 */}
                  <div
                    className="flex items-center gap-x-1.5 min-w-0 text-xs text-sanctuary-400 font-mono mt-2"
                    title={`${isEn ? item.allowedBasesEn : item.allowedBasesZh} • Lv ${item.reqLevel}`}
                  >
                    <span className="min-w-0 truncate">{isEn ? item.allowedBasesEn : item.allowedBasesZh}</span>
                    <span className="shrink-0 whitespace-nowrap">• Lv {item.reqLevel}</span>
                  </div>
                  </div>

                  {/* 特色亮點標籤與引言 */}
                  <div className="my-3">
                    <div className="border-t border-sanctuary-800 pt-2.5 text-xs font-bold text-sanctuary-200 flex items-start gap-1.5">
                      {item.category === 'iconic' ? (
                        <Flame className="w-3.5 h-3.5 mt-0.5 text-d2-fire shrink-0" />
                      ) : (
                        <ShieldCheck className="w-3.5 h-3.5 mt-0.5 text-emerald-400 shrink-0" />
                      )}
                      <span
                        className="min-w-0 flex-1 leading-snug"
                        title={isEn ? item.highlightTagEn : item.highlightTag}
                      >
                        {isEn ? item.highlightTagEn : item.highlightTag}
                      </span>
                    </div>
                    <p className="text-xs text-sanctuary-400 mt-2 leading-relaxed">
                      {isEn ? item.quoteEn : item.quote}
                    </p>
                  </div>

                  {/* 核心符文插槽依序排列 (Inscription Sockets Bar) */}
                  <div className="border-t border-sanctuary-800 pt-2.5 my-3">
                    <div className="text-xs text-sanctuary-400 font-mono mb-2 flex items-center justify-between gap-2 min-w-0">
                      <span
                        className="min-w-0 truncate"
                        title={isEn ? `${item.sockets} Inscription Sockets Order` : `${item.sockets} 孔符文鑲嵌插槽順序`}
                      >
                        {isEn ? `${item.sockets} Inscription Sockets Order:` : `${item.sockets} 孔符文鑲嵌插槽順序：`}
                      </span>
                      <span className="text-xs text-d2-gold shrink-0 whitespace-nowrap">{isEn ? 'Strict Order' : '嚴格順序'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {item.runes.map((rune, idx) => {
                        const authRune = RUNE_BY_NUMBER.get(rune.num);
                        const runeZh = authRune?.name ?? rune.nameZh;
                        const runeEn = authRune?.nameEn ?? rune.nameEn;
                        return (
                        <React.Fragment key={idx}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onNavigateToRune?.(rune.num);
                            }}
                            className={`group/slot relative flex items-center gap-1 px-2 py-1 rounded-lg bg-sanctuary-900 border border-sanctuary-700 hover:border-d2-gold transition-all cursor-pointer`}
                            title={isEn ? `View Rune #${rune.num} ${runeEn}` : `點擊查看 ${rune.num}# 符文【${runeZh}】`}
                          >
                            <span className="text-xs text-sanctuary-500 font-mono font-bold mr-0.5">
                              {idx + 1}.
                            </span>
                            <ItemIcon
                              runeNumber={rune.num}
                              name={runeZh}
                              nameEn={runeEn}
                              size="xs"
                              showBorder={false}
                            />
                            <span className="text-xs font-mono font-bold text-sanctuary-200 group-hover/slot:text-d2-gold transition-colors">
                              {isEn ? runeEn : runeZh}
                            </span>
                            <span className="text-xs font-mono text-sanctuary-400">
                              #{rune.num}
                            </span>
                          </button>
                          {idx < item.runes.length - 1 && (
                            <ArrowRight className={`w-3 h-3 text-sanctuary-500 shrink-0`} />
                          )}
                        </React.Fragment>
                        );
                      })}
                    </div>
                  </div>

                  {/* 核心詞綴亮點 */}
                  <div className="border-t border-sanctuary-800 pt-2.5 space-y-1 mb-4">
                    <div className="text-xs font-mono text-sanctuary-400 font-bold mb-1">
                      {isEn ? 'Key Attributes & Auras:' : '核心特效與靈氣：'}
                    </div>
                    {(isEn ? item.keyAffixesEn : item.keyAffixes).map((affix, idx) => (
                      <div key={idx} className="text-xs text-sanctuary-200 leading-snug flex items-center gap-1">
                        <span className="text-d2-unique font-bold">•</span>
                        <span>{affix}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 底部首選底材與操作列 */}
                <div className="pt-3 border-t border-sanctuary-800/80 space-y-2">
                  <div className="flex items-center justify-between gap-2 min-w-0 text-xs font-mono">
                    <span className="text-sanctuary-400 shrink-0 whitespace-nowrap">{isEn ? 'BiS Base:' : '首選底材：'}</span>
                    <button
                      type="button"
                      onClick={() => onNavigateToBase?.(item.recommendedBase.split('/')[0].trim())}
                      className="text-d2-socket hover:underline font-medium truncate max-w-[170px] text-right"
                      title={isEn ? "View base item in Codex" : "在底材寶典中查看此底材"}
                    >
                      {isEn ? item.recommendedBaseEn : item.recommendedBase}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectRuneword(item.id, item.sockets)}
                    className="w-full py-1.5 px-3 rounded-xl bg-sanctuary-900 hover:bg-sanctuary-800 border border-sanctuary-750 hover:border-d2-unique text-xs text-d2-unique font-medium flex items-center justify-center gap-1.5 transition-all shadow group/btn"
                  >
                    <span>{isEn ? 'Inspect Runeword Details' : '查看符文之語完整數據'}</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover/btn:translate-x-1" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
};
