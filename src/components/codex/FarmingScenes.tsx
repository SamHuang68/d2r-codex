import React, { useMemo, useState } from 'react';
import { GameIcon } from '../common/GameIcons';
import { PageHeader } from '../common/PageHeader';
import { useLanguage } from '../../context/LanguageContext';
import { ELEMS, ELEM_ZH, areaNameEn, type ElemKey } from '../../data/codex/monsters';
import { BUILD_ELEMENT, farmingRows } from '../../data/codex/farming';
import { BUILDS } from '../../data/simulatorPresets';
import { CLASS_CODES, CLASS_CODE_EN, CLASS_CODE_ZH } from '../../engine/classes';
import { ImmunityCells, MatrixHead } from './ResMatrix';
import { ELEM_EN } from './monsterLabels';

const MIN_LEVELS = [85, 83, 75];

export const FarmingScenes: React.FC = () => {
  const { isEn, t } = useLanguage();
  const [buildId, setBuildId] = useState('');
  const [elem, setElem] = useState<ElemKey | null>(null);
  const [minLevel, setMinLevel] = useState(85);

  const build = BUILDS.find((b) => b.id === buildId);
  const pickBuild = (id: string) => { setBuildId(id); if (id) setElem(BUILD_ELEMENT[id] ?? null); };
  const buildLabel = (b: (typeof BUILDS)[number]) => (isEn ? `${b.skill.main}` : b.name);
  const elemLabel = (e: ElemKey) => (isEn ? ELEM_EN[e] : ELEM_ZH[e]);

  const rows = useMemo(() => farmingRows(minLevel, elem), [minLevel, elem]);
  const clean = rows.filter((r) => r.immune === 0).length;

  return (
    <div className="d2-page">
      <PageHeader
        icon={<GameIcon name="chest" className="w-8 h-8" />}
        title={t('打寶場景', 'Farming Areas')}
        desc={t(
          '選流派或主要傷害元素，列出地獄難度高等級場景裡免疫怪物最少的地方，附上箱子與首領備註。',
          'Pick a build or main damage element to list high-level Hell areas with the fewest immune monsters, with chest and boss notes.',
        )}
      />

      <section aria-label={t('條件', 'Filters')} className="d2-bar">
        <label className="flex max-w-full items-center gap-2.5 text-sm text-sanctuary-400">
          {t('流派', 'Build')}
          <select value={buildId} onChange={(e) => pickBuild(e.target.value)} aria-label={t('流派', 'Build')} className="d2-field min-w-0">
            <option value="">{t('不指定（自選元素）', 'None (pick an element)')}</option>
            {CLASS_CODES.filter((c) => BUILDS.some((b) => b.classCode === c)).map((c) => (
              <optgroup key={c} label={isEn ? CLASS_CODE_EN[c] : CLASS_CODE_ZH[c]}>
                {BUILDS.filter((b) => b.classCode === c).map((b) => <option key={b.id} value={b.id}>{buildLabel(b)}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="flex max-w-full items-center gap-2.5 text-sm text-sanctuary-400">
          <span className="shrink-0">{t('主要傷害', 'Main damage')}</span>
          <div className="d2-seg min-w-0" role="group" aria-label={t('主要傷害元素', 'Main damage element')}>
            <button type="button" onClick={() => setElem(null)} aria-pressed={elem === null} className="!px-3">{t('不指定', 'Any')}</button>
            {ELEMS.map((e) => <button key={e} type="button" onClick={() => setElem(e)} aria-pressed={elem === e} className="!px-3">{elemLabel(e)}</button>)}
          </div>
        </div>
        <div className="flex max-w-full items-center gap-2.5 text-sm text-sanctuary-400">
          <span className="shrink-0">{t('地獄場景怪物等級', 'Hell area monster level')}</span>
          <div className="d2-seg min-w-0" role="group" aria-label={t('場景怪物等級', 'Area monster level')}>
            {MIN_LEVELS.map((lv) => <button key={lv} type="button" onClick={() => setMinLevel(lv)} aria-pressed={minLevel === lv}>{`≥ ${lv}`}</button>)}
          </div>
        </div>
        {build && BUILD_ELEMENT[build.id] === null && (
          <p className="basis-full text-sm text-sanctuary-200">{t('這個流派的傷害是召喚物或多種元素混合，沒有單一主要元素，請自己選上面的元素。', 'This build deals summoned or mixed damage, so it has no single main element. Pick one above.')}</p>
        )}
      </section>

      <section aria-label={t('結果', 'Results')} className="space-y-4">
        <div className="text-base text-sanctuary-100">
          {elem
            ? (isEn
              ? <>{rows.length} Hell areas at Lv ≥ {minLevel}: <b className="text-emerald-300 font-mono">{clean}</b> have no monster immune to {elemLabel(elem)}. Listed from the lowest immune share.</>
              : <>地獄、怪物等級 ≥ {minLevel} 的場景共 {rows.length} 個，其中 <b className="text-emerald-300 font-mono">{clean}</b> 個沒有任何怪物免疫{elemLabel(elem)}。依免疫比例由低到高排列。</>)
            : (isEn ? <>{rows.length} Hell areas at Lv ≥ {minLevel}. Pick an element to rank them by immunity.</> : <>地獄、怪物等級 ≥ {minLevel} 的場景共 {rows.length} 個。選一個元素就會依免疫比例排序。</>)}
        </div>
        <div>
          <MatrixHead first={t('場景、箱子與首領', 'Area, chests & bosses')} last={t('章節', 'Act')} />
          <ul aria-label={t('場景清單', 'Area list')}>
            {rows.map((r) => (
              <li key={r.area.id} className="d2-mx border-b border-sanctuary-800">
                <span className="d2-mx-name">
                  <span className="min-w-0">
                    <span className="text-base font-bold text-sanctuary-100">{isEn ? areaNameEn(r.area) : (r.area.name ?? areaNameEn(r.area))}</span>
                    {!isEn && <span className="ml-2 text-xs text-sanctuary-400">{areaNameEn(r.area)}</span>}
                    {r.note && <span className="block text-sm text-sanctuary-300">{isEn ? r.note.en : r.note.zh}</span>}
                  </span>
                </span>
                <span className="d2-mx-lv">Lv {r.mlvl}<span className="lg:hidden block text-xs text-sanctuary-400">{t(`第 ${r.area.act} 章`, `Act ${r.area.act}`)}</span></span>
                <ImmunityCells area={r.area} diff={2} elem={elem ?? 'any'} />
                <span className="d2-mx-end">{t(`第 ${r.area.act} 章`, `Act ${r.area.act}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-label={t('說明與限制', 'Notes and limits')} className="text-xs text-sanctuary-500 space-y-1">
        <p>{t(
          '這是「避開免疫」的推薦，不是掉寶機率排名：還沒有抽掉落表，所以不能說哪個場景比較容易出某個符文或裝備。',
          'This ranks areas by how little immunity they have, not by drop chance: drop tables have not been extracted, so it cannot say which area drops a given rune or item more easily.',
        )}</p>
        <p>{t(
          '免疫比例以怪物「種類」計（該場景地獄難度的怪物清單裡有幾種免疫），不是實際出現的比例；也不含精英與獨特怪的額外抗性。免疫來自遊戲資料表，與「怪物圖鑑」同一份。',
          'The immune share counts monster types in the area\'s Hell list, not how often they spawn, and excludes extra resistances from champions and uniques. Data comes from the game tables, the same as the Monsters page.',
        )}</p>
        <p>{t(
          '流派的主要元素是依各流派的說明整理的：召喚物與混合傷害的流派沒有單一答案，請自選。箱子與首領備註沿用「場景恐區」頁；秘密乳牛關等沒有怪物清單的場景不在這裡。邪惡威脅區域的分級請看「場景恐區」頁。',
          'The main element per build follows each build\'s description; summoner and mixed-damage builds have no single answer, so pick one. Chest and boss notes reuse the Areas & Terror page; areas without a monster list, such as the Secret Cow Level, are not listed. See that page for Terror Zone tiers.',
        )}</p>
      </section>
    </div>
  );
};
