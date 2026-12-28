#include <bits/stdc++.h>
#include <omp.h>
using namespace std;
extern "C" {
size_t WebPEncodeRGB(const unsigned char*,int,int,int,float,unsigned char**);
void WebPFree(void*);
}
using U=unsigned char;
const int N=2688,W=960,H=540;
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
