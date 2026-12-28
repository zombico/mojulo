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
 float ridge=hh-53-77*fb(a,2,.52,305,7)-6*ns(a*63,8);
 float hill=hh-32-70*fb(a,4,.31,77,6)-5*ns(a*103,5);
 float forest=hh-12-32*fb(a,6,.24,98,4)-4*ns(a*400,3);
 float glow=sq(sat(1-abs(a-1.8f)*.84f));
 for(int j=0;j<H;j++){
 int k=j*W+i;depth[k]=1e5;
 if(j>hh+26){screen[k]={160,176,150};continue;}
 float q=(j-hh)/f;
 float cloud=ns(a*7,q*34)+.54f*ns(a*18,q*71)+.26f*ns(a*42,q*138)+.13f*ns(a*99,q*257);
 V c=mix({39,101,140},{255,215,151},smooth(-.29,.013,q));
 c=mix(c,mix({255,238,201},{155,164,177},smooth(.05,.52,cloud)),.84*smooth(-.05,.17,cloud));
 c=c+V{69,41,14}*(glow*smooth(-.26,0,q));
 if(j>ridge)c=mix({110,138,162},{239,203,163},sat(.28+(j-ridge)*.0035+(j-hh+55)*.0045+glow*.18+.046*cloud));
 if(j>hill)c=mix({63,97,115},{221,200,164},sat(.13+(j-hill)*.008+(j-hh+35)*.006+glow*.18));
 if(j>forest)c=mix({52,80,75},{187,183,149},sat(.19+(j-forest)*.022));
 screen[k]=rgb(c);}}}
V lit(Ground g,float x,float y,float z){
 float wet=g.e-g.h,grain=ns(x*(view?117.f:1.4f),y*(view?116.f:1.3f));
 if(!view&&wet>0){
 float v=ns(x*.036,y*.042)+.53*ns(x*.106,y*.161);
 float k=sat(.14+.47*v+.58*sat(1-wet*.73)+.08*grain);
 return mix({2,42,60},{110,191,159},k)+V{126,161,165}*smooth(.04,.59,v)*.22;}
 float sand=grain;
 V damp{};
 if(view&&wet>-.05f&&wet<.18f)sand+=.53f*ns(x*247,y*267);
 if(view&&wet>-.045f){
 float w=air(x,y),t=sunT*1.54;
 float u=x-.32*t,v=y+.14*t;
 float swell=ns(x*2.8+t,y*2.7-t);
 float wave=ns(u*9+swell,v*2.7)+.54*ns(x*26-t*7,y*7+swell)+.29*ns(u*53,v*20);
 wave*=(.76+.09*w)*(1-.25*smooth(6,37,z));
 float edge=wet+.006*wave+.004*sand;
 float sh=smooth(-.004,.003,edge),deep=smooth(0,.27,wet);
 float slope=(eye-g.e)/max(z,.15f);
 float sheen=.13+.69*sq(sat(1.02-slope))+.13*wave;
 float sky=smooth(-.08,.33,slope+.33*wave+.09*swell);
 V rock=V{124,95,65}*(.84+.51*sand+.19*swell);
 float caustic=smooth(.074,.004,abs(swell+.32f*wave+.23f*ns(u*14,v*17)));
 rock=rock+V{103,115,71}*(caustic*smooth(.0,.08,edge));
 V pool=mix(mix(rock,{58,123,106},smooth(0,.14,edge)*.79),{5,57,67},deep);
 V mirror=mix({47,79,84},mix({255,228,171},{77,157,181},smooth(.09,.48,slope+.64*wave)),sky);
 float glint=smooth(.24,.51,wave+.13*swell-.16*slope);
 V c=mix(pool,mirror,sat(sheen)*sh);
 c=c+V{250,197,113}*(sh*glint*(.61+.46*dy0+.55*(x-cx-z*dx0)/max(.1f,z)));
 float line=smooth(.0024,0,abs(edge));
 c=c+V{161,193,182}*(line*(.47+.79*sand));
 if(edge<.008)c=mix(V{99,70,46}*(.77+.54*sand+.16*swell),c,smooth(-.044,-.002,edge));
 if(wet>-.019f)return c;
 damp=c;}
 float p=ns(x*1.2,y*1.2)+.52*ns(x*4,y*5)+grain*.47;
 float moss=sat(.18+g.p*1.43+.59*ns(x*.32,y*.38)+.39*p);
 V c=mix({168,123,65},{54,88,41},moss);
 float shore=max(1-smooth(.29,4.1,g.d+.82*p),g.b*.53f);
 V earth=mix({94,64,43},{205,159,91},smooth(.34,2.3,g.d+.46*p));
 c=mix(c,earth,shore);
 float s=shadeAt(x,y);
 float slope=at(x+.94,y+.51).h-g.h;
 float cloud=ns(.026*x,.031*y)+.6f*ns(.065*x,.078*y);
 float light=(.71+.28*p+.26*grain+.23*ns(x*.12,y*.11)+.93*clamp(slope,-.38f,.49f)+.44*smooth(-.22,.27,cloud))*sq(s);
 if(!view)light+=.21*cloud;
 c=c*light+V{5,17,28}*sat(1-light);
 if(view&&wet>-.045f)c=mix(c,damp,smooth(-.045,-.019,wet));
 return c;
 }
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
 RGB color=rgb(haze(lit(g,x,y,z),d));
 for(int j=top;j<bottom;j++){screen[j*W+i]=color;depth[j*W+i]=d*1.002;}
 bottom=top;if(!top)break;}
 }}}
