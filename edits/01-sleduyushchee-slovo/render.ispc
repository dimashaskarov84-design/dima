// Рендерер эдита: raymarching со стохастическим motion blur и глубиной резкости, частицы, постобработка.
// Камера, поза и свет задаются массивами P0 (затвор открылся) и P1 (закрылся): каждый луч берёт свой момент между ними.
typedef float<3> f3;
typedef float<2> f2;

enum { CX,CY,CZ,TX,TY,TZ,ROLL,FOV,APER,FOCUS,SHX,SHY,TIME,
  FX,FZ,FYAW,LEAN,WIND,ARML,ARMR,HEADY,BROT,BGLOW,BSIZE,
  HX,HY,HZ,HSIZE,HGLOW,HROT,
  KX,KY,KZ,KR,KG,KB,
  BGR,BGG,BGB,FOG,FOGL,AMB,
  LX,LY,LZ,LW,LH,LD,LYAW,LGLOW,LIT,
  FLOOR,REFL,CODE,M0,M1,M2,M3,M4,M5,FY,HYAW,NP };

struct Tex { uniform float * uniform d; uniform int w, h; };
struct Scene {
  uniform int id, w, h, spp, frame;
  uniform float * uniform P0; uniform float * uniform P1;
  Tex text;   // поле расстояний надписи, единица = высота текстуры
  Tex code;   // исходник этого файла картинкой
  uniform float rc[12], rs[12], rl[12], rw[12];   // лучи искры
  uniform float jx[5][4], jy[5][4], jz[5][4], jr[5][4]; // суставы кисти
};
struct Rig { f3 ro, cu, cv, cw; float time, yc, ys, wind, lean, armL, armR, by, bs, bc, bsn, hc, hsn, lc, lsn, hyc, hys, t; };

// быстрые exp и pow ломаются на краях диапазона, поэтому с ограничителем
static inline float fexp(float x){ return exp(max(x,-50.f)); }
static inline float pw(float x,float y){ return pow(max(x,1e-6f),y); }
static inline float sat(float x){ return clamp(x,0.f,1.f); }
static inline float mix(float a,float b,float t){ return a+(b-a)*t; }
static inline uniform float mix(uniform float a,uniform float b,uniform float t){ return a+(b-a)*t; }
static inline f3 mix3(f3 a,f3 b,float t){ return a+(b-a)*t; }
static inline float sstep(float a,float b,float x){ float t=sat((x-a)/(b-a)); return t*t*(3-2*t); }
static inline float dot3(f3 a,f3 b){ return a.x*b.x+a.y*b.y+a.z*b.z; }
static inline float len3(f3 a){ return sqrt(dot3(a,a)); }
static inline float len2(float x,float y){ return sqrt(x*x+y*y); }
static inline f3 norm(f3 a){ return a*rsqrt(dot3(a,a)+1e-20f); }
static inline f3 cross3(f3 a,f3 b){ f3 r={a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x}; return r; }
static inline f3 V(float x,float y,float z){ f3 r={x,y,z}; return r; }
static inline float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.f)/k; return min(a,b)-h*h*k*.25f; }
static inline float smax(float a,float b,float k){ return -smin(-a,-b,k); }
static inline float fr(float x){ return x-floor(x); }
static inline unsigned int hashu(unsigned int x){ x^=x>>16; x*=0x7feb352dU; x^=x>>15; x*=0x846ca68bU; x^=x>>16; return x; }
static inline float rnd(unsigned int &s){ s=s*747796405U+2891336453U; unsigned int w=((s>>((s>>28)+4))^s)*277803737U; w=(w>>22)^w; return (w>>8)*(1.f/16777216.f); }
static inline float h3(int x,int y,int z){ return (hashu((unsigned int)(x*73856093)^(unsigned int)(y*19349663)^(unsigned int)(z*83492791))>>8)*(1.f/16777216.f); }
static float noise(f3 p){
  float fx=floor(p.x),fy=floor(p.y),fz=floor(p.z); int x=(int)fx,y=(int)fy,z=(int)fz;
  float u=p.x-fx,v=p.y-fy,w=p.z-fz; u=u*u*(3-2*u); v=v*v*(3-2*v); w=w*w*(3-2*w);
  return mix(mix(mix(h3(x,y,z),h3(x+1,y,z),u),mix(h3(x,y+1,z),h3(x+1,y+1,z),u),v),
             mix(mix(h3(x,y,z+1),h3(x+1,y,z+1),u),mix(h3(x,y+1,z+1),h3(x+1,y+1,z+1),u),v),w);
}
static float fbm(f3 p){ float a=.5f,s=0; for(uniform int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03f+17.1f; a*=.5f; } return s; }
static float texBi(const uniform Tex &t,float u,float v,uniform bool wrap){
  float x=u*t.w-.5f,y=v*t.h-.5f; int ix=(int)floor(x),iy=(int)floor(y); float fx=x-ix,fy=y-iy; int x1=ix+1,y1=iy+1;
  if(wrap){ ix=((ix%t.w)+t.w)%t.w; x1=((x1%t.w)+t.w)%t.w; iy=((iy%t.h)+t.h)%t.h; y1=((y1%t.h)+t.h)%t.h; }
  else { ix=clamp(ix,0,t.w-1); x1=clamp(x1,0,t.w-1); iy=clamp(iy,0,t.h-1); y1=clamp(y1,0,t.h-1); }
  return mix(mix(t.d[iy*t.w+ix],t.d[iy*t.w+x1],fx),mix(t.d[y1*t.w+ix],t.d[y1*t.w+x1],fx),fy);
}

