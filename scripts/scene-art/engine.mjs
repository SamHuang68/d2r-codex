// 場景畫的離線渲染引擎：WebGL2 路徑追蹤（距離場建模）＋體積光＋油畫筆觸後製。只在開發機執行，不會進到網站程式。
import { chromium } from 'playwright-core';

/** 所有場景共用的 GLSL：亂數、雜訊、距離場元件 */
const COMMON = /* glsl */ `#version 300 es
precision highp float; precision highp int;
uniform vec2 R; uniform int S; out vec4 O;
#define PI 3.14159265
uvec3 sd;
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
float rnd(){sd=pcg(sd);return float(sd.x)/4294967296.;}
vec2 rnd2(){sd=pcg(sd);return vec2(sd.xy)/4294967296.;}
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
float n2(vec2 p){return n3(vec3(p,7.3));}
float fbm2(vec2 p){return fbm(vec3(p,3.7));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float box(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float box2(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float cyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float cap2(vec3 p,vec3 a,vec3 b,float r,float r2){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r,r2,h);}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
float tor(vec3 p,float r,float w){return length(vec2(length(p.xz)-r,p.y))-w;}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float cone(vec3 p,float r,float h){vec2 q=vec2(length(p.xz),p.y);vec2 e=normalize(vec2(h,r));return max(dot(vec2(q.x-r,q.y),e),-p.y);}
float pyr(vec3 p,float r,float h){p.xz=abs(p.xz);vec2 e=normalize(vec2(h,r));return max(max(dot(vec2(p.x-r,p.y),e),dot(vec2(p.z-r,p.y),e)),-p.y);}
/* 尖拱開口：半寬 w、起拱高 h，內部為負 */
float arch(vec2 p,float w,float h){p.x=abs(p.x);return p.y<h?max(p.x-w,-p.y-99.):length(p-vec2(-w,h))-2.*w;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
/* 石磚縫：回傳 0（縫）～1（磚面） */
float brick(vec2 p,vec2 s){p/=s;p.x+=.5*mod(floor(p.y),2.);vec2 f=abs(fract(p)-.5);vec2 e=(.5-f)*s;return smoothstep(.012,.05,min(e.x,e.y));}
float brickId(vec2 p,vec2 s){p/=s;p.x+=.5*mod(floor(p.y),2.);return h21(floor(p));}
struct Mat{vec3 col;float ro;float me;vec3 em;};
`;

