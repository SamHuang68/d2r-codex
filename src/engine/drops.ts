import type { Area, Diff, Monster } from '../data/codex/monsters';
import { effectiveMf } from './magicFind';

/**
 * 掉落機率：由遊戲的掉落表（drops.json，資料管線 lib/drops.mjs）算出「殺一隻至少掉一件」的機率。
 *
 * 規則（資料表 treasureclassex.txt、itemratio.txt、uniqueitems.txt、setitems.txt）：
 *  - 掉落表的 picks 是抽幾次；負數表示照順序把每一項各掉幾次。每次抽選可能落空（NoDrop），人數越多越不容易落空。
 *  - 一隻怪最多掉 6 件，滿了後面的抽選就不掉（女伯爵先掉裝備再掉符文，所以人多時符文反而少）。
 *  - 惡夢與地獄的一般怪與精英，掉落表會依怪物等級升到同組裡等級夠的最高一張；普通難度與首領不會。
 *  - 先決定底材，再依怪物等級、底材等級與尋寶率判定暗金、套裝；同底材有多件時依稀有度分配，物品等級比怪物高的不會掉。
 * 每次抽選的上限、升級與等級加成對照過公開的 1.10 版遊戲邏輯重建（D2MOO），數字用公開掉落計算器核對過。
 * 不含：恐怖地帶、先驅怪、精英的手下、寶箱，以及任務獎勵。
 */
export interface DropData {
  /** [基數, 除數, 下限]，依序是 一般底材、擴展／精華、職業專用、職業專用的擴展／精華 */
  ratio: Record<'unique' | 'set', [number, number, number][]>;
  /** [分組, 等級, picks, 暗金加成, 套裝加成, NoDrop, [項目, 權重, …]]；項目：數字＝另一張掉落表、'-'＝不查機率的東西、null＝條件不成立 */
  tc: [number, number, number, number, number, number, (number | string | null)[]][];
  /** 自動分組（weap3、armo87…）裡的底材與權重 */
  auto: Record<string, [string, number][]>;
  /** 底材：[底材等級, ratio 的第幾組] */
  base: Record<string, [number, number]>;
  /** 每種底材的暗金／套裝：[遊戲編號, 物品等級, 稀有度, 只在地獄掉落] */
  uniques: Record<string, [number, number, number, 1?][]>;
  sets: Record<string, [number, number, number, 1?][]>;
  /** 首領與有名字的精英；quest＝任務期間（通常是第一次）擊殺的掉落表 */
  named: { id: string; name: string; nameEn: string; area: number; lvl: number[]; tc: (number | null)[]; quest?: (number | null)[] }[];
  /** 場景裡的隨機怪物：[一般, 勇士, 精英] 各三個難度 */
  monsters: Record<string, (number | null)[][]>;
  /** 場景清單的例外，依難度分三份：noRandom＝沒有隨機怪或這個難度進不去；noElite＝不會隨機出現勇士與精英 */
  noRandom: number[][];
  noElite: number[][];
  /** 普通難度的勇士與精英清單（和一般怪不同的場景才有） */
  normalElite: Record<string, string[]>;
  /** 要用鑰匙開門才能進的場景 */
  keyAreas: number[];
  /** areas.json 沒有的場景：[中文名, 英文名, 第幾章] */
  extraAreas: Record<string, [string, string, number]>;
}
export type DropTarget = { kind: 'unique' | 'set'; code: string; gameId: number } | { kind: 'rune'; code: string };
export interface DropOptions { diff: Diff; players: number; mf: number }
/** 首領與有名字的精英；quest＝任務還沒完成時的掉落表 */
export interface NamedSource { id: string; quest: boolean; area: number; level: number; p: number }
/** 一個場景裡的隨機怪：每一類取最容易掉的那一種，0＝不會掉。count＝同名、同等級、機率也相同的場景有幾個（七座塔拉夏的古墓） */
export interface AreaSource { area: number; count: number; level: number; normal: number; champion: number; unique: number }

const MAX_DROPS = 6;
/** state[k]＝「已經掉了 k 件、其中沒有要找的」的機率 */
type State = number[];

