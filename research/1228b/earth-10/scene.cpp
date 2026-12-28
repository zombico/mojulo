#include "palette.h"
struct RGB{U r,g,b;};
struct P{float x,y,d;};
V v(RGB c){return {float(c.r),float(c.g),float(c.b)};}
U ch(float x){return U(clamp(x+.5f,0.f,255.f));}
RGB rgb(V c){return {ch(c.r),ch(c.g),ch(c.b)};}
thread_local RGB screen[H*W],other[H*W],blur[H*W];
thread_local float depth[W*H],sc,clockT,frameTime,sn,cs,focus,cx,cz,eye,lightT,windT,bloom,regrow,gold,fall;
thread_local int view;
constexpr int quality=2;
#include "brush.h"
struct Ground{float h,s,d,r,b,p,e;};
constexpr int N1=769;
Ground dataA[2][N1*N1];
thread_local Ground*field;
thread_local float angle,dx0,dy0,sunT,farD;
thread_local int mode;
constexpr float f=658;
P proj(float x,float y,float h){
 float z=(x-cx)*dx0+(y-cz)*dy0,xp=-(x-cx)*dy0+(y-cz)*dx0;
 float d=z*cs-(h-eye)*sn;
 return {W*.5f+xp*f/max(.01f,d),H*.5f-((h-eye)*cs+z*sn)*f/max(.01f,d),d};}
inline Ground at(float x,float y){
 x=clamp(x+384,.01f,767.99f);y=clamp(y+384,.01f,767.99f);
 int i=int(x),j=int(y);x-=i;y-=j;
 Ground *a=field+j*N1+i,*b=a+N1; Ground g{};
 auto l=[&](float Ground::*m){return (a->*m*(1-x)+a[1].*m*x)*(1-y)+(b->*m*(1-x)+b[1].*m*x)*y;};
 g.h=l(&Ground::h);g.d=l(&Ground::d);g.r=l(&Ground::r);g.b=l(&Ground::b);g.p=l(&Ground::p);
 g.e=l(&Ground::e);return g;}
V haze(V c,float d){
 float a=1-expf(-max(0.f,d)*(view==0?.00125f:.0065f));
 return mix(c,{192,204,187},a);}
void setup(int n,int m,float t){
 view=n;mode=m;field=dataA[m];sunT=t;
 float bank=m?-205.6:.45;
 float dir=m?.82:.235;
 if(n==0){cx=-6-102*t;cz=-174+56*t;eye=366-70*t;angle=-.16+.08*t;sn=.905+.022*t;farD=690;}
 if(n==1){cx=-3.9+t*2.45;cz=-1+t*1.6;eye=at(cx,cz).h+1.62;angle=1.12-2.48*t;sn=.155;farD=315;}
 if(n==2){cx=bank-3.1+4*t*sin(dir);cz=-2+4*t*cos(dir);eye=at(cx,cz).h+1.58;angle=dir+.52-.25*t;sn=.203;farD=290;}
 if(n==3){cx=bank-.77+.82*t*sin(dir);cz=-.52+.82*t*cos(dir);eye=at(cx,cz).h+.42;angle=dir+.83-.26*t;sn=.46;farD=80;}
 cs=sqrtf(1-sn*sn);dx0=sinf(angle);dy0=cosf(angle);sc=f/(n==0?380:n==3?1.1:7);}
void sky(){
 for(int i=0;i<W;i++){
 float a=angle-atanf((i-W*.5f)/f);
 float hh=H*.5-f*sn/cs;
 float ridge=hh-17-35*fb(a,2,.56,303,5);
 for(int j=0;j<H;j++){
 float q=(j-hh)/f;
 float clouds=fb(a,q*3,.42,336,4);
 V c=mix({91,156,183},{245,225,179},smooth(-.34,0,q));
 c=mix(c,{255,247,211},.8*smooth(.018,.43,clouds));
 if(j>ridge)c=mix({116,145,142},{188,195,171},sat((j-ridge)/36));
 if(j>hh-3+13*fb(a,4,.24,77,4))c={123,145,118};
 screen[j*W+i]=rgb(c);depth[j*W+i]=10000;}}}
