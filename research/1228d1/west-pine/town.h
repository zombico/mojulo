#include "core.h"
#include "stock.h"
#include "square.h"
namespace evening {V sample(V);}
#include "craft.h"
struct Texture{int w,h;vector<uint> pix;};
Texture tex[150];
struct Lamp{V pos;float w;};
vector<Lamp> windows,fixtures;
float srgb[256];
V rgb(uint a){return V(srgb[a&255],srgb[a>>8&255],srgb[a>>16&255]);}
void city(int phase){craft::setup(phase);
 device=rtcNewDevice("threads=7");rtcSetDeviceErrorFunction(device,fatal,nullptr);world=rtcNewScene(device);
 ifstream f(phase==19?"compact.dat":"budget.dat",ios::binary);for(int i=0;i<256;i++)srgb[i]=powf(i/255.f,2.05f);
 for(int i=0;i<139;i++){
 auto&m=original[i];auto&t=tex[i];int n,j;
 f.read((char*)&n,4);f.read((char*)&j,4);f.read((char*)&t.w,4);f.read((char*)&t.h,4);
 m.v.resize(n);m.ix.resize(j);t.pix.resize(t.w*t.h);
 f.read((char*)m.v.data(),28*n);f.read((char*)m.ix.data(),12*j);f.read((char*)t.pix.data(),4*t.w*t.h);assert(f);
 if(i==125||i==93){int stride=i==125?4:20;
 for(int a=0;a<n;a+=stride){V c;for(int k=0;k<stride;k++)c+=m.v[a+k].p;c=c/stride;
 if(i==125)windows.push_back({c-V(0,.36,0),abs(m.v[a+1].p.x-m.v[a].p.x)});
 else fixtures.push_back({c-V(0,0,.18),1});}}
 craft::prune(m,i);if(i==120||i==115)continue;
 addTris(world,i,&m.v[0].p,28,n,m.ix.data(),m.ix.size());}
 housewares();square();craft::create();size_t old=0,extra=0;for(int j=0;j<139;j++)if(j!=115&&j!=120)old+=original[j].ix.size();for(auto &r:is)extra+=r.size();cerr<<"Submitted "<<phase<<" "<<old<<" + "<<extra<<" = "<<old+extra<<endl;rtcCommitScene(world);}
uint sampleAt(Hit&h){
 if(h.geom>=140)return 0;auto&m=original[h.geom];auto&t=tex[h.geom];auto tri=m.ix[h.prim];auto&a=m.v[tri.a];
 if(!t.w)return a.col;
 auto&b=m.v[tri.b];auto&c=m.v[tri.c];float x=a.s+(b.s-a.s)*h.u+(c.s-a.s)*h.v,y=a.t+(b.t-a.t)*h.u+(c.t-a.t)*h.v;
 int i=min(int(frac(x)*t.w),t.w-1),j=min(int(frac(y)*t.h),t.h-1);return t.pix[i+j*t.w];}
