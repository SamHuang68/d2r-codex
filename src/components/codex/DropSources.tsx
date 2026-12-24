import React, { useEffect, useMemo, useState } from 'react';
import dropsJson from '../../data/game/drops.json';
import { AREAS, areaNameEn, monsterById, type Diff } from '../../data/codex/monsters';
import { dropSources, type DropData, type DropTarget } from '../../engine/drops';
import { useLanguage } from '../../context/LanguageContext';
import { actZh } from '../../utils/actLabel';

const DATA = dropsJson as unknown as DropData;
const NAMED = new Map(DATA.named.map((n) => [n.id, n]));
const AREA = new Map(AREAS.map((a) => [a.id, a]));
const TOP = 8;

/** 一般怪物完全不會掉的東西，各自從哪裡來 */
const originOf = (t: (zh: string, en: string) => string, { kind, code }: DropTarget): string => {
  // 督軍的榮耀：物品表裡有這幾件，但掉落表、任務與方塊配方都沒有用到
  if (kind === 'set') return t('3.4 版的遊戲資料裡有這件，但沒有任何怪物、任務或方塊配方會給它，目前沒有已知的取得方式。', 'The patch 3.4 data contains this item, but no monster, quest or cube recipe gives it. There is no known way to obtain it.');
  if (code === 'cjw') return t('一般怪物不會掉這件：只有地獄難度「宏偉山巔」的塔力克、馬道克與科力克會掉。', 'Ordinary monsters never drop this. It comes only from Talic, Madawc and Korlic at the Colossal Summit in Hell.');
  if (code === 'cs2') return t('怪物不會掉這件：要用赫拉迪克方塊合成。', 'Monsters never drop this. It is made in the Horadric Cube.');
  return t('一般怪物不會掉這件：它來自特別活動的首領。', 'Ordinary monsters never drop this. It comes from a special event boss.');
};

