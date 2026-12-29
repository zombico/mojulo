#include<cmath>
#include<vector>
#include<map>
#include<cassert>
#include<cstdint>
#include<iostream>
#include<fstream>
#include<algorithm>
#include<tuple>
#include<string>
#include<cstdio>
#include<omp.h>
using namespace std;
using uint=unsigned;
using Ptr=void*;
struct V{
 float x=0,y=0,z=0;
 constexpr V(){}
 constexpr V(float a):x(a),y(a),z(a){}
 constexpr V(float a,float b,float c):x(a),y(b),z(c){}
 V operator+(V a)const{return {x+a.x,y+a.y,z+a.z};}
 V operator-(V a)const{return {x-a.x,y-a.y,z-a.z};}
 V operator*(V a)const{return {x*a.x,y*a.y,z*a.z};}
 V operator*(float a)const{return {x*a,y*a,z*a};}
 V operator/(float a)const{return *this*(1/a);}
 V operator-()const{return {-x,-y,-z};}
 V&operator+=(V a){*this=*this+a;return *this;}
};
V operator*(float f,V v){return v*f;}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float len(V a){return sqrtf(dot(a,a));}
V norm(V a){return a/max(len(a),1e-9f);}
V mix(V a,V b,float v){return a+(b-a)*v;}
float sat(float x){return min(1.f,max(0.f,x));}
float sq(float x){return x*x;}
float frac(float v){return v-floorf(v);}
float sm(float a,float b,float x){x=sat((x-a)/(b-a));return x*x*(3-2*x);}
uint hash1(uint x){x^=x>>16;x*=0x7feb352d;x^=x>>15;x*=0x846ca68b;return x^(x>>16);}
float R(int x,int y=0,int z=0){return (hash1(72961u*x+127457u*y+z*13919u)>>8)*(1.f/16777216);}
float noise(float x,float y){
 int i=floorf(x),j=floorf(y);float u=sm(0,1,x-i),v=sm(0,1,y-j);
 return (1-v)*((1-u)*R(i,j)+u*R(i+1,j))+v*((1-u)*R(i,j+1)+u*R(i+1,j+1));}
struct alignas(16) Ray{V org;float near;V dir;float time;float far;uint mask,id,flags;};
struct alignas(16) Hit{Ray ray;V ng;float u,v;uint prim,geom,inst,tail[10];};
extern "C"{
Ptr rtcNewDevice(const char*);void rtcSetDeviceErrorFunction(Ptr,void(*)(Ptr,int,const char*),Ptr);
Ptr rtcNewScene(Ptr);Ptr rtcNewGeometry(Ptr,int);void rtcSetSceneBuildQuality(Ptr,int);
void rtcSetSharedGeometryBuffer(Ptr,int,uint,int,const void*,size_t,size_t,size_t);
void rtcSetGeometryInstancedScene(Ptr,Ptr);void rtcSetGeometryTransform(Ptr,uint,int,const void*);
void rtcCommitGeometry(Ptr);void rtcCommitScene(Ptr);
void rtcAttachGeometryByID(Ptr,Ptr,uint);void rtcReleaseGeometry(Ptr);
void rtcIntersect1(Ptr,Hit*,const void*);void rtcOccluded1(Ptr,Ray*,const void*);
}
Ptr device,world;
void fatal(Ptr,int n,const char*s){cerr<<"Embree "<<n<<" "<<s<<endl;exit(3);}
struct Tri{uint a,b,c;};
struct Vertex{V p;uint n,col;float s,t;};
struct Xform {V p;float w;V q;float r;V scale;float last;
 V rotate(V a)const{return a+cross(q,cross(q,a)+a*r)*2.f;}
};
struct Mesh{vector<Vertex> v;vector<Tri> ix;};
Mesh original[318];
vector<Xform> xf;
vector<int> mid;
Ptr addTris(Ptr scene,int id,V*points,int stride,int n,Tri*ix,int nt){
 Ptr g=rtcNewGeometry(device,0);
 rtcSetSharedGeometryBuffer(g,1,0,0x9003,points,0,stride,n);
 rtcSetSharedGeometryBuffer(g,0,0,0x5003,ix,0,12,nt);
 rtcCommitGeometry(g);rtcAttachGeometryByID(scene,g,id);rtcReleaseGeometry(g);return scene;}
bool trace(V p,V d,Hit &h,float end=6500){
 h.ray={p,.0003f,d,0,end,~0u,0,0};h.geom=h.inst=~0u;rtcIntersect1(world,&h,nullptr);return h.geom!=~0u;}
bool blocked(V p,V d,float end=4000){
 Ray h={p,.001f,d,0,end,~0u,0,0};rtcOccluded1(world,&h,nullptr);return h.far<0;}
V normal(Hit &h){V n=norm(h.ng);if(h.inst<xf.size())n=norm(xf[h.inst].rotate(n));return dot(n,h.ray.dir)>0?-n:n;}
V originColor(Hit &h){
 auto &m=original[h.geom];uint c=m.v[m.ix[h.prim].a].col;return V(c&255,(c>>8)&255,(c>>16)&255)/255;
}
