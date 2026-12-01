// 檢查 src/utils/termAliases.ts 每條別名的來源，docs/term-aliases-provenance.md 依這份輸出整理。
// 用法：node scripts/audit_term_aliases.mjs [--ref <commit>] [--json] [--check]
//   --ref    要檢查的別名表版本（預設工作樹的檔案）；重建時對 4e7c20e（重建前的完整清單）執行
//   --json   輸出每條的判定與證據
//   --check  工作樹的別名表只要有一條不符合保留條件就失敗
// 保留條件（三項都要成立）：
//  1. 目標寫法存在於本專案由遊戲檔抽出的資料（src/data/game/*.json 的字串值；完全相同或為其中一段）。
//  2. 舊寫法是本專案自己的用字：git 歷史中 src/ 第一次加入這個舊寫法的 commit 不是提到參考網站（d2r.world）的 commit。
//  3. 舊寫法與目標寫法的對應在本專案歷史裡有證據（都必須來自不提參考網站的 commit）：
//     a. 站內用字更正：同一 commit、同一檔案，刪除行含舊寫法、新增行含目標寫法，且整個檔案裡舊寫法變少、目標寫法（不算舊寫法裡的那一段）變多；或
//     b. 本專案的舊文字在同一行（400 字以內）用舊寫法並附上目標的英文名（目標英文名取自遊戲資料中中文名等於目標的項目）。
// 別名表本身、社群別名表（itemQueryNormalizer.ts）與遊戲資料檔不算來源。只讀本機 git 歷史與資料檔，不連網。
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const args = process.argv.slice(2);
const ref = args.includes('--ref') ? args[args.indexOf('--ref') + 1] : undefined;
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 });

const ALIAS_FILE = 'src/utils/termAliases.ts';
const src = ref ? git('show', `${ref}:${ALIAS_FILE}`) : fs.readFileSync(ALIAS_FILE, 'utf8');
const listOf = (name) => {
  const m = src.match(new RegExp(`export const ${name}[^=]*=\\s*\\[([\\s\\S]*?)\\n\\];`));
  if (!m) throw new Error(`找不到 ${name}`);
  return [...m[1].matchAll(/\['([^']+)',\s*'([^']+)'\]/g)].map((x) => [x[1], x[2]]);
};
const lists = { LEGACY_TERM_ALIASES: listOf('LEGACY_TERM_ALIASES'), OLD_TRANSLATION_ALIASES: listOf('OLD_TRANSLATION_ALIASES') };
const pairs = Object.values(lists).flat();
const keyOf = (o, n) => `${o}\t${n}`;

// 1. 遊戲資料：所有字串值；中文名 → 英文名（同一筆資料的 name 與 nameEn／nameEnUS）
const gameStrings = []; const enOf = new Map();
const walk = (v) => {
  if (typeof v === 'string') { gameStrings.push(v); return; }
  if (!v || typeof v !== 'object') return;
  if (typeof v.name === 'string') for (const k of ['nameEn', 'nameEnUS']) if (typeof v[k] === 'string' && v[k]) (enOf.get(v.name) ?? enOf.set(v.name, new Set()).get(v.name)).add(v[k].toLowerCase());
  for (const k of Object.keys(v)) walk(v[k]);
};
for (const f of fs.readdirSync('src/data/game')) if (f.endsWith('.json')) walk(JSON.parse(fs.readFileSync(path.join('src/data/game', f), 'utf8')));
const exactGame = new Set(gameStrings); const gameText = gameStrings.join('\n');
const targetIn = (t) => (exactGame.has(t) ? 'exact' : gameText.includes(t) ? 'substring' : undefined);

// 2. 提到參考網站的 commit（移除參考網站內容的 4e7c20e 除外）
const REF_SITE = /d2r\.world|d2rw/i;
const refCommits = new Set(git('log', '--format=%H%x1f%B%x1e').split('\x1e').map((s) => s.trim()).filter(Boolean)
  .map((s) => s.split('\x1f')).filter(([, body]) => REF_SITE.test(body ?? '')).map(([h]) => h).filter((h) => !h.startsWith('4e7c20e')));

