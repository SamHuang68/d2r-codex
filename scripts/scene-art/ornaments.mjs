// 產生金屬框、分隔飾與石材：node scripts/scene-art/ornaments.mjs
// 先用距離場畫出高度圖，再打光成舊金屬／石面；輸出到 src/assets/ornaments/，由 index.css 引用（建置時檔名帶雜湊）。
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const OUT = process.env.OUT || 'src/assets/ornaments';
fs.mkdirSync(OUT, { recursive: true });

const HEAD = /* glsl */ `#version 300 es
precision highp float;uniform vec2 R;uniform float PX;out vec4 O;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+3.1;a*=.5;}return s;}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
float box(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float prof(float d,float w){return sqrt(clamp(1.-pow(clamp(1.+d/w,0.,1.),2.),0.,1.));}
/* 漸細的弧：圓心 c、半徑 r、角度 a0→a1，粗細 w0→w1 */
float arcT(vec2 p,vec2 c,float r,float a0,float a1,float w0,float w1){p-=c;float a=atan(p.y,p.x);float m=(a0+a1)*.5;a=m+mod(a-m+3.14159265,6.2831853)-3.14159265;float t=clamp((a-a0)/(a1-a0),0.,1.);float b=mix(a0,a1,t);return length(p-r*vec2(cos(b),sin(b)))-mix(w0,w1,t);}
/* 葉片 */
float leaf(vec2 p,vec2 a,vec2 b,float w){vec2 d=b-a;float L=length(d);d/=L;p-=a;p=vec2(dot(p,d),dot(p,vec2(-d.y,d.x)));float t=clamp(p.x/L,0.,1.);return length(vec2(p.x-t*L,p.y))-w*sin(3.14159*pow(t,.65));}
`;
/** 把高度圖 H(p)（0＝沒有金屬）打光成舊金屬，外緣帶一圈暗影 */
const METAL = /* glsl */ `
void main(){vec2 f=(gl_FragCoord.xy)/PX;f.y=R.y/PX-f.y;vec4 acc=vec4(0);
 for(int y=0;y<3;y++)for(int x=0;x<3;x++){vec2 p=f+(vec2(x,y)-1.)/3./PX;float e=.35;float d=D(p);vec2 g=vec2(Z(p+vec2(e,0))-Z(p-vec2(e,0)),Z(p+vec2(0,e))-Z(p-vec2(0,e)))/(2.*e);g+=(vec2(n2(p*1.7),n2(p*1.7+9.))-.5)*.22;vec3 n=normalize(vec3(-g*1.5,1.));vec3 l=normalize(vec3(-.45,-.75,.62));vec3 h=normalize(l+vec3(0,0,1));float df=max(dot(n,l),0.),sp=pow(max(dot(n,h),0.),26.);float pat=fbm(p*.55);vec3 base=mix(vec3(.60,.45,.22),vec3(.34,.23,.11),smoothstep(.35,.7,pat));vec3 c=base*(.16+.95*df)+vec3(1.,.86,.55)*sp*.85*(.5+pat);float low=max(dot(n,normalize(vec3(.4,.8,.3))),0.);c+=vec3(.30,.10,.03)*low*.35;float a=smoothstep(.22,-.22,d);float sh=.62*exp(-max(d-.0,0.)*.75)*(1.-a);acc+=vec4(c*a,a+sh);}
 acc/=9.;O=vec4(pow(acc.rgb/max(acc.a,1e-4),vec3(1./1.7)),acc.a);}`;

// 角飾：只畫左上角，其餘三角由鏡射得到。單位是 CSS px，整張 96×96（四角各 40、邊 8）
const FRAME = HEAD + /* glsl */ `
vec2 fold(vec2 p){return min(p,96.-p);}
float corner(vec2 p){float d=1e3;
 d=min(d,leaf(p,vec2(5.,5.),vec2(21.,21.),3.4));
 d=min(d,arcT(p,vec2(19.5,9.5),6.2,2.5,-2.2,1.9,.7));d=min(d,arcT(p,vec2(9.5,19.5),6.2,-.93,3.77,1.9,.7));
 d=min(d,arcT(p,vec2(30.,9.),4.4,3.5,-1.2,1.5,.5));d=min(d,arcT(p,vec2(9.,30.),4.4,-1.93,2.77,1.5,.5));
 d=min(d,leaf(p,vec2(24.,4.2),vec2(39.5,4.6),2.0));d=min(d,leaf(p,vec2(4.2,24.),vec2(4.6,39.5),2.0));
 d=min(d,length(p-vec2(6.6,6.6))-4.4);d=min(d,length(p-vec2(19.5,9.5))-1.7);d=min(d,length(p-vec2(9.5,19.5))-1.7);return d;}
float rail(vec2 p){float m=min(p.x,p.y);return min(abs(m-3.6)-1.15,abs(m-7.4)-.35);}
float D(vec2 q){vec2 p=fold(q);return min(corner(p),rail(p));}
float Z(vec2 q){vec2 p=fold(q);float c=corner(p),r=rail(p);float z=max(prof(c,2.2)*2.2,prof(r,1.1)*1.0);vec2 g=p-vec2(6.6,6.6);z=max(z,3.1*sqrt(max(0.,1.-dot(g,g)/19.4)));float cut=smoothstep(.0,.8,abs(length(g)-2.7)-.25);return z*mix(.72,1.,cut);}` + METAL;

