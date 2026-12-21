import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { UBER_TRISTRAM_GUIDE } from '../../data/uberBosses';
import { 
  Flame, 
  CheckCircle2, 
  Zap,
  Shield,
  Sparkles
} from 'lucide-react';
import { GameIcon } from '../common/GameIcons';
import { PageHeader } from '../common/PageHeader';

export const UberBossGuide: React.FC = () => {
  const { t, isEn } = useLanguage();
  const [activeTab, setActiveTab] = useState<'tristram' | 'dclone'>('tristram');

  const env = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || './';
  const baseUrl = env.endsWith('/') ? env : `${env}/`;

  // Image Asset Paths
  const imgCountess = `${baseUrl}images/monsters/countess.webp`;
  const imgSummoner = `${baseUrl}images/monsters/summoner.webp`;
  const imgNihlathak = `${baseUrl}images/monsters/nihlathakboss.webp`;
  const imgUberKey = `${baseUrl}images/items/props/uber_key.gif`;
  const imgCube = `${baseUrl}images/items/props/horadric_cube.gif`;

  const imgLilith = `${baseUrl}images/monsters/lilith.webp`;
  const imgUberDuriel = `${baseUrl}images/monsters/uberduriel.webp`;
  const imgUberIzual = `${baseUrl}images/monsters/uberizual.webp`;
  const imgBaalEye = `${baseUrl}images/items/props/baal_eye.gif`;
  const imgDiabloHorn = `${baseUrl}images/items/props/diablo_horn.gif`;
  const imgMephistoBrain = `${baseUrl}images/items/props/mephisto_brain.gif`;

  const imgUberMephisto = `${baseUrl}images/monsters/ubermephisto.webp`;
  const imgUberBaal = `${baseUrl}images/monsters/uberbaal.webp`;
  const imgUberDiablo = `${baseUrl}images/monsters/uberdiablo.webp`;
  const imgTorch = `${baseUrl}images/items/charms/torch.jpg`;

  const imgDiabloClone = `${baseUrl}images/monsters/diabloclone.webp`;
  const imgAnni = `${baseUrl}images/items/charms/anni.gif`;
  const imgPaladin = `${baseUrl}images/classes/paladin.webp`;

  return (
    <div className="d2-page">
      <PageHeader
        icon={<GameIcon name="skull" className="w-8 h-8" />}
        eyebrow="Endgame Uber Tristram & Diablo Clone Guide"
        title={t('紅門六王與地表暗黑攻略寶典', 'Uber Tristram & Diablo Clone Guide')}
        desc="Complete endgame guide for Hellfire Torch (Key farming, Organs, Uber Tristram Smiter strategy) and Diablo Clone (Annihilus charm) spawning mechanics."
        right={
          <div className="d2-seg shrink-0">
            <button onClick={() => setActiveTab('tristram')} aria-pressed={activeTab === 'tristram'}>{isEn ? 'Uber Tristram (Torch)' : '超級崔斯特姆 (火炬)'}</button>
            <button onClick={() => setActiveTab('dclone')} aria-pressed={activeTab === 'dclone'}>{isEn ? 'Diablo Clone (Anni)' : '地表大菠蘿 (毀符)'}</button>
          </div>
        }
      />

      {/* ── SubTab 1: 超級崔斯特姆 (Uber Tristram) ── */}
      {activeTab === 'tristram' && (
        <div className="space-y-8">
          {/* Progression Overview Visual Pipeline */}
          <div className="border-t border-sanctuary-600 pt-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-sanctuary-400 font-mono">
              <span className="flex items-center gap-1.5 text-d2-unique font-bold">
                <Sparkles className="w-4 h-4 text-d2-fire" />
                {isEn ? 'PANDEMONIUM EVENT PROGRESSION ROADMAP' : '紅門六王終極事件通關全景圖解'}
              </span>
              <span className="hidden sm:inline text-sanctuary-500">
                {isEn ? 'Hell Difficulty Only · Act V Town' : '限地獄難度 · 第五章城鎮開門'}
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Step 1 Visual */}
              <div className="border-t border-sanctuary-600 pt-4 flex items-center gap-3">
                <div className="relative w-14 h-14 overflow-hidden shrink-0 bg-sanctuary-950 flex items-center justify-center">
                  <img loading="lazy" decoding="async" src={imgUberKey} alt="Keys" className="w-8 h-8 object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-mono text-d2-gold font-bold">{isEn ? 'Step 1' : '第 1 階段'}</div>
                  <div className="text-xs font-bold text-sanctuary-100 truncate">{isEn ? '9 Keys' : '收集 9 把鑰匙'}</div>
                  <div className="text-xs text-sanctuary-400 truncate">{isEn ? '3x Terror, Hate, Destr.' : '3色鑰匙各3把'}</div>
                </div>
              </div>

              {/* Step 2 Visual */}
              <div className="border-t border-sanctuary-600 pt-4 flex items-center gap-3">
                <div className="relative w-14 h-14 overflow-hidden shrink-0 bg-sanctuary-950 flex items-center justify-center">
                  <img loading="lazy" decoding="async" src={imgCube} alt="Cube" className="w-8 h-8 object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-mono text-d2-fire font-bold">{isEn ? 'Step 2' : '第 2 階段'}</div>
                  <div className="text-xs font-bold text-sanctuary-100 truncate">{isEn ? '3 Red Portals' : '開啟三紅門'}</div>
                  <div className="text-xs text-sanctuary-400 truncate">{isEn ? 'Lilith, Duriel, Izual' : '莉莉絲/都瑞爾/伊卒爾'}</div>
                </div>
              </div>

              {/* Step 3 Visual */}
              <div className="border-t border-sanctuary-600 pt-4 flex items-center gap-3">
                <div className="relative w-14 h-14 overflow-hidden shrink-0 bg-sanctuary-950 flex items-center justify-center">
                  <img loading="lazy" decoding="async" src={imgMephistoBrain} alt="Organs" className="w-8 h-8 object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-mono text-purple-400 font-bold">{isEn ? 'Step 3' : '第 3 階段'}</div>
                  <div className="text-xs font-bold text-sanctuary-100 truncate">{isEn ? '3 Organs' : '三大魔神器官'}</div>
                  <div className="text-xs text-sanctuary-400 truncate">{isEn ? 'Eye, Brain, Horn' : '眼球、大腦、魔角'}</div>
                </div>
              </div>

              {/* Step 4 Visual */}
              <div className="border-t border-sanctuary-600 pt-4 flex items-center gap-3">
                <div className="relative w-14 h-14 overflow-hidden shrink-0 bg-sanctuary-950 flex items-center justify-center">
                  <img loading="lazy" decoding="async" src={imgTorch} alt="Hellfire Torch" className="w-full h-full object-cover" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-mono text-d2-unique font-bold">{isEn ? 'Goal' : '終極目標'}</div>
                  <div className="text-xs font-bold text-d2-unique truncate">{isEn ? 'Hellfire Torch' : '地獄火炬 (+3技能)'}</div>
                  <div className="text-xs text-sanctuary-300 truncate">{isEn ? '+ Standard of Heroes' : '+ 英雄旗幟'}</div>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Steps Detailed Cards */}
          <div className="space-y-4">
            <h2 className="d2-h2">
              {isEn ? '3-Stage Progression: Keys ➔ Organs ➔ Uber Tristram' : '三大攻略階段：鑰匙 ➔ 器官 ➔ 超級崔斯特姆'}
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* ── Stage 1: Key Farming ── */}
              <div className="border-t border-sanctuary-600 pt-4 flex flex-col justify-between group space-y-4">
                <div className="space-y-4">
                  <div className="flex items-baseline gap-4">
                    <span className="font-diablo text-4xl font-black leading-none text-d2-gold">1</span>
                    <span className="text-sm text-sanctuary-400">
                      {isEn ? UBER_TRISTRAM_GUIDE.steps[0].bossEn : UBER_TRISTRAM_GUIDE.steps[0].boss}
                    </span>
                  </div>

                  <h3 className="font-diablo text-lg font-black text-sanctuary-100">
                    {isEn ? UBER_TRISTRAM_GUIDE.steps[0].titleEn : UBER_TRISTRAM_GUIDE.steps[0].title}
                  </h3>

                  {/* Stage 1 Visual Gallery: 3 Key Keepers & Keys */}
                  <div className="border-t border-sanctuary-600 pt-4 space-y-2">
                    <div className="text-xs text-sanctuary-400 flex items-center justify-between">
                      <span>{isEn ? 'Key Guardians & Drop Items:' : '三大鑰匙守護者與產出：'}</span>
                      <span className="text-d2-gold font-bold">Rate ~1/14</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {/* Countess */}
                      <div className="flex flex-col items-center text-center">
                        <div className="d2-mono w-full aspect-square overflow-hidden mb-1.5">
                          <img loading="lazy" decoding="async" src={imgCountess} alt="The Countess" className="w-full h-full object-cover object-top" />
                        </div>
                        <span className="text-xs font-bold text-sanctuary-200 truncate w-full">{isEn ? 'Countess' : '女伯爵'}</span>
                        <span className="text-xs text-d2-gold font-mono">{isEn ? 'Terror Key' : '恐懼之鑰'}</span>
                      </div>

                      {/* Summoner */}
                      <div className="flex flex-col items-center text-center">
                        <div className="d2-mono w-full aspect-square overflow-hidden mb-1.5">
                          <img loading="lazy" decoding="async" src={imgSummoner} alt="The Summoner" className="w-full h-full object-cover object-top" />
                        </div>
                        <span className="text-xs font-bold text-sanctuary-200 truncate w-full">{isEn ? 'Summoner' : '召喚師'}</span>
                        <span className="text-xs text-d2-gold font-mono">{isEn ? 'Hate Key' : '憎恨之鑰'}</span>
                      </div>

                      {/* Nihlathak */}
                      <div className="flex flex-col items-center text-center">
                        <div className="d2-mono w-full aspect-square overflow-hidden mb-1.5">
                          <img loading="lazy" decoding="async" src={imgNihlathak} alt="Nihlathak" className="w-full h-full object-cover object-top" />
                        </div>
                        <span className="text-xs font-bold text-sanctuary-200 truncate w-full">{isEn ? 'Nihlathak' : '尼拉塞克'}</span>
                        <span className="text-xs text-d2-gold font-mono">{isEn ? 'Destr. Key' : '毀滅之鑰'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Requirements */}
                  <div className="border-t border-sanctuary-600 pt-4 space-y-1.5">
                    <div className="text-xs text-sanctuary-400">
                      {isEn ? 'Requirements & Conditions:' : '所需材料與條件：'}
                    </div>
                    {(isEn ? UBER_TRISTRAM_GUIDE.steps[0].requirementsEn : UBER_TRISTRAM_GUIDE.steps[0].requirements)?.map((req, rIdx) => (
                      <div key={rIdx} className="text-xs text-sanctuary-200 flex items-start gap-1.5 leading-relaxed">
                        <CheckCircle2 className="w-3.5 h-3.5 text-d2-gold shrink-0 mt-0.5" />
                        <span>{req}</span>
                      </div>
                    ))}
                  </div>

                  {/* Rewards */}
                  <div className="border-t border-sanctuary-800 pt-2.5 text-xs text-sanctuary-300 flex items-center gap-2">
                    <img loading="lazy" decoding="async" src={imgUberKey} alt="Key" className="w-5 h-5 object-contain shrink-0" />
                    <div>
                      <span className="text-d2-gold font-bold font-mono">{isEn ? "Stage Rewards: " : "階段收穫："}</span>
                      {isEn ? UBER_TRISTRAM_GUIDE.steps[0].rewardsEn : UBER_TRISTRAM_GUIDE.steps[0].rewards}
                    </div>
                  </div>

                  {/* Strategy */}
                  <p className="text-xs text-sanctuary-400 leading-relaxed">
                    <span className="text-sanctuary-200 font-bold">{isEn ? "Tactical Tips: " : "戰術秘訣："}</span>
                    {isEn ? UBER_TRISTRAM_GUIDE.steps[0].strategyEn : UBER_TRISTRAM_GUIDE.steps[0].strategy}
                  </p>
                </div>
              </div>

              {/* ── Stage 2: Three Mini-Ubers ── */}
              <div className="border-t border-sanctuary-600 pt-4 flex flex-col justify-between group space-y-4">
                <div className="space-y-4">
                  <div className="flex items-baseline gap-4">
                    <span className="font-diablo text-4xl font-black leading-none text-d2-gold">2</span>
                    <span className="text-sm text-sanctuary-400">
                      {isEn ? UBER_TRISTRAM_GUIDE.steps[1].bossEn : UBER_TRISTRAM_GUIDE.steps[1].boss}
                    </span>
                  </div>

                  <h3 className="font-diablo text-lg font-black text-sanctuary-100">
                    {isEn ? UBER_TRISTRAM_GUIDE.steps[1].titleEn : UBER_TRISTRAM_GUIDE.steps[1].title}
                  </h3>

                  {/* Stage 2 Visual Gallery: 3 Mini Bosses & 3 Organs */}
                  <div className="border-t border-sanctuary-600 pt-4 space-y-2">
                    <div className="text-xs text-sanctuary-400 flex items-center justify-between">
                      <span>{isEn ? 'Mini-Uber Bosses & Organs:' : '三大紅門魔首與對應器官：'}</span>
                      <span className="text-d2-fire font-bold">100% Drop</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {/* Lilith -> Eye */}
                      <div className="flex flex-col items-center text-center">
                        <div className="relative d2-mono w-full aspect-square overflow-hidden mb-1.5">
                          <img loading="lazy" decoding="async" src={imgLilith} alt="Lilith" className="w-full h-full object-cover object-top" />
                          <div className="absolute bottom-0 right-0 z-10 w-10 h-10 bg-sanctuary-950/90 flex items-center justify-center p-1">
                            <img loading="lazy" decoding="async" src={imgBaalEye} alt="Baal's Eye" className="w-full h-full object-contain" />
                          </div>
                        </div>
                        <span className="text-xs font-bold text-sanctuary-200 truncate w-full">{isEn ? 'Lilith' : '莉莉絲'}</span>
                        <span className="text-xs text-purple-400 font-mono">{isEn ? "Baal's Eye" : '巴爾之眼'}</span>
                      </div>

                      {/* Uber Duriel -> Brain */}
                      <div className="flex flex-col items-center text-center">
                        <div className="relative d2-mono w-full aspect-square overflow-hidden mb-1.5">
                          <img loading="lazy" decoding="async" src={imgUberDuriel} alt="Uber Duriel" className="w-full h-full object-cover object-top" />
                          <div className="absolute bottom-0 right-0 z-10 w-10 h-10 bg-sanctuary-950/90 flex items-center justify-center p-1">
                            <img loading="lazy" decoding="async" src={imgMephistoBrain} alt="Mephisto's Brain" className="w-full h-full object-contain" />
                          </div>
                        </div>
                        <span className="text-xs font-bold text-sanctuary-200 truncate w-full">{isEn ? 'Uber Duriel' : '超級都瑞爾'}</span>
                        <span className="text-xs text-purple-400 font-mono">{isEn ? 'Meph Brain' : '墨菲之腦'}</span>
                      </div>

                      {/* Uber Izual -> Horn */}
                      <div className="flex flex-col items-center text-center">
                        <div className="relative d2-mono w-full aspect-square overflow-hidden mb-1.5">
                          <img loading="lazy" decoding="async" src={imgUberIzual} alt="Uber Izual" className="w-full h-full object-cover object-top" />
                          <div className="absolute bottom-0 right-0 z-10 w-10 h-10 bg-sanctuary-950/90 flex items-center justify-center p-1">
                            <img loading="lazy" decoding="async" src={imgDiabloHorn} alt="Diablo's Horn" className="w-full h-full object-contain" />
                          </div>
                        </div>
                        <span className="text-xs font-bold text-sanctuary-200 truncate w-full">{isEn ? 'Uber Izual' : '超級伊卒爾'}</span>
                        <span className="text-xs text-purple-400 font-mono">{isEn ? 'Diablo Horn' : '菠蘿之角'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Requirements */}
                  <div className="border-t border-sanctuary-600 pt-4 space-y-1.5">
                    <div className="text-xs text-sanctuary-400">
                      {isEn ? 'Requirements & Conditions:' : '所需材料與條件：'}
                    </div>
                    {(isEn ? UBER_TRISTRAM_GUIDE.steps[1].requirementsEn : UBER_TRISTRAM_GUIDE.steps[1].requirements)?.map((req, rIdx) => (
                      <div key={rIdx} className="text-xs text-sanctuary-200 flex items-start gap-1.5 leading-relaxed">
                        <CheckCircle2 className="w-3.5 h-3.5 text-d2-fire shrink-0 mt-0.5" />
                        <span>{req}</span>
                      </div>
                    ))}
                  </div>

                  {/* Rewards */}
                  <div className="border-t border-sanctuary-800 pt-2.5 text-xs text-sanctuary-300 flex items-center gap-2">
                    <div className="flex -space-x-1 shrink-0">
                      <img loading="lazy" decoding="async" src={imgBaalEye} alt="Eye" className="w-4 h-4 object-contain" />
                      <img loading="lazy" decoding="async" src={imgMephistoBrain} alt="Brain" className="w-4 h-4 object-contain" />
                      <img loading="lazy" decoding="async" src={imgDiabloHorn} alt="Horn" className="w-4 h-4 object-contain" />
                    </div>
                    <div>
                      <span className="text-d2-fire font-bold font-mono">{isEn ? "Stage Rewards: " : "階段收穫："}</span>
                      {isEn ? UBER_TRISTRAM_GUIDE.steps[1].rewardsEn : UBER_TRISTRAM_GUIDE.steps[1].rewards}
                    </div>
                  </div>

                  {/* Strategy */}
                  <p className="text-xs text-sanctuary-400 leading-relaxed">
                    <span className="text-sanctuary-200 font-bold">{isEn ? "Tactical Tips: " : "戰術秘訣："}</span>
                    {isEn ? UBER_TRISTRAM_GUIDE.steps[1].strategyEn : UBER_TRISTRAM_GUIDE.steps[1].strategy}
                  </p>
                </div>
              </div>

              {/* ── Stage 3: Uber Tristram ── */}
              <div className="border-t border-sanctuary-600 pt-4 flex flex-col justify-between group space-y-4">
                <div className="space-y-4">
                  <div className="flex items-baseline gap-4">
                    <span className="font-diablo text-4xl font-black leading-none text-d2-gold">3</span>
                    <span className="text-sm text-sanctuary-400">
                      {isEn ? UBER_TRISTRAM_GUIDE.steps[2].bossEn : UBER_TRISTRAM_GUIDE.steps[2].boss}
                    </span>
                  </div>

                  <h3 className="font-diablo text-lg font-black text-sanctuary-100">
                    {isEn ? UBER_TRISTRAM_GUIDE.steps[2].titleEn : UBER_TRISTRAM_GUIDE.steps[2].title}
                  </h3>

                  {/* Stage 3 Visual Gallery: 3 Prime Evils & Torch */}
                  <div className="border-t border-sanctuary-600 pt-4 space-y-2">
                    <div className="text-xs text-sanctuary-400 flex items-center justify-between">
                      <span>{isEn ? 'The Three Prime Evils:' : '超級崔斯特姆三巨頭：'}</span>
                      <span className="text-d2-unique font-bold">Torch Goal</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {/* Uber Mephisto */}
                      <div className="flex flex-col items-center text-center">
                        <div className="d2-mono w-full aspect-square overflow-hidden mb-1.5">
                          <img loading="lazy" decoding="async" src={imgUberMephisto} alt="Uber Mephisto" className="w-full h-full object-cover object-top" />
                        </div>
                        <span className="text-xs font-bold text-sanctuary-200 truncate w-full">{isEn ? 'Uber Mephisto' : '超級墨菲'}</span>
                        <span className="text-xs text-d2-fire font-mono">{isEn ? 'Lv20 Aura' : '20級信念'}</span>
                      </div>

                      {/* Uber Baal */}
                      <div className="flex flex-col items-center text-center">
                        <div className="d2-mono w-full aspect-square overflow-hidden mb-1.5">
                          <img loading="lazy" decoding="async" src={imgUberBaal} alt="Uber Baal" className="w-full h-full object-cover object-top" />
                        </div>
                        <span className="text-xs font-bold text-sanctuary-200 truncate w-full">{isEn ? 'Uber Baal' : '超級巴爾'}</span>
                        <span className="text-xs text-sanctuary-400 font-mono">{isEn ? 'Mana Burn' : '法力燃燒'}</span>
                      </div>

                      {/* Uber Diablo */}
                      <div className="flex flex-col items-center text-center">
                        <div className="d2-mono w-full aspect-square overflow-hidden mb-1.5">
                          <img loading="lazy" decoding="async" src={imgUberDiablo} alt="Uber Diablo" className="w-full h-full object-cover object-top" />
                        </div>
                        <span className="text-xs font-bold text-sanctuary-200 truncate w-full">{isEn ? 'Uber Diablo' : '超級菠蘿'}</span>
                        <span className="text-xs text-d2-fire font-mono">{isEn ? 'Armageddon' : '毀天滅地'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Requirements */}
                  <div className="border-t border-sanctuary-600 pt-4 space-y-1.5">
                    <div className="text-xs text-sanctuary-400">
                      {isEn ? 'Requirements & Conditions:' : '所需材料與條件：'}
                    </div>
                    {(isEn ? UBER_TRISTRAM_GUIDE.steps[2].requirementsEn : UBER_TRISTRAM_GUIDE.steps[2].requirements)?.map((req, rIdx) => (
                      <div key={rIdx} className="text-xs text-sanctuary-200 flex items-start gap-1.5 leading-relaxed">
                        <CheckCircle2 className="w-3.5 h-3.5 text-d2-unique shrink-0 mt-0.5" />
                        <span>{req}</span>
                      </div>
                    ))}
                  </div>

                  {/* Rewards */}
                  <div className="border-t border-sanctuary-800 pt-2.5 text-xs text-sanctuary-300 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-d2-unique bg-sanctuary-950 shadow">
                      <img loading="lazy" decoding="async" src={imgTorch} alt="Torch" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <span className="text-d2-unique font-bold font-mono">{isEn ? "Stage Rewards: " : "階段收穫："}</span>
                      {isEn ? UBER_TRISTRAM_GUIDE.steps[2].rewardsEn : UBER_TRISTRAM_GUIDE.steps[2].rewards}
                    </div>
                  </div>

                  {/* Strategy */}
                  <p className="text-xs text-sanctuary-400 leading-relaxed">
                    <span className="text-sanctuary-200 font-bold">{isEn ? "Tactical Tips: " : "戰術秘訣："}</span>
                    {isEn ? UBER_TRISTRAM_GUIDE.steps[2].strategyEn : UBER_TRISTRAM_GUIDE.steps[2].strategy}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Smiter Rules Callout with Paladin Portrait */}
          <div className="border-t border-sanctuary-600 pt-4 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden bg-sanctuary-950">
                <img loading="lazy" decoding="async" src={imgPaladin} alt="Paladin Smiter" className="w-full h-full object-cover object-top" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-d2-gold font-mono text-xs font-bold uppercase">
                  <Shield className="w-4 h-4 text-d2-gold" />
                  {isEn ? 'THE UNDISPUTED PANDEMONIUM KING' : '紅門無冕之王 · 最強單挑流派'}
                </div>
                <h2 className="d2-h2 mt-0.5">
                  {isEn ? "Smiter Paladin: 5 Essential Gear Rules" : "盾擊聖騎士 (Smiter) 必勝五大配裝鐵律"}
                </h2>
                <p className="text-xs text-sanctuary-400 mt-1">
                  {isEn ? "Why is Smiter the most reliable and affordable class for Pandemonium Event? Master these 5 mechanics for an easy solo clear." : "為何盾擊騎是通關紅門最穩、造價最低的職業？掌握以下五條核心機制即可輕鬆單刷。"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
              {UBER_TRISTRAM_GUIDE.smiterRules.map((rule, idx) => (
                <div
                  key={idx}
                  className="border-t border-sanctuary-600 pt-4 space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-d2-fire font-bold text-sm">
                    <Zap className="w-4 h-4 shrink-0 text-d2-gold" />
                    <span>{isEn ? (rule.nameEn || rule.name) : rule.name}</span>
                  </div>
                  <p className="text-xs text-sanctuary-400 leading-relaxed">
                    {isEn ? (rule.descEn || rule.desc) : rule.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── SubTab 2: 地表大菠蘿 (Diablo Clone) ── */}
      {activeTab === 'dclone' && (
        <div className="space-y-6">
          {/* Diablo Clone Visual Showcase Hero Card */}
          <div className="border-t border-sanctuary-600 pt-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-5">
              <div className="d2-mono relative h-28 w-28 shrink-0 overflow-hidden sm:h-40 sm:w-40">
                <img loading="lazy" decoding="async" src={imgDiabloClone} alt="Diablo Clone" className="w-full h-full object-cover object-top" />
                <div className="absolute right-0 top-0 z-10 bg-sanctuary-950 px-1.5 text-sanctuary-100 text-xs font-bold font-mono tracking-wider">
                  CLONE
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-red-400 text-xs font-mono font-bold uppercase tracking-wider">
                  <Flame className="w-4 h-4 text-d2-fire" />
                  {isEn ? 'WORLD EVENT INVASION' : '世界事件 · 喬丹之石售出祭儀'}
                </div>
                <h2 className="text-2xl sm:text-3xl font-diablo font-bold text-sanctuary-100">
                  {isEn ? (UBER_TRISTRAM_GUIDE.dcloneGuide.titleEn || UBER_TRISTRAM_GUIDE.dcloneGuide.title) : UBER_TRISTRAM_GUIDE.dcloneGuide.title}
                </h2>
                <p className="text-xs text-sanctuary-400 max-w-xl">
                  {isEn ? "Special world event to obtain the essential Unique Small Charm: Annihilus." : "獲取全職業必備暗金小型咒符【滅絕小型咒符 (Annihilus / 毀符)】的特殊世界事件。"}
                </p>
              </div>
            </div>

            {/* Annihilus Charm Showcase Box */}
            <div className="flex shrink-0 items-center gap-3.5">
              <div className="flex h-16 w-16 items-center justify-center">
                <img loading="lazy" decoding="async" src={imgAnni} alt="Annihilus" className="w-full h-full object-contain" />
              </div>
              <div>
                <div className="text-xs font-mono text-d2-unique font-bold">{isEn ? 'Unique Small Charm' : '暗金小型咒符'}</div>
                <div className="text-sm font-bold text-d2-unique">{isEn ? 'Annihilus' : '滅絕 (毀滅小符)'}</div>
                <div className="text-xs text-sanctuary-400 font-mono">+1 All Skills · +10-20 Stats/Res</div>
              </div>
            </div>
          </div>

          {/* 3 Explanation Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="border-t border-sanctuary-600 pt-4 space-y-2.5">
              <div className="flex items-baseline gap-2.5 font-diablo text-lg font-black text-sanctuary-100">
                <span className="font-diablo text-3xl font-black leading-none text-d2-gold">1</span>
                {isEn ? "SOJ Counter Trigger" : "觸發機制 (SOJ Counter)"}
              </div>
              <p className="text-xs text-sanctuary-300 leading-relaxed">
                {isEn ? (UBER_TRISTRAM_GUIDE.dcloneGuide.mechanicsEn || UBER_TRISTRAM_GUIDE.dcloneGuide.mechanics) : UBER_TRISTRAM_GUIDE.dcloneGuide.mechanics}
              </p>
            </div>

            <div className="border-t border-sanctuary-600 pt-4 space-y-2.5">
              <div className="flex items-baseline gap-2.5 font-diablo text-lg font-black text-sanctuary-100">
                <span className="font-diablo text-3xl font-black leading-none text-d2-gold">2</span>
                {isEn ? "Spawn Location" : "降臨地點 (Spawn Location)"}
              </div>
              <p className="text-xs text-sanctuary-300 leading-relaxed">
                {isEn ? (UBER_TRISTRAM_GUIDE.dcloneGuide.spawnRuleEn || UBER_TRISTRAM_GUIDE.dcloneGuide.spawnRule) : UBER_TRISTRAM_GUIDE.dcloneGuide.spawnRule}
              </p>
            </div>

            <div className="border-t border-sanctuary-600 pt-4 space-y-2.5">
              <div className="flex items-baseline gap-2.5 font-diablo text-lg font-black text-sanctuary-100">
                <span className="font-diablo text-3xl font-black leading-none text-d2-gold">3</span>
                {isEn ? "Guaranteed Reward" : "擊殺必掉 (Guaranteed Reward)"}
              </div>
              <p className="text-xs text-sanctuary-300 leading-relaxed">
                {isEn ? (UBER_TRISTRAM_GUIDE.dcloneGuide.dropRewardEn || UBER_TRISTRAM_GUIDE.dcloneGuide.dropReward) : UBER_TRISTRAM_GUIDE.dcloneGuide.dropReward}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
