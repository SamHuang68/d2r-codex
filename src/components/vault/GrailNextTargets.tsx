import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { AREAS, monsterById } from '../../data/codex/monsters';
import { createListCalculator, rankSources, type DropFrom, type DropMix, type DropOptions, type ItemTarget } from '../../engine/drops';
import { useLanguage } from '../../context/LanguageContext';
import { actZh } from '../../utils/actLabel';
import { pathForTab } from '../../utils/routes';
import { isPlainLeftClick } from '../layout/navConfig';
import { AREA, DROP_DATA, DropOptionsBar, NAMED, terrorNote, useDropLabels } from '../codex/dropDisplay';

export interface GrailTarget { id: string; name: string; nameEn: string; target: ItemTarget }
interface Row { key: string; label: string; place: string; tag?: string; p: number; from: DropMix }

const TOP = 3;
const MORE = 10;

/** 掉落表分段算，每段約 8 毫秒，算的時候畫面仍可操作 */
function useListCalculator(items: GrailTarget[], opts: DropOptions) {
  const [done, setDone] = useState<{ opts: DropOptions; run: ReturnType<typeof createListCalculator> } | null>(null);
  useEffect(() => {
    const run = createListCalculator(DROP_DATA, items.map((i) => i.target), opts);
    const todo = new Map<string, DropFrom>();
    rankSources(DROP_DATA, (tc, mlvl, boss = false) => { todo.set(`${tc},${mlvl},${boss}`, [tc, mlvl, boss]); return 0; }, opts, AREAS, monsterById);
    const queue = [...todo.values()];
    let timer = 0;
    const step = () => {
      const end = performance.now() + 8;
      while (queue.length && performance.now() < end) run.prime(...queue.pop()!);
      if (queue.length) timer = window.setTimeout(step); else setDone({ opts, run });
    };
    timer = window.setTimeout(step);
    return () => window.clearTimeout(timer);
  }, [items, opts]);
  return done;
}

