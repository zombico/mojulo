#include <bits/stdc++.h>
using namespace std;
using U=unsigned char;
extern "C" size_t WebPEncodeRGB(const U*,int,int,int,float,U**);
float h(int x,int y){unsigned a=x*36912321u+y*4375219u;a^=a>>16;a*=0x7feb352du;a^=a>>15;a*=0x846ca68bu;a^=a>>16;return a*2.3283064e-10f;}
float sat(float x){return max(0.f,min(1.f,x));}
float n(float x,float y){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return ((1-a)*h(i,j)+a*h(i+1,j))*(1-b)+((1-a)*h(i,j+1)+a*h(i+1,j+1))*b-.5f;}
#include <omp.h>
const int N=3072,W=1280,H=720,NN=N*N;
struct C{
 float r,g,b;
 C operator*(float v) const{return {r*v,g*v,b*v};}
 C operator+(C q) const{return {r+q.r,g+q.g,b+q.b};}
};
struct RGB{U r,g,b;};
float sm(float x){x=sat(x);return x*x*(3-2*x);}
C mix(C a,C b,float t){t=sat(t);return a*(1-t)+b*t;}
U byte8(float x){return U(max(0.f,min(255.f,x+.5f)));}
C asC(RGB a){return C{float(a.r),float(a.g),float(a.b)};}
RGB asRGB(C a){return {byte8(a.r),byte8(a.g),byte8(a.b)};}
float fbn(float x,float y,int oct=5){
 float t=0,w=1;
 for(int i=0;i<oct;i++){
 t+=n(x,y)*w;float u=x*1.72f-y*1.137f;y=x*1.137f+y*1.72f;x=u;w*=.495f;}return t;
}
float sharp(float x,float y){
 float a=0,w=.74;
 for(int i=0;i<7;i++){
 float q=1-abs(n(x,y))*2;
 a+=w*q*q;float u=x*1.71f-y*1.07f;y=x*1.07f+y*1.71f;x=u;w*=.509f;
 }return a;
}
float sq(float a){return a*a;}
// Close-range fault field adapted from Earth 03. No terrestrial vegetation or water.
const int T=1024;
struct Field{float grit,grain,ridge,fault;};
Field tile[T*T];

// Earth 04 rock relief adapted to the central 256 by 544 metres. The surrounding
// surface is piecewise linear. Keep the boundary exact, including mid-edge points.
Field sample(float u,float v){
 int a=floorf(u),b=floorf(v);float x=u-a,y=v-b;
 auto get=[](int i,int j)->Field&{return tile[(j&1023)*T+(i&1023)];};
 auto &p=get(a,b),&q=get(a+1,b),&r=get(a,b+1),&s=get(a+1,b+1);
 auto lerp=[&](float Field::*m){return ((p.*m)*(1-x)+(q.*m)*x)*(1-y)+((r.*m)*(1-x)+(s.*m)*x)*y;};
 return {lerp(&Field::grit),lerp(&Field::grain),lerp(&Field::ridge),lerp(&Field::fault)};
}
float relief(float x,float z,float a){
 const int k=5;
 Field f=sample(x*7+z*5,a*10-z*2);
 float b=(a+f.grit*.45f)*(k==5?1.4f:2.2f)+x*.12f+z*.23f;
 float layer=b-floorf(b);
 return .55f*f.grit-.44f*f.fault+.25f*(sm(layer*6)-layer)+.12f*f.grain;}

void corridor(){
 vector<int16_t> g(385*385);
 ifstream in("data/height.bin",ios::binary);in.read((char*)g.data(),g.size()*2);assert(in);
 ofstream out("data/relief.bin",ios::binary);
 for(int z=-224;z<=320;z++)for(int x=-128;x<=128;x++){
   int i=x+1536,j=z+1536,k=i/8+j/8*385;
   float u=(i%8)/8.f,v=(j%8)/8.f;
   float a=(u+v<=1?g[k]*(1-u-v)+g[k+1]*u+g[k+385]*v:g[k+386]*(u+v-1)+g[k+1]*(1-v)+g[k+385]*(1-u))/32.f;
   float fade=sm(min({128-abs(x),z+224,320-z})/16.f);
   float y=a+.68f*fade*relief(x,z,a);
   assert(abs(y)<127.999f);
   int16_t fixed=roundf(y*256.f);
   out.write((char*)&fixed,2);
 }
 assert(out);
}
int main(){
 #pragma omp parallel for
 for(int j=0;j<T;j++)for(int i=0;i<T;i++){
 float x=i/52.f,z=j/55.f;
 float g=fbn(x*1.6,z*1.6,5),s=h(i,j)-.5f;
 float a=x+.42*g,b=z+.47*fbn(z,x,4),d=10,e=10;
 for(int yy=int(b)-2;yy<=int(b)+2;yy++)for(int xx=int(a)-2;xx<=int(a)+2;xx++){
 float f=sq(a-xx-h(xx,yy))+sq(b-yy-h(yy,xx+37));e=min(e,max(d,f));d=min(d,f);}
 float edge=sqrtf(e)-sqrtf(d);
 tile[j*T+i]={g,.44f*s+.72f*n(i*.17f,j*.19f),sm(.5f+.5f*sinf(z*18+x*4+5*g)),sat(1-edge*14)};
 }
 for(int offset:{1,T})for(int i=0;i<T;i++)for(int d=0;d<72;d++){
 auto &p=tile[i*(T/offset)+d*offset],&q=tile[i*(T/offset)+(T-1-d)*offset];
 for(auto m:{&Field::grit,&Field::grain,&Field::ridge,&Field::fault}){
 float a=((q.*m)-(p.*m))*.5f*sm(1-d/72.f);p.*m+=a;q.*m-=a;}
 }
 corridor();
 for(auto &f:tile) {
   unsigned char triplet[3]={byte8(127+f.grain*152),byte8(255*f.fault),byte8(255*f.ridge)};
   fwrite(triplet,3,1,stdout);
 }
}
