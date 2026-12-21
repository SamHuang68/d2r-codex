import React, { useState } from 'react';
import { VALUATION_ITEMS_DATA } from '../../data/affixes';
import { useLanguage } from '../../context/LanguageContext';
import { ItemIcon } from '../common/ItemIcon';
import { 
  Search,
  } from 'lucide-react';
import { GameIcon } from '../common/GameIcons';
import { PageHeader } from '../common/PageHeader';

/** 天價神物的部位分類（依序分段顯示） */
const VAL_CATS: { id: string; label: string; labelEn: string }[] = [
  { id: 'all', label: '全部神物', labelEn: 'All Trophies' },
  { id: 'shield', label: '盾牌 (JMoD)', labelEn: 'Shields (JMoD)' },
  { id: 'charm', label: '咒符 (板子)', labelEn: 'Charms' },
  { id: 'helm', label: '頭飾/權冠', labelEn: 'Helms / Circlets' },
  { id: 'ring', label: '戒指', labelEn: 'Rings' },
  { id: 'gloves', label: '手套', labelEn: 'Gloves' },
  { id: 'boots', label: '鞋子 (三抗鞋)', labelEn: 'Boots (Tri-Res)' },
  { id: 'amulet', label: '護身符 (2/20)', labelEn: 'Amulets (2/20)' },
  { id: 'weapon', label: '武器 (自修爪)', labelEn: 'Weapons' },
  { id: 'jewel', label: '珠寶 (40/15)', labelEn: 'Jewels (40/15)' },
];

