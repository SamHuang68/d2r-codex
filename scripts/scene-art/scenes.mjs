// 各頁的場景。每個場景只描述「有什麼東西、什麼材質、光從哪裡來」，渲染細節都在 engine.mjs。
// 構圖共同規則：主體放在右側三分之一、上方六成；左側留暗，頁面標題會壓在那裡。
export const SCENES = {
  // 立石與發光符紋：符文之語、符文寶庫
  stones: {
    def: { NL: '3', SUN: 'vec3(.55,.5,.75)', SUNC: 'vec3(.55,.75,1.1)', SUNR: '.02', FOGA: '.02', FOGC: 'vec3(.012,.018,.026)', TMAX: '90.' },
    expo: 0.85, bloom: 0.55, spark: { n: 0.05, cell: 90, size: 1.1, len: 1.2, col: [3, 1.6, 0.5] },
    glsl: /* glsl */ `
float gnd(vec2 p){return .5*fbm2(p*.25)+.12*fbm2(p*1.7)-.35;}
vec3 stone(vec3 p,float i,out vec3 h){float a=i*.7854+.35;float r=5.2+h11(i)*1.3;vec3 c=vec3(4.2+cos(a)*r,0,2.5+sin(a)*r*.8);p-=c;p.xz=rot(a*.0+(h11(i+4.)-.5)*.9)*p.xz;p.xy=rot((h11(i+2.)-.5)*.22)*p.xy;h=vec3(.62+h11(i+1.)*.3,2.1+h11(i+3.)*1.5,.34);return p;}
vec2 map(vec3 p){vec2 d=vec2((p.y-gnd(p.xz))*.8,1.);for(float i=0.;i<8.;i++){vec3 h;vec3 q=stone(p,i,h);q.y-=h.y*.8;float t=clamp(q.y/h.y,-1.,1.);vec3 b=h*vec3(1.-.18*t,1.,1.-.1*t);float s=box(q,b-.1)-.1;s+=.10*(fbm(q*1.6+i*7.)-.5)+.025*(n3(q*9.)-.5);d=U(d,vec2(s*.8,2.+i));}
 for(float i=0.;i<5.;i++){vec3 c=vec3(1.+i*1.9,.0,-1.2-2.*h11(i+9.));vec3 q=p-c;d=U(d,vec2((ell(q,vec3(.5+.3*h11(i),.28,.45))+.08*fbm(q*3.))*.7,1.5));}
 return d;}
float glyph(vec2 p,float i){p.y-=.3;p.x*=1.25;float d=seg(p,vec2(0,-.95),vec2(0,.95));float a=floor(h11(i*3.1)*4.);
 if(a<1.)d=min(d,min(seg(p,vec2(0,.9),vec2(.45,.45)),seg(p,vec2(.45,.45),vec2(0,.0))));
 else if(a<2.)d=min(d,min(seg(p,vec2(-.42,.55),vec2(.42,-.1)),seg(p,vec2(-.42,-.1),vec2(.42,.55))));
 else if(a<3.)d=min(d,min(seg(p,vec2(0,.2),vec2(.45,.85)),seg(p,vec2(0,.2),vec2(-.45,.85))));
 else d=min(d,min(seg(p,vec2(-.4,.95),vec2(.4,.35)),seg(p,vec2(.4,.35),vec2(-.4,-.25))));
 return d;}
float hgt(vec3 p,float id){return id<1.9?.05*fbm(p*4.)+.02*fbm(p*17.):.05*fbm(p*3.)+.012*fbm(p*16.);}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.85;if(id<1.9){m.col=mix(vec3(.045,.05,.035),vec3(.09,.085,.06),fbm(p*2.));m.ro=.7;return m;}
 m.col=mix(vec3(.10,.10,.105),vec3(.21,.19,.16),fbm(p*2.2));m.col=mix(m.col,vec3(.05,.07,.04),smoothstep(.5,.75,fbm(p*1.3+9.))*.8);
 vec3 h;vec3 q=stone(p,id-2.,h);q.y-=h.y*.8;if(q.z<0.){float g=glyph(q.xy/(h.y*.55),id);float k=smoothstep(.10,.045,g);m.em=vec3(3.6,1.35,.28)*k*(.6+.8*fbm(p*5.));m.em+=vec3(.5,.16,.03)*exp(-g*7.);}return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.35;if(i==0){p=vec3(4.2,.9,2.6);c=vec3(26,10.,2.4);}else if(i==1){p=vec3(7.6,.7,-1.6);c=vec3(7,2.8,.7);}else{p=vec3(.2,.8,.4);c=vec3(5,2,.5);}}
float dens(vec3 p){return .05*exp(-max(p.y,0.)*.9)*(.4+1.2*fbm(p*.6+vec3(0,0,3.)))+.004;}
vec3 sky(vec3 d){vec3 c=mix(vec3(.02,.03,.045),vec3(.006,.008,.014),smoothstep(0.,.6,d.y));float f=fbm(vec3(d.xz/(d.y+.35)*1.6,1.));vec3 md=normalize(vec3(.42,.30,1.));float mo=max(dot(d,md),0.);c+=vec3(.32,.42,.55)*pow(mo,60.)*(.3+f);c+=vec3(2.2,2.5,2.7)*smoothstep(.9988,.9991,mo)*(.35+.9*fbm(d*30.))*smoothstep(.75,.35,f);c*=mix(1.,.35,smoothstep(.45,.7,f));c+=vec3(.05,.06,.075)*smoothstep(.35,.75,f)*pow(mo,6.);return c;}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-.6,1.5,-9.2);ta=vec3(.9,2.35,0);fl=1.75;}`,
  },
  // 熔岩要塞：第四章
  hell: {
    def: { NL: '4', FOGA: '.011', FOGC: 'vec3(.05,.010,.003)', TMAX: '160.' },
    expo: 0.62, bloom: 0.6, spark: { n: 0.10, cell: 60, size: 0.9, len: 2.6, col: [9, 3, 0.6] },
    glsl: /* glsl */ `
float spire(vec3 p){vec2 c=floor(p.xz/7.+.5);float d=1e3;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 j=c+vec2(x,y);float r=h21(j+3.);vec2 o=(j+.55*(vec2(h21(j),h21(j+9.))-.5))*7.;float river=abs(o.x-2.-3.*sin(o.y*.08));if(river<7.||o.y<2.)continue;float H=4.+r*r*20.+river*.22;vec3 q=p-vec3(o.x,-1.,o.y);float a=atan(q.z,q.x);float s=cone(q,1.5+r*2.2,H)-.25;s+=.35*(fbm(q*vec3(.9,.35,.9))-.5)*2.;d=min(d,s*.7);}return d;}
float tower(vec3 p,float r,float h){float d=max(max(abs(p.x),abs(p.z))-r*(1.+.25*smoothstep(h*.2,0.,p.y)),p.y-h);vec3 q=p;q.y-=h;float cr=box(q,vec3(r+.3,.45,r+.3));vec3 m=q;m.xz=mod(m.xz+.45,.9)-.45;cr=min(cr,max(box(m-vec3(0,.7,0),vec3(.24,.4,.24)),max(abs(q.x),abs(q.z))-r-.3));cr=max(cr,-box(q-vec3(0,1.,0),vec3(r-.25,.7,r-.25)));d=min(d,cr);d=max(d,-(max(arch(vec2(p.x,p.y-h*.62),.26,.8),max(p.z,-.2-p.y+h*.62))));return d;}
vec2 map(vec3 p){float lv=p.y+.02*n2(p.xz*2.);vec2 d=vec2(lv,1.);d=U(d,vec2(spire(p),2.));
 float bank=abs(p.x-2.-3.*sin(p.z*.08));float sh=max(p.y-(bank-5.2)*.55-1.2*(fbm(p*.5)-.5)*2.,-(bank-4.));d=U(d,vec2(sh*.6,2.));
 vec3 q=p-vec3(13.,3.2,24.);float f=tower(q,2.2,9.);f=min(f,tower(q-vec3(7.5,-1.,3.),1.7,13.));f=min(f,tower(q-vec3(-6.5,-1.,5.),1.5,7.5));f=min(f,tower(q-vec3(3.,0.,9.),2.6,17.));
 vec3 w=q-vec3(1.,2.,2.);w.xz=rot(-.12)*w.xz;float wl=box(w,vec3(9.,3.4,.6));vec3 cm=w;cm.x=mod(cm.x+.6,1.2)-.6;wl=min(wl,max(box(cm-vec3(0,3.8,0),vec3(.32,.45,.6)),abs(w.x)-9.));f=min(f,wl);f=max(f,-max(arch(vec2(w.x+4.6,w.y+3.4),1.,2.2),abs(w.z)-1.5));d=U(d,vec2(f,3.));
 vec3 b=p-vec3(-1.,3.6,17.);float br=box(b,vec3(12.,.55,1.1));vec3 a=b;a.x=mod(a.x+3.,6.)-3.;br=min(br,max(box(b+vec3(0,2.2,0),vec3(12.,2.3,.8)),-arch(vec2(a.x,a.y+6.),2.3,2.2)));br=max(br,-(length(b-vec3(-5.4,.3,0.))-2.1+.8*fbm(b*1.5)));d=U(d,vec2(br*.9,3.));
 return d;}
float hgt(vec3 p,float id){if(id<1.5)return 0.;if(id>2.5)return .05*brick(vec2(p.x+p.z,p.y),vec2(.9,.42))+.03*fbm(p*5.);return .12*fbm(p*2.2)+.03*fbm(p*9.);}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.75;if(id<1.5){vec2 q=p.xz*vec2(.55,.22);float f=fbm(vec3(q+fbm2(q*1.7)*1.4,0.));float cr=smoothstep(.42,.62,f);m.col=vec3(.03,.018,.014);m.em=mix(vec3(9.,2.6,.32),vec3(.55,.07,.01),cr)*(.55+.6*fbm2(p.xz*1.6));return m;}
 m.col=mix(vec3(.045,.036,.034),vec3(.11,.085,.075),fbm(p*1.1));if(id>2.5){m.col*=.75+.5*brickId(vec2(p.x+p.z,p.y),vec2(.9,.42));vec3 q=p-vec3(13.,3.2,24.);float w=step(.9,h21(floor(vec2(p.x+p.z*.4,p.y)*vec2(.9,.55))))*step(abs(fract((p.x+p.z*.4)*.9)-.5),.14)*step(abs(fract(p.y*.55)-.5),.3);m.em=vec3(4.,1.3,.2)*w*step(5.,p.y)*step(6.,p.x);}return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.8;if(i==0){p=vec3(3.,1.2,10.);c=vec3(150,42,6);}else if(i==1){p=vec3(4.,1.4,22.);c=vec3(260,70,9);}else if(i==2){p=vec3(1.,1.5,40.);c=vec3(600,150,20);}else{p=vec3(8.5,1.3,16.);c=vec3(90,25,4);}}
float dens(vec3 p){return .010+.03*exp(-max(p.y,0.)*.25)*(.3+1.3*fbm(p*.25));}
vec3 sky(vec3 d){float f=fbm(vec3(d.xz/(abs(d.y)+.22)*1.1,2.));vec3 c=mix(vec3(.42,.085,.014),vec3(.03,.007,.005),smoothstep(-.02,.42,d.y+.25*(f-.5)));c*=.35+1.3*f;return c;}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-3.4,4.6,-6.);ta=vec3(1.7,5.1,14.);fl=1.55;}`,
  },
  // 藏書大殿：版本改動、資料來源
  library: {
    def: { NL: '5', SUN: 'vec3(.62,.62,.16)', SUNC: 'vec3(5.4,4.2,2.5)', SUNR: '.012', FOGA: '.010', FOGT: '34.', SKYB: '.0', FOGC: 'vec3(.012,.008,.004)', TMAX: '70.' },
    expo: 1.05, bloom: 0.5, spark: { n: 0.06, cell: 70, size: 0.9, len: 1, col: [1.6, 1.1, 0.5] },
    glsl: /* glsl */ `
vec2 map(vec3 p){vec2 d=vec2(p.y,1.);vec3 q=p;q.x=abs(q.x);
 float z=mod(p.z,6.)-3.;
 float wall=7.6-q.x;float win=max(arch(vec2(z,p.y-6.2),.95,3.2),6.9-q.x);wall=max(wall,-win);d=U(d,vec2(wall,2.));
 float vault=-(length(vec2(q.x+3.9,max(p.y-8.4,0.)))-7.9);vault=max(vault,-(9.8-q.x));if(p.y>8.2)d=U(d,vec2(vault*.9,2.));
 float side=max(-(arch(vec2(z,p.y),2.15,5.4)),abs(q.x-4.)-.42);side=max(side,p.y-13.);d=U(d,vec2(side,2.));
 vec3 c=vec3(q.x-4.,p.y,z-3.*sign(z));float co=length(c.xz)-.42;for(float i=0.;i<4.;i++){vec2 o=vec2(cos(i*PI*.5+.785),sin(i*PI*.5+.785))*.42;co=smin(co,length(c.xz-o)-.17,.04);}co=max(co,p.y-12.);co=min(co,cyl(c-vec3(0,.35,0),.86,.35)-.04);co=min(co,cyl(c-vec3(0,5.35,0),.74,.16)-.05);d=U(d,vec2(co,2.));
 float rb=abs(length(vec2(q.x+3.9,max(p.y-8.4,0.)))-7.72)-.16;rb=max(rb,abs(z-3.*sign(z))-.2);if(p.y>8.)d=U(d,vec2(rb,2.));
 vec3 s=vec3(q.x-6.9,p.y-2.7,z);float sh=box(s,vec3(.42,2.7,2.25));float cy=floor(s.y/.62);vec3 k=s;k.y=mod(s.y,.62)-.31;float bid=floor(s.z/.115)+cy*37.+floor(p.z/6.)*91.+sign(p.x)*13.;float bh=.17+.09*h11(bid),bd=.05+.13*h11(bid+5.);float cav=box(k-vec3(-.42,0,0),vec3(.32,.27,9.));sh=max(sh,-max(cav,abs(s.z)-2.12));vec3 bk=k;bk.z=mod(s.z,.115)-.0575;float bo=max(box(bk-vec3(-.12,-.27+bh,0),vec3(.12+bd*.6,bh,.05)),max(abs(s.z)-2.1,abs(s.y)-2.65));d=U(d,vec2(sh,3.));d=U(d,vec2(bo*.7,4.));
 vec3 l=p-vec3(1.55,0,7.2);l.xz=rot(-.35)*l.xz;float le=min(cyl(l-vec3(0,.08,0),.42,.08),cyl(l-vec3(0,.7,0),.085,.65));le=min(le,cyl(l-vec3(0,.75,0),.15,.05)-.02);vec3 t=l-vec3(0,1.42,0);t.yz=rot(-.5)*t.yz;le=min(le,box(t,vec3(.62,.04,.42))-.015);d=U(d,vec2(le,5.));vec3 pg=t-vec3(0,.10,0);pg.x=abs(pg.x);float pgd=box(pg-vec3(.26,.05*cos(pg.x*5.)-.02,0),vec3(.25,.03,.34))-.008;d=U(d,vec2(pgd*.8,6.));
 for(float i=0.;i<9.;i++){vec3 cp=vec3(i<5.?2.7+.32*i:.35-.25*(i-5.),0.,i<5.?6.6+.5*sin(i*2.4):6.3+.5*cos(i*3.));float ch=.35+.9*h11(i+3.);vec3 a=p-cp;d=U(d,vec2(cyl(a-vec3(0,ch*.5,0),.055+.03*h11(i),ch*.5)-.01,7.));d=U(d,vec2(ell(a-vec3(0,ch+.11,0),vec3(.028,.085,.028)),8.));}
 for(float i=0.;i<4.;i++){vec3 a=p-vec3(2.55+.5*i-1.2*step(2.5,i)*3.1,.09+.0*i,5.55+.35*h11(i));a.xz=rot(h11(i)*2.)*a.xz;d=U(d,vec2(box(a,vec3(.26,.08,.19))-.01,4.5));}
 return d;}
float hgt(vec3 p,float id){if(id<1.5)return .03*brick(p.xz,vec2(1.1,1.1))+.008*fbm(p*8.);if(id<2.5)return .03*brick(vec2(p.z+p.x*.3,p.y),vec2(1.1,.5))+.015*fbm(p*6.);return .002*fbm(p*vec3(6,30,6));}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.8;if(id<1.5){m.col=mix(vec3(.10,.075,.05),vec3(.17,.13,.09),fbm(p*2.));m.ro=.45;}else if(id<2.5){m.col=mix(vec3(.17,.135,.095),vec3(.27,.215,.15),fbm(p*1.5));m.col*=.8+.4*brickId(vec2(p.z+p.x*.3,p.y),vec2(1.1,.5));}
 else if(id<3.5){m.col=vec3(.075,.04,.02);m.ro=.5;}else if(id<4.2){vec3 q=vec3(abs(p.x)-6.9,p.y-2.7,mod(p.z,6.)-3.);float b=floor(q.z/.115)+floor(q.y/.62)*37.+floor(p.z/6.)*91.+sign(p.x)*13.;float h=h11(b+2.);m.col=h<.35?vec3(.20,.045,.025):h<.6?vec3(.18,.11,.04):h<.8?vec3(.05,.085,.055):vec3(.05,.05,.085);float y=mod(q.y,.62);if(abs(y-.12)<.012||abs(y-.24)<.008){m.col=vec3(.75,.5,.18);m.me=1.;m.ro=.35;}}
 else if(id<4.8){m.col=vec3(.17,.05,.025);m.ro=.5;}else if(id<5.5){m.col=vec3(.10,.05,.022);m.ro=.4;}else if(id<6.5){m.col=vec3(.72,.60,.40);m.em=vec3(.42,.27,.10);}else if(id<7.5){m.col=vec3(.7,.6,.42);m.em=vec3(.35,.14,.03);}else m.em=vec3(26,12.5,3.2);return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.06;if(i==0){p=vec3(1.45,2.15,6.75);c=vec3(9,5.2,1.9);r=.12;}else if(i==1){p=vec3(3.3,1.5,6.5);c=vec3(7,3.5,1.);}else if(i==2){p=vec3(.1,1.5,6.2);c=vec3(5,2.4,.65);}else if(i==3){p=vec3(5.6,2.6,13.);c=vec3(14,6.5,1.8);}else{p=vec3(-5.4,2.4,16.);c=vec3(12,5.5,1.5);}}
float dens(vec3 p){return .016+.02*fbm(p*.5);}
vec3 sky(vec3 d){return vec3(1.5,1.3,.95)*2.2;}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-1.9,1.75,-.2);ta=vec3(-.35,3.35,9.);fl=1.45;}`,
  },
  // 焚燒中的大教堂：首頁主視覺
  sanctuary: {
    ratio: 0.5,
    def: { NL: '4', FOGA: '.0085', FOGC: 'vec3(.034,.009,.003)', TMAX: '170.' },
    expo: 0.86, bloom: 0.55, spark: { n: 0.08, cell: 64, size: 0.9, len: 2.4, col: [8, 2.8, 0.6] },
    glsl: /* glsl */ `
float gnd(vec2 p){return 3.2*smoothstep(34.,6.,length((p-vec2(5.,40.))*vec2(.8,1.)))+.9*fbm2(p*.18)-1.+.12*fbm2(p*1.3);}
vec2 win(vec3 p,float w,float h){float a=arch(p.xy,w,h);a=max(a,-p.y);return vec2(max(a,abs(p.z)-.5),a);}
vec2 tower(vec3 p,float r,float h,float cut){float d=max(max(abs(p.x),abs(p.z))-r*(1.+.04*step(p.y,h*.33)+.04*step(p.y,h*.66)),p.y-h);
 vec3 q=vec3(abs(p.x)-r,p.y,abs(p.z)-r);float b=box(q-vec3(0,h*.48,0),vec3(.42,h*.52,.42));b=min(b,pyr(q-vec3(0,h,0),.42,2.6));d=min(d,b);
 vec3 s=p-vec3(0,h,0);s.xz=rot(.785)*s.xz;float sp=max(pyr(s,r*1.12,9.5),pyr(p-vec3(0,h,0),r*1.05,9.5));d=min(d,sp*.95);
 d=min(d,max(max(abs(p.x),abs(p.z))-r-.22,abs(abs(p.y-h*.62)-.0)-.16));d=min(d,max(max(abs(p.x),abs(p.z))-r-.22,abs(p.y-h)-.18));
 vec3 w=p;w.x=abs(w.x)-r*.42;w.z+=r;float a=win(w-vec3(0,h*.68,0),r*.21,h*.17).x;float a2=win(w-vec3(0,h*.36,0),r*.19,h*.14).x;d=max(d,-min(a,a2));
 if(cut>0.)d=max(d,-(length(p-vec3(-1.6,h+7.,0))-6.5+2.2*fbm(p*.9)));return vec2(d,min(a,a2));}
vec2 map(vec3 p){vec2 d=vec2((p.y-gnd(p.xz))*.75,1.);vec3 q=p-vec3(5.,2.,40.);
 if(length(q.xz)>26.)d=U(d,vec2(length(q.xz)-22.,1.));else{
 vec2 a=tower(q-vec3(-6.2,0,0),2.3,15.,1.);vec2 b=tower(q-vec3(6.2,0,0),2.3,16.5,0.);d=U(d,vec2(min(a.x,b.x),3.));
 float nv=max(abs(q.x)-4.2,max(abs(q.z-9.)-9.,dot(vec2(abs(q.x),q.y-15.5),normalize(vec2(1.35,1.)))));nv=max(nv,-(length(q-vec3(3.,17.,12.))-4.5+2.*fbm(q*.7)));
 float rose=length(q.xy-vec2(0,9.6))-2.3;nv=min(nv,max(abs(length(q.xy-vec2(0,9.6))-2.45)-.2,abs(q.z)-.35));nv=max(nv,-max(rose,abs(q.z)-.55));
 float po=1e3;for(float i=0.;i<4.;i++){float o=max(arch(q.xy,1.9-i*.32,2.7),abs(q.z+.1)-.35-i*.32);po=min(po,o);}float g=max(max(arch(q.xy,2.35,2.9),-arch(q.xy,1.9,2.7)),abs(q.z)-.5);nv=min(nv,g);nv=max(nv,-po);
 for(float i=-2.;i<3.;i++){vec3 w=q-vec3(i*1.5,5.9,0);float c=max(arch(w.xy,.38,.6),max(-w.y-.0,abs(w.z)-.5));nv=max(nv,-c);}
 d=U(d,vec2(nv,3.));
 vec3 k=q;k.x=abs(k.x);k.z=mod(k.z,4.5)-2.25;if(q.z>0.&&q.z<18.){float fb=max(abs(length(k.xy-vec2(4.2,2.))-7.)-.3,abs(k.z)-.3);fb=max(fb,max(4.2-k.x,2.-k.y));fb=min(fb,box(k-vec3(11.,3.5,0),vec3(.6,5.5,.5)));fb=min(fb,pyr(k-vec3(11.,9.,0),.55,2.6));d=U(d,vec2(fb,3.));}
 float gl=max(box(q-vec3(0,8.,1.2),vec3(3.9,7.,.1)),dot(vec2(abs(q.x),q.y-15.),normalize(vec2(1.35,1.))));gl=min(gl,box(q-vec3(0,9.,.43),vec3(3.1,3.2,.06)));d=U(d,vec2(gl,4.));float gt=min(box(q-vec3(-6.2,7.4,-1.86),vec3(1.9,6.4,.08)),box(q-vec3(6.2,8.4,-1.86),vec3(1.9,7.,.08)));d=U(d,vec2(gt,4.));}
 for(float i=0.;i<7.;i++){vec3 c=vec3(-9.+i*3.1+h11(i)*1.6,0,17.+h11(i+3.)*9.);c.y=gnd(c.xz);vec3 g=p-c;g.xy=rot((h11(i+7.)-.5)*.5)*g.xy;float s=box(g,vec3(.42,.95,.12))-.05;if(h11(i+1.)>.5)s=min(box(g,vec3(.13,1.3,.12)),box(g-vec3(0,.6,0),vec3(.5,.13,.12)))-.03;d=U(d,vec2(s,2.));}
 return d;}
float hgt(vec3 p,float id){if(id<1.5)return .12*fbm(p*2.)+.03*fbm(p*9.);if(id>3.5)return 0.;return .05*brick(vec2(p.x+p.z,p.y),vec2(1.1,.5))+.06*fbm(p*2.5);}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.85;if(id<1.5){m.col=mix(vec3(.035,.028,.022),vec3(.075,.06,.045),fbm(p));return m;}if(id<3.5){m.col=mix(vec3(.12,.10,.085),vec3(.24,.20,.165),fbm(p*.8));if(id>2.5)m.col*=.8+.4*brickId(vec2(p.x+p.z,p.y),vec2(1.1,.5));return m;}
 vec3 q=p-vec3(5.,2.,40.);vec2 r=q.xy-vec2(0,9.6);float l=length(r),a=atan(r.y,r.x);float pet=abs(sin(a*6.))*l;float tr=smoothstep(.10,.18,min(min(abs(l-.55),abs(l-1.45)),min(pet*.9+step(l,.55)*9.,abs(l-2.25))));vec3 gl=mix(vec3(9.,3.,.5),vec3(8.,1.2,.25),step(.5,fract(a*1.9099+l*.7)));m.col=vec3(.01);m.em=l<2.4?gl*tr:vec3(6.5,2.1,.35)*(.35+.9*fbm(p*1.3))*step(.09,abs(fract(q.x*1.6)-.5));return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.6;if(i==0){p=vec3(5.,4.6,36.6);c=vec3(150,46,8);}else if(i==1){p=vec3(5.,11.6,37.2);c=vec3(120,34,6);}else if(i==2){p=vec3(27.,1.,46.);c=vec3(200,52,8);}else{p=vec3(-20.,1.,52.);c=vec3(260,66,10);}}
float dens(vec3 p){return .006+.028*exp(-max(p.y-1.,0.)*.22)*(.3+1.4*fbm(p*.16));}
vec3 sky(vec3 d){vec2 u=d.xz/(abs(d.y)+.20);float f=fbm(vec3(u*.9,1.)),g=fbm(vec3(u*2.1+f*1.5,4.));float hz=exp(-max(d.y,0.)*3.6);vec3 c=mix(vec3(.016,.013,.016),vec3(.40,.085,.014),hz*(.15+1.1*g));float tearr=smoothstep(.52,.70,f+.22*g)*smoothstep(.75,.1,d.y);c+=vec3(.75,.15,.025)*tearr*.45;c*=.22+.95*smoothstep(.3,.7,g);return c;}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-2.,2.6,6.);ta=vec3(2.6,10.6,40.);fl=1.42;}`,
  },
  // 戰團營地：角色寶典、傭兵寶典
  camp: {
    def: { NL: '3', SUN: 'vec3(-.5,.55,.6)', SUNC: 'vec3(.16,.22,.34)', SUNR: '.03', FOGA: '.014', FOGC: 'vec3(.010,.013,.018)', TMAX: '90.' },
    expo: 0.85, bloom: 0.5, spark: { n: 0.07, cell: 70, size: 0.8, len: 2, col: [8, 3, 0.7] },
    glsl: /* glsl */ `
float gnd(vec2 p){return .22*fbm2(p*.5)+.05*fbm2(p*3.)-.12;}
vec2 tent(vec3 p,float w,float h,float l){p.x=abs(p.x);float sag=.16*sin(clamp(p.y/h,0.,1.)*PI);vec2 n=normalize(vec2(h,w));float s=dot(vec2(p.x+sag,p.y-h),n);float o=max(max(s,abs(p.z)-l),-p.y);float in_=max(s+.07,-p.y-.1);o=max(o,-max(in_,abs(p.z)-l+.02-9.*step(p.z,0.)));float fl=box(p-vec3(w*.42,h*.42,-l-.05),vec3(w*.22,h*.42,.03));float po=cap(p,vec3(0,0,-l),vec3(0,h+.25,-l),.05);po=min(po,cap(vec3(p.x,p.y,abs(p.z)),vec3(0,h,l),vec3(0,.0,l+1.6),.015));return U(vec2(o,3.),vec2(po,4.));}
float pine(vec3 p){vec2 c=floor(p.xz/3.4+.5);float d=1e3;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 j=c+vec2(x,y);if(j.y<6.)continue;vec2 o=(j+.5*(vec2(h21(j),h21(j+9.))-.5))*3.4;float H=7.+6.*h21(j+2.);vec3 q=p-vec3(o.x,0,o.y);float k=length(q.xz)-(1.5*(1.-q.y/H))*(.55+.45*fract(-q.y*.9+.2));d=min(d,max(k,q.y-H)*.5);}return d;}
vec2 map(vec3 p){vec2 d=vec2((p.y-gnd(p.xz))*.8,1.);
 vec3 a=p-vec3(6.4,0,8.6);a.xz=rot(.45)*a.xz;d=U(d,tent(a,2.1,3.,2.4));a=p-vec3(1.3,0,12.4);a.xz=rot(-.15)*a.xz;d=U(d,tent(a,1.9,2.7,2.));a=p-vec3(10.6,0,11.8);a.xz=rot(.8)*a.xz;d=U(d,tent(a,2.2,3.2,2.4));a=p-vec3(-4.4,0,13.8);a.xz=rot(-.6)*a.xz;d=U(d,tent(a,1.9,2.6,2.));
 vec3 f=p-vec3(3.4,.0,6.);for(float i=0.;i<6.;i++){float t=i*1.047;d=U(d,vec2(cap(f,vec3(cos(t)*.62,.05,sin(t)*.62),vec3(cos(t+.4)*.06,.55,sin(t+.4)*.06),.075),4.));}for(float i=0.;i<9.;i++){float t=i*.698;d=U(d,vec2(ell(f-vec3(cos(t)*.95,.04,sin(t)*.95),vec3(.2,.15,.17)),2.));}
 vec3 fq=f-vec3(0,.62,0);float fl=ell(fq+vec3(.12*(n3(vec3(fq.xy*3.,1.))-.5),0,.12*(n3(vec3(fq.yz*3.,5.))-.5)),vec3(.30*(1.-.55*smoothstep(-.3,.7,fq.y)),.72,.30*(1.-.55*smoothstep(-.3,.7,fq.y))));fl+=.10*fbm(fq*vec3(6,3,6)-1.)-.02;d=U(d,vec2(fl*.55,5.));
 float r=length(p.xz-vec2(3.,5.)),th=atan(p.x-3.,p.z-5.);if(p.z>5.&&r>12.){float s=.042;float ci=floor(th/s);vec3 q=vec3((fract(th/s)-.5)*s*r,p.y,r-15.5);float H=3.1+.5*h11(ci);float w=max(length(q.xz)-.29,q.y-H-(.29-length(q.xz))*1.8);d=U(d,vec2(w*.8,4.));}else if(p.z>5.)d=U(d,vec2(max(14.4-r,.4),4.));
 d=U(d,vec2(cap(p,vec3(4.7,0,10.3),vec3(4.7,6.2,10.3),.06),4.));vec3 b=p-vec3(5.45,4.7,10.3);b.z+=.16*sin(b.x*3.+b.y*1.4);float cut=b.y+1.25-.5*abs(fract(b.x*1.35+.5)-.5)*2.;d=U(d,vec2(max(box(b,vec3(.72,1.35,.02)),-cut)*.6,6.));
 vec3 k=p-vec3(.2,0,8.);k.xz=rot(.3)*k.xz;float rk=min(box(k-vec3(0,1.05,0),vec3(1.05,.05,.05)),cap(vec3(abs(k.x),k.y,k.z),vec3(1.,0,0),vec3(1.,1.1,0),.05));vec3 sq=k;float si=clamp(floor(k.x/.36+.5),-2.,2.);sq.x-=si*.36;rk=min(rk,cap(sq,vec3(0,0,-.35),vec3(0,2.1+.3*h11(si+5.),.12),.022));d=U(d,vec2(rk,4.));float tp=2.1+.3*h11(si+5.);vec3 sp=sq-vec3(0,tp,.12);d=U(d,vec2(cone(sp,.06,.34)*.8,7.));
 vec3 lg=p-vec3(4.9,.2,4.7);lg.xz=rot(.6)*lg.xz;d=U(d,vec2(cap(lg,vec3(-.8,0,0),vec3(.8,0,0),.2),4.));lg=p-vec3(1.9,.2,4.9);lg.xz=rot(-.7)*lg.xz;d=U(d,vec2(cap(lg,vec3(-.7,0,0),vec3(.7,0,0),.2),4.));
 if(p.z>16.)d=U(d,vec2(pine(p),8.));else d=U(d,vec2(17.5-p.z,8.));return d;}
float hgt(vec3 p,float id){if(id<1.5)return .06*fbm(p*4.);if(id<3.5)return .02*fbm(p*vec3(3,8,3));if(id<4.5)return .02*fbm(p*vec3(14,2,14));return .01*fbm(p*8.);}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.85;if(id<1.5)m.col=mix(vec3(.05,.038,.025),vec3(.10,.075,.05),fbm(p*2.));else if(id<2.5)m.col=vec3(.14,.13,.12);else if(id<3.5)m.col=mix(vec3(.26,.19,.12),vec3(.42,.33,.22),fbm(p*2.));else if(id<4.5)m.col=mix(vec3(.08,.045,.025),vec3(.16,.10,.055),fbm(p*vec3(6,1,6)));else if(id<5.5){float y=clamp((p.y-.1)/1.3,0.,1.);m.col=vec3(0);m.em=mix(vec3(24,12.,3.2),vec3(9.,2.0,.22),y);}else if(id<6.5)m.col=vec3(.36,.045,.03);else if(id<7.5){m.col=vec3(.6,.58,.54);m.me=1.;m.ro=.35;}else m.col=vec3(.018,.026,.02);return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.22;if(i==0){p=vec3(3.4,1.25,5.9);c=vec3(48,19,4.6);}else if(i==1){p=vec3(6.6,1.,8.9);c=vec3(9,3.8,1.);}else{p=vec3(1.3,.9,12.6);c=vec3(8,3.4,.9);}}
float dens(vec3 p){return .008+.03*exp(-max(p.y,0.)*.5)*(.3+fbm(p*.4));}
vec3 sky(vec3 d){float f=fbm(vec3(d.xz/(d.y+.3)*1.3,2.));vec3 c=mix(vec3(.030,.042,.062),vec3(.008,.011,.02),smoothstep(0.,.6,d.y));vec3 md=normalize(vec3(-.30,.36,1.));float mo=dot(d,md);c+=vec3(.16,.21,.30)*pow(max(mo,0.),40.);c*=.45+f;c+=vec3(2.,2.2,2.4)*smoothstep(.9990,.9993,mo)*smoothstep(.7,.4,f);return c;}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(.1,1.5,-1.4);ta=vec3(1.75,2.5,8.);fl=1.55;}`,
  },
  // 軍械庫：裝備寶典、配裝模擬
  armory: {
    def: { NL: '4', FOGA: '.014', FOGC: 'vec3(.012,.008,.005)', TMAX: '40.', SKYB: '0.' },
    expo: 0.9, bloom: 0.45,
    glsl: /* glsl */ `
vec2 sword(vec3 p,float L){float w=.062*(1.-.25*p.y/L);float b=max(max(abs(p.x)*.35+abs(p.z)-.022,abs(p.x)-w),max(-p.y,p.y-L+abs(p.x)*1.9));vec2 d=vec2(b*.8,5.);float g=box(p-vec3(0,-.02,0),vec3(.21,.026,.03))-.012;g=min(g,length(p-vec3(0,-.36,0))-.052);g=min(g,length(vec3(abs(p.x)-.21,p.y+.02,p.z))-.036);d=U(d,vec2(g,6.));return U(d,vec2(cap(p,vec3(0,-.05,0),vec3(0,-.33,0),.026),7.));}
vec2 armor(vec3 p){float s=p.x;p.x=abs(p.x);float t=ell(p-vec3(0,1.32,0),vec3(.27,.34,.20));t=smin(t,ell(p-vec3(0,1.02,0),vec3(.20,.24,.16)),.08);t=smin(t,ell(p-vec3(.10,1.42,-.10),vec3(.15,.15,.11)),.05);float sk=max(length(p.xz*vec2(1.,1.25))-.20-(1.0-p.y)*.42,max(p.y-.96,.58-p.y));t=min(t,sk*.8);
 float leg=cap2(p,vec3(.13,.72,0),vec3(.15,.38,-.02),.105,.075);leg=min(leg,cap2(p,vec3(.15,.38,-.02),vec3(.15,.06,.01),.085,.06));leg=min(leg,ell(p-vec3(.15,.40,-.07),vec3(.085,.09,.075)));leg=min(leg,ell(p-vec3(.15,.05,-.09),vec3(.075,.06,.17)));t=min(t,leg);
 float arm=cap2(p,vec3(.36,1.42,0),vec3(.43,1.12,-.02),.085,.068);arm=min(arm,cap2(p,vec3(.43,1.12,-.02),vec3(.40,.84,-.12),.075,.058));arm=min(arm,ell(p-vec3(.40,.78,-.14),vec3(.065,.09,.07)));t=min(t,arm);
 vec2 d=vec2(t,8.);vec3 q=p-vec3(.37,1.50,0);q.xy=rot(.45)*q.xy;float pa=ell(q,vec3(.19,.13,.18));for(float i=0.;i<3.;i++)pa=min(pa,max(ell(q+vec3(-.03*i,.055*i,0),vec3(.19+.012*i,.13,.18+.012*i)),-(q.y+.055*i+.02)));d=U(d,vec2(pa,8.));
 float hd=ell(p-vec3(0,1.80,0),vec3(.135,.185,.16));hd=smin(hd,cap2(p,vec3(0,1.73,-.06),vec3(0,1.64,-.12),.10,.05),.05);float vs=box(p-vec3(.055,1.80,-.15),vec3(.045,.011,.06));hd=max(hd,-vs);hd=min(hd,ell(p-vec3(0,1.93,.02),vec3(.018,.11,.17)));d=U(d,vec2(hd,8.));d=U(d,vec2(tor(p-vec3(0,1.60,0),.14,.035),6.));
 float hn=cap2(p,vec3(.10,1.92,0),vec3(.25,2.02,.03),.035,.022);hn=min(hn,cap2(p,vec3(.25,2.02,.03),vec3(.27,2.2,-.02),.022,.004));d=U(d,vec2(hn,6.));
 float tr=max(abs(length(q/vec3(.205,.145,.195))-1.)-.03,abs(q.y+.0)-.014)*.12;d=U(d,vec2(tr,6.));return d;}
vec2 map(vec3 p){vec2 d=vec2(p.y,1.);float wall=6.4-p.z;float al=max(arch(vec2(p.x-2.35,p.y),1.0,1.75),5.9-p.z);wall=max(wall,-max(al,p.z-7.3));wall=max(wall,-0.);d=U(d,vec2(wall,2.));d=U(d,vec2(7.3-p.z,2.));
 float rim=max(max(arch(vec2(p.x-2.35,p.y),1.2,1.75),-arch(vec2(p.x-2.35,p.y),1.0,1.75)),6.22-p.z);d=U(d,vec2(rim,3.));
 for(float i=0.;i<3.;i++){float x=i==0.?-.4:i==1.?5.1:-4.6;vec3 c=p-vec3(x,0,6.3);float co=length(c.xz)-.32;for(float k=0.;k<3.;k++)co=min(co,length(c.xz-vec2(-.3+.3*k,-.24))-.12);co=min(co,cyl(c-vec3(0,.22,0),.62,.22)-.03);co=min(co,cyl(c-vec3(0,4.3,0),.55,.14)-.05);d=U(d,vec2(co,3.));}
 d=U(d,armor((p-vec3(2.35,.18,6.35))/1.12)*vec2(1.12,1.));d=U(d,vec2(cyl(p-vec3(2.35,.09,6.35),.75,.09)-.01,3.));
 vec3 sh=p-vec3(3.95+2.6*0.,2.85,6.28);
 for(float i=0.;i<2.;i++){vec3 c=p-vec3(i<.5?6.35:-2.5,2.55,6.25);float s=max(length(c-vec3(0,0,1.0))-1.22,length(c.xy)-.62);s=max(s,-(length(c-vec3(0,0,1.0))-1.18));s=min(s,length(c-vec3(0,0,-.2))-.11);d=U(d,vec2(s,9.));vec3 a=c+vec3(0,0,.03);a.z-=.08;a.xy=rot(.785)*a.xy;a.y+=.62;d=U(d,sword(a,1.55));a=c;a.z-=.10;a.xy=rot(-.785)*a.xy;a.y+=.62;d=U(d,sword(a,1.55));}
 vec3 r=p-vec3(6.4,0,5.35);float rk=min(box(r-vec3(0,1.15,.1),vec3(1.05,.05,.07)),box(r-vec3(0,.28,.1),vec3(1.05,.06,.14)));rk=min(rk,box(vec3(abs(r.x)-1.05,r.y-.62,r.z-.1),vec3(.06,.62,.09)));d=U(d,vec2(rk,7.));
 float k=clamp(floor(r.x/.34+.5),-2.,2.);vec3 h=r-vec3(k*.34,0,0);float Hh=1.72+.32*h11(k+4.);d=U(d,vec2(cap(h,vec3(0,.3,0),vec3(0,Hh,0),.02),7.));vec3 e=h-vec3(0,Hh,0);float ax=max(box(e-vec3(.09,-.16,0),vec3(.11,.17,.012)),-(length(e.xy-vec2(.02,-.41))-.15));ax=max(ax,-(length(e.xy-vec2(.02,.09))-.15));if(mod(k,2.)>.5)ax=1e3;d=U(d,vec2(min(cone(e,.035,.33),ax)*.8,5.));
 for(float i=0.;i<3.;i++){vec3 t=p-vec3(i==0.?.55:i==1.?4.15:-3.6,2.25,5.95);d=U(d,vec2(min(cap2(t,vec3(0,-.45,.14),vec3(0,0,0),.03,.07),tor(t,.085,.02)),7.));vec3 f=t-vec3(0,.2,0);d=U(d,vec2((ell(f,vec3(.075,.21,.075))+.05*(fbm(f*9.)-.5))*.6,10.));}
 return d;}
float hgt(vec3 p,float id){if(id<1.5)return .025*brick(p.xz,vec2(1.3,.9))+.01*fbm(p*7.);if(id<2.5)return .045*brick(p.xy,vec2(.95,.42))+.03*fbm(p*5.);if(id<3.5)return .012*fbm(p*8.);if(id>7.5&&id<8.5)return .0035*n3(p*22.);if(id>8.5&&id<9.5){vec3 c=p-vec3(p.x>0.?6.35:-2.5,2.55,6.25);float l=length(c.xy);return .012*smoothstep(.03,.0,abs(l-.5))+.010*smoothstep(.03,.0,abs(l-.26))+.004*n3(p*18.);}return .0015*n3(p*40.);}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.8;if(id<1.5){m.col=mix(vec3(.09,.07,.05),vec3(.16,.125,.09),fbm(p*3.));m.ro=.42;}else if(id<2.5){m.col=mix(vec3(.15,.12,.09),vec3(.25,.20,.145),fbm(p*1.7))*(.75+.5*brickId(p.xy,vec2(.95,.42)));}else if(id<3.5)m.col=mix(vec3(.2,.165,.12),vec3(.28,.23,.17),fbm(p*2.));
 else if(id<5.5){m.col=vec3(.62,.60,.57);m.me=1.;m.ro=.26;}else if(id<6.5){m.col=vec3(.95,.66,.28);m.me=1.;m.ro=.3;}else if(id<7.5){m.col=vec3(.10,.055,.028);m.ro=.55;}else if(id<8.5){m.col=mix(vec3(.24,.235,.24),vec3(.42,.40,.38),fbm(p*6.));m.me=1.;m.ro=.30;}
 else if(id<9.5){vec3 c=p-vec3(p.x>0.?6.35:-2.5,2.55,6.25);float l=length(c.xy);float a=atan(c.y,c.x);m.col=mod(floor(a/PI*4.+8.),2.)<.5?vec3(.24,.03,.02):vec3(.06,.05,.045);if(l>.5||l<.15||abs(l-.28)<.025){m.col=vec3(.85,.6,.27);m.me=1.;}m.ro=.38;}else m.em=mix(vec3(30,14.,3.6),vec3(16,4.6,.7),smoothstep(-.1,.2,p.y-2.45));return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.1;if(i==0){p=vec3(.55,2.5,5.72);c=vec3(11.5,5.2,1.5);}else if(i==1){p=vec3(4.15,2.5,5.72);c=vec3(13.,5.9,1.7);}else if(i==2){p=vec3(-3.6,2.5,5.7);c=vec3(4.5,2.,.55);}else{p=vec3(3.6,3.4,1.2);c=vec3(5.,3.2,1.7);r=.6;}}
float dens(vec3 p){return .006+.012*fbm(p*.7);}
vec3 sky(vec3 d){return vec3(0);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-.1,1.65,1.9);ta=vec3(1.32,1.72,6.);fl=1.5;}`,
  },
  // 鍛造坊：底材寶典、暗金升級
  forge: {
    def: { NL: '3', FOGA: '.02', FOGC: 'vec3(.014,.007,.003)', TMAX: '40.', SKYB: '0.' },
    expo: 1.05, bloom: 0.75, spark: { n: 0.10, cell: 60, size: 0.8, len: 3.4, col: [12, 5, 1.2], dir: [-0.5, 1] },
    glsl: /* glsl */ `
vec2 map(vec3 p){vec2 d=vec2(p.y,1.);d=U(d,vec2(7.6-p.z,2.));
 vec3 f=p-vec3(4.9,0,6.6);float b=box(f-vec3(0,1.5,.4),vec3(1.75,1.5,1.1));float hd=max(pyr(f-vec3(0,3.,.4),1.95,4.2),-p.y+3.);b=min(b,hd);b=min(b,box(f-vec3(0,3.,.4),vec3(1.95,.14,1.3)));float op=max(arch(f.xy-vec2(0,.95),.85,.45),max(.95-f.y,f.z-.6));b=max(b,-op);b=min(b,max(max(arch(f.xy-vec2(0,.95),1.05,.45),-arch(f.xy-vec2(0,.95),.85,.45)),max(abs(f.z+.72)-.12,.95-f.y)));b=min(b,box(f-vec3(0,.86,-.85),vec3(1.2,.09,.35)));d=U(d,vec2(b,3.));
 float co=p.y-1.02-.22*smoothstep(1.,.0,abs(f.x))-.16*fbm(p*6.);d=U(d,vec2(max(co,max(abs(f.x)-.85,max(-f.z-.62,f.z-.65)))*.6,4.));
 vec3 a=p-vec3(1.95,0,4.2);a.xz=rot(-.25)*a.xz;float st=cyl(a-vec3(0,.36,0),.46-.05*a.y,.36)-.02;d=U(d,vec2(st,5.));vec3 q=a-vec3(0,.72,0);float an=box(q-vec3(0,.09,0),vec3(.42,.08,.27))-.02;an=smin(an,box(q-vec3(0,.28,0),vec3(.21,.2,.15))-.02,.12);an=smin(an,box(q-vec3(.03,.55,0),vec3(.47,.105,.17))-.015,.06);vec3 h=q-vec3(-.46,.57,0);h.y*=1.35;an=smin(an,cap2(h,vec3(.05,0,0),vec3(-.55,.06,0),.135,.012),.04);an=max(an,-box(q-vec3(.42,.66,0),vec3(.035,.09,.035)));d=U(d,vec2(an*.8,6.));
 vec3 bl=q-vec3(-.02,.70,0);bl.xz=rot(.35)*bl.xz;d=U(d,vec2(box(bl,vec3(.52,.018,.045))-.006,7.));d=U(d,vec2(cap(bl,vec3(.5,0,0),vec3(.95,0,0),.026),5.));
 vec3 hm=p-vec3(2.75,.0,3.9);hm.xy=rot(-.35)*hm.xy;d=U(d,vec2(cap(hm,vec3(0,.05,0),vec3(0,.98,0),.028),5.));d=U(d,vec2(box(hm-vec3(0,.98,0),vec3(.19,.075,.075))-.015,6.));
 for(float i=0.;i<5.;i++){vec3 c=p-vec3(-1.+i*1.05+.3*h11(i),0,6.1+.5*h11(i+2.));float L=2.4+1.3*h11(i+5.);float y=c.y-L;float k=floor(y/.17);vec3 l=vec3(c.x,mod(y,.17)-.085,c.z);if(mod(k,2.)<.5)l.xz=l.zx;l.y=max(abs(l.y)-.045,0.);float ch=length(vec2(length(l.xy)-.045,l.z))-.014;d=U(d,vec2(max(ch,-y)*.8,6.));if(i==1.||i==3.)d=U(d,vec2(tor((c-vec3(0,L-.13,0)).xzy,.13,.022),6.));}
 vec3 bk=p-vec3(.35,.0,4.9);float bu=max(cyl(bk-vec3(0,.3,0),.33+.08*bk.y,.3),-cyl(bk-vec3(0,.4,0),.29+.08*bk.y,.3));bu=min(bu,tor(bk-vec3(0,.45,0),.37,.02));d=U(d,vec2(bu,5.));
 for(float i=0.;i<4.;i++){vec3 s=p-vec3(-1.6+i*.62,1.95,7.42);float bd=box(s,vec3(.035+.02*h11(i),.75,.012))-.004;bd=min(bd,box(s-vec3(0,.76,0),vec3(.16,.025,.03)));d=U(d,vec2(bd,6.));}
 float bm=min(box(p-vec3(0,4.6,5.),vec3(9.,.16,.16)),box(vec3(mod(p.x+1.5,3.)-1.5,p.y-4.85,p.z-5.),vec3(.12,.12,4.)));d=U(d,vec2(bm,5.));return d;}
float hgt(vec3 p,float id){if(id<1.5)return .03*brick(p.xz,vec2(.8,.8))+.03*fbm(p*5.);if(id<2.5)return .05*brick(p.xy,vec2(.8,.36))+.04*fbm(p*4.);if(id<3.5)return .035*brick(vec2(p.x+p.z,p.y),vec2(.5,.22))+.02*fbm(p*7.);if(id<4.5)return .05*fbm(p*12.);if(id<5.5)return .012*fbm(p*vec3(18,3,18));return .004*n3(p*20.)+.004*n3(p*7.);}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.85;if(id<1.5){m.col=mix(vec3(.05,.04,.032),vec3(.11,.085,.065),fbm(p*2.));m.ro=.6;}else if(id<2.5)m.col=mix(vec3(.10,.08,.065),vec3(.18,.145,.11),fbm(p*2.))*(.7+.6*brickId(p.xy,vec2(.8,.36)));else if(id<3.5)m.col=mix(vec3(.13,.07,.045),vec3(.23,.13,.085),fbm(p*2.))*(.6+.8*brickId(vec2(p.x+p.z,p.y),vec2(.5,.22)));
 else if(id<4.5){float f=fbm(p*7.);m.col=vec3(.02);m.em=mix(vec3(.9,.09,.01),vec3(20.,7.2,1.1),smoothstep(.35,.62,f));}else if(id<5.5)m.col=mix(vec3(.06,.034,.018),vec3(.14,.08,.042),fbm(p*vec3(9,2,9)));else if(id<6.5){m.col=mix(vec3(.20,.19,.19),vec3(.40,.38,.36),fbm(p*5.));m.me=1.;m.ro=.36;}else{m.em=mix(vec3(17.,8.2,2.1),vec3(9.,1.6,.12),smoothstep(-.1,.55,p.x-1.9));}return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.3;if(i==0){p=vec3(4.9,1.75,5.75);c=vec3(30,10.8,2.);}else if(i==1){p=vec3(1.95,1.75,4.1);c=vec3(4.6,1.9,.42);r=.15;}else{p=vec3(-2.4,3.0,3.4);c=vec3(1.1,1.4,1.9);r=.5;}}
float dens(vec3 p){return .006+.022*fbm(p*.8-vec3(0,1.,0));}
vec3 sky(vec3 d){return vec3(0);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(.25,1.62,.9);ta=vec3(1.55,1.62,5.);fl=1.62;}`,
  },
  // 祕法聖所：技能寶典
  arcane: {
    def: { NL: '3', FOGA: '.006', FOGC: 'vec3(.004,.004,.010)', TMAX: '80.', SKYB: '.3' },
    expo: 1.1, bloom: 0.75, spark: { n: 0.10, cell: 60, size: 0.8, len: 1, col: [2.2, 1.8, 3.4] },
    glsl: /* glsl */ `
float ring(vec3 p,float r,float w,float t){return length(max(abs(vec2(length(p.xz)-r,p.y))-vec2(t,w),0.))-.015;}
vec3 C=vec3(3.0,3.1,7.5);
vec3 R1(vec3 q){q.xy=rot(.5)*q.xy;q.yz=rot(.35)*q.yz;return q;}vec3 R2(vec3 q){q.xy=rot(-.9)*q.xy;q.yz=rot(.6)*q.yz;return q;}vec3 R3(vec3 q){q.yz=rot(1.35)*q.yz;q.xy=rot(.2)*q.xy;return q;}
float hel(vec3 p,float ph){float a=atan(p.z,p.x);float r=length(p.xz);float R0=.95+.55*sin(p.y*.8+ph);float k=p.y*1.25+ph;vec2 c=vec2(cos(k),sin(k))*R0;return max(length(p.xz-c)-.035-.02*sin(p.y*7.+ph),abs(p.y)-3.4)*.6;}
vec2 map(vec3 p){vec3 q=p-C;vec2 d=vec2(ring(R1(q),2.45,.14,.05),1.);d=U(d,vec2(ring(R2(q),2.05,.11,.045),1.));d=U(d,vec2(ring(R3(q),1.65,.09,.04),1.));
 d=U(d,vec2(length(q)-.42-.02*sin(q.y*30.),2.));
 vec3 b=q+vec3(0,3.4,0);float pl=max(length(b.xz)-2.6+.1*fbm(b*3.),abs(b.y)-.22);pl=min(pl,max(length(b.xz)-1.7,abs(b.y-.3)-.14));pl=min(pl,max(length(b.xz)-.85+.25*b.y,abs(b.y-.75)-.4));float rk=max(length(b.xz)-2.35*(1.+b.y*.38)+.7*(fbm(b*1.6)-.5),b.y+.1);rk=max(rk,-b.y-2.6);d=U(d,vec2(min(pl,rk*.6),3.));
 for(float i=0.;i<15.;i++){vec3 s=p-(C+vec3(-2.9-i*.62,-3.5-.16*i+.05*sin(i*3.),-.6-.20*i+.55*sin(i*.45)));s.xz=rot(.28*cos(i*.45))*s.xz;d=U(d,vec2(box(s,vec3(.26,.07,.72))-.015,3.));}
 for(float i=0.;i<5.;i++){vec3 s=p-vec3(-6.5+i*4.6,1.+4.2*h11(i+2.),15.+6.*h11(i));float r=1.1+1.3*h11(i+5.);float k=max(length(s.xz)-r*(1.+s.y*.45)+.6*(fbm(s*1.5)-.5),s.y);k=max(k,-s.y-2.6);k=min(k,max(length(s.xz)-r-.08,abs(s.y)-.1));vec3 c=s;c.xz=abs(c.xz)-r*.55;k=min(k,max(length(c.xz)-.13,abs(c.y-.9-.5*h11(i+s.x*0.))-.9));d=U(d,vec2(k*.6,3.));}
 d=U(d,vec2(hel(q,0.),4.));d=U(d,vec2(hel(q,2.09),5.));d=U(d,vec2(hel(q,4.19),6.));return d;}
float hgt(vec3 p,float id){if(id<1.5)return .004*n3(p*18.);if(id>2.5&&id<3.5)return .04*fbm(p*4.);return 0.;}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.8;vec3 q=p-C;if(id<1.5){m.col=vec3(.86,.60,.27);m.me=1.;m.ro=.27;vec3 r=abs(length(q)-2.45)<.2?R1(q):abs(length(q)-2.05)<.17?R2(q):R3(q);float a=atan(r.z,r.x)/6.2832*36.;float g=h11(floor(a)+floor(length(q)*5.));vec2 u=vec2(fract(a)-.5,r.y*8.);float gl=min(abs(u.x),abs(u.y-u.x*(g*3.-1.5)));if(gl<.07&&abs(u.y)<.62&&abs(u.x)<.36)m.em=vec3(1.4,2.2,4.2);}
 else if(id<2.5){m.em=vec3(3.2,3.6,6.5)*(.5+1.2*fbm(q*6.));}else if(id<3.5){m.col=mix(vec3(.10,.095,.11),vec3(.22,.20,.21),fbm(p*2.));}else if(id<4.5)m.em=vec3(1.6,5.,11.);else if(id<5.5)m.em=vec3(13.,3.8,.55);else m.em=vec3(10.,8.,2.);return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.4;if(i==0){p=C;c=vec3(16,18,34);}else if(i==1){p=C+vec3(1.4,-1.6,-1.6);c=vec3(24,9,1.8);}else{p=C+vec3(-3.6,1.4,-2.6);c=vec3(5,11,22);}}
float dens(vec3 p){return .005+.022*fbm(p*.45);}
vec3 sky(vec3 d){float f=fbm(d*3.2+2.),g=fbm(d*7.+f*2.);vec3 c=vec3(.004,.004,.011)+vec3(.020,.010,.040)*smoothstep(.5,.85,f)*g*2.+vec3(.006,.018,.042)*smoothstep(.5,.8,g);vec3 s=floor(d*150.);float h=h31(s);vec3 u=fract(d*150.)-.5;c+=vec3(.9,.95,1.2)*step(.9965,h)*exp(-dot(u,u)*28.)*(1.+4.*h31(s+3.));return c;}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-.6,2.9,-.2);ta=vec3(1.35,2.5,7.);fl=1.55;}`,
  },
  // 齒輪與沙漏：機制斷點
  gears: {
    def: { NL: '3', SUN: 'vec3(-.55,.62,-.5)', SUNC: 'vec3(4.2,2.7,1.2)', SUNR: '.015', FOGA: '.014', FOGT: '14.', FOGC: 'vec3(.010,.007,.004)', TMAX: '30.', SKYB: '0.' },
    expo: 1.0, bloom: 0.5, spark: { n: 0.05, cell: 80, size: 0.8, len: 1, col: [2, 1.3, 0.5] },
    glsl: /* glsl */ `
float SUNM(vec3 p){vec2 q=p.xz+vec2(-.887,-.806)*(6.-p.y);q.x=q.x+q.y*.2;float a=smoothstep(.42,.30,abs(mod(q.x+.6,2.3)-1.15))*step(-3.5,q.x)*step(q.x,3.5);return a*smoothstep(1.7,1.4,abs(q.y-1.6));}
float gear(vec3 p,float r,float n,float t,float ph,float sp){float l=length(p.xy),a=atan(p.y,p.x)+ph;float s=6.28318/n;float k=(mod(a,s)-s*.5);float th=smoothstep(.36,.20,abs(k)/s);float d=l-r-(.11+.02*r)*th;float in_=max(l-r*.80,-(l-r*.30));float sa=6.28318/sp;float b=abs(mod(a,sa)-sa*.5)*l;in_=max(in_,.075+.03*r-b);d=max(d,-in_);d=max(d,abs(p.z)-t);float hub=max(l-r*.17,abs(p.z)-t-.07);d=min(d,hub);d=min(d,max(abs(l-r*.88)-.022,abs(p.z)-t-.02));return max(d,-max(l-r*.07,-p.z-t))*.7;}
vec2 map(vec3 p){vec2 d=vec2(p.y,1.);d=U(d,vec2(7.-p.z,2.));
 d=U(d,vec2(gear(p-vec3(4.6,2.9,6.2),1.95,32.,.13,.0,6.),3.));d=U(d,vec2(gear(p-vec3(1.93,3.95,6.2),.82,14.,.13,.10,5.),4.));d=U(d,vec2(gear(p-vec3(6.9,1.05,6.0),1.15,20.,.11,.07,5.),4.));d=U(d,vec2(gear(p-vec3(2.35,1.55,6.42),1.35,24.,.10,.05,8.),3.));d=U(d,vec2(gear(p-vec3(.25,2.7,6.5),1.1,18.,.09,.2,6.),4.));d=U(d,vec2(gear(p-vec3(6.7,4.9,6.4),1.2,20.,.1,.1,4.),3.));d=U(d,vec2(gear(p-vec3(-2.1,3.9,6.6),1.65,28.,.08,.1,7.),3.));d=U(d,vec2(gear(p-vec3(-1.4,1.05,6.6),.95,16.,.08,.2,5.),4.));d=U(d,vec2(gear(p-vec3(-4.6,1.9,6.6),1.6,26.,.08,.1,6.),4.));
 for(float i=0.;i<3.;i++){vec3 q=p-vec3(-3.4+i*5.8,0,6.75);d=U(d,vec2(box(q-vec3(0,3.,0),vec3(.16,3.4,.12)),5.));}d=U(d,vec2(box(p-vec3(0,5.55,6.7),vec3(12.,.16,.16)),5.));
 vec3 h=p-vec3(3.05,0,3.9);float y=h.y-1.42;float R0=.075+.44*pow(sin(clamp(abs(y)/.86,0.,1.)*PI*.5+.0),1.6)*smoothstep(1.02,.62,abs(y));R0=.06+.42*smoothstep(0.,.42,abs(y))*sqrt(clamp(1.-pow(abs(y)/.98,6.),0.,1.));
 float r=length(h.xz);float gl=max(r-R0,abs(y)-.86)*.6;float sand=max(r-R0+.03,min(max(y+.32-.24*(1.-r/.42)*0.-.0+r*.55-.16,-y-.86),max(y-.46+.0-.22*(r/.42),-y+.0)))*.6;sand=min(sand,max(r-.014,abs(y+.2)-.3));d=U(d,vec2(sand,7.));
 float cp=min(cyl(h-vec3(0,.46,0),.60,.07),cyl(h-vec3(0,2.38,0),.60,.07))-.02;cp=min(cp,min(cyl(h-vec3(0,.33,0),.70,.06),cyl(h-vec3(0,2.51,0),.50,.05))-.02);d=U(d,vec2(cp,3.));for(float i=0.;i<4.;i++){float a=i*1.5708+.5;vec3 c=h-vec3(cos(a)*.53,1.42,sin(a)*.53);float ps=length(c.xz)-.032-.012*cos(c.y*26.)*step(abs(c.y),.8);d=U(d,vec2(max(ps,abs(c.y)-.96)*.8,3.));}
 d=U(d,vec2(cyl(h-vec3(0,.13,0),.85,.13)-.02,2.));return d;}
float hgt(vec3 p,float id){if(id<1.5)return .03*brick(p.xz,vec2(1.2,1.2))+.01*fbm(p*8.);if(id<2.5)return .05*brick(p.xy,vec2(1.1,.5))+.03*fbm(p*4.);return .004*n3(p*15.)+.002*n3(p*45.);}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.8;if(id<1.5){m.col=mix(vec3(.07,.055,.04),vec3(.13,.10,.07),fbm(p*2.));m.ro=.45;}else if(id<2.5)m.col=mix(vec3(.10,.08,.06),vec3(.17,.135,.10),fbm(p*2.))*(.75+.5*brickId(p.xy,vec2(1.1,.5)));else if(id<3.5){m.col=mix(vec3(.80,.52,.20),vec3(.50,.27,.10),smoothstep(.45,.7,fbm(p*3.)));m.me=1.;m.ro=.33;}else if(id<4.5){m.col=mix(vec3(.45,.43,.41),vec3(.30,.17,.09),smoothstep(.45,.7,fbm(p*3.+5.)));m.me=1.;m.ro=.4;}else if(id<5.5)m.col=vec3(.09,.05,.028);else{m.col=vec3(.9,.6,.2);m.em=vec3(2.6,1.2,.26)*(.5+.9*n3(p*40.));}return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.25;if(i==0){p=vec3(3.05,1.3,3.1);c=vec3(6.5,3.6,1.1);}else if(i==1){p=vec3(6.6,2.6,4.2);c=vec3(9,4.6,1.4);}else{p=vec3(-3.8,4.2,4.4);c=vec3(1.6,1.7,1.9);}}
float dens(vec3 p){return .010+.02*fbm(p*.8);}
vec3 sky(vec3 d){return vec3(0);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-.5,2.2,-1.6);ta=vec3(1.35,2.15,6.);fl=1.68;}`,
  },
  // 煉金台與方塊：方塊工坊、詞綴
  alchemy: {
    def: { NL: '5', FOGA: '.02', FOGC: 'vec3(.007,.006,.005)', TMAX: '14.', SKYB: '0.', DOF: '.018' },
    expo: 1.1, bloom: 0.65,
    glsl: /* glsl */ `
float bot(vec3 p,float r,float h,float nk){float y=p.y,l=length(p.xz);float b=length(vec2(max(l-r*.55,0.),max(abs(y-h*.4)-h*.22,0.)))-r*.45;b=smin(b,max(l-nk,max(y-h,-y+h*.4)),.05);b=min(b,length(vec2(l-nk,y-h))-.018);return max(b,-y);}
vec2 map(vec3 p){vec2 d=vec2(box(p-vec3(1.,.9,3.2),vec3(5.,.10,1.5))-.02,1.);d=U(d,vec2(5.7-p.z,2.));
 vec3 q=(p-vec3(2.05,1.47,2.75))/1.3;q.xz=rot(.62)*q.xz;vec3 a=abs(q);float cb=box(q,vec3(.335))-.02;float pat=1e3;vec2 f=a.x>a.y&&a.x>a.z?q.yz:a.y>a.z?q.xz:q.xy;vec2 g=abs(f);pat=abs(length(f)-.17)-.010;pat=min(pat,abs(max(g.x,g.y)-.245)-.009);pat=min(pat,max(abs(g.x-g.y)-.010,.17-length(f)));pat=min(pat,max(min(g.x,g.y)-.009,length(f)-.17));pat=min(pat,length(f)-.05);float gr=max(-cb-.028,pat);cb=max(cb,-max(pat,-.03-cb-.0));d=U(d,vec2(cb*1.04,3.));d=U(d,vec2(box(q,vec3(.332))*1.3,4.));vec3 e=a-.335;float ed=min(min(length(e.xy),length(e.yz)),length(e.xz))-.028;ed=max(ed,max(a.x,max(a.y,a.z))-.37);d=U(d,vec2(ed*1.3,5.));d=U(d,vec2((length(a-.35)-.055)*1.3,5.));
 d=U(d,vec2(bot(p-vec3(3.05,1.02,3.35),.30,.78,.07),6.));d=U(d,vec2(bot(p-vec3(3.35,1.02,2.6),.20,.52,.05),7.));d=U(d,vec2(bot(p-vec3(.55,1.02,3.35),.22,.62,.055),8.));d=U(d,vec2(bot(p-vec3(4.15,1.02,3.35),.26,.95,.06),9.));
 for(float i=0.;i<4.;i++){vec3 c=p-vec3(i==0.?1.12:i==1.?2.35:i==2.?-.7:3.9,1.02,i==0.?2.35:i==1.?3.7:i==2.?3.5:2.3);float H=.22+.35*h11(i+2.);d=U(d,vec2(cyl(c-vec3(0,H*.5,0),.05,H*.5)-.012,10.));d=U(d,vec2(cyl(c-vec3(0,.015,0),.13,.012)-.01,5.));d=U(d,vec2(ell(c-vec3(0,H+.085,0),vec3(.022,.065,.022)),11.));}
 vec3 b=p-vec3(-.15,1.09,2.9);b.xz=rot(-.3)*b.xz;d=U(d,vec2(box(b,vec3(.36,.065,.27))-.01,12.));b=p-vec3(-.12,1.23,2.92);b.xz=rot(.15)*b.xz;d=U(d,vec2(box(b,vec3(.31,.055,.23))-.01,13.));
 vec3 s=p-vec3(2.55,1.085,2.2);s.xz=rot(.5)*s.xz;d=U(d,vec2(min(cap(s,vec3(-.42,0,0),vec3(.42,0,0),.058),cap(s,vec3(-.47,0,0),vec3(.47,0,0),.022)),14.));
 float sh=1e3;for(float i=0.;i<3.;i++)sh=min(sh,box(p-vec3(1.5,1.75+i*.92,5.3),vec3(6.,.05,.36)));sh=min(sh,box(vec3(mod(p.x+1.3,3.)-1.5,p.y-2.7,p.z-5.35),vec3(.06,1.4,.38)));d=U(d,vec2(sh,1.));
 float ry=clamp(floor((p.y-1.78)/.92),0.,2.);float cx=floor(p.x/.52);vec3 c=vec3(mod(p.x,.52)-.26,p.y-1.80-ry*.92,p.z-5.25);float hh=h11(cx+ry*17.);if(hh>.18&&abs(mod(p.x+1.3,3.)-1.5)>.22&&abs(p.x)<6.)d=U(d,vec2(bot(c,.11+.07*h11(cx+3.+ry),.36+.3*h11(cx+ry*5.),.035)*.8,20.));else d=U(d,vec2(max(abs(c.x)-.26,.05)+.08,20.));
 vec3 st=p-vec3(-1.7,0,3.);return d;}
float hgt(vec3 p,float id){if(id<1.5)return .006*fbm(p*vec3(3,20,20));if(id<2.5)return .04*brick(p.xy,vec2(.7,.32))+.03*fbm(p*6.);if(id<3.5)return .003*n3(p*30.);return 0.;}
Mat glass(vec3 c,vec3 p,float lo){Mat m;m.col=c*.3;m.ro=.12;m.me=0.;m.em=c*(.35+1.1*fbm(p*6.))*lo;return m;}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.6;if(id<1.5){m.col=mix(vec3(.075,.04,.02),vec3(.16,.09,.045),fbm(p*vec3(2,12,12)));m.ro=.45;}else if(id<2.5){m.col=mix(vec3(.08,.065,.05),vec3(.14,.11,.085),fbm(p*2.));m.ro=.9;}else if(id<3.5){m.col=mix(vec3(.42,.24,.10),vec3(.22,.13,.07),fbm(p*7.));m.me=1.;m.ro=.36;}else if(id<4.5)m.em=vec3(15.,6.2,1.1);else if(id<5.5){m.col=vec3(.92,.64,.28);m.me=1.;m.ro=.28;}
 else if(id<6.5)return glass(vec3(.35,2.6,.5),p,step(p.y,1.50));else if(id<7.5)return glass(vec3(3.2,.35,.18),p,step(p.y,1.32));else if(id<8.5)return glass(vec3(1.5,.5,3.4),p,step(p.y,1.38));else if(id<9.5)return glass(vec3(.25,1.6,3.2),p,step(p.y,1.6));
 else if(id<10.5){m.col=vec3(.7,.6,.42);m.em=vec3(.3,.13,.03);}else if(id<11.5)m.em=vec3(26,12.5,3.2);else if(id<12.5)m.col=vec3(.17,.04,.025);else if(id<13.5)m.col=vec3(.04,.07,.055);else if(id<14.5)m.col=vec3(.55,.44,.28);
 else{float ry=clamp(floor((p.y-1.78)/.92),0.,2.);float cx=floor(p.x/.52);float h=h11(cx*1.7+ry*9.);vec3 c=h<.25?vec3(.5,1.7,.5):h<.5?vec3(1.7,.6,.2):h<.75?vec3(.9,.4,1.7):vec3(.3,1.,1.7);return glass(c,p,(.03+.16*h11(cx*3.1+ry))*step(fract((p.y-1.80)/.92),.22+.12*h));}return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.05;if(i==0){p=vec3(1.12,1.62,2.33);c=vec3(1.9,.92,.27);}else if(i==1){p=vec3(2.35,1.75,3.7);c=vec3(2.1,1.,.28);}else if(i==2){p=vec3(1.95,1.7,1.95);c=vec3(2.4,1.,.2);r=.2;}else if(i==3){p=vec3(-.7,1.62,3.5);c=vec3(1.2,.56,.16);}else{p=vec3(3.3,1.6,2.9);c=vec3(.35,1.5,.55);r=.25;}}
float dens(vec3 p){return .015+.05*fbm(p*1.6);}
vec3 sky(vec3 d){return vec3(0);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(.55,1.95,-.35);ta=vec3(1.18,1.56,2.95);fl=1.75;}`,
  },
  // 寶庫與聖杯：聖杯追蹤、估價、道具聖物
  hoard: {
    def: { NL: '3', SUN: 'vec3(.12,1.,-.22)', SUNC: 'vec3(11.,8.4,4.8)', SUNR: '.02', FOGA: '.02', FOGT: '14.', FOGC: 'vec3(.010,.007,.004)', TMAX: '26.', SKYB: '0.', STEP: '.62' },
    expo: 0.95, bloom: 0.55, spp: 1.4, spark: { n: 0.05, cell: 80, size: 0.8, len: 1, col: [2.4, 1.7, 0.7] },
    glsl: /* glsl */ `
float mound(vec2 p){vec2 q=p-vec2(2.9,5.2);return 1.15*exp(-dot(q*vec2(.42,.55),q*vec2(.42,.55)))+.75*exp(-dot((p-vec2(6.,5.8))*.6,(p-vec2(6.,5.8))*.6))+.5*exp(-dot((p-vec2(-.8,6.4))*.6,(p-vec2(-.8,6.4))*.6))-.10+.12*n2(p*1.3);}
float coins(vec3 p){float d=1e3;for(float k=0.;k<3.;k++){float s=.21;vec2 g=p.xz+k*vec2(.071,.113);vec2 c=floor(g/s);vec2 o=(c+.5+.35*(vec2(h21(c+k),h21(c+k+7.))-.5))*s-k*vec2(.071,.113);float h=mound(o)+.028*k-.02;vec3 q=p-vec3(o.x,h,o.y);float a=(h21(c+k*3.+2.)-.5)*1.5,b=(h21(c+k*3.+4.)-.5)*1.5;q.xy=rot(a)*q.xy;q.yz=rot(b)*q.yz;d=min(d,cyl(q,.092,.009)-.004);}return d;}
float SUNM(vec3 p){vec2 q=p.xz+vec2(.12,-.22)*(7.-p.y);return smoothstep(1.15,.75,length(q-vec2(3.5,4.)))+.012;}
float chal(vec3 p){float r=length(p.xz),y=p.y;float R0=y<.05?.30:y<.12?mix(.28,.10,(y-.05)/.07):y<.52?.055+.045*exp(-pow((y-.32)/.05,2.)):.06;float st=max(r-R0,max(y-.6,-y));float b=abs(length(vec3(p.x,min(y-.92,0.),p.z)*vec3(1.,.92,1.))-.34)-.014;b=max(b,y-1.12);b=max(b,.52-y);float d=min(st*.6,b);d=min(d,tor(p-vec3(0,1.12,0),.342,.022));d=min(d,tor(p-vec3(0,.86,0),.352,.014));return d;}
vec2 map(vec3 p){vec2 d=vec2(p.y+.02,1.);d=U(d,vec2(8.6-p.z,2.));vec3 q=p;q.x=mod(p.x+1.9,4.4)-2.2;float ar=max(max(arch(q.xy,1.75,2.6),-arch(q.xy,1.45,2.6)),8.2-p.z);d=U(d,vec2(ar,2.));
 float m=mound(p.xz);if(p.y<m+.35)d=U(d,vec2(coins(p),3.));else d=U(d,vec2((p.y-m-.2)*.7,3.));d=U(d,vec2((p.y-m+.03)*.6,3.5));
 vec3 pd=p-vec3(2.9,0,5.);float ps=cyl(pd-vec3(0,.72,0),.40-.05*sin(pd.y*2.),.72)-.02;ps=min(ps,cyl(pd-vec3(0,1.47,0),.52,.06)-.02);d=U(d,vec2(ps,2.));d=U(d,vec2(chal((pd-vec3(0,1.55,0))/1.05)*1.05,4.));
 for(float i=0.;i<6.;i++){float a=i*1.0472+.2;vec3 g=pd-vec3(0,2.45,0)-vec3(cos(a)*.362,0,sin(a)*.362);d=U(d,vec2((abs(g.x)+abs(g.y)*.8+abs(g.z)-.05)*.55,5.+mod(i,2.)));}
 vec3 c=p-vec3(5.35,.62,5.5);c.xz=rot(-.55)*c.xz;c.yz=rot(-.12)*c.yz;float bx=box(c-vec3(0,.2,0),vec3(.72,.32,.44))-.02;bx=max(bx,-box(c-vec3(0,.42,0),vec3(.65,.4,.37)));d=U(d,vec2(bx,8.));vec3 l=c-vec3(0,.52,.44);l.yz=rot(-1.15)*l.yz;l.z+=.44;float ld=max(max(length(l.yz*vec2(1.,1.))-.45,abs(l.x)-.73),-l.y);ld=max(ld,-max(length(l.yz)-.39,abs(l.x)-.66));d=U(d,vec2(ld,8.));float bd=1e3;for(float i=-1.;i<2.;i++){vec3 e=c-vec3(i*.55,.2,0);bd=min(bd,max(box(e,vec3(.05,.345,.465)),-box(e-vec3(0,.2,0),vec3(.2,.42,.38))));vec3 u=l;u.x-=i*.55;bd=min(bd,max(max(abs(length(u.yz)-.455)-.018,abs(u.x)-.05),-u.y));}bd=min(bd,box(c-vec3(0,.36,-.47),vec3(.10,.12,.03)));d=U(d,vec2(bd,9.));float cc=c.y-.40-.12*cos(c.x*2.)-.05*n3(c*14.);d=U(d,vec2(max(cc,box(c,vec3(.64,.7,.36)))*.6,3.));
 for(float i=0.;i<7.;i++){vec3 g=p-vec3(1.4+i*.62,0,4.05+.5*sin(i*2.3));g.y-=mound(g.xz+p.xz-g.xz)+.05;g.xz=rot(i)*g.xz;d=U(d,vec2((abs(g.x)+abs(g.y)*1.1+abs(g.z)-.10)*.5,5.+mod(i,3.)));}
 vec3 u=p-vec3(1.15,0,4.6);u.y-=mound(vec2(1.15,4.6))+.10;u.xy=rot(1.15)*u.xy;d=U(d,vec2(chal((u+vec3(0,.3,0))/.62)*.62,4.));
 for(float i=0.;i<2.;i++){vec3 t=p-vec3(-1.7+i*8.8,2.5,8.);d=U(d,vec2(cap2(t,vec3(0,-.4,.2),vec3(0,0,0),.03,.07),8.));d=U(d,vec2(ell(t-vec3(0,.2,0),vec3(.075,.2,.075)),10.));}
 return d;}
float hgt(vec3 p,float id){if(id<1.5)return .03*brick(p.xz,vec2(1.,1.));if(id<2.5)return .045*brick(vec2(p.x+p.z*.5,p.y),vec2(.95,.42))+.03*fbm(p*5.);if(id>7.5&&id<8.5)return .01*fbm(p*vec3(3,20,20));if(id>3.6&&id<4.5){return .004*n3(p*24.);}return 0.;}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.8;if(id<1.5)m.col=vec3(.08,.06,.045);else if(id<2.5)m.col=mix(vec3(.13,.105,.08),vec3(.22,.18,.13),fbm(p*2.))*(.75+.5*brickId(vec2(p.x+p.z*.5,p.y),vec2(.95,.42)));else if(id<4.5){m.col=mix(vec3(.95,.66,.24),vec3(.72,.42,.14),n3(p*9.));m.me=1.;m.ro=id>3.7?.16:.27;}
 else if(id<5.5){m.col=vec3(.7,.02,.03);m.em=vec3(.7,.02,.03);m.ro=.1;}else if(id<6.5){m.col=vec3(.03,.45,.16);m.em=vec3(.02,.45,.14);m.ro=.1;}else if(id<7.5){m.col=vec3(.05,.15,.75);m.em=vec3(.04,.14,.8);m.ro=.1;}else if(id<8.5)m.col=mix(vec3(.09,.045,.022),vec3(.17,.09,.045),fbm(p*vec3(2,9,9)));else if(id<9.5){m.col=vec3(.45,.36,.25);m.me=1.;m.ro=.4;}else m.em=vec3(24,11.,2.8);return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.12;if(i==0){p=vec3(-1.7,2.8,7.7);c=vec3(5.5,2.5,.7);}else if(i==1){p=vec3(7.1,2.8,7.7);c=vec3(8,3.7,1.);}else{p=vec3(3.4,3.2,2.6);c=vec3(1.1,.7,.3);r=.5;}}
float dens(vec3 p){float b=length(p.xz-vec2(2.9,5.))-.0;return .010+.035*smoothstep(1.3,.3,b)*(.5+fbm(p*1.4));}
vec3 sky(vec3 d){return vec3(0);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(.55,2.0,.5);ta=vec3(1.75,1.72,5.);fl=1.62;}`,
  },
  // 第一章：荒原與修道院
  moor: {
    def: { NL: '2', SUN: 'vec3(-.7,.5,.35)', SUNC: 'vec3(.20,.25,.24)', SUNR: '.08', FOGA: '.017', FOGC: 'vec3(.040,.050,.046)', TMAX: '130.' },
    expo: 0.85, bloom: 0.55, tint: [0.98, 1.02, 0.98],
    glsl: /* glsl */ `
float path(float z){return -.4+1.6*sin(z*.13)+z*.10;}
float gnd(vec2 p){float h=5.2*smoothstep(30.,8.,length((p-vec2(12.,44.))*vec2(.9,1.)))+1.3*fbm2(p*.12)-.9;float w=smoothstep(.55,1.6,abs(p.x-path(p.y)));return h+.10*w+.16*fbm2(p*1.6)*w;}
float tree(vec3 p,float sd1){float d=cap2(p,vec3(0,-.3,0),vec3(.1,1.5,0),.16,.10);p-=vec3(.1,1.45,0);float s=1.;for(int i=0;i<7;i++){p.x=abs(p.x);p.xz=rot(1.9+sd1)*p.xz;p.xy=rot(.52+.12*sin(float(i)*2.+sd1*5.))*p.xy;d=min(d,cap2(p,vec3(0),vec3(0,.95,0),.095,.062)*s);p.y-=.92;p/=.76;s*=.76;}return d*.8;}
float hall(vec3 p,vec3 b,float rf){return max(max(abs(p.x)-b.x,abs(p.z)-b.z),max(-p.y,dot(vec2(abs(p.x),p.y-b.y-rf),normalize(vec2(rf,b.x+.3)))));}
vec2 map(vec3 p){vec2 d=vec2((p.y-gnd(p.xz))*.75,1.);
 vec3 q=p-vec3(12.,4.7,44.);q.xz=rot(.42)*q.xz;if(length(q.xz)>17.)d=U(d,vec2(length(q.xz)-14.,1.));else{float m=hall(q.zyx,vec3(3.,5.,8.),4.);m=min(m,hall(q-vec3(-3.,0,-4.),vec3(2.,4.5,3.),3.6));vec3 t=q-vec3(8.4,0,0);m=min(m,max(max(abs(t.x),abs(t.z))-2.1,t.y-11.));m=min(m,pyr(t-vec3(0,11.,0),2.5,8.));t=q-vec3(-8.4,0,.5);m=min(m,max(max(abs(t.x),abs(t.z))-1.6,t.y-7.5));m=min(m,pyr(t-vec3(0,7.5,0),1.95,5.));vec3 w=q-vec3(0,1.4,-7.);m=min(m,max(box(w,vec3(12.5,1.5,.35)),-max(arch(w.xy-vec2(1.5,-1.5),.8,1.2),-1.)));for(float i=-3.;i<4.;i++)m=min(m,box(q-vec3(i*2.4,2.,-3.4),vec3(.24,2.7,.45)));m=max(m,-(length(q-vec3(-5.6,9.,1.))-2.2+1.4*fbm(q*.8)));d=U(d,vec2(m*.9,3.));}
 for(float i=0.;i<10.;i++){vec3 c=vec3(-6.5+i*1.62+1.4*h11(i),0,3.8+7.*h11(i+3.));if(abs(c.x-path(c.z))<1.1)c.x+=2.2;c.y=gnd(c.xz);vec3 g=p-c;g.xz=rot((h11(i+4.)-.5)*.9)*g.xz;g.xy=rot((h11(i+7.)-.5)*.55)*g.xy;float s=max(box(g-vec3(0,.2,0),vec3(.32,.62,.075))-.03,length(g.xy-vec2(0,.32))-.56);if(h11(i+1.)>.55)s=min(box(g,vec3(.085,.95,.075)),box(g-vec3(0,.52,0),vec3(.34,.085,.075)))-.025;d=U(d,vec2(s,2.));}
 vec3 a=p-vec3(5.6,gnd(vec2(5.6,7.6)),7.6);a.xz=rot(.6)*a.xz;d=U(d,vec2(tree(a/1.25,.0)*1.25,4.));a=p-vec3(-5.2,gnd(vec2(-5.2,11.)),11.);d=U(d,vec2(tree(a/1.5,.35)*1.5,4.));a=p-vec3(11.5,gnd(vec2(11.5,16.)),16.);d=U(d,vec2(tree(a/1.6,.8)*1.6,4.));
 for(float i=0.;i<16.;i++){float side=mod(i,2.)*2.-1.;float z=3.+floor(i*.5)*1.9;vec3 c=vec3(path(z)+side*1.25,0,z);c.y=gnd(c.xz);vec3 g=p-c;g.xy=rot((h11(i)-.5)*.35)*g.xy;d=U(d,vec2(box(g-vec3(0,.3,0),vec3(.05,.42,.05)),4.));}
 return d;}
float hgt(vec3 p,float id){if(id<1.5)return .06*fbm(p*3.)+.03*n3(p*vec3(26,5,26));if(id<2.5)return .02*fbm(p*7.);if(id<3.5)return .05*brick(vec2(p.x+p.z,p.y),vec2(1.,.45))+.04*fbm(p*3.);return .02*fbm(p*vec3(12,3,12));}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.8;if(id<1.5){float w=smoothstep(.4,1.4,abs(p.x-path(p.z)));m.col=mix(vec3(.075,.06,.045),mix(vec3(.045,.055,.028),vec3(.10,.095,.05),fbm(p*1.4)),w);m.ro=mix(.28,.9,w);}else if(id<2.5)m.col=mix(vec3(.12,.125,.115),vec3(.22,.215,.19),fbm(p*4.));else if(id<3.5){m.col=mix(vec3(.12,.115,.105),vec3(.20,.19,.165),fbm(p*.7));vec3 q=p-vec3(12.,4.7,44.);q.xz=rot(.42)*q.xz;vec2 u=vec2(q.x*.42,q.y*.36);float a=step(.52,h21(floor(u)+3.))*step(abs(fract(u.x)-.5),.13)*step(abs(fract(u.y)-.5),.27);m.em=vec3(5.5,2.5,.6)*a*step(1.2,q.y)*step(q.y,8.4);}else m.col=vec3(.045,.036,.03);return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.4;if(i==0){p=vec3(10.4,7.8,33.);c=vec3(38,17,4.6);}else{p=vec3(1.7,.8,6.6);c=vec3(.6,.75,.7);}}
float dens(vec3 p){return .010+.05*exp(-max(p.y,0.)*.35)*(.2+1.3*fbm(p*.22));}
vec3 sky(vec3 d){float f=fbm(vec3(d.xz/(abs(d.y)+.22)*1.2,3.)),g=fbm(vec3(d.xz/(abs(d.y)+.22)*2.8,1.));vec3 c=mix(vec3(.21,.24,.215),vec3(.035,.045,.05),smoothstep(-.02,.5,d.y));c*=.35+1.1*smoothstep(.25,.75,f*.7+g*.3);float gl=pow(max(dot(d,normalize(vec3(.30,.10,1.))),0.),14.);c+=vec3(.26,.22,.13)*gl*(.4+f);return c;}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-1.5,1.55,-1.2);ta=vec3(2.1,3.9,12.);fl=1.6;}`,
  },
  // 第二章：荒漠墓塚
  desert: {
    def: { NL: '1', SUN: 'vec3(-.80,.34,-.12)', SUNC: 'vec3(6.4,3.5,1.45)', SUNR: '.02', FOGA: '.0105', FOGT: '60.', FOGC: 'vec3(.30,.155,.058)', TMAX: '170.' },
    expo: 0.42, bloom: 0.45,
    glsl: /* glsl */ `
float gnd(vec2 p){float a=p.x*.10+p.y*.055+.8*n2(p*.05);float r=1.-abs(sin(a*2.));float h=2.1*pow(r,1.6)*smoothstep(4.,16.,length(p-vec2(8.,20.)))+.7*fbm2(p*.09)-.6;return h+.035*sin((p.x*1.2+p.y*3.6+1.6*n2(p*.7))*2.2)*.6;}
vec2 colos(vec3 p){vec2 d=vec2(box(p-vec3(0,1.1,.1),vec3(1.45,1.1,1.8))-.05,3.);float b=box(p-vec3(0,4.3,.7),vec3(1.15-.1*(p.y-4.3),2.2,.8))-.1;b=min(b,box(vec3(abs(p.x)-.55,p.y-2.65,p.z+.5),vec3(.42,.45,1.35))-.06);b=min(b,box(vec3(abs(p.x)-.55,p.y-1.4,p.z+1.75),vec3(.42,1.5,.36))-.06);b=min(b,box(vec3(abs(p.x)-1.35,p.y-4.7,p.z-.6),vec3(.3,1.5,.42))-.06);b=min(b,box(vec3(abs(p.x)-1.2,p.y-3.25,p.z+.3),vec3(.26,.26,1.))-.05);float hd=ell(p-vec3(0,7.35,.35),vec3(.72,.95,.78));hd=min(hd,max(box(p-vec3(0,7.3,.55),vec3(1.15-.18*(p.y-7.3),1.05,.55))-.05,-box(p-vec3(0,7.,-.2),vec3(.55,.9,.5))));hd=min(hd,box(p-vec3(0,6.35,-.35),vec3(.16,.55,.16)));b=min(b,hd);b+=.10*(fbm(p*1.6)-.45);b=max(b,-(length(p-vec3(1.9,7.4,-.3))-1.0+.7*fbm(p*2.)));return U(d,vec2(b*.8,3.));}
vec2 map(vec3 p){vec2 d=vec2((p.y-gnd(p.xz))*.72,1.);vec3 q=p-vec3(8.2,-.3,19.);q.xz=rot(.16)*q.xz;
 if(length(q.xz)<19.){float f=max(abs(q.x)-6.2+.10*q.y,max(q.y-9.4,abs(q.z-4.)-4.));f=min(f,box(q-vec3(0,9.5,3.9),vec3(5.7,.35,4.4)));f=min(f,box(q-vec3(0,8.6,-.1),vec3(5.5,.14,.3)));float dr=max(abs(q.x)-1.5+.09*q.y,q.y-5.4);f=max(f,-max(dr,abs(q.z)-2.2));f=min(f,max(max(abs(q.x)-2.1+.09*q.y,q.y-6.1),max(-dr,abs(q.z+.1)-.35)));f=min(f,box(q-vec3(0,6.45,-.2),vec3(2.2,.32,.5)));d=U(d,vec2(f,3.));
 vec3 s=q;s.x=abs(s.x)-4.3;s.z+=2.7;d=U(d,colos(s));for(float i=0.;i<5.;i++)d=U(d,vec2(box(q-vec3(0,-.1+i*.0,-1.6-i*.9),vec3(2.6+.2*i,.55-.1*i,.5)),3.));
 vec3 o=q;o.x=abs(o.x)-8.6;o.z+=6.2;float ob=max(max(abs(o.x),abs(o.z))-.62+.034*o.y,o.y-10.);ob=min(ob,pyr(o-vec3(0,10.,0),.30,.8));if(q.x>0.)ob=max(ob,dot(o-vec3(0,5.,0),normalize(vec3(.4,1.,.2)))-.0-.3*n3(o*2.));d=U(d,vec2(ob*.9,3.));}else d=U(d,vec2(length(q.xz)-16.,1.));
 vec3 c=p-vec3(-24.,-1.,105.);float ct=box(c-vec3(0,2.5,0),vec3(26.,3.4,2.));for(float i=0.;i<8.;i++){vec3 e=c-vec3(-22.+i*6.4,0,4.*h11(i)-1.);float H=5.+7.*h11(i+3.);float r=1.6+1.6*h11(i+6.);ct=min(ct,min(cyl(e-vec3(0,H*.5,0),r,H*.5),ell(e-vec3(0,H,0),vec3(r*1.05,r*1.25,r*1.05))));ct=min(ct,cone(e-vec3(0,H+r*1.1,0),.18,2.));if(h11(i+2.)>.4){vec3 m=e-vec3(3.1,0,0);ct=min(ct,min(cyl(m-vec3(0,H*.8,0),.55,H*.8),cone(m-vec3(0,H*1.6,0),.8,2.6)));}}d=U(d,vec2(ct,4.));return d;}
float hgt(vec3 p,float id){if(id<1.5)return .03*fbm(p*5.)+.008*n3(p*30.);return .05*brick(vec2(p.x+p.z,p.y),vec2(1.5,.75))+.08*fbm(p*2.)+.02*fbm(p*9.);}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.95;if(id<1.5)m.col=mix(vec3(.42,.25,.12),vec3(.56,.36,.19),fbm(p*.6));else if(id<3.5){m.col=mix(vec3(.30,.19,.10),vec3(.48,.33,.19),fbm(p*.9));m.col*=.78+.4*brickId(vec2(p.x+p.z,p.y),vec2(1.5,.75));}else m.col=vec3(.26,.16,.09);return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.4;p=vec3(8.4,2.4,22.6);c=vec3(26,10,2.2);}
float dens(vec3 p){return .004+.018*exp(-max(p.y,0.)*.22)*(.3+1.2*fbm(p*vec3(.12,.3,.12)));}
vec3 sky(vec3 d){vec3 s=normalize(vec3(-.55,.30,.62));float mu=max(dot(d,normalize(vec3(s.x,.13,s.z))),0.);vec3 c=mix(vec3(.62,.27,.085),vec3(.07,.042,.04),smoothstep(-.02,.42,d.y));float f=fbm(vec3(d.xz/(abs(d.y)+.16)*vec2(.5,1.6),2.));c*=.62+.7*f;c+=vec3(1.5,.75,.24)*pow(mu,10.)*.55+vec3(5.,3.,1.2)*pow(mu,240.)*.5;return c;}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-1.8,2.6,-3.);ta=vec3(2.9,5.3,18.);fl=1.55;}`,
  },
  // 第三章：叢林神殿
  jungle: {
    def: { NL: '4', SUN: 'vec3(-.35,.8,.45)', SUNC: 'vec3(.22,.42,.36)', SUNR: '.05', FOGA: '.022', FOGC: 'vec3(.012,.040,.032)', TMAX: '80.' },
    expo: 1.25, bloom: 0.65, tint: [0.96, 1.03, 0.98], spark: { n: 0.07, cell: 74, size: 1, len: 1, col: [1.6, 4.2, 1.2] },
    glsl: /* glsl */ `
float trunk(vec3 p){vec2 c=floor(p.xz/5.+.5);float d=1e3;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 j=c+vec2(x,y);vec2 o=(j+.7*(vec2(h21(j),h21(j+9.))-.5))*5.;if(abs(o.x-3.6-.0*o.y)<7.&&o.y<24.)continue;if(o.y<2.)continue;float r=.34+.45*h21(j+4.);vec3 q=p-vec3(o.x,0,o.y);q.x+=.5*sin(q.y*.35+h21(j)*6.);float a=atan(q.z,q.x);float k=length(q.xz)-r-.9*r*exp(-max(q.y,0.)*1.1)*(1.+.6*sin(a*5.+h21(j)*9.));d=min(d,k*.65);float cn=ell(q-vec3(0,9.+3.*h21(j+2.),0),vec3(3.2,1.7,3.2))+1.5*(fbm(q*.9)-.5);d=min(d,cn*.55);}return d;}
float vines(vec3 p){vec2 c=floor(p.xz/1.7);vec2 o=(c+.2+.6*vec2(h21(c),h21(c+5.)))*1.7;if(h21(c+2.)<.55||p.z<3.)return .5;float L=2.6+4.*h21(c+8.);vec3 q=p-vec3(o.x+.18*sin(p.y*1.1+c.x),0,o.y);return max(length(q.xz)-.03-.05*smoothstep(.3,.5,abs(fract(p.y*2.+c.y)-.5)),L-p.y)*.5;}
vec2 map(vec3 p){vec2 d=vec2(p.y+.10+.012*sin(p.x*3.+p.z*5.+3.*n2(p.xz)),1.);float bk=max(p.y-.34-.5*(fbm2(p.xz*.6)-.5),5.4+1.2*sin(p.x*.5)-p.z);d=U(d,vec2(bk*.7,2.));
 vec3 q=p-vec3(4.8,.2,18.);if(length(q.xz)<14.){float t=1e3;for(float i=0.;i<6.;i++)t=min(t,box(q-vec3(0,.75+i*1.4,0),vec3(7.4-i*1.05,.72,7.4-i*1.05))-.04);float tp=box(q-vec3(0,9.6,0),vec3(1.55,1.3,1.55));tp=max(tp,-max(max(abs(q.x)-.62,q.y-10.3),q.z-.5));tp=min(tp,box(q-vec3(0,11.1,0),vec3(1.95,.24,1.95)));tp=min(tp,box(q-vec3(0,11.7,0),vec3(1.2,.42,1.2)));t=min(t,tp);float st=max(abs(q.x)-1.25,dot(vec2(-q.z-1.9,q.y-8.6),normalize(vec2(1.35,1.))));float stp=fract(q.y*2.2)*.12;t=min(t,max(st+stp*.0,q.y-8.4));t=min(t,max(abs(abs(q.x)-1.42)-.2,max(dot(vec2(-q.z-1.9,q.y-9.),normalize(vec2(1.35,1.))),q.y-8.9)));float dr=max(max(abs(q.x)-1.0,q.y-2.4),abs(q.z+9.)-3.);t=min(t,box(q-vec3(0,1.5,-8.),vec3(2.,1.6,1.)));t=max(t,-dr);t+=.10*(fbm(q*1.8)-.4);d=U(d,vec2(t*.8,3.));for(float i=0.;i<4.;i++){float a=i*1.7+.5;vec3 r=q-vec3(-6.+i*3.9,0,-5.2+h11(i)*2.);float rt=cap2(r,vec3(0,-.5,-1.6),vec3(.5*sin(i),4.+i,1.4),.26,.12);d=U(d,vec2((rt+.1*(fbm(r*2.)-.5))*.7,4.));}}else d=U(d,vec2(length(q.xz)-11.,2.));
 d=U(d,vec2(trunk(p),4.));d=U(d,vec2(vines(p),4.5));
 vec3 k=p-vec3(-.7,.32,3.2);k.xz=rot(-.28)*k.xz;float pl=box(vec3(mod(k.x+.15,.3)-.15,k.y,k.z),vec3(.13,.03,.62));pl=max(pl,abs(k.x)-2.5);vec3 po=vec3(mod(k.x+.8,1.6)-.8,k.y,abs(k.z)-.6);pl=min(pl,max(length(po.xz)-.06,max(abs(k.y)-.6-.2*h11(floor((k.x+.8)/1.6)),abs(k.x)-2.6)));d=U(d,vec2(pl*.9,5.));
 for(float i=0.;i<3.;i++){vec3 l=p-vec3(i==0.?1.55:i==1.?2.9:7.4,i==0.?1.15:1.6,i==0.?3.3:i==1.?10.:9.5);d=U(d,vec2(min(cyl(l,.085,.11)-.01,cap(l,vec3(.18,-1.7,0),vec3(.18,.35,0),.025)),6.));}
 return d;}
float hgt(vec3 p,float id){if(id<1.5)return .004*fbm(p*4.);if(id<2.5)return .08*fbm(p*4.);if(id<3.5)return .05*brick(vec2(p.x+p.z,p.y),vec2(1.,.7))+.08*fbm(p*3.);return .03*fbm(p*vec3(9,2.5,9));}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.9;if(id<1.5){m.col=vec3(.008,.018,.016);m.ro=.10;}else if(id<2.5)m.col=mix(vec3(.028,.045,.018),vec3(.075,.085,.035),fbm(p*2.));else if(id<3.5){m.col=mix(vec3(.13,.14,.115),vec3(.24,.235,.19),fbm(p*1.1));m.col=mix(m.col,vec3(.03,.06,.018),smoothstep(.42,.62,fbm(p*.9+4.))*(.4+.6*max(n.y,0.)));}else if(id<4.7)m.col=mix(vec3(.030,.034,.02),vec3(.07,.075,.04),fbm(p*2.));else if(id<5.5)m.col=vec3(.10,.07,.045);else m.em=vec3(10.,6.8,1.8)*step(abs(p.y-1.35),.6);return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.2;if(i==0){p=vec3(4.8,1.5,9.3);c=vec3(14,34,13);}else if(i==1){p=vec3(4.8,9.8,16.2);c=vec3(22,58,24);}else if(i==2){p=vec3(1.55,1.15,3.15);c=vec3(2.6,1.7,.5);r=.1;}else{p=vec3(2.9,1.6,9.8);c=vec3(5,3.2,.9);r=.1;}}
float dens(vec3 p){return .010+.05*exp(-max(p.y,0.)*.45)*(.2+1.2*fbm(p*.4));}
vec3 sky(vec3 d){float f=fbm(vec3(d.xz/(abs(d.y)+.25)*1.4,3.));return mix(vec3(.05,.13,.105),vec3(.010,.026,.028),smoothstep(0.,.55,d.y))*(.5+f);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-1.4,1.6,-3.4);ta=vec3(1.35,3.5,10.);fl=1.5;}`,
  },
  // 第五章：雪山要塞
  mountain: {
    def: { NL: '4', SUN: 'vec3(-.55,.55,.10)', SUNC: 'vec3(.62,.86,1.25)', SUNR: '.03', FOGA: '.0075', FOGC: 'vec3(.035,.055,.082)', TMAX: '210.' },
    expo: 0.55, bloom: 0.55, tint: [0.97, 1, 1.04], spark: { n: 0.30, cell: 46, size: 0.9, len: 1.7, col: [1.1, 1.35, 1.7], dir: [1, -0.45] },
    glsl: /* glsl */ `
float ridge(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){float n=1.-abs(2.*n2(p)-1.);s+=a*n*n;p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.48;}return s;}
float gnd(vec2 p){float pk=46.*exp(-dot((p-vec2(34.,125.))*vec2(.022,.030),(p-vec2(34.,125.))*vec2(.022,.030)))+24.*exp(-dot((p-vec2(-46.,130.))*.024,(p-vec2(-46.,130.))*.024));float m=smoothstep(45.,95.,p.y);return (pk*(.45+.75*ridge(p*.022))+5.*ridge(p*.05))*m+3.4*smoothstep(26.,9.,length((p-vec2(13.,34.))*vec2(.8,1.)))+1.1*fbm2(p*.16)+.08*fbm2(p*1.4)-1.;}
float cren(vec3 p,vec3 b){float w=box(p,b);vec3 c=p;c.x=mod(c.x+.55,1.1)-.55;return min(w,max(box(c-vec3(0,b.y+.35,0),vec3(.32,.38,b.z)),abs(p.x)-b.x));}
float tw(vec3 p,float r,float h){float l=length(p.xz);float d=max(l-r-.05*(h-p.y)*.35,p.y-h);d=min(d,max(l-r-.38,abs(p.y-h)-.5));float a=atan(p.z,p.x);float m=mod(a,.6283)-.314;d=min(d,max(max(abs(l-r-.2)-.18,abs(p.y-h-.8)-.36),abs(m)*l-.42*r*.45));return d;}
vec2 map(vec3 p){vec2 d=vec2((p.y-gnd(p.xz))*.55,1.);vec3 q=p-vec3(13.,2.2,34.);q.xz=rot(-.16)*q.xz;
 if(length(q.xz)<20.){float f=cren(q-vec3(0,2.2,0),vec3(11.,3.2,.9));vec3 g=q-vec3(-2.4,0,-1.);float gt=box(g-vec3(0,3.6,0),vec3(2.3,4.4,1.5));gt=min(gt,cren(g-vec3(0,8.,0),vec3(2.6,.35,1.8)));float dr=arch(g.xy,1.05,2.);f=min(f,gt);f=max(f,-max(dr,abs(g.z)-1.0));f=min(f,tw(q-vec3(-9.5,0,0),1.9,7.4));f=min(f,tw(q-vec3(4.6,0,-.2),1.8,7.));f=min(f,tw(q-vec3(11.,0,1.),2.3,10.5));vec3 k=q-vec3(3.,0,8.5);f=min(f,cren(k-vec3(0,5.,0),vec3(3.6,5.6,3.)));f=min(f,tw(k-vec3(4.4,0,1.),1.7,14.));f=min(f,tw(k-vec3(-4.2,0,1.),1.4,11.5));f=max(f,-(length(q-vec3(8.1,6.8,-.6))-2.1+1.3*fbm(q*.9)));d=U(d,vec2(f*.92,3.));float gr=max(dr,abs(g.z+.35)-.04);vec2 u=abs(mod(g.xy,.36)-.18);gr=max(gr,min(u.x,u.y)-.035);d=U(d,vec2(gr,4.));}else d=U(d,vec2(length(q.xz)-17.5,1.));
 vec3 c=p-vec3(2.7,gnd(vec2(2.7,9.)),9.);c.xz=rot(.6)*c.xz;float w=min(box(vec3(abs(c.x)-.7,c.y-.62,c.z),vec3(.08,.10,1.5)),box(c-vec3(0,.62,0),vec3(.75,.08,.09)));vec3 wh=vec3(abs(c.x)-.95,c.y-.5,abs(c.z)-.95);w=min(w,max(length(wh.yz)-.52,abs(wh.x)-.06));w=min(w,cap(vec3(abs(c.x),c.yz),vec3(.68,.6,.5),vec3(.4,1.9,-.1),.07));w=min(w,cap(c,vec3(0,1.2,1.1),vec3(0,2.9,-1.5),.085));w=min(w,length(c-vec3(0,2.95,-1.6))-.24);d=U(d,vec2(w,4.));
 for(float i=0.;i<9.;i++){vec3 s=p-vec3(-6.5+i*2.05,0,5.2+3.4*h11(i));s.y-=gnd(s.xz+vec2(-6.5+i*2.05,5.2+3.4*h11(i))-s.xz);float a=(h11(i+4.)-.5)*.6;d=U(d,vec2(cap2(s,vec3(0,-.2,0),vec3(a,1.15,-.55),.075,.012),4.));}
 return d;}
float hgt(vec3 p,float id){if(id<1.5)return .07*fbm(p*1.7)+.01*fbm(p*9.);if(id<3.5)return .06*brick(vec2(atan(p.x-13.,p.z-20.)*20.,p.y),vec2(1.1,.5))+.05*fbm(p*3.);return .02*fbm(p*8.);}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.85;float sn=smoothstep(.55,.82,n.y+.25*(fbm(p*.7)-.5));vec3 rock=mix(vec3(.07,.075,.085),vec3(.15,.15,.16),fbm(p*.7));if(id<1.5)m.col=mix(rock,vec3(.72,.77,.84),p.z>45.?smoothstep(.45,.72,n.y+.3*(fbm(p*.25)-.5)):max(sn,.75));else if(id<3.5){m.col=mix(vec3(.13,.13,.14),vec3(.22,.215,.215),fbm(p));m.col=mix(m.col,vec3(.72,.77,.84),smoothstep(.6,.9,n.y)*.9);}else m.col=mix(vec3(.06,.045,.035),vec3(.7,.75,.82),sn*.6);return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.25;if(i==0){p=vec3(10.4,4.6,29.8);c=vec3(95,38,8.6);}else if(i==1){p=vec3(3.6,10.6,35.);c=vec3(60,24,5.4);}else if(i==2){p=vec3(17.6,10.3,33.);c=vec3(60,24,5.4);}else{p=vec3(23.7,14.6,33.4);c=vec3(80,32,7.2);}}
float dens(vec3 p){return .004+.016*exp(-max(p.y,0.)*.16)*(.2+1.3*fbm(p*vec3(.10,.2,.10)));}
vec3 sky(vec3 d){float f=fbm(vec3(d.xz/(abs(d.y)+.25)*1.3,3.));vec3 c=mix(vec3(.115,.165,.225),vec3(.016,.026,.046),smoothstep(0.,.6,d.y));return c*(.35+1.2*f);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-1.,1.9,-1.);ta=vec3(3.9,6.6,22.);fl=1.5;}`,
  },
  // 地下墓穴：打寶場景
  depths: {
    def: { NL: '5', FOGA: '.02', FOGC: 'vec3(.008,.006,.005)', TMAX: '46.', SKYB: '0.' },
    expo: 1.15, bloom: 0.55,
    glsl: /* glsl */ `
float sk(vec3 p){float d=ell(p,vec3(.115,.12,.135));d=smin(d,box(p-vec3(0,-.10,-.06),vec3(.055,.05,.05))-.02,.04);vec3 e=vec3(abs(p.x)-.045,p.y+.012,p.z+.115);d=max(d,-(length(e)-.034));return max(d,-(length(p-vec3(0,-.055,-.13))-.018));}
float flr(vec3 p){float s=clamp(floor((p.z-4.)/.55),0.,7.);return -s*.24;}
vec2 map(vec3 p){float fy=flr(p);vec2 d=vec2((p.y-fy)*.6,1.);float f2=flr(p+vec3(0,0,.3));d.x=min(d.x,max(.0,(p.y-f2)*.6+.0));
 float z=mod(p.z,3.4)-1.7;float yo=p.y+1.;float tn=-arch(vec2(p.x-1.2,p.y),3.5,1.1);float rb=max(-arch(vec2(p.x-1.2,p.y),3.15,1.1),abs(z)-.24);d=U(d,vec2(min(tn,max(rb,-.3)),2.));vec3 pc=vec3(abs(p.x-1.2)-3.2,p.y,z);float co=min(length(pc.xz)-.26,cyl(pc-vec3(0,1.1,0),.36,.09)-.02);co=min(co,cyl(pc-vec3(0,-1.6,0),.4,.35)-.02);d=U(d,vec2(co,2.));
 float nz=mod(p.z+1.7,3.4)-1.7;float nic=max(box(vec3(abs(p.x-1.2)-3.75,p.y-.55,nz),vec3(.75,.32,1.05)),-9.);d.x=max(d.x,-nic);if(d.y<1.6)d.y=1.;
 float ew=14.6-p.z;float ea=arch(vec2(p.x-1.75,p.y+1.7),1.15,1.8);ew=max(ew,-ea);d=U(d,vec2(ew,2.));float bar=max(max(ea,abs(p.z-14.9)-.05),min(abs(mod(p.x,.34)-.17)-.028,abs(mod(p.y,.95)-.47)-.035));bar=max(bar,-max(p.x-1.75,-99.));d=U(d,vec2(bar,4.));d=U(d,vec2(17.6-p.z,2.));
 vec3 c=p-vec3(2.15,-1.68,16.);float ch=min(box(c-vec3(0,.32,0),vec3(.62,.32,.4)),max(length(c.yz-vec2(.72,.3))-.42,max(abs(c.x)-.62,.62-c.y)));d=U(d,vec2(ch,5.));float gd=c.y-.62-.12*cos(c.x*2.)+.03*n3(c*20.);d=U(d,vec2(max(gd,box(c-vec3(0,.5,-.05),vec3(.55,.35,.3)))*.7,6.));
 for(float i=0.;i<9.;i++){vec3 s=p-vec3(3.2+.9*h11(i)+.0-.16*i*step(5.,i),.10+.17*step(6.,i),2.9+.27*mod(i,6.));if(i<5.){s=p-vec3(3.35+.23*mod(i,3.),.10+.17*floor(i/3.),2.75+.22*mod(i*1.7,2.));}s.xz=rot(h11(i+5.)*2.-.6)*s.xz;d=U(d,vec2(sk(s)*.8,7.));}
 for(float i=0.;i<8.;i++){vec3 s=p-vec3(2.5+1.5*h11(i+8.),.03,2.3+1.5*h11(i+3.));s.xz=rot(h11(i)*6.)*s.xz;d=U(d,vec2(min(cap(s,vec3(-.2,0,0),vec3(.2,0,0),.022),min(length(s-vec3(.21,.0,.02)),length(s+vec3(.21,.0,.02)))-.04),7.));}
 vec3 g=p-vec3(-.55,2.25,6.7);float cg=max(abs(length(g.xz)-.40)-.014,abs(g.y)-.72);float ga=mod(atan(g.z,g.x),.785)-.39;cg=max(cg,abs(ga)*.4-.02);cg=min(cg,tor(g-vec3(0,.72,0),.40,.025));cg=min(cg,tor(g-vec3(0,0,0),.40,.018));cg=min(cg,cyl(g-vec3(0,-.72,0),.42,.025));cg=min(cg,cone(g-vec3(0,.72,0),.40,.42));cg=min(cg,cap(g,vec3(0,1.1,0),vec3(0,3.2,0),.022));d=U(d,vec2(cg*.8,4.));d=U(d,vec2(sk(g-vec3(.08,-.58,-.1)),7.));
 for(float i=0.;i<4.;i++){float zz=i<2.?4.6+0.:11.4;float sx=mod(i,2.)*2.-1.;vec3 t=p-vec3(1.2+sx*2.92,(i<2.?1.45:.1),zz);t.x*=sx;d=U(d,vec2(cap2(t,vec3(.22,-.42,0),vec3(0,0,0),.03,.07),5.));d=U(d,vec2((ell(t-vec3(0,.2,0),vec3(.07,.2,.07))+.05*(fbm(t*9.)-.5))*.6,8.));}
 return d;}
float hgt(vec3 p,float id){if(id<1.5)return .02*brick(p.xz,vec2(1.,.55))+.03*fbm(p*5.);if(id<2.5)return .045*brick(vec2(p.z+p.x*.4,p.y),vec2(.8,.36))+.04*fbm(p*4.);if(id<5.5)return .006*fbm(p*20.);return .003*fbm(p*20.);}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.85;if(id<1.5){m.col=mix(vec3(.09,.078,.062),vec3(.16,.14,.11),fbm(p*2.));m.ro=.55;}else if(id<2.5)m.col=mix(vec3(.12,.10,.08),vec3(.21,.18,.14),fbm(p*2.))*(.7+.55*brickId(vec2(p.z+p.x*.4,p.y),vec2(.8,.36)));else if(id<4.5){m.col=vec3(.17,.13,.11);m.me=1.;m.ro=.5;}else if(id<5.5)m.col=vec3(.12,.06,.03);else if(id<6.5){m.col=vec3(.95,.66,.24);m.me=1.;m.ro=.3;m.em=vec3(2.2,1.2,.25)*n3(p*30.);}else if(id<7.5)m.col=mix(vec3(.36,.30,.21),vec3(.55,.48,.36),fbm(p*9.));else m.em=vec3(24,11.,2.8);return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.1;if(i==0){p=vec3(-1.62,1.75,4.55);c=vec3(3.2,1.45,.4);}else if(i==1){p=vec3(4.02,1.75,4.55);c=vec3(7,3.2,.9);}else if(i==2){p=vec3(-1.62,.4,11.35);c=vec3(5,2.3,.6);}else if(i==3){p=vec3(4.02,.4,11.35);c=vec3(6,2.8,.75);}else{p=vec3(2.15,-.2,15.6);c=vec3(6,3.8,1.);r=.2;}}
float dens(vec3 p){return .012+.05*exp(-max(p.y+1.7,0.)*.9)*(.2+1.2*fbm(p*.7));}
vec3 sky(vec3 d){return vec3(0);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(.25,1.75,-.9);ta=vec3(.98,.98,6.);fl=1.42;}`,
  },
  // 巢穴：怪物圖鑑
  lair: {
    def: { NL: '4', FOGA: '.018', FOGC: 'vec3(.030,.004,.004)', TMAX: '60.', SKYB: '0.' },
    expo: 1.0, bloom: 0.65, tint: [1.05, 0.97, 0.95], spark: { n: 0.08, cell: 66, size: 0.9, len: 2.2, col: [8, 1.8, 0.5] },
    glsl: /* glsl */ `
float rib(vec3 p,float s){p.x*=s;float r=4.6;vec2 q=vec2(p.x-.35,p.y-.6);float a=atan(q.y,q.x);float l=length(vec2(length(q)-r,p.z+.5*sin(a*1.2)));float k=.30-.16*abs(a-.9)*.6;float d=l-max(k,.05);return max(d,-(a+.35)*2.);}
vec2 map(vec3 p){vec2 q=p.xz;float cr=abs(p.x-1.7-1.2*sin(p.z*.35)-.5*(fbm2(q*1.2)-.5)*2.);float w=.42+.3*n2(q*.5);float g=p.y-.4*fbm2(q*.6)+.15;g=max(g,-(max(cr-w,-p.y-1.2)));vec2 d=vec2(g*.6,1.);d=U(d,vec2(p.y+.62+.05*n2(q*3.),2.));
 float cave=9.5-length(vec2((p.x-1.7)*.8,p.y-1.))+3.4*(fbm(p*.35)-.5)+.8*(fbm(p*1.4)-.5);d=U(d,vec2(max(cave,-(p.z-40.))*.55,1.));d=U(d,vec2((26.-p.z+3.*fbm(p*.4))*.6,1.));
 float z=clamp(floor((p.z-5.)/2.7+.5),0.,5.);vec3 r=p-vec3(1.7,0,5.+z*2.7);r.xy/=1.+.05*z;float b=min(rib(r,1.),rib(r,-1.));b=min(b,rib(r-vec3(0,0,2.7*(p.z>5.+z*2.7?1.:-1.)),1.));d=U(d,vec2((b+.05*(fbm(p*3.)-.5))*.7,3.));
 vec3 s=p-vec3(2.05,5.75,0);float sz=mod(s.z,.9)-.45;if(p.z>3.5&&p.z<20.)d=U(d,vec2((min(length(vec3(s.x,s.y,sz)*vec3(1.,1.,.9))-.36,cap2(vec3(s.x,s.y,sz),vec3(0),vec3(0,.85,.15),.16,.04))+.05*fbm(p*4.))*.7,3.));
 vec3 t=p-vec3(2.3,.25,19.5);float th=min(box(t-vec3(0,.3,0),vec3(1.7,.5,1.2)),box(t-vec3(0,1.1,.4),vec3(1.,.5,.8)));th=min(th,max(box(t-vec3(0,3.2,.9),vec3(1.05-.12*(t.y-3.),2.6,.25)),-9.));vec3 u=vec3(abs(t.x)-.95,t.y,t.z);th=min(th,cap2(u,vec3(0,4.6,.9),vec3(.5,7.4,.7),.26,.03));th=min(th,cap2(u,vec3(.05,1.7,-.3),vec3(.05,2.1,.9),.16,.2));th=min(th,cap2(u,vec3(.1,3.6,.9),vec3(1.1,5.6,.6),.18,.02));d=U(d,vec2((th+.05*(fbm(p*2.)-.5))*.8,4.));
 for(float i=0.;i<2.;i++){vec3 c=p-vec3(i==0.?-1.25:5.3,.1,i==0.?8.4:7.4);float br=max(length(c-vec3(0,1.35,0))-.46,c.y-1.38);br=max(br,-(length(c-vec3(0,1.42,0))-.40));for(float k=0.;k<3.;k++){float a=k*2.094;br=min(br,cap(c,vec3(cos(a)*.42,0,sin(a)*.42),vec3(cos(a)*.18,1.05,sin(a)*.18),.035));}d=U(d,vec2(br*.9,5.));d=U(d,vec2((ell(c-vec3(0,1.62,0),vec3(.28,.52,.28))+.16*(fbm(c*5.)-.45))*.5,6.));}
 for(float i=0.;i<8.;i++){vec3 c=p-vec3(-2.4+i*1.15,.12,3.6+1.7*h11(i));if(abs(c.x+p.x-c.x-1.7)<.0)continue;c.xz=rot(h11(i)*5.)*c.xz;d=U(d,vec2(min(cap(c,vec3(-.32,0,0),vec3(.32,.04,0),.035),min(length(c-vec3(.33,.05,.04)),length(c+vec3(.33,-.01,.04)))-.065),3.));}
 return d;}
float hgt(vec3 p,float id){if(id<1.5)return .10*fbm(p*2.6)+.02*fbm(p*11.);if(id<2.5)return 0.;if(id<3.5)return .03*fbm(p*5.);return .02*fbm(p*8.);}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.75;if(id<1.5)m.col=mix(vec3(.05,.032,.032),vec3(.12,.078,.07),fbm(p*1.5));else if(id<2.5){float f=fbm(vec3(p.xz*1.6,1.));m.em=mix(vec3(11.,1.5,.22),vec3(2.2,.12,.03),smoothstep(.35,.65,f));}else if(id<3.5){m.col=mix(vec3(.30,.235,.17),vec3(.52,.43,.32),fbm(p*2.));m.ro=.6;}else if(id<4.5){m.col=vec3(.045,.035,.04);m.ro=.22;}else if(id<5.5){m.col=vec3(.22,.16,.13);m.me=1.;m.ro=.45;}else m.em=mix(vec3(22.,7.,1.2),vec3(10.,1.6,.2),smoothstep(1.4,2.2,p.y));return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.25;if(i==0){p=vec3(2.6,.1,8.5);c=vec3(26,4.,.8);}else if(i==1){p=vec3(5.3,2.1,7.2);c=vec3(17,5.8,1.2);}else if(i==2){p=vec3(-1.25,2.1,8.2);c=vec3(6.,2.,.4);}else{p=vec3(2.2,1.1,17.2);c=vec3(60,8,1.4);}}
float dens(vec3 p){return .012+.05*exp(-max(p.y,0.)*.6)*(.2+1.2*fbm(p*.5));}
vec3 sky(vec3 d){return vec3(.02,.002,.002);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-.2,1.75,-1.8);ta=vec3(.85,2.35,8.);fl=1.42;}`,
  },
  // 林中聖壇：聖壇圖鑑
  shrine: {
    def: { NL: '3', SUN: 'vec3(-.35,.9,.25)', SUNC: 'vec3(.30,.42,.52)', SUNR: '.04', FOGA: '.02', FOGC: 'vec3(.008,.018,.022)', TMAX: '60.' },
    expo: 1.2, bloom: 0.7, tint: [0.96, 1.02, 1.02], spark: { n: 0.11, cell: 60, size: 1, len: 1, col: [1., 4., 3.6] },
    glsl: /* glsl */ `
float gnd(vec2 p){return .35*fbm2(p*.4)-.2+.05*fbm2(p*2.5);}
float trees(vec3 p){vec2 c=floor(p.xz/3.2+.5);float d=1e3;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 j=c+vec2(x,y);vec2 o=(j+.6*(vec2(h21(j),h21(j+9.))-.5))*3.2;if(length((o-vec2(3.,7.))*vec2(1.,.9))<5.8||o.y<3.)continue;float r=.20+.26*h21(j+4.);vec3 q=p-vec3(o.x,0,o.y);q.x+=.35*sin(q.y*.4+h21(j)*6.);float a=atan(q.z,q.x);d=min(d,(length(q.xz)-r-.8*r*exp(-max(q.y,0.)*1.6)*(1.+.5*sin(a*5.)))*.7);vec3 b=q-vec3(0,3.2+2.*h21(j+3.),0);b.xz=rot(h21(j+6.)*6.)*b.xz;d=min(d,cap2(b,vec3(0),vec3(1.7,1.5,.2),.10,.03));d=min(d,cap2(b,vec3(0,.6,0),vec3(-1.4,1.9,.3),.09,.02));}return d;}
float colm(vec3 p,float h){float a=atan(p.z,p.x);float d=max(length(p.xz)-.30+.018*cos(a*14.),p.y-h-.35*n3(p*2.3)+.2*p.x);d=min(d,box(p-vec3(0,.12,0),vec3(.44,.12,.44))-.02);return min(d,cyl(p-vec3(0,.32,0),.38,.07)-.02);}
vec2 map(vec3 p){vec2 d=vec2((p.y-gnd(p.xz))*.8,1.);vec3 q=p-vec3(3.,0,7.);float pl=min(cyl(q-vec3(0,.02,0),4.,.16)-.03,cyl(q-vec3(0,.26,0),2.5,.12)-.03);pl=min(pl,cyl(q-vec3(0,.48,0),1.7,.12)-.03);d=U(d,vec2(pl,2.));
 float b=cyl(q-vec3(0,1.0,0),.34+.10*cos(q.y*5.),.45);b=min(b,max(ell(q-vec3(0,1.72,0),vec3(1.02,.52,1.02)),q.y-1.74));b=max(b,-max(ell(q-vec3(0,1.76,0),vec3(.90,.42,.90)),-9.));b=min(b,tor(q-vec3(0,1.72,0),.97,.06));d=U(d,vec2(b*.8,2.));d=U(d,vec2(max(length(q.xz)-.90,abs(q.y-1.60)-.02),3.));
 vec3 s=q-vec3(0,0,1.9);float sl=max(max(arch(s.xy-vec2(0,.5),.85,2.),abs(s.z)-.24),-s.y);sl=max(sl,-max(max(arch(s.xy-vec2(0,.9),.52,1.45),-(s.y-1.)),s.z+.1));sl+=.05*(fbm(s*2.5)-.5);d=U(d,vec2(sl*.9,2.));float gm=(abs(s.x)+abs(s.y-2.55)*.7+abs(s.z+.12)-.24)*.55;d=U(d,vec2(gm,4.));
 for(float i=0.;i<7.;i++){float a=i*.8976+.45;vec3 c=q-vec3(cos(a)*3.35,.18,sin(a)*3.35);float h=1.1+3.2*h11(i*2.+1.);d=U(d,vec2(colm(c,h)*.9,2.));}
 vec3 f=p-vec3(-.3,.32,3.9);f.xz=rot(.5)*f.xz;d=U(d,vec2(max(length(f.yz)-.30+.018*cos(atan(f.y,f.z)*14.),abs(f.x)-1.1-.2*n3(f*3.)),2.));
 d=U(d,vec2(trees(p),5.));return d;}
float hgt(vec3 p,float id){if(id<1.5)return .06*fbm(p*3.)+.03*n3(p*vec3(22,5,22));if(id<2.5)return .05*fbm(p*3.5)+.012*fbm(p*15.);if(id<4.5)return 0.;return .035*fbm(p*vec3(9,2.5,9));}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.88;if(id<1.5)m.col=mix(vec3(.028,.042,.02),vec3(.07,.08,.04),fbm(p*2.));else if(id<2.5){m.col=mix(vec3(.15,.155,.145),vec3(.28,.275,.245),fbm(p*2.));m.col=mix(m.col,vec3(.04,.075,.03),smoothstep(.42,.65,fbm(p*1.3+2.))*(.35+.65*max(n.y,0.)));}else if(id<3.5){m.col=vec3(.02,.2,.2);m.ro=.08;m.em=vec3(.35,4.6,4.2)*(.35+1.1*fbm(vec3(p.xz*5.,1.)));}else if(id<4.5){m.em=vec3(.9,6.5,5.6);}else m.col=mix(vec3(.028,.028,.024),vec3(.06,.055,.045),fbm(p*2.));return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.3;if(i==0){p=vec3(3.,2.1,6.9);c=vec3(3.4,17.,15.5);}else if(i==1){p=vec3(3.,2.6,8.1);c=vec3(1.4,7.,6.);r=.15;}else{p=vec3(.2,1.2,4.8);c=vec3(.2,.9,.8);}}
float dens(vec3 p){return .010+.05*exp(-max(p.y,0.)*.55)*(.2+1.2*fbm(p*.5));}
vec3 sky(vec3 d){float f=fbm(vec3(d.xz/(abs(d.y)+.25)*1.4,3.));return mix(vec3(.035,.062,.075),vec3(.008,.016,.026),smoothstep(0.,.6,d.y))*(.4+1.1*f);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-.5,1.75,-1.4);ta=vec3(1.05,2.1,7.);fl=1.55;}`,
  },
  // 紅門：紅門六王
  portal: {
    def: { NL: '3', SUN: 'vec3(-.5,.6,.3)', SUNC: 'vec3(.14,.17,.26)', SUNR: '.05', FOGA: '.015', FOGC: 'vec3(.022,.006,.006)', TMAX: '80.' },
    expo: 0.95, bloom: 0.7, tint: [1.04, 0.97, 0.96], spark: { n: 0.10, cell: 62, size: 1, len: 2, col: [9, 1.6, 0.6] },
    glsl: /* glsl */ `
vec3 PC=vec3(3.1,2.35,7.4);
float house(vec3 p,vec3 b,float rf,float s){float d=max(max(abs(p.x)-b.x,abs(p.z)-b.z),max(-p.y,dot(vec2(abs(p.x),p.y-b.y-rf),normalize(vec2(rf,b.x+.3)))));float in_=max(max(abs(p.x)-b.x+.18,abs(p.z)-b.z+.18),dot(vec2(abs(p.x),p.y-b.y-rf+.3),normalize(vec2(rf,b.x+.3))));d=max(d,-in_);d=max(d,-(length(p-vec3(b.x*.5*s,b.y+rf*.75,-b.z*.4))-b.x*.9+1.5*(fbm(p*.9+s*5.)-.4)));vec3 w=vec3(mod(p.x+.75,1.5)-.75,mod(p.y,2.)-1.15,p.z);d=max(d,-box(w,vec3(.26,.42,9.)));return d;}
vec2 map(vec3 p){float cb=0.;vec2 g=p.xz*3.2;vec2 ic=floor(g);float md=1.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 j=ic+vec2(x,y);vec2 o=j+.5+.55*(vec2(h21(j),h21(j+5.))-.5);md=min(md,length(g-o));}cb=.045*smoothstep(.62,.2,md);vec2 d=vec2((p.y+.06*fbm2(p.xz*.5)-cb)*.8,1.);
 vec3 q=p-PC;float e=length(q.xy*vec2(1./1.12,1./2.05));float pt=max((e-1.)*1.05,abs(q.z)-.035);d=U(d,vec2(pt*.8,2.));float an=atan(q.y/2.05,q.x/1.12);float rm=length(vec2((e-1.03)*1.12,q.z))-.05-.05*pow(.5+.5*sin(an*9.+2.*n3(q*3.)),2.)-.04*fbm(q*5.);d=U(d,vec2(rm*.55,3.));
 for(float i=0.;i<8.;i++){float a=i*.785+.2;vec3 s=p-vec3(PC.x+cos(a)*2.3,0,PC.z+sin(a)*1.7);s.xy=rot((h11(i)-.5)*.5)*s.xy;float h=.35+.65*h11(i+2.);d=U(d,vec2((box(s-vec3(0,h*.5,0),vec3(.17,h*.5,.14))-.04+.06*(fbm(s*4.)-.5))*.8,4.));}
 vec3 h=p-vec3(8.6,0,13.);h.xz=rot(-.35)*h.xz;d=U(d,vec2(house(h,vec3(2.6,3.4,2.6),2.6,1.)*.8,5.));h=p-vec3(-4.4,0,14.5);h.xz=rot(.45)*h.xz;d=U(d,vec2(house(h,vec3(2.4,3.,3.),2.8,-1.)*.8,5.));h=p-vec3(1.6,0,21.);d=U(d,vec2(house(h,vec3(3.,4.2,2.6),3.4,1.)*.8,5.));h=p-vec3(13.5,0,20.);d=U(d,vec2(house(h,vec3(2.6,3.6,2.6),3.,-1.)*.8,5.));h=p-vec3(-9.5,0,23.);d=U(d,vec2(house(h,vec3(2.8,3.4,2.6),3.,1.)*.8,5.));
 vec3 t=p-vec3(6.3,0,9.6);float tr=cap2(t,vec3(0,-.2,0),vec3(.12,1.9,0),.20,.13);vec3 a=t-vec3(.12,1.85,0);float s=1.;for(int i=0;i<6;i++){a.x=abs(a.x);a.xz=rot(1.85)*a.xz;a.xy=rot(.55)*a.xy;tr=min(tr,cap2(a,vec3(0),vec3(0,1.15,0),.12,.078)*s);a.y-=1.12;a/=.76;s*=.76;}d=U(d,vec2(tr*.8,6.));
 for(float i=0.;i<6.;i++){vec3 b=p-vec3(-3.2+i*1.9+h11(i),.05,9.+3.*h11(i+3.));b.xz=rot(h11(i)*3.)*b.xz;b.xy=rot(.25*(h11(i+1.)-.3))*b.xy;d=U(d,vec2(box(b,vec3(.95,.07,.09)),6.));}
 vec3 w=p-vec3(-1.6,0,8.2);float wl=max(length(w.xz)-.82,abs(w.y-.4)-.4);wl=max(wl,-(length(w.xz)-.60));wl=min(wl,box(vec3(abs(w.x)-.8,w.y-1.1,w.z),vec3(.06,1.1,.06)));wl=min(wl,box(w-vec3(0,2.1,0),vec3(.95,.06,.07)));d=U(d,vec2(wl,4.));return d;}
float hgt(vec3 p,float id){if(id<1.5)return .006*fbm(p*12.);if(id<2.5)return 0.;if(id<4.5)return .03*fbm(p*6.);if(id<5.5)return .03*brick(vec2(p.x+p.z,p.y),vec2(.8,.4))+.03*fbm(p*4.);return .02*fbm(p*vec3(10,3,10));}
Mat mat(vec3 p,vec3 n,float id){Mat m;m.me=0.;m.em=vec3(0);m.ro=.85;if(id<1.5){m.col=mix(vec3(.05,.045,.045),vec3(.11,.10,.095),fbm(p*2.));m.ro=mix(.18,.55,smoothstep(.35,.6,fbm(p*.6)));}else if(id<2.5){vec3 q=p-PC;vec2 u=q.xy*vec2(1./1.12,1./2.05);float l=length(u),a=atan(u.y,u.x);float s=fbm(vec3(cos(a+l*4.5)*2.2*l+1.,sin(a+l*4.5)*2.2*l,l*3.));float s2=fbm(vec3(cos(a*1.+l*7.)*3.*l,sin(a+l*7.)*3.*l,4.));m.em=mix(vec3(.55,.008,.010),vec3(4.6,.34,.11),smoothstep(.36,.68,s))+vec3(4.5,1.5,.6)*smoothstep(.58,.8,s2)+vec3(5.,.5,.18)*smoothstep(.75,1.,l);}else if(id<3.5){m.em=vec3(8.,1.1,.32);}else if(id<4.5)m.col=mix(vec3(.10,.09,.085),vec3(.19,.17,.155),fbm(p*2.));else if(id<5.5){m.col=mix(vec3(.05,.042,.038),vec3(.13,.11,.095),fbm(p*1.2));}else m.col=vec3(.035,.026,.022);return m;}
void light(int i,out vec3 p,out vec3 c,out float r){r=.7;if(i==0){p=PC+vec3(0,-.2,-1.);c=vec3(26,3.2,1.1);}else if(i==1){p=PC+vec3(0,.2,1.2);c=vec3(46,6.,2.);}else{p=vec3(1.6,1.6,20.8);c=vec3(26,8,1.6);r=.3;}}
float dens(vec3 p){return .009+.045*exp(-max(p.y,0.)*.5)*(.2+1.2*fbm(p*.45));}
vec3 sky(vec3 d){float f=fbm(vec3(d.xz/(abs(d.y)+.22)*1.3,3.));vec3 c=mix(vec3(.10,.032,.028),vec3(.014,.012,.02),smoothstep(0.,.5,d.y));return c*(.35+1.2*f);}
void camera(out vec3 ro,out vec3 ta,out float fl){ro=vec3(-.3,1.6,-.4);ta=vec3(1.25,2.3,7.);fl=1.5;}`,
  },
};
