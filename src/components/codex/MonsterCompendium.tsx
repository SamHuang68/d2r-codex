import React, { useEffect, useMemo, useState } from 'react';
import { Ghost, MapPin, Search } from 'lucide-react';
import { GameIcon } from '../common/GameIcons';
import { PageHeader } from '../common/PageHeader';
import { useLanguage } from '../../context/LanguageContext';
import { MAJOR_BOSS_SPOTLIGHT, type BossSpotlightItem } from '../../utils/monsterImages';
import { BossTactics, hasBossTactics } from './BossTacticsShowcase';
import { MonsterPicture } from './MonsterPicture';
import { ImmunityCells, MatrixHead, ResCell } from './ResMatrix';
import { zhName } from '../../utils/zhName';
import {
  AREAS, DIFF_ZH, ELEMS, ELEM_ZH, KIND_ZH, MONSTERS, areaImmunity, areaLevel, areaNameEn, areasOfMonster, immunitiesOf, isImmune, monsterNameEn, resistOf,
  type Area, type Diff, type ElemKey, type Monster,
} from '../../data/codex/monsters';
import { DIFF_EN, ELEM_EN, ELEM_TONE } from './monsterLabels';

const KIND_EN: Record<string, string> = { demon: 'Demon', undead: 'Undead', insect: 'Insect', beast: 'Beast', human: 'Human', construct: 'Construct', other: 'Other' };
const PAGE = 100;

const DiffButtons: React.FC<{ diff: Diff; onChange: (d: Diff) => void }> = ({ diff, onChange }) => {
  const { isEn } = useLanguage();
  const diffLabels = isEn ? DIFF_EN : DIFF_ZH;
  return (
    <div className="d2-seg shrink-0" role="group" aria-label={isEn ? 'Difficulty' : '難度'}>
      {([0, 1, 2] as Diff[]).map((d) => (
        <button key={d} type="button" onClick={() => onChange(d)} aria-pressed={diff === d}>{diffLabels[d]}</button>
      ))}
    </div>
  );
};

