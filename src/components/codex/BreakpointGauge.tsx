import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { CLASS_ZH_TO_EN } from '../../engine/slots';

export interface BreakpointItem {
  frames: number;
  requiredValue: number;
}

export interface BreakpointGaugeProps {
  characterClass: string;
  type: 'FCR' | 'FHR' | 'FBR' | 'IAS' | string;
  variant?: string;
  variantEn?: string;
  notes?: string;
  notesEn?: string;
  currentValue: number;
  breakpoints: BreakpointItem[];
  onSetValue: (value: number) => void;
}

export const BreakpointGauge: React.FC<BreakpointGaugeProps> = ({
  characterClass,
  type,
  variant,
  variantEn,
  notes,
  notesEn,
  currentValue,
  breakpoints,
  onSetValue,
}) => {
  const { isEn } = useLanguage();

  const sortedBps = [...breakpoints].sort((a, b) => a.requiredValue - b.requiredValue);
  const maxReq = sortedBps[sortedBps.length - 1].requiredValue;

  let achievedIndex = 0;
  for (let i = 0; i < sortedBps.length; i++) {
    if (currentValue >= sortedBps[i].requiredValue) {
      achievedIndex = i;
    }
  }

  const achieved = sortedBps[achievedIndex];
  const nextBp = achievedIndex < sortedBps.length - 1 ? sortedBps[achievedIndex + 1] : null;
  const isCapped = !nextBp;
  const diff = nextBp ? nextBp.requiredValue - currentValue : 0;

  // 進度百分比計算 (以最頂檔數值為 100%)
  const progressPercent = Math.min(100, Math.max(0, Math.round((currentValue / Math.max(1, maxReq)) * 100)));

  const displayVariant = isEn ? (variantEn || variant) : variant;
  const displayNotes = isEn ? (notesEn || notes) : notes;

  return (
    <div className="d2-sec">
      {/* 檔位標題與即時達成狀態 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h3 className="d2-h2">
            {isEn ? (CLASS_ZH_TO_EN[characterClass] || characterClass) : characterClass} {type}{displayVariant ? ` (${displayVariant})` : ''}
            <span className="ml-3 font-sans text-sm font-normal text-sanctuary-400">
              {sortedBps.length} {isEn ? 'Breakpoints' : '個幀數階層'}
            </span>
          </h3>
          {displayNotes && <p className="text-sm text-sanctuary-300 mt-1">{displayNotes}</p>}
        </div>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 shrink-0 text-sm">
          <span className="text-sanctuary-400">{isEn ? 'Achieved' : '目前達成'}</span>
          <strong className="font-diablo text-3xl font-black leading-none text-d2-gold">{achieved.frames} {isEn ? 'Frames' : '幀'}</strong>
          {isCapped ? (
            <span className="text-d2-set font-bold">{isEn ? 'Max Breakpoint Capped!' : '已達最高檔位'}</span>
          ) : (
            <>
              <span className="text-sanctuary-300">
                {isEn ? `Next (${nextBp.frames} f): ` : `距離下一檔 (${nextBp.frames} 幀) 還差 `}
                <strong className="text-sanctuary-100">+{diff}%</strong>
              </span>
              <button
                type="button"
                onClick={() => onSetValue(nextBp.requiredValue)}
                className="min-h-8 text-d2-gold underline underline-offset-4 decoration-sanctuary-600 hover:decoration-d2-gold cursor-pointer"
                title={isEn ? `Step to ${nextBp.requiredValue}% for ${nextBp.frames} frames` : `一鍵將數值調至 ${nextBp.requiredValue}% 達成 ${nextBp.frames} 幀`}
              >
                {isEn ? `Step to ${nextBp.requiredValue}%` : `一鍵對齊 ${nextBp.requiredValue}%`}
              </button>
            </>
          )}
        </div>
      </div>

      {/* 檔位尺：每格一個門檻，點擊即套用 */}
      <div className="d2-bps">
        {sortedBps.map((bp) => {
          const isCurrent = bp.frames === achieved.frames;
          return (
            <button
              key={bp.requiredValue}
              type="button"
              data-past={currentValue >= bp.requiredValue || undefined}
              aria-pressed={isCurrent}
              onClick={() => onSetValue(bp.requiredValue)}
              title={isEn ? `Set ${type} to ${bp.requiredValue}% (${bp.frames} frames)` : `點擊將 ${type} 數值設為 ${bp.requiredValue}% (${bp.frames} 幀)`}
            >
              <b>{bp.frames}<small> {isEn ? 'f' : '幀'}</small></b>
              <span>{bp.requiredValue}%</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-3 text-sm text-sanctuary-400">
        <div className="h-1 flex-1 bg-sanctuary-800"><div className="h-full bg-d2-gold" style={{ width: `${progressPercent}%` }} /></div>
        <span>{isEn ? 'Current: ' : '目前 '}<strong className="text-sanctuary-100">{currentValue}%</strong> / {maxReq}%</span>
      </div>
    </div>
  );
};