// ---------- геометрия ----------
static float sdBurst(const uniform Scene &S,f3 p,float sc,float c,float s){
  float R=len3(p); if(R>sc*1.6f) return R-sc*1.25f;
  float x=(p.x*c+p.y*s)/sc,y=(-p.x*s+p.y*c)/sc,z=p.z/sc;
  float d=len3(V(x,y,z*1.3f))-.17f;
  for(uniform int i=0;i<12;i++){
    float a=x*S.rc[i]+y*S.rs[i],b=y*S.rc[i]-x*S.rs[i];
    float h=clamp(a,0.f,S.rl[i]); float hr=h/S.rl[i]; float hr3=hr*hr*hr; float w=(.034f+.046f*h)*S.rw[i]*(1.f-.50f*hr3*hr3*hr); 
    float e=len3(V(a-h,b,z*.85f))-w; d=smin(d,e,.05f);
  }
  return d*sc*.82f;
}
static inline float sdCap(f3 p,uniform float ax,uniform float ay,uniform float az,uniform float bx,uniform float by,uniform float bz,uniform float ra,uniform float rb){
  uniform float dx=bx-ax,dy=by-ay,dz=bz-az; uniform float il=1.f/(dx*dx+dy*dy+dz*dz);
  float qx=p.x-ax,qy=p.y-ay,qz=p.z-az; float h=sat((qx*dx+qy*dy+qz*dz)*il);
  return len3(V(qx-dx*h,qy-dy*h,qz-dz*h))-mix(ra,rb,h);
}
// кисть: запястье в нуле, пальцы вдоль +y, ладонь смотрит в +z; gl это светящиеся суставы
static float sdHand(const uniform Scene &S,f3 p,float &gl){
  gl=1e9f; float R=len3(p-V(0,.09f,.02f)); 
  float arm=1e9f;
  { float h=clamp(-p.y,.012f,.34f); arm=len3(V(p.x,p.y+h,p.z*1.12f))-mix(.0255f,.041f,sat(h*3.2f)); }
  if(R>.22f){ return min(arm,R-.16f); }
  gl=len3(p-V(0,.004f,0))-.0215f;
  float ax=abs(p.x-.001f)-.0245f-.16f*(clamp(p.y,.01f,.1f)-.055f)*.8f, ay=abs(p.y-.057f)-.034f, az=abs(p.z+.001f)-.0015f;
  float palm=len3(V(max(ax,0.f),max(ay,0.f),max(az,0.f)))+min(max(ax,max(ay,az)),0.f)-.0125f;
  palm=smin(palm,len3(V((p.x-.024f)*1.1f,(p.y-.04f)*.72f,p.z-.008f))-.0175f,.016f);
  palm=smin(palm,len3(V((p.x+.024f)*1.2f,(p.y-.04f)*.62f,p.z-.006f))-.0145f,.016f);
  float d=min(palm,arm);
  for(uniform int f=0;f<5;f++) for(uniform int k=0;k<3;k++){
    uniform float ax_=S.jx[f][k],ay_=S.jy[f][k],az_=S.jz[f][k],bx=S.jx[f][k+1],by=S.jy[f][k+1],bz=S.jz[f][k+1];
    uniform float L=sqrt((bx-ax_)*(bx-ax_)+(by-ay_)*(by-ay_)+(bz-az_)*(bz-az_)); uniform float g=.0068f/L; uniform float e=(k==2)?0.f:.0068f/L;
    uniform float ra=S.jr[f][k],rb=S.jr[f][k+1];
    d=min(d,sdCap(p,mix(ax_,bx,g),mix(ay_,by,g),mix(az_,bz,g),mix(bx,ax_,e),mix(by,ay_,e),mix(bz,az_,e),ra,rb));
    gl=min(gl,len3(p-V(ax_,ay_,az_))-ra*.86f);
  }
  return d;
}

