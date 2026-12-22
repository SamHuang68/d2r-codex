import React from 'react';
import { CategoryTiles, CategoryTile } from '../common/CategoryTiles';
import portalSummary from '../../data/codex/portalSummary.json';
import { NAV_GROUPS, isPlainLeftClick, tabHref } from '../layout/navConfig';
import { useLanguage } from '../../context/LanguageContext';
import { sceneVars } from '../../utils/sceneArt';

interface CategoryGridProps {
  /** node：裝備寶典要停在的樹節點（暗金裝備磚 'u'、成套裝備磚 's'） */
  onNavigateTab: (tab: string, node?: string) => void;
}

const GEAR_TILE_EN: Record<string, { labelEn: string; subEn: string }> = {
  items: { labelEn: 'Unique Items', subEn: 'Uniques' },
  sets: { labelEn: 'Set Items', subEn: 'Sets' },
  runewords: { labelEn: 'Runewords', subEn: 'Runewords' },
  bases: { labelEn: 'Base Items', subEn: 'Bases & Sockets' },
  runes: { labelEn: 'Runes Vault', subEn: '#1–#33 Runes' },
  props: { labelEn: 'Relics & Charms', subEn: 'Gems, Keys & Potions' },
};

/** 各組索引上緣的場景條，借該組某一頁的場景畫 */
const GROUP_SCENE: Record<string, string> = { 總覽: 'patches', 英雄與加點: 'characters', 裝備圖鑑: 'upgrades', 合成與估價: 'props', 戰役與終局: 'uber' };

/** 首頁：六格裝備大圖加全站索引。所有分頁入口都在這兩區與側邊欄 */
export const CategoryGrid: React.FC<CategoryGridProps> = ({ onNavigateTab }) => {
  const { t } = useLanguage();
  // 各類筆數與代表物品圖示由 scripts/build_portal_summary.mjs 事先算好（首頁不必載入整份百科資料）
  const gearTiles = (portalSummary.gearTiles as unknown as CategoryTile[]).map((tile) => ({
    ...tile,
    labelEn: tile.labelEn ?? GEAR_TILE_EN[tile.id]?.labelEn,
    subEn: tile.subEn ?? GEAR_TILE_EN[tile.id]?.subEn,
  }));

  const gearIds = new Set(['items', 'runewords', 'bases', 'runes', 'props', 'overview']);
  const groups = NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !gearIds.has(i.id)) })).filter((g) => g.items.length > 0);

  return (
    <section className="d2-page !pt-10">
      <h2 className="font-diablo text-[1.75rem] font-bold leading-tight">{t('裝備圖鑑', 'Equipment')}</h2>
      <CategoryTiles
        tiles={gearTiles}
        onSelect={(id) => onNavigateTab(id, id === 'items' ? 'u' : id === 'sets' ? 's' : undefined)}
        iconSize="lg"
        className="grid-cols-3 xl:grid-cols-6"
      />
      <div className="columns-2 lg:columns-3 gap-x-6 sm:gap-x-10 !mt-8">
        {groups.map((g) => (
          <section key={g.category} className="break-inside-avoid pb-6">
            <h3 style={sceneVars(GROUP_SCENE[g.category])} className="d2-strip">{t(g.category, g.categoryEn)}</h3>
            {g.items.map((m) => (
              <a
                key={m.id}
                href={tabHref(m.id)}
                onClick={(e) => { if (!isPlainLeftClick(e)) return; e.preventDefault(); onNavigateTab(m.id); }}
                className="group block py-1.5 break-inside-avoid"
              >
                <span className="block font-bold text-sanctuary-100 group-hover:text-amber-200 group-hover:underline underline-offset-4">{t(m.label, m.labelEn)}</span>
                <span className="block text-xs text-sanctuary-400">{t(m.desc, m.descEn)}</span>
              </a>
            ))}
          </section>
        ))}
      </div>
    </section>
  );
};
