import React from 'react';
import dropsJson from '../../data/game/drops.json';
import { AREAS, areaNameEn, type Diff } from '../../data/codex/monsters';
import type { DropData, DropOptions } from '../../engine/drops';
import { useLanguage } from '../../context/LanguageContext';
import { actZh } from '../../utils/actLabel';

/** 掉落資料與共用的顯示方式：單品頁的「掉落地點與機率」與聖杯頁的「下一個刷哪裡」共用 */
export const DROP_DATA = dropsJson as unknown as DropData;
export const NAMED = new Map(DROP_DATA.named.map((n) => [n.id, n]));
export const AREA = new Map(AREAS.map((a) => [a.id, a]));

export function useDropLabels() {
  const { t, isEn } = useLanguage();
  /** 平均幾隻掉一件；不會掉的顯示破折號 */
  const odds = (p: number) => (p ? t('1：', '1 in ') + (1 / p < 10 ? +(1 / p).toFixed(1) : Math.round(1 / p).toLocaleString('en-US')) : '—');
  const areaLabel = (id: number) => {
    const a = AREA.get(id); const [zh, en] = DROP_DATA.extraAreas[id] ?? [];
    return isEn ? (a ? areaNameEn(a) : en) : (a?.name ?? zh ?? (a && areaNameEn(a)));
  };
  const place = (id: number, level: number) => {
    const act = AREA.get(id)?.act ?? DROP_DATA.extraAreas[id]?.[2];
    return [areaLabel(id), act && (isEn ? `Act ${act}` : actZh(act)), isEn ? `Lv ${level}` : `怪物等級 ${level}`].filter(Boolean).join(isEn ? ', ' : '・');
  };
  return { odds, areaLabel, place };
}

/** 難度、遊戲人數與尋寶率；noMf＝尋寶率沒有作用的東西（符文） */
export const DropOptionsBar: React.FC<{ value: DropOptions; onChange: (v: DropOptions) => void; noMf?: boolean }> = ({ value, onChange, noMf }) => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 text-sm text-sanctuary-400">
      <div className="d2-seg" role="group" aria-label={t('難度', 'Difficulty')}>
        {([0, 1, 2] as Diff[]).map((d) => <button key={d} type="button" aria-pressed={value.diff === d} onClick={() => onChange({ ...value, diff: d })}>{t(['普通', '惡夢', '地獄'][d], ['Normal', 'Nightmare', 'Hell'][d])}</button>)}
      </div>
      <label className="flex items-center gap-2">
        {t('遊戲人數', 'Players')}
        <select value={value.players} onChange={(e) => onChange({ ...value, players: +e.target.value })} className="d2-field">{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}</select>
      </label>
      {!noMf && (
        <label className="flex items-center gap-2">
          {t('尋寶率', 'Magic Find')}
          <input type="number" inputMode="numeric" min={0} max={2000} step={1} value={value.mf || ''} placeholder="0" onChange={(e) => onChange({ ...value, mf: Math.min(2000, Math.max(0, Math.trunc(+e.target.value) || 0)) })} className="d2-field w-24" />%
        </label>
      )}
    </div>
  );
};