V shade(Ground g,float x,float y,float z){
 float span=view==0?2.f:view==3?.006f:.08f;
 float micro=fb(x,y,span*3,811,3);
 float sx=at(x+.64,y).h-at(x-.64,y).h,sy=at(x,y+.64).h-at(x,y-.64).h;
 float lum=.72+.45*sat((.83+.45*sx+.52*sy)/sqrtf(1+sx*sx+sy*sy))+.095*micro;
 if(g.e>g.h){
 float depth=g.e-g.h;
 float wave=fb(x+sunT*.94,y*3,view==0?5:view==3?.16:.57,808,3);
 V c=mix({106,163,143},{12,69,78},smooth(0,2.5,depth));
 c=mix(c,{162,195,189},sat(.19+.48*wave+.27*smooth(5,75,z))*(view==0?.3:1.));
 c=c+V{254,204,124}*(smooth(.31,.62,wave)*(view==0?.1:.43));
 return c;}
 float moss=sat(g.p*1.22f+.25f*fb(x,y,5.4,114,3));
 V c=mix({155,125,87},{67,107,43},moss);
 c=mix(c,{123,102,80},smooth(.26,1.35,hypotf(sx,sy)));
 c=mix(c,mix({106,83,63},{205,177,122},smooth(.15,3,g.d)+.12*micro),max(1-smooth(1.4,5.4,g.d),g.b*.75f));
 float shadow=.67+.33*smooth(-.44,.11,fb(x,y,11,53,3));return c*(lum+.19*micro+.082*fb(x,y,1,833,3))*shadow;}
void terrain(){
 for(int i=0;i<W;i++){
 float px=(i-W*.5f)/f;
 int bottom=H;float prev=0;
 for(float z=view==0?-85:.025;z<farD;z+=max(view==0?.32f:.0018f,z*.0023f)){
 float xp=px*(z*cs+(eye-75)*sn);
 float x=cx+z*dx0-xp*dy0,y=cz+z*dy0+xp*dx0;
 if(abs(x)>383||abs(y)>383)continue;
 Ground g=at(x,y);float h=max(g.h,g.e);
 float d=z*cs-(h-eye)*sn;
 xp=px*d;x=cx+z*dx0-xp*dy0;y=cz+z*dy0+xp*dx0;
 if(abs(x)>383||abs(y)>383)continue;
 g=at(x,y);h=max(g.h,g.e);d=z*cs-(h-eye)*sn;
 if(d<.01)continue;
 int top=max(0,int(H*.5-((h-eye)*cs+z*sn)*f/d));
 if(top<bottom){
 V c=haze(shade(g,x,y,z),d);RGB color=rgb(c);
 for(int j=top;j<bottom;j++){screen[j*W+i]=color;depth[j*W+i]=d*(1+.001);}
 bottom=top;if(!top)break;}
 }}}