void tree(P a,float x,float y,float z,int id,float h,float r){
 float size=h*r,wind=.008*air(x,y);
 V bark=haze({69,44,25},a.d);
 P top=proj(x+h*(.044+wind),y,z+h*.9);
 blade(a,top,.027*size,.005*size,bark);
 if(size>73)blade({a.x-.011f*size,a.y,a.d-.02f},{top.x,top.y,top.d-.02f},.007*size,.001*size,bark*1.58);
 float hue=rnd(id,35);
 V crown=mix({13,60,48},{166,146,39},sat(.03+1.27*hue+.51*rnd(id,85)));
 crown=crown*(.71f+.55f*smooth(-.29,.22,ns(.026*x,.031*y)+.6f*ns(.065*x,.078*y)));
 int n=size>58?16:size>12?10:5;
 for(int l=0;l<n;l++){
 float u=(l+.3f)/n,ang=2.4*l+id%15,L=h*(.30-.17*u)*(.52+.68*rnd(id,l,31));
 float bx=x+cosf(ang)*L+h*wind,by=y+sinf(ang)*L,bz=z+h*(.4+.56*u);
 P b=proj(bx,by,bz),m=proj(x+h*.025,y,z+h*(.21+.52*u));
 if(size>36){
 P joint=proj(.42*x+.58*bx,.42*y+.58*by,bz-h*.137);
 blade(m,joint,.012*size,.006*size,bark);blade(joint,b,.006*size,.002*size,bark*1.2);}
 float w=size*(.12+.065*rnd(id,l,128));
 V c=crown*(.29+.65*u+.32*rnd(id,l,74));
 if(size<14){ball(b,w,w,haze(c,a.d));continue;}
 int dots=pass<8?79:clamp(int(6+size*.68f),7,175);
 for(int j=0;j<dots;j++){
 float az=2.4*j,rr=sqrtf(rnd(id+l,j,28)),X=rr*cosf(az),Y=rr*sinf(az);
 float rad=max<float>(.7f,w*(.063+1.0/sqrtf(dots))*(.62+.99*rnd(id+l,j,85)));
 P p={b.x+w*X,b.y+w*Y,b.d-w/r*(1-rr)};
 V col=haze(c*(1.01-.63*Y-.37*X+.81*(rnd(id+l,j,53)-.5)),a.d);
 ball(p,rad*1.1,rad*.54,col,.57*X+.91f*(rnd(id+l,j,22)-.5f));leafs++;
 if(size>110)for(int k=0;k<3;k++){
 float xx=(rnd(id+j,k+l,32)-.5)*3.4*rad,yy=(rnd(id+j,k+l,73)-.5)*3*rad;
 P end={p.x+xx,p.y+yy,p.d-.02f};blade(p,end,rad*.52,.23,col*(.7+.72*rnd(j,k,47)));}
 }}}
