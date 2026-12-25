import type { Area, Diff, Monster } from '../data/codex/monsters';
import { effectiveMf } from './magicFind';

/**
 * 掉落機率：由遊戲的掉落表（drops.json，資料管線 lib/drops.mjs）算出「殺一隻至少掉一件」的機率。
 *
 * 規則（資料表 treasureclassex.txt、itemratio.txt、uniqueitems.txt、setitems.txt）：
 *  - 掉落表的 picks 是抽幾次；負數表示照順序把每一項各掉幾次，條件不成立的項目跳過、不佔次數。每次抽選可能落空（NoDrop），人數越多越不容易落空。
 *  - 一隻怪最多掉 6 件，滿了後面的抽選就不掉（女伯爵先掉裝備再掉符文，所以人多時符文反而少）。
 *  - 惡夢與地獄的一般怪與精英，掉落表會依怪物等級升到同組裡等級夠的最高一張；普通難度與首領不會。
 *  - 先決定底材，再依怪物等級、底材等級與尋寶率判定暗金、套裝；同底材有多件時依稀有度分配，物品等級比怪物高的不會掉。
 * 每次抽選的上限、升級與等級加成對照過公開的 1.10 版遊戲邏輯重建（D2MOO），數字用公開掉落計算器核對過。
 * 邪惡威脅區域（只算地獄）：怪物等級跟著開房者的等級走，見 terrorLevel；首領與少數精英另有掉落表，而且會依等級升級。用公開掉落計算器核對過。
 * 不含：先驅怪、精英的手下、寶箱，以及任務獎勵。
 */
export interface DropData {
  /** [基數, 除數, 下限]，依序是 一般底材、擴展／精華、職業專用、職業專用的擴展／精華 */
  ratio: Record<'unique' | 'set', [number, number, number][]>;
  /** [分組, 等級, picks, 暗金加成, 套裝加成, NoDrop, [項目, 權重, …]]；項目：數字＝另一張掉落表、'-'＝不查機率的東西、'+'＝同上但只在邪惡威脅區域掉、'_'＝同上但只在區域外掉 */
  tc: [number, number, number, number, number, number, (number | string)[]][];
  /** 自動分組（weap3、armo87…）裡的底材與權重 */
  auto: Record<string, [string, number][]>;
  /** 底材：[底材等級, ratio 的第幾組] */
  base: Record<string, [number, number]>;
  /** 每種底材的暗金／套裝：[遊戲編號, 物品等級, 稀有度, 只在地獄掉落] */
  uniques: Record<string, [number, number, number, 1?][]>;
  sets: Record<string, [number, number, number, 1?][]>;
  /** 首領與有名字的精英；quest＝任務期間（通常是第一次）擊殺的掉落表；tz＝在地獄的邪惡威脅區域裡另用的掉落表（沒有這個欄位的和平常一樣） */
  named: { id: string; name: string; nameEn: string; area: number; lvl: number[]; tc: (number | null)[]; quest?: (number | null)[]; tz?: number }[];
  /** 場景裡的隨機怪物：[一般, 勇士, 精英] 各三個難度 */
  monsters: Record<string, (number | null)[][]>;
  /** 不會隨機出現勇士與精英的場景，依難度分三份 */
  noElite: number[][];
  /** 普通難度的勇士與精英清單（和一般怪不同的場景才有） */
  normalElite: Record<string, string[]>;
  /** 隨便一隻精英是哪一種怪的機率，[普通, 惡夢與地獄]，順序同精英清單；沒列的場景每種機會相同 */
  eliteShare: Record<string, number[]>[];
  /** 要用鑰匙開門才能進的場景 */
  keyAreas: number[];
  /** areas.json 沒有的場景：[中文名, 英文名, 第幾章] */
  extraAreas: Record<string, [string, string, number]>;
  /** 邪惡威脅區域：每組一起受到威脅的場景，第一個是主要場景 */
  terrorZones: number[][];
}
export type DropTarget = { kind: 'unique' | 'set'; code: string; gameId: number } | { kind: 'rune'; code: string };
/** tz＝只看邪惡威脅區域，值是開房者的角色等級；只有地獄（diff 2）能用 */
export interface DropOptions { diff: Diff; players: number; mf: number; tz?: number }
/** 計算時用的掉落表、怪物等級、是不是首領 */
export type DropFrom = [tc: number | null | undefined, mlvl: number, boss: boolean];
/** 首領與有名字的精英；quest＝任務還沒完成時的掉落表 */
export interface NamedSource { id: string; quest: boolean; area: number; level: number; p: number; from: DropFrom }
/** 好幾種來源混在一起時，各自佔的比例 */
export type DropMix = [DropFrom, number][];
/**
 * 一個場景裡的隨機怪：每一類取最容易掉的那一種，0＝不會掉。count＝同名、同等級、機率也相同的場景有幾個（七座塔拉夏的古墓）。
 * avg＝隨便一隻精英的機率，依各種怪的出現比例平均；from＝各種精英與比例。清單裡常常只有一種能掉最高階的裝備，要比較場景時用 avg，不能用最容易掉的那一種
 */