// 細框：面板用，只有邊線加小角釘。64×64（四角 20）
const SLIM = HEAD + /* glsl */ `
vec2 fold(vec2 p){return min(p,64.-p);}
float corner(vec2 p){vec2 q=p-vec2(4.2,4.2);float d=(abs(q.x)+abs(q.y)-4.4)*.7;d=min(d,leaf(p,vec2(7.,2.2),vec2(19.,2.),1.35));d=min(d,leaf(p,vec2(2.2,7.),vec2(2.,19.),1.35));return d;}
float rail(vec2 p){float m=min(p.x,p.y);return abs(m-1.9)-.62;}
float D(vec2 q){vec2 p=fold(q);return min(corner(p),rail(p));}
float Z(vec2 q){vec2 p=fold(q);return max(prof(corner(p),2.)*2.1,prof(rail(p),.62)*.7);}` + METAL;

// 分隔飾：中央菱形寶石、兩側捲葉。160×20
const DIVIDER = HEAD + /* glsl */ `
float D(vec2 q){vec2 p=vec2(abs(q.x-80.),q.y-10.);float d=(abs(p.x)*.8+abs(p.y)-6.4)*.75;d=min(d,arcT(vec2(p.x,abs(p.y)),vec2(13.5,3.8),3.5,3.6,-1.1,1.3,.45));d=min(d,leaf(p,vec2(8.,0.),vec2(30.,0.),2.2));d=min(d,length(p-vec2(33.,0.))-1.5);d=min(d,max(abs(p.y)-mix(.75,.0,clamp((p.x-34.)/44.,0.,1.)),p.x-78.));return d;}
float Z(vec2 q){float d=D(q);vec2 p=vec2(abs(q.x-80.),q.y-10.);float k=abs(p.x)*.8+abs(p.y);return k<6.4?max((6.4-k)*.55,prof(d,1.4)*1.2)*mix(.8,1.,smoothstep(.2,.7,abs(k-3.6))):prof(d,1.6)*1.6;}` + METAL;

// 石材：可無縫拼接的鑿面石板，256×256
const STONE = HEAD + /* glsl */ `
float T;float hn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
#define H(o) h21(mod(i+o,per)+per*.37)
 return mix(mix(H(vec2(0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1,1)),f.x),f.y);}
float H2(vec2 u){float s=0.,a=.5;float per=4.;for(int i=0;i<7;i++){float k=hn(u*per,per);s+=a*(i<3?abs(k*2.-1.):k);per*=2.;a*=.56;}return s;}
float wor(vec2 u,float per){vec2 g=u*per,i=floor(g);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 j=i+vec2(x,y);vec2 k=mod(j,per);vec2 o=j+.5+.8*(vec2(h21(k+3.),h21(k+8.))-.5);float d=length(g-o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
float Z(vec2 u){vec2 w=u+.02*vec2(hn(u*8.,8.),hn(u*8.+3.,8.));return H2(u)*1.0-.05*smoothstep(.05,.0,wor(w,3.))*hn(u*6.,6.);}
void main(){vec2 u=gl_FragCoord.xy/R;float e=1./R.x;vec2 g=vec2(Z(u+vec2(e,0))-Z(u-vec2(e,0)),Z(u+vec2(0,e))-Z(u-vec2(0,e)))/(2.*e);vec3 n=normalize(vec3(-g*.030,1.));float l=dot(n,normalize(vec3(-.5,.7,.55)));float v=.5+(l-.55)*1.05+(Z(u)-.9)*.10;O=vec4(vec3(clamp(v,0.,1.)),1);}`;

const PAGE = `window.draw=({fs,w,h,px,type,q})=>{const c=document.createElement('canvas');c.width=w;c.height=h;const gl=c.getContext('webgl2',{preserveDrawingBuffer:true,premultipliedAlpha:false});const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,'#version 300 es\\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'],[gl.FRAGMENT_SHADER,fs]]){const k=gl.createShader(t);gl.shaderSource(k,s);gl.compileShader(k);if(!gl.getShaderParameter(k,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(k));gl.attachShader(p,k)}gl.linkProgram(p);gl.useProgram(p);gl.uniform2f(gl.getUniformLocation(p,'R'),w,h);gl.uniform1f(gl.getUniformLocation(p,'PX'),px);gl.viewport(0,0,w,h);gl.drawArrays(gl.TRIANGLES,0,3);return c.toDataURL(type,q)}`;
const browser = await chromium.launch({ channel: process.env.SMOKE_CHANNEL || 'msedge', args: ['--ignore-gpu-blocklist', '--use-angle=vulkan'] });
const page = await browser.newPage(); await page.setContent('<title>o</title>'); await page.addScriptTag({ content: PAGE });
for (const [name, fs_, w, h, px, q] of [['frame', FRAME, 96, 96, 2, 0.86], ['frame-slim', SLIM, 64, 64, 2, 0.86], ['divider', DIVIDER, 160, 20, 2, 0.86], ['stone', STONE, 256, 256, 1, 0.5]]) {
  const url = await page.evaluate((o) => window.draw(o), { fs: fs_, w: w * px, h: h * px, px, type: 'image/webp', q });
  const b = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(`${OUT}/${name}.webp`, b); console.log(name, `${w * px}x${h * px}`, `${(b.length / 1024).toFixed(1)}KB`);
}
await browser.close();