static float sdSleeve(f3 p,uniform float s,float raise,float fwd,const Rig &r,f3 &hp){
  float a=raise*1.5708f; float sa=sin(a),ca=cos(a);
  f3 q=p-V(s*.165f,1.335f,0); f3 dir=norm(V(s*sa,-ca,fwd));
  float h=clamp(dot3(q,dir),0.f,.50f); f3 e=q-dir*h; float k=h*2.f;
  float droop=pw(k,1.3f)*.40f*sat(sa*1.2f)*(.75f+.25f*sin(r.time*1.7f+s)); float wv=r.wind*.12f*k*sat(-e.y*4);
  e.x-=wv; e.y-=clamp(e.y,-droop,0.f); 
  e.z+=.018f*sin(h*26+p.y*13+r.time*2)*k;
  // кисть в местных координатах
  f3 w=q-dir*.50f; f3 up=dir; f3 z=norm(V(0,0,1)-up*up.z); f3 x=cross3(up,z);
  hp=V(dot3(w,x)*(-s),dot3(w,up),dot3(w,z));
  e.z*=1.f+.30f*k*sat(sa); float ds=len3(e)-mix(.064f,.050f,k); ds=smax(ds,dot3(q,dir)-.485f-.05f*sat(-e.y),.015f); return ds*.62f;
}
struct Fig { float cloak, hand, joint, burst; };
static void figure(const uniform Scene &S,const Rig &r,f3 p,uniform bool emis,Fig &o,float seed){
  // p: ноги в нуле, лицом в +z
  float bnd=len3(V(p.x,(p.y-.95f)*.62f,p.z)); o.cloak=o.hand=o.joint=o.burst=1e9f;
  float B=bnd-.82f; if(B>.35f){ o.cloak=B; if(emis){ f3 b=p-V(0,r.by,0); float R=len3(b); o.burst=(R>r.bs*1.6f)?R-r.bs*1.25f:B; } return; }
  p.x-=r.lean*p.y*p.y*.12f;
  float u=sat(1-p.y/1.42f); f3 q=p; float tw=r.time;
  q.x-=r.wind*(u*u*.34f+.05f*u*sin(p.y*6-tw*4.2f)); q.z-=abs(r.wind)*.10f*u*u;
  float a=atan2(q.x,q.z); 
  float fold=pw(u+.02f,1.1f)*(.040f*sin(9*a+2.2f*sin(3*a+1.3f)+p.y*1.2f+seed)+.020f*sin(17*a-p.y*2.5f+tw*.9f*r.wind)+.012f*sin(29*a+p.y*3));
  float dome=sqrt(max(1-sat((p.y-1.19f)/.27f)*sat((p.y-1.19f)/.27f),.0004f));
  float sh=pw(u,1.35f);
  float rx=(mix(.232f,.39f,sh)+fold)*dome+.03f*(1-dome), rz=(mix(.135f,.31f,sh)+fold)*dome+.03f*(1-dome);
  float k=len2(q.x/rx,q.z/rz); float d=(k-1)*min(rx,rz); d=smax(d,p.y-1.455f,.02f); d=max(d,-p.y+.015f);
  // шов спереди
  d+=.007f*fexp(-q.x*q.x*9000)*sstep(1.4f,1.2f,p.y)*(q.z>0?1.f:0.f);
  // ворот: раскрытая чаша, сзади выше
  float ca=-p.z/(len2(p.x,p.z)+1e-4f); float cy=sat((p.y-1.40f)/.3f); float cR=.072f+.10f*cy*cy+.02f*cy; float top=1.575f+.085f*ca;
  float c=abs(len2(p.x,p.z*1.05f)-cR)-.0065f; c=smax(c,p.y-top,.012f); c=max(c,1.38f-p.y); c=smax(c,-(len2(p.x*1.0f,p.y-1.66f)-.115f)*(p.z>0?1.f:-1.f)-(p.z>0?0.f:1.f),.01f);
  d=smin(d,c*.7f,.02f);
  f3 hl,hr; float g1,g2; float s1=sdSleeve(p,-1,r.armL,.12f,r,hl),s2=sdSleeve(p,1,r.armR,.12f,r,hr);
  d=smin(d,s1,.05f); d=smin(d,s2,.05f); 
  o.cloak=d*.62f;
  float e1=sdHand(S,hl,g1),e2=sdHand(S,hr,g2);
  // рука внутри рукава
  e1=max(e1,-hl.y-.09f); e2=max(e2,-hr.y-.09f); if(r.armL<.12f)e1=1e9f,g1=1e9f; if(r.armR<.12f)e2=1e9f,g2=1e9f;
  o.hand=min(e1,e2); o.joint=min(g1,g2);
  if(emis) { f3 b=p-V(0,r.by,0); o.burst=sdBurst(S,b,r.bs,r.bc,r.bsn); }
}
static float sdText(const uniform Scene &S,f3 p,const Rig &r){
  uniform float * uniform A=S.P0; 
  float x=p.x-A[LX],y=p.y-A[LY],z=p.z-A[LZ]; float X=x*r.lc-z*r.lsn; z=x*r.lsn+z*r.lc; x=X;
  uniform float hw=A[LW],hh=A[LH],hd=A[LD];
  float bx=abs(x)-hw,by=abs(y)-hh,bz=abs(z)-hd; float B=len3(V(max(bx,0.f),max(by,0.f),max(bz,0.f)));
  if(B>.12f*hh) return B*.95f;
  float d=texBi(S.text,x/hw*.5f+.5f,.5f-y/hh*.5f,false)*2*hh; d=len2(max(d,0.f),B)*(d>0?1.f:0.f)+(d>0?0.f:d);
  return smax(d,bz,.02f*hh)*.8f;
}
// материалы: 0 пол, 1 плащ, 2 фарфор, 3 искра, 4 надпись, 5 сустав, 6 большая искра
static float scene(const uniform Scene &S,const Rig &r,f3 p,uniform bool emis,int &m){
  uniform float * uniform A=S.P0; float d=1e9f; m=0;
  if(A[FLOOR]>0){ d=p.y; }
  if(S.id==1){ // кисть крупно
    float g; f3 q=p; float c=r.yc,s=r.ys; q=V(p.x*c-p.z*s,p.y,p.x*s+p.z*c);
    f3 h=V(q.x,-q.z,q.y); // ладонью вверх
    float e=sdHand(S,h,g)*.9f; if(e<d){ d=e; m=2; } if(g<d){ d=g; m=5; }
    if(emis){ float b=sdBurst(S,p-V(0,r.by,-.075f),r.bs,r.bc,r.bsn); if(b<d){ d=b; m=3; } }
    return d;
  }
  f3 q=p-V(A[FX],A[FY],A[FZ]); float seed=0;
  Rig rr=r;
  if(S.id==2){ // армия
    uniform float cw=1.55f; float ix=clamp(round(q.x/cw),-14.f,14.f),iz=clamp(round((q.z)/cw),-40.f,0.f); 
    q.x-=ix*cw; q.z-=iz*cw; seed=ix*1.7f+iz*3.1f; rr.by+=.02f*sin(r.time*2+seed);
  }
  q=V(q.x*r.yc-q.z*r.ys,q.y,q.x*r.ys+q.z*r.yc);
  Fig f; figure(S,rr,q,emis,f,seed);
  if(f.cloak<d){ d=f.cloak; m=1; } if(f.hand<d){ d=f.hand; m=2; } if(f.joint<d){ d=f.joint; m=5; } if(f.burst<d){ d=f.burst; m=3; }
  if(A[LW]>0){ float t=sdText(S,p,r); if(t<d){ d=t; m=4; } }
  if(emis&&A[HSIZE]>0){ f3 h=p-V(A[HX],A[HY],A[HZ]); h=V(h.x*r.hyc-h.z*r.hys,h.y,h.x*r.hys+h.z*r.hyc); float b=sdBurst(S,h,A[HSIZE],r.hc,r.hsn); if(b<d){ d=b; m=6; } }
  return d;
}
static f3 normalAt(const uniform Scene &S,const Rig &r,f3 p,float e){
  int m; f3 a=V(1,-1,-1),b=V(-1,-1,1),c=V(-1,1,-1),d=V(1,1,1);
  return norm(a*scene(S,r,p+a*e,true,m)+b*scene(S,r,p+b*e,true,m)+c*scene(S,r,p+c*e,true,m)+d*scene(S,r,p+d*e,true,m));
}
static float shadow(const uniform Scene &S,const Rig &r,f3 p,f3 l,float tmax,uniform float k){
  float res=1,t=.02f; int m; if(S.id==1)t=.004f;
  for(uniform int i=0;i<30;i++){ float h=scene(S,r,p+l*t,false,m); res=min(res,k*h/t); t+=clamp(h,.006f,.6f); if(res<.01f||t>tmax) break; }
  res=sat(res); return res*res*(3-2*res);
}
static inline float inscatter(f3 o,f3 d,float t,f3 l){ // рассеяние точечного света в тумане, точная формула
  f3 q=l-o; float b=dot3(d,q); float c=dot3(q,q)-b*b; float s=rsqrt(max(c,1e-4f)+.004f); return s*(atan((t-b)*s)-atan(-b*s));
}
static const uniform float COR[3]={1.f,.235f,.075f};
static f3 fire(float h){ // раскалённая палитра: уголь, коралл, тёплый белый
  f3 a=V(.62f,.060f,.022f),b=V(1.f,.225f,.075f),c=V(1.f,.66f,.38f); return h<.5f?mix3(a,b,h*2):mix3(b,c,h*2-1);
}
static float ggx(f3 n,f3 v,f3 l,float a){ f3 h=norm(v+l); float nh=sat(dot3(n,h)); float a2=a*a; float d=nh*nh*(a2-1)+1; float vh=sat(dot3(v,h)); return a2/(3.1416f*d*d)*.25f/max(vh*vh*(a*.5f+.5f),.05f); }

