import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { DOLL_SLOT_ZH, DOLL_SLOT_EN, type DollSlot } from '../simulator/v2/types';
import { GearSummaryLinks } from './GearSummaryLinks';

declare const __GUIDE_PROFILES__: typeof import('../../data/流派摘要').guideProfiles;
const profiles = __GUIDE_PROFILES__;

export function BuildSummary({ name, onSelect, expanded = false }: {
  name: string; onSelect?: (item: string) => void; expanded?: boolean;
}) {
  const { isEn } = useLanguage();
  const lang = isEn ? 'en' : 'zh';
  const { skills, gear, total, level } = profiles[name];
  const slots = isEn ? DOLL_SLOT_EN : DOLL_SLOT_ZH;
  const primary = ['weaponI', 'shieldI', 'head', 'body'];
  const signature = primary.flatMap(slot => gear.filter(g => g.slot === slot).map(g => g[lang]));
  return <div className="space-y-1 text-sm break-words" data-profile={name}>
    <p>{skills.slice(0, 4).map(s => s[lang] + ' ' + s.n).join(' · ')}</p>
    <div className="text-d2-unique"><GearSummaryLinks gearSummary={signature.join(' + ')} onSelect={onSelect} /></div>
    <details key={name} open={expanded}>
      <summary className="cursor-pointer text-d2-gold py-1">
        Lv{level} · {isEn ? `${total} skill points · Gear & skills` : `${total} 點 · 裝備與技能明細`}
      </summary>
      <div className="flex flex-wrap gap-x-3 gap-y-1 py-2">
        {skills.map(s => <span key={s.id} data-skill={s.id}>{s[lang]} <b className="text-d2-gold">{s.n}</b></span>)}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        {gear.map(g => <React.Fragment key={g.slot}>
          <dt className="text-sanctuary-400">{slots[g.slot as DollSlot]}</dt>
          <dd className="text-d2-unique" data-slot={g.slot}>
            <GearSummaryLinks gearSummary={g[lang]} onSelect={onSelect} />
            {g.eth && (isEn ? ' (Ethereal)' : '（無形）')}
          </dd>
        </React.Fragment>)}
      </dl>
    </details>
  </div>;
}
