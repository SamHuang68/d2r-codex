// 種族徽記：站上沒有合適圖片的怪物種族，用自行繪製的圖樣刻在石板上。圖樣是 100×100 的 SVG。
// 產生：node scripts/scene-art/emblems.mjs → public/images/monsters/prints/e-<名稱>.webp（240px）與 -s.webp（96px）
// PREVIEW=檔名 只輸出圖樣總覽，不算圖。
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { openRenderer, renderScene } from './engine.mjs';

const mirror = (d) => `<g>${d}</g><g transform="matrix(-1 0 0 1 100 0)">${d}</g>`;
const line = (d, w) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d) => `<path d="${d}" fill="#fff" fill-rule="evenodd"/>`;
const cut = (d) => `<path d="${d}" fill="#000"/>`;

export const EMBLEMS = {
  // 頭骨：骷髏與不死法師
  skull: fill('M50 12C28 12 17 27 17 45c0 10 4 17 10 22 2 2 3 4 3 7v6c0 3 2 5 5 5h30c3 0 5-2 5-5v-6c0-3 1-5 3-7 6-5 10-12 10-22 0-18-11-33-33-33Z')
    + cut('M36 41c-8 0-12 5-11 11s6 9 12 8 9-6 8-11-4-8-9-8ZM64 41c8 0 12 5 11 11s-6 9-12 8-9-6-8-11 4-8 9-8ZM50 58l-5 10h10ZM40 74h2.5v12H40ZM48.7 74h2.6v12h-2.6ZM57.5 74H60v12h-2.5Z'),
  // 破土的手：殭屍
  hand: fill('M36 92c2-12-2-19-9-26l9-9 28 0 7 5c-5 9-8 18-7 30Z') + line('M31 66 19 55 13 43M40 60 34 40 24 26M50 58 49 34 43 13M60 59 63 37 67 17M67 66 77 52 86 41', 7) + [[19, 55], [34, 40], [49, 34], [63, 37], [77, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.500" fill="#fff"/>`).join('') + ['M9 44l3-12 6 9Z', 'M20 28l0-13 9 9Z', 'M39 14l1-12 8 10Z', 'M63 17l7-11 2 13Z', 'M82 39l11-7-3 12Z'].map(fill).join('')
    + line('M12 92h76', 4),
  // 安卡：木乃伊與解包者
  ankh: line('M50 48v42M27 55h46', 11) + '<ellipse cx="50" cy="29" rx="14" ry="18" fill="none" stroke="#fff" stroke-width="10"/>',
  // 部落面具：屠殺者（法塔什）、小惡鬼
  mask: fill('M50 24c20 0 27 8 26 23-1 21-12 42-26 45-14-3-25-24-26-45-1-15 6-23 26-23Z')
    + mirror(line('M44 20 39 6M34 23 24 10M26 31 13 22', 5)) + mirror(cut('M30 45c5-5 13-4 17 3-6 5-13 4-17-3Z')) + cut('M50 48l-5 17h10ZM36 72c9-5 19-5 28 0-4 8-9 11-14 11s-10-3-14-11Z') + fill('M42 71l3 6 3-6ZM52 71l3 6 3-6Z'),
  // 帶角惡魔
  horns: mirror(fill('M34 40C18 38 8 24 13 7c5 12 13 17 27 20Z')) + fill('M50 26c16 0 25 9 24 23-1 9-5 13-8 19-3 5-3 12-7 18-2 3-5 5-9 5s-7-2-9-5c-4-6-4-13-7-18-3-6-7-10-8-19-1-14 8-23 24-23Z')
    + mirror(cut('M31 47c6 0 13 3 16 9-7 3-15 0-16-9Z')) + cut('M50 60l-4 8h8ZM39 74h22l-3 5-3-3-2.500 5-2.500-5-2.500 5-2.500-5-3 3Z'),
  // 盔與面甲：末日騎士
  helm: fill('M50 9c21 0 31 14 31 34v22c0 9-6 15-14 20l-8 6V60h-5l-2-11h-4l-2 11h-5v31l-8-6C25 80 19 74 19 65V43C19 23 29 9 50 9Z')
    + mirror(cut('M25 45l21 5-2 7-19-4Z')) + line('M50 3v34', 5) + cut('M47.500 14h5v28h-5Z') + fill('M49 12h2v26h-2Z'),
  // 蜘蛛
  spider: '<ellipse cx="50" cy="63" rx="15" ry="19" fill="#fff"/><circle cx="50" cy="39" r="10" fill="#fff"/>' + mirror(line('M43 36C34 28 27 24 26 9M41 41C28 37 18 35 9 23M41 46C28 49 17 54 9 70M43 50C33 60 28 70 27 91', 5)) + mirror(line('M46 31l-3-8', 4)) + cut('M50 53l5 10-5 10-5-10Z'),
  // 蝠翼
  wings: mirror(fill('M47 40C40 30 30 22 8 21c5 8 7 15 6 25 7-4 13-3 17 3 4-3 9-2 12 4l4 15Z')) + fill('M50 29c6 0 8 5 8 12 0 14-3 30-8 41-5-11-8-27-8-41 0-7 2-12 8-12Z') + mirror(fill('M46 32l-6-13 9 8Z')) + mirror(cut('M44.500 39l4 2.500-3.500 1.500Z')),
  // 觸手
  tentacle: line('M50 92C48 74 36 68 34 52 32 36 46 32 48 42c1 7-7 8-8 3', 8) + line('M50 92C54 72 72 66 74 46 75 28 60 24 58 35c-1 7 7 9 9 4', 8) + line('M46 92C36 84 20 84 14 70 10 58 21 54 23 62', 7) + line('M56 92c8-8 20-6 28-16 5-8-1-15-6-10', 7),
  // 蟲群
  wasp: fill('M50 40c7 0 10 6 10 14 0 13-4 25-10 37-6-12-10-24-10-37 0-8 3-14 10-14Z') + '<circle cx="50" cy="29" r="9" fill="#fff"/>' + mirror(fill('M44 40C32 24 18 18 7 21c0 13 14 24 35 26Z') + fill('M43 49C31 46 19 50 13 60c9 6 22 3 31-6Z') + line('M46 22 39 10', 3.500)) + cut('M39 56h22v4H39ZM41 67h18v4H41Z'),
  // 爪痕：野獸
  claws: ['M30 10c-9 24-12 50-20 78 20-20 28-50 20-78Z', 'M56 6c-9 28-12 56-20 86 22-24 30-58 20-86Z', 'M82 10c-9 24-12 50-20 78 20-20 28-50 20-78Z'].map(fill).join(''),
  // 荊棘：樹妖
  thorns: line('M50 94V46M50 74 28 54M50 66 74 44M50 48 38 26M50 48 62 20M28 54 14 52M28 54 26 38M74 44 88 46M74 44 74 27M38 26 26 18M62 20 72 9', 6) + ['M50 82l-12 1 11-7Z', 'M50 80l13-2-12-5Z', 'M39 62l-4 10-2-14Z', 'M62 57l8 8-3-13Z'].map(fill).join(''),
  // 交叉彎刀：人類與沙漠掠奪者
  blades: ((d) => d + `<g transform="matrix(-1 0 0 1 100 0)">${d}</g>`)(fill('M18 10c30 12 48 34 55 62l-9 5C56 52 42 30 18 10Z') + line('M57 81 78 69', 5) + line('M70 78l8 13', 7)),
  // 鞭與鐐銬：監工
  whip: line('M20 90 40 62', 10) + line('M40 62C52 44 80 56 76 36 72 18 40 22 44 38c3 11 22 7 20-3', 6) + '<circle cx="74" cy="78" r="11" fill="none" stroke="#fff" stroke-width="6"/>' + line('M85 78h7M74 67v-6', 5),
  // 貓掌：豹女
  paw: fill('M50 48c14 0 26 14 26 27 0 9-7 13-14 11-5-1-8-2-12-2s-7 1-12 2c-7 2-14-2-14-11 0-13 12-27 26-27Z') + mirror('<ellipse cx="37" cy="27" rx="8.500" ry="13" fill="#fff" transform="rotate(-8 37 27)"/><ellipse cx="18" cy="44" rx="7.500" ry="11.500" fill="#fff" transform="rotate(-24 18 44)"/>') + mirror(fill('M34 13l2-9 4 9ZM11 33l-2-9 7 7Z')),
  // 日輪十字：薩卡蘭姆
  sun: '<circle cx="50" cy="50" r="19" fill="none" stroke="#fff" stroke-width="7"/>' + line('M50 38v24M40 47h20', 6) + Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30} 50 50)">${fill(i % 2 ? 'M46 24l4-10 4 10Z' : 'M44 24l6-19 6 19Z')}</g>`).join(''),
  // 以下給任務用
  // 古書：藍伊森之書
  tome: fill('M50 26C40 17 24 15 9 18v58c15-3 31-1 41 8 10-9 26-11 41-8V18c-15-3-31-1-41 8Z') + cut('M48.500 30h3v48h-3Z') + mirror(line('M19 33c8-1 15 0 22 4M19 46c8-1 15 0 22 4M19 59c8-1 15 0 22 4', 3.500).replaceAll('#fff', '#000')),
  // 黃金鳥
  bird: fill('M50 30c-8-14-24-20-41-18 3 10 9 17 17 21-6 0-10 0-14-2 3 10 11 17 22 19-4 3-7 4-11 4 6 7 15 9 23 6l-8 27 12-8 12 8-8-27c8 3 17 1 23-6-4 0-7-1-11-4 11-2 19-9 22-19-4 2-8 2-14 2 8-4 14-11 17-21-17-2-33 4-41 18Z') + '<circle cx="50" cy="25" r="8" fill="#fff"/>' + fill('M46 20l4-11 4 11Z'),
  // 吉得賓：祭儀匕首
  dagger: fill('M50 94c-9-14-11-32-8-48h16c3 16 1 34-8 48Z') + line('M30 43c12 5 28 5 40 0', 7) + line('M50 40V20', 8) + '<circle cx="50" cy="13" r="8" fill="#fff"/>' + cut('M48.500 52h3v24l-1.500 6-1.500-6Z'),
  // 冰晶：冰凍的安亞
  ice: Array.from({ length: 6 }, (_, i) => `<g transform="rotate(${i * 60} 50 50)">${line('M50 50V9M50 31 38 20M50 31l12-11M50 42l-8-7M50 42l8-7', 5)}</g>`).join(''),
  // 赫拉迪姆方塊
  cube: line('M50 9 85 28v42L50 91 15 70V28ZM15 28l35 20 35-20M50 48v43', 6) + '<circle cx="32" cy="58" r="6" fill="#fff"/><circle cx="68" cy="58" r="6" fill="#fff"/>' + fill('M50 20l12 7-12 7-12-7Z'),
  // 地獄火炬
  torch: fill('M50 6c4 14 20 20 20 37 0 9-6 16-13 18h-14c-7-2-13-9-13-18 0-9 6-12 8-20 4 3 5 7 5 11 6-7 9-17 7-28Z') + cut('M50 36c2 6 8 9 8 15 0 5-4 8-8 8s-8-3-8-8c0-6 6-9 8-15Z') + fill('M38 65h24l-3 8H41ZM43 76h14l-4 19h-6Z'),
};