static f3 backdrop(const uniform Scene &S,const Rig &r,f3 ro,f3 rd){
  uniform float * uniform A=S.P0; f3 bg=V(A[BGR],A[BGG],A[BGB]);
  f3 c=bg*(1-.35f*sat(rd.y));
  if(A[CODE]>0){ // тоннель из исходного кода: четыре полупрозрачные оболочки
    for(uniform int i=0;i<4;i++){
      uniform float R=1.5f+i*1.1f; float a=rd.x*rd.x+rd.y*rd.y; float oy=ro.y-1; float b=ro.x*rd.x+oy*rd.y; float cc=ro.x*ro.x+oy*oy-R*R; float D=b*b-a*cc;
      if(D>0&&a>1e-6f){ float t=(-b+sqrt(D))/a; f3 h=ro+rd*t; float an=atan2(h.y-1,h.x)*.15915494f; 
        uniform float rep=2.f+i; float rowf=(h.z*.16f+i*.37f)*S.code.w/S.code.h*1.2f; 
        float line=floor(an*rep*48); float sp=(h3((int)line,i,7)-.5f)*r.time*1.2f;
        float g=texBi(S.code,h.z*.16f*1.2f+sp+i*.31f,an*rep,true); float fall=fexp(-t*.055f)*sat(t*.5f);
        float hot=h3((int)line,(int)floor(h.z*.7f),i); f3 col=hot>.86f?V(1,.27f,.09f)*3.2f:V(.9f,.84f,.74f)*(.25f+.6f*hot);
        c=c+col*(g*fall*A[CODE]*(1.f-.17f*i)); } } }
  return c;
}
// ---------- глаз ----------
static f3 eye(const uniform Scene &S,const Rig &r,float x,float y){
  uniform float * uniform A=S.P0; uniform float open=A[M0],dil=A[M1],glow=A[M2]; 
  float lx=A[M3],ly=A[M4]; float R=len2(x,y); 
  float ex=x-lx*.25f,ey=y-ly*.25f; float ir=len2(ex,ey); float a=atan2(ey,ex); uniform float IR=.60f;
  f3 c=V(.60f,.52f,.46f)*(1.05f-.55f*R*R); float ves=fbm(V(x*3,y*9+fbm(V(x*5,y*5,3))*3,1)); ves=sstep(.03f,0.f,abs(ves-.5f)); c=c*(1-V(.10f,.35f,.38f)*ves*sat(R-.6f)*1.6f);
  // зрачок в форме искры
  float px=ex*1.0f,py=ey; float pd=len2(px,py)-dil*.42f; float cs=r.bc,sn=r.bsn; float X=(px*cs+py*sn)/dil,Y=(-px*sn+py*cs)/dil;
  for(uniform int i=0;i<12;i++){ float al=X*S.rc[i]+Y*S.rs[i],b=Y*S.rc[i]-X*S.rs[i]; float h=clamp(al,0.f,S.rl[i]); pd=smin(pd,(len2(al-h,b)-(.045f+.06f*h))*dil,.03f); }
  if(ir<IR*1.08f){
    float rr=ir/IR; f3 ic=0; 
    float w=fbm(V(a*4,rr*2.5f,2))*.22f;
    for(uniform int l=0;l<3;l++){ // волокна в три слоя с параллаксом
      float ca=cos(a+w*(.6f+l*.3f)),sa=sin(a+w*(.6f+l*.3f)); uniform float f=16.f+l*15.f; 
      float n=noise(V(ca*f,sa*f,rr*(2.6f+l)+l*9)); float n2=noise(V(ca*f*2.7f,sa*f*2.7f,rr*3+l*5)); float fib=pw(sat(n*.65f+n2*.45f),2.4f-.3f*l);
      f3 col=l==0?V(.34f,.045f,.018f):(l==1?V(1.f,.23f,.06f):V(1.f,.58f,.24f)); ic=ic+col*(fib*(l==2?.75f:1.1f)); }
    float col=.30f+.05f*sin(a*21)+.05f*noise(V(cos(a)*9,sin(a)*9,1)); float ring=fexp(-pw((rr-col-dil*.45f)*9,2)); ic=ic*(1+ring*1.5f)+V(1.f,.45f,.13f)*ring*.18f;
    ic=ic*(.55f+1.1f*sstep(1.f,.35f,rr))*(1-.9f*sstep(.82f,1.02f,rr)); 
    ic=ic*(1+glow*1.0f*fexp(-max(pd,0.f)*7)); float lum=sat(.5f+.9f*(ey*.8f-ex*.35f)); ic=ic*(1.35f-.75f*lum); 
    c=mix3(c,ic*(.60f+.22f*glow),sstep(1.06f,.97f,rr)); 
    float pm=sstep(.012f,-.006f,pd); f3 pc=V(.002f,.001f,.001f)+fire(sat(.42f-pd*2.0f/dil))*(glow*1.5f*sstep(.0f,-.05f,pd)); 
    c=mix3(c*(1-.55f*fexp(-max(pd,0.f)*28)*(1-sat(glow))),pc,pm);
  }
  // роговица: отражение окна с кодом
  { float gx=(x+.24f+.05f*y)*2.6f,gy=(y-.27f+.18f*x*x)*2.6f; float win=sstep(.0f,.05f,.36f-abs(gx))*sstep(0.f,.05f,.5f-abs(gy)); float g=texBi(S.code,gx*.16f+.1f,-gy*.17f+r.time*.012f,true); c=c+V(1.f,.95f,.88f)*(win*(.05f+1.5f*g)); 
    float g2=len2((x-.30f)*1.3f,y+.34f); c=c+V(1,.5f,.25f)*(.28f*fexp(-g2*g2*120)); }
  // веки
  float up=open*(.74f-.62f*x*x)+.02f, lo=-open*(.55f-.47f*x*x)-.02f; float du=up-y,dl=y-lo; float dd=min(du,dl);
  c=c*(1-.80f*fexp(-max(du,0.f)*7))*(1-.45f*fexp(-max(dl,0.f)*12));
  f3 skin=V(.018f,.012f,.011f)+V(.62f,.52f,.45f)*(.055f*fexp(-abs(dd+.05f)*26)+.10f*fexp(-abs(dd+.012f)*110)); skin=skin+V(1,.25f,.08f)*(glow*.35f*fexp(dd*16)); skin=skin*(.45f+1.1f*fbm(V(x*38+y*9,y*52,1)));
  { float cr=abs(y-(up+.16f+.05f*x)); skin=skin*(1-.7f*fexp(-cr*cr*900)); }
  c=mix3(skin,c,sstep(-.004f,.004f,dd));
  // ресницы
  { float lash=0; for(uniform int k=0;k<58;k++){ uniform float x0=-1.05f+k*.0368f+.014f*sin(k*7.3f); uniform float y0=open*(.74f-.62f*x0*x0)+.02f; uniform float L=.26f+.07f*sin(k*3.7f); uniform float sl=x0*.62f+.08f*sin(k*5.1f);
      float t=(y-y0)/L; if(t>-.02f&&t<1){ float xx=x0+sl*t*L*1.0f+sl*.20f*t*t; float w=.0125f*(1-t)+.001f; lash=max(lash,sstep(w,w*.35f,abs(x-xx))); } }
    c=c*(1-lash*.97f); }
  return c;
}
// ---------- трассировка ----------
static f3 shadePoint(const uniform Scene &S,const Rig &r,f3 p,f3 n,f3 v,f3 alb,float rough,float spec,f3 lp,f3 lc,float ao,uniform bool sh,float wrap){
  f3 L=lp-p; float d2=dot3(L,L); float d=sqrt(d2); L=L*(1/d); float nl=sat((dot3(n,L)+wrap)/(1+wrap)); if(nl<=0) return 0; 
  float s=sh?shadow(S,r,p+n*(S.id==1?.0015f:.012f),L,d-.02f,9.f):1.f; float g=ggx(n,v,L,rough); return (alb+spec*g)*lc*(nl*s*mix(ao,1.f,.5f)/(d2+.02f));
}
static f3 trace(const uniform Scene &S,const Rig &r,f3 ro,f3 rd,unsigned int &rng,float &depth){
  uniform float * uniform A=S.P0; f3 acc=0,thr=1; depth=1e6f; f3 bg=V(A[BGR],A[BGG],A[BGB]);
  f3 cor=V(COR[0],COR[1],COR[2]); f3 fp=V(A[FX],A[FY],A[FZ]); uniform bool hand=S.id==1; uniform float us=hand?.12f:1.f;
  f3 head=hand?V(0,r.by,-.075f):fp+V(r.lean*r.by*r.by*.12f,r.by,0); if(!hand) head=fp+V(0,r.by,0); f3 halo=V(A[HX],A[HY],A[HZ]); uniform float far=S.id==2?46.f:max(30.f,-A[HZ]+A[HSIZE]*2+12);
  float bgl=mix(A[BGLOW],S.P1[BGLOW],r.t),hgl=mix(A[HGLOW],S.P1[HGLOW],r.t); f3 K=norm(V(A[KX],A[KY],A[KZ])); f3 kc=V(A[KR],A[KG],A[KB]);
  for(uniform int bounce=0;bounce<2;bounce++){
    float t=.01f; int m=-1; bool hit=false; uniform int steps=bounce==0?130:60;
    for(uniform int i=0;i<steps;i++){ f3 p=ro+rd*t; float d=scene(S,r,p,true,m); if(d<.0006f*t+.00005f){ hit=true; break; } t+=d; if(t>far) break; }
    if(!hit&&t<far){ hit=true; }
    if(bounce==0) depth=hit?t:1e6f; float tf=hit?t:far;
    // свет в тумане
    uniform float fl=A[FOGL];
    if(fl>0){ f3 f=0; if(S.id!=2) f=f+cor*(bgl*fl*.030f*us*inscatter(ro,rd,tf,head)); if(A[HSIZE]>0) f=f+cor*(hgl*fl*.10f*A[HSIZE]*inscatter(ro,rd,tf,halo)); acc=acc+thr*f; }
    if(!hit){ acc=acc+thr*backdrop(S,r,ro,rd); break; }
    f3 p=ro+rd*t; f3 n=normalAt(S,r,p,max(.0006f*t,hand?.0004f:.0011f)); f3 v=-1*rd; float nv=sat(dot3(n,v)); f3 c=0; float refl=0,rr=0; 
    if(m==3||m==6){ // искра: раскалённый металл с коркой
      f3 q=m==3?(p-head):(p-halo); uniform float hs=A[HSIZE]; float sc=m==3?r.bs:hs; if(S.id==2&&m==3){ q=p-fp; q.x-=round(q.x/1.55f)*1.55f; q.z-=round(q.z/1.55f)*1.55f; q.y-=r.by; }
      float R=len3(q)/sc; float crust=fbm(q*(5.5f/sc)+V(0,0,r.time*.25f)); { float vein=abs(fbm(q*(11.f/sc)+V(crust*3,r.time*.3f,0))-.47f); crust=crust*.72f+.13f+.34f*sstep(.10f,0.f,vein)-.05f; } float fine=noise(q*(38/sc)); float hot=1.10f-R*.84f+(crust-.47f)*1.0f+(fine-.5f)*.12f; float g=m==3?bgl:hgl;
      c=fire(sat(hot))*(.10f+1.9f*sat(hot)*sat(hot))*(.55f+.45f*nv)*g; c=c+V(1.f,.8f,.62f)*(pw(1-nv,4)*.05f*g);
    } else {
      f3 alb; float rough=.5f,spec=.3f,wrap=0; f3 em=0; float sheen=0;
      if(m==0){ float gr=fbm(p*3.1f); float pud=sstep(.38f,.60f,fbm(V(p.x*.7f,3,p.z*.7f))); alb=bg*.55f+V(.012f,.011f,.010f)*(.5f+gr); rough=mix(.45f,.12f,pud); spec=.25f; refl=A[REFL]*mix(.35f,1.f,pud); rr=mix(.05f,.006f,pud); 
        float e=.045f*(1-pud)+.007f; n=norm(n+V(noise(V(p.x*9,r.time*.6f,p.z*9))-.5f,0,noise(V(p.x*9+40,r.time*.6f,p.z*9))-.5f)*e); }
      else if(m==1){ float w=noise(p*V(230,230,230)); alb=V(.013f,.0115f,.0115f)*(.7f+.6f*w); rough=.48f; spec=.07f; sheen=.16f; }
      else if(m==2){ alb=V(.80f,.74f,.66f); rough=.22f; spec=.6f; wrap=.35f; refl=.35f; rr=.02f; }
      else if(m==5){ alb=V(.05f,.01f,.01f); em=fire(.35f+.4f*nv)*(1.6f*max(bgl,.25f)); }
      else { alb=V(.78f,.72f,.64f)*A[LIT]; rough=.35f; spec=.35f*A[LIT]; wrap=.1f; float gl=mix(A[LGLOW],S.P1[LGLOW],r.t); em=gl>=0?V(.95f,.86f,.74f)*gl*(.05f+.95f*pw(abs(n.z),3)):V(1.f,.22f,.065f)*(-gl)*(.05f+.95f*pw(abs(n.z),3)); }
      int mm; float ao=1; { float e1=.03f*us,e2=.09f*us,e3=.22f*us; float o=(e1-scene(S,r,p+n*e1,false,mm))*2+(e2-scene(S,r,p+n*e2,false,mm))*1+(e3-scene(S,r,p+n*e3,false,mm))*.45f; ao=sat(1-1.5f*o/us*1.1f); if(m==0&&S.id!=2) ao=mix(ao,1.f,.3f); }
      c=alb*(bg*1.2f+V(1,.95f,.9f)*A[AMB])*ao*(.6f+.4f*n.y);
      if(S.id==2){ f3 hh=p-fp; hh=V(fp.x+clamp(round(hh.x/1.55f),-14.f,14.f)*1.55f,r.by,fp.z+clamp(round(hh.z/1.55f),-40.f,0.f)*1.55f); f3 toC=hh; c=c+shadePoint(S,r,p,n,v,alb,rough,spec,toC,cor*(bgl*.42f),ao,false,wrap); }
      else c=c+shadePoint(S,r,p,n,v,alb,rough,spec,head,cor*(bgl*(hand?.0135f:.34f)),ao,bounce==0,wrap);
      if(A[HSIZE]>0) c=c+shadePoint(S,r,p,n,v,alb,rough,spec,halo,cor*(hgl*1.5f*A[HSIZE]*A[HSIZE]),ao,bounce==0,wrap);
      if(kc.x+kc.y+kc.z>0){ float nl=sat((dot3(n,K)+wrap)/(1+wrap)); float s=nl>0?(bounce==0?shadow(S,r,p+n*(hand?.0015f:.012f),K,8.f*us,10.f):1.f):0.f; float g=ggx(n,v,K,rough); c=c+(alb+(m==0?.02f:spec)*g+sheen*pw(1-nv,3)*.5f)*kc*(nl*s); }
      c=c+em; if(sheen>0){ f3 L=norm(halo-p); c=c+cor*(A[HSIZE]>0?1.f:0.f)*(pw(1-nv,3)*.10f*hgl*sat(dot3(n,L)+.35f)*ao); }
    }
    float ft=fexp(-A[FOG]*t); c=mix3(backdrop(S,r,ro,rd)*(A[CODE]>0?0.f:1.f),c,ft); acc=acc+thr*c;
    if(bounce==1||refl<=0) break;
    float F=.04f+.96f*pw(1-nv,5); if(m==0) F=.16f+.84f*pw(1-nv,4); thr=thr*(F*refl*ft); if(thr.x<.004f) break;
    f3 j=V(rnd(rng)-.5f,rnd(rng)-.5f,rnd(rng)-.5f)*(2*rr); rd=norm(rd-n*(2*dot3(rd,n))+j); if(m==0&&rd.y<.001f) rd.y=.001f; ro=p+n*(hand?.002f:.01f);
  }
  return acc;
}
static void rig(const uniform Scene &S,float t,Rig &r){
  uniform float * uniform a=S.P0; uniform float * uniform b=S.P1; r.t=t;
  #define L(i) mix(a[i],b[i],t)
  r.time=L(TIME); r.yc=cos(L(FYAW)); r.ys=sin(L(FYAW)); r.wind=L(WIND); r.lean=L(LEAN); r.armL=L(ARML); r.armR=L(ARMR); r.by=L(HEADY); r.bs=L(BSIZE);
  r.bc=cos(L(BROT)); r.bsn=sin(L(BROT)); r.hc=cos(L(HROT)); r.hsn=sin(L(HROT)); r.lc=cos(L(LYAW)); r.lsn=sin(L(LYAW)); r.hyc=cos(L(HYAW)); r.hys=sin(L(HYAW));
  f3 ro=V(L(CX),L(CY),L(CZ)),ta=V(L(TX),L(TY),L(TZ)); r.ro=ro; r.cw=norm(ta-ro); f3 up=V(0,1,0); f3 cu=norm(cross3(r.cw,up)); f3 cv=cross3(cu,r.cw); float cr=cos(L(ROLL)),sr=sin(L(ROLL)); r.cu=cu*cr+cv*sr; r.cv=cv*cr-cu*sr;
}
export void render(const uniform Scene * uniform Sp,uniform float out[],uniform float zbuf[]){
  const uniform Scene S=*Sp; uniform float * uniform a=S.P0; uniform float * uniform b=S.P1;
  foreach_tiled(y=0 ... S.h,x=0 ... S.w){
    unsigned int rng=hashu(y*S.w+x)^hashu(S.frame*7919+13); rnd(rng); f3 sum=0; float zm=1e6f; float t0=rnd(rng);
    for(uniform int s=0;s<S.spp;s++){
      float t=(s+t0)/S.spp; Rig r; rig(S,t,r);
      float jx=fr(t0+s*.7548777f),jy=fr(rnd(rng)*.25f+s*.5698403f);
      float ux=((x+jx)-.5f*S.w)/(.5f*S.h)+L(SHX),uy=-((y+jy)-.5f*S.h)/(.5f*S.h)+L(SHY); 
      f3 c;
      if(S.id==4){ float z=L(FOV); float cr=cos(L(ROLL)),sr=sin(L(ROLL)); c=eye(S,r,(ux*cr-uy*sr)*z,(ux*sr+uy*cr)*z); zm=1; }
      else { float f=1.f/tan(L(FOV)*.5f); f3 rd=norm(r.cu*ux+r.cv*uy+r.cw*f); f3 ro=r.ro; float ap=L(APER);
        if(ap>0){ float th=rnd(rng)*6.2832f,q=sqrt(rnd(rng))*ap; f3 fp=ro+rd*(L(FOCUS)/dot3(rd,r.cw)); ro=ro+r.cu*(cos(th)*q)+r.cv*(sin(th)*q); rd=norm(fp-ro); }
        float z; c=trace(S,r,ro,rd,rng,z); zm=min(zm,z); }
      sum=sum+V(min(c.x,60.f),min(c.y,60.f),min(c.z,60.f));
    }
    int i=(y*S.w+x)*3; out[i]=sum.x/S.spp; out[i+1]=sum.y/S.spp; out[i+2]=sum.z/S.spp; zbuf[y*S.w+x]=zm;
  }
}
// точки на поверхности фигуры: для распада в частицы. p на входе случайные, на выходе на поверхности
export void surfacePoints(const uniform Scene * uniform Sp,uniform float p[],uniform float nrm[],uniform float mat[],uniform int n){
  const uniform Scene S=*Sp; foreach(i=0 ... n){ Rig r; rig(S,0,r); f3 q=V(p[i*3],p[i*3+1],p[i*3+2]); int m=0; f3 g=V(0,1,0); float d=1;
    for(uniform int k=0;k<24;k++){ d=scene(S,r,q,true,m); g=normalAt(S,r,q,.002f); q=q-g*d; } d=scene(S,r,q,true,m);
    p[i*3]=q.x; p[i*3+1]=q.y; p[i*3+2]=q.z; nrm[i*3]=g.x; nrm[i*3+1]=g.y; nrm[i*3+2]=g.z; mat[i]=abs(d)<.004f?m:-1; } }

