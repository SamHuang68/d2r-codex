/** 通知保存兩種語系的呈現文字；使用者名稱只作為原文參數帶入。 */
export interface LocalizedMessage { zh: string; en: string }
export const localizedMessage = (render: (isEn: boolean) => string): LocalizedMessage => ({ zh: render(false), en: render(true) });
export const messageText = (message: string | LocalizedMessage, isEn: boolean): string => typeof message === 'string' ? message : message[isEn ? 'en' : 'zh'];
