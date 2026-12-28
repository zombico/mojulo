#include "baseline.h"
#include <ctime>
double cpu(){timespec ts;clock_gettime(CLOCK_THREAD_CPUTIME_ID,&ts);return ts.tv_sec+ts.tv_nsec*1e-9;}
float flow[600][24],tex[512][512],shadeMap[1538][1538];
thread_local int pass,fr;
thread_local long long tests,leafs,grassN,rocks;
float ns(float x,float y){
 int i=floorf(x),j=floorf(y);
 float u=x-i,v=y-j;
 auto a=tex[j&511],b=tex[(j+1)&511];
 return (a[i&511]*(1-u)+a[(i+1)&511]*u)*(1-v)+(b[i&511]*(1-u)+b[(i+1)&511]*u)*v;}
float air(float x,float y){
 if(pass<5)return 0;
 float u=clamp(2.5f+(x+(x< -100?205.6f:0))/3,0.f,4.999f),v=clamp(1.5f+y/3,0.f,2.999f);
 int i=int(u),j=int(v);u-=i;v-=j;
 auto g=flow[fr]+j*6+i;
 return (g[0]*(1-u)+g[1]*u)*(1-v)+(g[6]*(1-u)+g[7]*u)*v;}
float shadeAt(float x,float y){
 if(pass<6)return 1;
 float X=clamp(2*x+768,0.f,1535.f),Y=clamp(2*y+768,0.f,1535.f);int i=int(X),j=int(Y);
 float u=X-i,v=Y-j;auto a=shadeMap[j]+i,b=shadeMap[j+1]+i;
 return 1-((1-u)*a[0]+u*a[1])*(1-v)-((1-u)*b[0]+u*b[1])*v;}
#include "ecology-adapter.h"
#include "temporal.h"
struct Relief{float h,e;};
static Relief bank[N1*N1];
inline float surface(float x,float y){
 x+=384;y+=384;int i=int(x),j=int(y);
 x-=i;y-=j;
 const Relief*a=bank+j*N1+i,*b=a+N1;
 auto l=[&](float Relief::*m){return (a->*m*(1-x)+a[1].*m*x)*(1-y)+(b->*m*(1-x)+b[1].*m*x)*y;};
 return max(l(&Relief::h),l(&Relief::e));
}
void prepare(){
 for(int i=0;i<N1*N1;i++)bank[i]={field[i].h,field[i].e};
 for(int i=0;i<512;i++)for(int j=0;j<512;j++)tex[i][j]=rnd(i,j,611)-.5;
 for(int i=-82;i<=82;i++)for(int j=-82;j<=82;j++){
 int id=hash2(i,j,8)&0xffffff;float x=(i+rnd(id,17))*4.7,y=(j+rnd(id,67))*4.7;
 auto g=at(x,y);
 if(g.d<4||rnd(id,35)>sq(g.p)*.66||g.e>g.h)continue;
 float h=2.7+7*rnd(id,86);
 for(int l=-23;l<=23;l++)for(int a=-23;a<=23;a++){
 int u=int(x*2)+768+a,v=int(y*2)+768+l;
 if(u<0||v<0||u>=1538||v>=1538)continue;
 float k=sq((a-.72*h)/(.94*h))+sq((l-.42*h)/(.63*h));
 shadeMap[v][u]=max(shadeMap[v][u],.54f*smooth(1.25,.22,k)+.22f*expf(-.16f*(l*l+a*a)));}}
}
void heavens(){
 for(int i=0;i<W;i++){
 float a=angle-atanf((i-W*.5f)/f),hh=H*.5-f*sn/cs;
 float ridge=hh-25-37*fb(a,2,.55,305,5);
 float hill=hh-9-21*fb(a,4,.24,77,4);
 for(int j=0;j<H;j++){
 int k=j*W+i;depth[k]=1e5;
 if(j>hh+26){screen[k]={160,176,150};continue;}
 float q=(j-hh)/f;
 float cloud=ns(a*6,q*43)+.45*ns(a*12,q*82)+.22*ns(a*32,q*161);
 V c=mix({48,108,156},{255,201,132},smooth(-.245,.015,q));
 c=mix(c,{255,239,206},.89*smooth(-.06,.33,cloud+.14*ns(a*86,q*237)));
 if(j>ridge)c=mix({105,123,152},{236,197,153},sat((j-ridge)/39));
 if(j>hill)c=mix({63,95,108},{224,183,133},sat((j-hill)/27));
 screen[k]=rgb(c);}}}