/** 這個底材判定成暗金（或套裝）的機率。遊戲用整數運算，除法都捨去小數 */
function qualityChance(data: DropData, kind: 'unique' | 'set', code: string, mlvl: number, mf: number, bonus: number): number {
  const [qlvl, idx] = data.base[code];
  const [base, div, min] = data.ratio[kind][idx];
  let c = (base - Math.trunc((mlvl - qlvl) / div)) * 128;
  const eff = mf > 10 ? Math.trunc(effectiveMf(mf, kind)) : mf;
  c = Math.max(min, Math.trunc((c * 100) / (100 + eff)));
  c -= Math.trunc((c * bonus) / 1024);
  return c <= 128 ? 1 : 128 / c;
}

/** 掉出這個底材時，剛好是要找的那一件的機率 */
function itemChance(data: DropData, t: DropTarget, mlvl: number, { diff, mf }: DropOptions, bonusU: number, bonusS: number): number {
  if (t.kind === 'rune') return 1;
  const list = (t.kind === 'unique' ? data.uniques : data.sets)[t.code] ?? [];
  const ok = list.filter((x) => x[1] <= mlvl && (!x[3] || diff === 2));
  const me = ok.find((x) => x[0] === t.gameId);
  if (!me) return 0;
  const pU = qualityChance(data, 'unique', t.code, mlvl, mf, bonusU);
  const share = me[2] / ok.reduce((a, x) => a + x[2], 0);
  // 先判定暗金，沒中才判定套裝
  return share * (t.kind === 'unique' ? pU : (1 - pU) * qualityChance(data, 'set', t.code, mlvl, mf, bonusS));
}

/** 人數越多越不容易落空。沒有組隊時，每多兩個人才多算一份 */
function noDropOf(noDrop: number, sum: number, players: number): number {
  const n = Math.floor(1 + (players - 1) / 2);
  return noDrop && n > 1 ? Math.floor(sum / (((noDrop + sum) / noDrop) ** n - 1)) : noDrop;
}

/** 同一件目標、同一組設定共用一個計算器（中間結果會重複使用） */
export function createDropCalculator(data: DropData, target: DropTarget, opts: DropOptions) {
  // 只有這些項目可能掉出目標；其餘當成「掉了別的東西」
  const share = new Map<string, number>();
  for (const [group, list] of Object.entries(data.auto)) {
    const me = list.find((x) => x[0] === target.code);
    if (me) share.set(group, me[1] / list.reduce((a, x) => a + x[1], 0));
  }
  share.set(target.code, 1);

  /** 一張掉落表抽一次：[落空的機率, 抽中各項目的機率…]，後者和 items 的順序相同 */
  const weights = (noDrop: number, items: (number | string | null)[]): number[] => {
    let sum = 0;
    for (let k = 1; k < items.length; k += 2) sum += items[k] as number;
    const empty = noDropOf(noDrop, sum, opts.players);
    return [empty / (sum + empty), ...items.filter((_, k) => k % 2).map((w) => (w as number) / (sum + empty))];
  };

  // 絕大多數項目只會「什麼都沒掉」或「掉一件」，用 [沒掉, 掉了別的] 兩個數字就夠，剩下的機率就是掉出目標。
  // 會抽好幾次的掉落表（首領、勇士、精英、女伯爵）沒有這個值，傳回 null
  const memo = new Map<string, [number, number] | null>();
  const single = (item: number | string | null, mlvl: number, bonusU: number, bonusS: number): [number, number] | null => {
    if (item === null) return [1, 0];
    if (typeof item === 'string') { const s = share.get(item); return [0, s ? 1 - s * itemChance(data, target, mlvl, opts, bonusU, bonusS) : 1]; }
    const [, , picks, u, s, noDrop, items] = data.tc[item];
    if (picks !== 1) return null;
    const bU = Math.max(bonusU, u); const bS = Math.max(bonusS, s);
    const key = `${item},${mlvl},${bU},${bS}`;
    let out = memo.get(key);
    if (out === undefined) {
      const [empty, ...w] = weights(noDrop, items);
      out = w.reduce<[number, number] | null>((acc, x, k) => {
        const one = acc && single(items[k * 2], mlvl, bU, bS);
        return acc && one && [acc[0] + x * one[0], acc[1] + x * one[1]];
      }, [empty, 0]);
      memo.set(key, out);
    }
    return out;
  };

  /** 目前狀態 v，再掉一個項目之後的狀態 */
  const drop = (v: State, item: number | string | null, mlvl: number, bonusU: number, bonusS: number): State => {
    const one = single(item, mlvl, bonusU, bonusS);
    if (one) return v.map((x, k) => (k < MAX_DROPS ? x * one[0] : x) + (k ? v[k - 1] * one[1] : 0));
    const [, , picks, u, s, noDrop, items] = data.tc[item as number];
    const next = (x: State, k: number) => drop(x, items[k * 2], mlvl, Math.max(bonusU, u), Math.max(bonusS, s));
    if (picks < 0) {
      let left = -picks;
      for (let k = 0; k * 2 < items.length; k++) for (let n = items[k * 2 + 1] as number; n > 0 && left > 0; n--, left--) v = next(v, k);
      return v;
    }
    const [empty, ...w] = weights(noDrop, items);
    for (let n = 0; n < picks; n++) {
      const parts = w.map((_, k) => next(v, k));
      v = v.map((x, j) => x * empty + w.reduce((a, y, k) => a + y * parts[k][j], 0));
    }
    return v;
  };

  /** 依怪物等級升到同組裡等級夠的最高一張 */
  const upgrade = (i: number, mlvl: number): number => {
    const [group, level] = data.tc[i];
    let best = i;
    if (group && level < mlvl) data.tc.forEach((r, j) => { if (r[0] === group && r[1] <= mlvl && r[1] > data.tc[best][1]) best = j; });
    return best;
  };
  /** boss＝monstats 標成首領的怪物，掉落表不升級。同一種怪會在很多場景出現，算過的直接沿用 */
  const done = new Map<string, number>();
  return (tc: number | null | undefined, mlvl: number, boss = false): number => {
    if (tc === null || tc === undefined) return 0;
    const key = `${tc},${mlvl},${boss}`;
    let p = done.get(key);
    if (p === undefined) {
      const start: State = [1, ...Array<number>(MAX_DROPS).fill(0)];
      p = 1 - drop(start, opts.diff > 0 && !boss ? upgrade(tc, mlvl) : tc, mlvl, 0, 0).reduce((a, x) => a + x, 0);
      if (p < 1e-12) p = 0;
      done.set(key, p);
    }
    return p;
  };
}

