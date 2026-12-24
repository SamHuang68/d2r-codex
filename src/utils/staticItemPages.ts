/**
 * 單品網址（/runewords/enigma/）的靜態頁內容：建置時從遊戲資料表產生每個單品的標題、描述與屬性清單，
 * 由 vite.config.ts 的 staticRoutes 寫成各自的靜態 HTML 外殼（不依賴瀏覽器）。
 */
import { RUNEWORDS_DATA } from '../data/runewords';
import { UNIQUE_ITEMS_DATA } from '../data/uniqueItems';
import { SET_ITEMS_DATA } from '../data/setItems';
import { PATCH_34_ENTRIES_BY_NAME } from '../data/patchNotes';

/** 連結一律相對於網站根目錄（單品外殼寫死了指向根目錄的 <base>），例如 items/<id>/ */
export interface ItemPage { lang: 'zh' | 'en'; tab: string; id: string; /** 中文名與英文名（結構化資料用） */ name: string; nameEn: string; title: string; description: string; bodyHtml: string }

const esc = (v: unknown) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

const patch34Html = (nameEn: string, lang: 'zh' | 'en'): string => {
  const entry = PATCH_34_ENTRIES_BY_NAME[nameEn];
  if (!entry) return '';
  if (lang === 'en') {
    const items = entry.changes.map((c) => `<li>${esc(c.en)}</li>`).join('');
    return `<p><strong>Changed in Patch 3.4 for Online Ladder and Offline. Stats on this page are the new values; Online Non-Ladder keeps the old ones. Changes (old → new) are below. <a href="en/patches/">See all patch changes</a></strong></p><ul>${items}</ul>`;
  }
  const items = entry.changes.map((c) => `<li>${esc(c.zh)}</li>`).join('');
  return `<p><strong>3.4 版調整了這件物品。本頁是線上天梯與離線模式的新值，線上非天梯沿用舊值；改動（舊值 → 新值）列在下面，<a href="patches/">查看全部版本改動</a></strong></p><ul>${items}</ul>`;
};

const runewordPages = (): ItemPage[] => RUNEWORDS_DATA.map((rw) => {
  const name = `${rw.name}（${rw.nameEn}）`;
  const bases = rw.allowedBases.join('、');
  const runes = rw.runes.join(' + ');
  const facts = `符文組合 ${runes}，${rw.sockets} 孔，需求等級 ${rw.requiredLevel}，可用於${bases}${rw.ladderOnly ? '（天梯限定）' : ''}`;
  const attrs = rw.attributes.filter((a) => !/^【.*】$/.test(a));
  return {
    lang: 'zh',
    tab: 'runewords',
    id: rw.id,
    name: rw.name,
    nameEn: rw.nameEn,
    title: `${name}符文之語配方`,
    description: clip(`${name}：${facts}。${attrs.slice(0, 4).join('、')}。`, 200),
    bodyHtml: `<section><h2>${esc(name)}</h2><p>${esc(facts)}</p>${patch34Html(rw.nameEn, 'zh')}<h3>屬性</h3><ul>${rw.attributes.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>`,
  };
});

const ul = (lines: string[]) => `<ul>${lines.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>`;
/** 需求／耐久這類基底行不放進描述，只留實際屬性 */
const isStat = (a: string) => !/^(單手傷害|雙手傷害|需要|耐久度|範圍|武器基本速度|防禦|格擋率|可使用)/.test(a) && !/^【.*】$/.test(a);

const uniquePages = (): ItemPage[] => UNIQUE_ITEMS_DATA.map((u) => {
  const name = `${u.name}（${u.nameEn}）`;
  const facts = `暗金${u.baseItem}（${u.baseItemEn}），需求等級 ${u.requiredLevel}${u.ladderOnly ? '，天梯限定' : ''}`;
  const stats = u.attributes.filter(isStat);
  return {
    lang: 'zh',
    tab: 'items',
    id: u.id,
    name: u.name,
    nameEn: u.nameEn,
    title: `${name}暗金裝備`,
    description: clip(`${name}：${facts}。${stats.slice(0, 4).join('、')}。`, 200),
    bodyHtml: `<section><h2>${esc(name)}</h2><p>${esc(facts)}</p>${patch34Html(u.nameEn, 'zh')}<h3>屬性</h3>${ul(u.attributes)}${u.flavorText ? `<p>${esc(u.flavorText)}</p>` : ''}</section>`,
  };
});