V mist(V c,float d){
 float t=1-expf(-max(0.f,d)*(view?.0082f:.00073f));
 return mix(c,mix({86,128,159},{245,199,147},t),t);}
float cloudlight(float x,float y){
 return .60f+.55f*smooth(-.22f,.22f,ns(x*.015f+y*.009f,y*.023f)+.33f*ns(x*.063f,y*.058f));}
V lit(Ground g,float x,float y,float z){
 float wet=g.e-g.h;
 if(wet>0&&view==0){
 float q=ns(x*.046f,y*.052f)+.28f*ns(.18f*x,y*.32f);
 V c=mix({81,181,151},{9,68,80},smooth(.05f,1.8f,wet+.3f*q));
 return c*(.92f+.34f*q+.19f*ns(x*.54f,y*1.61f)) + V{184,158,116}*smooth(.32f,.57f,q-.12f);}
 V water;
 if(view&&wet>-.086f){
 float w=air(x,y),t=sunT*1.54f;
 float u=x-.32f*t,v=y+.14f*t;
 float sw=ns(u*2.1f,v*3.4f);
 float wave=ns(u*4+sw,v*11)+.47f*ns(u*10,v*26+sw)+.29f*ns(u*24,v*58);
 wave*=.57f+.12f*w;
 float edge=wet+.008f*sw+.006f*wave;
 float refl=ns(2+x*.33f+.28f*wave,5+y*.46f+wave);
 float grazing=smooth(2,28,z);
 V c=mix({76,152,122},{7,54,69},smooth(.04f,.53f,wet));
 V sky=mix({25,72,88},{144,184,211},smooth(-.33f,.19f,refl+.43f*wave));
 sky=mix(sky,{255,212,149},smooth(.08f,.38f,wave+.24f*refl+.11f*grazing));
 c=mix(c,sky,sat(.28f+.37f*wave+.23f*refl+.45f*grazing));
 float glint=smooth(.307f,.55f,wave+.065f*sw);
 if(wet<.19f){
 float peb=(ns(x*96,y*96)+.46f*ns(x*221,y*207))*(1-.63f*smooth(2,6,z));
 float w0=smooth(.185f,.002f,edge);
 float ray=smooth(.11f,.008f,abs(sw+.41f*wave+.21f*peb));
 V sand=V{109,76,49}*(.94f+peb*.88f+.28f*ns(x*29,y*37));
 c=mix(c,sand+V{101,147,105}*(.32f+ray*.47f+smooth(.18f,.62f,peb)*.52f),w0*.77f);
 c=mix(sand,c,smooth(-.035f,.009f,edge));
 float lip=smooth(.004f,.0005f,abs(edge-.001f));
 c=c+V{192,213,183}*(lip*sat(.28f+.84f*peb+wave));
 glint*=smooth(-.027f,.008f,edge);}
 water=c+V{255,223,145}*glint;
 if(wet>=-.033f)return water;}
 float grain=view==0?ns(.82f*x,1.08f*y):view==3?ns(x*143,y*143):ns(x*24,y*24);
 float p=ns(x*1.2f,y*1.2f)+.52f*ns(x*4,y*5)+grain*.47f;
 float moss=sat(g.p*1.22f+.4f*ns(x*.32f,y*.38f)+.19f*p);
 V c=mix({184,134,66},{47,83,42},moss);
 float shore=max(1-smooth(.46f,5.7f,g.d+.82f*p),g.b*.63f);
 V earth=mix({109,76,49},{214,161,92},smooth(.16f,2.3f,g.d+.46f*p));
 c=mix(c,earth,shore);
 float s=shadeAt(x,y);
 float slope=at(x+.94f,y+.51f).h-g.h;
 float light=(.95f+.26f*p+.31f*grain+.22f*ns(x*.12f,y*.11f)+.47f*clamp(slope,-1.f,1.f))*s;
 c=c*(light*cloudlight(x,y));
 return view&&wet>-.086f?mix(c,water,smooth(-.086f,-.033f,wet)):c;}
