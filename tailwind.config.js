/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      // 石材與舊金：全站唯一色盤，與配裝模擬器（simulator/v2/d2skin.css）同一套語彙。
      // 稀有度與元素色只用在稀有度與元素；選取與操作用 gold；fire（餘燼）留給每頁最重要的動作。
      colors: {
        sanctuary: {
          950: '#0c0906',
          900: '#15110c',
          850: '#1e1912',
          800: '#2b2419',
          750: '#3b3224',
          700: '#4a3f2a',
          600: '#6b5a37',
          500: '#a09272',
          400: '#b0a487',
          300: '#cfc4a8',
          200: '#e0d6bd',
          100: '#ebe2cd',
        },
        d2: {
          unique: '#cdb87b',
          'unique-dark': '#8e7f53',
          set: '#46e046',
          'set-dark': '#2b8f2b',
          rare: '#ffff70',
          'rare-dark': '#a3a339',
          magic: '#9a9aff',
          'magic-dark': '#4b4b9b',
          rune: '#ffa64d',
          'rune-dark': '#9f5f1c',
          crafted: '#ffa64d',
          white: '#ffffff',
          socket: '#b9b2a2',
          gold: '#d2b877',
          blood: '#e5533f',
          fire: '#f0743c',
          cold: '#6cc8ff',
          lightning: '#ffe35a',
          poison: '#62e06f',
        },
        amber: { 100: '#f7ecc6', 200: '#f1da8c', 300: '#e5c983', 400: '#d9bd78', 500: '#c6a65c', 600: '#8a713c', 700: '#5a4c2f', 800: '#463a26', 900: '#33291a', 950: '#211a10' },
        emerald: { 100: '#d3f5d3', 200: '#b4ebb4', 300: '#8fe08f', 400: '#66d666', 500: '#3aa63a', 600: '#2b7a2b', 700: '#205a20', 800: '#183f18', 900: '#132c13', 950: '#0f1f0f' },
        cyan: { 100: '#d8f0ff', 200: '#b6e3ff', 300: '#93d6ff', 400: '#6cc8ff', 500: '#3b9fd8', 600: '#2a739e', 700: '#1f5474', 800: '#173c52', 900: '#112a39', 950: '#0c1a23' },
        purple: { 100: '#f0e4ff', 200: '#e2ccff', 300: '#d3b0ff', 400: '#c79bff', 500: '#9a6bd6', 600: '#6f4a9e', 700: '#523774', 800: '#3d2a55', 900: '#2c1f3c', 950: '#1b1424' },
      },
      // 線條另有一組色階，比同號底色柔和：850／800 分隔內容、750／700 描容器、600 給標題與可操作的邊
      borderColor: {
        sanctuary: { 850: '#1d1811', 800: '#292117', 750: '#352b1c', 700: '#423623', 600: '#5f4f31', 500: '#8f7d55' },
      },
      fontFamily: {
        // 標題字由 index.css 依語言切換：中文思源宋體 Black、英文 Cinzel
        diablo: ['var(--font-title)'],
        brand: ['Cinzel', 'Trajan Pro', 'Georgia', 'serif'],
        sans: ['"Noto Sans TC"', '"PingFang TC"', '"Microsoft JhengHei"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        // 不用等寬字：中文會掉到細明體。數字對齊靠 body 的 tabular-nums
        mono: ['"Noto Sans TC"', '"PingFang TC"', '"Microsoft JhengHei"', 'system-ui', 'sans-serif'],
      },
      // 選取框：只描一圈舊金，不發光
      boxShadow: {
        'glow-gold': 'inset 0 0 0 1px rgba(210, 184, 119, 0.35)',
        'glow-red': 'inset 0 0 0 1px rgba(240, 116, 60, 0.4)',
        'glow-green': 'inset 0 0 0 1px rgba(70, 224, 70, 0.3)',
        'glow-blue': 'inset 0 0 0 1px rgba(154, 154, 255, 0.35)',
        'd2-panel': '0 14px 34px -12px rgba(0, 0, 0, 0.85), inset 0 0 0 1px rgba(210, 184, 119, 0.15)',
      },
      // 字級走變數：全站最小 14px；配裝模擬器（.d2sim）在 index.css 保留原本的 12/14/16/18
      fontSize: {
        xs: ['var(--fs-xs)', { lineHeight: '1.5' }],
        sm: ['var(--fs-sm)', { lineHeight: '1.55' }],
        base: ['var(--fs-base)', { lineHeight: '1.6' }],
        lg: ['var(--fs-lg)', { lineHeight: '1.45' }],
        xl: ['1.25rem', { lineHeight: '1.35' }],
      },
      // 石材是方的：只有圓形元件用 full
      borderRadius: { sm: '1px', DEFAULT: '2px', md: '2px', lg: '2px', xl: '2px', '2xl': '2px', '3xl': '2px' },
    },
  },
  plugins: [
    // 使用者在系統設定要求減少動態效果時，關掉動畫、轉場與平滑捲動（WCAG 2.3.3）
    ({ addBase }) => addBase({
      '@media (prefers-reduced-motion: reduce)': {
        'html': { scrollBehavior: 'auto !important' },
        '*, *::before, *::after': {
          animationDuration: '0.01ms !important',
          animationIterationCount: '1 !important',
          transitionDuration: '0.01ms !important',
          scrollBehavior: 'auto !important',
        },
      },
    }),
  ],
}