const setPages = (): ItemPage[] => SET_ITEMS_DATA.flatMap((set) => {
  const setName = `${set.name}（${set.nameEn}）`;
  const pieceList = `<ul>${set.pieces.map((p) => `<li><a href="items/${encodeURIComponent(p.id)}/">${esc(p.name)}（${esc(p.nameEn)}）</a></li>`).join('')}</ul>`;
  const bonuses = [
    ...(set.partialBonuses ?? []).map((b) => `${b.count} 件：${b.bonus}`),
    ...(set.fullBonuses?.length ? [`全套：${set.fullBonuses.join('、')}`] : []),
  ];
  const setPage: ItemPage = {
    lang: 'zh',
    tab: 'items',
    id: set.id,
    name: set.name,
    nameEn: set.nameEn,
    title: `${setName}套裝`,
    description: clip(`${setName}：共 ${set.pieces.length} 件。${set.pieces.map((p) => p.name).join('、')}。${bonuses.slice(0, 2).join('；')}`, 200),
    bodyHtml: `<section><h2>${esc(setName)}</h2><p>${set.pieces.length} 件套裝</p>${patch34Html(set.nameEn, 'zh')}<h3>部件</h3>${pieceList}<h3>套裝加成</h3>${ul(bonuses)}</section>`,
  };
  const pages = set.pieces.map((p): ItemPage => {
    const name = `${p.name}（${p.nameEn}）`;
    const facts = `${set.name}套裝的${p.baseItem}（${p.baseItemEn}），需求等級 ${p.requiredLevel}`;
    return {
      lang: 'zh',
      tab: 'items',
      id: p.id,
      name: p.name,
      nameEn: p.nameEn,
      title: `${name}套裝裝備－${set.name}`,
      description: clip(`${name}：${facts}。${p.attributes.filter(isStat).slice(0, 4).join('、')}。`, 200),
      bodyHtml: `<section><h2>${esc(name)}</h2><p>${esc(facts)}</p>${patch34Html(p.nameEn, 'zh')}<h3>屬性</h3>${ul(p.attributes)}<p><a href="items/${encodeURIComponent(set.id)}/">${esc(setName)}</a></p></section>`,
    };
  });
  return [setPage, ...pages];
});


/**
 * 英文版單品頁：名稱、底材、需求等級、符文組合，加上完整英文屬性清單。
 * 屬性文字來自資料層的 attributesEn（由 engine/describe 的英文模板在載入時產生，純 Node 可執行；本站翻譯，非官方字串），
 * 與互動頁顯示的內容相同。沒有 attributesEn 的項目（目前沒有）才退回只放事實並附註。
 */
const kindOf = { runeword: 'Runeword', unique: 'Unique Item', set: 'Set', piece: 'Set Item' };
/** 屬性清單：【Body Armor】這類分組標題獨立成小標，其餘為清單項目 */
const enList = (lines: string[]): string => {
  let out = '';
  let open = false;
  for (const l of lines) {
    const tag = l.match(/^【(.*)】$/);
    if (tag) { if (open) out += '</ul>'; out += `<h4>${esc(tag[1])}</h4><ul>`; open = true; continue; }
    if (!open) { out += '<ul>'; open = true; }
    out += `<li>${esc(l)}</li>`;
  }
  return open ? `${out}</ul>` : '';
};
/** 描述只取實際屬性：略過需求／耐久／傷害基底這類表頭行與分組標題 */
const isStatEn = (a: string) => !/^(Defense:|One-Hand Damage|Two-Hand Damage|Throw Damage|Chance to Block|Smite Damage|Kick Damage|Required |Durability|Maximum Stack|Belt Slots|Range:|Weapon Base Speed)/.test(a) && !/^【.*】$/.test(a);
/** 從屬性取整行放進描述，直到接近長度上限為止（不從句子中間截斷） */
const statSummary = (lines: string[], budget = 120) => {
  const out: string[] = [];
  let len = 0;
  for (const l of lines.filter(isStatEn)) { if (out.length && len + l.length + 2 > budget) break; out.push(l); len += l.length + 2; }
  return out.join('; ');
};
const stats = (head: string, facts: string, lines: string[] | undefined, extra: string) => `<section><h2>${esc(head)}</h2><p>${esc(facts)}</p>${extra}${lines?.length ? `<h3>Stats</h3>${enList(lines)}` : '<p>Full stats are shown on the interactive page.</p>'}</section>`;