void scatter(int kind,float step,float radius){
 for(int i=floorf((cx-radius)/step);i<=(cx+radius)/step;i++)
 for(int j=floorf((cz-radius)/step);j<=(cz+radius)/step;j++){
 int id=hash2(i,j,kind+8)&0xffffff;float x=(i+rnd(id,17))*step,y=(j+rnd(id,67))*step;
 if(abs(x)>382||abs(y)>382)continue;
 Ground g=at(x,y);
 if(g.e>g.h)continue;
 P a=proj(x,y,g.h);
 if(a.d<step*.24||a.d>radius||a.x< -170||a.x>W+170||a.y< -150||a.y>H+f*step*5/a.d)continue;
 float r=f/a.d,fade=smooth(radius,.78*radius,a.d);
 if(kind==0){
 if(rnd(id,35)>sq(g.p)*.66||g.d<4||a.d<4)continue;
 float h=(2.7+7*rnd(id,86))*fade;
 V c=haze(mix({28,61,39},{94,119,54},rnd(id,85)),a.d);
 P top=proj(x,y,g.h+h*.85);
 blade(a,top,r*.14,r*.04,haze({58,41,25},a.d));
 int n=view?92:13;
 for(int l=0;l<n;l++){
 float ang=l*2.4,vertical=rnd(id,40+l),rad=h*.24*sqrtf(1-sq(vertical*2-1))*rnd(id,l,49);
 P b=proj(x+rad*cosf(ang),y+rad*sinf(ang),g.h+h*(.4+.6*vertical));
 float w=h*r*(.045+.076*rnd(id,l,93));
 ball(b,w,w*1.13,c*(.4+.65*vertical+.33*rnd(id,l,74)));if(view&&a.d<88)for(int z=0;z<10;z++){P q={b.x+w*(rnd(id+l,z,66)*2-1),b.y+w*(rnd(id+l,z,70)*2-1),b.d-w*.42f/r};ball(q,w*.44,w*.46,c*(.47+.65*vertical+.38*rnd(id+l,z,74)));}}}
 if(kind==1||kind==2){
 if(g.d<.38||rnd(id,64)>g.p*(kind==1?.95:1.69)||a.d<.08)continue;
 int count=kind==1?7:13;
 for(int m=0;m<count;m++){
 float h=(kind==1?.33:.18)*(.38+.86*rnd(id,m,88))*fade;
 float dx=h*((rnd(id,m,28)-.5)*1.32+.15*sinf(x*2+sunT*5)),dy=h*(rnd(id,m,83)-.5);
 P b=proj(x+dx,y+dy,g.h+h);
 V c=haze(mix({65,108,34},{208,180,81},rnd(id,m,371)*.84),a.d);
 blade(a,b,r*(kind==1?.014:.004),.1,c*(.74+.47*rnd(id,6)));
 if(m==0&&rnd(id,531)<.115)ball(b,r*.021,r*.012,haze({253,230,173},a.d));}}
 if(kind>=3){
 float prob=(1-smooth(.7,7,g.d))*.56+.05;
 if(rnd(id,33)>prob||a.d<.06)continue;
 float size=step*(.054+.29*sq(rnd(id,16)))*fade*(.63+.77*g.r);
 V c=mix({56,52,43},{191,171,144},rnd(id,39));
 if(rnd(id,93)<.22)c=mix(c,{151,88,49},.7);
 P b=proj(x,y,g.h+size*.12);
 if(g.e>g.h)continue;
 ball(b,size*r,size*r*(.47+.49*rnd(id,55)),haze(c,a.d),.37*(rnd(id,96)-.5));}
 }}
void draw(int n,int m,float t){
 setup(n,m,t);sky();terrain();
 scatter(0,4.7,n==0?810:255);
 if(n){scatter(1,.41,47);scatter(2,.09,10);scatter(3,.55,21);scatter(4,.14,8);scatter(5,.033,3.9);if(n==3)scatter(6,.009,1.7);}
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 int k=j*W+i;V c=v(screen[k]);float a=sq(float(i)/W-.5)+sq(float(j)/H-.5);
 screen[k]=rgb(c*(1.09-.49*a)+V{19,11,2}*sat(1.3-float(i)/W-float(j)/H));}}
int main(int argc,char**argv){
 for(int m=0;m<2;m++)if(!ifstream(m?"new.bin":"old.bin",ios::binary).read((char*)dataA[m],sizeof dataA[m]))return 1;
 int count=argc>1?atoi(argv[1]):1;
 omp_set_num_threads(7);
 #pragma omp parallel for ordered schedule(dynamic,1)
 for(int i=0;i<count*4;i++){
 float t=count==1?.5:float(i%count)/(count-1);int n=i/count;
 draw(n,0,t);memcpy(other,screen,sizeof screen);draw(n,1,t);
 #pragma omp ordered
 {static RGB row[H][2*W];for(int j=0;j<H;j++){memcpy(row[j],other+j*W,W*3);memcpy(row[j]+W,screen+j*W,W*3);}
 fwrite(row,1,sizeof row,stdout);if(i%30==0)cerr<<i<<endl;}
 }}