export interface AreaSource { area: number; count: number; level: number; normal: number; champion: number; unique: number; avg: number; from: DropMix }

const MAX_DROPS = 6;
/** 邪惡威脅區域（地獄）的怪物等級：開房者的等級加 2，最高 96，但不會比原本低；勇士、精英再加 2、3 級。首領與有名字的精英是開房者等級加 5，最高 99 */
export const terrorLevel = (own: number, tz: number, bonus: number) => Math.max(own, Math.min(tz + 2, 96) + bonus);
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

/** 一張掉落表抽一次：[落空的機率, 抽中各項目的機率…]，後者和 items 的順序相同 */
function weights(noDrop: number, items: (number | string)[], players: number): number[] {
  let sum = 0;
  for (let k = 1; k < items.length; k += 2) sum += items[k] as number;
  const empty = noDropOf(noDrop, sum, players);
  return [empty / (sum + empty), ...items.filter((_, k) => k % 2).map((w) => (w as number) / (sum + empty))];
}

/** 依怪物等級升到同組裡等級夠的最高一張 */
function upgrade(data: DropData, i: number, mlvl: number): number {
  const [group, level] = data.tc[i];
  let best = i;
  if (group && level < mlvl) data.tc.forEach((r, j) => { if (r[0] === group && r[1] <= mlvl && r[1] > data.tc[best][1]) best = j; });
  return best;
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

  // 絕大多數項目只會「什麼都沒掉」或「掉一件」，用 [沒掉, 掉了別的] 兩個數字就夠，剩下的機率就是掉出目標。
  // 會抽好幾次的掉落表（首領、勇士、精英、女伯爵）沒有這個值，傳回 null
  const memo = new Map<string, [number, number] | null>();
  const nothing = opts.tz ? '_' : '+';
  const single = (item: number | string, mlvl: number, bonusU: number, bonusS: number): [number, number] | null => {
    if (item === nothing) return [1, 0];
    if (typeof item === 'string') { const s = share.get(item); return [0, s ? 1 - s * itemChance(data, target, mlvl, opts, bonusU, bonusS) : 1]; }
    const [, , picks, u, s, noDrop, items] = data.tc[item];
    if (picks !== 1) return null;
    const bU = Math.max(bonusU, u); const bS = Math.max(bonusS, s);
    const key = `${item},${mlvl},${bU},${bS}`;
    let out = memo.get(key);
    if (out === undefined) {
      const [empty, ...w] = weights(noDrop, items, opts.players);
      out = w.reduce<[number, number] | null>((acc, x, k) => {
        const one = acc && single(items[k * 2], mlvl, bU, bS);
        return acc && one && [acc[0] + x * one[0], acc[1] + x * one[1]];
      }, [empty, 0]);
      memo.set(key, out);
    }
    return out;
  };

  /** 目前狀態 v，再掉一個項目之後的狀態 */
  const drop = (v: State, item: number | string, mlvl: number, bonusU: number, bonusS: number): State => {
    const one = single(item, mlvl, bonusU, bonusS);
    if (one) return v.map((x, k) => (k < MAX_DROPS ? x * one[0] : x) + (k ? v[k - 1] * one[1] : 0));
    const [, , picks, u, s, noDrop, items] = data.tc[item as number];
    const next = (x: State, k: number) => drop(x, items[k * 2], mlvl, Math.max(bonusU, u), Math.max(bonusS, s));
    if (picks < 0) {
      let left = -picks;
      for (let k = 0; k * 2 < items.length; k++) if (items[k * 2] !== nothing) for (let n = items[k * 2 + 1] as number; n > 0 && left > 0; n--, left--) v = next(v, k);
      return v;
    }
    const [empty, ...w] = weights(noDrop, items, opts.players);
    for (let n = 0; n < picks; n++) {
      const parts = w.map((_, k) => next(v, k));
      v = v.map((x, j) => x * empty + w.reduce((a, y, k) => a + y * parts[k][j], 0));
    }
    return v;
  };

  /** boss＝monstats 標成首領的怪物，掉落表不升級。同一種怪會在很多場景出現，算過的直接沿用 */
  const done = new Map<string, number>();
  return (tc: number | null | undefined, mlvl: number, boss = false): number => {
    if (tc === null || tc === undefined) return 0;
    const key = `${tc},${mlvl},${boss}`;
    let p = done.get(key);
    if (p === undefined) {
      const start: State = [1, ...Array<number>(MAX_DROPS).fill(0)];
      p = 1 - drop(start, opts.diff > 0 && !boss ? upgrade(data, tc, mlvl) : tc, mlvl, 0, 0).reduce((a, x) => a + x, 0);
      if (p < 1e-12) p = 0;
      done.set(key, p);
    }
    return p;
  };
}

