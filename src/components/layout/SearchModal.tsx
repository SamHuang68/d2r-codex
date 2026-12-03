import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, X, Shield } from 'lucide-react';
import { GameIcon } from '../common/GameIcons';
import { searchOmni, SearchResultItem } from '../../utils/search';
import { searchCodex } from '../../utils/searchCodex';
import { expandLegacyQuery } from '../../utils/termAliases';
import { pathForTab } from '../../utils/routes';
import { isPlainLeftClick } from './navConfig';
import { useLanguage } from '../../context/LanguageContext';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectResult: (targetTab: string, itemId: string, itemTitle?: string, runeNumber?: number) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onSelectResult,
}) => {
  const { t, isEn } = useLanguage();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [scope, setScope] = useState('all');
  const [visibleCount, setVisibleCount] = useState(30);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const scopes = [
    { id: 'all', zh: '全部', en: 'All', types: [] },
    { id: 'gear', zh: '裝備', en: 'Equipment', types: ['unique', 'set'] },
    { id: 'runeword', zh: '符文之語', en: 'Runewords', types: ['runeword'] },
    { id: 'base', zh: '底材', en: 'Bases', types: ['base'] },
    { id: 'skill', zh: '技能', en: 'Skills', types: ['skill'] },
    { id: 'area', zh: '場景', en: 'Areas', types: ['area'] },
    { id: 'other', zh: '其他', en: 'Other', types: [] },
  ];
  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen) { dialog?.showModal(); inputRef.current?.focus(); }
    else { dialog?.close(); setQuery(''); setResults([]); setScope('all'); }
  }, [isOpen]);
  useEffect(() => { setVisibleCount(30); }, [query, scope]);
  const filtered = useMemo(() => {
    const queries = expandLegacyQuery(query).map(q => q.trim().toLowerCase());
    const rank = (r: SearchResultItem) => {
      const names = [r.title, r.titleEn].map(n => n.toLowerCase());
      if (r.badge === "Best Match" || r.badge === "最佳匹配" || names.some(n => queries.includes(n))) return 0;
      if (names.some(n => queries.some(q => n.startsWith(q)))) return 1;
      return 2;
    };
    const types = scopes.find(s => s.id === scope)!.types;
    const primary = scopes.flatMap(s => s.types);
    return results.filter(r => scope === 'all' || (scope === 'other' ? !primary.includes(r.type) : types.includes(r.type)))
      .sort((a, b) => rank(a) - rank(b));
  }, [query, scope, results]);

  useEffect(() => {
    if (!query.trim()) { setResults([]); setLoading(false); setLoadFailed(false); return undefined; }
    setLoading(true); setLoadFailed(false);
    // 查詢字串裡若有舊寫法（站內用字已統一成遊戲字串），也用遊戲寫法搜一次；原查詢的結果在前，附加的結果依 id 去重
    const queries = expandLegacyQuery(query);
    const dedupe = (list: SearchResultItem[]) => { const seen = new Set<string>(); return list.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true))); };
    const hits = dedupe(queries.flatMap((q) => searchOmni(q, isEn, Infinity)));
    setResults(hits);
    // 怪物、詞綴、聖壇、經驗值表的資料較大，輸入之後才載入；結果附加在原本的結果後面。輸入又變了就丟掉舊的結果
    let alive = true;
    Promise.all(queries.map((q) => searchCodex(q, isEn, Infinity)))
      .then((lists) => { const more = dedupe(lists.flat()); if (alive && more.length) setResults(dedupe([...hits, ...more])); })
      .catch(() => { if (alive) setLoadFailed(true); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [query, isEn]);

  const getTypeIcon = (type: SearchResultItem['type']) => {
    switch (type) {
      case 'runeword':
        return <GameIcon name="rune" className="w-4 h-4 text-d2-unique" />;
      case 'unique':
        return <GameIcon name="sword" className="w-4 h-4 text-d2-unique" />;
      case 'set':
        return <Shield className="w-4 h-4 text-d2-set" />;
      case 'rune':
        return <GameIcon name="stone" className="w-4 h-4 text-d2-rune" />;
      case 'cube':
        return <GameIcon name="cube" className="w-4 h-4 text-d2-magic" />;
      case 'area':
        return <GameIcon name="map" className="w-4 h-4 text-d2-fire" />;
      case 'mercenary':
        return <GameIcon name="swords" className="w-4 h-4 text-d2-gold" />;
      case 'valuation':
        return <GameIcon name="gem" className="w-4 h-4 text-d2-magic" />;
      case 'uber':
        return <GameIcon name="skull" className="w-4 h-4 text-d2-fire" />;
      case 'skill':
        return <GameIcon name="tree" className="w-4 h-4 text-d2-gold" />;
      case 'base':
        return <GameIcon name="shield" className="w-4 h-4 text-d2-socket" />;
      case 'quest':
        return <GameIcon name="scroll" className="w-4 h-4 text-d2-gold" />;
      case 'prop':
        return <GameIcon name="flask" className="w-4 h-4 text-d2-magic" />;
      case 'character':
        return <GameIcon name="helm" className="w-4 h-4 text-d2-fire" />;
      case 'monster':
        return <GameIcon name="demon" className="w-4 h-4 text-d2-fire" />;
      case 'affix':
        return <GameIcon name="tag" className="w-4 h-4 text-d2-magic" />;
      case 'shrine':
        return <GameIcon name="altar" className="w-4 h-4 text-d2-gold" />;
      case 'exp':
        return <GameIcon name="levelup" className="w-4 h-4 text-d2-gold" />;
    }
  };

  const getTypeBadgeClass = (type: SearchResultItem['type']) => {
    switch (type) {
      case 'runeword':
      case 'unique':
        return 'bg-d2-unique/10 text-d2-unique border-d2-unique/30';
      case 'set':
        return 'bg-d2-set/10 text-d2-set border-d2-set/30';
      case 'rune':
        return 'bg-d2-rune/10 text-d2-rune border-d2-rune/30';
      case 'cube':
        return 'bg-d2-magic/10 text-d2-magic border-d2-magic/30';
      case 'area':
      case 'uber':
      case 'character':
      case 'monster':
        return 'bg-d2-fire/10 text-d2-fire border-d2-fire/30';
      case 'affix':
        return 'bg-d2-magic/10 text-d2-magic border-d2-magic/30';
      case 'shrine':
      case 'exp':
        return 'bg-d2-gold/10 text-d2-gold border-d2-gold/30';
      case 'mercenary':
        return 'bg-d2-gold/10 text-d2-gold border-d2-gold/30';
      case 'valuation':
      case 'prop':
        return 'bg-d2-magic/10 text-d2-magic border-d2-magic/30';
      case 'skill':
        return 'bg-d2-gold/10 text-d2-gold border-d2-gold/30';
      case 'base':
        return 'bg-d2-socket/10 text-d2-socket border-d2-socket/30';
      case 'quest':
        return 'bg-d2-gold/10 text-d2-gold border-d2-gold/30';
    }
  };

  return (
    <dialog ref={dialogRef} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} aria-label={t("搜尋資料庫", "Search Database")} onCancel={(e) => { e.preventDefault(); onClose(); }} className="search-dialog rounded-xl border-0 p-0 bg-transparent text-sanctuary-100 w-[calc(100%-2rem)] max-w-2xl">
      <div 
        className="w-full max-w-2xl bg-sanctuary-900 border border-sanctuary-700/80 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 pt-3">
          <h1 className="text-base font-bold">{t('搜尋資料庫', 'Search Database')}</h1>
          <button type="button" onClick={onClose} className="min-h-11 px-3 rounded focus-visible:outline" aria-label={t('關閉搜尋', 'Close Search')}>{t('關閉', 'Close')}</button>
        </div>
        {/* Search Input Bar */}
        <div className="relative flex items-center px-4 py-3.5 border-b border-sanctuary-800 bg-sanctuary-950">
          <Search className="w-5 h-5 text-sanctuary-400 mr-3 shrink-0" />
          <input
            ref={inputRef}
            autoFocus
            aria-label={t("搜尋關鍵字", "Search keywords")}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('搜尋符文之語、暗金、套裝、符文、配方、85場景、怪物、詞綴、聖壇、經驗... (支援中英文)', 'Search Runewords, Uniques, Sets, Runes, Recipes, TC85, Monsters, Affixes... (EN / 中文)')}
            className="w-full bg-transparent text-sanctuary-100 placeholder-sanctuary-500 text-base focus:outline-none font-sans"
          />
          {query ? (
            <button
              onClick={() => { setQuery(''); inputRef.current?.focus(); }}
              aria-label={t('清除搜尋', 'Clear Search')}
              className="p-1 text-sanctuary-400 hover:text-sanctuary-200 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block px-2 py-0.5 text-[11px] font-mono text-sanctuary-400 bg-sanctuary-850 rounded border border-sanctuary-700">
              {t('ESC 關閉', 'ESC to Close')}
            </kbd>
          )}
        </div>

        <div className="flex flex-wrap gap-1 px-3 py-2 border-b border-sanctuary-800" role="group" aria-label={t('搜尋類型', 'Search type')}>
          {scopes.map(s => <button key={s.id} type="button" aria-pressed={scope === s.id} onClick={() => setScope(s.id)} className={`px-3 min-h-11 rounded-lg text-sm focus-visible:outline ${scope === s.id ? 'bg-d2-gold text-sanctuary-950' : 'bg-sanctuary-800 text-sanctuary-200'}`}>{isEn ? s.en : s.zh}</button>)}
        </div>
        {loadFailed && <p role="status" className="px-4 py-2 text-amber-300 text-sm">{t('部分資料載入失敗，請重新輸入查詢。下方仍保留已載入結果。', 'Some data could not load. Re-enter your query to retry; available results remain below.')}</p>}
        {/* Results Body */}
        <div className="overflow-y-auto flex-1 divide-y divide-sanctuary-800/60 p-2">
          {query.trim() === '' ? (
            <div className="py-12 text-center text-sanctuary-400 text-sm">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-30 text-sanctuary-400" />
              {t('輸入關鍵字進行秒級速查，例如：', 'Type keywords for instant lookup, e.g.:')}<br />
              <span className="text-d2-unique font-medium">{isEn ? 'Enigma' : '謎團'}</span>{isEn ? ', ' : '、'}
              <span className="text-d2-unique font-medium">{isEn ? 'Infinity' : '無限'}</span>{isEn ? ', ' : '、'}
              <span className="text-d2-set font-medium">{isEn ? 'Tal Rasha' : '塔拉夏'}</span>{isEn ? ', ' : '、'}
              <span className="text-d2-rune font-medium">{isEn ? 'Stone of Jordan' : '喬丹'}</span>{isEn ? ', ' : '、'}
              <span className="text-d2-magic font-medium">{isEn ? 'Sockets' : '打孔'}</span>{isEn ? ', ' : '、'}
              <span className="text-d2-fire font-medium">{isEn ? 'The Pit' : '地穴'}</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sanctuary-400 text-sm">
              {isEn ? (
                <>No game data found matching &ldquo;<span className="text-sanctuary-200 font-semibold">{query}</span>&rdquo;</>
              ) : (
                <>查無與「<span className="text-sanctuary-200 font-semibold">{query}</span>」相符之遊戲資料</>
              )}
            </div>
          ) : (
            filtered.slice(0, visibleCount).map((item) => {
              const mainTitle = isEn && item.titleEn ? item.titleEn : item.title;
              const subTitle = isEn ? undefined : item.titleEn;
              return (
                <a
                  href={pathForTab(item.targetTab, ["items", "runewords"].includes(item.targetTab) ? item.id : undefined)}
                  key={item.id}
                  onClick={(e) => {
                    if (!isPlainLeftClick(e)) return;
                    e.preventDefault();
                    let runeNum: number | undefined;
                    if (item.type === 'rune') {
                      const match = item.id.match(/\d+/);
                      if (match) runeNum = parseInt(match[0], 10);
                    }
                    onSelectResult(item.targetTab, item.id, item.title, runeNum);
                    onClose();
                  }}
                  className="block focus-visible:outline p-3 hover:bg-sanctuary-800/60 rounded-lg cursor-pointer transition-colors duration-150 group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="shrink-0">{getTypeIcon(item.type)}</span>
                      <span className="font-semibold text-sanctuary-100 group-hover:text-d2-unique truncate text-sm">
                        {mainTitle}
                      </span>
                      {subTitle && (
                        <span className="text-xs text-sanctuary-400 font-mono hidden sm:inline truncate">
                          {subTitle}
                        </span>
                      )}
                    </div>
                    <span className={`text-[11px] px-2 py-0.5 rounded border shrink-0 font-medium ${getTypeBadgeClass(item.type)}`}>
                      {item.badge}
                    </span>
                  </div>
                  <div className="text-xs text-sanctuary-400 mt-1 pl-6 truncate font-sans">
                    {item.category} • <span className="text-sanctuary-300">{item.preview}</span>
                  </div>
                </a>
              );
            })
          )}
        </div>

        {filtered.length > visibleCount && <button type="button" onClick={() => setVisibleCount(filtered.length)} className="min-h-11 text-d2-gold border-t border-sanctuary-700">{t(`查看全部 ${filtered.length} 筆結果`, `Show all ${filtered.length} results`)}</button>}
        {/* Footer info */}
        <div className="px-4 py-2 border-t border-sanctuary-800 bg-sanctuary-950 flex items-center justify-between text-xs text-sanctuary-400">
          <span role="status">{loading ? t("正在搜尋…", "Searching…") : t(`顯示 ${Math.min(visibleCount, filtered.length)}／${filtered.length} 筆結果`, `Showing ${Math.min(visibleCount, filtered.length)} of ${filtered.length} results`)}</span>
          <span className="text-[11px]">{t('按「Q」鍵隨時喚出此視窗', 'Press "Q" anytime to search')}</span>
        </div>
      </div>
    </dialog>
  );
};
