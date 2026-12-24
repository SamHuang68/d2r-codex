// 比對官方目前的遊戲版本與網站資料的版本（src/data/game/meta.json）。不同時開一則 GitHub issue 提醒更新資料，同一個版本只開一次。
// 用法：node scripts/check_game_version.mjs（live-check.yml 每天執行；在本機執行只印結果，不開 issue）
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const SOURCE = 'https://us.version.battle.net/v2/products/osi/versions'; // 戰網啟動器用的版本清單，osi＝暗黑破壞神 II：獄火重生

async function latest() {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(SOURCE, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const [head, ...rows] = (await res.text()).split(/\r?\n/).filter((l) => l && !l.startsWith('#')).map((l) => l.split('|'));
      const col = head.findIndex((h) => h.startsWith('VersionsName'));
      const v = rows.find((r) => r[0] === 'us')?.[col];
      if (!/^\d+(\.\d+)+$/.test(v ?? '')) throw new Error(`看不懂版本清單的格式：${JSON.stringify(v)}`);
      return v;
    } catch (e) {
      if (i === 3) throw new Error(`查不到遊戲版本（試了 3 次）：${e.message}`);
      await new Promise((r) => setTimeout(r, 10000));
    }
  }
}

const site = JSON.parse(fs.readFileSync('src/data/game/meta.json', 'utf8')).gameVersion;
const game = await latest();
console.log(`官方版本 ${game}，網站資料 ${site}`);
if (game === site) process.exit(0);

const title = `遊戲已更新到 ${game}，網站資料仍是 ${site}`;
if (!process.env.GITHUB_ACTIONS) { console.log(`（本機執行，不開 issue）${title}`); process.exit(0); }
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8', timeout: 60000 });
const known = JSON.parse(gh('issue', 'list', '--state', 'all', '--limit', '200', '--json', 'title')).some((x) => x.title.startsWith(`遊戲已更新到 ${game}，`));
if (known) console.log('這個版本已經開過 issue，不重複提醒。');
else console.log(gh('issue', 'create', '--assignee', process.env.GITHUB_REPOSITORY_OWNER, '--title', title, '--body', `官方版本清單（${SOURCE}）顯示遊戲版本是 ${game}，網站的物品、怪物與掉落資料取自 ${site}。\n\n版本號變動不一定代表數值有改。請先看官方更新說明；有改到數值時，用 \`scripts/data-pipeline/\` 重新產生資料。\n\n這則由每天執行的「Live site check」自動建立，同一個版本只會開一次。`));
