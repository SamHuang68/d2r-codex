import React from 'react';
import { ExternalLink } from 'lucide-react';
import { PageHeader } from '../common/PageHeader';
import { useLanguage } from '../../context/LanguageContext';
import { pathForTab } from '../../utils/routes';
import { isPlainLeftClick } from '../layout/navConfig';
import { PATCH_SOURCE, type PatchChange, type PatchKind } from '../../data/patchNotes';
import type { ResolvedRef } from '../../utils/patchResolve';
import { PATCH_TREE_DEFS, countByLeaf, patchRows, sectionOf, type PatchGroup, type PatchRow } from '../../utils/patchTree';
import { TIER_LABEL, TIER_LABEL_EN, buildTree, inNode, recount, relPath } from '../../utils/equipTaxonomy';
import { TreeIndex, Crumbs, SectionHead, crumbsOf } from '../common/TreeIndex';
import meta from '../../data/game/meta.json';

export interface PatchNotesProps {
  /** 點項目名稱時前往該單品網址（站內換頁） */
  onOpenItem?: (tab: 'items' | 'runewords', id: string) => void;
}

const KIND_LABEL: Record<PatchKind, { zh: string; en: string }> = {
  unique: { zh: '暗金', en: 'Unique' },
  runeword: { zh: '符文之語', en: 'Runeword' },
  set: { zh: '套裝', en: 'Set' },
  setItem: { zh: '套裝部件', en: 'Set item' },
};

const GROUPS: { v: PatchGroup; short: string; shortEn: string; zh: string; en: string; noteZh: string; noteEn: string }[] = [
  {
    v: '3.4', short: '3.4', shortEn: '3.4', zh: 'Patch 3.4・天梯第 16 季', en: 'Patch 3.4 · Ladder Season 16',
    noteZh: '3.4 版（天梯第 16 季）已上線，以下是物品改動（舊值 → 新值），只適用於《術士軍臨》的線上天梯與離線模式；線上非天梯、經典版與《毀滅之王》沿用舊值。物品頁與配裝模擬器預設用新值，玩線上非天梯可以在頁首切換成舊值。',
    noteEn: 'Patch 3.4 (Ladder Season 16) is live. These item changes (old → new) apply only to Online Ladder and Offline in "Reign of the Warlock"; online non-ladder, Classic and Lord of Destruction keep the old values. Item pages and the build planner use the new values by default; Online Non-Ladder players can switch to the old values at the top of those pages.',
  },
  {
    v: '3.3', short: '3.3', shortEn: '3.3', zh: 'Patch 3.3・天梯第 15 季', en: 'Patch 3.3 · Ladder Season 15',
    noteZh: '3.3 版的物品改動，本站物品頁都已是新值。',
    noteEn: 'Item changes in patch 3.3; item pages on this site already use the new values.',
  },
  {
    v: 'nonladder', short: '非天梯新增', shortEn: 'Non-ladder', zh: '非天梯新增', en: 'Now available in non-ladder',
    noteZh: '先前僅限天梯、現在非天梯也能取得的項目。',
    noteEn: 'Items and runewords that were ladder-only before and can now also be found in non-ladder.',
  },
];

const MARK: Record<PatchChange['type'], { sym: string; cls: string; zh: string; en: string }> = {
  add: { sym: '＋', cls: 'text-emerald-400', zh: '新增', en: 'Added' },
  remove: { sym: '－', cls: 'text-rose-400', zh: '移除', en: 'Removed' },
  change: { sym: '◆', cls: 'text-amber-300', zh: '調整', en: 'Changed' },
};

