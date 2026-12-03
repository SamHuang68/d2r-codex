import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.argv[2] || 'http://127.0.0.1:4178/';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(new URL('en/planner/', base).href, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^Profiles/ }).click();
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Import Profile Text' });
  const status = page.locator('.d2-toast');
  const switchTo = async en => { await page.getByRole('button', { name: en ? /Switch to English/ : /Switch to Traditional Chinese/ }).first().click(); };
  const check = async (locator, expected) => { await locator.filter({hasText:expected}).waitFor(); assert.ok((await locator.innerText()).includes(expected)); };
  const roundTrip = async (locator, zh, en) => {
    await switchTo(false); await check(locator, zh);
    await switchTo(true); await check(locator, en);
    console.log(JSON.stringify({事件:'已顯示訊息雙向切換',繁中:zh,英文:en}));
  };
  for (const [text, expected] of [['{', 'Import failed: Invalid JSON'], ['{}', 'Import failed: Invalid format: this is not a profile exported by this simulator'], [JSON.stringify({ v: 1, name: '我的配裝', data: { classCode: 'sor', equipped: { ring1: { id: 'custom', custom: { baseCode: 'rin', name: '我的戒指', affixes: [{ code: 'hp', value: 'bad' }] } } } } }), 'Value for affix "hp" must be a finite number']]) {
    await input.fill(text);
    await page.getByRole('button', { name: 'Import This Profile', exact: true }).click();
    await page.waitForFunction(expected => document.querySelector('.d2-toast')?.textContent.includes(expected), expected);
    assert.ok(!/[\u3400-\u9fff]/u.test(await status.innerText()));
    await roundTrip(status, '匯入失敗：', expected);
  }
  const name = '我的配裝 Ω', itemName = '我的戒指 火焰';
  const profile = { v: 1, name, data: { classCode: 'sor', equipped: { ring1: { id: 'custom', custom: { baseCode: 'rin', name: itemName, affixes: [{ code: 'hp', value: 30 }] } } }, charms: [] } };
  await input.fill(JSON.stringify(profile));
  await page.getByRole('button', { name: 'Import This Profile', exact: true }).click();
  await page.waitForFunction(name => document.querySelector('.d2-toast')?.textContent === `Imported "${name}"`, name);
  await roundTrip(status, `已匯入「${name}」`, `Imported "${name}"`);
  const row = page.locator('li.d2-build').filter({ hasText: name });
  await row.getByRole('button', { name: 'Apply', exact: true }).click();
  assert.equal(await status.innerText(), `Applied: ${name}`);
  await roundTrip(status, `已套用：${name}`, `Applied: ${name}`);
  await page.getByRole('button',{name:'Copy Current Backup JSON',exact:true}).click();
  await check(status,'Copied export text');
  await roundTrip(status,'已複製','Copied export text');
  const strength=page.getByRole('textbox',{name:'Strength (enter total)',exact:true});
  await strength.fill('-1'); await strength.press('Enter'); await strength.press('Tab');
  const attrNote=page.locator('.d2-row.is-attr [role="status"]').first();
  await roundTrip(attrNote,'最低','Adjusted to minimum');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('d2sim.profiles.v1')));
  assert.equal(saved[0].name, name); assert.equal(saved[0].data.equipped.ring1.custom.name, itemName);
  await page.getByRole('button', { name: /Switch to Traditional Chinese/ }).first().click();
  await page.getByRole('button', { name: '匯入', exact: true }).click();
  await page.getByRole('textbox', { name: '匯入 Profile', exact: true }).fill('{');
  await page.getByRole('button', { name: '匯入這份 Profile', exact: true }).click();
  assert.equal(await status.innerText(), '匯入失敗：不是有效的 JSON');
  assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('d2sim.profiles.v1'))))[0].name, name);
  await switchTo(true);
  await page.getByRole('tab',{name:'Gear Library',exact:true}).click();
  await page.getByRole('button',{name:'Close Gear Library Window',exact:true}).click();
  await page.getByRole('textbox',{name:'Custom item name',exact:true}).fill(itemName);
  await page.getByRole('button',{name:'Save to Library',exact:true}).click();
  await roundTrip(status, `已存入「${itemName}」`, `Saved: ${itemName}`);
  await page.goto(new URL('en/grail/', base).href, { waitUntil: 'networkidle' });
  for (const [payload, expected] of [['{}', 'Restore failed: invalid file format.'], [JSON.stringify({grail:{obtainedItemIds:[]}}),'Restore failed: invalid file format.'], [JSON.stringify({ grail: {} }), 'Grail progress restored successfully!']]) {
    await page.locator('input[type="file"]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(payload) });
    const notice = page.getByRole('alert'); await notice.waitFor(); assert.equal(await notice.locator('p').innerText(), expected);
    await roundTrip(notice, expected.startsWith('Restore failed') ? '還原失敗：檔案格式不正確。' : '打寶進度備份成功還原！', expected);
    if(process.argv[3]) { await page.setViewportSize({width:390,height:844}); await page.screenshot({path:process.argv[3]}); await page.setViewportSize({width:1280,height:720}); }
    await notice.getByRole('button').click();
  }
  await page.goto(new URL('en/planner/',base).href);
  await page.getByRole('button',{name:'Legacy Build Notes ↗',exact:true}).click();
  await page.getByTitle('Delete current plan',{exact:true}).click();
  await roundTrip(page.getByRole('alert'),'至少需保留一個配裝方案。','At least one build plan must be kept.');
  await page.getByRole('alert').getByRole('button').click();
  await page.goto(new URL('en/skills/',base).href);
  await page.getByRole('button',{name:'Detailed List',exact:true}).click();
  const skillSearch=page.getByPlaceholder('Search Sorceress skills...', {exact:true});
  await skillSearch.fill('Ice Bolt'); await page.getByTitle('Add 1 pt',{exact:true}).click();
  await skillSearch.fill('Ice Blast'); await page.getByTitle('Add 1 pt',{exact:true}).click();
  await skillSearch.fill('Ice Bolt'); await page.getByTitle('Remove 1 pt',{exact:true}).click();
  await roundTrip(page.getByRole('alert'),'無法降為 0 點','Cannot reduce to 0 points: Ice Blast');
  await page.getByRole('alert').getByRole('button').click();
  await page.goto(new URL('en/planner/?build=invalid', base).href);
  await check(status,'Share link failed:');
  await roundTrip(status,'分享連結載入失敗：','Share link failed:');
  await page.getByRole('button',{name:/^Profiles/}).click();
  await page.getByRole('button',{name:'Save Current Setup',exact:true}).click();
  await roundTrip(status,'請先輸入 Profile 名稱','Please enter a profile name first');
  await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>new Promise((_resolve,reject)=>{window.rejectClipboard=()=>reject(new Error('驗證用拒絕'));})}});});
  await page.getByRole('button',{name:'Copy Build Summary',exact:true}).click();
  await switchTo(false); await page.evaluate(()=>window.rejectClipboard());
  await check(status,'無法複製（瀏覽器未授權）');
  await switchTo(true); await check(status,'Cannot copy: clipboard permission unavailable');
  await page.setViewportSize({width:390,height:844});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(new URL('en/mercenaries/',base).href);
  await page.evaluate(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='d2sim.draft.v1')throw new Error('驗證用儲存失敗');return original.call(this,key,value);};});
  await page.getByRole('button',{name:'⚡ Load Into Simulator',exact:true}).first().click();
  const mercNotice=page.getByRole('status');
  await roundTrip(mercNotice,'無法儲存：','Unable to save: local storage is blocked or full.');
  assert(!((await mercNotice.innerText()).includes('gear loaded!')));
  assert(page.url().endsWith('/en/mercenaries/'));

  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ 網址: base, 異常匯入: 3, 繁中錯誤保留: true, 名稱與存檔保留: true, 聖杯還原提示: 3, 頁面例外: errors }));
} finally { await browser.close(); }