const names = Object.keys(EMBLEMS);
const COLS = 5; const CELL = 256;

async function atlas(page) {
  return page.evaluate(async ([list, cols, cell]) => {
    const rows = Math.ceil(list.length / cols); const c = document.createElement('canvas'); c.width = cols * cell; c.height = rows * cell; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < list.length; i++) {
      const im = new Image(); im.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${cell}" height="${cell}"><rect width="100" height="100" fill="#000"/>${list[i]}</svg>`)}`;
      await im.decode(); x.filter = `blur(${cell / 110}px)`; x.drawImage(im, (i % cols) * cell, Math.floor(i / cols) * cell);
    }
    return c.toDataURL('image/png');
  }, [Object.values(EMBLEMS), COLS, CELL]);
}

const slab = (tex, v) => ({
  ratio: 1, tex, v, expo: 1.1, bloom: 0.25, brush: 3, sat: 1.05, tint: [1.04, 0.99, 0.92],
  def: { NL: '2', FOGA: '0.', TMAX: '12.' },
  glsl: /* glsl */ `
uniform sampler2D G;uniform float V;
float glyph(vec2 q){q/=.86;if(max(abs(q.x),abs(q.y))>.99)return 0.;vec2 c=vec2(mod(V,${COLS}.),floor(V/${COLS}.));return textureLod(G,(c+vec2(.5+.5*q.x,.5-.5*q.y))/vec2(${COLS}.,${Math.ceil(names.length / COLS)}.),0.).r;}
vec2 map(vec3 p){float g=glyph(p.xy);float s=-p.z-.07*(fbm(p*2.1+V*3.)-.5);s+=.11*smoothstep(.25,.85,g);return vec2(s*.6,1.);}
float hgt(vec3 p,float id){return .035*fbm(p*6.+V)+.010*fbm(p*24.);}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.ro=.85;float g=glyph(p.xy);float f=fbm(p*2.6+V*5.);m.col=mix(vec3(.05,.042,.034),vec3(.15,.125,.10),smoothstep(.25,.75,f))*(1.-.6*g);float k=smoothstep(.45,1.,g);m.em=mix(vec3(.19,.034,.005),vec3(.40,.115,.018),k*k)*smoothstep(.35,.6,g)*(.3+1.1*fbm(p*3.+V));return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.4;if(i==0){p=vec3(-2.6,3.,-1.7);c=vec3(26,21,16);}else{p=vec3(1.6,-2.6,-1.6);c=vec3(6,2.2,.6);}}
float dens(vec3 p){return 0.;}
vec3 sky(vec3 d){return vec3(.03,.026,.022);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(0,0,-6.);ta=vec3(0);fl=6.;}`,
});

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { page, close } = await openRenderer();
  const tex = await atlas(page);
  if (process.env.PREVIEW) { fs.writeFileSync(process.env.PREVIEW, Buffer.from(tex.split(',')[1], 'base64')); await close(); process.exit(0); }
  const out = process.env.OUT || 'public/images/monsters/prints'; fs.mkdirSync(out, { recursive: true });
  const only = process.argv.slice(2); let bytes = 0;
  for (const [i, n] of names.entries()) {
    if (only.length && !only.includes(n)) continue;
    const r = await renderScene(page, slab(tex, i), { width: 480, spp: Number(process.env.SPP || 64), outs: [[240, 0.76, 'image/webp'], [96, 0.8, 'image/webp']] });
    r.out.forEach((b, k) => { bytes += b.length; fs.writeFileSync(`${out}/e-${n}${k ? '-s' : ''}.webp`, b); });
  }
  await close(); console.log(`${only.length || names.length} 個徽記，共 ${(bytes / 1024).toFixed(0)} KB`);
}
