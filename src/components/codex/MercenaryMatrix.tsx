import { localizedMessage, messageText, type LocalizedMessage } from '../../utils/動態訊息';
import React, { useState, useMemo } from 'react';
import {
  MERCENARY_MATRIX_DATA,
  type ClassMercMatrixEntry,
  type MercTierKey,
  type MercTierBuild,
  type MercGearItemRef,
} from '../../data/mercenaryMatrix';
import {
  BUILD_I18N,
  MERC_TYPE_EN,
  AURA_EN,
  GEAR_NOTE_EN,
  BASE_NAME_EN,
} from '../../data/mercenaryMatrixEn';
import { applyMercenaryPresetToSimulator } from '../../utils/mercPresetBridge';
import { useLanguage } from '../../context/LanguageContext';
import { ItemIcon } from '../common/ItemIcon';
import { getMercenaryVisual } from '../../utils/mercenaryImages';
import { Check, Search } from 'lucide-react';
import { ListDetail, ListRow, useWide } from '../common/ListDetail';

export interface MercenaryMatrixProps {
  onNavigateItem?: (itemName: string) => void;
  onNavigateToSimulator?: (tier: MercTierBuild, classCode?: string) => void;
}

const CLASS_BADGES: { code: string; zh: string; en: string }[] = [
  { code: 'all', zh: '全部職業', en: 'All Classes' },
  { code: 'sor', zh: '魔法使', en: 'Sorceress' },
  { code: 'pal', zh: '聖騎士', en: 'Paladin' },
  { code: 'ama', zh: '亞馬遜', en: 'Amazon' },
  { code: 'nec', zh: '死靈法師', en: 'Necromancer' },
  { code: 'bar', zh: '野蠻人', en: 'Barbarian' },
  { code: 'dru', zh: '德魯伊', en: 'Druid' },
  { code: 'ass', zh: '刺客', en: 'Assassin' },
  { code: 'war', zh: '術士', en: 'Warlock' },
];

const TIERS: MercTierKey[] = ['start', 'mf', 'bis'];
const TIER_META: Record<MercTierKey, { label: string; labelEn: string; sub: string; subEn: string }> = {
  start: { label: '全裝成形', labelEn: 'Starter', sub: '造價親民 · 迅速通關', subEn: 'Budget · Quick Progression' },
  mf: { label: '打寶專精', labelEn: 'Magic Find', sub: '極限尋寶 · 穩健生存', subEn: 'Max MF · Solid Survival' },
  bis: { label: '頂規畢業', labelEn: 'Best in Slot', sub: '破免神裝 · 終極輸出', subEn: 'Sunder Piercing · Endgame DPS' },
};

