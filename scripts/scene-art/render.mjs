// 產生各頁場景畫：node scripts/scene-art/render.mjs [場景名…]
// 環境變數：OUT（輸出資料夾，預設 src/assets/scenes）、WIDTH、SPP（取樣數）、PNG=1（預覽用單張 PNG）
import fs from 'node:fs';
import { openRenderer, renderScene } from './engine.mjs';
import { SCENES } from './scenes.mjs';

const out = process.env.OUT || 'src/assets/scenes';
const width = Number(process.env.WIDTH || 1920); const spp = Number(process.env.SPP || 72);
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SCENES);
fs.mkdirSync(out, { recursive: true });
const { page, close } = await openRenderer();
let failed = 0;
for (const id of ids) {
  try {
    const outs = process.env.PNG ? [[width, 1, 'image/png']] : [[1920, 0.72, 'image/webp'], [1100, 0.7, 'image/webp']];
    const r = await renderScene(page, SCENES[id], { width, spp, outs });
    const names = process.env.PNG ? [`${id}.png`] : [`${id}.webp`, `${id}-1100.webp`];
    r.out.forEach((b, i) => fs.writeFileSync(`${out}/${names[i]}`, b));
    console.log(id, `${r.w}x${r.h}`, `編譯 ${(r.compile / 1000).toFixed(1)}s`, `共 ${(r.total / 1000).toFixed(1)}s`, r.out.map((b) => `${(b.length / 1024).toFixed(0)}KB`).join(' '), r.err ? `GL 錯誤 ${r.err}` : '');
  } catch (e) { failed++; console.error(id, '失敗：', e.message.slice(0, 1500)); }
}
await close();
process.exitCode = failed ? 1 : 0;