void land(){
 for(int i=0;i<W;i++){
 float px=(i-W*.5f+jit)/f;
 int bottom=H;
 float begin=view==0?-25:max(.10f,(eye-at(cx,cz).h)*.72f);
 for(float z=begin;z<farD;z+=max(view==0?.615f:.0052f,z*.00625f)){
 float xp=px*(z*cs+(eye-(view==0?75:eye-1))*sn);
 float x=cx+z*dx0-xp*dy0,y=cz+z*dy0+xp*dx0;
 if(abs(x)>383||abs(y)>383)continue;
 float h=surface(x,y);
 float d=z*cs-(h-eye)*sn;
 xp=px*d;x=cx+z*dx0-xp*dy0;y=cz+z*dy0+xp*dx0;
 if(abs(x)>383||abs(y)>383)continue;
 h=surface(x,y);d=z*cs-(h-eye)*sn;
 if(d<.01)continue;
 int top=max(0,int(H*.5-((h-eye)*cs+z*sn)*f/d));
 if(top<bottom){ Ground g=at(x,y);
 RGB color=rgb(mist(lit(g,x,y,z),d));
 for(int j=top;j<bottom;j++){screen[j*W+i]=color;depth[j*W+i]=d*1.002;}
 bottom=top;if(!top)break;}
 }}}
void tree(P a,float x,float y,float z,int id,float h,float r){
 float size=h*r,wind=.008*air(x,y);
 V bark=mist({69,44,25},a.d);
 P top=proj(x+h*(.044+wind),y,z+h*.9);
 blade(a,top,.027*size,.005*size,bark);
 if(size>73)blade({a.x-.011f*size,a.y,a.d-.02f},{top.x,top.y,top.d-.02f},.007*size,.001*size,bark*1.58);
 float hue=rnd(id,85),sun=cloudlight(x,y);
 V crown=mix({19,46,33},{129,146,46},sat(.08+.82*hue+.51*rnd(id,35)));
 crown=mix(crown,{198,102,31},smooth(.79,.99,hue)*.82)*sun;
 int n=size>58?16:size>12?10:5;
 for(int l=0;l<n;l++){
 float u=(l+.3f)/n,ang=2.4*l+id%15,L=h*(.30-.17*u)*(.52+.68*rnd(id,l,31));
 float bx=x+cosf(ang)*L+h*wind,by=y+sinf(ang)*L,bz=z+h*(.4+.56*u);
 P b=proj(bx,by,bz),m=proj(x+h*.025,y,z+h*(.21+.52*u));
 if(size>36){
 P joint=proj(.42*x+.58*bx,.42*y+.58*by,bz-h*.137);
 blade(m,joint,.012*size,.006*size,bark);blade(joint,b,.006*size,.002*size,bark*1.2);}
 float w=size*(.12+.041*rnd(id,l,128));
 V c=crown*(.34+.62*u+.28*rnd(id,l,74));
 if(size<14){ball(b,w,w,mist(c,a.d));continue;}
 int dots=pass<8?79:clamp(int(6+size*.68f),7,175);
 for(int j=0;j<dots;j++){
 float az=2.4*j,rr=sqrtf(rnd(id+l,j,28)),X=rr*cosf(az),Y=rr*sinf(az);
 float rad=max<float>(.7f,w*(.063+1.0/sqrtf(dots))*(.62+.99*rnd(id+l,j,85)));
 P p={b.x+w*X,b.y+w*Y,b.d-w/r*(1-rr)};
 float luma=1.03-.61*Y-.37*X+.73*(rnd(id+l,j,53)-.5);
 V col=mist(c*luma+V{69,41,4}*smooth(1.2,2,luma),a.d);
 float lean=rnd(id+l,j,73)-.5f;
 ball(p,rad,.68*rad,col,.36*X+lean);leafs++;
 if(size>110)for(int k=0;k<3;k++){
 float xx=(rnd(id+j,k+l,32)-.5)*3*rad,yy=(rnd(id+j,k+l,73)-.5)*3*rad;
 P end={p.x+xx,p.y+yy,p.d-.02f};blade(p,end,rad*.41,.17,col*(.82+.76*rnd(j,k,47)));}
 }}}