// ---------- постобработка ----------
static void down(uniform float a[],uniform int w,uniform int h,uniform float o[],uniform int W,uniform int H){ foreach(y=0 ... H,x=0 ... W){ int x0=min(2*x,w-1),x1=min(2*x+1,w-1),y0=min(2*y,h-1),y1=min(2*y+1,h-1); 
  for(uniform int c=0;c<3;c++){ o[(y*W+x)*3+c]=.25f*(a[(y0*w+x0)*3+c]+a[(y0*w+x1)*3+c]+a[(y1*w+x0)*3+c]+a[(y1*w+x1)*3+c]); } } }
static float samp(uniform float a[],uniform int w,uniform int h,float x,float y,uniform int c){ x=clamp(x-.5f,0.f,w-1.001f); y=clamp(y-.5f,0.f,h-1.001f); int ix=(int)x,iy=(int)y; float fx=x-ix,fy=y-iy; int i=(iy*w+ix)*3+c; int X=ix+1<w?3:0; int Y=iy+1<h?3*w:0; return mix(mix(a[i],a[i+X],fx),mix(a[i+Y],a[i+X+Y],fx),fy); }
static void upadd(uniform float a[],uniform int w,uniform int h,uniform float o[],uniform int W,uniform int H,uniform float k,uniform float own){ foreach(y=0 ... H,x=0 ... W){ float u=(x+.5f)*w/W,v=(y+.5f)*h/H; for(uniform int c=0;c<3;c++){
  float s=0; for(uniform int j=-1;j<=1;j++) for(uniform int i=-1;i<=1;i++) s+=samp(a,w,h,u+i,v+j,c)*((i==0?2:1)*(j==0?2:1)); int q=(y*W+x)*3+c; o[q]=o[q]*own+s*(k/16); } } }