export type ItemTarget = Extract<DropTarget, { gameId: number }>;
/**
 * 一次看整份清單：打倒一隻，平均會掉出幾件清單裡的東西（各件機率的總和）。
 * 規則與 createDropCalculator 相同；差別是只走一次掉落表，記下每種底材平均掉幾件，再乘上清單裡各件的機率，幾百件一起算也不必逐件重算。
 * 費時的部分只和 opts 有關，清單裡勾掉幾件之後用 pick 重新加總即可。
 * 同一件掉兩次會算兩次，所以比「至少掉一件」的機率略高：機率越高差越多，地獄 1 人最多 0.9%，普通難度的低階物品配高尋寶率可到 6%，不影響排名。
 */
export function createListCalculator(data: DropData, targets: ItemTarget[], opts: DropOptions) {
  const byBase = new Map<string, ItemTarget[]>();
  for (const t of targets) { const l = byBase.get(t.code); if (l) l.push(t); else byBase.set(t.code, [t]); }
  /** 分組或單一底材裡，清單有的底材與它佔的比例 */
  const basesOf = new Map<string, [string, number][]>([...byBase.keys()].map((c) => [c, [[c, 1]]]));
  for (const [group, list] of Object.entries(data.auto)) {
    const sum = list.reduce((a, x) => a + x[1], 0);
    const mine = list.filter(([c]) => byBase.has(c)).map(([c, w]): [string, number] => [c, w / sum]);
    if (mine.length) basesOf.set(group, mine);
  }

  /** 項目,暗金加成,套裝加成 → 平均掉幾件 */
  type Leaves = Map<string, number>;
  const into = (to: Leaves, from: Leaves, x: number) => { for (const [k, v] of from) to.set(k, (to.get(k) ?? 0) + v * x); };
  // 只抽一次的掉落表：[落空的機率, 各底材的機率]；會抽好幾次的傳回 null
  const memo = new Map<string, [number, Leaves] | null>();
  const nothing = opts.tz ? '_' : '+';
  const single = (item: number | string, bonusU: number, bonusS: number): [number, Leaves] | null => {
    if (item === nothing) return [1, new Map()];
    if (typeof item === 'string') return [0, new Map(basesOf.has(item) ? [[`${item},${bonusU},${bonusS}`, 1]] : [])];
    const [, , picks, u, s, noDrop, items] = data.tc[item];
    if (picks !== 1) return null;
    const bU = Math.max(bonusU, u); const bS = Math.max(bonusS, s);
    const key = `${item},${bU},${bS}`;
    let out = memo.get(key);
    if (out === undefined) {
      const [empty, ...w] = weights(noDrop, items, opts.players);
      out = [empty, new Map()];
      for (let k = 0; k < w.length && out; k++) {
        const one = single(items[k * 2], bU, bS);
        if (one) { out[0] += w[k] * one[0]; into(out[1], one[1], w[k]); } else out = null;
      }
      memo.set(key, out);
    }
    return out;
  };
  /** v[k]＝「已經掉了 k 件」的機率；滿 6 件之後就不再掉。x＝走到這裡的機率，傳回掉完之後的 v */
  const drop = (v: State, item: number | string, bonusU: number, bonusS: number, got: Leaves, x: number): State => {
    const one = single(item, bonusU, bonusS);
    if (one) {
      into(got, one[1], x * v.slice(0, MAX_DROPS).reduce((a, y) => a + y, 0));
      return v.map((y, k) => (k < MAX_DROPS ? y * one[0] : y) + (k ? v[k - 1] * (1 - one[0]) : 0));
    }
    const [, , picks, u, s, noDrop, items] = data.tc[item as number];
    const next = (y: State, k: number, p: number) => drop(y, items[k * 2], Math.max(bonusU, u), Math.max(bonusS, s), got, p);
    if (picks < 0) {
      let left = -picks;
      for (let k = 0; k * 2 < items.length; k++) if (items[k * 2] !== nothing) for (let n = items[k * 2 + 1] as number; n > 0 && left > 0; n--, left--) v = next(v, k, x);
      return v;
    }
    const [empty, ...w] = weights(noDrop, items, opts.players);
    for (let n = 0; n < picks; n++) {
      const parts = w.map((p, k) => next(v, k, x * p));
      v = v.map((y, j) => y * empty + w.reduce((a, p, k) => a + p * parts[k][j], 0));
    }
    return v;
  };

  const leaves = new Map<number, Leaves>();
  const topOf = (tc: number, mlvl: number, boss: boolean) => (opts.diff > 0 && !boss ? upgrade(data, tc, mlvl) : tc);
  /** 這張掉落表平均掉出哪些底材、各幾件（和怪物等級無關，所以只算一次） */
  const leavesOf = (tc: number, mlvl: number, boss: boolean): Leaves => {
    const top = topOf(tc, mlvl, boss);
    let got = leaves.get(top);
    if (!got) { got = new Map(); drop([1, ...Array<number>(MAX_DROPS).fill(0)], top, 0, 0, got, 1); leaves.set(top, got); }
    return got;
  };
  /** 算過的來源裡，至少有一個會掉的 */
  const reachable = new Set<ItemTarget>();
  /** 掉出這種底材時，清單裡各件的機率 */
  const chances = new Map<string, [ItemTarget, number][]>();
  const chanceOf = (leaf: string, mlvl: number): [ItemTarget, number][] => {
    const key = `${leaf},${mlvl}`;
    let out = chances.get(key);
    if (!out) {
      const [item, bU, bS] = leaf.split(',');
      out = basesOf.get(item)!.flatMap(([code, share]) => byBase.get(code)!.map((t): [ItemTarget, number] => [t, share * itemChance(data, t, mlvl, opts, +bU, +bS)])).filter(([, p]) => p > 0);
      for (const [t] of out) reachable.add(t);
      chances.set(key, out);
    }
    return out;
  };

  /** 先把一個來源要用的表算好（結果會留著），讓呼叫端可以分段執行 */
  const prime = (...[tc, mlvl, boss]: DropFrom) => { if (tc !== null && tc !== undefined) for (const leaf of leavesOf(tc, mlvl, boss).keys()) chanceOf(leaf, mlvl); };
  /** 只看清單裡的一部分（例如還沒收集到的） */
  const pick = (wanted: ReadonlySet<ItemTarget>) => {
    const sums = new Map<string, number>(); const totals = new Map<string, number>();
    /** 打倒一隻，平均掉幾件 */
    const total = (tc: number | null | undefined, mlvl: number, boss = false): number => {
      if (tc === null || tc === undefined) return 0;
      const id = `${tc},${mlvl},${boss}`;
      let p = totals.get(id);
      if (p !== undefined) return p;
      p = 0;
      for (const [leaf, n] of leavesOf(tc, mlvl, boss)) {
        const key = `${leaf},${mlvl}`;
        let sum = sums.get(key);
        if (sum === undefined) { sum = chanceOf(leaf, mlvl).reduce((a, [t, x]) => (wanted.has(t) ? a + x : a), 0); sums.set(key, sum); }
        p += n * sum;
      }
      totals.set(id, p);
      return p;
    };
    /** 打倒一隻，每一件平均掉幾件，多的在前（掉不出來的不列） */
    const each = (mix: DropMix): [ItemTarget, number][] => {
      const out = new Map<ItemTarget, number>();
      // 升級後是同一張表的先合併，再逐件算
      const same = new Map<string, [number, number, number]>();
      for (const [[tc, mlvl, boss], w] of mix) if (tc !== null && tc !== undefined) { const top = topOf(tc, mlvl, boss); const key = `${top},${mlvl}`; same.set(key, [top, mlvl, (same.get(key)?.[2] ?? 0) + w]); }
      for (const [top, mlvl, w] of same.values()) for (const [leaf, n] of leavesOf(top, mlvl, true)) for (const [t, p] of chanceOf(leaf, mlvl)) if (wanted.has(t)) out.set(t, (out.get(t) ?? 0) + n * p * w);
      return [...out].sort((a, b) => b[1] - a[1]);
    };
    return { total, each };
  };
  return { prime, pick, reachable };
}

