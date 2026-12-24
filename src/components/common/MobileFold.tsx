import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/** 手機上把設定或說明收成一行，點開才展開，第一屏先看到主要內容；sm 以上照常攤開。summary 寫目前的設定，不展開也看得到 */
export const MobileFold: React.FC<{ summary: React.ReactNode; children: React.ReactNode }> = ({ summary, children }) => {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm text-sanctuary-300 cursor-pointer sm:hidden">
        <span className="min-w-0">{summary}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-d2-gold transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <div id={id} className={open ? 'contents' : 'hidden sm:contents'}>{children}</div>
    </>
  );
};
