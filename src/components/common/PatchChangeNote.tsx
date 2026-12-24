import { NON_LADDER_VERSION, VALUE_SET } from '../../data/valueSet';
import React from 'react';
import { Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { type PatchEntry, type PatchChange, S16_SCOPE_NOTES } from '../../data/patchNotes';
import { pathForTab } from '../../utils/routes';
import { isPlainLeftClick } from '../layout/navConfig';

export interface PatchChangeNoteProps {
  entry: PatchEntry;
  className?: string;
  compact?: boolean;
  onOpenPatches?: () => void;
}

const MARK: Record<PatchChange['type'], { sym: string; cls: string; zh: string; en: string }> = {
  add: { sym: '＋', cls: 'text-emerald-400', zh: '新增', en: 'Added' },
  remove: { sym: '－', cls: 'text-rose-400', zh: '移除', en: 'Removed' },
  change: { sym: '◆', cls: 'text-amber-300', zh: '調整', en: 'Changed' },
};

export const PatchChangeNote: React.FC<PatchChangeNoteProps> = ({
  entry,
  className = '',
  compact = false,
  onOpenPatches,
}) => {
  const { t, isEn } = useLanguage();

  return (
    <div
      className={`border-l-2 border-purple-500 py-1 pl-4 text-sm ${className}`}
      aria-label={t('天梯第 16 季調整', 'Ladder Season 16 changes')}
    >
      <p className="mb-2 text-sanctuary-200">{VALUE_SET === 'nonladder'
        ? (isEn ? `You are viewing the old ${NON_LADDER_VERSION} values for Online Non-Ladder. The changes below are not included in them or in build calculations.` : `目前顯示線上非天梯的舊值（${NON_LADDER_VERSION}），下列改動沒有算進本頁數值與配裝計算`)
        : (isEn ? 'Stats on this page and build calculations already use the new values below (old → new).' : '本頁數值與配裝計算已是下列新值（舊值 → 新值）')}</p>
      {/* 標題與適用模式提示列 */}
      <div className="flex flex-col gap-1 ">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 font-diablo text-base font-black text-purple-300">
            <Sparkles className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            <span>{isEn ? 'Ladder Season 16 changes' : '天梯第 16 季調整'}</span>
            <span className="font-sans text-sm font-normal text-purple-200">
              {isEn ? 'Patch 3.4, live' : 'Patch 3.4 已上線'}
            </span>
          </div>

          <span className="max-w-full text-sm text-amber-300">
            {isEn ? S16_SCOPE_NOTES.modeScopeEn : S16_SCOPE_NOTES.modeScopeZh}
          </span>
        </div>

        {/* 嚴格遵循使用者指示之改動範圍說明 */}
        <p className="text-xs text-sanctuary-400 leading-tight">
          {isEn ? S16_SCOPE_NOTES.expansionScopeEn : S16_SCOPE_NOTES.expansionScopeZh}
        </p>
      </div>

      {/* 改動清單 */}
      <ul className={`mt-2.5 space-y-1.5 text-sanctuary-200 font-sans ${compact ? 'text-xs' : 'text-sm'}`}>
        {entry.changes.map((c, i) => (
          <li key={i} className="flex items-start gap-1.5 leading-snug">
            <span className={`shrink-0 w-4 text-center font-bold ${MARK[c.type].cls}`} aria-hidden="true">
              {MARK[c.type].sym}
            </span>
            <span className="text-sanctuary-100">
              <span className="sr-only">{isEn ? MARK[c.type].en : MARK[c.type].zh}：</span>
              {isEn ? c.en : c.zh}
            </span>
          </li>
        ))}
      </ul>

      {entry.scopeZh && (
        <p className="mt-2.5 text-xs text-amber-300 leading-snug">
          {isEn ? entry.scopeEn : entry.scopeZh}{' '}
          {entry.scopeUrl && <a href={entry.scopeUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{t('論壇討論串', 'Forum thread')}</a>}
        </p>
      )}

      {/* 前往版本改動頁的連結 */}
      <div className="mt-2.5">
        <a
          href={pathForTab('patches')}
          onClick={(e) => {
            if (!onOpenPatches || !isPlainLeftClick(e)) return;
            e.preventDefault();
            onOpenPatches();
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d2-gold rounded"
        >
          {isEn ? 'See all patch changes' : '查看全部版本改動'}
        </a>
      </div>
    </div>
  );
};