/** 版本改動頁：列出 3.4／3.3 的物品改動（舊值 → 新值），每個項目連到它的單品頁 */
export const PatchNotes: React.FC<PatchNotesProps> = ({ onOpenItem }) => {
  const { t, isEn } = useLanguage();
  const rows = React.useMemo(() => patchRows(), []);
  const [group, setGroup] = React.useState<PatchGroup | 'all'>('all');
  const [sel, setSel] = React.useState('all');
  const baseTree = React.useMemo(() => buildTree(PATCH_TREE_DEFS, countByLeaf(rows)), [rows]);
  const shown = React.useMemo(() => rows.filter((r) => group === 'all' || r.group === group), [rows, group]);
  // 切換版本時只重算數量，樹的結構不變
  const tree = React.useMemo(() => recount(baseTree, countByLeaf(shown)), [baseTree, shown]);
  const total = tree.reduce((n, x) => n + x.count, 0);
  const here = shown.filter((r) => inNode(r.leaf, sel));
  const rootLabel = t('全部改動', 'All changes');

  const itemLink = (ref: ResolvedRef) => (
    <a
      href={pathForTab(ref.tab, ref.id)}
      onClick={(e) => { if (!onOpenItem || !isPlainLeftClick(e)) return; e.preventDefault(); onOpenItem(ref.tab, ref.id); }}
      className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d2-gold rounded"
    >
      {isEn ? ref.nameEn : ref.name}
    </a>
  );

  /** 分級與類型，例如「菁英・頭盔」 */
  const gearText = (r: PatchRow) => [r.tier && (isEn ? TIER_LABEL_EN : TIER_LABEL)[r.tier], r.type && (isEn ? r.type.en : r.type.zh)].filter(Boolean).join(isEn ? ' · ' : '・');
  const tag = 'd2-tag text-sanctuary-300';

  const chips = (list: PatchRow[]) => (
    <ul className="flex flex-wrap gap-x-5 gap-y-1">
      {list.map((x) => (
        <li key={x.nameEn} className="pt-1.5 text-sm text-sanctuary-200">
          {x.ref ? itemLink(x.ref) : x.nameEn}
          {(x.aliasNote || gearText(x)) && <span className="ml-1.5 text-xs text-sanctuary-400">{isEn ? `(${x.aliasNote?.en ?? gearText(x)})` : `（${x.aliasNote?.zh ?? gearText(x)}）`}</span>}
        </li>
      ))}
    </ul>
  );

  const changeList = (list: PatchRow[]) => (
    <ul className="grid gap-x-6 gap-y-3 xl:grid-cols-2">
      {list.map((r) => r.ref && r.entry && (
        <li key={`${r.entry.kind}-${r.nameEn}`} className="border-t border-sanctuary-800 pt-2.5 first:border-t-0 xl:[&:nth-child(2)]:border-t-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <h4 className={`font-diablo text-base font-bold ${r.leaf.startsWith('s/') ? 'text-d2-set' : 'text-d2-unique'}`}>{itemLink(r.ref)}</h4>
            {!isEn && <span className="text-xs text-sanctuary-400 font-mono italic">{r.nameEn}</span>}
            <span className={tag}>{isEn ? KIND_LABEL[r.entry.kind].en : KIND_LABEL[r.entry.kind].zh}</span>
            {gearText(r) && <span className={tag}>{gearText(r)}</span>}
          </div>
          {r.entry.parentSet && <div className="text-xs text-sanctuary-400 mt-0.5">{t('所屬套裝：', 'Set: ')}{r.entry.parentSet}</div>}
          <ul className="mt-2 space-y-1 text-sm text-sanctuary-200">
            {r.entry.changes.map((c, i) => (
              <li key={i} className="flex gap-2 leading-snug">
                <span className={`shrink-0 w-4 text-center font-bold ${MARK[c.type].cls}`} aria-hidden="true">{MARK[c.type].sym}</span>
                <span><span className="sr-only">{isEn ? MARK[c.type].en : MARK[c.type].zh}：</span>{isEn ? c.en : c.zh}</span>
              </li>
            ))}
          </ul>
          {r.entry.scopeZh && (
            <p className="mt-2 text-xs text-amber-300 leading-snug">
              {isEn ? r.entry.scopeEn : r.entry.scopeZh}{' '}
              {r.entry.scopeUrl && <a href={r.entry.scopeUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{t('論壇討論串', 'Forum thread')}</a>}
            </p>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="d2-page">
      <PageHeader
        title={t('版本改動', 'Patch Changes')}
        desc={t('暗黑破壞神 II：獄火重生 3.3、3.4 版（天梯第 15、16 季）的物品改動：暗金、套裝與符文之語的數值調整。', 'Item changes in Diablo II: Resurrected patches 3.3 and 3.4 (Ladder Seasons 15 and 16): balance changes to uniques, sets and runewords.')}
      />

      <div className="d2-seg w-fit" role="group" aria-label={t('版本', 'Patch')}>
        {[{ v: 'all' as const, short: '全部版本', shortEn: 'All patches' }, ...GROUPS].map((g) => (
          <button key={g.v} type="button" aria-pressed={group === g.v} onClick={() => setGroup(g.v)}>{isEn ? g.shortEn : g.short}</button>
        ))}
      </div>

      <TreeIndex title={t('改動索引', 'Change index')} rootLabel={rootLabel} rootCount={total} nodes={tree} activeId={sel} onSelect={setSel}>
        <div className="space-y-8">
          <Crumbs crumbs={crumbsOf(rootLabel, tree, sel, isEn)} onSelect={setSel} />
          {here.length === 0 && (
            <p className="py-8 text-sm text-sanctuary-300">
              {t('這個分類在所選版本沒有改動。', 'No changes in this category for the selected patch.')}{' '}
              <button type="button" onClick={() => setGroup('all')} className="min-h-11 text-d2-gold underline underline-offset-4">{t('看全部版本', 'Show all patches')}</button>
            </p>
          )}
          {GROUPS.map((g) => {
            const list = here.filter((r) => r.group === g.v);
            if (!list.length) return null;
            return (
              <section key={g.v} aria-labelledby={`patch-${g.v}`} className="space-y-4">
                <h2 id={`patch-${g.v}`} className="font-diablo text-xl font-bold text-d2-unique">{isEn ? g.en : g.zh}</h2>
                <p className="text-sm text-sanctuary-400 max-w-3xl">{isEn ? g.noteEn : g.noteZh}</p>
                {[...new Set(list.map((r) => sectionOf(r.leaf)))].map((id) => {
                  const part = list.filter((r) => sectionOf(r.leaf) === id);
                  return (
                    <div key={id} className="space-y-2">
                      <SectionHead level={3} title={relPath(tree, id, 'all', isEn)} count={part.length} tone={id.startsWith('s/') ? 'set' : 'unique'} onOpen={id !== sel && inNode(id, sel) ? () => setSel(id) : undefined} openLabel={t('只看這類', 'Only this')} />
                      {g.v === 'nonladder' ? chips(part) : changeList(part)}
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
      </TreeIndex>

      <p className="text-xs text-sanctuary-400 border-t border-sanctuary-800 pt-4">
        {t('改動內容整理自 ', 'Change list compiled from ')}
        <a href={PATCH_SOURCE.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sanctuary-200 hover:underline">
          {PATCH_SOURCE.name}〈{PATCH_SOURCE.titleEn}〉<ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
        {t('，3.4 版的數值已和遊戲檔案核對。本站物品資料版本：', '; patch 3.4 values were checked against the game files. Item data version on this site: ')}{meta.gameVersion}
        {t('。本站為粉絲網站，一切權利歸暴雪娛樂所有。', '. This is a fan page. All rights belong to Blizzard Entertainment.')}
      </p>
    </div>
  );
};
