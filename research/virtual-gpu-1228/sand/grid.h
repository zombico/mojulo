#include <bits/stdc++.h>
#include <omp.h>
using namespace std;
extern "C" {
size_t WebPEncodeRGB(const unsigned char*,int,int,int,float,unsigned char**);
void WebPFree(void*);
}
using U=unsigned char;
int N=756; const int W=640,H=480;
float dist[]={20,5,1,.2,.02};
struct V {float r,g,b;
 V operator*(float a)const{return {r*a,g*a,b*a};}
 V operator+(V a)const{return {r+a.r,g+a.g,b+a.b};}
};
inline float sat(float a){return min(1.f,max(0.f,a));}
inline float sq(float a){return a*a;}
inline float smooth(float a,float b,float t){float x=sat((t-a)/(b-a));return x*x*(3-2*x);}
inline V mix(V a,V b,float k){return a*(1-k)+b*k;}
inline unsigned hash2(int x,int y,unsigned s=17){
 unsigned h=unsigned(x)*0x8da6b343u+unsigned(y)*0xd8163841u+s*0xcb1ab31f;
 h=(h^(h>>16))*0x7feb352d;h=(h^(h>>15))*0x846ca68b;return h^(h>>16);}
inline float rnd(int i,int j,int k=17){return (hash2(i,j,k)>>8)*(1.f/16777216);}
float noise(float x,float y,float span,int seed=17){
 x=x/span+.241f;y=y/span-.361f;int i=floorf(x),j=floorf(y);
 float u=smooth(0,1,x-i),v=smooth(0,1,y-j);
 return (rnd(i,j,seed)*(1-u)+rnd(i+1,j,seed)*u)*(1-v)+(rnd(i,j+1,seed)*(1-u)+rnd(i+1,j+1,seed)*u)*v;
}
float fb(float x,float z,float wavelength,int seed,int levels,float decay=.54){
 float a=1,f=0;
 for(int k=0;k<levels;k++){
 f+=(noise(x,z,wavelength,seed+k)-.5f)*a;float q=.8*x+.6*z;z=.8*z-.6*x;x=q;wavelength*=.492;a*=decay;
 }return f;
}
struct Dot{float h;V c;};
struct Surface{vector<Dot> p;Surface():p(N*N){}};
float D,ds;
inline float world(int i){return (i-N/2)*ds;}
struct RGB{U r,g,b;};
inline RGB rgb(V a){return {(U)clamp(a.r,0.f,255.f),(U)clamp(a.g,0.f,255.f),(U)clamp(a.b,0.f,255.f)};}
void render(RGB* out,int stride,const Surface& a,const Surface& b,float t,float cam){
 // Front-facing terrain strips, projected front to back. Fixed grid in each distance band.
 float prev[W];V col[W];int top[W];
 float elevation=1.011+.07*sinf(cam*4.2f),sn=sin(elevation),cs=cos(elevation);
 const float focal=W/0.85f;
 float across=.037*sinf(5.8f*cam)*D;
 for(int x=0;x<W;x++){prev[x]=H+30;top[x]=H;col[x]={};}
 for(int j=0;j<N;j++){
 float z=world(j),Z=D+cs*z;
 float X0=across-Z*(W*.5f)/focal;
 for(int x=0;x<W;x++){
 float index=(X0+x*Z/focal)/ds+N/2;
 int ix=clamp(int(index),0,N-2),k=j*N+ix;float u=sat(index-ix);
 Dot p=a.p[k],q=a.p[k+1],s=b.p[k],r=b.p[k+1];
 float h=(p.h*(1-u)+q.h*u)*(1-t)+(s.h*(1-u)+r.h*u)*t;
 V c=mix(mix(p.c,q.c,u),mix(s.c,r.c,u),t);
 if(D<.05f)h+=.0022f;float y=H*.5f-focal*(z*sn+h*cs)/max(.25f*D,Z-h*sn);
 float y0=prev[x];
 if(y<top[x]&&top[x]>0){
 while(top[x]>0&&top[x]-1>=y){ int l=--top[x];
 out[l*stride+x]=rgb(mix(col[x],c,(l-y0)/(y-y0)));
 }}
 prev[x]=y;col[x]=c;
 }
 }
 for(int i=0;i<W;i++)if(top[i]){cerr<<"unfilled "<<top[i]<<endl;abort();}
}
void save(string fn,RGB* buf,int width,int height,int stride){
 U* data;size_t size=WebPEncodeRGB((U*)buf,width,height,stride*3,87,&data);
 ofstream f(fn,ios::binary);f.write((char*)data,size);WebPFree(data);
}