/** 積分器：一次主射線、兩次反彈、每個光源直接取樣、體積光 */
const TRACE = /* glsl */ `
float march(vec3 o,vec3 d,float tm,int N,out float id){float t=.01;for(int i=0;i<N;i++){vec2 h=map(o+d*t);if(h.x<.0005+.0005*t){id=h.y;return t;}t+=h.x*STEP;if(t>tm)break;}id=-1.;return tm+1.;}
float vis(vec3 o,vec3 d,float tm){float t=.02;for(int i=0;i<110;i++){float h=map(o+d*t).x;if(h<.0006+.0003*t)return 0.;t+=h*STEP;if(t>tm)break;}return 1.;}
vec3 nrm(vec3 p,float e){vec3 n=vec3(0);for(int i=0;i<4;i++){vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.);n+=k*map(p+k*e).x;}return normalize(n);}
vec3 bumped(vec3 p,vec3 n,float id){float e=.004;float h=hgt(p,id);vec3 g=vec3(hgt(p+vec3(e,0,0),id),hgt(p+vec3(0,e,0),id),hgt(p+vec3(0,0,e),id))-h;g/=e;return normalize(n-(g-n*dot(g,n)));}
vec3 sph(){vec2 u=rnd2();float z=2.*u.x-1.,a=2.*PI*u.y,r=sqrt(1.-z*z);return vec3(r*cos(a),r*sin(a),z);}
vec3 brdf(Mat m,vec3 n,vec3 v,vec3 l){float nl=max(dot(n,l),0.);if(nl<=0.)return vec3(0);vec3 h=normalize(v+l);float nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),nv=max(dot(n,v),.05);float a=max(m.ro*m.ro,.02),a2=a*a;float D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.));float k=a*.5;float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k));vec3 F0=mix(vec3(.04),m.col,m.me);vec3 F=F0+(1.-F0)*pow(1.-vh,5.);return (m.col*(1.-m.me)/PI+D*G*F*.25)*nl;}
vec3 direct(vec3 p,vec3 n,vec3 v,Mat m){vec3 c=vec3(0);
#if NL>0
 for(int i=0;i<NL;i++){vec3 lp,lc;float lr;light(i,lp,lc,lr);vec3 q=lp+sph()*lr-p;float d2=dot(q,q),d=sqrt(d2);vec3 l=q/d;vec3 f=brdf(m,n,v,l);if(max(f.x,max(f.y,f.z))>1e-5)c+=f*lc/(d2+.05)*vis(p+n*.01,l,d-lr-.02);}
#endif
#ifdef SUN
 {vec3 l=normalize(SUN+sph()*SUNR);vec3 f=brdf(m,n,v,l);if(max(f.x,max(f.y,f.z))>1e-5)c+=f*SUNC*SUNM(p)*vis(p+n*.01,l,TMAX);}
#endif
 return c;}
vec3 fogIn(vec3 o,vec3 d,float tm){vec3 c=vec3(0);
#if NL>0
 {int i=int(rnd()*float(NL));vec3 lp,lc;float lr;light(i,lp,lc,lr);float tc=dot(lp-o,d);float D=max(length(o+tc*d-lp),.05);float a=atan(-tc/D),b=atan((tm-tc)/D);float x=D*tan(mix(a,b,rnd()));float t=tc+x;float pdf=D/((b-a)*(D*D+x*x));vec3 p=o+d*t;float s=dens(p);if(s>1e-5){vec3 q=lp-p;float r=length(q);c+=lc/(r*r+.05)*s*exp(-t*FOGA)*vis(p,q/r,r-lr)*float(NL)/(4.*PI)/pdf;}}
#endif
#ifdef SUN
 {float t=rnd()*min(tm,FOGT);vec3 p=o+d*t;float s=dens(p);if(s>1e-5){float g=.6,mu=dot(d,normalize(SUN));float ph=(1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*mu,1.5));c+=SUNC*SUNM(p)*s*ph*exp(-t*FOGA)*vis(p,normalize(SUN+sph()*SUNR),TMAX)*min(tm,FOGT);}}
#endif
 return c;}
void main(){
 sd=uvec3(gl_FragCoord.xy,S);rnd();
 vec2 uv=(2.*(gl_FragCoord.xy+rnd2()-.5)-R)/R.y;
 vec3 ro,ta;float fl;camera(ro,ta,fl);
 vec3 w=normalize(ta-ro),u=normalize(cross(vec3(0,1,0),w)),v=cross(w,u);
 vec3 rd=normalize(uv.x*u+uv.y*v+fl*w);
#ifdef DOF
 {float fd=length(ta-ro);vec3 fp=ro+rd*fd/dot(rd,w);vec2 q=rnd2();q=sqrt(q.x)*vec2(cos(6.2832*q.y),sin(6.2832*q.y))*DOF;ro+=u*q.x+v*q.y;rd=normalize(fp-ro);}
#endif
 vec3 c=vec3(0),th=vec3(1);vec3 o=ro,d=rd;
 for(int b=0;b<3;b++){
  float id;float t=march(o,d,TMAX,b==0?260:120,id);
  float tt=min(t,TMAX);
  if(b==0)c+=th*fogIn(o,d,tt);
  float tr=exp(-tt*FOGA);
  if(id<0.){c+=b==0?mix(FOGC,sky(d),SKYT):min(th*sky(d)*SKYB,vec3(2.));break;}
  vec3 p=o+d*t;vec3 n=nrm(p,.0008+.0004*t);n=bumped(p,n,id);if(dot(n,d)>0.)n=normalize(n-1.02*dot(n,d)*d);
  Mat m=mat(p,n,id);
  vec3 L=m.em+direct(p,n,-d,m);
  L=min(L,vec3(b==0?60.:6.));
  if(b==0)L=mix(FOGC,L,tr);
  c+=b==0?L:min(th*L,vec3(3.));
  if(b==2)break;
  th*=b==0?tr:1.;
  vec3 F=mix(vec3(.04),m.col,m.me);F+=(1.-F)*pow(1.-max(dot(n,-d),0.),5.)*(1.-m.ro);
  float ps=clamp(max(F.x,max(F.y,F.z)),.05,.95);
  if(rnd()<ps){d=normalize(reflect(d,n)+m.ro*m.ro*sph());if(dot(d,n)<0.)break;th*=F/ps;}
  else{d=normalize(n+sph()*.999);th*=m.col*(1.-m.me)/(1.-ps);}
  o=p+n*.012;
 }
 if(any(isnan(c))||any(isinf(c)))c=vec3(0);
 O=vec4(c,1);
}`;

