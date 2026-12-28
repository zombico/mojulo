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
// Ridged relief and the baked direct light pass adapted from the Earth terrain survey.
// One metre per sample. z positive south. All surface positions include the same saddle.
float g(float x){ return expf(-x*x); }
float terrain(float x,float z){
 float a=x/365+17,b=z/350+4;
 float p=fbn(a,b),q=fbn(b-3,a+3),r=fbn(a*4,b*4),e=fbn(a*16,b*16,4);
 float X=x+76*q+21*r,Z=z+p*73+e*3;
 float d=hypotf(X*.91f,Z+72);
 float edge=hypotf(x*.96f,z*1.16f)+102*r+104*p+15*e;
 float m=sharp(X/320+16,Z/355);
 float rim=g((d-622)/172);
 float spine=sm((d-278)/92)*33+sm((d-485-69*q)/66)*53+sm((d-542-45*p)/46)*48;
 float mountains=spine+28+143*m+62*r+141*p+8*e+rim*(105+38*q);
 float field=1.2f+q*6+r*3+e*.66f+1.7f*g((z-120)*.0058);
 float ridge=29*g((z-114+q*21)/48)*(1.0f-.21f*g((x-18)/41)+.7f*sm((fabs(x)-56)/86));
 float scarp=sm((abs(x+34*sin(z*.017f)+r*32)-103+53*p)/64);
 float path=field+ridge+scarp*(21+58*m+33*q+4*e)+sm((abs(x+q*15)-105)/39)*14;
 float u=sm((hypotf(X*1.12,(Z+12)*.64)-168)/255);
 float gap=.84f-.50f*g((x+140+Z*.025f)/265)*sm((-z-300)/180);
 float y=(1-u)*path+u*mountains*gap;
 for(float i=0;i<26;i++){
 float cx=h(i,169)*2510-1255,cz=h(i,191)*2210-1105,sz=35+110*h(i,557);
 if(abs(cx)<240&&abs(cz)<490)continue;
 float dd=hypotf(x-cx+q*5,z-cz+p*9)/sz;
 if(dd<1.5f)y+=sz*(.21f*g((dd-1)/.16f)-.53f*sm((1-dd)/.76f));
 }
 y-=sm((edge-805)/473)*(285+121*q)+sm((edge-1184)/165)*(535+94*r);
 y-=sm((edge-1352)/180)*570;
 return max(-935.f,y+.29f*fbn(x*.19f,z*.19f,3));
}
float bed[NN],sh[NN]; RGB image[NN],ore[NN],slopeMap[NN];
float at(int x,int z){return bed[clamp(z,0,N-1)*N+clamp(x,0,N-1)];}
void dump(string f,void* p,int len){auto s=fopen(f.c_str(),"wb");fwrite(p,1,len,s);fclose(s);}
int main(){
#pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++)bed[j*N+i]=terrain(i-N/2,j-N/2);
 // sun from the west and a little north
#pragma omp parallel for
 for(int k=-N;k<N;k++){
  float y=-2000;
  for(int i=0;i<N;i++){
   int j=k+int(i*.33f);if(j<0||j>=N)continue;
   int l=j*N+i;y-=1.03f;sh[l]=sm((y-bed[l])*.28f);y=max(y,bed[l]);
  }
 }
#pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 int l=j*N+i;float x=i-N/2,z=j-N/2,a=bed[l],p=fbn(x/120,z/120),q=fbn(x/28,z/28),r=fbn(x/7,z/7),s=h(i,j)-.5f;
 float dx=.5f*(at(i+1,j)-at(i-1,j)),dz=.5f*(at(i,j+1)-at(i,j-1));
 float slope=hypotf(dx,dz),diff=sat((dx+1.03f+.33f*dz+.13f*r+.21f*s)/sqrtf(2.170f*(1+slope*slope)));
 float oc=0;
 for(int w:{3,11,39,96}) oc+=sat((at(i+w,j)+at(i-w,j)+at(i,j+w)+at(i,j-w)-4*a)*.56f/w)*.21f;
 float mineral=.56f+.52f*p+.21f*q+.14f*r+.15f*sin(a*.41f+.63f*q)+.08f*sin(a*2.81f+r);
 C c=mix({86,67,69},{211,146,91},mineral);
 c=mix(c,{187,139,109},sat(.96f-slope*1.7f+.38f*p+.19f*r));
 c=mix(c,{67,64,68},sm((slope-.36f+q*.51f+p*.6f)*1.33f)*.83f);
 c=mix(c,{225,202,170},sat((a-276)*.01f+.40f*q)*.77);
 float sun=diff*(1-sh[l]);
 float grain=.22*s+.18*r+.14*q+.11*p;
 // Unsunned reflectance and a world-space detail normal, independent
 // of any particular shadow. B carries local shelter in the second map.
 float inv=1.f/sqrtf(1.f+dx*dx+dz*dz);
 ore[l]=asRGB(c*(1.f+grain*.88f));
 slopeMap[l]=asRGB({128-126*dx*inv,128-126*dz*inv,255*sat(oc)});
 float amb=.45f-.16f*oc;
 c={c.r*(amb*.79f+sun*1.13f+grain),c.g*(amb*.94f+.99f*sun+grain),c.b*(amb*1.31f+.78f*sun+grain)+8};
 image[l]=asRGB(c*(1-.44f*oc));
 }
 dump("land.raw",image,sizeof image);
 dump("ore.raw",ore,sizeof ore);dump("slope.raw",slopeMap,sizeof slopeMap);
 vector<int16_t> mesh;for(int j=0;j<=N;j+=8)for(int i=0;i<=N;i+=8)mesh.push_back(roundf(at(i,j)*32));
 dump("data/height.bin",mesh.data(),mesh.size()*2);
 // repeating regolith map and planetary surface
 for(int j=0;j<1024;j++)for(int i=0;i<1024;i++){
 float a=i*.017f,b=j*.017f;
 float v=132+20*fbn(a,b)+21*fbn(a*5,b*5)+41*fbn(a*19,b*19)+57*(h(i,j)-.5f);
 for(int u:{9,23,56}){
 float d=i*(u/1024.f),e=j*(u/1024.f);
 for(int k=int(d)-1;k<=int(d)+1;k++)for(int l=int(e)-1;l<=int(e)+1;l++){
 float x=d-k-h((k+u)%u,(l+u)%u),z=e-l-h((l+u)%u,(k+u)%u);
 float t=h((k+u)%u+41,(l+u)%u);float sz=.012f+.108f*t;
 float o=hypotf(x,z)/sz;if(o<1)v+=12-(x+.3*z)/sz*85;else if(hypotf(x-.82f*sz,z-.21f*sz)<sz)v-=67;
 }}
 image[j*1024+i]=asRGB({v,v,v});}
 dump("stone.raw",image,1024*1024*3);
#pragma omp parallel for
 for(int j=0;j<1024;j++)for(int i=0;i<2048;i++){
 float x=i*.008f,y=j*.008f,p=fbn(x,y),q=fbn(x*3,y*4),r=fbn(x*6,y*21);
 float dark=sm((fbn(x*.73f+r*.2f,y*1.19f+p*.63f)+.085f+.23f*q)*4);
 C c=mix({207,118,70},{98,65,61},dark*.91f);
 c=mix(c,{237,168,102},sat(fbn(x*2,y*7)+.24f));
 float ice=sm((abs(y-4.096f)-3.1f+.4f*p+.17f*r)*4);
 c=mix(c,{241,226,213},ice);
 c=mix(c,{228,204,187},sat(fbn(x*.88f+q*.16f,y*7+p*1.9f)-.13f)*.55f);
 c=c*(.98f+.22f*p+.12f*q+.057f*r+.05f*(h(i,j)-.5f));
 image[j*2048+i]=asRGB(c);}
 dump("mars.raw",image,2048*1024*3);
}
