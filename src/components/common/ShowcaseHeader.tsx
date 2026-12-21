import { ChevronDown, ChevronUp } from 'lucide-react';

interface ShowcaseHeaderProps<T extends string> {
  title: string;
  /** 展開後才顯示，收合時只留一列 */
  desc: string;
  tabsLabel: string;
  tabs: { id: T; label: string }[];
  active: T;
  onSelect: (id: T) => void;
  expanded: boolean;
  onToggle: () => void;
  toggleLabel: string;
  panelId: string;
}

/** 頁內展廳的標題列：標題、主題切換、展開收合同一列 */
export function ShowcaseHeader<T extends string>({ title, desc, tabsLabel, tabs, active, onSelect, expanded, onToggle, toggleLabel, panelId }: ShowcaseHeaderProps<T>) {
  return (
    <div className="d2-stone border-y border-sanctuary-600 px-4 py-2 flex flex-wrap items-center gap-x-5 gap-y-2">
      <div className="min-w-0 grow basis-60">
        <h2 className="font-diablo text-lg font-bold leading-snug text-sanctuary-100">{title}</h2>
        {expanded && <p className="text-xs text-sanctuary-400">{desc}</p>}
      </div>
      <div className="flex max-w-full gap-2">
        <div className="d2-seg min-w-0" role="tablist" aria-label={tabsLabel}>
          {tabs.map((tab) => (
            <button key={tab.id} type="button" role="tab" aria-selected={active === tab.id} aria-controls={panelId} onClick={() => onSelect(tab.id)} className="!px-3">
              {tab.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={onToggle} aria-expanded={expanded} aria-controls={panelId} title={toggleLabel} aria-label={toggleLabel} className="shrink-0 w-11 h-[46px] flex items-center justify-center border border-sanctuary-700 text-d2-gold hover:text-amber-200">
          {expanded ? <ChevronUp className="w-5 h-5" aria-hidden="true" /> : <ChevronDown className="w-5 h-5" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
