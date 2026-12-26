import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { CHARACTER_CLASSES_DATA } from '../../data/classes';
import { CLASS_TRANSLATIONS } from '../../data/classTranslations';
import { BuildSummary } from '../common/流派摘要';
import { GearSummaryLinks } from '../common/GearSummaryLinks';
import { zhName } from '../../utils/zhName';

interface ClassShowcaseProps {
  classId: string;
  onCheckBreakpoints: (className: string) => void;
  onExploreSkills?: (className: string) => void;
  onExploreBuilds?: (className: string, build: string) => void;
  onNavigateItem?: (itemName: string) => void;
}

/** 主視覺下方的職業帶：成長倍率、三系技能、終局流派。內容跟著營火選角切換 */
export const ClassShowcase: React.FC<ClassShowcaseProps> = ({
  classId,
  onCheckBreakpoints,
  onExploreSkills,
  onExploreBuilds,
  onNavigateItem,
}) => {
  const { t, isEn } = useLanguage();
  const cls = CHARACTER_CLASSES_DATA.find((c) => c.id === classId) || CHARACTER_CLASSES_DATA[0];
  const tr = isEn ? CLASS_TRANSLATIONS[cls.id] : undefined;
  const name = isEn ? cls.nameEn : cls.name;
  const gains = [
    { label: t('每點活力', 'Per Vitality'), value: `+${cls.statGains.lifePerVit} ${t('生命', 'Life')}`, tone: 'text-[#ff7d55]' },
    { label: t('每點精力', 'Per Energy'), value: `+${cls.statGains.manaPerEne} ${t('法力', 'Mana')}`, tone: 'text-d2-magic' },
    { label: t('每點活力', 'Per Vitality'), value: `+${cls.statGains.staminaPerVit} ${t('體力', 'Stamina')}`, tone: 'text-sanctuary-100' },
  ];

  return (
    <section aria-live="polite" className="d2-stone border-y border-sanctuary-600 py-7 px-[clamp(1rem,3vw,2.5rem)] grid gap-x-10 gap-y-7 md:grid-cols-2 xl:grid-cols-[4fr_3.4fr_5fr]">
      <div>
        <h2 className="font-diablo text-[2rem] font-bold leading-tight text-amber-200">{name}</h2>
        <p className="text-d2-gold">
          {tr ? tr.title : cls.title}
          {cls.isDLC && <span className="text-d2-fire ml-3">{t('DLC 新職業', 'New DLC class')}</span>}
        </p>
        <p className="mt-2.5 text-sm text-sanctuary-200">{tr ? tr.description : cls.description}</p>
        <dl className="mt-3.5 flex flex-wrap gap-x-7 gap-y-2">
          {gains.map((g, i) => (
            <div key={i}>
              <dt className="text-xs text-sanctuary-400">{g.label}</dt>
              <dd className={`text-xl font-bold ${g.tone}`}>{g.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap gap-2.5">
          {onExploreSkills && (
            <button type="button" onClick={() => onExploreSkills(cls.name)} className="d2-btn d2-btn-ember">
              {t('開啟技能樹', 'Open skill trees')}
            </button>
          )}
          <button type="button" onClick={() => onCheckBreakpoints(cls.name)} className="d2-btn">
            {t('施法與恢復斷點', 'Breakpoints (FCR/FHR/FBR)')}
          </button>
        </div>
      </div>

      <div>
        <h3 className="font-diablo text-lg font-bold text-d2-gold mb-2">{t('技能系別', 'Skill trees')}</h3>
        <ul className="space-y-3">
          {cls.skillTrees.map((tree, i) => {
            const treeTr = tr?.skillTrees[i];
            return (
              <li key={i} className="text-sm">
                <div className="font-bold">{treeTr ? treeTr.name : zhName(tree.name)}</div>
                <div className="text-xs text-sanctuary-400">{treeTr ? treeTr.description : tree.description}</div>
                <div className="text-xs text-sanctuary-200">{treeTr ? treeTr.keySkills.slice(0, 2).join(', ') : tree.keySkills.slice(0, 2).join('、')}</div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="md:col-span-2 xl:col-span-1">
        <h3 className="font-diablo text-lg font-bold text-d2-gold mb-2">{t('終局流派', 'Endgame builds')}</h3>
        <ul className="divide-y divide-sanctuary-750">
          {cls.popularBuilds.map((build, i) => {
            const buildTr = tr?.popularBuilds[i];
            return (
              <li key={i} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] gap-x-3 items-center py-2.5 first:pt-0">
                <span title={t('流派評級', 'Build tier')} className={`font-brand text-2xl font-bold ${build.tier === 'S' ? 'text-d2-fire' : 'text-sanctuary-400'}`}>{build.tier}</span>
                <div className="min-w-0 text-sm">
                  <div className="font-bold">{buildTr ? buildTr.name : zhName(build.name)}</div>
                  <BuildSummary name={build.name} onSelect={onNavigateItem} />
                  <details className="text-xs text-sanctuary-400">
                    <summary className="cursor-pointer">{t('其他選裝參考（不套用）', 'Other gear options (not applied)')}</summary>
                    <GearSummaryLinks gearSummary={buildTr ? buildTr.gearSummary : build.gearSummary} onSelect={onNavigateItem} />
                  </details>
                </div>
                {onExploreBuilds && (
                  <button type="button" onClick={() => onExploreBuilds(cls.name, build.name)} className="d2-btn">{t('載入配裝', 'Load build')}</button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};
