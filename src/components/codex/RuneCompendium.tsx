import React, { lazy, Suspense, useState, useEffect } from 'react';
import { RUNES_DATA, RUNE_BY_NUMBER } from '../../data/runes';
import { RUNEWORDS_DATA } from '../../data/runewords';
import { RUNE_MILESTONE_BADGES, RUNE_SPECIAL_UTILITIES } from '../../data/codex/runeFarming';
import { RuneFarmingGuide } from './RuneFarmingGuide';
import { ItemIcon } from '../common/ItemIcon';
import { PageHeader } from '../common/PageHeader';
import { ListDetail, ListRow, useWide } from '../common/ListDetail';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const DropSources = lazy(() => import('./DropSources').then((m) => ({ default: m.DropSources })));

type Rune = (typeof RUNES_DATA)[number];

/** 四大頂級神符 */
const HR_LIST = [
  { num: 31, nameZh: '喬', nameEn: 'Jah', roleZh: '神符之王・謎團核心', roleEn: 'King of Runes • Enigma Core', descZh: '全遊戲價值第一硬通貨，解鎖全職業傳送術與最後遺願。', descEn: 'Top currency in D2R; unlocks Teleport for all classes and Last Wish.' },
  { num: 30, nameZh: '貝', nameEn: 'Ber', roleZh: '元素破免・壓碎之尊', roleEn: 'Sundering Pillar • Crushing Blow', descZh: '組成「無限」與「謎團」的雙重基石，提供 20% 壓碎與 8% 物理減傷。', descEn: 'Twin cornerstone of Infinity and Enigma; grants 20% Crushing Blow & 8% DR.' },
  { num: 28, nameZh: '羅', nameEn: 'Lo', roleZh: '物理質變・致命極限', roleEn: 'Physical Ascension • Deadly Strike', descZh: '「剛毅」與「悔恨」雙神裝核心，賦予 20% 致命打擊與抗性上限。', descEn: 'Core of Fortitude & Grief; grants 20% Deadly Strike and +5% Max Light Res.' },
  { num: 33, nameZh: '薩德', nameEn: 'Zod', roleZh: '萬劫不滅・永不毀損', roleEn: 'Eternal Indestructible • Rarest Rune', descZh: '聖休亞瑞最稀有的終極神符，賦予無形極品武器裝備永生。', descEn: 'Rarest rune in Sanctuary; grants Indestructible to godly ethereal weapons.' },
];

export interface RuneCompendiumProps {
  targetRuneNumber?: number;
  onNavigateToRuneword?: (runewordName: string) => void;
}

