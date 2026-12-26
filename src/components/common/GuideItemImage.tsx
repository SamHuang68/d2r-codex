import type { ComponentProps } from 'react';
import { useItemArt } from './useItemArt';

type Props = Omit<ComponentProps<'img'>, 'src' | 'onError'> & {
  src: string;
  /** 呼叫端自帶完整樣式（例如空裝備欄的剪影），只換圖、不加去黑底樣式 */
  plain?: boolean;
};

export function GuideItemImage({src: original, className = '', plain = false, ...props}: Props) {
  const {src, upgraded, fallback} = useItemArt(original);
  const item = original.includes('images/items/');
  const art = className.replace(/\bd2-art\b/g, '').trim();
  const style = plain ? className : upgraded || (item && original.endsWith('.webp')) ? art :
    item && original.endsWith('.gif') ? art + ' d2-art item-ink' : className;
  return <img loading="lazy" {...props} src={src} className={style} onError={upgraded ? fallback : undefined} />;
}
