/**
 * 職業角色圖像管理模組 (Character Class Images & Profiles)
 * 提供 8 大職業之官方規格高解析度角色形象立繪與頭像路徑。
 */

const CLASS_NORMALIZATION_MAP: Record<string, string> = {
  // IDs & English
  warlock: 'warlock',
  sorceress: 'sorceress',
  paladin: 'paladin',
  amazon: 'amazon',
  necromancer: 'necromancer',
  barbarian: 'barbarian',
  druid: 'druid',
  assassin: 'assassin',

  // Codes
  war: 'warlock',
  sor: 'sorceress',
  pal: 'paladin',
  ama: 'amazon',
  nec: 'necromancer',
  bar: 'barbarian',
  dru: 'druid',
  ass: 'assassin',

  // Chinese Names
  '術士': 'warlock',
  '魔法使': 'sorceress',
  '法師': 'sorceress',
  '聖騎士': 'paladin',
  '亞馬遜': 'amazon',
  '死靈法師': 'necromancer',
  '野蠻人': 'barbarian',
  '德魯伊': 'druid',
  '刺客': 'assassin',

  // Capitalized English
  Warlock: 'warlock',
  Sorceress: 'sorceress',
  Paladin: 'paladin',
  Amazon: 'amazon',
  Necromancer: 'necromancer',
  Barbarian: 'barbarian',
  Druid: 'druid',
  Assassin: 'assassin',
};

function resolveClassBase(idOrName: string): { prefix: string; id: string } | null {
  if (!idOrName) return null;
  const key = idOrName.toLowerCase().trim();
  const id = CLASS_NORMALIZATION_MAP[idOrName] || CLASS_NORMALIZATION_MAP[key] || 'sorceress';

  const env = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || './';
  const prefix = env.endsWith('/') ? env : `${env}/`;
  return { prefix, id };
}

/**
 * 職業立繪 <img> 的圖片屬性（public/images/classes/：160w 頭像縮圖、420w 行動版、640w 桌機卡片、834x470 原圖）。
 *
 * 順序一定要是 loading、sizes、srcSet、src（React 依屬性順序設定；全站的 <img> 都適用）。React 掛上 <img> 後會再設定一次同樣的 src；圖片若在那之前就開始下載：
 * - Firefox 會中止重抓，被中止的那次若正由 Service Worker 處理，就印出「A ServiceWorker intercepted the request and encountered an unexpected error」；
 * - WebKit（Safari）會連原圖與較小的尺寸一起下載，每張圖約多下載兩次。
 * src 排在 srcSet 前面時，若原圖還在 Firefox 的記憶體裡，就算有 loading="lazy" 也會立刻開始下載。
 */
export function classImageProps(idOrName: string, sizes: string) {
  const resolved = resolveClassBase(idOrName);
  const base = resolved && `${resolved.prefix}images/classes/${resolved.id}`;
  return {
    loading: 'lazy',
    sizes,
    srcSet: base ? `${base}-160.webp 160w, ${base}-420.webp 420w, ${base}-640.webp 640w, ${base}.webp 834w` : '',
    src: base ? `${base}.webp` : '',
    width: 834,
    height: 470,
    decoding: 'async',
  } as const;
}