export const MercenaryMatrix: React.FC<MercenaryMatrixProps> = ({
  onNavigateItem,
  onNavigateToSimulator,
}) => {
  const { t, isEn } = useLanguage();
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [tierView, setTierView] = useState<'all' | MercTierKey>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastSuccess, setToastSuccess] = useState(false);
  const [toastMessage, setToastMessage] = useState<LocalizedMessage | null>(null);
  const wide = useWide();
  // null：寬畫面顯示第一筆、窄畫面全部收合
  const [openId, setOpenId] = useState<string | null>(null);

  // 複合搜尋與篩選邏輯
  const filteredData = useMemo(() => {
    return MERCENARY_MATRIX_DATA.filter((entry) => {
      // 1. 職業篩選
      if (selectedClass !== 'all' && entry.classCode !== selectedClass) {
        return false;
      }
      // 2. 關鍵字比對
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();

      const inClass = entry.classZh.toLowerCase().includes(q) || entry.classEn.toLowerCase().includes(q);
      const inBuild = entry.buildName.toLowerCase().includes(q) || entry.role.toLowerCase().includes(q);
      const inProblem = entry.coreProblem.toLowerCase().includes(q) || entry.bestMercSummary.toLowerCase().includes(q);

      // 檢查三種配置中的裝備與光環
      const inTiers = (['start', 'mf', 'bis'] as MercTierKey[]).some((tk) => {
        const t = entry.tiers[tk];
        const inAuras = t.keyAuras.some((a) => a.toLowerCase().includes(q));
        const inItems = [t.weapon, t.weapon2, t.helm, t.armor]
          .filter(Boolean)
          .some(
            (it) =>
              it!.name.toLowerCase().includes(q) ||
              it!.nameEn.toLowerCase().includes(q) ||
              (it!.baseName && it!.baseName.toLowerCase().includes(q)) ||
              (it!.note && it!.note.toLowerCase().includes(q))
          );
        const inMerc = t.mercTypeZh.toLowerCase().includes(q) || t.synergyNote.toLowerCase().includes(q);
        return inAuras || inItems || inMerc;
      });

      return inClass || inBuild || inProblem || inTiers;
    });
  }, [selectedClass, searchQuery]);

  // 一鍵帶入裝備至配裝模擬器
  const handleApplyPreset = (entry: ClassMercMatrixEntry, tier: MercTierBuild) => {
    const res = applyMercenaryPresetToSimulator(tier, entry.classCode);
    setToastSuccess(res.success);
    setCopiedId(res.success ? `${entry.id}-${tier.tier}` : null);
    setToastMessage(localizedMessage(isEn => !isEn ? res.message : res.success ? `Mercenary equipment loaded into the planner: ${TIER_META[tier.tier].labelEn} · ${MERC_TYPE_EN[tier.mercTypeZh] || tier.mercTypeZh}` : 'Unable to save: local storage is blocked or full.'));

    setTimeout(() => {
      setCopiedId(null);
    }, 2500);

    setTimeout(() => {
      setToastMessage(null);
    }, 4000);

    // 觸發切換到模擬器分頁
    if (res.success && onNavigateToSimulator) {
      onNavigateToSimulator(tier, entry.classCode);
    }
  };

  // 渲染單件裝備列
  const renderGearRow = (labelZh: string, labelEn: string, item: MercGearItemRef | undefined) => {
    if (!item) return null;
    const itemName = isEn ? item.nameEn : item.name;
    const itemSub = isEn ? undefined : item.nameEn;
    const base = isEn ? (item.baseName ? (BASE_NAME_EN[item.baseName] ?? item.baseNameEn ?? item.baseName) : item.baseNameEn) : item.baseName;
    const slotKey = labelZh === '武器' || labelZh === '副手武器' ? 'weapon' : labelZh === '頭盔' ? 'head' : 'body';

    return (
      <div className="flex items-start gap-2.5 py-2 border-b border-sanctuary-800 text-sm">
        <ItemIcon name={item.name} nameEn={item.nameEn} baseItem={item.baseName} slot={slotKey} size="sm" showBorder={false} />
        <div className="flex-1 min-w-0">
          <span className="sr-only">{t(labelZh, labelEn)}：</span>
          <button
            type="button"
            onClick={() => onNavigateItem?.(item.name)}
            className="font-bold text-left text-d2-unique hover:underline underline-offset-4 cursor-pointer"
            title={
              isEn
                ? `View ${item.nameEn} details in Codex`
                : `在百科中查看【${item.name}】（${item.nameEn}）詳細數值`
            }
          >
            {itemName} {itemSub && <span className="font-normal text-sanctuary-400">{itemSub}</span>}
          </button>
          {(item.ethereal || base) && (
            <div className="text-sanctuary-400">
              {item.ethereal && (
                <span className="text-cyan-300 mr-1.5" title={t('無形裝備（傭兵不消耗耐久，數值高1.5倍）', 'Ethereal Item (Indestructible on merc & 1.5x stats)')}>
                  {t('無形', 'Eth')}
                </span>
              )}
              {base && <span title={t('推薦搭配底材', 'Recommended Base')}>{base}</span>}
            </div>
          )}
          {item.note && <p className="text-sanctuary-300 leading-snug">{isEn ? (GEAR_NOTE_EN[item.note] || item.note) : item.note}</p>}
        </div>
      </div>
    );
  };

  // 一個梯次一欄
  const renderTier = (entry: ClassMercMatrixEntry, tierKey: MercTierKey) => {
    const tier = entry.tiers[tierKey];
    const meta = TIER_META[tierKey];
    const isCopied = copiedId === `${entry.id}-${tierKey}`;

    return (
      <section key={tierKey} className="flex flex-col min-w-0 px-4 py-4 max-lg:px-0">
        <h3 className="font-diablo text-lg font-black text-sanctuary-100">{t(meta.label, meta.labelEn)}</h3>
        <p className="text-sm text-sanctuary-300 mt-0.5 lg:min-h-[2.75rem]">
          {isEn ? (BUILD_I18N[entry.id]?.tiers[tierKey]?.summaryEn || meta.subEn) : (tier.summary || meta.sub)}
        </p>

        <div className="mt-3 flex items-center gap-2.5 border-y border-sanctuary-700 py-2 text-sm">
          <img
            src={getMercenaryVisual(`act${tier.mercAct === 1 ? '1_rogue' : tier.mercAct === 2 ? '2_desert' : tier.mercAct === 3 ? '3_ironwolf' : '5_barbarian'}`).image}
            alt=""
            className="d2-art w-9 h-9 object-cover object-top shrink-0"
            loading="lazy"
          />
          <span className="font-bold text-sanctuary-100 min-w-0">{isEn ? (MERC_TYPE_EN[tier.mercTypeZh] || tier.mercTypeZh) : tier.mercTypeZh}</span>
          <span className="ml-auto text-sanctuary-400 shrink-0">{t(`第 ${tier.mercAct} 章`, `Act ${tier.mercAct}`)}</span>
        </div>

        {renderGearRow('武器', 'Weapon', tier.weapon)}
        {tier.weapon2 && renderGearRow('副手武器', 'Offhand', tier.weapon2)}
        {renderGearRow('頭盔', 'Helm', tier.helm)}
        {renderGearRow('護甲', 'Armor', tier.armor)}

        <dl className="mt-3 space-y-2 text-sm leading-relaxed">
          <div>
            <dt className="text-sanctuary-400">{t('核心賦予光環', 'Key Granted Auras')}</dt>
            <dd className="text-d2-gold">{tier.keyAuras.map((aura) => (isEn ? AURA_EN[aura] || aura : aura)).join(isEn ? ', ' : '、')}</dd>
          </div>
          <div>
            <dt className="text-sanctuary-400">{t('戰術協同', 'Combat Synergy')}</dt>
            <dd className="text-sanctuary-200">
              {isEn ? (BUILD_I18N[entry.id]?.tiers[tierKey]?.synergyNoteEn || tier.synergyNote) : tier.synergyNote}
            </dd>
          </div>
        </dl>

        <div className="mt-auto pt-4">
          <button type="button" onClick={() => handleApplyPreset(entry, tier)} className="d2-btn w-full">
            {isCopied ? t('已成功帶入模擬器！', 'Loaded into Simulator!') : t('一鍵帶入配裝模擬器', 'Load Into Simulator')}
          </button>
        </div>
      </section>
    );
  };

  const renderEntry = (entry: ClassMercMatrixEntry, heading: boolean) => (
    <div>
      {heading && (
        <h2 className="font-diablo text-2xl font-black text-sanctuary-100">
          {isEn ? (BUILD_I18N[entry.id]?.buildNameEn || entry.buildName) : entry.buildName}
          <span className="ml-3 font-sans text-sm font-normal text-sanctuary-400">{t(entry.classZh, entry.classEn)}・{isEn ? (BUILD_I18N[entry.id]?.roleEn || entry.role) : entry.role}</span>
        </h2>
      )}
      <dl className="grid md:grid-cols-2 gap-x-6 gap-y-2 mt-2 text-sm leading-relaxed">
        <div>
          <dt className="font-bold text-sanctuary-100">{t('流派痛點', 'Core Need')}</dt>
          <dd className="text-sanctuary-300">{isEn ? (BUILD_I18N[entry.id]?.coreProblemEn || entry.coreProblem) : entry.coreProblem}</dd>
        </div>
        <div>
          <dt className="font-bold text-sanctuary-100">{t('推薦傭兵', 'Best Merc')}</dt>
          <dd className="text-sanctuary-300">{isEn ? (BUILD_I18N[entry.id]?.bestMercSummaryEn || entry.bestMercSummary) : entry.bestMercSummary}</dd>
        </div>
      </dl>
      <div className={`mt-4 border-t border-sanctuary-600 ${tierView === 'all' ? 'grid lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-sanctuary-700' : 'max-w-xl'}`}>
        {(tierView === 'all' ? TIERS : [tierView]).map((k) => renderTier(entry, k))}
      </div>
    </div>
  );

  const current = filteredData.find((e) => e.id === openId) ?? (wide ? filteredData[0] : undefined);

  return (
    <div className="space-y-5">
      {/* 提示訊息 Toast */}
      {toastMessage && (
        <div role="status" className="fixed bottom-20 right-4 left-4 sm:left-auto sm:max-w-xl z-50 bg-sanctuary-900 border border-amber-500/60 text-amber-200 px-4 py-3 rounded-xl flex items-center gap-3 animate-fade-in">
          <div className="p-1.5 rounded-full bg-amber-500/20 text-amber-400">
            {toastSuccess ? <Check className="w-4 h-4" /> : <span aria-hidden="true">!</span>}
          </div>
          <div>
            <p className="text-xs font-bold">{messageText(toastMessage, isEn)}</p>
            <p className="text-xs text-sanctuary-400 mt-0.5">
              {toastSuccess ? t('傭兵裝備已就緒，可隨時在「配裝模擬器」查看光環與數值！', 'Mercenary gear loaded! Check auras & stats in Build Planner.') : t('請確認瀏覽器允許儲存網站資料後重試。', 'Allow this site to store browser data, then retry.')}
            </p>
          </div>
        </div>
      )}

      {/* 篩選列 */}
      <div className="d2-bar">
        <div className="flex flex-wrap" role="group" aria-label={t('依主角職業篩選搭配', 'Filter by Hero Class')}>
          {CLASS_BADGES.map((b) => (
            <button key={b.code} type="button" onClick={() => setSelectedClass(b.code)} className="d2-tog" aria-pressed={selectedClass === b.code}>
              {t(b.zh, b.en)}
              <span className="text-sanctuary-400">{b.code === 'all' ? MERCENARY_MATRIX_DATA.length : MERCENARY_MATRIX_DATA.filter((e) => e.classCode === b.code).length}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-sanctuary-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('搜尋流派、武器、光環、傭兵型態…', 'Search builds, weapons (e.g. Insight), auras, merc...')}
            className="d2-field w-full pl-9 pr-9"
          />
          {searchQuery && (
            <button type="button" aria-label={t('清除搜尋', 'Clear search')} onClick={() => setSearchQuery('')} className="absolute right-0 top-0 h-full w-9 text-sm text-sanctuary-300 hover:text-sanctuary-100">✕</button>
          )}
        </div>
        <div className="d2-seg" role="group" aria-label={t('配置梯次', 'Gear tier')}>
          {(['all', ...TIERS] as const).map((k) => (
            <button key={k} type="button" onClick={() => setTierView(k)} aria-pressed={tierView === k}>
              {k === 'all' ? t('完整矩陣對照', 'All Matrix') : t(TIER_META[k].label, TIER_META[k].labelEn)}
            </button>
          ))}
        </div>
        <span className="text-sm text-sanctuary-400 ml-auto">
          {t(`顯示 ${filteredData.length} / ${MERCENARY_MATRIX_DATA.length} 款流派`, `Showing ${filteredData.length} / ${MERCENARY_MATRIX_DATA.length} Builds`)}
        </span>
      </div>

      {filteredData.length === 0 ? (
        <div className="py-10 text-center text-sanctuary-300">
          <p className="text-base font-diablo">{t('找不到符合條件的流派搭配', 'No matching builds found')}</p>
          <p className="text-sm text-sanctuary-400 mt-1">{t('請嘗試更換搜尋關鍵字，或切換至其他職業分類標籤。', 'Try another search term or switch hero classes.')}</p>
        </div>
      ) : (
        <ListDetail wide={wide} menu label={t('傭兵配置', 'Mercenary setup')} detail={current && renderEntry(current, true)}>
          <div className="border-t border-sanctuary-600">
            {filteredData.map((entry) => (
              <ListRow
                key={entry.id}
                open={entry.id === current?.id}
                wide={wide}
                onPick={() => setOpenId(!wide && entry.id === openId ? null : entry.id)}
                detail={() => renderEntry(entry, false)}
              >
                <span className="block text-sm text-sanctuary-400">{t(entry.classZh, entry.classEn)}</span>
                <span className="block font-diablo text-base font-bold leading-snug text-sanctuary-100">{isEn ? (BUILD_I18N[entry.id]?.buildNameEn || entry.buildName) : entry.buildName}</span>
                {!wide && <span className="block text-sm text-sanctuary-300">{isEn ? (BUILD_I18N[entry.id]?.bestMercSummaryEn || entry.bestMercSummary) : entry.bestMercSummary}</span>}
              </ListRow>
            ))}
          </div>
        </ListDetail>
      )}
    </div>
  );
};
