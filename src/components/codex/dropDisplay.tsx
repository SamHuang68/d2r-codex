import React, { useState } from 'react';
import dropsJson from '../../data/game/drops.json';
import { AREAS, areaNameEn, type Diff } from '../../data/codex/monsters';
import type { AreaSource, DropData, DropOptions } from '../../engine/drops';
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
  /** 一起受到威脅的一組場景：不分第幾層，名稱不重複，最多列三個 */
  const zoneLabel = (ids: number[]) => {
    const names = [...new Set(ids.filter((id) => AREA.has(id)).map((id) => areaLabel(id)!.replace(isEn ? / Level \d$/ : /第.層.*$/, '')))];
    const head = names.slice(0, 3).join(t('、', ', '));
    return names.length > 3 ? t(`${head}等 ${names.length} 處`, `${head} and ${names.length - 3} more`) : head;
  };
  /** 幾個場景的怪物等級；不一樣時寫範圍 */
  const levels = (rows: AreaSource[]) => {
    const all = rows.map((x) => x.level); const lo = Math.min(...all); const hi = Math.max(...all);
    const text = lo === hi ? `${lo}` : `${lo}–${hi}`;
    return isEn ? `Lv ${text}` : `${text} 級`;
  };
  return { odds, areaLabel, place, zoneLabel, levels };
}

/** 邪惡威脅區域的說明，接在各頁的註解後面 */
export const terrorNote = (t: (zh: string, en: string) => string, on: boolean) => (on
  ? t('邪惡威脅區域裡，怪物等級是開房者的等級加 2，勇士加 4，精英與首領加 5，上限分別是 96、98、99，而且不會比原本低，所以開房者 94 級以上結果都相同。', 'In a Terror Zone, monster level is the game creator\'s level +2, champions +4, uniques and bosses +5, capped at 96, 98 and 99 and never below normal, so any creator at level 94 or above gives the same odds.')
  : t('邪惡威脅區域要另外勾選，只算地獄難度。', 'Terror Zones are a separate option above, Hell only.'));

/** 開房者等級：打字途中可以暫時清空，離開欄位時補回最後一個有效的數字 */
const TerrorLevel: React.FC<{ tz: number; onChange: (tz: number) => void }> = ({ tz, onChange }) => {
  const { t } = useLanguage();
  const [text, setText] = useState(String(tz));
  return (
    <label className="flex items-center gap-2">
      {t('開房者等級', 'Game creator level')}
      <input type="number" inputMode="numeric" min={1} max={99} step={1} value={text} onChange={(e) => { setText(e.target.value); const n = Math.trunc(+e.target.value); if (n >= 1 && n <= 99) onChange(n); }} onBlur={() => setText(String(tz))} className="d2-field w-20" />
    </label>
  );
};

/** 難度、遊戲人數、尋寶率與邪惡威脅區域（只有地獄）；noMf＝尋寶率沒有作用的東西（符文） */
export const DropOptionsBar: React.FC<{ value: DropOptions; onChange: (v: DropOptions) => void; noMf?: boolean }> = ({ value, onChange, noMf }) => {
  const { t } = useLanguage();
  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 text-sm text-sanctuary-400">
      <div className="d2-seg" role="group" aria-label={t('難度', 'Difficulty')}>
        {([0, 1, 2] as Diff[]).map((d) => <button key={d} type="button" aria-pressed={value.diff === d} onClick={() => onChange({ ...value, diff: d, tz: d === 2 ? value.tz : undefined })}>{t(['普通', '惡夢', '地獄'][d], ['Normal', 'Nightmare', 'Hell'][d])}</button>)}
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
      <label className="d2-check"><input type="checkbox" checked={!!value.tz} onChange={(e) => onChange(e.target.checked ? { ...value, diff: 2, tz: 94 } : { ...value, tz: undefined })} />{t('邪惡威脅區域', 'Terror Zones')}</label>
      {value.tz && <TerrorLevel tz={value.tz} onChange={(tz) => onChange({ ...value, tz })} />}
    </div>
  );
};
