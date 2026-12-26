# 遊戲資料管線（S1）

由本機 D2R 安裝檔產生 `src/data/game/*.json`（結構化 modifier，繁中名稱）。不提交原始資料表，只提交模擬器所需的衍生子集。

## 步驟
1. 取得 CascLib（MIT，github.com/ladislav-zezula/CascLib），以 MSVC 連同 `casc_extract/ex.cpp` 編譯為 `ex.exe`（需連結 src 下 *.cpp、common、jenkins/lookup3.c、zlib/*.c、hashes/*.cpp、overwatch/{aes,apm,cmf}.cpp；advapi32 user32 wininet ws2_32）。
2. 唯讀抽取：
   - `ex.exe "<D2R 安裝目錄>" "*global\excel\*" <輸出根目錄>`
   - `ex.exe "<D2R 安裝目錄>" "*local\lng\strings*" <輸出根目錄>`
   - `ex.exe "<D2R 安裝目錄>" "*global\animdata.d2" <輸出根目錄>`（動畫影格數，攻速計算器用；沒抽就不會更新 animations.json，建置時會警告）
   - `ex.exe "<D2R 安裝目錄>" "*hd\global\excel\desecratedzones.json" <輸出根目錄>`（邪惡威脅區域的場景分組與等級規則，掉落表要用；規則和程式寫的不同時建置會停下來）
3. 產生：`D2R_BUILD=<遊戲版本> node scripts/data-pipeline/build_game_data.mjs <輸出根目錄> src/data/game`
   - 屬性組（`propertygroups.txt`）裡「全部生效」的代碼會展開成個別屬性，掉落時抽一條的寫成 `rollGroups.json`（各條機會不均等時另記權重 `chance`；百科標「隨機擇一」，配裝模擬器由使用者選抽到哪一條）；依等級增加的屬性超過存檔位元上限時會收斂並印出「超過存檔上限」。
   - 物品數值有兩套（3.4 起）：`node scripts/data-pipeline/build_non_ladder_values.mjs <舊版產出資料夾>` 比對舊版與新版的產出，把線上非天梯沿用的舊欄位寫成 `src/data/game/nonLadder.json`；網站的切換在 `src/data/valueSet.ts`。3.4 這次的舊版是 3.3.93847。下一版改動適用範圍不同時，先確認官方公告再決定要不要重產或刪掉這份檔案。
4. 稽核：`node scripts/data-pipeline/audit_game_data.mjs src/data/game [d2data/json 路徑]`
   - d2data（blizzhackers/d2data，同版號）作為獨立來源逐欄比對。
5. 與百科頁舊資料的差異（唯讀；舊資料已從主樹移除，需先取出：`git archive e5b3f02 src/data src/types | tar -x -C <舊資料資料夾>`）：`node scripts/data-pipeline/diff_legacy_vs_game.mjs <輸出資料夾> <舊資料資料夾>`
   - 輸出 `diff.json`（逐筆明細與「舊 id → 遊戲 id」對照）與 `appendix.md`；需要 `node_modules`（用 esbuild 打包舊資料與 `src/engine`）。
6. 百科頁資料層（`src/data/{uniqueItems,setItems,runewords,bases,runes,skills/*}.ts`）由 `src/data/game/*.json` 即時產生，沒有第二份資料。
   - 不在遊戲資料表裡、只能人工維護的內容放 `src/data/codex/overlay.json`：聖杯存檔與社群別名使用的舊 id、舊譯名、套裝件顯示順序、符文之語標籤、底材戰術備註、符文方塊配方、技能俗稱與戰術解析、遊戲公式沒有依據的舊協同。
   - `build_codex_overlay.mjs` 只用於首次由舊資料（commit e5b3f02）產生覆蓋層，之後直接編輯 JSON；`parity_codex_vs_legacy.mjs <舊資料資料夾>` 可重跑新舊逐行對照。
   - `scripts/enrich_bases.mjs` 會覆寫上述模組，已停用。
   - 驗證：`npm run test:engine`（含「百科頁資料層」區塊）、`npm test`（圖示解析與部位檢查）。

7. 暗金／套裝的物品圖：遊戲用 `invtransform`（色碼）替底材圖換色，另有專屬圖檔。額外抽 `*global\items\*` 與 `*global\palette\*`，跑 `python scripts/image-assets/render_item_art.py <global 資料夾> . --write` 補上站上缺的換色圖，再 `node scripts/image-assets/build_catalog_image_map.mjs`。細節與驗證方式見該腳本開頭。
   其中約 230 張（維達拉的突襲、岩羊皮、天堂之服、各色戒指與護身符、符文碎片咒符等）舊版調色盤換色的顏色與 D2R 實際不符，改以 HD 圖重畫：`python scripts/image-assets/render_hd_override.py <data\hd\global\ui\items> <參考圖資料夾> . --write`，清單在 `scripts/image-assets/hd_override_specs.json`，寫完再跑一次 `build_catalog_image_map.mjs`（參考圖是 d2r.world 同名換色圖，只取顏色分布、不進版控；render_item_art.py 不會覆寫已有的圖，所以這些圖不會被洗掉）。

8. HD 物品圖（網站實際顯示的圖；第 7 點的舊圖是載入失敗時的備援）：額外抽 `*hd*ui*items*.sprite`、`*hd\items\*.json`、`*globaldatahd.json`，跑 `python -I scripts/image-assets/build_item_hd.py <輸出根目錄>/data_data <excel 資料夾> . --write --report <報告.json>`，寫到 `public/images/items-hd/<分類>/<舊圖同名>.webp`。顏色由遊戲設定檔的換色參數計算，不需要參考圖。
   - 新增或改名舊圖後都要重跑，否則 `scripts/check_item_images.mjs` 會指出缺少的同名 HD 圖。前端對應規則在 `src/components/common/useItemArt.ts`。
   - 舊圖庫沒有的物品直接輸出成 `public/images/items/` 下的 WebP，再跑 `build_catalog_image_map.mjs`。

## 輸出
meta、itemtypes、skillNames／skillTabsEn（技能公開英文名；skillNames 另帶職業技能的 charClass）、skillCalc（技能計算式裡的 lnXY／dmXY 函式定義，來自遊戲 skillcalc.txt，引擎 `engine/calc.ts` 用它求值）、summons（召喚技能召喚的 31 種怪物的基礎值，來自 monstats.txt；技能的 summonId／petMax 在 skills.json）、monsters／areas（怪物圖鑑：monstats.txt 三個難度的等級與六種抗性，與 levels.txt 每個場景在各難度出現的怪物，`packs` 是各難度每場的精英與勇士隊數下限與上限；中文名取自 monsters.json／levels.json 字串）、affixes（魔法詞綴：magicprefix／magicsuffix／automagic 的前綴、後綴、自動詞綴，含物品等級範圍、等級需求、同組、權重、可出現與排除的物品類型、職業欄位；權重 0 或沒填、不會產生、沒有屬性的列不收；供詞綴寶典 `data/codex/magicAffixes.ts` 使用）、cube（方塊配方：cubemain.txt 的 157 個啟用配方，含輸入、輸出、物品等級欄與輸出屬性；網站不載入，只供測試對照手寫的方塊配方文字）、shrines（聖壇：shrines.txt 的 22 種聖壇，含效果、參數、持續影格、重置時間、最低場景等級與繁中名稱／提示語；不含空白的 None）、experience（經驗值表：experience.txt 的 0~99 級累計經驗，八個職業相同，不同時管線會停下來；ExpRatio 欄用途未驗證不收）、hireling（傭兵：hireling.txt 擴充版資料，每個類型有幾個等級檢查點與每級成長，引擎 `engine/mercenary.ts` 外推；完全相同的重複列合併）、bases（武器／防具／misc，含 nameEnUS 公開英文名、重擊／踢擊傷害、腰帶格數、堆疊上限）、uniques、sets、setItems、runewords、properties（modifier→stat 對映）、stats（itemstatcost 子集）、statStrings.zhTW（描述模板）、charstats、skills（240 招：繁中名稱與說明、樹／列／欄格位、前置、等級上限、魔力與傷害欄位、協同計算式）、skillTabs（技能樹繁中名稱）、inventory（紙娃娃座標）、uiCategories（拾取篩選器類別樹）、itemSkills（沒有職業的物品技能：印記、蜘蛛網、譫妄、生命連結的狀態持續影格與秒數，描述屬性時用）、animations（animdata.d2 中 7 個職業的攻擊 A1／A2 與施法 SC 動作，每種武器類別的 [影格數, 動畫速度]；`engine/attackSpeed.ts` 的攻速計算用，術士未收錄）、drops（掉落表：treasureclassex.txt 的精簡版，加上 itemratio.txt 的品質機率、每件暗金與套裝的底材／物品等級／稀有度、首領與有名字的精英、每種怪物在三個難度的一般／勇士／精英掉落表；`lib/drops.mjs` 產生，`engine/drops.ts` 計算「掉落地點與機率」用。3.3 版資料裡仍有空位的抽選照原樣保留，遊戲抽到空位就不掉）。

## 已知限制
- `Gethit-skill` 在 properties.txt 無定義；`Crafted *` 為 Rift 製作範本（其中 `Gelid-Affix5` 遊戲檔裡沒有對應的屬性組）。皆標示於稽核輸出，不當作一般暗金。
- 技能傷害與協同以 skills.txt 的欄位與計算式為準（src/engine/calc.ts 求值），已與術士 5 招 1–20 級的公開傷害表逐級比對一致；專精、抗性、光環與武器傷害尚未納入。
- SkillCategory 字串編號與 SkillPage 的對應：舊 7 職業相反（4−頁碼）、術士相同，已以技能內容核對並寫入 engine/skills.ts。
- modifier 的文字描述由 `src/engine/describe.ts` 依 descfunc／descpriority 渲染（`describeModifiers` 單一擲骰值、`describeRanges` 數值區間）；`dm`（衰減）公式未支援，標示為不支援。
