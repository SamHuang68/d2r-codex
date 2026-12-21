import React, { useState, useEffect } from 'react';
import {
  RUNE_FARMING_SOURCES,
  RUNE_MECHANICS_GUIDE,
  BOSS_RUNE_DROP_CAPS
} from '../../data/codex/runeFarming';
import { RUNES_DATA, RUNE_BY_NUMBER } from '../../data/runes';
import { ItemIcon } from '../common/ItemIcon';
import { useLanguage } from '../../context/LanguageContext';
import {
  MapPin,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Skull,
  } from 'lucide-react';

export interface RuneFarmingGuideProps {
  onSelectRune?: (runeNumber: number) => void;
  initialTargetRune?: number | null;
}

export const RuneFarmingGuide: React.FC<RuneFarmingGuideProps> = ({
  onSelectRune,
  initialTargetRune = null
}) => {
  const { t, isEn } = useLanguage();
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | 'normal' | 'nightmare' | 'hell'>('all');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'boss' | 'quest' | 'superchest' | 'high_density' | 'special_mechanic'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table' | 'bosses'>('cards');
  const [expandedSourceId, setExpandedSourceId] = useState<string | null>(null);

  // 階段二：農符文核心機制與硬核迷思破除專區展開狀態與當前選中標籤
  const [showMechanicsSection, setShowMechanicsSection] = useState<boolean>(false);
  const [activeMechanicTab, setActiveMechanicTab] = useState<string>('player_count_no_drop');

  // 階段三：目標符文反向篩選器 (1-33#)
  const [selectedRuneFilter, setSelectedRuneFilter] = useState<number | null>(initialTargetRune);

  useEffect(() => {
    if (initialTargetRune !== undefined && initialTargetRune !== null) {
      setSelectedRuneFilter(initialTargetRune);
    }
  }, [initialTargetRune]);

  const filteredSources = RUNE_FARMING_SOURCES.filter((s) => {
    if (selectedCategory !== 'all' && s.category !== selectedCategory) return false;
    if (selectedDifficulty !== 'all') {
      const hasDiff = s.drops.some((d) => d.difficulty === selectedDifficulty || (d.difficulty === 'normal' && s.id === 'qual_kehk'));
      if (!hasDiff) return false;
    }
    if (selectedRuneFilter !== null) {
      const coversRune = s.drops.some((d) => {
        if (selectedDifficulty !== 'all' && d.difficulty !== selectedDifficulty && s.id !== 'qual_kehk') {
          return false;
        }
        const max = d.specialMaxRuneNumber ?? d.maxRuneNumber;
        return max >= selectedRuneFilter;
      });
      if (!coversRune) return false;
    }
    return true;
  });

  const categoryFilters = [
    { id: 'all', labelZh: '全部場景', labelEn: 'All Sources' },
    { id: 'boss', labelZh: '專屬首領', labelEn: 'Bosses' },
    { id: 'quest', labelZh: '固定任務', labelEn: 'Fixed Quests' },
    { id: 'superchest', labelZh: '超級寶箱', labelEn: 'Super Chests' },
    { id: 'special_mechanic', labelZh: '特殊機制怪', labelEn: 'Special Mechanics' },
    { id: 'high_density', labelZh: '高怪密度區', labelEn: 'High Density' }
  ] as const;

  const difficultyFilters = [
    { id: 'all', labelZh: '全部難度', labelEn: 'All Difficulties' },
    { id: 'normal', labelZh: '普通難度', labelEn: 'Normal' },
    { id: 'nightmare', labelZh: '惡夢難度', labelEn: 'Nightmare' },
    { id: 'hell', labelZh: '地獄難度', labelEn: 'Hell' }
  ] as const;

  const currentInsight = RUNE_MECHANICS_GUIDE.find((item) => item.id === activeMechanicTab) ?? RUNE_MECHANICS_GUIDE[0];

  return (
    <div className="border-t border-sanctuary-600 pt-4 space-y-6 scroll-mt-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="d2-h2">{t('符文產地與最高掉落上限指引', 'Rune Sources & Max Drop Caps Guide')} <span className="ml-2 font-sans text-sm font-normal text-sanctuary-400">Patch 2.4 ~ 2.7</span></h2>
          <p className="text-sm text-sanctuary-300 mt-1 max-w-3xl leading-relaxed">
            {t(
              '詳解高塔女伯爵專屬掉落表、第四章敲石頭 (地獄熔爐) 1/11 等機率產出、下庫拉斯特 30# 貝上限、崔凡克瘸子 3 倍掉落、混沌魔殿開封印秒殺機制、世界之石五波怪與 85 級場景速查。',
              'Detailed analysis of The Countess dedicated Rune TC, Hellforge 1/11 equal probability caps, Lower Kurast 30# Ber patterns, Travincal 3x multipliers, Chaos Sanctuary seal popping, Worldstone waves, and alvl 85 areas.'
            )}
          </p>
        </div>
        <div className="d2-seg shrink-0" role="group" aria-label={t('檢視方式', 'View')}>
          <button type="button" onClick={() => setViewMode('cards')} aria-pressed={viewMode === 'cards'}>{t('攻略卡片', 'Detail Cards')}</button>
          <button type="button" onClick={() => setViewMode('table')} aria-pressed={viewMode === 'table'}>{t('速查對照表', 'Quick Matrix')}</button>
          <button type="button" onClick={() => setViewMode('bosses')} aria-pressed={viewMode === 'bosses'}>{t('快刷首領上限', 'Boss Caps')}</button>
        </div>
      </div>

      {/* 階段二：農符文三大核心機制與硬核迷思破除專區 (Drop Mechanics & Myths) */}
      <div>
        <button type="button" aria-expanded={showMechanicsSection} onClick={() => setShowMechanicsSection(!showMechanicsSection)} className="d2-stone w-full px-4 py-3 border-y border-sanctuary-600 flex items-center justify-between gap-4 text-left cursor-pointer">
          <span className="min-w-0">
            <span className="block font-diablo text-lg font-bold text-sanctuary-100">{t('農符文核心機制、高符經濟與寶石口訣', 'Core Rune Farming Mechanics, Currency Index & Gem Cycle')}</span>
            <span className="hidden sm:block text-sm text-sanctuary-300">
              {t(
                '詳解 No-Drop 人數公式與 8 人迷思、尋寶率 (MF) 對符文完全無效、黃紫藍紅綠白寶石色彩循環口訣、高符流通硬通貨與方塊合成性價比。',
                'Covers No-Drop scaling vs P8 myth, why MF does not affect runes, Topaz-Amethyst-Sapphire-Ruby-Emerald-Diamond cycle, High Rune currency index, and cube economy.'
              )}
            </span>
          </span>
          <span className="flex items-center gap-1.5 text-sm text-d2-gold shrink-0">
            {showMechanicsSection ? t('收合專題', 'Collapse') : t('展開專題', 'Expand')}
            {showMechanicsSection ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showMechanicsSection && (
          <div className="py-4 space-y-4 text-sm">
            {/* 標籤導覽列 */}
            <div className="flex flex-wrap border-b border-sanctuary-700">
              {RUNE_MECHANICS_GUIDE.map((insight) => {
                const isActive = activeMechanicTab === insight.id;
                return (
                  <button
                    key={insight.id}
                    type="button"
                    onClick={() => setActiveMechanicTab(insight.id)} className="d2-tog" aria-pressed={isActive}
                  >
                    <span>{isEn ? insight.titleEn : insight.titleZh}</span>
                  </button>
                );
              })}
            </div>

            {/* 標籤內容展示 */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="font-diablo text-base font-bold text-amber-300 flex items-center gap-2">
                  <span>{isEn ? currentInsight.titleEn : currentInsight.titleZh}</span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-950 border border-amber-800 text-amber-400 font-normal">
                    {isEn ? currentInsight.tagEn : currentInsight.tagZh}
                  </span>
                </h4>
              </div>

              <p className="border-t border-sanctuary-800 pt-2.5 text-xs text-sanctuary-300 leading-relaxed">
                {isEn ? currentInsight.summaryEn : currentInsight.summaryZh}
              </p>

              {/* 寶石色彩循環專屬視覺導引條 */}
              {currentInsight.id === 'gem_color_cycle' && (
                <div className="border-t border-sanctuary-800 pt-2.5 space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-300 flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    <span>{t('六色寶石循環記憶條 (黃紫藍紅綠白)：', '6-Gem Color Cycle Visual Chain:')}</span>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-mono font-bold">
                    {[
                      { colorZh: '黃寶石', colorEn: 'Topaz', bg: 'bg-amber-400 text-stone-950 border-amber-300' },
                      { colorZh: '紫寶石', colorEn: 'Amethyst', bg: 'bg-purple-600 text-white border-purple-400' },
                      { colorZh: '藍寶石', colorEn: 'Sapphire', bg: 'bg-blue-600 text-white border-blue-400' },
                      { colorZh: '紅寶石', colorEn: 'Ruby', bg: 'bg-red-600 text-white border-red-400' },
                      { colorZh: '綠寶石', colorEn: 'Emerald', bg: 'bg-emerald-600 text-white border-emerald-400' },
                      { colorZh: '鑽石(白)', colorEn: 'Diamond', bg: 'bg-slate-100 text-slate-900 border-white' }
                    ].map((gem, gIdx, arr) => (
                      <React.Fragment key={gem.colorEn}>
                        <span className={`px-2.5 py-1 rounded-lg border ${gem.bg} shrink-0`}>
                          {isEn ? gem.colorEn : gem.colorZh}
                        </span>
                        {gIdx < arr.length - 1 && <span className="text-sanctuary-500 shrink-0">➔</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {/* 重點列表 */}
              <div className="space-y-2">
                <ul className="space-y-2 text-sanctuary-300 pl-4 list-disc marker:text-amber-500 leading-relaxed">
                  {(isEn ? currentInsight.pointsEn : currentInsight.pointsZh).map((pt, idx) => (
                    <li key={idx} className="whitespace-pre-line">
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>

              {/* 若有表格資料則呈現對照表 */}
              {currentInsight.tableData && (
                <div className="pt-2">
                  <div className="rounded-xl border border-sanctuary-800 overflow-x-auto bg-sanctuary-950">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-sanctuary-900/90 text-sanctuary-300 font-mono text-xs border-b border-sanctuary-800">
                        <tr>
                          {(isEn ? currentInsight.tableData.headersEn : currentInsight.tableData.headersZh).map((h, hIdx) => (
                            <th key={hIdx} className="py-2.5 px-3">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sanctuary-850 font-mono">
                        {currentInsight.tableData.rows.map((r, rIdx) => (
                          <tr key={rIdx} className="hover:bg-sanctuary-900/40 transition-colors">
                            <td className="py-2.5 px-3 text-amber-300 font-bold whitespace-nowrap">{isEn ? r.col1En : r.col1Zh}</td>
                            <td className="py-2.5 px-3 text-red-400 whitespace-nowrap">{r.col2}</td>
                            <td className="py-2.5 px-3 text-emerald-400 whitespace-nowrap">{isEn ? (r.col3En ?? r.col3) : (r.col3Zh ?? r.col3)}</td>
                            <td className="py-2.5 px-3 text-sanctuary-300 font-sans text-xs leading-relaxed">
                              {isEn ? r.col4En : r.col4Zh}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 篩選控制器（含階段三：目標符文反向篩選器） */}
      <div className="space-y-1">
        {/* 第一列：分類與難度篩選 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* 類型篩選 */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-sm text-sanctuary-400 mr-1">
              {t('分類:', 'Category:')}
            </span>
            {categoryFilters.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id as any)} className="d2-tog" aria-pressed={selectedCategory === cat.id}
              >
                {isEn ? cat.labelEn : cat.labelZh}
              </button>
            ))}
          </div>

          {/* 難度篩選 */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-sm text-sanctuary-400 mr-1">
              {t('難度:', 'Difficulty:')}
            </span>
            {difficultyFilters.map((diff) => (
              <button
                key={diff.id}
                type="button"
                onClick={() => setSelectedDifficulty(diff.id as any)} className="d2-tog" aria-pressed={selectedDifficulty === diff.id}
              >
                {isEn ? diff.labelEn : diff.labelZh}
              </button>
            ))}
          </div>
        </div>

        {/* 第二列：階段三 目標符文快速篩選（反向查詢） */}
        <div className="pt-2.5 border-t border-sanctuary-850 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm text-sanctuary-400">{t('目標符文反向篩選:', 'Target Rune Filter:')}</span>

            {/* 常用高階神符快捷按鈕 */}
            <div className="flex items-center gap-1 flex-wrap">
              {[24, 26, 28, 30, 31, 33].map((num) => {
                const r = RUNES_DATA.find((x) => x.number === num);
                const isSelected = selectedRuneFilter === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setSelectedRuneFilter(isSelected ? null : num)} className="d2-tog" aria-pressed={isSelected}
                  >
                    <ItemIcon runeNumber={num} size="xs" showBorder={false} />
                    <span>{num}# {isEn ? r?.nameEn : r?.name}</span>
                  </button>
                );
              })}
            </div>

            {/* 全部 33 枚符文下拉選單 */}
            <div className="relative inline-block">
              <select
                aria-label={t('選擇特定符文', 'Select specific rune')}
                value={selectedRuneFilter ?? ''}
                onChange={(e) => setSelectedRuneFilter(e.target.value ? Number(e.target.value) : null)}
                className="d2-field"
              >
                <option value="">{t('-- 選擇特定符文 (1-33#) --', '-- Select Specific Rune (1-33#) --')}</option>
                {RUNES_DATA.map((r) => (
                  <option key={r.number} value={r.number}>
                    {r.number}# {isEn ? r.nameEn : r.name} {isEn ? '' : `(${r.nameEn})`} - {isEn ? `Req Lv ${r.requiredLevel}` : `需等級 ${r.requiredLevel}`}
                  </option>
                ))}
              </select>
            </div>

            {selectedRuneFilter !== null && (
              <button
                type="button"
                onClick={() => setSelectedRuneFilter(null)}
                className="d2-tog"
              >
                ✕ {t('清除目標', 'Clear Filter')}
              </button>
            )}
          </div>

          {/* 篩選結果計數提示 */}
          <div className="text-xs font-mono text-sanctuary-400">
            {t('符合條件場景: ', 'Matching Sources: ')}
            <strong className="text-amber-300 font-bold">{filteredSources.length}</strong>
            {t(' / 共 ', ' / Total ')}
            <span>{RUNE_FARMING_SOURCES.length}</span>
          </div>
        </div>
      </div>

      {/* 視圖 A：詳盡攻略卡片視圖 */}
      {viewMode === 'cards' && (
        <div className="border-t border-sanctuary-600">
          {filteredSources.map((source) => {
            const isExpanded = expandedSourceId === source.id;
            return (
              <article key={source.id} className="border-b border-sanctuary-700 py-5 text-sm leading-relaxed">
                <div className="grid gap-x-8 gap-y-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
                  <div>
                    <div className="text-sanctuary-400">
                      {source.act === 0 ? t('全章節', 'All Acts') : isEn ? `Act ${source.act}` : `第 ${source.act} 章`}・{isEn ? source.categoryLabelEn : source.categoryLabelZh}
                    </div>
                    <h3 className="font-diablo text-xl font-black leading-snug text-sanctuary-100">{isEn ? source.nameEn : source.nameZh}</h3>
                    {!isEn && <div className="text-sanctuary-400">{source.nameEn}</div>}
                    <div className="text-sanctuary-300">{isEn ? source.locationEn : source.locationZh}</div>
                    <p className="mt-2 text-sanctuary-200">{isEn ? source.summaryEn : source.summaryZh}</p>
                    <div className="mt-2 text-d2-gold">{isEn ? source.recommendedPlayerCountEn : source.recommendedPlayerCountZh}</div>
                  </div>

                  {/* 各難度最高符文上限 */}
                  <div className="grid content-start divide-y divide-sanctuary-750 sm:grid-cols-3 sm:divide-x sm:divide-y-0" role="group" aria-label={t('各難度最高符文上限與產出範圍', 'Max Rune Caps by Difficulty')}>
                    {source.drops.map((drop) => {
                      const cap = drop.specialMaxRuneNumber ?? drop.maxRuneNumber;
                      const isTargetMatched = selectedRuneFilter !== null && cap >= selectedRuneFilter;
                      return (
                        <div key={drop.difficulty} className={`px-4 py-3 ${isTargetMatched ? 'bg-[#2c2418] shadow-[inset_0_-3px_0_#d2b877]' : ''} ${source.drops.length === 1 ? 'sm:col-span-3' : ''} ${source.drops.length === 2 ? 'sm:last:col-span-2' : ''}`}>
                          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                            <strong className="text-sanctuary-100">{isEn ? drop.labelEn : drop.labelZh}</strong>
                            {isTargetMatched && <span className="text-d2-gold">{t('可出此符文', 'Covers Target')}</span>}
                          </div>
                          <button type="button" onClick={() => onSelectRune?.(cap)} title={t('點擊定位此符文', 'Click to view rune details')} className="mt-1 flex items-center gap-2 text-left cursor-pointer group">
                            <ItemIcon runeNumber={cap} size="sm" showBorder={false} />
                            <span>
                              <span className="block text-sanctuary-400 leading-tight">{t('最高掉落', 'Max Drop')}</span>
                              <span className="font-diablo text-base font-bold text-d2-rune group-hover:underline underline-offset-4">{isEn ? drop.specialMaxRuneNameEn ?? drop.maxRuneNameEn : drop.specialMaxRuneNameZh ?? drop.maxRuneNameZh}</span>
                            </span>
                          </button>
                          {drop.runeRangeZh && <div className="mt-1 text-sanctuary-400">{isEn ? drop.runeRangeEn : drop.runeRangeZh}</div>}
                          <p className="mt-1 text-sanctuary-200">{isEn ? drop.noteEn : drop.noteZh}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button type="button" aria-expanded={isExpanded} onClick={() => setExpandedSourceId(isExpanded ? null : source.id)} className="mt-3 min-h-8 inline-flex items-center gap-1.5 text-d2-gold underline underline-offset-4 decoration-sanctuary-600 hover:decoration-d2-gold cursor-pointer">
                  {isExpanded ? t('收合掉落機制與專家技巧', 'Hide Mechanics & Pro Tips') : t('展開深入掉落機制與專家技巧', 'View In-Depth Mechanics & Pro Tips')}
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {isExpanded && (
                  <div className="mt-3 grid gap-x-8 gap-y-4 lg:grid-cols-2">
                      {/* 機制清單 */}
                      <div className="space-y-1.5">
                        <div className="font-bold text-sanctuary-100">
                          <span>{t('核心掉落機制', 'Drop Mechanics:')}</span>
                        </div>
                        <ul className="space-y-1 text-sanctuary-300 pl-4 list-disc marker:text-sanctuary-400">
                          {(isEn ? source.mechanicsEn : source.mechanicsZh).map((m, idx) => (
                            <li key={idx} className="leading-relaxed">
                              {m}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* 專家技巧 */}
                      {source.proTipsZh.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="font-bold text-sanctuary-100">
                            <span>{t('拓荒實戰建議', 'Pro Tips:')}</span>
                          </div>
                          <ul className="space-y-1 text-sanctuary-300 pl-4 list-disc marker:text-sanctuary-400">
                            {(isEn ? source.proTipsEn : source.proTipsZh).map((tip, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {tip}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* 視圖 B：緊湊速查對照表視圖 */}
      {viewMode === 'table' && (
        <div className="rounded-xl border border-sanctuary-800 bg-sanctuary-950 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-sanctuary-900 border-b border-sanctuary-800 text-xs font-mono text-sanctuary-300">
              <tr>
                <th className="py-3 px-4">{t('場景 / 任務名稱', 'Source / Quest')}</th>
                <th className="py-3 px-3">{t('章節', 'Act')}</th>
                <th className="py-3 px-3">{t('類別', 'Category')}</th>
                <th className="py-3 px-4">{t('普通最高', 'Normal Max')}</th>
                <th className="py-3 px-4">{t('惡夢最高', 'NM Max')}</th>
                <th className="py-3 px-4">{t('地獄最高', 'Hell Max')}</th>
                <th className="py-3 px-4">{t('推薦人數', 'Player Count')}</th>
                <th className="py-3 px-4">{t('核心特性備忘', 'Key Takeaway')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sanctuary-850">
              {filteredSources.map((s) => {
                const normDrop = s.drops.find((d) => d.difficulty === 'normal');
                const nmDrop = s.drops.find((d) => d.difficulty === 'nightmare');
                const hellDrop = s.drops.find((d) => d.difficulty === 'hell');

                const isHellMatched =
                  selectedRuneFilter !== null &&
                  hellDrop &&
                  (hellDrop.specialMaxRuneNumber ?? hellDrop.maxRuneNumber) >= selectedRuneFilter;

                return (
                  <tr
                    key={s.id}
                    className={`transition-colors ${
                      isHellMatched ? 'bg-amber-950/20 hover:bg-amber-950/30' : 'hover:bg-sanctuary-900/40'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-sanctuary-100 flex items-center gap-1.5">
                        <span>{isEn ? s.nameEn : s.nameZh}</span>
                        {!isEn && <span className="text-xs font-mono text-sanctuary-400">({s.nameEn})</span>}
                      </div>
                      <div className="text-xs text-sanctuary-500">{isEn ? s.locationEn : s.locationZh}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-sanctuary-300">
                      {s.act === 0 ? t('全章', 'All') : isEn ? `Act ${s.act}` : `第 ${s.act} 章`}
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-sanctuary-900 border border-sanctuary-800 text-sanctuary-300">
                        {isEn ? s.categoryLabelEn : s.categoryLabelZh}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {normDrop ? (
                        <button
                          type="button"
                          onClick={() => onSelectRune?.(normDrop.specialMaxRuneNumber ?? normDrop.maxRuneNumber)}
                          className="text-d2-rune hover:underline cursor-pointer flex items-center gap-1 font-semibold"
                        >
                          <ItemIcon runeNumber={normDrop.specialMaxRuneNumber ?? normDrop.maxRuneNumber} size="xs" showBorder={false} />
                          <span>{isEn ? normDrop.specialMaxRuneNameEn ?? normDrop.maxRuneNameEn : normDrop.specialMaxRuneNameZh ?? normDrop.maxRuneNameZh}</span>
                        </button>
                      ) : (
                        <span className="text-sanctuary-600">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {nmDrop ? (
                        <button
                          type="button"
                          onClick={() => onSelectRune?.(nmDrop.specialMaxRuneNumber ?? nmDrop.maxRuneNumber)}
                          className="text-d2-rune hover:underline cursor-pointer flex items-center gap-1 font-semibold"
                        >
                          <ItemIcon runeNumber={nmDrop.specialMaxRuneNumber ?? nmDrop.maxRuneNumber} size="xs" showBorder={false} />
                          <span>{isEn ? nmDrop.specialMaxRuneNameEn ?? nmDrop.maxRuneNameEn : nmDrop.specialMaxRuneNameZh ?? nmDrop.maxRuneNameZh}</span>
                        </button>
                      ) : (
                        <span className="text-sanctuary-600">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {hellDrop ? (
                        <button
                          type="button"
                          onClick={() => onSelectRune?.(hellDrop.specialMaxRuneNumber ?? hellDrop.maxRuneNumber)}
                          className="text-d2-rune hover:underline cursor-pointer flex items-center gap-1 font-bold text-amber-300"
                        >
                          <ItemIcon runeNumber={hellDrop.specialMaxRuneNumber ?? hellDrop.maxRuneNumber} size="xs" showBorder={false} />
                          <span>{isEn ? hellDrop.specialMaxRuneNameEn ?? hellDrop.maxRuneNameEn : hellDrop.specialMaxRuneNameZh ?? hellDrop.maxRuneNameZh}</span>
                        </button>
                      ) : (
                        <span className="text-sanctuary-600">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-d2-gold text-xs">
                      {isEn ? s.recommendedPlayerCountEn : s.recommendedPlayerCountZh}
                    </td>
                    <td className="py-3 px-4 text-sanctuary-300 max-w-xs leading-relaxed text-xs">
                      {isEn ? s.summaryEn : s.summaryZh}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 視圖 C：熱門快刷首領與定點暗金怪符文上限速查 (Bosses & Superuniques) */}
      {viewMode === 'bosses' && (
        <div className="space-y-5 animate-fade-in">
          {/* 首領專用頂部指南說明 */}
          <div className="border-t border-sanctuary-800 pt-2.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-mono font-bold text-red-400 flex items-center gap-1.5 uppercase">
                <Skull className="w-4 h-4 text-red-400" />
                <span>{t('首領與定點暗金怪符文機制速記', 'Bosses & Superuniques Rune Mechanics Notes')}</span>
              </div>
              <p className="text-xs text-sanctuary-300 leading-relaxed max-w-3xl">
                {t(
                  '首領與定點暗金怪的優勢在於固定刷新位置、擊殺速度快、並兼產特定精華或鑰匙。雖然其符文掉落權重略低於專屬掉落怪，但在地獄難度下「暴皮」與「尼拉塞克」皆能掉落 33# 薩德，「墨菲斯托」出到 31# 查姆，「都瑞爾」出到 30# 貝！',
                  'Bosses feature fixed spawn locations and fast run times while dropping quest keys and essences. In Hell, Pindleskin and Nihlathak drop up to 33# Zod, Mephisto drops up to 31# Cham, and Duriel drops up to 30# Ber!'
                )}
              </p>
            </div>
            <div className="border-t border-sanctuary-800 pt-2.5 text-xs font-mono text-sanctuary-300 shrink-0 space-y-1">
              <div className="text-d2-gold font-bold">{t('快刷核心法則：', 'Speed Farming Rules:')}</div>
              <div>• {t('首領兼刷：MF 穿裝不扣減符文率', 'Boss MF runs never penalize rune rates')}</div>
              <div>• {t('紅門定點：暴皮 10 秒、山克艾德瑞奇 15 秒', 'Pindle 10s runs • Shenk/Eldritch 15s')}</div>
            </div>
          </div>

          {/* 首領卡片網格 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {BOSS_RUNE_DROP_CAPS.map((boss) => {
              const isHellMatch = selectedRuneFilter !== null && boss.hellMaxRune >= selectedRuneFilter;

              return (
                <div
                  key={boss.id}
                  className={`p-4 rounded-xl bg-sanctuary-950 border transition-all flex flex-col justify-between space-y-3.5 ${
                    isHellMatch
                      ? 'border-amber-500 ring-1 ring-amber-500/70'
                      : 'border-sanctuary-800 hover:border-sanctuary-700'
                  }`}
                >
                  <div className="space-y-2">
                    {/* 頭部：名稱、章節與角色定位 */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-red-950/80 text-red-300 border border-red-700/50">
                          {isEn ? `Act ${boss.act}` : `第 ${boss.act} 章`}
                        </span>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-sanctuary-900 border border-sanctuary-800 text-amber-300">
                          {isEn ? boss.farmRoleEn : boss.farmRoleZh}
                        </span>
                      </div>
                      {isHellMatch && (
                        <span className="text-xs font-mono px-1.5 py-0.2 rounded font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          ✓ {t('涵蓋目標', 'Matches Filter')}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-diablo text-base font-bold text-sanctuary-100 flex items-center gap-1.5">
                        <Skull className="w-4 h-4 text-red-400 shrink-0" />
                        <span>{isEn ? boss.nameEn : boss.nameZh}</span>
                      </h3>
                      {!isEn && (
                        <div className="text-xs font-mono text-sanctuary-400 mt-0.5">
                          {boss.nameEn}
                        </div>
                      )}
                    </div>

                    <div className="text-xs text-sanctuary-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-d2-fire shrink-0" />
                      <span>{isEn ? boss.locationEn : boss.locationZh}</span>
                    </div>
                  </div>

                  {/* 各難度符文上限三欄展示 */}
                  <div className="border-t border-sanctuary-800 pt-2.5 grid grid-cols-3 gap-2 text-center font-mono text-xs">
                    {/* 普通 */}
                    <div className="space-y-1">
                      <div className="text-xs text-sanctuary-400">{t('普通', 'Norm')}</div>
                      <button
                        type="button"
                        onClick={() => onSelectRune?.(boss.normalMaxRune)}
                        className="font-bold text-d2-rune hover:underline cursor-pointer inline-flex items-center gap-0.5 text-xs"
                        title={t('點擊查看符文', 'Click to view rune')}
                      >
                        <ItemIcon runeNumber={boss.normalMaxRune} size="xs" showBorder={false} />
                        <span>{boss.normalMaxRune}#</span>
                      </button>
                    </div>

                    {/* 惡夢 */}
                    <div className="space-y-1 border-x border-sanctuary-800">
                      <div className="text-xs text-sanctuary-400">{t('惡夢', 'NM')}</div>
                      <button
                        type="button"
                        onClick={() => onSelectRune?.(boss.nightmareMaxRune)}
                        className="font-bold text-d2-rune hover:underline cursor-pointer inline-flex items-center gap-0.5 text-xs"
                        title={t('點擊查看符文', 'Click to view rune')}
                      >
                        <ItemIcon runeNumber={boss.nightmareMaxRune} name={RUNE_BY_NUMBER.get(boss.nightmareMaxRune)?.name} nameEn={RUNE_BY_NUMBER.get(boss.nightmareMaxRune)?.nameEn} size="xs" showBorder={false} />
                        <span>{boss.nightmareMaxRune}#</span>
                      </button>
                    </div>

                    {/* 地獄 */}
                    <div className="space-y-1">
                      <div className="text-xs text-amber-400 font-bold">{t('地獄', 'Hell')}</div>
                      <button
                        type="button"
                        onClick={() => onSelectRune?.(boss.hellMaxRune)}
                        className={`font-bold hover:underline cursor-pointer inline-flex items-center gap-0.5 text-xs ${
                          boss.hellMaxRune >= 30 ? 'text-amber-300' : 'text-d2-rune'
                        }`}
                        title={t('點擊查看符文', 'Click to view rune')}
                      >
                        <ItemIcon runeNumber={boss.hellMaxRune} name={RUNE_BY_NUMBER.get(boss.hellMaxRune)?.name} nameEn={RUNE_BY_NUMBER.get(boss.hellMaxRune)?.nameEn} size="xs" showBorder={false} />
                        <span>{boss.hellMaxRune}#</span>
                      </button>
                    </div>
                  </div>

                  {/* 實戰秘技 */}
                  <div className="pt-1 border-t border-sanctuary-850/60 text-xs">
                    <div className="flex items-start gap-1.5 text-sanctuary-300 leading-relaxed text-xs">
                      <span>{isEn ? boss.proTipEn : boss.proTipZh}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
