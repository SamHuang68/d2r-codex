import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { messageText, type LocalizedMessage } from '../../utils/動態訊息';

export const DynamicNotice: React.FC<{ message: LocalizedMessage | null; onDismiss: () => void }> = ({ message, onDismiss }) => {
  const { isEn } = useLanguage();
  if (!message) return null;
  return <div role="alert" className="fixed bottom-20 left-4 right-4 z-50 mx-auto max-w-2xl rounded-lg border border-d2-gold/50 bg-sanctuary-950 p-4 shadow-xl flex items-center gap-3">
    <p className="min-w-0 flex-1 text-sm text-sanctuary-100">{messageText(message, isEn)}</p>
    <button type="button" onClick={onDismiss} className="min-h-11 px-3 text-d2-gold shrink-0">{isEn ? 'Dismiss' : '關閉提示'}</button>
  </div>;
};