void tuft(P a,float x,float y,float z,int id,float r,float h,Ground g){
 float w=air(x,y),sun=shadeAt(x,y)*cloudlight(x,y);
 auto pop=population(x,y);float patch=ns(x*.91,y*.83)+ns(x*2.7,y*2.5)*.45;
 bool reed=pop.b[1]>.10||g.d<2.45;
 float age=sat(.18+.49*patch+.27*rnd(id,30)-.39*g.p);
 h*=.9f+sat(pop.b[0]+pop.b[1])*.33f;h*=.79+.59*patch+.36*g.p+(reed?.43:0);
 int blades=pass<8?10:clamp(int(4+h*r*.098f),4,17);
 for(int j=0;j<blades;j++){
 float s=h*(.55+.58*rnd(id,j,63)),ang=2.4*j+id%31;
 float q=.15+.56*rnd(id,j,74);
 float dx=s*(q*cosf(ang)+.044*w),dy=s*q*sinf(ang);
 P b=proj(x+dx,y+dy,z+s*(1-.39*q));
 V c=mix({35,88,43},{252,169,49},sat(age+.32*rnd(id,j,99)));
 c=mist(c*(sun*(.79+.58*rnd(id,j,93))),a.d);
 float wid=max<float>(.46f,r*s*(reed?.026:.024));
 P mid=proj(x+.26*dx,y+.26*dy,z+s*.55);
 blade(a,mid,wid,wid*.88,c*.54);blade(mid,b,wid*.88,.11,c*1.26+V{12,7,0});grassN++;
 if(j==0&&rnd(id,70)<(.22+.47*pop.b[2]+.56*pop.b[3])&&s*r>14){
 P tip=proj(x+.65*dx,y+.65*dy,z+s*1.26);
 blade(mid,tip,wid*.46,.27,c);
 if(reed||patch<.08)blade(tip,{tip.x+2,tip.y-.18f*s*r,tip.d},wid*1.35,.32,V{233,191,105}*sun);
 else{
 V bloom=(rnd(id,42)*(pop.b[2]+pop.b[3])<pop.b[2]?V{255,234,155}:V{219,144,255})*sun;
 for(int l=0;l<5;l++)ball({tip.x+.045f*s*r*cosf(l*1.26f),tip.y+.031f*s*r*sinf(l*1.26f),tip.d-.003f},.047*s*r,.031*s*r,bloom);}
 }}}
void stone(P p,int id,float size,V c,float illum){
 if(size<1.5){ball(p,size,size*.59,c*illum);return;}
 float tilt=.44*(rnd(id,36)-.5),ry=size*(.39+.56*rnd(id,40));
 int x0=max(0,int(p.x-1.6*size)),x1=min(W-1,int(p.x+1.6*size));
 for(int j=max(0,int(p.y-1.35*ry));j<=min(H-1,int(p.y+1.61*ry));j++)
 for(int i=x0;i<=x1;i++){
 float u=(i-p.x)/size,v=(j-p.y)/ry-tilt*u;
 if(depth[j*W+i]<p.d*.993||u*u+v*v>2.65f)continue;float hn=ns(u*2.8+id%72,v*3.1+id%127);
 float ell=u*u+v*v+.24*hn;
 int k=j*W+i;
 if(depth[k]<p.d*.993)continue;
 if(ell>1){
 float shadow=sat(1.15f-.75f*(sq(u-.31f)+sq(v-.32f)));
 if(shadow>0)screen[k]=rgb(::v(screen[k])*(1-.69f*shadow));continue;}
 float sparkle=ns(42*u+id%14,39*v);
 float light=(.5+.53*sqrtf(1-ell)-.38*u-.49*v+.3*hn+.22*sparkle)*illum;
 float vein=smooth(.04,.002,abs(.15f*u+v+.27f*hn+id%11*.15f-.65f));
 V spec=V{178,191,183}*smooth(.079,.002,sq(u+.34f)+sq(v+.49f+.12f*hn)-.19f*sparkle);
 paint(k,p.d*.993,c*(light+.24f*vein+.24f*hn)+spec*(.16f+.30f*rnd(id,76)));}
 rocks++;}