/** 某個難度下，會掉這件東西的所有來源，機率高的在前 */
export function dropSources(data: DropData, target: DropTarget, opts: DropOptions, areas: Area[], monster: (id: string) => Monster | undefined): { named: NamedSource[]; areas: AreaSource[] } {
  const { diff } = opts;
  const chance = createDropCalculator(data, target, opts);
  const named: NamedSource[] = [];
  for (const n of data.named) {
    const level = n.lvl[diff]; const boss = !!monster(n.id)?.boss;
    const add = (tc: number | null, quest: boolean) => { const p = chance(tc, level, boss); if (p) named.push({ id: n.id, quest, area: n.area, level, p }); };
    add(n.tc[diff], false);
    if (n.quest && n.quest[diff] !== n.tc[diff]) add(n.quest[diff], true);
  }
  const rows: AreaSource[] = []; const same = new Map<string, AreaSource>();
  for (const a of areas) {
    if (data.noRandom[diff].includes(a.id)) continue;
    /** 清單裡最容易掉的那一種；kind＝一般、勇士、精英 */
    const best = (ids: string[], kind: 0 | 1 | 2) => Math.max(0, ...ids.map((id) => {
      const m = monster(id);
      // 普通難度與首領用怪物自己的等級，惡夢與地獄用場景等級；勇士加 2 級、精英加 3 級
      const level = diff === 0 || m?.boss ? m?.levels[diff] : a.mlvl[diff];
      return level ? chance(data.monsters[id]?.[kind][diff], level + [0, 2, 3][kind], m?.boss) : 0;
    }));
    const elites = data.noElite[diff].includes(a.id) ? [] : (diff === 0 && data.normalElite[a.id]) || a.mon[diff];
    const normal = best(a.mon[diff], 0); const champion = best(elites, 1); const unique = best(elites, 2);
    if (!normal && !champion && !unique) continue;
    const level = a.mlvl[diff] ?? 0;
    const key = [a.nameEn, a.act, level, normal, champion, unique].join('|');
    const row = same.get(key);
    if (row) row.count++;
    else { const r = { area: a.id, count: 1, level, normal, champion, unique }; same.set(key, r); rows.push(r); }
  }
  return { named: named.sort((x, y) => y.p - x.p), areas: rows.sort((x, y) => y.unique - x.unique || y.champion - x.champion || y.normal - x.normal) };
}
