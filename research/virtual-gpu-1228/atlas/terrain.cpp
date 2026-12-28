#include <bits/stdc++.h>
using namespace std;
using U=unsigned char;
extern "C" size_t WebPEncodeRGB(const U*,int,int,int,float,U**);
float h(int x,int y){unsigned a=x*36912321u+y*4375219u;a^=a>>16;a*=0x7feb352du;a^=a>>15;a*=0x846ca68bu;a^=a>>16;return a*2.3283064e-10f;}
float sat(float x){return max(0.f,min(1.f,x));}
float n(float x,float y){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return ((1-a)*h(i,j)+a*h(i+1,j))*(1-b)+((1-a)*h(i,j+1)+a*h(i+1,j+1))*b-.5f;}
float river(float z){return 60+125*sin(z/450)+30*sin(z/110)+670*sin(z/2290);}
float elev(float x,float y){
 float d=abs(x-river(y)),a=x*.00068f,b=y*.00068f;
 a+=n(a,b)*.42f;b+=n(b+.7f,a)*.31f;float e=0;
 for(float f=1;f<95;f*=2.15f)e+=(.5f-abs(n(a*f,b*f)))/f;
 return sat((d-100)/1200)*(e*1.38f-.31f)+.06f*n(x/412,y/465);
}
int main(){int N=1640;
 for(int width:{14800,2250,380,82}){
 vector<U> rgb(3*N*N);
 #pragma omp parallel for num_threads(4)
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 float step=float(width)/N,x=(i-N*.5)*step,y=(j-N*.5)*step,d=x-river(y);
 float e=elev(x,y),q=n(x/176,y/170),l=n(x/36,y/28),v=n(x/5,y/4),m=n(x/.55,y/.65),f=n(x/.11,y/.1),grain=h(i,j)-.5;
 float slope=(elev(x-8,y-6)-elev(x+8,y+6))*14;
 float woods=sat((q+.24*l+.24*v+.003*min(abs(d),220.f)-.29)*6)*sat((hypot(x,y)-30)/50);
 float light=clamp(1.f+slope,.36f,1.64f)+.28*q+.2*l+.11*v+.13*m+.12*f+.10*grain;
 float r=178-woods*117,g=154-woods*65,b=80-woods*23;
 auto mix=[&](float a,float R,float G,float B){a=sat(a);r+=(R-r)*a;g+=(G-g)*a;b+=(B-b)*a;};
 mix(e*1.54,83,112,99);mix((e-.44)*4,142,135,111);mix((e-.62)*8,234,225,197);
 if(e>.12&&fmod(e+.02f,.048f)<.0025f)light*=.82;
 float bank=abs(d)-14-3*q-1.5*l-.7*v;
 mix(1-bank*.43,216,191,131);
 if(bank<0){mix(1,30,100,112);mix(.85+bank*.16,96,162,150);light=1+.23*n(x*.66,y*2)+.1*grain+.25*l;}
 float road=min(abs(abs(d)-29.f)-2.9f,abs(y+12.f)-2.3f);
 if(bank>0&&x>-168&&x<175)mix((.25f-road+.23f*m)*2.8f,217,184,126);
 if(abs(d)<14&&abs(y+12)<2.45)mix(1,97,57,33);
 float fog=sat(hypot(x,y)/9320)*.47;
 int k=(i+j*N)*3;for(float c:{r,g,b})rgb[k++]=clamp(c*light*(1-fog)+184*fog,0.f,255.f);
 }
 U *out;size_t size=WebPEncodeRGB(rgb.data(),N,N,N*3,89,&out);ofstream(to_string(width)+".webp",ios::binary).write((char*)out,size);
 }}
