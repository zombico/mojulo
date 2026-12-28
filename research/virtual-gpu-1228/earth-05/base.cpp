float push=0,clockT=0;bool richer=false;
#include <bits/stdc++.h>
using namespace std;
using U=unsigned char;
extern "C" size_t WebPEncodeRGB(const U*,int,int,int,float,U**);
float h(int x,int y){unsigned a=x*36912321u+y*4375219u;a^=a>>16;a*=0x7feb352du;a^=a>>15;a*=0x846ca68bu;a^=a>>16;return a*2.3283064e-10f;}
float sat(float x){return max(0.f,min(1.f,x));}
float n(float x,float y){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return ((1-a)*h(i,j)+a*h(i+1,j))*(1-b)+((1-a)*h(i,j+1)+a*h(i+1,j+1))*b-.5f;}
#include <omp.h>
const int N=2304,W=1280,H=720,NN=N*N;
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
struct Point{float y;RGB col;U wet;};
vector<float> bed(NN),can(NN),shadow(NN);
vector<Point> surf(NN);
RGB img[W*H],other[W*H];
float cut(float x,float z,float cx,float cz,float rx,float rz){return sqrtf(sq((x-cx)/rx)+sq((z-cz)/rz));}
float form(int k,float x,float z){
 float a=x/390+8.41,b=z/390+1.68;
 float p=fbn(a,b),q=fbn(a+23,b-7),r=fbn(a*4,b*4),e=fbn(a*16,b*16,4);
 float X=x+p*117+r*13,Z=z+q*127+e*2;
 if(k==0){
 float valley=abs(x-124*sinf(z*.006f+.8f)-58*sinf(z*.013f)-47*p);
 float m=sharp(X/310+19,Z/354);
 return -30+sm((valley-33)/280)*(85+155*m+110*q)+.24*min(valley,193.f)+9*r+2*e;
 }
 if(k==1){
 float m=sharp(X/340,Z/410);
 float d=abs(x-158*sinf(z*.0061f)-32*sinf(z*.016)-22*p);
 float l=d+117*q+43*r+6*e;
 float t=sm((d-21)/108);
 return -10+min(d*.33f,48.f)+sm((l-67)/19)*32*t+sm((l-122)/24)*42*t+sm((l-192)/24)*36*t+48*t*m+11*r+3*e;
 }
 if(k==2){
 float u=.0054f*x+.0022f*z+.63f*fbn(x/325,z/427)+.07f*fbn(x/70,z/160);
 float d=u-floorf(u);float ridge=min(d/.73f,(1-d)/.27f);
 float fine=.009f*x-.0043f*z+.15f*n(a*3,b*3);
 float h=sin(fine*6.283f);
 return 19+62*p+49*powf(max(0.f,ridge),1.38f)+8*h+3*r+.35f*e+19;
 }
 if(k==3){
 float m=0;
 for(auto d:initializer_list<array<float,5>>{{-261,810,224,266,180},{243,1237,225,397,137},{92,708,78,87,58},{-150,1584,261,236,210},{440,594,125,132,72},{-547,1244,173,362,125},{590,1830,460,395,223}}){
 float t=cut(X,Z,d[0],d[1],d[2],d[3]);m=max(m,d[4]*max(0.f,1.09f-t));}
 return m+(15*r+26*p+3*e)*(1+min(2.f,m*.04f))-16+6*sin(z*.012+x*.006);
 }
 if(k==4){
 float t=abs(x+130*sinf(z*.006f)+70*sinf(z*.013f)+19*r+6*e);
 float u=abs(x-170*sinf(z*.007f+1.f)-150+19*r+7*e);
 float v=abs(x+244*sinf(z*.004f)-28*r+6*e);
 float m=min({t/41,u/19,v/13});
 return -4+min(m,2.7f)*4+sm((m-1)*.85f)*(18+18*p+6*q+3*r)+2*r+.7*e+sm((abs(x)-370)/550)*(157+150*p);
 }
 float t=cut(x+24*q+6*r,z+13*p,69,970,1,1);
 float th=atan2(z-970,x-69),flute=fbn(th*18,t*.0045f)*19+sharp(X*.017f,Z*.017f)*12;
 float summit=316-.47f*t+flute*sm(t/125)+34*q+5*e;
 summit-=sm((149-t)/98)*169;
 return max(summit,24+74*p+23*r+4*e+28*sharp(X*.005f,Z*.005f));
}
float baseWater(int k){return k==2?-200:k==5?191:0;}
bool flooded(int k,float x,float z,float a,float water){return a<=water&&(k!=5||cut(x,z,69,970,1,1)<150);}
float fillLevel(int k,bool alt){return baseWater(k)+(alt?(k==1?29:k==3?7:k==5?-24:0):0);}
#include "detail.h"
void build(int k){seeds.clear();
 #pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++)bed[j*N+i]=form(k,i-N/2,j);
 fill(can.begin(),can.end(),0);
 if(k==2||k==5)return;
 for(int l=0;l<NN/3;l++){
 int i=int(h(l,98)*(N-12))+6,j=int(h(l,99)*(N-12))+6,y=j*N+i;
 float a=bed[y],u=h(l,81),p=n(i/80.f,j/80.f);
 if(a<2||a>(k==0?92:175)||u>(k==0?.36:k==1?.018:k==3?.66:.92)+p*(k==1?.02:.49))continue;
 float r=k==1?1.1f:k==0?1.4f+h(l,90):1.5f+2.4f*h(l,90),ht=(k==0?3.2f:k==1?.9f:2.f)*r;
 seeds.push_back({i,j,r,ht,h(l,91)});for(int b=-int(r);b<=int(r);b++)for(int a=-int(r);a<=int(r);a++){
 float d=(a*a+b*b)/(r*r);if(d>=1)continue;
 float val=ht*(k==0?1-sqrtf(d):sqrtf(1-d));
 auto &v=can[y+b*N+a];v=max(v,val);}
 }
}
long wetCount,greenCount;
__attribute__((noipa)) void shade(int k,bool alt){
 float water=fillLevel(k,alt);
 bool reverse=(k==0||k==2)&&alt,clear=alt&&k==4;
 long wet=0,forest=0;
 #pragma omp parallel for reduction(+:wet,forest)
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 int l=j*N+i;float a=bed[l],t=clear?0:can[l];bool b=flooded(k,i-N/2,j,a,water);
 surf[l].wet=b;surf[l].y=b?water:a+t;wet+=b;forest+=!b&&t>0;
 }
 wetCount=wet;greenCount=forest;
 float angle=k==2?.32f:k==1?.57f:.77f;
 #pragma omp parallel for
 for(int j=0;j<N;j++){
 float y=-999;
 for(int u=0;u<N;u++){
 int i=reverse?N-1-u:u,l=j*N+i;
 y-=angle;float a=surf[l].y;shadow[l]=sm((y-a)*.63f);y=max(y,a);
 }}
 #pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 int l=j*N+i;float x=i-N/2,z=j,a=bed[l],t=clear?0:can[l];
 auto Ht=[&](int m){return surf[max(0,min(NN-1,m))].y;};
 float dx=.5*(Ht(l+1)-Ht(l-1)),dz=.5*(Ht(l+N)-Ht(l-N));
 float slope=sqrtf(dx*dx+dz*dz),diff=sat((angle+(reverse?-dx:dx))/sqrtf((1+angle*angle)*(1+slope*slope)));
 float p=n(i/133.f,z/133),q=n(i/25.f,z/25),r=n(i/7.f,z/7),s=h(i,j)-.5f;
 float sh=shadow[l];
 C col;
 if(surf[l].wet){
 float depth=water-a,noise=n(i*.19f,z*.85f);
 C deep[]={{18,65,77},{30,92,87},{50,70,82},{9,63,101},{42,80,61},{32,108,116}};
 C edge[]={{76,140,150},{99,145,124},{100,155,121},{42,217,193},{126,151,95},{137,195,165}};
 col=mix(deep[k],edge[k],expf(-depth/(k==3?14.f:k==4?1.7f:6.f)));
 if(k==3)col=mix(col,{221,250,234},sat((2.5f-depth+2*r)*.56f));
 col=col*(1+.13f*noise+.08f*q+.14f*p-.43f*sh);
 }else{
 if(k==0){
 col=mix({65,82,56},{98,91,81},sm((a-47)/60+slope*.55f));
 col=mix(col,{221,232,246},sm((a-117)/55+.54*p+.6*r-.64*slope));
 if(t>0)col={39,66,54};
 }else if(k==1){
 col=mix({139,54,33},{223,136,73},sat(.58f+.23f*sinf(a*.52f)+.13f*sin(a*2.43f)+.22f*sinf(a*.19f)+.47f*q));
 col=mix(col,{222,158,97},sat(.84f-slope*.86f));
 if(t>0)col={91,84,48};
 }else if(k==2){
 col=mix({187,89,34},{255,199,122},sat(.49f+.59f*p+.09f*q+.17f*cosf(a*.095f)));
 }else if(k==3||k==4){
 col=mix({91,124,51},{154,161,76},.6+q);
 col=mix(col,{218,188,121},sat(1.4f-a*.29f));
 if(k==3)col=mix(col,{85,72,59},sat(slope-.45f));
 if(t>0)col=mix({27,73,45},{107,144,53},sat(.42f+.9f*q+.53f*p+.51f*r));
 }else{
 col=mix({49,47,48},{145,85,55},sat((a-100)/170+q*.63f+r*.4f));
 col=mix(col,{185,163,119},sat((a-224)/95+.7f*q));
 if(a<88)col=mix(col,{98,115,44},sat(.1f+p+.67f*q-.3f*slope));}
 float oc=sat(.5f*(Ht(l+4)+Ht(l-4)+Ht(l+4*N)+Ht(l-4*N)-4*Ht(l))*.18f);
 float sun=diff*(1-sh);
 float grain=(k==2?.042:.22)*s+(k==2?.032:.17)*r+.11*q;
 float amb=.45-.1*oc;
 col={col.r*(amb*.83f+sun*1.08f+grain),col.g*(amb+.91f*sun+grain),col.b*(amb*1.34f+.76f*sun+grain)};
 }
 surf[l].col=asRGB(col);
 }
}
#include "relief.h"
struct Slice {float depth,scale,blend;};
float rangeAt[6],hit=0;
int tx[]={752,563,701,803,840,760},ty[]={466,504,307,293,350,306};
__attribute__((noipa)) void render(int k,float t,RGB *dst,float q=0,bool near=false){
 float u=t*t*(3-2*t),cz=40+472*t,cx=-100+170*t,eye=351-167*u,hor=-210+324*u;
 if(k==0){eye+=176;hor-=143;cx-=122*t;}if(k==1){eye+=107;hor-=95;cx-=131*t;}if(k==5){eye+=354;hor-=276+162*u;}
 float focal=927,shift=0;
 if(q>0){
 float f=1.78f,travel=rangeAt[k]*(1-1.f/3)*q;
 float axis=(tx[k]-640.f)/927.f;
 cx+=travel*axis;cz+=travel;eye-=travel*(ty[k]-hor)/927.f;
 float m=1+(f-1)*q;
 shift=q*(tx[k]-640);
 hor=360.f+(hor-360)*m-(ty[k]-360)*q*m;
 focal*=m;
 }
 C mist=k==2?C{247,195,146}:k==1?C{244,196,163}:k==4?C{190,206,181}:C{195,209,217};
 if(push>0){float X[]={1020,825,630,894,800,850},Y[]={392,460,490,292,294,285};float m=1+push*3.1f;float pan=rangeAt[k]*.028f*push;cx+=pan;shift+=((X[k]-640)*push-pan*focal*3/rangeAt[k])*927/focal;hor=360+(hor-360-(Y[k]-360)*push)*m;focal*=m;}
 cam={cx,cz,eye,hor,focal,shift*focal/927.f};
 Slice lut[12000];int count=0;
 for(float d=12;d<=1785;d+=max(.49f,d*.00120f)/(1+q*1.15f+push*2))lut[count++]={d,focal/d,1-expf(-sq(d*.00071f))};
 #pragma omp parallel for schedule(static)
 for(int i=0;i<W;i++){
 float ray=(i-W*.5f)/focal+shift/927.f;int bottom=H;C prev={};float last=H,prevD=12;
 for(int l=0;l<count&&bottom>0;l++){
 auto v=lut[l];float d=v.depth,x=cx+ray*d+N*.5f,z=cz+d;
 int a=x,b=z;
 if(a<1||a>=N-1||b>=N-1)break;
 auto *p=surf.data()+b*N+a;float f=x-a,g=z-b;
 if(p->y<(hor-bottom)/v.scale+eye-16)continue;
 float elev=(p->y*(1-f)+p[1].y*f)*(1-g)+(p[N].y*(1-f)+p[N+1].y*f)*g;
 if(near&&q>.03f&&(k==0||k==3||k==4)){
 float y0=ground(x,z);
 if(y0>=fillLevel(k,altNow)&&elev>y0)elev+=(y0-elev)*sm((v.scale-1.35f)/3.85f)*.98f*sm((q-.03f)/.72f);}
 if(richer){float a0=ground(x,z);if(a0<(hor-bottom)/v.scale+eye-2&&fillLevel(k,altNow)<(hor-bottom)/v.scale+eye-2)continue;float water=fillLevel(k,altNow);float over=relief(k,x,z,a0);elev=(k==5&&cut(x-N*.5f,z,69,970,1,1)>=150)?a0+over:max(a0+over,water);}
 float y=hor+(eye-elev)*v.scale;
 if(y>=bottom){last=y;prevD=d;continue;}
 C col=mix(mix(asC(p->col),asC(p[1].col),f),mix(asC(p[N].col),asC(p[N+1].col),f),g);
 if(p->wet){
 float glint=sq(max(0.f,1-abs(ray+.34f)*4));
 float tw=glint*(.18f+.52f*h(a,b+15))*(d/1050.f);
 col=mix(col,{252,227,184},tw);
 }
 col=mix(col,mist,v.blend);
 int high=max(0,int(y));
 if(q==0&&i==tx[k]&&high<=ty[k]&&bottom>ty[k])hit=d;
 for(int j=bottom-1;j>=high;j--){
 float f=(j-y)/max(1.f,last-y);
 if(near)depths[j*W+i]=d+(prevD-d)*sat((j+.5f-y)/max(.0001f,last-y));dst[j*W+i]=asRGB((last<bottom+2&&bottom<H)?mix(col,prev,f):col);}
 bottom=high;prev=col;last=y;prevD=d;
 }
 for(int j=bottom-1;j>=0;j--){
 if(near)depths[j*W+i]=0;float hh=(hor-j)/230.f;
 float cloud=fbn(i*.003f+8,(j-hor)*.012f,4);
 float ridge=fbn(i*.004f+42,3.2f,6);
 C sky=mix(mist,k==2?C{135,167,178}:C{77,145,188},hh);
 sky=mix(sky,{255,242,222},sm((cloud+.015f)*3.7f)*sat(hh*3));
 if(j>hor-57-ridge*68)sky=mix(mist,{108,125,142},sat(.21f+(hor-j)*.0012f));
 dst[j*W+i]=asRGB(sky);}
 }}
void still(const string &name,RGB *a){ofstream(name+".rgb",ios::binary).write((char*)a,sizeof img);}
void writeFrame(RGB *buf){if(fwrite(buf,1,sizeof img,stdout)!=sizeof img)exit(3);}
int changed(RGB *a,RGB *b){
 int n=0;for(int i=0;i<W*H;i++)n+=memcmp(a+i,b+i,3)!=0;return n;
}