export void bloomDown(uniform float a[],uniform int w,uniform int h,uniform float o[],uniform int W,uniform int H){ down(a,w,h,o,W,H); }
export void bloomUp(uniform float a[],uniform int w,uniform int h,uniform float o[],uniform int W,uniform int H,uniform float k,uniform float own){ upadd(a,w,h,o,W,H,k,own); }
export void rays(uniform float a[],uniform int w,uniform int h,uniform float o[],uniform float cx,uniform float cy,uniform float len,uniform int seed){
  foreach(y=0 ... h,x=0 ... w){ float dx=(cx-x)*len,dy=(cy-y)*len; unsigned int r=hashu(y*w+x+seed*977); float j=rnd(r); float s0=0,s1=0,s2=0,W=0; for(uniform int i=0;i<40;i++){ float t=(i+j)/40; float k=(1-t)*(1-t); float X=x+.5f+dx*t,Y=y+.5f+dy*t; float g=max(samp(a,w,h,X,Y,0)-.8f,0.f); g=g/(1+g*.12f); s0+=g*k; s1+=min(g,max(samp(a,w,h,X,Y,1)-.12f,0.f))*k; s2+=min(g,max(samp(a,w,h,X,Y,2)-.05f,0.f))*k; W+=k; }
    int q=(y*w+x)*3; o[q]=s0/W; o[q+1]=s1/W; o[q+2]=s2/W; } }