/** 依還沒收集的暗金與套裝，排出最值得刷的首領與場景。機率與單品頁「掉落地點與機率」同一套（engine/drops.ts） */
export const GrailNextTargets: React.FC<{ items: GrailTarget[]; obtained: Record<string, boolean>; onOpenItem?: (id: string) => void }> = ({ items, obtained, onOpenItem }) => {
  const { t, isEn } = useLanguage();
  const { odds, areaLabel, place, zoneLabel, levels } = useDropLabels();
  const [opts, setOpts] = useState<DropOptions>({ diff: 2, players: 1, mf: 0 });
  const [all, setAll] = useState({ bosses: false, areas: false });
  // 手機一次只看一份清單；md 以上兩份並排
  const [shown, setShown] = useState<'bosses' | 'areas'>('bosses');
  const calc = useListCalculator(items, opts);
  // 勾選一件時先更新勾選狀態，排名稍後再算
  const have = useDeferredValue(obtained);
  const byTarget = useMemo(() => new Map(items.map((i) => [i.target, i])), [items]);
  const missing = useMemo(() => items.filter((i) => !have[i.id]), [items, have]);

  const result = useMemo(() => {
    if (!calc) return null;
    const { diff, tz } = calc.opts;
    const { total, each } = calc.run.pick(new Set(missing.map((i) => i.target)));
    const found = rankSources(DROP_DATA, total, calc.opts, AREAS, monsterById);
    const areas = found.areas.filter((x) => x.unique).map((x) => ({ ...x, packs: AREA.get(x.area)!.packs![diff] })).filter((x) => x.packs[1]);
    // 平常一列一個場景；邪惡威脅區域一列是一起受到威脅的整組場景，用整組的隊伍數來比
    const groups = tz ? DROP_DATA.terrorZones.map((ids) => ({ ids, rows: areas.filter((x) => ids.includes(x.area)) })).filter((g) => g.rows.length) : areas.map((x) => ({ ids: [x.area], rows: [x] }));
    return {
      each,
      // 任務掉落表每個角色只有第一次，不適合反覆刷
      bosses: found.named.filter((x) => !x.quest),
      areas: groups.map(({ ids, rows }) => {
        const packs = [0, 1].map((k) => rows.reduce((a, x) => a + x.packs[k] * (tz ? x.count : 1), 0));
        /** 一隊來自這個場景的比例 */
        const share = (x: (typeof rows)[0]) => ((x.packs[0] + x.packs[1]) * (tz ? x.count : 1)) / (packs[0] + packs[1]);
        return { ids, rows, tz, packs, p: rows.reduce((a, x) => a + x.avg * share(x), 0), from: rows.flatMap((x) => x.from.map(([f, w]): DropMix[0] => [f, w * share(x)])) };
      }).sort((a, b) => b.p * (b.packs[0] + b.packs[1]) - a.p * (a.packs[0] + a.packs[1])),
      never: missing.filter((i) => !calc.run.reachable.has(i.target)),
    };
  }, [calc, missing]);

  const title = t('下一個刷哪裡', 'Where to farm next');
  const heads = { bosses: t('首領與有名字的精英', 'Bosses and super uniques'), areas: t('場景裡的精英', 'Uniques by area') };
  const nameOf = (i: GrailTarget) => (isEn ? i.nameEn : i.name);
  const rate = (p: number) => (p >= 1 ? t(`每隻平均 ${p.toFixed(1)} 件`, `${p.toFixed(1)} per kill`) : t(`平均 ${1 / p < 10 ? (1 / p).toFixed(1) : Math.round(1 / p).toLocaleString('en-US')} 隻 1 件`, `1 per ${1 / p < 10 ? (1 / p).toFixed(1) : Math.round(1 / p).toLocaleString('en-US')} kills`));

  const list = (kind: 'bosses' | 'areas', rows: Row[]) => (
    <div className={`min-w-0 ${shown === kind ? '' : 'max-md:hidden'}`}>
      <h3 className="d2-rule pb-1.5 font-bold text-d2-gold max-md:sr-only">{heads[kind]}</h3>
      {!rows.length && <p className="px-2 py-2.5 text-sanctuary-300">{t('這個難度都不會掉，請換別的難度。', 'Nothing here drops them on this difficulty. Try another one.')}</p>}
      <ol>
        {rows.slice(0, all[kind] ? MORE : TOP).map((x) => {
          const drops = result!.each(x.from);
          return (
            <li key={x.key} className="border-b border-sanctuary-750 px-2 py-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 font-bold text-sanctuary-100">{x.label}{x.tag && <span className="d2-tag ml-2 text-d2-set">{x.tag}</span>}</span>
                <span className="shrink-0 tabular-nums text-d2-gold">{rate(x.p)}</span>
              </div>
              <div className="text-xs text-sanctuary-400">{x.place}</div>
              <div className="text-xs leading-6 text-sanctuary-400">
                {t(`可掉 ${drops.length} 種，最容易的是 `, `Can drop ${drops.length} of them. Most likely: `)}
                {drops.slice(0, 3).map(([target, p], k) => {
                  const i = byTarget.get(target)!;
                  return (
                    <React.Fragment key={i.id}>
                      {k > 0 && t('、', ', ')}
                      <a
                        href={pathForTab('items', i.id)}
                        onClick={(e) => { if (!onOpenItem || !isPlainLeftClick(e)) return; e.preventDefault(); onOpenItem(i.id); }}
                        className={`inline-block hover:underline underline-offset-4 ${target.kind === 'set' ? 'text-d2-set' : 'text-d2-unique'}`}
                      >{nameOf(i)}</a>{' '}<span className="whitespace-nowrap tabular-nums">{odds(p)}</span>
                    </React.Fragment>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
      {rows.length > TOP && (
        <button type="button" aria-expanded={all[kind]} onClick={() => setAll({ ...all, [kind]: !all[kind] })} className="min-h-11 px-2 text-sm text-d2-gold hover:underline underline-offset-4 cursor-pointer">
          {all[kind] ? t('只看前 3 名', 'Show top 3') : t(`看前 ${Math.min(MORE, rows.length)} 名`, `Show top ${Math.min(MORE, rows.length)}`)}
        </button>
      )}
    </div>
  );

  return (
    <section aria-label={title} className="d2-sec">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 className="d2-h2">{title}</h2>
        <p className="text-sm text-sanctuary-400">{t(`依還沒收集的 ${missing.length} 件排序`, `Ranked for your ${missing.length} missing items`)}</p>
      </div>
      {!missing.length ? <p className="text-sm text-sanctuary-200">{t('全部收集完成，沒有缺件了。', 'Everything is collected. Nothing left to farm.')}</p> : (
        <>
          <DropOptionsBar value={opts} onChange={setOpts} />
          <div className="d2-seg w-fit md:hidden" role="group" aria-label={t('要看的清單', 'List to show')}>
            {(['bosses', 'areas'] as const).map((k) => <button key={k} type="button" aria-pressed={shown === k} onClick={() => setShown(k)}>{heads[k]}</button>)}
          </div>
          <div aria-busy={calc?.opts !== opts} className="min-h-[27rem] md:min-h-[31.5rem] lg:min-h-[28.75rem] space-y-3 text-sm">
            {!result ? <p role="status" className="py-2.5 text-sanctuary-300">{t('計算中…', 'Calculating…')}</p> : (
              <div className="grid gap-x-8 md:grid-cols-2">
                {list('bosses', result.bosses.map((x) => ({ key: x.id, label: isEn ? NAMED.get(x.id)!.nameEn : NAMED.get(x.id)!.name, place: place(x.area, x.level), p: x.p, from: [[x.from, 1]] })))}
                {list('areas', result.areas.map(({ ids, rows, rows: [x], packs, tz, p, from }) => ({
                  key: String(x.area), p, from,
                  label: tz ? zoneLabel(ids) : `${areaLabel(x.area)}${x.count > 1 ? ` ×${x.count}` : ''}`,
                  tag: DROP_DATA.keyAreas.includes(x.area) ? t('要用鑰匙開門', 'Needs keys') : undefined,
                  place: isEn ? `Act ${AREA.get(x.area)!.act}, ${levels(rows)}, ${packs.join('–')} elite packs per game${tz ? ' in the whole zone' : ''}` : `${actZh(AREA.get(x.area)!.act)}・${levels(rows)}・${tz ? '整組每場共' : '每場'} ${packs.join('–')} 隊精英或勇士`,
                })))}
              </div>
            )}
            {!!result?.never.length && (
              <details className="text-sanctuary-300">
                <summary className="min-h-11 flex items-center cursor-pointer text-sanctuary-200 hover:text-sanctuary-100">{t(`這個難度打怪掉不到其中 ${result.never.length} 件`, `${result.never.length} of them cannot drop from monsters on this difficulty`)}</summary>
                <p className="pb-2 leading-relaxed">{result.never.map(nameOf).join(t('、', ', '))}</p>
              </details>
            )}
          </div>
          <p className="text-xs leading-relaxed text-sanctuary-400">{t(
            `「平均 N 隻 1 件」指掉出任何一件缺件，依 3.4 版《術士軍臨》掉落表計算，不計路程與戰鬥時間。場景依每隻精英的機率（依場景裡各種怪的出現比例平均）乘上每場的隊伍數排序，手下、勇士與一般怪物的掉落另計。${terrorNote(t, !!opts.tz)}不含先驅怪與寶箱。`,
            `"1 per N kills" counts any item you still need, computed from the patch 3.4 drop tables for Reign of the Warlock without travel or fight time. Areas are ranked by odds per unique monster (averaged by how often each monster type appears there) times packs per game; drops from minions, champions and regular monsters come on top. ${terrorNote(t, !!opts.tz)} Heralds and chests are not covered.`,
          )}</p>
        </>
      )}
    </section>
  );
};
