// 配裝模擬器有自己的樣式（d2skin.css，都在 .d2sim 底下），但站上 index.css 的同名 class 仍會套到它身上，蓋掉它沒寫的屬性。
// 新增 class 時若不小心同名，模擬器的版面會壞掉而且型別檢查看不出來，所以在這裡擋下。
// 用法：node scripts/check_css_names.mjs
import fs from 'node:fs';

const names = (file) => new Set(fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(/\.d2-[a-z0-9-]+/g));
const known = new Set(['.d2-bar', '.d2-btn', '.d2-check', '.d2-field', '.d2-tip']); // 兩邊都有，模擬器已就此調整過
const site = names('src/index.css');
const clash = [...names('src/components/simulator/v2/d2skin.css')].filter((n) => site.has(n) && !known.has(n));
if (clash.length) {
  console.error(`index.css 與配裝模擬器的 d2skin.css 有同名的 class：${clash.join('、')}。請把其中一邊改名。`);
  process.exit(1);
}
console.log('index.css 與配裝模擬器的樣式沒有新的同名 class');