const MonsterRow: React.FC<{ m: Monster; diff: Diff; open: boolean; onToggle: () => void }> = ({ m, diff, open, onToggle }) => {
  const { isEn, t } = useLanguage();
  const imms = immunitiesOf(m, diff);
  const name = isEn ? monsterNameEn(m) : m.name;
  const kindLabel = isEn ? (KIND_EN[m.kind ?? 'other'] || m.kind) : (KIND_ZH[m.kind ?? 'other'] || m.kind);
  const immText = imms.length ? t(`免疫 ${imms.length} 項`, `Immune to ${imms.length}`) : t('無免疫', 'No immunity');

  return (
    <li id={`monster-${m.id}`} className={`scroll-mt-44 border-b border-sanctuary-800 ${open ? 'bg-sanctuary-900' : ''}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="d2-mx w-full text-left hover:bg-sanctuary-850">
        <span className="d2-mx-name">
          <span className="w-11 h-11 shrink-0 overflow-hidden bg-black">
            <MonsterPicture monster={m} alt="" sizes="44px" className="w-full h-full object-cover object-top" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-base font-bold text-sanctuary-100">
              {name}
              {m.boss && <span className="ml-2 text-xs font-normal text-d2-gold">{t('頭目', 'Boss')}</span>}
            </span>
            <span className="block truncate text-xs text-sanctuary-400">
              {kindLabel}　{isEn ? m.id : (monsterNameEn(m) !== m.name ? `${monsterNameEn(m)}　${m.id}` : m.id)}
            </span>
          </span>
        </span>
        <span className="d2-mx-lv" title={t('怪物等級（該難度）', 'Monster Level (this difficulty)')}>
          Lv {m.levels[diff] ?? '—'}
          <span className="lg:hidden block text-xs text-sanctuary-400">{immText}</span>
        </span>
        {ELEMS.map((e) => <ResCell key={e} elem={e} value={resistOf(m, e, diff)} />)}
        <span className="d2-mx-end">{immText}</span>
      </button>

      {open && (
        <div className="px-3 sm:px-4 pt-3 pb-6 grid gap-x-8 gap-y-5 lg:grid-cols-[11rem_minmax(0,1fr)]">
          <div className="w-36 h-36 lg:w-44 lg:h-44 overflow-hidden bg-black">
            <MonsterPicture monster={m} alt={name} sizes="176px" className="w-full h-full object-cover object-top" animated />
          </div>
          <div className="min-w-0 space-y-4">
            <div>
              <h3 className="font-diablo text-xl font-bold text-sanctuary-100">{name}</h3>
              <p className="text-sm text-sanctuary-400">
                {!isEn && monsterNameEn(m) !== m.name && <>{monsterNameEn(m)}　</>}
                {m.boss && <span className="text-d2-gold">{t('首領 / 暗金頭目　', 'Boss / Superunique · ')}</span>}
                {t('種族大類：', 'Category: ')}{kindLabel}
                {m.type && <>　Type: {m.type}</>}　ID: {m.id}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="text-sm w-full min-w-[34rem]">
                <thead>
                  <tr className="text-sanctuary-400 border-b border-sanctuary-700">
                    <th className="text-left font-normal py-1.5 pr-2">{t('難度', 'Difficulty')}</th>
                    <th className="font-normal">{t('等級', 'Level')}</th>
                    {ELEMS.map((e) => <th key={e} className="font-normal">{isEn ? ELEM_EN[e] : ELEM_ZH[e]}</th>)}
                    <th className="font-normal" title={t('生命／法力偷取對這隻怪的效果', 'Life/Mana leech effectiveness against this monster')}>{isEn ? 'Drain' : '吸取'}</th>
                  </tr>
                </thead>
                <tbody>
                  {([0, 1, 2] as Diff[]).map((d) => (
                    <tr key={d} className={`border-b border-sanctuary-800 ${d === diff ? 'text-sanctuary-100 font-bold' : 'text-sanctuary-300'}`}>
                      <td className="py-1.5 pr-2">{isEn ? DIFF_EN[d] : DIFF_ZH[d]}</td>
                      <td className="text-center">{m.levels[d] ?? '—'}</td>
                      {ELEMS.map((e) => { const v = resistOf(m, e, d); return <td key={e} className={`text-center ${isImmune(v) ? 'text-d2-fire font-bold' : v < 0 ? 'text-emerald-300' : ''}`}>{isImmune(v) ? `${t('免疫', 'Immune')} ${v}` : v}</td>; })}
                      <td className="text-center">{m.drain[d] == null ? '—' : `${m.drain[d]}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-sanctuary-400">{isEn ? 'Resist ≥100 is Immune; negative is weakness; blank table cell is 0; blank Drain is "—".' : '抗性 ≥100 為免疫、負值為弱點；資料表沒填的抗性格視為 0；吸取沒填顯示「—」（沒有可核對的預設值）。'}</p>
            <div>
              <div className="text-sm text-sanctuary-400 mb-1.5">{t('出現的場景（遊戲資料的一般怪物清單，不含頭目的固定出沒點）：', 'Spawn Areas (regular monster list from game data; excludes fixed boss locations):')}</div>
              {areasOfMonster(m.id).length === 0 ? <span className="text-sm text-sanctuary-300">{t('沒有出現在一般場景的怪物清單（例如頭目、事件怪物、召喚物）', 'Does not spawn as regular area monsters (e.g. bosses, event spawns, summons)')}</span> : (
                <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-sanctuary-200">
                  {areasOfMonster(m.id).map(({ area, diffs }) => (
                    <li key={area.id}>
                      {isEn ? (areaNameEn(area) || area.name) : (area.name ?? areaNameEn(area))}
                      <span className="text-xs text-sanctuary-400"> {diffs.map((d) => isEn ? DIFF_EN[d] : DIFF_ZH[d]).join(' / ')}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </li>
  );
};

/** 矩陣說明：三種格子樣式各代表什麼 */
const MatrixKey: React.FC = () => {
  const { t } = useLanguage();
  return (
    <p className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-sanctuary-400">
      <span className="inline-flex items-center gap-2"><span className="d2-res !w-9 !p-0" data-e="fire" data-l="im" aria-hidden="true">100</span>{t('免疫', 'Immune')}</span>
      <span className="inline-flex items-center gap-2"><span className="d2-res !w-9 !p-0" data-e="fire" data-l="hi" aria-hidden="true">75</span>{t('高抗（50 以上）', 'High (50+)')}</span>
      <span className="inline-flex items-center gap-2"><span className="d2-res !w-9 !p-0" data-e="fire" data-l="wk" aria-hidden="true">-50</span>{t('弱點（負值）', 'Weakness (negative)')}</span>
    </p>
  );
};

const MonstersTab: React.FC<{ initialQuery?: string }> = ({ initialQuery }) => {
  const { isEn, t } = useLanguage();
  const [diff, setDiff] = useState<Diff>(2);
  const [q, setQ] = useState(initialQuery ?? '');
  // 從全域搜尋點進來時帶入怪物名稱（同一頁再搜一次也要更新）
  useEffect(() => { if (initialQuery !== undefined) setQ(initialQuery); }, [initialQuery]);
  const [kind, setKind] = useState<string>('all');
  const [immune, setImmune] = useState<ElemKey[]>([]);
  const [sort, setSort] = useState<'name' | 'level' | 'immunity'>('name');
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const rows = MONSTERS.filter((m) => {
      if (kind === 'boss' ? !m.boss : kind !== 'all' && (m.kind ?? 'other') !== kind) return false;
      if (t && !(m.name.toLowerCase().includes(t) || m.nameEn.toLowerCase().includes(t) || monsterNameEn(m).toLowerCase().includes(t) || m.id.toLowerCase().includes(t))) return false;
      if (immune.length && !immune.some((e) => isImmune(resistOf(m, e, diff)))) return false;
      return true;
    });
    const cmpName = (a: Monster, b: Monster) => a.name.localeCompare(b.name, 'zh-Hant') || (a.levels[diff] ?? 0) - (b.levels[diff] ?? 0);
    if (sort === 'level') rows.sort((a, b) => (b.levels[diff] ?? 0) - (a.levels[diff] ?? 0) || cmpName(a, b));
    else if (sort === 'immunity') rows.sort((a, b) => immunitiesOf(b, diff).length - immunitiesOf(a, diff).length || cmpName(a, b));
    else rows.sort(cmpName);
    return rows;
  }, [q, kind, immune, sort, diff]);

  const toggleImmune = (e: ElemKey) => { setImmune((cur) => (cur.includes(e) ? cur.filter((x) => x !== e) : [...cur, e])); setLimit(PAGE); };

  const [bossId, setBossId] = useState<string | null>(null);

  /** 篩到該魔王並展開牠的檔案 */
  const showBoss = (boss: BossSpotlightItem) => {
    setImmune([]);
    setKind('boss');
    setQ(isEn ? boss.nameEn : boss.name);
    setOpen(boss.id);
  };

  const toggleBoss = (boss: BossSpotlightItem) => {
    if (bossId === boss.id) {
      setBossId(null);
      setOpen(null);
      setKind('all');
      setQ('');
      return;
    }
    setBossId(boss.id);
    showBoss(boss);
  };

  const inspectBoss = (id: string) => {
    const boss = MAJOR_BOSS_SPOTLIGHT.find((b) => b.id === id);
    if (!boss) return;
    showBoss(boss);
    setTimeout(() => document.getElementById(`monster-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
  };

  return (
    <>
      <div>
        <div className="d2-boss" role="group" aria-label={t('章節魔王：點選看弱點與對策', 'Act bosses: select for weaknesses and counters')}>
          {MAJOR_BOSS_SPOTLIGHT.map((boss) => (
            <button key={boss.id} type="button" data-boss={boss.id} onClick={() => toggleBoss(boss)} aria-pressed={bossId === boss.id}>
              <MonsterPicture monster={{ id: boss.id, boss: true, kind: 'demon' }} alt="" sizes="(min-width: 1024px) 220px, 150px" eager />
              <b>
                {isEn ? boss.nameEn : boss.name}
                <small>{isEn ? boss.titleEn : zhName(boss.title)}</small>
              </b>
            </button>
          ))}
        </div>
        {bossId && hasBossTactics(bossId) && <BossTactics bossId={bossId} onInspect={inspectBoss} />}
      </div>

      <div className="d2-bar d2-bar-stick">
        <DiffButtons diff={diff} onChange={setDiff} />
        <label className="relative grow basis-full sm:basis-52 lg:max-w-xs">
          <Search className="w-4 h-4 text-sanctuary-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} placeholder={t('搜尋怪物名稱、英文名或代碼…', 'Search monster by name, English name, or ID...')} aria-label={t('搜尋怪物', 'Search monsters')} className="d2-field w-full pl-9" />
        </label>
        <select value={kind} onChange={(e) => { setKind(e.target.value); setLimit(PAGE); }} aria-label={t('分類', 'Category')} className="d2-field grow sm:grow-0">
          <option value="all">{t('全部分類', 'All Categories')}</option>
          <option value="boss">{t('頭目', 'Bosses & Superuniques')}</option>
          {(Object.keys(KIND_ZH) as (keyof typeof KIND_ZH)[]).map((k) => <option key={k} value={k}>{isEn ? (KIND_EN[k] || k) : KIND_ZH[k]}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label={t('排序', 'Sort')} className="d2-field grow sm:grow-0">
          <option value="name">{t('依名稱', 'Sort by Name')}</option>
          <option value="level">{t('依等級（高到低）', 'Sort by Level (High to Low)')}</option>
          <option value="immunity">{t('依免疫項數', 'Sort by Immunities')}</option>
        </select>
        <div className="flex max-w-full items-center gap-2.5">
          <span className="shrink-0 text-sm text-sanctuary-400">{t('免疫任一', 'Immune to any')}</span>
          <div className="d2-seg min-w-0" role="group" aria-label={t('免疫（任一）', 'Immunity (any)')}>
            {ELEMS.map((e) => <button key={e} type="button" onClick={() => toggleImmune(e)} aria-pressed={immune.includes(e)} className="!px-3">{isEn ? ELEM_EN[e] : ELEM_ZH[e]}</button>)}
          </div>
          {immune.length > 0 && <button type="button" onClick={() => setImmune([])} className="shrink-0 min-h-11 text-sm text-d2-gold underline">{t('清除', 'Clear')}</button>}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5">
        <MatrixKey />
        <span className="text-sm text-sanctuary-400">{isEn ? `${list.length} / ${MONSTERS.length} monsters (${DIFF_EN[diff]})` : `${list.length} / ${MONSTERS.length} 隻（${DIFF_ZH[diff]}）`}</span>
      </div>

      <div className="!mt-2">
        <MatrixHead first={t('怪物', 'Monster')} last={t('免疫', 'Immunity')} underBar />
        <ul aria-label={t('怪物清單', 'Monster list')}>
          {list.slice(0, limit).map((m) => <MonsterRow key={m.id} m={m} diff={diff} open={open === m.id} onToggle={() => setOpen(open === m.id ? null : m.id)} />)}
        </ul>
        {list.length === 0 && <div className="text-sm text-sanctuary-400 py-8 text-center">{t('沒有符合條件的怪物', 'No monsters match the criteria')}</div>}
        {list.length > limit && <button type="button" onClick={() => setLimit(limit + PAGE)} className="d2-btn w-full mt-4">{isEn ? `Show more (${list.length - limit} remaining)` : `顯示更多（還有 ${list.length - limit} 隻）`}</button>}
      </div>
    </>
  );
};

const AreaRow: React.FC<{ area: Area; diff: Diff }> = ({ area, diff }) => {
  const { isEn, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const info = useMemo(() => areaImmunity(area, diff), [area, diff]);
  const total = info.monsters.length;
  return (
    <li className={`border-b border-sanctuary-800 ${open ? 'bg-sanctuary-900' : ''}`}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} title={open ? t('收合怪物清單', 'Collapse monster list') : t(`看 ${total} 種怪物`, `View ${total} monsters`)} className="d2-mx w-full text-left hover:bg-sanctuary-850">
        <span className="d2-mx-name">
          <span className="min-w-0">
            <span className="block truncate text-base font-bold text-sanctuary-100">{isEn ? areaNameEn(area) : (area.name ?? areaNameEn(area))}</span>
            <span className="block truncate text-xs text-sanctuary-400">{isEn ? `Act ${area.act}` : `第 ${area.act} 章　${areaNameEn(area)}`}</span>
          </span>
        </span>
        <span className="d2-mx-lv" title={t('怪物等級（該難度）', 'Monster level at this difficulty')}>
          Lv {areaLevel(area, diff) ?? '—'}
          <span className="lg:hidden block text-xs text-sanctuary-400">{t(`${total} 種怪物`, `${total} monsters`)}</span>
        </span>
        <ImmunityCells area={area} diff={diff} />
        <span className="d2-mx-end">{t(`${total} 種怪物`, `${total} monsters`)}</span>
      </button>
      {open && (
        <ul className="px-3 pb-4 grid gap-x-8 text-sm sm:grid-cols-2 xl:grid-cols-3">
          {info.monsters.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5 border-b border-sanctuary-800">
              <MonsterPicture monster={m} alt="" sizes="28px" className="w-7 h-7 object-cover object-top shrink-0" />
              <span className="text-sanctuary-100">{isEn ? monsterNameEn(m) : m.name}</span>
              <span className="text-sanctuary-400 text-xs">Lv {m.levels[diff] ?? '—'}</span>
              <span className="flex flex-wrap gap-1 ml-auto">
                {immunitiesOf(m, diff).map((e) => <span key={e} className={`text-xs px-1.5 border ${ELEM_TONE[e]}`}>{isEn ? `${ELEM_EN[e]} Imm.` : `${ELEM_ZH[e]}免疫`}</span>)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
};

const AreasTab: React.FC = () => {
  const { isEn, t } = useLanguage();
  const [diff, setDiff] = useState<Diff>(2);
  const [act, setAct] = useState<number | 'all'>('all');
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return AREAS.filter((a) => (act === 'all' || a.act === act) && a.mon[diff].length > 0 && (!t || (a.name ?? '').toLowerCase().includes(t) || a.nameEn.toLowerCase().includes(t) || areaNameEn(a).toLowerCase().includes(t)));
  }, [diff, act, q]);
  return (
    <>
      <div className="d2-bar d2-bar-stick">
        <DiffButtons diff={diff} onChange={setDiff} />
        <div className="d2-seg min-w-0" role="group" aria-label={t('章節', 'Act')}>
          {(['all', 1, 2, 3, 4, 5] as const).map((a) => (
            <button key={a} type="button" onClick={() => setAct(a)} aria-pressed={act === a}>{a === 'all' ? t('全部章節', 'All Acts') : t(`第 ${a} 章`, `Act ${a}`)}</button>
          ))}
        </div>
        <label className="relative grow basis-full sm:basis-52 lg:max-w-xs">
          <Search className="w-4 h-4 text-sanctuary-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('搜尋場景名稱…', 'Search area name...')} aria-label={t('搜尋場景', 'Search areas')} className="d2-field w-full pl-9" />
        </label>
        <span className="ml-auto text-sm text-sanctuary-400">{isEn ? `${list.length} Areas (${DIFF_EN[diff]})` : `${list.length} 個場景（${DIFF_ZH[diff]}）`}</span>
      </div>
      <p className="text-sm text-sanctuary-400 max-w-[60rem]">{t('「無」表示這個場景（該難度）出現的一般怪物裡沒有任何一種免疫該元素；數字表示幾種裡有幾種免疫。不含精英與獨特詞綴帶來的額外免疫（例如火焰附魔）。', '"None" means no regular monster here is immune to that element; numbers show how many are. Excludes champion/unique modifiers.')}</p>
      <div className="!mt-2">
        <MatrixHead first={t('場景', 'Area')} last={t('怪物', 'Monsters')} underBar />
        <ul aria-label={t('場景清單', 'Area list')}>
          {list.map((a) => <AreaRow key={a.id} area={a} diff={diff} />)}
        </ul>
      </div>
    </>
  );
};

export const MonsterCompendium: React.FC<{ initialQuery?: string }> = ({ initialQuery }) => {
  const { t, isEn } = useLanguage();
  const [tab, setTab] = useState<'monsters' | 'areas'>('monsters');
  return (
    <div className="d2-page">
      <PageHeader
        icon={<GameIcon name="demon" className="w-8 h-8" />}
        title={t('怪物圖鑑', 'Monster Bestiary')}
        desc={t('遊戲資料表（monstats、levels）裡每種怪物在三個難度的等級與六種抗性，以及每個場景出現哪些怪物、有哪些元素免疫。規劃配裝與選場景時，用它查「這個場景能不能用我的元素」。', 'Game data tables detailing monster levels, 6 resistance types across 3 difficulties, and area monster spawns.')}
        right={
          <div className="d2-seg shrink-0" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'monsters'} onClick={() => setTab('monsters')}>
              <Ghost className="w-4 h-4" />{isEn ? 'Monsters' : '怪物'}
            </button>
            <button type="button" role="tab" aria-selected={tab === 'areas'} onClick={() => setTab('areas')}>
              <MapPin className="w-4 h-4" />{isEn ? 'Area Immunities' : '場景免疫'}
            </button>
          </div>
        }
      />
      {tab === 'monsters' ? <MonstersTab initialQuery={initialQuery} /> : <AreasTab />}
      <div className="text-xs text-sanctuary-400">{isEn ? 'Data from monstats.txt & levels.txt (3.3.93847). Resist ≥100 is immune; for sunder mechanics, see target resistance in the Simulator.' : '資料來自遊戲 monstats.txt 與 levels.txt（3.3.93847）。抗性 ≥100 為免疫；破免（例如裝備的「怪物免疫被穿透」）請看模擬器的目標抗性。'}</div>
    </div>
  );
};
