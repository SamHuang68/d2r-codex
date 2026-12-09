import React from 'react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  hint?: string;
  /** 下一步動作（例如「清除篩選」按鈕） */
  action?: React.ReactNode;
  className?: string;
}

/** 空狀態：說明為什麼是空的，並提供下一步（搜尋無結果、清單為空時共用） */
export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, hint, action, className = '' }) => (
  <div
    role="status"
    className={`d2-fade-in flex flex-col items-center text-center gap-2 rounded-xl border border-dashed border-sanctuary-700 bg-sanctuary-900/30 px-4 py-10 ${className}`}
  >
    {icon && <div className="text-sanctuary-400 [&_svg]:w-8 [&_svg]:h-8" aria-hidden="true">{icon}</div>}
    <p className="font-diablo font-bold text-sanctuary-200">{title}</p>
    {hint && <p className="text-sm text-sanctuary-400 max-w-md leading-relaxed">{hint}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);
