import meta from './game/meta.json';
import type { Lang } from '../utils/routes';

export interface AboutSectionData {
  id: 'unofficial' | 'data' | 'images' | 'original';
  title: string;
  paragraphs: string[];
}

/**
 * 資料來源與版權聲明頁（SourcesPage）及建置時 <noscript> 摘要（staticSummaries）共用的單一文字來源。
 * 修改此處會同時更新互動頁面與靜態 HTML，避免兩邊內容不一致。
 */
export const getAboutSections = (lang: Lang): AboutSectionData[] => {
  const isEn = lang === 'en';
  return [
    {
      id: 'unofficial',
      title: isEn ? 'Unofficial fan site' : '非官方聲明',
      paragraphs: isEn
        ? [
            'Diablo, Diablo II: Resurrected and their characters, items, names, artwork and music are trademarks and copyrights of Blizzard Entertainment, Inc. This site is not affiliated with, authorized by or endorsed by Blizzard Entertainment.',
            'This is a non-commercial fan project: no sales and no ads. Your progress and settings stay in your own browser; the site only uses Cloudflare\'s anonymous traffic analytics, the Chinese title font (Noto Serif TC, SIL Open Font License) is hosted here and the English title font is served by Google Fonts.',
          ]
        : [
            '暗黑破壞神（Diablo）、暗黑破壞神 II：獄火重生（Diablo II: Resurrected）及其角色、物品、名稱、圖像與音樂，其商標與著作權屬於暴雪娛樂（Blizzard Entertainment, Inc.）。本站與暴雪娛樂沒有任何隸屬、授權或背書關係，不是官方網站。',
            '本站為非營利的玩家整理，不販售任何商品、不放廣告。你的進度與設定只存在自己的瀏覽器；網站只使用 Cloudflare 的匿名流量統計，中文標題字型（思源宋體，SIL 開放字型授權）存放在本站，英文標題字型來自 Google Fonts。',
          ],
    },
    {
      id: 'data',
      title: isEn ? 'Data sources' : '資料來源',
      paragraphs: isEn
        ? [
            `Stats, names and recipes are mainly generated from the game's data tables (game data version ${meta.gameVersion}, built ${meta.generatedAt}); Chinese wording follows the in-game Traditional Chinese strings.`,
            'The item changes on the Patch Changes page (patches 3.3 and 3.4) are compiled from the d2db.net article "Ladder Season 15 & 16 Item Changes"; patch 3.4 values were checked against the game files. Item pages and the build planner use the new values by default; they apply only to Online Ladder and Offline in "Reign of the Warlock", so Online Non-Ladder players can switch to the old values.',
            'Farming tips, builds and tactics summarize common community practice and are for reference only; the game itself is authoritative.',
          ]
        : [
            `數值、名稱與配方主要由遊戲的資料表產生（遊戲資料版本 ${meta.gameVersion}，${meta.generatedAt} 產生），中文用字對照遊戲內的繁體中文字串。`,
            '「版本改動」頁的物品改動（3.3、3.4 版）整理自 d2db.net 的文章〈Ladder Season 15 & 16 Item Changes〉，3.4 版的數值已和遊戲檔案核對。物品頁與配裝模擬器預設用新值；新值只適用於《術士軍臨》的線上天梯與離線模式，玩線上非天梯可以切換成舊值。',
            '打寶建議、流派與戰術說明是玩家社群的常見做法整理，只供參考；與遊戲實際行為不同時，以遊戲為準。',
          ],
    },
    {
      id: 'images',
      title: isEn ? 'Image sources' : '圖片來源',
      paragraphs: isEn
        ? [
            'Item images are in-game item graphics hosted on this site. Items without a matching graphic show a styled placeholder instead. Copyright in these images belongs to Blizzard Entertainment; this site claims no rights to them.',
            'This is a fan page. All rights belong to Blizzard Entertainment.',
          ]
        : [
            '物品圖片為存放在本站的遊戲內物品圖；沒有對應圖片的物品改顯示文字佔位。這些圖片的著作權屬於暴雪娛樂，本站不主張任何權利。',
            '本站為粉絲網站（fan page），一切權利歸暴雪娛樂所有。',
          ],
    },
    {
      id: 'original',
      title: isEn ? 'Original content' : '原創內容',
      paragraphs: isEn
        ? [
            'The site icon and ambient music are original to this site: the site icon is a hand-drawn vector and the music is synthesized in real time, not the game soundtrack. Topic icons in the navigation and page titles use in-game item, shrine and character artwork, which remains the property of its rights holder.',
            'The scene paintings at the top of each page, the metal frames and the stone textures are also original: they are rendered by a program written for this site, and are not screenshots or artwork from the game.',
          ]
        : [
            '網站圖示與背景氛圍音樂為本站原創：網站圖示是自行繪製的向量圖，音樂由程式即時合成，不是遊戲原聲帶。導覽列與各頁標題的主題圖示使用遊戲內的物品、聖壇與角色圖樣，版權屬於原權利人。',
            '各頁頂端的場景畫、金屬邊框與石材紋理也是本站原創：由本站自己寫的程式算圖產生，不是遊戲畫面或遊戲美術圖。',
          ],
    },
  ];
};

export const getAboutHeader = (lang: Lang) => ({
  title: lang === 'en' ? 'Sources & Copyright Notice' : '資料來源與版權聲明',
  desc: lang === 'en'
    ? 'This is an unofficial, fan-made reference. The notes below explain where content and images come from and who owns them.'
    : '本站是玩家自製的非官方速查手冊。以下說明內容與圖片的來源與權利歸屬。',
  footerNote: lang === 'en'
    ? 'Last updated with the game data version shown above.'
    : '內容隨上方的遊戲資料版本更新。',
});