void tuft(P a,float x,float y,float z,int id,float r,float h,Ground g){
 float w=air(x,y),sun=shadeAt(x,y);
 auto pop=population(x,y);float patch=ns(x*.91,y*.83)+ns(x*2.7,y*2.5)*.45;
 bool reed=pop.b[1]>.10||g.d<2.45;
 float age=sat(.04+.65*patch+.42*rnd(id,30)-.32*g.p);
 h*=.9f+sat(pop.b[0]+pop.b[1])*.33f;h*=.79+.59*patch+.36*g.p+(reed?.43:0);
 float shade=min(29.f,.37f*h*r),wide=shade*.34;
 if(shade>1.6f){
 for(int row=max(0,int(a.y-wide));row<=min(H-1,int(a.y+wide));row++)
 for(int col=max(0,int(a.x-shade*.58));col<=min(W-1,int(a.x+shade*1.42));col++){
 int k=row*W+col;
 float base=sq((col-a.x)/shade-.42f)+sq((row-a.y)/wide);
 if(base<1 && abs(depth[k]-a.d)<h*.62f)
 screen[k]=rgb(v(screen[k])*(1-.39f*sq(1-base)));}}
 int blades=pass<8?10:clamp(int(4+h*r*.098f),4,17);
 for(int j=0;j<blades;j++){
 float s=h*(.55+.58*rnd(id,j,63)),ang=2.4*j+id%31;
 float q=.15+.56*rnd(id,j,74);
 float dx=s*(q*cosf(ang)+.044*w),dy=s*q*sinf(ang);
 P b=proj(x+dx,y+dy,z+s*(1-.39*q));
 V c=mix({24,85,51},{237,169,57},sat(age+.33*rnd(id,j,99)));
 c=haze(c*(sq(sun)*(.7+.71*rnd(id,j,93))),a.d);
 float wid=max<float>(.31f,r*s*(reed?.028:.024));
 P mid=proj(x+.26*dx,y+.26*dy,z+s*.55);
 blade(a,mid,wid,wid*.77,c*.52);blade(mid,b,wid*.77,.09,c*1.47);grassN++;
 if(j==0&&rnd(id,70)<(.22+.47*pop.b[2]+.56*pop.b[3])&&s*r>14){
 P tip=proj(x+.65*dx,y+.65*dy,z+s*1.26);
 blade(mid,tip,wid*.46,.27,c);
 if(reed||patch<.08)blade(tip,{tip.x+2,tip.y-.18f*s*r,tip.d},wid*1.35,.32,V{233,191,105}*sun);
 else{
 V bloom=(rnd(id,42)*(pop.b[2]+pop.b[3])<pop.b[2]?V{255,235,169}:V{190,143,232})*sun;
 for(int l=0;l<5;l++)ball({tip.x+.045f*s*r*cosf(l*1.26f),tip.y+.031f*s*r*sinf(l*1.26f),tip.d-.003f},.049*s*r,.033*s*r,bloom);}
 }}}
void stone(P p,int id,float size,V c,float illum){
 if(size<1.5){ball(p,size,size*.59,c*illum);return;}
 float tilt=.44*(rnd(id,36)-.5),ry=size*(.39+.56*rnd(id,40));
 int x0=max(0,int(p.x-1.6*size)),x1=min(W-1,int(p.x+1.6*size));
 for(int j=max(0,int(p.y-1.35*ry));j<=min(H-1,int(p.y+1.61*ry));j++)
 for(int i=x0;i<=x1;i++){
 float u=(i-p.x)/size,v=(j-p.y)/ry-tilt*u;
 float hn=ns(u*2.8+id%72,v*3.1+id%127);
 float ell=u*u+v*v+.46*hn+.18*sq(u*v);
 int k=j*W+i;
 if(depth[k]<p.d*.993)continue;
 if(ell>1){
 float shadow=sat(1.15f-.75f*(sq(u-.31f)+sq(v-.32f)));
 if(shadow>0)screen[k]=rgb(::v(screen[k])*(1-.69f*shadow));continue;}
 float sparkle=ns(42*u+id%14,39*v);
 float light=(.35+.57*sqrtf(1-ell)-.38*u-.55*v+.48*hn+.34*sparkle)*illum;
 if(size>6){
 float vein=ns(8*u+id%31,v*13+hn);
 light+=.29*vein+.27*smooth(.043,.008,abs(vein*.26f+hn*.3f+.61f*u+v+.16f));
 light+=.43*smooth(.13,.42,sparkle)*smooth(.21,.02,sq(u+.32f)+sq(v+.5f));}
 light=max(.21f,light);
 paint(k,p.d*.993,c*light);}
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
 if(g.e>g.h){if(g.e-g.h>size*.46)continue;b=proj(x,y,g.e+.001f);c=mix(c,V{46,110,99},.59);size*=.7;}stone(b,id,size*r,haze(c,a.d),shadeAt(x,y)*(1-.19*wet));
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
 float dusk=sq(sat(1-c.g*.007f));
 c=c*(1.119f-.42*a);
 c={c.r*1.08f-13+dusk*15,c.g*1.053f-11+dusk*21,c.b*.975f-5+dusk*26};}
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
