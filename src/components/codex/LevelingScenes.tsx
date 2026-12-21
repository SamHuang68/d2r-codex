import React, { useMemo, useState } from 'react';
import { GameIcon } from '../common/GameIcons';
import { PageHeader } from '../common/PageHeader';
import { useLanguage } from '../../context/LanguageContext';
import { AREAS, DIFF_ZH, ELEMS, ELEM_ZH, areaImmunity, areaNameEn, type Diff, type ElemKey } from '../../data/codex/monsters';
import { lateLevelFactor, levelingRows } from '../../engine/leveling';
import { ImmunityCells, MatrixHead } from './ResMatrix';
import { DIFF_EN, ELEM_EN } from './monsterLabels';

const MAX_CLVL = 98;
const KEY_LEVELS = [1, 12, 24, 30, 45, 60, 75, 85, 90, 95];
const clampLevel = (v: string): number => (/^\d+$/.test(v.trim()) ? Math.min(MAX_CLVL, Math.max(1, Number(v.trim()))) : 1);
const pct = (r: number): string => `${Math.round(r * 100)}%`;

export const LevelingScenes: React.FC = () => {
  const { isEn, t } = useLanguage();
  const [lvText, setLvText] = useState('60');
  const [diff, setDiff] = useState<Diff>(1);
  const [elem, setElem] = useState<ElemKey | 'any'>('any');
  const [showAll, setShowAll] = useState(false);
  const clvl = clampLevel(lvText);
  const late = lateLevelFactor(clvl);

  const rows = useMemo(() => {
    const all = levelingRows(AREAS, clvl, diff);
    if (elem === 'any') return all;
    // 倍率相同時，選的元素有免疫怪物的場景排後面
    const bad = (r: (typeof all)[number]) => areaImmunity(r.area, diff).immuneCount[elem];
    return [...all].sort((a, b) => b.ratio - a.ratio || bad(a) - bad(b) || a.area.id - b.area.id);
  }, [clvl, diff, elem]);
  const full = rows.filter((r) => r.ratio >= 1);
  const partial = rows.filter((r) => r.ratio < 1);
  const shownPartial = showAll ? partial : partial.slice(0, 8);

  const overview = useMemo(() => KEY_LEVELS.map((lv) => ({ lv, counts: ([0, 1, 2] as Diff[]).map((d) => levelingRows(AREAS, lv, d).filter((r) => r.ratio >= 1).length) })), []);
  const diffName = (d: Diff) => (isEn ? DIFF_EN[d] : DIFF_ZH[d]);

  const renderRow = (r: (typeof rows)[number]) => {
    const ratio = <span className={`font-bold ${r.ratio >= 1 ? 'text-emerald-300' : r.ratio >= 0.5 ? 'text-d2-gold' : 'text-d2-fire'}`}>{pct(r.ratio)}</span>;
    return (
      <li key={r.area.id} className="d2-mx border-b border-sanctuary-800">
        <span className="d2-mx-name">
          <span className="min-w-0">
            <span className="block text-base font-bold text-sanctuary-100">{isEn ? areaNameEn(r.area) : (r.area.name ?? areaNameEn(r.area))}</span>
            <span className="block text-xs text-sanctuary-400">{isEn ? `Act ${r.area.act}` : `第 ${r.area.act} 章　${areaNameEn(r.area)}`}</span>
          </span>
        </span>
        <span className="d2-mx-lv">Lv {r.mlvl}<span className="lg:hidden block text-xs"><span className="sr-only">{t('經驗倍率 ', 'XP ratio ')}</span>{ratio}</span></span>
        <ImmunityCells area={r.area} diff={diff} elem={elem} />
        <span className="d2-mx-end !text-base">{ratio}</span>
      </li>
    );
  };
  const table = (list: typeof rows, label: string) => (
    <div>
      <MatrixHead first={t('場景', 'Area')} last={t('經驗倍率', 'XP Ratio')} />
      <ul aria-label={label}>{list.map(renderRow)}</ul>
    </div>
  );

  return (
    <div className="d2-page">
      <PageHeader
        icon={<GameIcon name="flag" className="w-8 h-8" />}
        title={t('練等場景', 'Leveling Areas')}
        desc={t(
          '輸入角色等級，列出各難度哪些場景的怪物經驗不會被等級差打折，並標出你的主要傷害元素會不會遇到免疫。',
          'Enter your character level to see which areas keep full per-kill XP in each difficulty, and whether your main damage element runs into immune monsters.',
        )}
      />

      <section aria-label={t('條件', 'Filters')} className="d2-bar">
        <div className="flex max-w-full items-center gap-2.5 text-sm text-sanctuary-400">
          <label className="flex shrink-0 items-center gap-2.5">{t('角色等級', 'Character level')}
            <input type="text" inputMode="numeric" value={lvText} onChange={(e) => setLvText(e.target.value)} aria-label={t('角色等級（1～98）', 'Character level (1-98)')} className="d2-field w-16" />
          </label>
          <div className="d2-seg min-w-0" role="group" aria-label={t('常用等級', 'Common levels')}>
            {KEY_LEVELS.map((lv) => <button key={lv} type="button" onClick={() => setLvText(String(lv))} aria-pressed={clvl === lv} className="!px-3">{lv}</button>)}
          </div>
        </div>
        <div className="d2-seg" role="group" aria-label={t('難度', 'Difficulty')}>
          {([0, 1, 2] as Diff[]).map((d) => <button key={d} type="button" onClick={() => setDiff(d)} aria-pressed={diff === d}>{diffName(d)}</button>)}
        </div>
        <div className="flex max-w-full items-center gap-2.5 text-sm text-sanctuary-400">
          <span className="shrink-0">{t('主要傷害', 'Main damage')}</span>
          <div className="d2-seg min-w-0" role="group" aria-label={t('主要傷害元素', 'Main damage element')}>
            <button type="button" onClick={() => setElem('any')} aria-pressed={elem === 'any'} className="!px-3">{t('不指定', 'Any')}</button>
            {ELEMS.map((e) => <button key={e} type="button" onClick={() => setElem(e)} aria-pressed={elem === e} className="!px-3">{isEn ? ELEM_EN[e] : ELEM_ZH[e]}</button>)}
          </div>
        </div>
      </section>

      <section aria-label={t('結果', 'Results')} className="space-y-4">
        <div className="text-base text-sanctuary-100">
          {isEn
            ? <>At Lv <b className="text-d2-gold font-mono">{clvl}</b> in {diffName(diff)}: <b className="text-emerald-300 font-mono">{full.length}</b> areas keep full per-kill XP.</>
            : <>{clvl} 級在{diffName(diff)}難度：<b className="text-emerald-300 font-mono">{full.length}</b> 個場景的怪物經驗不被等級差打折。</>}
          {late < 1 && (
            <span className="block text-xs text-sanctuary-400 mt-1">
              {isEn ? `At Lv ${clvl} all XP is further multiplied by ${(late * 100).toFixed(2)}% (same in every area, so it does not change the order).` : `${clvl} 級的所有經驗另外再乘 ${(late * 100).toFixed(2)}%（每個場景都一樣，不影響排序）。`}
            </span>
          )}
        </div>
        {full.length > 0 ? (
          table(full, t('全額經驗場景', 'Full-XP areas'))
        ) : (
          <p className="text-xs text-sanctuary-400">{t('這個難度沒有場景能拿全額經驗，下面列出倍率最高的幾個。換難度看看。', 'No area in this difficulty gives full XP. The closest ones are listed below; try another difficulty.')}</p>
        )}
        {partial.length > 0 && (
          <div className="space-y-2">
            <h2 className="d2-h2 pt-4">{t('經驗被等級差打折的場景（倍率由高到低）', 'Areas with a level-difference penalty (highest ratio first)')}</h2>
            {table(shownPartial, t('經驗打折的場景', 'Areas with a penalty'))}
            {partial.length > 8 && (
              <button type="button" onClick={() => setShowAll(!showAll)} aria-expanded={showAll} className="d2-btn">
                {showAll ? t('只看前 8 個', 'Show top 8 only') : (isEn ? `Show all ${partial.length}` : `顯示全部 ${partial.length} 個`)}
              </button>
            )}
          </div>
        )}
      </section>

      <section aria-label={t('各等級速覽', 'Overview by level')} className="d2-sec">
        <h2 className="d2-h2">{t('各等級的全額經驗場景數', 'Full-XP areas by level')}</h2>
        <div className="overflow-x-auto">
          <table className="text-sm">
            <thead><tr className="text-sanctuary-500 font-mono text-left">
              <th className="font-normal pb-1 pr-6">{t('角色等級', 'Level')}</th>
              {([0, 1, 2] as Diff[]).map((d) => <th key={d} className="font-normal pb-1 pr-6">{diffName(d)}</th>)}
            </tr></thead>
            <tbody>
              {overview.map(({ lv, counts }) => (
                <tr key={lv} className="border-t border-sanctuary-800/60">
                  <td className="py-1.5 pr-6 font-mono text-sanctuary-200">{lv}</td>
                  {counts.map((n, d) => (
                    <td key={d} className="py-1.5 pr-6">
                      <button type="button" onClick={() => { setLvText(String(lv)); setDiff(d as Diff); }} className={`font-mono underline-offset-2 hover:underline ${n ? 'text-emerald-300' : 'text-sanctuary-600'}`}>{n}</button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-sanctuary-500">{t('點數字會套用該等級與難度。0 代表那個難度沒有場景能拿全額經驗。', 'Click a number to apply that level and difficulty. 0 means no area keeps full XP there.')}</p>
      </section>

      <section aria-label={t('說明與限制', 'Notes and limits')} className="text-xs text-sanctuary-500 space-y-1">
        <p>{t(
          '經驗倍率依暴雪 Arreat Summit「Experience」頁的等級差規則計算（怪物比角色低 6～9 級依序為 81／62／43／24%，低 10 級以上 5%；高於角色時 25 級以上為角色等級 ÷ 怪物等級；70 級以上另乘固定折扣）。那是 LoD 時期的官方說明，D2R 3.3 沒有在遊戲內逐項實測。',
          'The ratio follows the level-difference rules on Blizzard\'s Arreat Summit "Experience" page (monsters 6-9 levels below you give 81/62/43/24%, 10+ below 5%; above you at Lv 25+ it is your level / monster level; Lv 70+ gets a further fixed multiplier). That page dates from the LoD era and was not re-measured in-game for D2R 3.3.',
        )}</p>
        <p>{t(
          '場景的怪物等級與怪物清單來自遊戲資料表 levels.txt、monstats.txt，與「怪物圖鑑」同一份資料。',
          'Area monster levels and monster lists come from the game tables levels.txt and monstats.txt, the same data as the Monsters page.',
        )}</p>
        <p>{t(
          '這不是「每小時經驗」：沒有算每隻怪物的基礎經驗、怪物密度、地圖大小與跑圖時間，所以倍率相同的場景不代表練起來一樣快。也不含冠軍與獨特怪的等級加成、首領場景、組隊分配與死亡懲罰。',
          'This is not XP per hour: base XP per monster, monster density, map size and run time are not modelled, so areas with the same ratio are not equally fast. Champion and unique level bonuses, boss areas, party XP splits and death penalties are not included either.',
        )}</p>
      </section>
    </div>
  );
};