export const RuneCompendium: React.FC<RuneCompendiumProps> = ({
  targetRuneNumber,
  onNavigateToRuneword,
}) => {
  const { t, isEn } = useLanguage();
  const [tierFilter, setTierFilter] = useState<'all' | 'low' | 'mid' | 'high'>('all');
  const [showFarmingGuide, setShowFarmingGuide] = useState<boolean>(true);
  const [farmingTargetRune, setFarmingTargetRune] = useState<number | null>(null);

  const wide = useWide();
  // null：寬畫面先顯示 31# 喬，窄畫面全部收合
  const [openRune, setOpenRune] = useState<number | null>(targetRuneNumber ?? null);

  const handleSelectRune = (num: number) => {
    setTierFilter('all');
    setOpenRune(num);

    setTimeout(() => {
      const el = document.getElementById(`rune-${num}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);
  };

  const openFarmingGuide = () => {
    setShowFarmingGuide(true);
    setTimeout(() => {
      const el = document.getElementById('rune-farming-guide-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const handleFilterFarmingByRune = (num: number) => {
    setFarmingTargetRune(num);
    openFarmingGuide();
  };

  // 若外部指定了目標符文，展開該符文並捲到那一列
  useEffect(() => {
    if (targetRuneNumber) {
      handleSelectRune(targetRuneNumber);
    }
  }, [targetRuneNumber]);

  const TIERS = [
    { id: 'all', label: isEn ? 'All Runes' : '全部符文', sub: '1–33#', test: () => true },
    { id: 'low', label: isEn ? 'Low Runes' : '低階符文', sub: '1–10#', test: (n: number) => n <= 10 },
    { id: 'mid', label: isEn ? 'Mid Runes' : '中階符文', sub: '11–21#', test: (n: number) => n >= 11 && n <= 21 },
    { id: 'high', label: isEn ? 'High Runes' : '高階神符', sub: '22–33#', test: (n: number) => n >= 22 },
  ] as const;
  const effects = (r: Rune): [string, string][] => [
    [isEn ? 'Weapons' : '武器', isEn && r.weaponEffectEn ? r.weaponEffectEn : r.weaponEffect],
    [isEn ? 'Armor/Helm' : '防具/頭', isEn && r.armorHelmEffectEn ? r.armorHelmEffectEn : r.armorHelmEffect],
    [isEn ? 'Shields' : '盾牌', isEn && r.shieldEffectEn ? r.shieldEffectEn : r.shieldEffect],
  ];
  const current = RUNE_BY_NUMBER.get(openRune ?? (wide ? 31 : 0));

  /** 單顆符文的完整資料：產地、方塊用途、升級公式與組成的符文之語 */
  const renderRune = (rune: Rune) => {
    const milestones = RUNE_MILESTONE_BADGES[rune.number] ?? [];
    const utilities = RUNE_SPECIAL_UTILITIES[rune.number] ?? [];
    const relevantRunewords = RUNEWORDS_DATA.filter((rw) => rw.runeNumbers.includes(rune.number));
    return (
      <div className="d2-tip px-5 py-5 text-sm space-y-4">
        <div className="text-center">
          <div className="flex justify-center"><ItemIcon runeNumber={rune.number} name={rune.name} nameEn={rune.nameEn} rarity="rune" size="lg" showBorder={false} /></div>
          <h3 className="font-diablo text-xl font-black text-d2-rune mt-2">{rune.number}# {isEn && rune.nameEn ? rune.nameEn : rune.name}</h3>
          {!isEn && rune.nameEn && <div className="text-sanctuary-400">{rune.nameEn}</div>}
          <div className="text-sanctuary-300 mt-1">
            {isEn ? 'Req Level:' : '需求等級'} <strong className="text-sanctuary-100">{rune.requiredLevel}</strong>
            {rune.number >= 22 && <span className="ml-3 text-d2-unique">{isEn ? 'High Rune' : '大號神符'}</span>}
          </div>
        </div>

        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 border-t border-sanctuary-700 pt-3">
          {effects(rune).map(([label, value]) => (
            <React.Fragment key={label}>
              <dt className="text-sanctuary-400">{label}</dt>
              <dd className="text-d2-magic">{value}</dd>
            </React.Fragment>
          ))}
        </dl>

        {rune.cubeRecipe && (
          <div className="border-t border-sanctuary-700 pt-3">
            <div className="text-sanctuary-400">{isEn ? 'Cube upgrade' : '方塊升級'}</div>
            <div className="font-bold text-sanctuary-100">{isEn && rune.cubeRecipeEn ? rune.cubeRecipeEn : rune.cubeRecipe}</div>
          </div>
        )}

        {milestones.length > 0 && (
          <div className="border-t border-sanctuary-700 pt-3 space-y-1.5">
            <div className="text-sanctuary-400">{isEn ? 'Drop spots' : '固定產地與掉落上限'}</div>
            {milestones.map((m) => (
              <button key={m.badgeZh} type="button" onClick={() => handleFilterFarmingByRune(rune.number)}
                className="block w-full text-left cursor-pointer group" title={t('點擊查看推薦產地：', 'Click to view drop sources: ') + (isEn ? m.detailEn : m.detailZh)}>
                <span className={`font-bold group-hover:underline underline-offset-4 ${m.badgeType === 'guaranteed' ? 'text-d2-set' : 'text-d2-gold'}`}>{isEn ? m.badgeEn : m.badgeZh}</span>
                <span className="block text-sanctuary-300 leading-snug">{isEn ? m.detailEn : m.detailZh}</span>
              </button>
            ))}
          </div>
        )}

        <Suspense fallback={<div className="min-h-[24rem] border-t border-sanctuary-700" role="status"><span className="sr-only">{t('載入中…', 'Loading…')}</span></div>}>
          <DropSources target={{ kind: 'rune', code: `r${String(rune.number).padStart(2, '0')}` }} inPanel />
        </Suspense>

        {utilities.length > 0 && (
          <div className="border-t border-sanctuary-700 pt-3 space-y-1.5">
            <div className="text-sanctuary-400">{isEn ? 'Cube uses' : '方塊用途'}</div>
            {utilities.map((u) => (
              <div key={u.badgeZh}>
                <span className="font-bold text-sanctuary-100">{isEn ? u.badgeEn : u.badgeZh}</span>
                <span className="block text-sanctuary-300 leading-snug">{isEn ? u.descEn : u.descZh}</span>
              </div>
            ))}
          </div>
        )}

        {relevantRunewords.length > 0 && (
          <div className="border-t border-sanctuary-700 pt-3">
            <div className="text-sanctuary-400 mb-1">{isEn ? `Used in Runewords (${relevantRunewords.length})` : `組成之符文之語（${relevantRunewords.length} 組）`}</div>
            <div className="flex flex-wrap gap-x-3.5">
              {relevantRunewords.map((rw) => (
                <button key={rw.id} type="button" onClick={() => onNavigateToRuneword?.(rw.name)}
                  className="min-h-8 text-d2-unique hover:underline underline-offset-4 cursor-pointer"
                  title={isEn ? `Jump to ${rw.nameEn || rw.name} full recipe & properties` : `點擊跳轉至【${rw.name} (${rw.nameEn})】完整組成細節與屬性`}>
                  {isEn && rw.nameEn ? rw.nameEn : rw.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="d2-page">
      <PageHeader
        title={t('33 枚符文全典藏與熱門符文語互聯', 'All 33 Runes Codex & Runewords Directory')}
        desc="From 1# El to 33# Zod: complete socket effects, Horadric Cube upgrade formulas, farming spots & max drop caps, and cross-referenced Runewords."
        right={<button type="button" onClick={openFarmingGuide} className="d2-btn">{t('符文產地與掉落上限', 'Rune Farming & Drop Caps')}</button>}
      />

      {/* 符文牆：點選即展開該符文 */}
      <div className="d2-runewall" role="group" aria-label={t('33 枚符文', '33 runes')}>
        {RUNES_DATA.map((r) => (
          <button
            key={r.number}
            type="button"
            aria-pressed={r.number === current?.number}
            title={isEn ? `${r.number}# ${r.nameEn}` : `${r.number}# ${r.name} (${r.nameEn})`}
            onClick={() => (wide ? setOpenRune(r.number) : handleSelectRune(r.number))}
          >
            <ItemIcon runeNumber={r.number} name={r.name} nameEn={r.nameEn} rarity="rune" size="sm" showBorder={false} />
            <span>{r.number}# {isEn ? r.nameEn : r.name}</span>
          </button>
        ))}
      </div>

      <div className="d2-bar">
        <div className="d2-seg" role="group" aria-label={t('符文階層', 'Rune tier')}>
          {TIERS.map((x) => (
            <button key={x.id} type="button" aria-pressed={tierFilter === x.id} onClick={() => setTierFilter(x.id)}>
              {x.label} <span className="font-normal">{RUNES_DATA.filter((r) => x.test(r.number)).length}</span>
            </button>
          ))}
        </div>
      </div>

      <ListDetail wide={wide} label={t('符文詳情', 'Rune details')} detail={current && renderRune(current)}>
        {TIERS.slice(1).map((grp) => {
          if (tierFilter !== 'all' && tierFilter !== grp.id) return null;
          return (
            <section key={grp.id} id={`rune-tier-${grp.id}`} aria-label={grp.label} className="scroll-mt-20 mb-6">
              <h2 className="d2-h2 d2-rule pb-2">{grp.label} <span className="font-sans text-sm font-normal text-sanctuary-400">{grp.sub}</span></h2>
              {RUNES_DATA.filter((r) => grp.test(r.number)).map((r) => (
                <ListRow
                  key={r.number}
                  id={`rune-${r.number}`}
                  open={r.number === current?.number}
                  wide={wide}
                  onPick={() => setOpenRune(!wide && r.number === openRune ? null : r.number)}
                  className="grid grid-cols-[2.5rem_6.5rem_repeat(3,minmax(0,1fr))_3rem] max-md:grid-cols-[2.5rem_minmax(0,1fr)_3rem] items-center gap-x-3 gap-y-0.5"
                  detail={() => renderRune(r)}
                >
                  <ItemIcon runeNumber={r.number} name={r.name} nameEn={r.nameEn} rarity="rune" size="sm" showBorder={false} />
                  <span className="leading-tight">
                    <span className="block font-diablo text-base font-bold text-d2-rune">{r.number}# {isEn ? r.nameEn : r.name}</span>
                    {!isEn && <span className="text-sm text-sanctuary-400">{r.nameEn}</span>}
                  </span>
                  {effects(r).map(([label, value]) => (
                    <span key={label} className="text-sm text-sanctuary-200 leading-snug max-md:col-span-3 max-md:order-last">
                      <span className="text-sanctuary-400">{label} </span>{value}
                    </span>
                  ))}
                  <span className="text-sm text-sanctuary-300 text-right">Lv {r.requiredLevel}</span>
                </ListRow>
              ))}
            </section>
          );
        })}
      </ListDetail>

      {/* 四大神符 */}
      <div className="d2-sec grid sm:grid-cols-2 lg:grid-cols-4 gap-x-7 gap-y-5">
        {HR_LIST.map((hr) => {
          const rune = RUNE_BY_NUMBER.get(hr.num);
          return (
            <button key={hr.num} type="button" onClick={() => handleSelectRune(hr.num)} className="group flex gap-3 text-left cursor-pointer !mt-0">
              <ItemIcon runeNumber={hr.num} name={rune?.name ?? hr.nameZh} nameEn={rune?.nameEn ?? hr.nameEn} size="md" showBorder={false} />
              <span className="min-w-0">
                <span className="block font-diablo text-lg font-black text-d2-rune group-hover:underline underline-offset-4">{hr.num}# {isEn ? rune?.nameEn ?? hr.nameEn : rune?.name ?? hr.nameZh}</span>
                <span className="block text-sm font-bold text-sanctuary-100">{isEn ? hr.roleEn : hr.roleZh}</span>
                <span className="block text-sm text-sanctuary-300 leading-relaxed">{isEn ? hr.descEn : hr.descZh}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* 符文掉落聖地與固定場景指南（可收合） */}
      <section id="rune-farming-guide-section" className="scroll-mt-20" aria-label={t('符文掉落場景指引', 'Rune Farming Spots Guide')}>
        <button type="button" aria-expanded={showFarmingGuide} onClick={() => setShowFarmingGuide(!showFarmingGuide)} className="d2-btn mb-4">
          {showFarmingGuide ? t('收合符文產地與掉落上限指南', 'Hide Rune Farming & Drop Caps Guide') : t('展開符文產地與掉落上限指南 (女伯爵/熔爐/LK箱/瘸子)', 'Show Rune Farming & Drop Caps Guide (Countess/Forge/LK/Council)')}
          {showFarmingGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showFarmingGuide && <RuneFarmingGuide onSelectRune={handleSelectRune} initialTargetRune={farmingTargetRune} />}
      </section>
    </div>
  );
};