/** 後製：光暈、飛散的火星或雪、色調、油畫筆觸（各向同性 Kuwahara）、顆粒 */
const POST1 = /* glsl */ `#version 300 es
precision highp float;uniform sampler2D T;uniform vec2 R;uniform float N,EXPO,BLOOM;uniform vec4 SPK;uniform vec3 SPC;uniform vec2 SPD;out vec4 O;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vec2 uv=gl_FragCoord.xy/R;vec3 c=texture(T,uv).rgb/N;
 vec3 b=vec3(0);float w=0.;for(int l=2;l<8;l++){float s=exp2(float(l))*.9;vec3 q=vec3(0);for(int i=0;i<12;i++){float a=float(i)*.5236+float(l);float r=(i%2==0)?1.:.45;q+=min(textureLod(T,uv+vec2(cos(a),sin(a))*s*r/R,float(l)).rgb/N,vec3(20.));}float k=1./float(l);b+=q/12.*k;w+=k;}
 c+=b/w*BLOOM;
 if(SPK.x>0.)for(int k=0;k<4;k++){float s=SPK.y*(1.+float(k)*.7);vec2 g=gl_FragCoord.xy/s+float(k)*17.3;vec2 id=floor(g);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 j=id+vec2(x,y);float e=h(j+float(k)*3.1);if(e<SPK.x){vec2 o=vec2(h(j+1.3),h(j+7.7));vec2 d=(g-j-o)*s;vec2 dir=normalize(SPD+.5*(vec2(h(j+2.),h(j+4.))-.5));float along=dot(d,dir),ac=dot(d,vec2(-dir.y,dir.x));float sz=SPK.z*(.4+h(j+9.)*1.2);float I=exp(-pow(ac/sz,2.)-pow(along/(sz*SPK.w),2.));c+=SPC*I*(.25+h(j+5.)*1.5);}}}
 c*=EXPO;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);O=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1);}`;
const POST2 = /* glsl */ `#version 300 es
precision highp float;uniform sampler2D T;uniform vec2 R;uniform float RAD,SAT;uniform vec3 TINT;out vec4 O;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 fc=gl_FragCoord.xy;vec3 m[8];vec3 s[8];float n[8];for(int k=0;k<8;k++){m[k]=vec3(0);s[k]=vec3(0);n[k]=0.;}
 int r=int(ceil(RAD));for(int y=-r;y<=r;y++)for(int x=-r;x<=r;x++){vec2 d=vec2(x,y);float l=length(d);if(l>RAD+.5)continue;vec3 c=texture(T,(fc+d)/R).rgb;float a=atan(d.y,d.x)/6.2831853*8.+8.;float g=exp(-l*l/(RAD*RAD)*2.);for(int k=0;k<8;k++){float q=abs(mod(a-float(k)+4.,8.)-4.);float w=l<.5?1.:max(0.,1.-q/1.1);w*=g;m[k]+=c*w;s[k]+=c*c*w;n[k]+=w;}}
 vec3 o=vec3(0);float W=0.;for(int k=0;k<8;k++){m[k]/=n[k];s[k]=abs(s[k]/n[k]-m[k]*m[k]);float v=(s[k].r+s[k].g+s[k].b)*255.;float w=1./(1.+pow(v*8.,4.));w+=1e-6;o+=m[k]*w;W+=w;}o/=W;
 vec3 raw=texture(T,fc/R).rgb;o=mix(o,raw,.18);
 float cv=(vn(fc*vec2(.9,.12))+vn(fc*vec2(.12,.9)))*.5-.5;float g2=h(fc)-.5;float lu=dot(o,vec3(.3,.59,.11));o*=1.+cv*.045;o+=g2*.012;
 o=mix(vec3(lu),o,SAT);o=mix(o,o*TINT,.6);O=vec4(clamp(o,0.,1.),1);}`;

