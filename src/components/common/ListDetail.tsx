import React, { useEffect, useState } from 'react';
import { isPlainLeftClick } from '../layout/navConfig';

const WIDE = '(min-width: 1360px)';

/** 畫面夠寬時提示框固定在清單右側；不夠寬時改在點選的那一列下方展開。query 可換成別的寬度條件 */
export const useWide = (query = WIDE): boolean => {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return wide;
};

const STICKY = 'sticky top-[4.5rem] max-h-[calc(100vh-5.5rem)] overflow-y-auto no-scrollbar';

/** 清單在左、提示框在右並跟著捲動；menu 則相反：左側窄選單固定，右側放內容較寬的詳情 */
export const ListDetail: React.FC<{ children: React.ReactNode; detail: React.ReactNode; label: string; wide: boolean; menu?: boolean }> = ({ children, detail, label, wide, menu }) => (
  <div className={wide ? `grid gap-7 items-start ${menu ? 'grid-cols-[19rem_minmax(0,1fr)]' : 'grid-cols-[minmax(0,1fr)_24rem]'}` : undefined}>
    <div className={`min-w-0 ${wide && menu ? STICKY : ''}`}>{children}</div>
    {wide && detail && <aside aria-label={label} className={menu ? 'min-w-0' : STICKY}>{detail}</aside>}
  </div>
);

interface ListRowProps {
  id?: string;
  /** 單品網址（寬畫面用）：一般點擊在右側看詳情，Ctrl／中鍵開新分頁。窄畫面的列只負責展開，單品連結在展開的卡片標題 */
  href?: string;
  open: boolean;
  wide: boolean;
  onPick: () => void;
  /** 寬畫面對已選取的那一列再點一次：進入單品頁 */
  onOpen?: () => void;
  hint?: string;
  className?: string;
  children: React.ReactNode;
  /** 窄畫面展開在列下方的內容 */
  detail?: () => React.ReactNode;
}

/** 清單的一列：分隔線而不是一格一格的卡片，整列可點。列裡若有 .d2-art 物品圖，圖要放在 .d2-inlay 裡（見 index.css） */
export const ListRow: React.FC<ListRowProps> = ({ id, href, open, wide, onPick, onOpen, hint, className = '', children, detail }) => {
  const cls = `w-full text-left border-b border-sanctuary-750 min-h-12 px-2 py-1.5 scroll-mt-40 ${open ? 'd2-picked' : 'hover:bg-sanctuary-850'} ${className}`;
  return (
    <div className={open ? undefined : 'd2-lazy-row'}>
      {href && wide ? (
        <a id={id} href={href} title={hint} aria-expanded={open} className={cls} onClick={(e) => { if (!isPlainLeftClick(e)) return; e.preventDefault(); (open && wide && onOpen ? onOpen : onPick)(); }}>{children}</a>
      ) : (
        <button id={id} type="button" title={hint} aria-expanded={open} className={cls} onClick={onPick}>{children}</button>
      )}
      {open && !wide && detail && <div className="py-2.5">{detail()}</div>}
    </div>
  );
};
