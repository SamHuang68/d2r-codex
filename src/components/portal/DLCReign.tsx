import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { getClassImage, getClassImageSrcSet } from '../../utils/classImages';

interface DLCReignProps {
  onExploreDLCItems: () => void;
  onNavigateToRuneword?: (name: string) => void;
  onNavigateItem?: (name: string) => void;
}

export const DLCReign: React.FC<DLCReignProps> = ({
  onExploreDLCItems,
  onNavigateToRuneword,
  onNavigateItem,
}) => {
  const { t } = useLanguage();

  const comparisonRows = [
    {
      feature: t('《暗黑破壞神 II：獄火重生》基礎七大經典職業', 'D2R Base 7 Classic Character Classes'),
      base: true,
    },
    {
      feature: t('《術士軍臨》全新術士職業', 'Reign of the Warlock: All-New Warlock Class'),
      base: false,
    },
    {
      feature: t('最新 DLC 專屬符文之語 （權威、巫師會、虛無）', 'Latest DLC Runewords (Authority / Coven / Void)'),
      base: false,
    },
    {
      feature: t('動態邪惡威脅區域與 85 級場景', 'Dynamic Terror Zones & Level 85 Area Scaling'),
      base: true,
    },
    {
      feature: t('自訂拾取過濾器', 'Custom In-Game Loot Filter QoL'),
      base: true,
    },
    {
      feature: t('符文與材料專屬儲物箱分頁', 'Dedicated Rune & Gem Stash Tabs'),
      base: true,
    },
    {
      feature: t('《暗黑破壞神 IV》跨遊戲寵物與禁忌繫鏈戰利品', 'Diablo IV Cross-Game Pet & Trophy Rewards'),
      base: false,
    },
    {
      feature: t('《魔獸世界》赫拉迪姆方塊房屋擺設裝飾', 'World of Warcraft Horadric Cube Housing Decor'),
      base: false,
    },
  ];

  const items = [{ zh: '艾迪亞布羅斯學術', en: 'Lore of Idiabolos' }, { zh: '貝恩的衣裝', en: "Bane's Raiment" }];
  const runewords = [{ zh: '權威', en: 'Authority' }, { zh: '巫師會', en: 'Coven' }, { zh: '虛無', en: 'Void' }];

  return (
    <section className="relative overflow-hidden bg-[#0b0c0e] border-y border-sanctuary-600">
      <img src={getClassImage('warlock')} srcSet={getClassImageSrcSet('warlock')} sizes="(min-width: 1024px) 62vw, 100vw" width={834} height={470} alt="" loading="lazy" decoding="async"
        className="absolute right-0 top-0 w-full h-60 lg:h-full lg:w-[62%] object-cover object-[80%_10%] lg:object-[72%_20%]" />
      <div className="relative px-[clamp(1rem,3vw,2.5rem)] pt-52 lg:pt-10 pb-10 max-w-3xl">
        <h2 className="font-diablo text-[2rem] sm:text-[2.875rem] font-bold leading-tight [text-shadow:0_0_14px_#000]">{t('術士軍臨', 'Reign of the Warlock')}</h2>
        <p className="mt-2 text-sm text-sanctuary-200 max-w-xl">
          {t(
            '邪惡再次現身於聖休亞瑞。駕馭禁忌魔法、使役地獄原生僕從，並迎來全面升級的現代化遊戲體驗。',
            'Evil stirs once more across Sanctuary. Command forbidden magic, bind native demons, and experience modern QoL enhancements including custom loot filters, dedicated stash tabs, and dynamic Terror Zones.'
          )}
        </p>
        <p className="mt-3 text-sm text-sanctuary-200">
          {t('新增暗金與套裝：', 'New uniques and sets: ')}
          {items.map((it, i) => (
            <React.Fragment key={it.zh}>
              {i > 0 && t('、', ', ')}
              <button type="button" onClick={() => onNavigateItem?.(it.zh)} title={t(`點擊查看【${it.zh}】`, `View ${it.en}`)} className="text-d2-set font-bold hover:underline">{t(it.zh, it.en)}</button>
            </React.Fragment>
          ))}
          <br />
          {t('新增符文之語：', 'New runewords: ')}
          {runewords.map((rw, i) => (
            <React.Fragment key={rw.zh}>
              {i > 0 && t('、', ', ')}
              <button type="button" onClick={() => onNavigateToRuneword?.(rw.zh)} title={t(`點擊查看符文之語【${rw.zh}】組成細節`, `View runeword ${rw.en}`)} className="text-d2-unique font-bold hover:underline">{t(rw.zh, rw.en)}</button>
            </React.Fragment>
          ))}
        </p>

        <h3 className="mt-6 font-diablo text-lg font-bold text-d2-gold">{t('版本功能與獎勵對照表', 'Version Features & Rewards Comparison')}</h3>
        <table className="mt-1 w-full text-sm bg-[#0b0a08]/90">
          <thead>
            <tr className="border-b border-sanctuary-600 text-left text-d2-gold">
              <th scope="col" className="py-2 px-3 font-bold">{t('內容', 'Feature')}</th>
              <th scope="col" className="py-2 px-3 font-bold whitespace-nowrap">{t('獄火重生', 'Resurrected')}</th>
              <th scope="col" className="py-2 px-3 font-bold whitespace-nowrap">{t('術士軍臨', 'Warlock DLC')}</th>
            </tr>
          </thead>
          <tbody>
            {comparisonRows.map((row) => (
              <tr key={row.feature} className="border-b border-sanctuary-750">
                <th scope="row" className="py-2 px-3 font-normal text-left">{row.feature}</th>
                <td className={`py-2 px-3 whitespace-nowrap ${row.base ? 'text-d2-set' : 'text-sanctuary-500'}`}>{row.base ? t('包含', 'Included') : t('無', 'No')}</td>
                <td className="py-2 px-3 whitespace-nowrap text-d2-set">{t('包含', 'Included')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" onClick={onExploreDLCItems} className="d2-btn d2-btn-ember mt-5">{t('檢索新增裝備與符文之語', 'Explore the new gear & runewords')}</button>
      </div>
    </section>
  );
};
