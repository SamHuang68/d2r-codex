import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { GameIcon } from '../common/GameIcons';
import { PageHeader } from '../common/PageHeader';
import { useLanguage } from '../../context/LanguageContext';
import { SHRINES, SHRINE_TYPES, SHRINE_TYPE_ZH, durationSeconds, shrineSummary, shrineSummaryEn, shrineMsgEn, type Shrine, type ShrineType } from '../../data/codex/shrines';
import { getShrineVisual } from '../../utils/shrineImages';

const Fact: React.FC<{ k: string; v: React.ReactNode; title?: string }> = ({ k, v, title }) => (
  <div className="flex items-baseline justify-between gap-3" title={title}>
    <dt className="text-sanctuary-400">{k}</dt>
    <dd className="text-sanctuary-200">{v}</dd>
  </div>
);

const ShrineRow: React.FC<{ s: Shrine }> = ({ s }) => {
  const { isEn, t } = useLanguage();
  const sec = durationSeconds(s);
  const args = [s.arg0, s.arg1].filter((v) => v !== undefined);
  const isHighValue = s.code === 15 || s.code === 18 || s.code === 12 || s.code === 7;
  const msg = isEn ? shrineMsgEn(s) : s.msg;

  return (
    <li className="border-b border-sanctuary-800 px-2 py-3 grid gap-x-8 gap-y-2 items-start lg:grid-cols-[17rem_minmax(0,1fr)_17rem]">
      <div className="flex items-center gap-3 min-w-0">
        <img src={getShrineVisual(s.code).icon} alt="" className="d2-art w-11 h-11 shrink-0 object-contain" loading="lazy" />
        <div className="min-w-0">
          <h2 className="font-diablo text-lg font-bold leading-snug text-sanctuary-100">{isEn && s.nameEn ? s.nameEn : s.name}</h2>
          <div className="text-xs text-sanctuary-400">{!isEn && s.nameEn && <>{s.nameEn}　</>}{t('編號', 'Code')} {s.code}</div>
          <div className="flex flex-wrap gap-x-2.5 text-xs">
            <span className="text-sanctuary-200">{isEn ? s.type : SHRINE_TYPE_ZH[s.type]}</span>
            {isHighValue && <span className="text-d2-gold font-bold">{t('首選必踩', 'High Priority')}</span>}
            {s.unused && <span className="text-d2-fire" title={t('資料表的效果文字標示「Not Used」', 'The game table marks this effect as Not Used')}>{t('資料表標示未使用', 'Unused in Data')}</span>}
          </div>
        </div>
      </div>

      <div className="min-w-0">
        <p className="text-base font-bold text-sanctuary-100">
          {isEn ? shrineSummaryEn(s) : shrineSummary(s)}
          {sec !== undefined && <span className="ml-2 text-d2-gold">{t(`持續 ${sec} 秒`, `${sec}s`)}</span>}
        </p>
        {msg && <p className="text-sm text-sanctuary-300">{isEn ? `Prompt: "${msg}"` : `觸發提示：「${msg}」`}</p>}
        <p className="text-xs text-sanctuary-400">{s.effect}</p>
      </div>

      <dl className="text-xs">
        <Fact k={t('最低場景等級', 'Min Area Level')} v={s.levelMin} title={t('資料表 LevelMin 欄，視為這種聖壇出現的最低場景等級', 'LevelMin: interpreted as the minimum area level for this shrine')} />
        {s.reset !== undefined && <Fact k={t('重置時間', 'Reset Time')} v={t(`${s.reset} 分鐘`, `${s.reset} mins`)} title={t('資料表 reset time in minutes 欄', 'Reset time in minutes from the game table')} />}
        {s.type !== 'Booster' && s.frames !== undefined && <Fact k={t('持續影格（原值）', 'Duration Frames (Raw)')} v={s.frames} title={t('資料表 Duration in frames 欄；這個類型的用途沒有驗證', 'Duration in frames column')} />}
        {args.length > 0 && <Fact k={t('資料表參數', 'Table Parameters')} v={args.join(isEn ? ', ' : '、')} title="Arg0 / Arg1" />}
        <Fact k={t('稀有度欄（原值）', 'Rarity (Raw)')} v={s.rarity} title={t('資料表 rarity 欄；數值與出現機率的關係沒有驗證', 'Rarity column from table')} />
      </dl>
    </li>
  );
};