const runewordPagesEn = (): ItemPage[] => RUNEWORDS_DATA.map((rw) => {
  const facts = `Runeword ${rw.nameEn}: runes ${rw.runes.join(' + ')}, ${rw.sockets} sockets, required level ${rw.requiredLevel}, for ${(rw.allowedBasesEn ?? rw.allowedBases).join(', ')}${rw.ladderOnly ? ' (ladder only)' : ''}.`;
  const sum = rw.attributesEn ? statSummary(rw.attributesEn, 200 - facts.length - 2) : '';
  return { lang: 'en', tab: 'runewords', id: rw.id, name: rw.nameEn, nameEn: rw.nameEn, title: `${rw.nameEn} ${kindOf.runeword}`, description: clip(sum ? `${facts} ${sum}.` : facts, 200), bodyHtml: stats(rw.nameEn, facts, rw.attributesEn, patch34Html(rw.nameEn, 'en')) };
});

const uniquePagesEn = (): ItemPage[] => UNIQUE_ITEMS_DATA.map((u) => {
  const facts = `Unique ${u.baseItemEn ?? u.baseItem}, required level ${u.requiredLevel}${u.ladderOnly ? ', ladder only' : ''}.`;
  const sum = u.attributesEn ? statSummary(u.attributesEn) : '';
  return { lang: 'en', tab: 'items', id: u.id, name: u.nameEn, nameEn: u.nameEn, title: `${u.nameEn} ${kindOf.unique}`, description: clip(`${u.nameEn}: ${facts}${sum ? ` ${sum}.` : ''}`, 200), bodyHtml: stats(u.nameEn, facts, u.attributesEn, patch34Html(u.nameEn, 'en')) };
});

const setPagesEn = (): ItemPage[] => SET_ITEMS_DATA.flatMap((set) => {
  const setFacts = `${set.nameEn} set, ${set.pieces.length} pieces: ${set.pieces.map((p) => p.nameEn).join(', ')}.`;
  const bonusesEn = [
    ...(set.partialBonusesEn ?? []).map((b) => `${b.count} pieces: ${b.bonus}`),
    ...(set.fullBonusesEn?.length ? [`Full set: ${set.fullBonusesEn.join(', ')}`] : []),
  ];
  const setPage: ItemPage = {
    lang: 'en', tab: 'items', id: set.id, name: set.nameEn, nameEn: set.nameEn, title: `${set.nameEn} ${kindOf.set}`, description: clip(bonusesEn.length ? `${setFacts} ${bonusesEn.slice(0, 2).join('; ')}.` : setFacts, 200),
    bodyHtml: `<section><h2>${esc(set.nameEn)}</h2><p>${esc(setFacts)}</p>${patch34Html(set.nameEn, 'en')}<h3>Pieces</h3><ul>${set.pieces.map((p) => `<li><a href="en/items/${encodeURIComponent(p.id)}/">${esc(p.nameEn)}</a></li>`).join('')}</ul>${bonusesEn.length ? `<h3>Set Bonuses</h3>${ul(bonusesEn)}` : ''}</section>`,
  };
  const pieces = set.pieces.map((p): ItemPage => {
    const facts = `${set.nameEn} set ${p.baseItemEn ?? p.baseItem}, required level ${p.requiredLevel}.`;
    const sum = p.attributesEn ? statSummary(p.attributesEn) : '';
    return { lang: 'en', tab: 'items', id: p.id, name: p.nameEn, nameEn: p.nameEn, title: `${p.nameEn} ${kindOf.piece} - ${set.nameEn}`, description: clip(`${p.nameEn}: ${facts}${sum ? ` ${sum}.` : ''}`, 200), bodyHtml: stats(p.nameEn, facts, p.attributesEn, `${patch34Html(p.nameEn, 'en')}`) + `<p><a href="en/items/${encodeURIComponent(set.id)}/">${esc(set.nameEn)}</a></p>` };
  });
  return [setPage, ...pieces];
});

export const itemPages = (): ItemPage[] => {
  const all = [...runewordPages(), ...uniquePages(), ...setPages(), ...runewordPagesEn(), ...uniquePagesEn(), ...setPagesEn()];
  const seen = new Set<string>();
  for (const p of all) {
    const key = `${p.lang}/${p.tab}/${p.id}`;
    if (seen.has(key)) throw new Error(`單品網址重複：${key}`);
    seen.add(key);
  }
  return all;
};