/** 某個難度下，會掉這件東西的所有來源，機率高的在前 */
export function dropSources(data: DropData, target: DropTarget, opts: DropOptions, areas: Area[], monster: (id: string) => Monster | undefined): { named: NamedSource[]; areas: AreaSource[] } {
  return rankSources(data, createDropCalculator(data, target, opts), opts, areas, monster);
}

/** 用同一個計算方式把首領與場景都算過一遍，高的在前 */
export function rankSources(data: DropData, chance: (tc: number | null | undefined, mlvl: number, boss?: boolean) => number, { diff, tz }: Pick<DropOptions, 'diff' | 'tz'>, areas: Area[], monster: (id: string) => Monster | undefined): { named: NamedSource[]; areas: AreaSource[] } {
  const named: NamedSource[] = [];
  const zones = tz ? new Set(data.terrorZones.flat()) : null;
  /** 邪惡威脅區域裡，首領的掉落表也會升級 */
  const bossTc = (id: string) => !tz && !!monster(id)?.boss;
  for (const n of data.named) {
    if (zones && !zones.has(n.area)) continue;
    const level = tz ? terrorLevel(n.lvl[diff], tz, 3) : n.lvl[diff]; const boss = bossTc(n.id);
    const add = (tc: number | null, quest: boolean) => { const p = chance(tc, level, boss); if (p) named.push({ id: n.id, quest, area: n.area, level, p, from: [tc, level, boss] }); };
    add((tz && n.tz) || n.tc[diff], false);
    if (!tz && n.quest && n.quest[diff] !== n.tc[diff]) add(n.quest[diff], true);
  }
  const rows: AreaSource[] = []; const same = new Map<string, AreaSource>();
  for (const a of areas) {
    if (zones && !zones.has(a.id)) continue;
    /** 清單裡每一種怪的掉落表與等級；kind＝一般、勇士、精英 */
    const all = (ids: string[], kind: 0 | 1 | 2): DropFrom[] => ids.map((id) => {
      const m = monster(id);
      // 普通難度與首領用怪物自己的等級，惡夢與地獄用場景等級；勇士加 2 級、精英加 3 級
      const level = diff === 0 || m?.boss ? m?.levels[diff] : a.mlvl[diff];
      if (!level) return [null, 0, false];
      const bonus = [0, 2, 3][kind];
      return [data.monsters[id]?.[kind][diff], tz ? terrorLevel(level + bonus, tz, bonus) : level + bonus, bossTc(id)];
    });
    const best = (from: DropFrom[]) => Math.max(0, ...from.map((f) => chance(...f)));
    const elites = data.noElite[diff].includes(a.id) ? [] : (diff === 0 && data.normalElite[a.id]) || a.mon[diff];
    const uniques = all(elites, 2);
    const normal = best(all(a.mon[diff], 0)); const champion = best(all(elites, 1)); const unique = best(uniques);
    const share = data.eliteShare[Math.min(diff, 1)][a.id];
    const sum = share?.reduce((x, y) => x + y, 0) ?? uniques.length;
    const mix = uniques.map((f, k): DropMix[0] => [f, (share?.[k] ?? 1) / sum]);
    // 只加總和第一種的差：各種怪機率相同時結果剛好就是那個值，同分的場景不會被浮點誤差排出先後
    const first = uniques.length ? chance(...uniques[0]) : 0;
    const avg = mix.reduce((x, [f, w]) => x + (chance(...f) - first) * w, first);
    if (!normal && !champion && !unique) continue;
    const level = tz ? terrorLevel(a.mlvl[diff] ?? 0, tz, 0) : a.mlvl[diff] ?? 0;
    const key = [a.nameEn, a.act, level, normal, champion, unique, avg].join('|');
    const row = same.get(key);
    if (row) row.count++;
    else { const r: AreaSource = { area: a.id, count: 1, level, normal, champion, unique, avg, from: mix }; same.set(key, r); rows.push(r); }
  }
  return { named: named.sort((x, y) => y.p - x.p), areas: rows.sort((x, y) => y.unique - x.unique || y.champion - x.champion || y.normal - x.normal) };
}
