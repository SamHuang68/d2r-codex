import { MERCENARIES_EN } from '../../data/mercenariesEn';
import React, { useState } from 'react';
import { MERCENARIES_DATA } from '../../data/mercenaries';
import { MercenaryStats } from './MercenaryStats';
import { MercenaryMatrix } from './MercenaryMatrix';
import type { MercTierBuild } from '../../data/mercenaryMatrix';
import { useLanguage } from '../../context/LanguageContext';
import { getMercenaryVisual } from '../../utils/mercenaryImages';
import { ItemIcon } from '../common/ItemIcon';
import { GameIcon } from '../common/GameIcons';
import { PageHeader } from '../common/PageHeader';

export interface MercenaryGuideProps {
  onNavigateItem?: (itemName: string) => void;
  onNavigateToSimulator?: (tier: MercTierBuild, classCode?: string) => void;
}

export const MercenaryGuide: React.FC<MercenaryGuideProps> = ({ onNavigateItem, onNavigateToSimulator }) => {
  const { t, isEn } = useLanguage();
  const [viewMode, setViewMode] = useState<'matrix' | 'act_guide'>('matrix');
  const [selectedActId, setSelectedActId] = useState<string>('act2_desert');

  const sourceMerc = MERCENARIES_DATA.find((m) => m.id === selectedActId) || MERCENARIES_DATA[0];
  const currentMerc = isEn ? { ...sourceMerc, ...MERCENARIES_EN[sourceMerc.id] } : sourceMerc;
  const currentVisual = getMercenaryVisual(currentMerc.id);

  const renderParsedItemLinks = (rawText: string, colorClass: string, slot?: string) => {
    if (rawText.includes('【') && rawText.includes('】')) {
      const parts = rawText.split(/(【[^】]+】)/g);
      return (
        <span className="flex items-center gap-1.5 flex-wrap">
          {parts.map((part, idx) => {
            if (part.startsWith('【') && part.endsWith('】')) {
              const itemName = part.slice(1, -1);
              return (
                <span key={idx} className="inline-flex items-center gap-1">
                  <ItemIcon name={itemName} slot={slot} size="xs" showBorder={false} />
                  <button
                    type="button"
                    onClick={() => onNavigateItem?.(itemName)}
                    className={`${colorClass} hover:underline font-bold cursor-pointer inline-flex items-center gap-0.5 transition-colors`}
                    title={isEn ? `View ${itemName} details` : `點擊查看【${itemName}】詳細屬性`}
                  >
                    <span>【{itemName}】</span>
                    <span className="text-xs opacity-70">↗</span>
                  </button>
                </span>
              );
            }
            return (
              <span key={idx} className="text-sanctuary-400 font-normal">
                {part}
              </span>
            );
          })}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1">
        <ItemIcon name={rawText} slot={slot} size="xs" showBorder={false} />
        <button
          type="button"
          onClick={() => onNavigateItem?.(rawText)}
          className={`${colorClass} font-bold hover:underline cursor-pointer transition-colors flex items-center gap-1`}
          title={`點擊跳轉查看【${rawText}】詳細屬性`}
        >
          <span>{rawText}</span>
          <span className="text-xs opacity-70">↗</span>
        </button>
      </span>
    );
  };

  return (
    <div className="d2-page">
      <PageHeader
        icon={<GameIcon name="swords" className="w-8 h-8" />}
        eyebrow="Mercenaries Compendium & Meta Builds"
        title={t('傭兵搭配矩陣與終局配裝', 'Mercenary Matrix & Meta Builds')}
        desc="Comprehensive class-by-class mercenary build matrix with Starter, Magic Find, and BiS setups, 1-click armory export, and Patch 2.4 act compendiums."
        right={
          <div className="d2-seg shrink-0">
            <button type="button" onClick={() => setViewMode('matrix')} aria-pressed={viewMode === 'matrix'}>{t('職業搭配矩陣', 'Build Matrix')}</button>
            <button type="button" onClick={() => setViewMode('act_guide')} aria-pressed={viewMode === 'act_guide'}>{t('各章傭兵百科', 'Act Guide')}</button>
          </div>
        }
      />

      {/* Main Content Area based on View Mode */}
      {viewMode === 'matrix' ? (
        <MercenaryMatrix
          onNavigateItem={onNavigateItem}
          onNavigateToSimulator={onNavigateToSimulator}
        />
      ) : (
        <div className="space-y-6">
          {/* Act Selection Tabs with Mercenary Portraits */}
          <div className="d2-acts">
            {MERCENARIES_DATA.map((merc) => {
              const visual = getMercenaryVisual(merc.id);
              return (
                <button key={merc.id} type="button" onClick={() => setSelectedActId(merc.id)} aria-pressed={merc.id === selectedActId} className="flex items-center gap-3.5">
                  <img src={visual.image} alt="" className="w-16 h-16 object-cover object-top shrink-0" loading="lazy" />
                  <span className="min-w-0">
                    <span className="block text-sm text-sanctuary-400">
                      Act {merc.act}
                      {merc.id === 'act2_desert' && <span className="ml-2 text-d2-gold">{isEn ? 'Top Pick' : '最熱門'}</span>}
                      {merc.id === 'act5_barbarian' && <span className="ml-2 text-d2-gold">{isEn ? 'Patch 2.4' : '2.4戰神'}</span>}
                    </span>
                    <span className="block font-diablo text-lg font-black leading-tight text-sanctuary-100">{isEn ? merc.nameEn : merc.name}</span>
                    <span className="block text-sm text-sanctuary-300">{isEn ? visual.roleTagEn : merc.type}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Detailed View of Current Mercenary */}
          <div className="space-y-6">
            {/* Overview Banner with Large Mercenary Portrait & Badges */}
            <div className="border-t border-sanctuary-600 pt-4 space-y-5">
              <div className="flex flex-col sm:flex-row items-start gap-6">
                <img src={currentVisual.image} alt={isEn ? currentMerc.nameEn : currentMerc.name} className="w-32 h-32 sm:w-44 sm:h-44 object-cover object-top shrink-0" />
                <div className="min-w-0 flex-1 text-sm leading-relaxed">
                  <h2 className="text-3xl font-diablo font-black text-sanctuary-100">
                    {isEn ? currentMerc.nameEn : currentMerc.name}
                    <span className="ml-3 font-sans text-sm font-normal text-sanctuary-400">{isEn ? `Act ${currentMerc.act}` : `第 ${currentMerc.act} 章・${currentMerc.nameEn}`}</span>
                  </h2>
                  <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-0.5">
                    <dt className="text-sanctuary-400">{isEn ? 'Recruit from' : '招募長官'}</dt><dd className="text-sanctuary-100">{isEn ? currentVisual.captainEn : currentVisual.captainZh}</dd>
                    <dt className="text-sanctuary-400">{isEn ? 'Role' : '戰術定位'}</dt><dd className="text-sanctuary-100">{isEn ? currentVisual.roleTagEn : currentMerc.type}</dd>
                    <dt className="text-sanctuary-400">{isEn ? 'Equip' : '可穿戴'}</dt><dd className="text-sanctuary-100">{currentMerc.equipmentTypes.join('、')}</dd>
                  </dl>
                  <p className="mt-3 text-sanctuary-200">{currentMerc.description}</p>
                  <p className="mt-3 text-sanctuary-200"><strong className="text-d2-gold">{isEn ? 'Patch 2.4 Resurrected Highlights: ' : 'Patch 2.4 重生改版亮點：'}</strong>{currentMerc.patch24Updates}</p>
                </div>
              </div>

              {/* Native skills/auras list */}
              <div className="space-y-2">
                <h3 className="text-base font-bold text-sanctuary-100">
                  {isEn ? "Native Skills & Granted Auras:" : "原生技能與光環靈氣："}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {currentMerc.nativeAurasOrSkills.map((sk, idx) => (
                    <div 
                      key={idx}
                      className="border-t border-sanctuary-800 pt-2.5 text-sm text-sanctuary-200"
                    >
                      <span>{sk}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 資料表數值：每個難度雇得到的類型、傭兵等級對應的數值與技能 */}
            <MercenaryStats key={currentMerc.act} act={currentMerc.act} />

            {/* Recommended Meta Builds */}
            <div className="space-y-4">
                              <h2 className="d2-h2">
                  {isEn ? "Recommended S-Tier Meta Builds" : "主流 S 級畢業配裝配置 "}
                </h2>

              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {currentMerc.builds.map((build, idx) => (
                  <div
                    key={idx}
                    className="border-t border-sanctuary-600 pt-4 flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-mono text-sanctuary-400">
                          {isEn ? `Build Setup #${idx + 1}` : `推薦配置 #${idx + 1}`}
                        </span>
                        <span className="text-xs font-mono text-sanctuary-400">
                          {build.role}
                        </span>
                      </div>

                      <h3 className="font-diablo text-lg font-black text-sanctuary-100 mb-3">
                        {build.name}
                      </h3>

                      {/* Gear Slots with Item Icons */}
                      <div className="border-t border-sanctuary-800 pt-2.5 space-y-2 mb-4 text-xs font-mono">
                        <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-2">
                          <span className="text-sanctuary-400">{isEn ? "Weapon: " : "武器："}</span>
                          {renderParsedItemLinks(build.weapon, 'text-d2-unique hover:text-amber-300', 'weapon')}
                        </div>
                        <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-2">
                          <span className="text-sanctuary-400">{isEn ? "Helm: " : "頭盔："}</span>
                          {renderParsedItemLinks(build.helm, 'text-d2-set hover:text-green-300', 'head')}
                        </div>
                        <div className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-2">
                          <span className="text-sanctuary-400">{isEn ? "Armor: " : "盔甲："}</span>
                          {renderParsedItemLinks(build.armor, 'text-d2-rune hover:text-orange-300', 'body')}
                        </div>
                      </div>

                      <p className="text-xs text-sanctuary-300 leading-relaxed mb-4">
                        {build.description}
                      </p>
                    </div>

                    {/* Strengths tags */}
                    <div className="border-t border-sanctuary-800/80 pt-3">
                      <div className="text-xs font-mono text-sanctuary-500 mb-1.5">{isEn ? "Key Strengths:" : "核心優勢："}</div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {build.strengths.map((str, sIdx) => (
                          <span
                            key={sIdx}
                            className="text-sm text-sanctuary-200"
                          >
                                                        {str}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