void scatterNew(int kind,float step,float radius){
 float limit=radius*radius;
 for(int i=floorf((cx-radius)/step);i<=(cx+radius)/step;i++)
 for(int j=floorf((cz-radius)/step);j<=(cz+radius)/step;j++){
 int id=hash2(i,j,kind+8)&0xffffff;float x=(i+rnd(id,17))*step,y=(j+rnd(id,67))*step;
 if(abs(x)>382||abs(y)>382||sq(x-cx)+sq(y-cz)>limit)continue;
 float forward=(x-cx)*dx0+(y-cz)*dy0;
 if(view&&forward<-step)continue;
 if(view&&abs((x-cx)*dy0-(y-cz)*dx0)>forward*.94+max(.42f,step))continue;
 Ground g=at(x,y);tests++;
 if(g.e>g.h+((kind>=3)?min(.08f,step*.63f):0.f))continue;
 P a=proj(x,y,g.h);
 if(a.d<step*.24||a.d>radius||a.x< -170||a.x>W+170||a.y< -150||a.y>H+f*step*5/a.d)continue;
 float r=f/a.d,fade=smooth(radius,.79*radius,a.d);
 if(kind==0){
 if(rnd(id,35)>sq(g.p)*.66||g.d<4||a.d<4)continue;
 tree(a,x,y,g.h,id,(2.7+7*rnd(id,86))*fade,r);}
 else if(kind<3){
 if(g.d<.36||a.d<.09||rnd(id,64)>g.p*(kind==1?1.18:1.73))continue;
 tuft(a,x,y,g.h,id,r,(kind==1?.35:.2)*fade,g);}
 else {
 float wet=1-smooth(.09,1.7,g.d);
 float prob=.065+.52*wet+.25*g.b+.36*ns(x*2,y*2);
 if(rnd(id,33)>prob||a.d<.06)continue;
 float size=step*(.069+.32*sq(rnd(id,16)))*fade*(.63+.77*g.r);
 V c=mix({60,54,47},{203,182,153},rnd(id,39));
 if(rnd(id,93)<.23)c=mix(c,{163,83,41},.61);
 P b=proj(x,y,g.h+size*.12);
 if(g.e>g.h){if(g.e-g.h>size*.46)continue;b=proj(x,y,g.e+.001f);c=mix(c,V{46,110,99},.59);size*=.7;}stone(b,id,size*r,mist(c,a.d),shadeAt(x,y)*(1-.19*wet));
 if(pass>=2&&size*r>7&&g.d<3&&rnd(id,48)<.16){
 for(int l=0;l<3;l++){
 float xx=x+size*(1.5+1.48*rnd(id,l,131)),yy=y+size*(rnd(id,l,433)-.5)*3;
 Ground q=at(xx,yy);if(q.e>q.h)continue;
 P start=proj(xx,yy,q.h+.005),end=proj(xx+.011+.065*rnd(id,l,9),yy+.115*(rnd(id,l,73)-.5),q.h+.006);
 blade(start,end,.0025*r,.001*r,mix({68,43,29},{186,105,42},rnd(id,l,372)));}
 }} }}
void inherit(int n,float t){
 setup(n,1,t);jit=pass>=7?((fr%2)-.5f)*.48f:0;heavens();land();
 if(pass>=3)scatterNew(0,4.7,n==0?810:255);else scatter(0,4.7,n==0?810:255);
 if(n){
 if(pass>=4){scatterNew(1,.34,35);scatterNew(2,.068,7.4);}
 else{scatter(1,.41,47);scatter(2,.09,10);}
 scatterNew(3,.55,18);scatterNew(4,.14,6);scatterNew(5,.033,3.4);if(n==3)scatterNew(6,.009,1.6);}
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
 int k=j*W+i;V c=v(screen[k]);float a=sq(float(i)/W-.5)+sq(float(j)/H-.5);
 if(pass>=6){
 float light=sat(.77f-.68f*i/W-.2f*j/H);
 c=c*(1.09f-.44*a)+V{32,23,11}*sq(light);
 float cool=sat(1.f-c.g*.0108f);
 c={c.r*1.11f-11+5*cool,c.g*1.042f-8+13*cool,c.b*.99f+19*cool};}
 screen[k]=rgb(c);}}
int main(int argc,char**argv){
 int count=atoi(argv[1]);
 if(!ifstream(argv[2],ios::binary).read((char*)dataA[1],sizeof dataA[1]))return 1;
 if(!ifstream("wind.bin",ios::binary).read((char*)flow,sizeof flow))return 2;
 bool original=string(argv[3])=="earth";
 string label=argv[4];
 double start=cpu();field=dataA[1];pass=8;
 if(!original){prepare();grow();}
 cerr<<setprecision(10)<<"prepare "<<cpu()-start<<endl;
 omp_set_num_threads(6);
 #pragma omp parallel for ordered schedule(dynamic,1)
 for(int i=0;i<count*4;i++){
 int n=i/count;
 float t=count==1?.5:float(i%count)/(count-1);
 fr=n*150+round(t*149);tests=leafs=grassN=rocks=0;pass=8;
 double a=cpu();
 if(original)draw(n,1,t);else inherit(n,t);
 double b=cpu();
 #pragma omp ordered
 {double e=cpu();int ok=original?0:resolve(i%count==0);double cost=cpu()-e;
 if(count==150&&(i%150==20||i%150==75||i%150==130)){
  ofstream jpg(label+"-"+to_string(i)+".rgb",ios::binary);
  jpg.write((char*)screen,sizeof screen);
 }
 fwrite(screen,1,sizeof screen,stdout);
 cerr<<i<<" "<<n<<" "<<b-a+cost<<" "<<tests<<" "<<leafs<<" "<<grassN<<" "<<rocks<<" "<<ok<<" "<<fr<<endl;}
 }}