static inline float tone(float x){ x=max(x,0.f); return sat((x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f)); }
struct Post { uniform float expo,bloom,ray,ca,grain,vig,flash,fr,fg,fb,inv,sat,mode,thr,lift,zoom; uniform int frame; };
export void finish(uniform float a[],uniform int w,uniform int h,uniform float bl[],uniform int bw,uniform int bh,uniform float ry[],uniform int rw,uniform int rh,const uniform Post * uniform Pp,uniform unsigned int8 out[]){
  const uniform Post P=*Pp; foreach(y=0 ... h,x=0 ... w){
    float u=(x+.5f)/w-.5f,v=(y+.5f)/h-.5f; float r2=u*u+v*v; f3 c; 
    for(uniform int k=0;k<3;k++){ uniform float s=1+P.ca*(k-1); float q=s+P.ca*(k-1)*r2*2; float X=(u*q+.5f)*w,Y=(v*q+.5f)*h; float e=samp(a,w,h,X,Y,k)+P.bloom*samp(bl,bw,bh,X*bw/w,Y*bh/h,k)+P.ray*samp(ry,rw,rh,X*rw/w,Y*rh/h,k); if(k==0)c.x=e; else if(k==1)c.y=e; else c.z=e; }
    c=c*(P.expo*(1+7*P.flash)*(1-P.vig*r2*1.7f)); 
    // яркие кораллы уходят в тёплый белый, как на плёнке
    float mx=max(c.x,max(c.y,c.z)); float ov=sat((mx-1.0f)*.085f); c=mix3(c,V(mx,mx*.86f,mx*.70f),ov*.8f);
    c=V(tone(c.x),tone(c.y),tone(c.z)); c=V(pw(c.x,.4545f),pw(c.y,.4545f),pw(c.z,.4545f));
    float l=.3f*c.x+.55f*c.y+.15f*c.z; c=mix3(V(l,l,l),c,P.sat);
    unsigned int s=hashu(y*w+x)^hashu(P.frame*31+7); float g=(rnd(s)+rnd(s)-1); 
    if(P.mode>0){ // плакат: два цвета с растром
      float cs=.7071f; float hx=(x*cs-y*cs)/7.f,hy=(x*cs+y*cs)/7.f; float dotp=.5f+.25f*(cos(hx*6.2832f)+cos(hy*6.2832f)); float lum=max(c.x,l); float e=sstep(P.thr-.03f,P.thr+.03f,lum+(dotp-.5f)*.34f);
      f3 A=P.mode==1?V(.055f,.045f,.043f):(P.mode==2?V(.055f,.045f,.043f):V(.93f,.36f,.20f)),B=P.mode==1?V(.93f,.36f,.20f):V(.945f,.925f,.88f); c=mix3(A,B,e); }
    c=c+(P.lift*(1-l)+g*P.grain*(.35f+.9f*sqrt(sat(l))*(1-.5f*l)));
    c=mix3(c,V(1-c.x,1-c.y,1-c.z),P.inv); c=mix3(c,V(P.fr,P.fg,P.fb),P.flash*P.flash);
    int q=(y*w+x)*3; out[q]=(unsigned int8)(sat(c.x)*255+.5f); out[q+1]=(unsigned int8)(sat(c.y)*255+.5f); out[q+2]=(unsigned int8)(sat(c.z)*255+.5f);
  }
}
