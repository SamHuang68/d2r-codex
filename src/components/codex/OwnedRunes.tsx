import React from 'react';
import { ChevronDown, Minus } from 'lucide-react';
import { RUNES_DATA } from '../../data/runes';
import { ItemIcon } from '../common/ItemIcon';
import { useLanguage } from '../../context/LanguageContext';
import { ownedTotal, type OwnedRunes as Owned } from '../../utils/ownedRunes';

export type OwnedMode = 'make' | 'one' | 'all';

interface Props {
  open: boolean;
  onToggle: () => void;
  owned: Owned;
  onChange: (next: Owned) => void;
  mode: OwnedMode;
  onMode: (m: OwnedMode) => void;
  /** 目前其他篩選條件下，各檔有幾組 */
  counts: Record<OwnedMode, number>;
}

/** 手上符文反查：點符文牆加一顆，下面列出已有的並可減少，再選「可以做」或「差一顆」 */
export const OwnedRunes: React.FC<Props> = ({ open, onToggle, owned, onChange, mode, onMode, counts }) => {
  const { t, isEn } = useLanguage();
  const add = (n: number, d: number) => {
    const next = { ...owned, [n]: Math.max(0, (owned[n] ?? 0) + d) };
    if (!next[n]) delete next[n];
    onChange(next);
  };
  const total = ownedTotal(owned);
  const has = total > 0;
  const modes: [OwnedMode, string][] = [['make', t('可以做', 'Can make')], ['one', t('差一顆', 'One rune short')], ['all', t('全部', 'All')]];
  return (
    <section aria-label={t('手上符文反查', 'Runewords from your runes')} className="d2-slab">
      <button type="button" aria-expanded={open} aria-controls="owned-runes" onClick={onToggle} className="group flex w-full items-center gap-3 px-4 py-3 text-left">
        <span className="hidden shrink-0 sm:flex" aria-hidden="true">
          {[30, 31, 33].map((n) => <span key={n} className="h-9 w-8"><ItemIcon as="span" runeNumber={n} fit="fill" showBorder={false} className="[&_img]:!p-0" /></span>)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-diablo text-lg font-bold leading-snug text-sanctuary-100 group-hover:text-d2-gold">{t('手上符文反查', 'What can my runes make?')}</span>
          <span className="block text-sm text-sanctuary-300">{has ? t(`已記下 ${total} 顆符文${open ? '' : '，打開看能做哪些、哪些只差一顆'}`, `${total} runes saved${open ? '' : '. Open to see what you can make and what is one rune short'}`) : t('點選你有的符文，列出能做的和只差一顆的符文之語', 'Pick the runes you own to list runewords you can make or are one rune short of')}</span>
        </span>
        <ChevronDown aria-hidden="true" className={`h-5 w-5 shrink-0 text-d2-gold ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div id="owned-runes" className="space-y-3.5 px-4 pb-4">
      <p className="text-sm text-sanctuary-300">{t('點選手上有的符文，同一種有幾顆就點幾次。只記在這個瀏覽器。', 'Click each rune you own, once per copy. Saved in this browser only.')}</p>
      <div className="d2-runewall">
        {RUNES_DATA.map((r) => {
          const n = owned[r.number] ?? 0;
          const label = isEn ? r.nameEn : r.name;
          return (
            <button key={r.number} type="button" data-own={n || undefined} onClick={() => add(r.number, 1)} className="relative"
              aria-label={isEn ? `Add one ${r.nameEn} (have ${n})` : `加一顆${r.name}（${r.nameEn}），目前 ${n} 顆`} title={isEn ? `${r.number}# ${r.nameEn}` : `${r.number}# ${r.name} (${r.nameEn})`}>
              <ItemIcon runeNumber={r.number} name={r.name} nameEn={r.nameEn} rarity="rune" size="sm" showBorder={false} />
              <span>{r.number}# {label}</span>
              {n > 0 && <b className="absolute right-0 top-0 min-w-6 px-1 text-center text-sm leading-6 text-sanctuary-950 bg-d2-gold">{n}</b>}
            </button>
          );
        })}
      </div>
      {has && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {RUNES_DATA.filter((r) => owned[r.number]).map((r) => (
              <button key={r.number} type="button" onClick={() => add(r.number, -1)} aria-label={isEn ? `Remove one ${r.nameEn}` : `減一顆${r.name}`}
                className="inline-flex min-h-9 items-center gap-1.5 border border-sanctuary-700 bg-sanctuary-950 px-2.5 text-sm text-d2-rune hover:border-d2-gold">
                {isEn ? r.nameEn : r.name} ×{owned[r.number]}<Minus aria-hidden="true" className="h-3.5 w-3.5 text-sanctuary-400" />
              </button>
            ))}
            <button type="button" onClick={() => onChange({})} className="min-h-9 px-1 text-sm text-d2-gold underline underline-offset-4 decoration-sanctuary-600 hover:text-amber-200">{t('全部清掉', 'Clear all')}</button>
          </div>
          <div className="d2-seg w-fit" role="group" aria-label={t('顯示哪些符文之語', 'Which runewords to list')}>
            {modes.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={mode === id} onClick={() => onMode(id)}>{label} <span className="font-normal">{counts[id]}</span></button>
            ))}
          </div>
        </>
      )}
      </div>}
    </section>
  );
};
