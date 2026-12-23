// 產生 33 顆符文石：node scripts/scene-art/runes.mjs [編號…]
// 刻痕取自 rune-glyphs.png（11×3 格，由站上原有的 28px 符文圖萃取平滑而得），石頭本身由 engine.mjs 算圖。
// 每顆算兩次：一次上色、一次只取輪廓當透明度。輸出 r01.webp（160px）與 r01-s.webp（64px，清單用）。
// 環境變數：OUT（輸出資料夾）、SPP（取樣數）
import fs from 'node:fs';
import { openRenderer, renderScene } from './engine.mjs';

const out = process.env.OUT || 'public/images/items/runes';
const spp = Number(process.env.SPP || 64);
const ids = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : Array.from({ length: 33 }, (_, i) => i + 1);
const tex = `data:image/png;base64,${fs.readFileSync(new URL('./rune-glyphs.png', import.meta.url)).toString('base64')}`;

const SHAPE = /* glsl */ `
uniform sampler2D G;uniform float V;
/* 正面座標（-1～1）→ 圖集裡這顆符文的刻痕深度 */
float glyph(vec2 q){if(max(abs(q.x),abs(q.y))>.99)return 0.;vec2 c=vec2(mod(V,11.),floor(V/11.));vec2 u=(c+vec2(.5+.5*q.x,.5-.5*q.y))/vec2(11.,3.);return textureLod(G,u,0.).r;}
vec2 face(vec3 p){return vec2(p.x/.70,(p.y+.10)/.80);}
vec2 map(vec3 p){float t=(p.y+1.)*.5;vec3 q=p;q.x/=mix(1.,.60,t);q.z/=mix(1.,.74,t);
 float s=box(q,vec3(.92,.92,.40)-.07)-.07;
 s=max(s,-(q.z+.40)+.0);s=max(s,(abs(q.x)*.80-q.z-1.045)*.78);s=max(s,(abs(p.y)*.80-q.z-1.045)*.78);
 float w=fbm(p*2.6+V*3.7)-.5;s+=.060*w+.018*(n3(p*11.+V)-.5);
 s=max(s,dot(p-vec3(.80,-.62,-.30),normalize(vec3(.75,-.35,-.55)))+.10*fbm(p*5.+V)-.06+.05*sin(V*2.1));
 float g=p.z<0.?glyph(face(p)):0.;s+=.13*smoothstep(.12,.9,g);return vec2(s*.62,1.+step(.35,g));}
float hgt(vec3 p,float id){return .030*fbm(p*7.+V)+.010*fbm(p*26.);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-.75,1.15,-6.);ta=vec3(0.,-.02,0);fl=5.6;}
`;
const color = (v) => ({
  ratio: 1, tex, v, expo: 1.05, bloom: 0.22, brush: 3, sat: 1.05, tint: [1.03, 1, 0.95],
  def: { NL: '3', FOGA: '0.', TMAX: '14.', SKYT: '1.', SKYB: '1.' },
  glsl: `${SHAPE}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.8;float g=glyph(face(p));float f=fbm(p*3.1+V*5.);
 m.col=mix(vec3(.10,.095,.088),vec3(.36,.335,.295),smoothstep(.25,.75,f));m.col=mix(m.col,vec3(.16,.13,.09),smoothstep(.5,.8,fbm(p*1.9+V+7.))*.6);
 if(p.z<0.&&n.z<-.2){m.col*=1.-.75*g;float k=smoothstep(.45,1.,g);m.em=mix(vec3(.26,.045,.005),vec3(.80,.29,.05),k*k)*smoothstep(.35,.6,g)*(.35+.95*fbm(p*4.+V));}return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.5;if(i==0){p=vec3(-4.2,3.8,-2.6);c=vec3(62,55,46);}else if(i==1){p=vec3(3.4,1.6,-1.2);c=vec3(5,7,10);}else{p=vec3(.6,-3.,-3.);c=vec3(8,3.2,1.);}}
float dens(vec3 p){return 0.;}
vec3 sky(vec3 d){return vec3(0);}`.replace('vec3 sky(vec3 d){return vec3(0);}', 'vec3 sky(vec3 d){return vec3(.10,.10,.11)*max(0.,.4+d.y)*step(d.z,.92);}'),
});
const cover = (v) => ({
  ratio: 1, tex, v, expo: 1, bloom: 0, brush: 1, sat: 1, tint: [1, 1, 1],
  def: { NL: '0', FOGA: '0.', TMAX: '14.' },
  glsl: `${SHAPE}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.ro=1.;m.col=vec3(0);m.em=vec3(30.);return m;}
float dens(vec3 p){return 0.;}
vec3 sky(vec3 d){return vec3(0);}`,
});

const { page, close } = await openRenderer();
let bytes = 0;
for (const n of ids) {
  const png = [[640, 1, 'image/png']];
  const a = await renderScene(page, color(n - 1), { width: 640, spp, outs: png });
  const b = await renderScene(page, cover(n - 1), { width: 640, spp: 12, outs: png });
  const files = await page.evaluate(async ([c, m]) => {
    const img = async (d) => { const i = new Image(); i.src = `data:image/png;base64,${d}`; await i.decode(); return i; };
    const px = (i) => { const k = document.createElement('canvas'); k.width = k.height = 640; const x = k.getContext('2d'); x.drawImage(i, 0, 0); return [k, x, x.getImageData(0, 0, 640, 640)]; };
    const [k, x, P] = px(await img(c)); const [, , M] = px(await img(m));
    let l = 640, t = 640, r = 0, b2 = 0;
    for (let i = 0; i < P.data.length; i += 4) { const v = Math.max(0, Math.min(1, (M.data[i] / 255 - 0.35) / 0.55)); P.data[i + 3] = v * 255; if (v > 0.1) { const X = (i / 4) % 640, Y = Math.floor(i / 2560); l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); b2 = Math.max(b2, Y); } }
    x.putImageData(P, 0, 0);
    const side = Math.max(r - l, b2 - t) + 12, cx = (l + r) / 2, cy = (t + b2) / 2;
    return [[160, 0.82], [64, 0.86]].map(([s, q]) => { const o = document.createElement('canvas'); o.width = o.height = s; const y = o.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(k, cx - side / 2, cy - side / 2, side, side, 0, 0, s, s);
      if (s < 100) { // 小圖：石頭壓暗、刻痕提亮，24px 時仍認得出字樣
        const D = y.getImageData(0, 0, s, s), d = D.data;
        for (let i = 0; i < d.length; i += 4) { const g = Math.max(0, Math.min(1, (d[i] - d[i + 2] - 60) / 60)); for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, d[i + c] * (0.66 + 0.62 * g)); }
        y.putImageData(D, 0, 0);
      }
      return o.toDataURL('image/webp', q).split(',')[1]; });
  }, [a.out[0].toString('base64'), b.out[0].toString('base64')]);
  const id = `r${String(n).padStart(2, '0')}`;
  files.forEach((d, i) => { const buf = Buffer.from(d, 'base64'); bytes += buf.length; fs.writeFileSync(`${out}/${id}${i ? '-s' : ''}.webp`, buf); });
}
await close();
console.log(`${ids.length} 顆，共 ${(bytes / 1024).toFixed(0)} KB`);
