import React, { useState } from 'react';
import { CHARACTER_CLASSES_DATA } from '../../data/classes';
import { CLASS_TRANSLATIONS } from '../../data/classTranslations';
import { useLanguage } from '../../context/LanguageContext';
import { classImageProps } from '../../utils/classImages';
import { PageHeader } from '../common/PageHeader';
import { ClassStrip } from '../common/ClassStrip';
import { zhName } from '../../utils/zhName';
import { BuildSummary } from '../common/流派摘要';
import { GearSummaryLinks } from '../common/GearSummaryLinks';

export interface CharacterGuideProps {
  onNavigateToSkills?: (className: string) => void;
  onNavigateToBreakpoints?: (className: string) => void;
  onNavigateToPlanner?: (className: string, build?: string) => void;
  onNavigateToRunewords?: (rwName: string) => void;
  onNavigateToItems?: (itemName: string) => void;
}

export const CharacterGuide: React.FC<CharacterGuideProps> = ({
  onNavigateToSkills,
  onNavigateToBreakpoints,
  onNavigateToPlanner,
  onNavigateToRunewords,
  onNavigateToItems,
}) => {
  const { t, isEn } = useLanguage();
  const [selectedClassId, setSelectedClassId] = useState<string>('sorceress');

  const currentClass = CHARACTER_CLASSES_DATA.find((c) => c.id === selectedClassId) || CHARACTER_CLASSES_DATA[0];
  const classTr = CLASS_TRANSLATIONS[currentClass.id];


  // Class-specific base weapon and armor mechanics
  const classSpecificGear: Record<string, { title: string; desc: string; topBases: string[] }> = {
    sorceress: {
      title: "魔法使專用單手法珠 (Sorceress Orbs)",
      desc: "次元法珠、異能法珠、艾斯屈塔。原生可帶有 +3 魔法使技能等神級底材屬性。",
      topBases: ["死亡深度 (Death's Fathom)", "艾斯屈塔的憤怒 (Eschuta's Temper)", "核瞳 (The Oculus)"]
    },
    paladin: {
      title: "聖騎士專用重盾 (Paladin Shields)",
      desc: "原生附帶高達 +50 全抗性 (All Res) 或 +40~75% 增傷與命中率！4孔神聖小盾是製作符文之語【精神】或【流亡】的最頂級底材。",
      topBases: ["神聖小盾 (Sacred Targe 30%基礎格擋)", "撒卡蘭姆使者 (Herald of Zakarum)", "庫拉斯特盾"]
    },
    amazon: {
      title: "亞馬遜專用神聖弓與標槍 (Amazon Weapons)",
      desc: "主母之弓與女傑之弓，原生可自帶 +3 弓與弩技能；泰坦的復仇與雷霆之擊標槍提供極速投擲彈幕。",
      topBases: ["泰坦的復仇 (Titan's Revenge)", "雷霆之擊 (Thunderstroke)", "主母之弓 (+3技能 4孔信心底材)"]
    },
    necromancer: {
      title: "死靈法師魔杖與專用頭骨盾 (Wands & Shrunken Heads)",
      desc: "魔胎 (Homunculus) 與骨焰；死亡之網魔杖可帶有 +2 所有技能與 +1~2 毒素與骨系技能，符文之語【骸骨】則需做在 3 孔身體護甲上。",
      topBases: ["埋骨魔杖 (死亡之網 -50%毒抗)", "魔胎 (Homunculus)", "骨盾 (+3衰老 +3骨矛)"]
    },
    barbarian: {
      title: "野蠻人專用頭盔 (Barbarian Primal Helms)",
      desc: "亞瑞特的面容 (神頭，+2 野蠻人技能、+2 技能樹)；海拉柏德的國度原生帶有 +1~2 戰鬥命令 (BO)、+1~2 戰鬥指揮，兩頂都是野蠻人專用頭盔的極品。",
      topBases: ["亞瑞特的面容 (Arreat's Face)", "惡魔角尖 (Demonhorn's Edge)", "殺手護盔"]
    },
    druid: {
      title: "德魯伊專用狼頭與鹿頭 (Druid Pelts)",
      desc: "加爾的鬃毛；原生附帶 +2 德魯伊技能與 +2 變形技能、+2~4 變形技能或 +3 元素技能的高級自然頭冠。",
      topBases: ["加爾的鬃毛 (Jalal's Mane)", "地獄犬之咬 (Cerebus' Bite)", "地土靈獸帽 (3孔變化底材)"]
    },
    assassin: {
      title: "刺客專用拳劍與爪 (Assassin Katars)",
      desc: "霸圖克的割喉爪；原生附帶 +2 刺客技能、+1 陷阱技能與武器格擋 (Weapon Block) 的雙持利爪。",
      topBases: ["霸圖克的割喉爪 (Bartuc's Cut-Throat)", "符紋爪 (3孔混沌底材)", "穿擊拳刃 (Suwayyah)"]
    },
    warlock: {
      title: "術士專用禁忌魔典與邪異匕首 (Warlock Grimoires)",
      desc: "艾迪亞布羅斯學術；副手魔典可提供深淵僕從強化與混沌抗性穿透，是終局惡魔大軍核心。",
      topBases: ["艾迪亞布羅斯學術 (Ars Al'Diabolos)", "權威 (Authority)", "巫師會 (Coven)"]
    }
  };

  const gearInfoZh = classSpecificGear[currentClass.id] || classSpecificGear.sorceress;
  const gearTitle = isEn && classTr ? classTr.gearInfo.title : gearInfoZh.title;
  const gearDesc = isEn && classTr ? classTr.gearInfo.desc : gearInfoZh.desc;
  const topBases = isEn && classTr ? classTr.gearInfo.topBases : gearInfoZh.topBases;

  return (
    <div className="d2-page">
      <PageHeader
        eyebrow="Character Classes & Mechanics Compendium"
        title={t('八大英雄角色寶典', 'Character Classes & Mechanics Compendium')}
        desc={t('收錄全職業屬性成長曲線、加點黃金律、專屬底材與裝備分析、幀數斷點基底，以及終局主流流派圖解。', 'Stat progression curves, stat allocation rules, class-specific gear mechanics, and frame breakpoints.')}
        right={
          <div className="flex flex-wrap items-center gap-2">
            {onNavigateToPlanner && (
              <button type="button" onClick={() => onNavigateToPlanner(currentClass.name)} className="d2-btn d2-btn-ember">
                <span>{t('配裝模擬器', 'Armory Planner')}</span>
              </button>
            )}
            {onNavigateToSkills && (
              <button type="button" onClick={() => onNavigateToSkills(currentClass.name)} className="d2-btn">
                <span>{t('技能樹模擬器', 'Skill Tree Simulator')}</span>
              </button>
            )}
            {onNavigateToBreakpoints && (
              <button type="button" onClick={() => onNavigateToBreakpoints(currentClass.name)} className="d2-btn">
                <span>{t('檔位斷點表', 'Breakpoints Table')}</span>
              </button>
            )}
          </div>
        }
      />

      <ClassStrip
        classes={CHARACTER_CLASSES_DATA.map((c) => ({ id: c.id, label: isEn && c.nameEn ? c.nameEn : c.name, note: c.isDLC ? 'RotW' : undefined }))}
        selected={selectedClassId}
        onSelect={setSelectedClassId}
      />

      {/* 職業主檔：立像、定位、成長數值 */}
      <div className="grid grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)] gap-x-8 gap-y-5">
        <div className="d2-figure hidden lg:block">
          <img {...classImageProps(currentClass.id, '760px')}
            alt={isEn ? currentClass.nameEn : `${currentClass.name} (${currentClass.nameEn})`} />
        </div>
        <div className="space-y-5 min-w-0">
          <div>
            <h2 className="font-diablo text-3xl font-black text-sanctuary-100 flex flex-wrap items-baseline gap-x-3">
              {isEn && currentClass.nameEn ? currentClass.nameEn : currentClass.name}
              {!isEn && <span className="text-base font-bold text-sanctuary-400">{currentClass.nameEn}</span>}
              <span className="text-base font-bold text-sanctuary-300">{isEn && classTr ? classTr.title : currentClass.title}</span>
              {currentClass.isDLC && <span className="text-sm font-bold text-d2-fire">{isEn ? 'RotW DLC Expansion' : '全新 DLC 擴充職業'}</span>}
            </h2>
            <p className="text-base text-sanctuary-200 leading-relaxed mt-2 max-w-[68ch]">
              {isEn && classTr ? classTr.description : currentClass.description}
            </p>
          </div>

          <dl className="grid grid-cols-3 border-y border-sanctuary-700 divide-x divide-sanctuary-700">
            {([
              [isEn ? 'Vitality ➔ Life' : '每點活力 ➔ 生命', currentClass.statGains.lifePerVit, 'text-red-400'],
              [isEn ? 'Energy ➔ Mana' : '每點精力 ➔ 法力', currentClass.statGains.manaPerEne, 'text-d2-magic'],
              [isEn ? 'Vitality ➔ Stamina' : '每點活力 ➔ 體力', currentClass.statGains.staminaPerVit, 'text-d2-set'],
            ] as const).map(([label, value, color]) => (
              <div key={label} className="flex flex-col-reverse px-3 sm:px-5 py-3 first:pl-0">
                <dt className="text-sm text-sanctuary-400">{label}</dt>
                <dd className={`font-diablo text-2xl font-black ${color}`}>+{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-sanctuary-300">
            {isEn ? `Base: Life ${currentClass.startingStats.life} | Mana ${currentClass.startingStats.mana} | Str ${currentClass.startingStats.str} | Dex ${currentClass.startingStats.dex}` : `初始數值：生命 ${currentClass.startingStats.life}，法力 ${currentClass.startingStats.mana}，力量 ${currentClass.startingStats.str}，敏捷 ${currentClass.startingStats.dex}`}
          </p>

            {/* Golden Rule for Stat Points */}
            <div className="border-t border-sanctuary-700 pt-4 text-sm space-y-1.5">
              <div className="text-sanctuary-100 font-bold">
                <span>{isEn ? 'Diablo II Stat Points Allocation "Golden Rules":' : '暗黑 II 角色屬性點分配「黃金守則」：'}</span>
              </div>
              <p className="text-sanctuary-300 leading-relaxed">
                {isEn ? (
                  <>
                    • <strong>Strength (Str)</strong>: Invest just enough to meet equipment requirements (typically 156 Str for Monarch or post-Enigma).<br />
                    • <strong>Dexterity (Dex)</strong>: Invest to reach 75% Max Block for shield builds, otherwise just enough for gear.<br />
                    • <strong>Energy (Ene)</strong>: Zero points invested! End-game gear and Insight Meditation aura completely solve mana.<br />
                    • <strong>Vitality (Vit)</strong>: Dump all remaining points here to maximize life and survive lethal bursts!
                  </>
                ) : (
                  <>
                    • <strong>力量 (Str)</strong>：點到剛好能穿戴核心裝備即可（通常以統盾 156 力量或謎團加成後為基準）。<br />
                    • <strong>敏捷 (Dex)</strong>：格擋流點到滿 75% 格擋率，其餘流派點到裝備需求即可。<br />
                    • <strong>精力 (Ene)</strong>：原則上一點都不點！後期裝備與靈光冥想靈氣可徹底解決法力問題。<br />
                    • <strong>活力 (Vit)</strong>：所有剩餘點數全部投入活力，最大化生命值抵禦猝死！
                  </>
                )}
              </p>
            </div>
          </div>

      </div>

      {/* Middle Grid: Exclusive Gear & S-Tier Builds */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Class Exclusive Base Gear */}
        <div className="lg:col-span-5 space-y-6">
          <div className="border-t border-sanctuary-600 pt-4 space-y-4">
            <h3 className="d2-h2">{isEn ? gearTitle : zhName(gearTitle)}</h3>
            <p className="text-xs text-sanctuary-300 leading-relaxed">
              {gearDesc}
            </p>

            <div className="space-y-2 pt-2">
              <div className="text-xs font-mono text-sanctuary-400">{isEn ? "Signature Bases & Trophies:" : "代表性指標底材與神裝："}</div>
              <div className="space-y-2">
                {topBases.map((base, idx) => (
                  <div
                    key={idx}
                    className="border-t border-sanctuary-800 pt-2.5 flex items-center justify-between text-xs"
                  >
                    <span className="text-sanctuary-200 font-semibold">{base}</span>
                    <button
                      type="button"
                      onClick={() => onNavigateToItems?.(base)}
                      className="text-d2-unique hover:text-amber-300 text-xs font-mono flex items-center gap-0.5 cursor-pointer shrink-0"
                    >
                      <span>{isEn ? "View" : "查裝備"}</span>
                      <span>↗</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Meta Builds Breakdown */}
        <div className="lg:col-span-7 space-y-6">
          <div className="border-t border-sanctuary-600 pt-4 space-y-4">
            <h3 className="d2-h2">
              <span>{isEn ? `${currentClass.nameEn || currentClass.name} Ladder Meta Builds` : `${currentClass.name} 天梯主流終局流派`}</span>
            </h3>

            <div className="space-y-4">
              {currentClass.popularBuilds.map((b, bIdx) => {
                const buildTr = classTr?.popularBuilds[bIdx];
                const buildName = isEn ? buildTr?.name ?? b.name : zhName(b.name);
                const gearSummary = isEn && buildTr ? buildTr.gearSummary : b.gearSummary;

                return (
                  <div
                    key={bIdx}
                    className="border-t border-sanctuary-800 pt-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-diablo text-base font-bold text-sanctuary-100 flex items-center gap-2">
                        <span>{buildName}</span>
                      </h4>
                      <span className="shrink-0 font-diablo text-sm font-bold text-d2-gold">
                        TIER {b.tier}
                      </span>
                    </div>

                    <div className="text-xs font-sans space-y-1.5">
                      <BuildSummary name={b.name} onSelect={onNavigateToItems ?? onNavigateToRunewords} />
                      <details className="text-sanctuary-400">
                        <summary className="cursor-pointer">{isEn ? 'Other gear options (not applied)' : '其他選裝參考（不套用）'}</summary>
                        <GearSummaryLinks gearSummary={gearSummary} onSelect={onNavigateToItems ?? onNavigateToRunewords} />
                      </details>
                      {(onNavigateToSkills || onNavigateToPlanner) && (
                        <div className="pt-1.5 flex flex-wrap items-center gap-2 text-xs font-mono">
                          {onNavigateToSkills && (
                            <button
                              type="button"
                              onClick={() => onNavigateToSkills(currentClass.name)}
                              className="text-sm text-d2-gold underline underline-offset-4 decoration-sanctuary-600 hover:decoration-d2-gold min-h-8 cursor-pointer"
                            >
                              {isEn ? 'Skill Tree ↗' : '技能樹 ↗'}
                            </button>
                          )}
                          {onNavigateToPlanner && (
                            <button
                              type="button"
                              onClick={() => onNavigateToPlanner(currentClass.name, b.name)}
                              className="text-sm text-d2-gold underline underline-offset-4 decoration-sanctuary-600 hover:decoration-d2-gold min-h-8 cursor-pointer"
                            >
                              {isEn ? 'Armory Planner ↗' : '配裝模擬 ↗'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <section className="border-t border-sanctuary-800 pt-3 space-y-2">
                <h4 className="font-bold text-d2-set">{isEn ? 'Set Profile' : '套裝 Profile'}</h4>
                <BuildSummary name={currentClass.name} onSelect={onNavigateToItems ?? onNavigateToRunewords} />
                {onNavigateToPlanner && <button type="button" className="d2-btn" onClick={() => onNavigateToPlanner(currentClass.name, currentClass.name)}>
                  {isEn ? 'Armory Planner ↗' : '配裝模擬 ↗'}
                </button>}
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