export const ValuationGuide: React.FC = () => {
  const { isEn } = useLanguage();
  const [activeTab, setActiveTab] = useState<'showcase' | 'appraiser'>('showcase');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // ── 互動鑑寶模擬器狀態 ──
  const [appraiseSlot, setAppraiseSlot] = useState<'ring' | 'amulet' | 'helm' | 'boots' | 'gloves' | 'shield'>('ring');
  const [selectedAffixes, setSelectedAffixes] = useState<Record<string, boolean>>({});

  // 各部位常見高價值詞綴清單
  const slotAffixOptions: Record<string, { id: string; label: string; labelEn: string; score: number; isCrucial?: boolean }[]> = {
    ring: [
      { id: 'fcr', label: '+10% 快速施法速度 (FCR)', labelEn: '+10% Faster Cast Rate (FCR)', score: 35, isCrucial: true },
      { id: 'dual_leech', label: '雙吸 (吸血 5-6% + 吸魔 5-6%)', labelEn: 'Dual Leech (5-6% Life + 5-6% Mana)', score: 30 },
      { id: 'strength', label: '+15-20 高力量', labelEn: '+15-20 High Strength', score: 20 },
      { id: 'dexterity', label: '+12-15 高敏捷', labelEn: '+12-15 High Dexterity', score: 18 },
      { id: 'life', label: '+30-40 高生命', labelEn: '+30-40 High Life', score: 20 },
      { id: 'mana', label: '+60-90 高法力', labelEn: '+60-90 High Mana', score: 15 },
      { id: 'all_res', label: '所有抗性 +10-11%', labelEn: 'All Resistances +10-11%', score: 25 },
      { id: 'single_res', label: '單抗 +25-30% (火或電)', labelEn: 'Single Res +25-30% (Fire or Light)', score: 15 },
      { id: 'ar', label: '+100-120 攻擊準確率 (AR)', labelEn: '+100-120 Attack Rating (AR)', score: 12 },
    ],
    amulet: [
      { id: 'plus_2_skill', label: '+2 職業全技能等級', labelEn: '+2 All Class Skills', score: 40, isCrucial: true },
      { id: 'fcr_15_20', label: '+15-20% 快速施法速度 (手工專屬)', labelEn: '+15-20% Faster Cast Rate (Crafted)', score: 40, isCrucial: true },
      { id: 'fcr_10', label: '+10% 快速施法速度 (黃色普通)', labelEn: '+10% Faster Cast Rate (Rare)', score: 20 },
      { id: 'strength', label: '+20-30 高力量', labelEn: '+20-30 High Strength', score: 25 },
      { id: 'dexterity', label: '+15-20 高敏捷', labelEn: '+15-20 High Dexterity', score: 20 },
      { id: 'life', label: '+40-60 高生命', labelEn: '+40-60 High Life', score: 20 },
      { id: 'mana', label: '+80-110 高法力', labelEn: '+80-110 High Mana', score: 15 },
      { id: 'all_res', label: '全抗性 +15-20%', labelEn: 'All Resistances +15-20%', score: 25 },
    ],
    helm: [
      { id: 'plus_2_skill', label: '+2 職業全技能等級', labelEn: '+2 All Class Skills', score: 35, isCrucial: true },
      { id: 'fcr_20', label: '+20% 快速施法速度 (FCR)', labelEn: '+20% Faster Cast Rate (FCR)', score: 35, isCrucial: true },
      { id: 'frw_30', label: '+30% 高速跑步/步行 (FRW)', labelEn: '+30% Faster Run/Walk (FRW)', score: 25 },
      { id: 'sockets_2', label: '天然 2 鑲孔 (2 Sockets)', labelEn: 'Natural 2 Sockets', score: 30, isCrucial: true },
      { id: 'strength', label: '+20-30 力量', labelEn: '+20-30 Strength', score: 18 },
      { id: 'dexterity', label: '+15-20 敏捷', labelEn: '+15-20 Dexterity', score: 18 },
      { id: 'all_res', label: '全抗性 +15-20%', labelEn: 'All Resistances +15-20%', score: 20 },
    ],
    boots: [
      { id: 'frw_30', label: '+30% 高速跑步/步行 (FRW 滿變)', labelEn: '+30% Faster Run/Walk (Max FRW Roll)', score: 35, isCrucial: true },
      { id: 'fhr_10', label: '+10% 快速打擊恢復 (FHR 滿變)', labelEn: '+10% Faster Hit Recovery (Max FHR Roll)', score: 25 },
      { id: 'res_fire_35', label: '抗火 +35-40%', labelEn: 'Fire Resistance +35-40%', score: 30, isCrucial: true },
      { id: 'res_light_35', label: '抗電 +35-40%', labelEn: 'Lightning Resistance +35-40%', score: 30, isCrucial: true },
      { id: 'res_poison_or_cold', label: '抗毒或抗寒 +35-40%', labelEn: 'Poison or Cold Resistance +35-40%', score: 25 },
      { id: 'mf_plr', label: '打寶率 (MF) 或 較低毒素持續時間 (PLR)', labelEn: 'Magic Find (MF) or Poison Length Reduced (PLR)', score: 15 },
    ],
    gloves: [
      { id: 'plus_2_skill', label: '+2 標槍與長矛或武學技藝技能', labelEn: '+2 Javelin & Spear or Martial Arts Skills', score: 35, isCrucial: true },
      { id: 'ias_20', label: '+20% 攻擊速度 (IAS)', labelEn: '+20% Increased Attack Speed (IAS)', score: 35, isCrucial: true },
      { id: 'strength', label: '+10-15 力量', labelEn: '+10-15 Strength', score: 18 },
      { id: 'dexterity', label: '+10-15 敏捷', labelEn: '+10-15 Dexterity', score: 18 },
      { id: 'res_fire_or_light', label: '抗火或抗電 +20-30%', labelEn: 'Fire or Lightning Resistance +20-30%', score: 20 },
      { id: 'leech', label: '每次命中偷取 3% 生命', labelEn: '3% Life Stolen per Hit', score: 12 },
    ],
    shield: [
      { id: 'jewelers_4s', label: '天然 4 鑲孔 (Jeweler\'s 珠寶匠)', labelEn: 'Natural 4 Sockets (Jeweler\'s)', score: 45, isCrucial: true },
      { id: 'deflecting', label: '偏折 (30% FBR + 20% 格擋率)', labelEn: 'Deflecting (30% FBR + 20% Block)', score: 45, isCrucial: true },
      { id: 'eth_rep', label: '無形 + 自動修復耐久度', labelEn: 'Ethereal + Repairs Durability', score: 35 },
      { id: 'life_60', label: '+41-60 生命 (巨像之詞綴)', labelEn: '+41-60 Life (of the Colossus)', score: 25 },
    ]
  };

  const currentAffixes = slotAffixOptions[appraiseSlot] || slotAffixOptions.ring;

  const toggleAffix = (id: string) => {
    setSelectedAffixes(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // 估價評分計算
  const calculatedScore = Object.keys(selectedAffixes).reduce((sum, id) => {
    if (selectedAffixes[id]) {
      const option = currentAffixes.find(o => o.id === id);
      return sum + (option?.score || 0);
    }
    return sum;
  }, 0);

  // 判定評級
  let appraisalGrade: {
    tier: string;
    label: string;
    color: string;
    borderColor: string;
    estValue: string;
    advice: string;
  };

  if (calculatedScore >= 85) {
    appraisalGrade = {
      tier: isEn ? "GG TIER (Priceless Trophy)" : "GG TIER (超越想像神物)",
      label: isEn ? "Auction House Top Trophy (GG Tier)" : "拍賣行頂級傳世珍品 (GG Tier)",
      color: "text-amber-300",
      borderColor: "border-amber-400 shadow-amber-400/20",
      estValue: isEn ? "Valued at 50 ~ 150+ Ber / Jah Runes!" : "身價 50 ~ 150+ 顆貝符文 (Ber / Jah)！",
      advice: isEn
        ? "All core affixes hit near-max rolls! Highly sought-after in JSP / top auctions. Do not settle for a buy-it-now price; hold an open public auction."
        : "命中全套核心滿變詞綴！在 JSP 或頂級拍賣行屬於天價競標品，請勿急於一口價出售，建議開標讓買家公開競價。"
    };
  } else if (calculatedScore >= 60) {
    appraisalGrade = {
      tier: isEn ? "TROPHY TIER (Hard Currency)" : "TROPHY TIER (極品硬通貨)",
      label: isEn ? "Top Hard Currency (Trophy Tier)" : "極品硬通貨 (Trophy Tier)",
      color: "text-d2-fire",
      borderColor: "border-d2-fire/70 shadow-d2-fire/20",
      estValue: isEn ? "Valued at 10 ~ 40 Ber Runes!" : "身價 10 ~ 40 顆貝符文！",
      advice: isEn
        ? "Core essential affixes are present, comfortably outperforming most unique transition gear. A prime trade trophy in mid-to-late ladder."
        : "核心關鍵詞綴齊全，能完美超越絕大多數暗金過渡裝備，天梯中後期大熱流通神物。"
    };
  } else if (calculatedScore >= 40) {
    appraisalGrade = {
      tier: isEn ? "HIGH TIER (High Ladder Utility)" : "HIGH TIER (天梯實用良品)",
      label: isEn ? "High Ladder Utility (High Tier)" : "天梯實用良品 (High Tier)",
      color: "text-d2-unique",
      borderColor: "border-d2-unique/60",
      estValue: isEn ? "Valued at 1 ~ 5 High Runes (Vex ~ Lo)!" : "身價 1 ~ 5 顆中高階符文 (Vex ~ Lo)！",
      advice: isEn
        ? "Possesses key functional stats, ideal for mainstream builds (fixing resistances or reaching breakpoints). Easily traded for self-use high runes."
        : "具備核心關鍵屬性，非常適合主流配裝（如補抗性或過渡檔位），能換取不錯的自用符文。"
    };
  } else if (calculatedScore >= 20) {
    appraisalGrade = {
      tier: isEn ? "MID TIER (Progression Keeper)" : "MID TIER (拓荒過渡好物)",
      label: isEn ? "Progression Keeper (Mid Tier)" : "拓荒過渡好物 (Mid Tier)",
      color: "text-d2-magic",
      borderColor: "border-d2-magic/50",
      estValue: isEn ? "Valued at a few mid runes (Pul ~ Ist) or self-use." : "身價約為數顆 21-24 號符文 (Pul ~ Ist) 或自用。",
      advice: isEn
        ? "Has 1-2 useful attributes. Great for personal progression, but limited commercial appeal on endgame trade boards."
        : "有 1-2 條可用屬性，開荒期自用很舒服，但在畢業交易市場競爭力有限。"
    };
  } else {
    appraisalGrade = {
      tier: isEn ? "CHARSI FOOD (Vendor Trash)" : "CHARSI FOOD (無交易價值)",
      label: isEn ? "Vendor to Charsi / Missing Key Affixes (Charsi Food)" : "丟恰西回收 / 缺乏核心詞綴 (Charsi Food)",
      color: "text-sanctuary-400",
      borderColor: "border-sanctuary-800",
      estValue: isEn ? "No trade value (Gold 35,000)." : "無流通交易價值 (金幣 35,000)。",
      advice: isEn
        ? "Lacks crucial transformative affixes (such as FCR, +Skills, 30FRW, or Tri-Res). Vendor to NPC for 35k gold or reroll in the Horadric Cube."
        : "缺少該部位最關鍵的質變詞綴（如 FCR、技能、30FRW 或三抗），建議直接賣給 NPC 換錢或餵給赫拉迪姆方塊。"
    };
  }

  // 篩選展示神裝
  const filteredItems = VALUATION_ITEMS_DATA.filter((item) => {
    if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      const matchName = item.name.toLowerCase().includes(term);
      const matchNameEn = item.nameEn.toLowerCase().includes(term);
      const matchStats = item.idealStats.some(s => s.toLowerCase().includes(term));
      const matchDesc = item.description.toLowerCase().includes(term);
      if (!matchName && !matchNameEn && !matchStats && !matchDesc) return false;
    }
    return true;
  });

  return (
    <div className="d2-page">
      <PageHeader
        icon={<GameIcon name="gem" className="w-8 h-8" />}
        eyebrow="Trophy Item Price & Affix Valuation Guide"
        title={isEn ? 'Trophy Item & Affix Valuation Guide' : '極品藍黃詞綴與鑑寶估價指南'}
        desc="Comprehensive appraisal guide for D2R high-tier trophies: JMoD, 3/20/20 charms, 45-life skillers, 2/20/30 circlets, and tri-res boots, with an interactive online appraiser."
        right={
          <div className="d2-seg shrink-0">
            <button onClick={() => setActiveTab('showcase')} aria-pressed={activeTab === 'showcase'}>{isEn ? 'Trophy Showcase' : '天價神物圖鑑'}</button>
            <button onClick={() => setActiveTab('appraiser')} aria-pressed={activeTab === 'appraiser'}>{isEn ? 'Interactive Appraiser' : '互動鑑寶鑑定器'}</button>
          </div>
        }
      />

      {activeTab === 'showcase' ? (
        /* ── Tab 1: 天價神物圖鑑 ── */
        <div className="space-y-6">
          <div className="d2-bar">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-sanctuary-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder={isEn ? 'Search affixes (e.g. 3/20/20)...' : '搜尋神裝詞綴 (如 3/20/20)...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="d2-field w-full pl-9"
              />
            </div>
            <div className="flex flex-wrap" role="group" aria-label={isEn ? 'Category' : '部位'}>
              {VAL_CATS.map((cat) => (
                <button key={cat.id} onClick={() => setSelectedCategory(cat.id)} className="d2-tog" aria-pressed={selectedCategory === cat.id}>
                  {isEn ? cat.labelEn : cat.label}
                </button>
              ))}
            </div>
          </div>

          {VAL_CATS.filter((c) => c.id !== 'all').map((cat) => {
            const rows = filteredItems.filter((i) => i.category === cat.id);
            if (rows.length === 0) return null;
            return (
              <section key={cat.id} id={`val-${cat.id}`} aria-label={isEn ? cat.labelEn : cat.label} className="scroll-mt-20">
                <h2 className="d2-h2 border-b border-sanctuary-600 pb-2">{isEn ? cat.labelEn : cat.label} <span className="font-sans text-sm font-normal text-sanctuary-400">{rows.length}</span></h2>
                {rows.map((item) => {
                  const isMagic = item.rarity === 'magic';
                  return (
                    <article key={item.id} className="grid gap-x-7 gap-y-3 border-b border-sanctuary-750 py-5 text-sm leading-relaxed lg:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1.25fr)]">
                      <div className="flex lg:justify-center">
                        <ItemIcon name={item.name} nameEn={item.nameEn} baseItem={item.itemType} slot={item.category} rarity={item.rarity} size="lg" showBorder={false} />
                      </div>
                      <div>
                        <h3 className={`font-diablo text-xl font-black leading-snug ${isMagic ? 'text-d2-magic' : 'text-d2-rare'}`}>{isEn ? item.nameEn : item.name}</h3>
                        {!isEn && <div className="text-sanctuary-400">{item.nameEn}</div>}
                        <div className="text-sanctuary-300">
                          {isMagic ? (isEn ? 'Magic Trophy' : '藍色魔法極品') : (isEn ? 'Rare Trophy' : '亮黃稀有極品')}・{isEn ? (item.itemTypeEn || item.itemType) : item.itemType}
                        </div>
                        <div className="mt-2 text-sanctuary-400">{isEn ? 'Market Valuation' : '拍賣行估價'}</div>
                        <div className="text-base font-bold text-d2-gold">{isEn ? (item.estimatedValueEn || item.estimatedValue) : item.estimatedValue}</div>
                        <div className="mt-2 text-sanctuary-400">{isEn ? 'Ideal Stats Combination' : '頂級詞綴組合'}</div>
                        <ul className="text-sanctuary-100">
                          {(isEn ? (item.idealStatsEn || item.idealStats) : item.idealStats).map((stat) => <li key={stat}>{stat}</li>)}
                        </ul>
                      </div>
                      <div className="space-y-2">
                        <p className="text-sanctuary-200">{isEn ? (item.descriptionEn || item.description) : item.description}</p>
                        <p className="text-sanctuary-300"><strong className="text-sanctuary-100">{isEn ? 'Farming Sources: ' : '獲取途徑：'}</strong>{isEn ? (item.farmingSourcesEn || item.farmingSources) : item.farmingSources}</p>
                        <p className="text-sanctuary-300"><strong className="text-sanctuary-100">{isEn ? 'Valuation Rule: ' : '鑑寶鐵律：'}</strong>{isEn ? (item.keyRuleEn || item.keyRule) : item.keyRule}</p>
                      </div>
                    </article>
                  );
                })}
              </section>
            );
          })}
        </div>
      ) : (
        /* ── Tab 2: 互動鑑寶鑑定器 ── */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* 左側: 部位與詞綴勾選器 */}
          <div className="border-t border-sanctuary-600 pt-4 lg:col-span-7 space-y-6">
            <div>
              <h2 className="d2-h2">
                <span>{isEn ? 'Step 1: Select Item Slot' : '步驟 1：選擇裝備部位'}</span>
              </h2>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mt-3">
                {[
                  { id: 'ring', label: '黃戒指', labelEn: 'Rare Ring' },
                  { id: 'amulet', label: '手工護身符', labelEn: 'Caster Amulet' },
                  { id: 'helm', label: '黃頭飾', labelEn: 'Rare Circlet' },
                  { id: 'boots', label: '三抗鞋', labelEn: 'Tri-Res Boots' },
                  { id: 'gloves', label: '黃手套', labelEn: 'Rare Gloves' },
                  { id: 'shield', label: '藍盾牌', labelEn: 'Magic Shield' },
                ].map(s => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setAppraiseSlot(s.id as any);
                      setSelectedAffixes({});
                    }} className="d2-tog" aria-pressed={appraiseSlot === s.id}
                  >
                    {isEn ? s.labelEn : s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="d2-h2">
                <span>{isEn ? 'Step 2: Check Spawned Affixes' : '步驟 2：勾選實際開出的詞綴'}</span>
              </h2>
              <p className="text-xs text-sanctuary-400 mt-1">
                {isEn ? 'Select the affixes present on your rare or magic item:' : '請根據您撿到的亮黃色/魔法裝備屬性，點選有出現的詞綴項目：'}
              </p>

              <div className="mt-3 border-t border-sanctuary-700">
                {currentAffixes.map(affix => {
                  const isChecked = Boolean(selectedAffixes[affix.id]);
                  return (
                    <label key={affix.id} className={`d2-check w-full border-b border-sanctuary-750 px-2 ${isChecked ? 'bg-[#2c2418]' : 'hover:bg-sanctuary-850'}`}>
                      <input type="checkbox" checked={isChecked} onChange={() => toggleAffix(affix.id)} />
                      <span className={isChecked ? 'font-bold text-sanctuary-100' : undefined}>{isEn ? affix.labelEn : affix.label}</span>
                      {affix.isCrucial && <span className="ml-auto text-d2-fire shrink-0">{isEn ? 'Crucial' : '關鍵質變'}</span>}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 右側: 鑑定專家即時估價報告 */}
          <div className="lg:col-span-5 d2-tip px-6 py-6 space-y-5 lg:sticky top-[4.5rem]">
            <div className="border-b border-sanctuary-800 pb-4">
              <div className="text-sm text-sanctuary-400">{isEn ? 'Appraisal verdict' : '鑑定結果'}</div>
              <h3 className={`text-2xl font-diablo font-bold mt-1 ${appraisalGrade.color}`}>
                {appraisalGrade.label}
              </h3>
            </div>

            {/* 綜合評分進度條 */}
            <div className="border-t border-sanctuary-600 pt-4 space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-sanctuary-400">{isEn ? 'Affix Score:' : '詞綴純度評分：'}</span>
                <span className="font-bold text-d2-gold">{calculatedScore} / 100 {isEn ? 'Pts' : '分'}</span>
              </div>
              <div className="w-full h-1.5 bg-sanctuary-800">
                <div
                  className="h-full bg-d2-gold transition-all duration-300"
                  style={{ width: `${Math.min(100, calculatedScore)}%` }}
                />
              </div>
            </div>

            {/* 預估身價 */}
            <div className="space-y-1">
              <div className="text-xs font-mono text-sanctuary-400 flex items-center gap-1">
                {isEn ? 'Estimated Market Value:' : '預估交易身價：'}
              </div>
              <div className="border-t border-sanctuary-800 pt-2.5 text-lg font-bold text-d2-gold font-mono">
                {appraisalGrade.estValue}
              </div>
            </div>

            {/* 專家診斷解析 */}
            <div className="space-y-2">
              <div className="text-xs font-mono text-sanctuary-400 flex items-center gap-1">
                {isEn ? 'Expert Appraisal Analysis:' : '鑑定師專業解析：'}
              </div>
              <p className="border-t border-sanctuary-600 pt-4 text-xs sm:text-sm text-sanctuary-200 leading-relaxed">
                {appraisalGrade.advice}
              </p>
            </div>

            {/* 一鍵重置 */}
            <button
              onClick={() => setSelectedAffixes({})}
              className="d2-btn w-full"
            >
              {isEn ? 'Clear Affixes & Re-evaluate' : '清空詞綴並重新鑑定'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