// 3. 掃描 src/ 的完整 git 歷史（由舊到新）
const EXCLUDE = [ALIAS_FILE, 'src/utils/itemQueryNormalizer.ts', 'src/data/game'];
// 英文名證據只看一般長度的行：壓成一行的 JSON 裡任何名稱都會同行出現，不能當作對應
const MAX_NAMED_LINE = 400;
const firstSeen = new Map(); const replaceCands = new Map(); const named = new Map();
await new Promise((resolve, reject) => {
  const p = spawn('git', ['log', '-p', '--reverse', '--no-renames', '--format=@@COMMIT %H %ad %s', '--date=short', '--', 'src', ...EXCLUDE.map((e) => `:(exclude)${e}`)]);
  const rl = readline.createInterface({ input: p.stdout, crlfDelay: Infinity });
  let commit; let file; let del = []; let add = [];
  const own = () => commit && !refCommits.has(commit.hash);
  const at = () => ({ hash: commit.hash, date: commit.date, file, subject: commit.subject });
  const flush = () => {
    if (own() && del.length && add.length) for (const [o, n] of pairs) {
      const k = keyOf(o, n);
      if (del.some((l) => l.includes(o)) && add.some((l) => l.includes(n) && !l.includes(o))) (replaceCands.get(k) ?? replaceCands.set(k, []).get(k)).push(at());
    }
    del = []; add = [];
  };
  rl.on('line', (line) => {
    if (line.startsWith('@@COMMIT ')) { flush(); const [, h, d, ...s] = line.split(' '); commit = { hash: h, date: d, subject: s.join(' ') }; return; }
    if (line.startsWith('diff --git ')) { flush(); return; }
    if (line.startsWith('+++ ')) { file = line.slice(6); return; }
    if (line.startsWith('--- ')) return;
    if (line.startsWith('-')) { del.push(line); return; }
    if (!line.startsWith('+')) return;
    add.push(line);
    let lower;
    for (const [o, n] of pairs) {
      if (!line.includes(o)) continue;
      if (!firstSeen.has(o)) firstSeen.set(o, at());
      const k = keyOf(o, n);
      if (own() && !named.has(k) && enOf.has(n) && line.length <= MAX_NAMED_LINE) { lower ??= line.toLowerCase(); if ([...enOf.get(n)].some((en) => lower.includes(en))) named.set(k, at()); }
    }
  });
  rl.on('close', () => { flush(); resolve(); }); p.on('error', reject);
});
// 更正候選再用整個檔案前後的出現次數確認（同一 commit 不相干的兩處修改不算）
const fileAt = new Map();
const show = (rev, file) => { const k = `${rev}:${file}`; if (!fileAt.has(k)) { try { fileAt.set(k, git('show', k)); } catch { fileAt.set(k, ''); } } return fileAt.get(k); };
const count = (s, t) => s.split(t).length - 1;
const targetCount = (s, o, n) => count(s, n) - (o.includes(n) ? count(s, o) * count(o, n) : 0);
const replaced = new Map();
for (const [k, cands] of replaceCands) {
  const [o, n] = k.split('	');
  const hit = cands.find((c) => { const before = show(`${c.hash}^`, c.file); const after = show(c.hash, c.file); return count(after, o) < count(before, o) && targetCount(after, o, n) > targetCount(before, o, n); });
  if (hit) replaced.set(k, hit);
}
const brief = (f) => (f ? { hash: f.hash.slice(0, 7), date: f.date, file: f.file, subject: f.subject } : null);

const rows = {};
for (const [name, list] of Object.entries(lists)) {
  rows[name] = list.map(([o, n]) => {
    const k = keyOf(o, n); const target = targetIn(n); const f = firstSeen.get(o);
    const reasons = [];
    if (!target) reasons.push('目標寫法不在遊戲資料');
    if (!f) reasons.push('舊寫法從未出現在本專案站內文字');
    else if (refCommits.has(f.hash)) reasons.push(`舊寫法首次出現於參考網站相關 commit ${f.hash.slice(0, 7)}`);
    else if (!replaced.has(k) && !named.has(k)) reasons.push('本專案歷史沒有舊寫法對應到目標寫法的證據');
    return { old: o, target: n, targetMatch: target ?? null, firstSeen: brief(f), replaced: brief(replaced.get(k)), named: brief(named.get(k)), keep: reasons.length === 0, reasons };
  });
}
const summary = Object.entries(rows).map(([name, rs]) => `${name}: ${rs.length} 條，符合 ${rs.filter((r) => r.keep).length}，不符合 ${rs.filter((r) => !r.keep).length}`);
if (args.includes('--json')) console.log(JSON.stringify({ ref: ref ?? 'worktree', refCommits: [...refCommits].map((h) => h.slice(0, 7)), rows }, null, 1));
else console.log(summary.join('\n'));
if (args.includes('--check')) {
  const bad = Object.values(rows).flat().filter((r) => !r.keep);
  for (const r of bad) console.error(`  ✗ ${r.old} → ${r.target}：${r.reasons.join('；')}`);
  if (bad.length) process.exitCode = 1;
}
