# 交接單：用新版遊戲檔案更新基本資料（給本機 session）

雲端 session 讀不到本機的 D2R 安裝檔（本機是 Windows，不提供給雲端 session），所以更新基本資料要在有遊戲檔案的電腦上做。這份是照著做的清單。

## 背景
- 目前基本資料版本：**3.4.95032**（`src/data/game/meta.json`，2026-12-24 套用）。`npm run check:patches`：3.4 為 24／24、3.3 為 12／12。
- 3.4 的新值只適用於《術士軍臨》的線上天梯與離線模式，線上非天梯沿用舊值，所以多一份 `nonLadder.json`（見 README 步驟 3）。
- 下面的步驟是下次改版沿用的清單。

## 步驟
1. **確認安裝的遊戲版本**夠新。看遊戲資料夾 `.build.info` 的版本號，就是 `D2R_BUILD`；安裝版還沒更新，抽出來的資料表就不會有新數值。
2. 照 `scripts/data-pipeline/README.md` 的「步驟」做：用 `ex.exe` 唯讀抽取 `*global\excel\*`、`*local\lng\strings*` 與 `*global\animdata.d2`，再
   `D2R_BUILD=<版本號> node scripts/data-pipeline/build_game_data.mjs <抽取根目錄> src/data/game`
3. 稽核：`node scripts/data-pipeline/audit_game_data.mjs src/data/game`（有同版號的 d2data 可當第二來源）。
4. 在**新分支**上看差異（`git diff --stat src/data/game`），然後依序跑：
   - `npm run lint`、`node scripts/check_data_i18n.mjs`、`node scripts/test_item_taxonomy.mjs`
   - `npm run test:engine`（若「資料筆數」類斷言因新增項目而失敗，是預期的，更新數字前先確認新增項目合理）、`npm test`
   - `npm run check:patches`：看 3.4 的 24 筆進來幾筆；沒進來的是資料表裡還沒有，或 `expect` 字串與資料寫法不同（要看實際資料再調整 `expect`，不要硬改資料去迎合）。
   - `npm run build && node scripts/check_static_links.mjs && node scripts/check_chunk_cycles.mjs`
5. 新增的暗金／套裝／符文之語需要：覆蓋層 id（`src/data/codex/overlay.json`，沒有的會用穩定 slug，聖杯存檔相容）、物品圖（`node scripts/image-assets/build_catalog_image_map.mjs` 重新產生對照表，`node scripts/check_item_images.mjs` 會檢查缺圖）、必要的英文對照（`check_data_i18n.mjs` 會列出缺的）。
6. 開 PR（CI 會跑冒煙測試與靜態頁檢查）；**只提交衍生的 `src/data/game/*.json`，不提交抽出來的原始資料表**。

## 套用完成後
- 同步改掉寫死版本說明的文字：`DataVersionNote.tsx`、`PatchChangeNote.tsx`、`PatchNotes.tsx`、`aboutCopy.ts`、`staticItemPages.ts`、`patchNotes.ts` 檔頭。
- 各頁標註的遊戲版本號（`DropSources`、`RuneFarmingGuide`、`AffixCompendium`、`ExperienceTable`、`MercenaryStats`、`MonsterCompendium`、`ShrineCompendium`）：先確認該頁引用的資料表已隨新版更新或逐位元組相同，再改版本號。
- `meta.json` 的 `gameVersion` 會自動顯示在資料來源頁、頁尾與版本改動頁。

## 備註：Mania／Hysteria 不是缺口
文章用遊戲內公開英文名：Hustle（護甲，Runeword171）＝**Hysteria／歇斯底里**，Hustle（武器，Runeword172）＝**Mania／狂躁**。本站把它們合併成一筆（`/runewords/hustle/`），版本改動頁已用別名（`RUNEWORD_ALIASES`）對到那一筆。