export const ShrineCompendium: React.FC<{ initialQuery?: string }> = ({ initialQuery }) => {
  const { t, isEn } = useLanguage();
  const [type, setType] = useState<ShrineType | 'all'>('all');
  const [q, setQ] = useState(initialQuery ?? '');

  // 從全域搜尋點進來時帶入聖壇名稱（同一頁再搜一次也要更新）
  useEffect(() => {
    if (initialQuery !== undefined) setQ(initialQuery);
  }, [initialQuery]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return SHRINES.filter(
      (s) =>
        (type === 'all' || s.type === type) &&
        (!term ||
          s.name.toLowerCase().includes(term) ||
          s.nameEn.toLowerCase().includes(term) ||
          shrineSummary(s).toLowerCase().includes(term))
    );
  }, [type, q]);

  const env = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || './';
  const baseUrl = env.endsWith('/') ? env : `${env}/`;
  const imgShrinePillar = `${baseUrl}images/shrines/shrine.gif`;
  const imgWell = `${baseUrl}images/shrines/well.gif`;

  return (
    <div className="d2-page">
      <PageHeader
        icon={<GameIcon name="altar" className="w-8 h-8" />}
        title={t('聖壇圖鑑', 'Shrines Compendium')}
        desc={t(
          '場景裡的聖壇（Shrine）：每種聖壇的效果、增益持續時間、重置時間與出現的最低場景等級。資料來自遊戲資料表。',
          'Effects, buff durations, reset timers, and minimum area levels for all Shrines.'
        )}
      />

      {/* 聖壇與水井的共通規則 */}
      <div className="flex items-center gap-4">
        <span className="hidden sm:flex shrink-0 items-end gap-2">
          <img src={imgShrinePillar} alt={t('聖壇', 'Shrine')} className="d2-art h-14 w-auto object-contain" />
          <img src={imgWell} alt={t('水井', 'Well')} className="d2-art h-14 w-auto object-contain" />
        </span>
        <p className="text-sm text-sanctuary-300 max-w-[60rem]">
          <b className="text-sanctuary-100">{isEn ? 'Buffs overwrite each other: only one is active at a time. ' : '增益會互相覆蓋，同時只有一種有效。'}</b>
          {isEn
                ? 'Pillars and Wells scatter across Sanctuary. Booster shrines confer powerful buffs (up to +50% XP, +2 Skills, +200% DMG), while Gem Shrines randomly upgrade a gem in your inventory (ideal for creating a Perfect Gem directly).'
                : '漫遊於荒野與地牢的石柱與水井。增益類聖壇能賦予強大光環（如 +50% 經驗、+2 全技能、+200% 傷害）；寶石聖壇更會隨機將背包內的一顆寶石升級一階（拓荒直升完美寶石必備神器）。'}
        </p>
      </div>

      <div className="d2-bar">
        <div className="d2-seg" role="group" aria-label={isEn ? 'Shrine type' : '聖壇類型'}>
          {(['all', ...SHRINE_TYPES] as const).map((k) => (
            <button key={k} type="button" onClick={() => setType(k)} aria-pressed={type === k}>{k === 'all' ? (isEn ? 'All' : '全部') : isEn ? k : SHRINE_TYPE_ZH[k]}</button>
          ))}
        </div>
        <div className="relative grow basis-full sm:basis-52 lg:max-w-sm">
          <Search className="w-4 h-4 text-sanctuary-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('搜尋聖壇名稱或效果…', 'Search shrine name or effect...')} aria-label={isEn ? 'Search shrines' : '搜尋聖壇'} className="d2-field w-full pl-9" />
        </div>
        <span className="ml-auto text-sm text-sanctuary-400">{isEn ? `${list.length} / ${SHRINES.length} shrines` : `${list.length} / ${SHRINES.length} 種`}</span>
      </div>

      <ul className="!mt-2" aria-label={isEn ? 'Shrine list' : '聖壇清單'}>
        {list.map((s) => <ShrineRow key={s.code} s={s} />)}
      </ul>
      {list.length === 0 && <div className="text-sm text-sanctuary-400 py-8 text-center">{isEn ? 'No shrines match criteria' : '沒有符合條件的聖壇'}</div>}

      <div className="text-xs text-sanctuary-500 space-y-1">
        <p>
          {isEn
            ? "Data sourced from shrines.txt and shrines.json (3.3.93847). The game runs at 25 fps; buff duration in seconds = frames / 25. Effects, defense, resistance, skill levels, and experience values are extracted directly from game data tables."
            : "資料來自遊戲 shrines.txt 與 shrines.json（3.3.93847）。遊戲每秒 25 影格，增益的持續秒數＝資料表持續影格 ÷ 25。效果說明是依資料表的英文效果與參數整理；防禦、抗性、技能、經驗等數值取自資料表參數，沒有在遊戲內逐項核對。"}
        </p>
        <p>
          {isEn
            ? "Excluded: Exact spawn locations across areas and actual spawn chances (rarity column reflects raw table values)."
            : "未納入：聖壇出現在哪些場景與實際出現機率（資料表的稀有度欄只列原值）。"}
        </p>
      </div>
    </div>
  );
};
