// Частицы: каждая рисуется отрезком своего пути за время затвора, вне фокуса превращается в диск боке.
#include <cmath>
#include <cstdint>
static inline uint32_t H(uint32_t x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x;}
static inline float U(uint32_t&s){s=H(s+0x9e3779b9u);return (s>>8)*(1.f/16777216.f);}
static bool proj(const float*a,const float*b,const float*c0,const float*c1,float t,int w,int h,float&X,float&Y,float&f){
  float C[15],d[3]; for(int j=0;j<15;j++)C[j]=c0[j]+(c1[j]-c0[j])*t; for(int j=0;j<3;j++)d[j]=a[j]+(b[j]-a[j])*t-C[j]; float z=d[0]*C[9]+d[1]*C[10]+d[2]*C[11]; if(z<.06f)return false; f=C[12]/z*h*.5f;
  X=(d[0]*C[3]+d[1]*C[4]+d[2]*C[5])*f; Y=(d[0]*C[6]+d[1]*C[7]+d[2]*C[8])*f; return true; }
extern "C" void splat(float*hdr,float*zb,int w,int h,const float*a,const float*b,const float*col,const float*size,int n,const float*c0,const float*c1,int sub0,int seed){
  for(int i=0;i<n;i++){ int sub=sub0; if(sub0>1){ // точек на след столько, чтобы он был сплошным
      float X0,Y0,X1,Y1,f0=0,f1=0; bool u=proj(a+i*3,b+i*3,c0,c1,0,w,h,X0,Y0,f0),v=proj(a+i*3,b+i*3,c0,c1,1,w,h,X1,Y1,f1); if(!u&&!v)continue; if(u&&v){ float L=std::hypot(X1-X0,Y1-Y0),r=std::fmax(size[i]*std::fmax(f0,f1),.8f); sub=(int)std::fmin(160.f,std::fmax(4.f,L/(r*.45f))); } else sub=60; }
    uint32_t s=H(i*2654435761u)^H(seed);
    for(int k=0;k<sub;k++){ float t=(k+U(s))/sub; float C[17]; for(int j=0;j<17;j++)C[j]=c0[j]+(c1[j]-c0[j])*t;
      float d[3]; for(int j=0;j<3;j++)d[j]=a[i*3+j]+(b[i*3+j]-a[i*3+j])*t-C[j];
      float z=d[0]*C[9]+d[1]*C[10]+d[2]*C[11]; if(z<.06f)continue; float f=C[12]/z*h*.5f;
      float X=(d[0]*C[3]+d[1]*C[4]+d[2]*C[5])*f-C[13]*h*.5f+w*.5f, Y=-((d[0]*C[6]+d[1]*C[7]+d[2]*C[8])*f-C[14]*h*.5f)+h*.5f;
      float coc=C[15]*std::fabs(z-C[16])/C[16]*f; float r=std::sqrt(size[i]*size[i]*f*f+coc*coc); float full=r; if(r>h*.05f)r=h*.05f; // искра у самого объектива не должна засветить кадр
      if(X<-r||Y<-r||X>w+r||Y>h+r)continue;
      float e=size[i]*f; e=e*e/sub; // энергия по площади
      if(r<1.0f){ // мельче пикселя: билинейно
        int x=(int)std::floor(X-.5f),y=(int)std::floor(Y-.5f); if(x<0||y<0||x>=w-1||y>=h-1)continue; if(zb&&zb[y*w+x]<z-.02f)continue; float fx=X-.5f-x,fy=Y-.5f-y; float W[4]={(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy}; int q[4]={y*w+x,y*w+x+1,(y+1)*w+x,(y+1)*w+x+1};
        for(int j=0;j<4;j++)for(int c=0;c<3;c++)hdr[q[j]*3+c]+=col[i*3+c]*e*W[j]*3.14f; continue; }
      
      float g=e/(full*full); if(full>h*.05f)g*=h*.05f/full; int x0=std::fmax(0,X-r-1),x1=std::fmin(w-1,X+r+1),y0=std::fmax(0,Y-r-1),y1=std::fmin(h-1,Y+r+1);
      for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){ float dx=x+.5f-X,dy=y+.5f-Y; float D=std::sqrt(dx*dx+dy*dy); float m=r+.5f-D; if(m<=0)continue; if(m>1)m=1; if(zb&&zb[y*w+x]<z-.02f)continue; float rim=coc>4?.75f+.5f*(D/r)*(D/r):1.f;
        for(int c=0;c<3;c++)hdr[(y*w+x)*3+c]+=col[i*3+c]*g*m*rim; }
    } }
}