/** 掉落地點與機率：首領與有名字的精英一份、各場景的隨機怪一份，都由機率高排到低。資料與規則見 engine/drops.ts。inPanel＝放在符文提示框裡，標題降為小標 */
export const DropSources: React.FC<{ target: DropTarget; inPanel?: boolean }> = ({ target, inPanel }) => {
  const { t, isEn } = useLanguage();
  const [diff, setDiff] = useState<Diff>(2);
  const [players, setPlayers] = useState(1);
  const [mf, setMf] = useState(0);
  const [all, setAll] = useState({ named: false, areas: false });
  const { kind, code } = target; const gameId = target.kind === 'rune' ? 0 : target.gameId;
  // 換一件東西時清單收回來；難度、人數與尋寶率沿用
  useEffect(() => setAll({ named: false, areas: false }), [code, gameId]);
  const { named, areas, never } = useMemo(() => {
    const at = (d: Diff) => dropSources(DATA, kind === 'rune' ? { kind, code } : { kind, code, gameId }, { diff: d, players, mf: kind === 'rune' ? 0 : mf }, AREAS, monsterById);
    const empty = (x: ReturnType<typeof at>) => !x.named.length && !x.areas.length;
    const now = at(diff);
    return { ...now, never: empty(now) && ([0, 1, 2] as Diff[]).every((d) => d === diff || empty(at(d))) };
  }, [kind, code, gameId, diff, players, mf]);
  /** 平均幾隻掉一件；不會掉的顯示破折號 */
  const odds = (p: number) => (p ? t('1：', '1 in ') + (1 / p < 10 ? +(1 / p).toFixed(1) : Math.round(1 / p).toLocaleString('en-US')) : '—');
  const areaLabel = (id: number) => {
    const a = AREA.get(id); const [zh, en] = DATA.extraAreas[id] ?? [];
    return isEn ? (a ? areaNameEn(a) : en) : (a?.name ?? zh ?? (a && areaNameEn(a)));
  };
  const place = (id: number, level: number) => {
    const act = AREA.get(id)?.act ?? DATA.extraAreas[id]?.[2];
    return [areaLabel(id), act && (isEn ? `Act ${act}` : actZh(act)), isEn ? `Lv ${level}` : `怪物等級 ${level}`].filter(Boolean).join(isEn ? ', ' : '・');
  };
  // 收合後按鈕會往上移一大段，把它帶回畫面中間
  const toggle = (k: 'named' | 'areas', btn: HTMLElement) => { setAll({ ...all, [k]: !all[k] }); if (all[k]) requestAnimationFrame(() => btn.scrollIntoView({ block: 'center' })); };
  const more = (k: 'named' | 'areas', n: number) => n > TOP && (
    <button type="button" aria-expanded={all[k]} onClick={(e) => toggle(k, e.currentTarget)} className="min-h-11 px-2 text-sm text-d2-gold hover:underline underline-offset-4 cursor-pointer">
      {all[k] ? t('只看前幾名', 'Show fewer') : t(`看全部 ${n} 筆`, `Show all ${n}`)}
    </button>
  );

  const title = t('掉落地點與機率', 'Drop sources and odds');
  const Sub = inPanel ? 'h5' : 'h3';

  if (never) {
    return (
      <section aria-label={title} className="d2-sec">
        <h2 className="d2-h2">{title}</h2>
        <p className="text-sm text-sanctuary-200">{originOf(t, target)}</p>
      </section>
    );
  }
  return (
    <section aria-label={title} className={inPanel ? 'border-t border-sanctuary-700 pt-3 space-y-3' : 'd2-sec'}>
      {inPanel ? <h4 className="text-sanctuary-400">{title}</h4> : <h2 className="d2-h2">{title}</h2>}
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 text-sm text-sanctuary-400">
        <div className="d2-seg" role="group" aria-label={t('難度', 'Difficulty')}>
          {([0, 1, 2] as Diff[]).map((d) => <button key={d} type="button" aria-pressed={diff === d} onClick={() => setDiff(d)}>{t(['普通', '惡夢', '地獄'][d], ['Normal', 'Nightmare', 'Hell'][d])}</button>)}
        </div>
        <label className="flex items-center gap-2">
          {t('遊戲人數', 'Players')}
          <select value={players} onChange={(e) => setPlayers(+e.target.value)} className="d2-field">{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}</select>
        </label>
        {kind !== 'rune' && (
          <label className="flex items-center gap-2">
            {t('尋寶率', 'Magic Find')}
            <input type="number" inputMode="numeric" min={0} max={2000} step={1} value={mf || ''} placeholder="0" onChange={(e) => setMf(Math.min(2000, Math.max(0, Math.trunc(+e.target.value) || 0)))} className="d2-field w-24" />%
          </label>
        )}
      </div>

      {!named.length && !areas.length ? (
        <p className="text-sm text-sanctuary-200">{t('這個難度不會掉，請換別的難度。', 'Nothing drops this on this difficulty. Try another one.')}</p>
      ) : (
        <div className="grid gap-x-8 gap-y-5 grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] text-sm">
          <div className="min-w-0">
            <Sub className="d2-rule pb-1.5 font-bold text-d2-gold">{t('首領與有名字的精英', 'Bosses and super uniques')}</Sub>
            {!named.length && <p className="px-2 py-2.5 text-sanctuary-300">{t('都不會掉。', 'None drop it.')}</p>}
            <ol>
              {named.slice(0, all.named ? undefined : TOP).map((x) => {
                const n = NAMED.get(x.id)!;
                return (
                  <li key={`${x.id}${x.quest}`} className="flex items-center justify-between gap-3 border-b border-sanctuary-750 px-2 py-2">
                    <span className="min-w-0">
                      <span className="font-bold text-sanctuary-100">{isEn ? n.nameEn : n.name}</span>
                      {x.quest && <span className="d2-tag ml-2 text-d2-set">{t('任務未完成', 'Quest kill')}</span>}
                      <span className="block text-xs text-sanctuary-400">{place(x.area, x.level)}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-sanctuary-100">{odds(x.p)}</span>
                  </li>
                );
              })}
            </ol>
            {more('named', named.length)}
          </div>
          <div className="min-w-0">
            <Sub className="d2-rule pb-1.5 font-bold text-d2-gold">{t('場景裡的隨機怪', 'Random monsters by area')}</Sub>
            {!areas.length && <p className="px-2 py-2.5 text-sanctuary-300">{t('都不會掉。', 'None drop it.')}</p>}
            <ol>
              {areas.slice(0, all.areas ? undefined : TOP).map((x) => (
                <li key={x.area} className="border-b border-sanctuary-750 px-2 py-2">
                  <span className="font-bold text-sanctuary-100">{areaLabel(x.area)}{x.count > 1 && ` ×${x.count}`}</span>
                  {DATA.keyAreas.includes(x.area) && <span className="d2-tag ml-2 text-d2-set">{t('要用鑰匙開門', 'Needs keys')}</span>}
                  <span className="ml-2 text-xs text-sanctuary-400">{isEn ? `Act ${AREA.get(x.area)?.act}, Lv ${x.level}` : `${actZh(AREA.get(x.area)?.act ?? 0)}・${x.level} 級`}</span>
                  <dl className="mt-1 grid grid-cols-3 gap-x-2 text-xs">
                    {([[t('精英', 'Unique'), x.unique], [t('勇士', 'Champion'), x.champion], [t('一般', 'Regular'), x.normal]] as const).map(([label, p]) => (
                      <div key={label}><dt className="text-sanctuary-400">{label}</dt><dd className="whitespace-nowrap tabular-nums text-sanctuary-100">{odds(p)}</dd></div>
                    ))}
                  </dl>
                </li>
              ))}
            </ol>
            {more('areas', areas.length)}
          </div>
        </div>
      )}
      <p className="text-xs leading-relaxed text-sanctuary-400">{t(
        `「1：N」是平均打倒 N 隻會掉一次。依 3.4 版《術士軍臨》的掉落表算出，《毀滅之王》與經典版的機率不同；人數以各自單打、沒有組隊計算；場景取最容易掉的那種怪。${kind === 'rune' ? '尋寶率不影響符文。' : ''}不含恐怖地帶、先驅怪、活動首領、精英的手下、寶箱與任務獎勵。`,
        `"1 in N" means one drop per N kills on average. Computed from the patch 3.4 drop tables for Reign of the Warlock; odds in Lord of Destruction and Classic differ. Assumes the other players are not in your party. Each area uses its best monster type. ${kind === 'rune' ? 'Magic Find does not affect runes. ' : ''}Terror Zones, Heralds, event bosses, unique minions, chests and quest rewards are not included.`,
      )}</p>
    </section>
  );
};