const PAGE = `
const VS='#version 300 es\\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
const cv=document.createElement('canvas');const gl=cv.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false,premultipliedAlpha:false});gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');gl.getExtension('EXT_float_blend');
const prog=(fs)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h)+'\\n'+s.split('\\n').map((l,i)=>(i+1)+': '+l.slice(0,160)).filter((l,i)=>(gl.getShaderInfoLog(h).match(/0:(\\d+)/)||[])[1]==i+1).join('\\n'));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('link '+gl.getProgramInfoLog(p));return p};
const tex=(w,h,mip)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,mip?9:1,gl.RGBA32F,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f}};
const set=(p,u)=>{gl.useProgram(p);for(const k in u){const l=gl.getUniformLocation(p,k);if(!l)continue;const v=u[k];if(typeof v==='number')(k==='S'||k==='T')?gl.uniform1i(l,v):gl.uniform1f(l,v);else gl['uniform'+v.length+'fv'](l,v)}};
const load=async(u)=>{const i=new Image();i.src=u;await i.decode();const t=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.activeTexture(gl.TEXTURE0);return t};let texOf='';
window.render=async(o)=>{const {w,h,fs,spp,p1,p2,tile=480}=o;if(o.tex&&texOf!==o.tex){await load(o.tex);texOf=o.tex}cv.width=w;cv.height=h;const t0=performance.now();
 const P=prog(fs);const compile=performance.now()-t0;const A=tex(w,h,true);gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.enable(gl.SCISSOR_TEST);set(P,{R:[w,h]});const uS=gl.getUniformLocation(P,'S');const px=new Float32Array(4);
 {const l=gl.getUniformLocation(P,'G');if(l)gl.uniform1i(l,1);const v=gl.getUniformLocation(P,'V');if(v)gl.uniform1f(v,o.v??0);}for(let s=0;s<spp;s++){for(let y=0;y<h;y+=tile)for(let x=0;x<w;x+=tile){gl.scissor(x,y,tile,tile);gl.uniform1i(uS,s);gl.drawArrays(gl.TRIANGLES,0,3);}gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);if(s%8==7)await new Promise(r=>setTimeout(r));}
 gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);gl.bindTexture(gl.TEXTURE_2D,A.t);gl.generateMipmap(gl.TEXTURE_2D);
 const B=tex(w,h);const Q1=prog(o.post1);set(Q1,{T:0,R:[w,h],N:spp,...p1});gl.bindTexture(gl.TEXTURE_2D,A.t);gl.bindFramebuffer(gl.FRAMEBUFFER,B.f);gl.drawArrays(gl.TRIANGLES,0,3);
 const Q2=prog(o.post2);set(Q2,{T:0,R:[w,h],...p2});gl.bindTexture(gl.TEXTURE_2D,B.t);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.drawArrays(gl.TRIANGLES,0,3);gl.finish();
 const err=gl.getError();const out=[];for(const [ow,q,type] of o.outs){const c=document.createElement('canvas');c.width=ow;c.height=Math.round(h*ow/w);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv,0,0,c.width,c.height);out.push(c.toDataURL(type,q))}
 gl.deleteTexture(A.t);gl.deleteTexture(B.t);return{out,compile,total:performance.now()-t0,err}};`;

export async function openRenderer() {
  const browser = await chromium.launch({ channel: process.env.SMOKE_CHANNEL || 'msedge', args: ['--ignore-gpu-blocklist', ...([`--use-angle=${process.env.ANGLE || 'vulkan'}`])] });
  const page = await browser.newPage();
  await page.setContent('<title>scene-art</title>');
  await page.addScriptTag({ content: PAGE });
  return { page, close: () => browser.close() };
}

/** 渲染一個場景；scene.tex（data URL）以取樣器 G、scene.v 以 uniform V 提供給場景的 GLSL。outs：[[寬, 品質, MIME], …]，回傳各尺寸的 Buffer */
export async function renderScene(page, scene, { width = 1920, spp = 96, outs = [[1920, 0.8, 'image/webp']] } = {}) {
  const w = Math.round(width / 2) * 2; const h = Math.round((w * (scene.ratio ?? 5 / 12)) / 2) * 2; const k = w / 1920;
  const d = { STEP: '.8', TMAX: '120.', FOGA: '.012', FOGT: '60.', FOGC: 'vec3(0)', SKYT: '1.', SKYB: '.6', NL: '0', ...scene.def };
  const fs = COMMON + (/float SUNM\(/.test(scene.glsl) ? '' : '#define SUNM(p) 1.\n') + Object.entries(d).map(([a, b]) => `#define ${a} ${b}`).join('\n') + '\n'
    + scene.glsl + (/float hgt\(/.test(scene.glsl) ? '' : 'float hgt(vec3 p,float id){return .012*fbm(p*3.)+.004*fbm(p*14.);}\n')
    + (/float dens\(/.test(scene.glsl) ? '' : 'float dens(vec3 p){return .02;}\n') + TRACE;
  const sp = scene.spark ?? {};
  const r = await page.evaluate((o) => window.render(o), {
    w, h, fs, spp: Math.round(spp * (scene.spp ?? 1)), outs, post1: POST1, post2: POST2, tex: scene.tex, v: scene.v,
    p1: { EXPO: scene.expo ?? 1, BLOOM: scene.bloom ?? 0.5, SPK: [sp.n ?? 0, (sp.cell ?? 60) * k, (sp.size ?? 1.4) * k, sp.len ?? 2.5], SPC: sp.col ?? [6, 2.4, 0.6], SPD: sp.dir ?? [0.4, 1] },
    p2: { RAD: (scene.brush ?? 4) * k, SAT: scene.sat ?? 1.05, TINT: scene.tint ?? [1.04, 1, 0.94] },
  });
  return { ...r, w, h, out: r.out.map((x) => Buffer.from(x.split(',')[1], 'base64')) };
}
