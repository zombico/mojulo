#include "town.h"
struct Camera{V eye,aim,front,right,up;float lens;};
Camera cam;
int width,height,pass,shot,period,quality;
float blue,dark,aspect,clockT,exposure;
V sun,light,ambient,horizon,highsky,glow;
thread_local long long mirrorRays,beyond,mirrorHits;
#include "sky.h"
void compose(int i,float t,int timeOfDay){
 shot=i;clockT=t;period=timeOfDay;
 float blueT=timeOfDay==0?0:timeOfDay==1?1:timeOfDay==2?2:3;
 blue=sat(blueT);dark=sat(blueT-1);
 if(timeOfDay==3)blue=dark=0;
 float az=timeOfDay==0?1.87f:timeOfDay==1?1.82f:timeOfDay==2?1.92f:-1.80f;
 float altitude=timeOfDay==0?.26f:timeOfDay==1?-.039f:timeOfDay==2?-.17f:.69f;
 sun={sinf(az)*cosf(altitude),cosf(az)*cosf(altitude),sinf(altitude)};
 light=timeOfDay==3?V(2.4,2.14,1.86):V(3.8,2.05,.87)*(1-blue);
 ambient=mix(mix({.32,.45,.63},{.189,.276,.47},blue),{.014,.027,.065},dark);
 highsky=mix(mix({.145,.31,.62},{.032,.082,.21},blue),{.006,.01,.023},dark);
 horizon=mix(mix({1.48,1.52,1.54},{.32,.46,.71},blue),{.073,.11,.19},dark);
 glow=mix(mix({2.2,1.04,.38},{.89,.345,.136},blue),{.12,.062,.041},dark);
 if(timeOfDay==3){glow={.67,.72,.88};horizon={1.65,1.86,2.17};ambient={.5,.62,.82};}
 exposure=.88f+.25f*blue+.97f*dark;
 if(pass>=12)evening::make();
 float fov;
 switch(i){
 case 50:cam.eye={21.56,20.53,1.23};cam.aim={24.55,25.15,1.46};fov=44;break;
 case 51:cam.eye={20.93,23.18,.78};cam.aim={22.27,24.85,.68};fov=44;break;
 case 52:cam.eye={25.14,21.69,1.08};cam.aim={28,23.6,.88};fov=41;break;
 case 53:cam.eye={25.13,21.3,1.12};cam.aim={23.28,23.85,1.02};fov=45;break;
 case 40:cam.eye={21.65,21.26,1.19};cam.aim={24.24,24.9,1.58};fov=44;break;
 case 41:cam.eye={21.18,23.42,.88};cam.aim={22.31,24.98,.83};fov=46;break;
 case 42:cam.eye={17.3,19.7,2.67};cam.aim={23,27.33,4.85};fov=39;break;
 case 43:cam.eye={21.33,21.7,1.6};cam.aim={22.12,27.1,2.06};fov=48;break;
 case 44:cam.eye={25.4,21.85,1.02};cam.aim={28,23.6,1.2};fov=41;break;
 case 45:cam.eye={25,21.7,1.33};cam.aim={23.28,23.85,1.22};fov=46;break;
 case 46:cam.eye={23.5,24.38,1.57};cam.aim={21.89,27.41,1.67};fov=51;break;
 case 47:cam.eye={20.1,17.2,1.46};cam.aim={23.5,26.47,3.47};fov=43;break;
 case 48:cam.eye={17.02,23.75,1.42};cam.aim={20.95,27.2,4.79};fov=53;break;
 case 49:cam.eye={20.49,21.35,1.46};cam.aim={24.15,24.14,1.62};fov=45;break;
 case 31:cam.eye={23.24,25.1,1.24};cam.aim={24.46,26.95,1.32};fov=40;break;
 case 32:cam.eye={20,22.3,1.68};cam.aim={25.4,27,2.22};fov=38;break;
 case 30:cam.eye={14.4,14.95,1.52};cam.aim={36.4,23.25,5.7};fov=51;break;
 case 27:cam.eye={15.65,16.07,1.6};cam.aim={37,23.1,6.24};fov=53;break;
 case 28:cam.eye={26.35,14.7,1.47};cam.aim={67,20,10.1};fov=52;break;
 case 29:cam.eye={17.05,17.27,1.59};cam.aim={44,21,12.4};fov=61;break;
 case 26:cam.eye={23.5,25.36,1.49};cam.aim={24.86,27.25,1.52};fov=37;break;
 case 24:cam.eye=mix({11.5,14.5,1.65},{14.6,15.5,1.65},t);cam.aim={33+2*t,24.8,3.61};fov=44;break;
 case 16:cam.eye=mix({13.6,17.9,1.55},{21,18.24,1.36},t);cam.aim={36+5*t,24.65,3.12};fov=45;break;
 case 17:cam.eye=mix({16,15.4,1.7},{21.5,16,1.58},t);cam.aim={35+t*5,25,3.25};fov=44;break;
 case 18:cam.eye=mix({17.5,19.6,1.54},{25.7,19.32,1.6},t);cam.aim={36+10*t,23,3.89};fov=39;break;
 case 19:cam.eye=mix({30,15,1.39},{41.7,15.2,1.5},t);cam.aim={58+5*t,20,4.03};fov=44;break;
 case 20:cam.eye=mix({11.7,13.65,2.4},{16,12.4,2.6},t);cam.aim={31+4*t,27,3.5};fov=42;break;
 case 21:cam.eye=mix({22,24.08,1.58},{26,24.04,1.58},t);cam.aim={25+5*t,27,1.73};fov=53;break;
 case 22:cam.eye=mix({37,23.99,1.65},{44,24.2,1.56},t);cam.aim={43+6*t,27.5,1.9};fov=51;break;
 case 23:cam.eye=mix({43,9,2.34},{53,10,2.11},t);cam.aim={57+5*t,26,4.1};fov=42;break;
 case 11:cam.eye=mix({24,19.74,1.66},{31,19.8,1.55},t);cam.aim={66,21.9,4.5};fov=31;break;
 case 12:cam.eye=mix({32.4,14,1.72},{43.6,14,1.65},t);cam.aim={91,19.9,5.23};fov=35;break;
 case 13:cam.eye=mix({49,21,1.69},{52,18.2,1.55},t);cam.aim={64,26,2.34};fov=44;break;
 case 14:cam.eye=mix({18,11,1.42},{27,12,1.45},t);cam.aim={25+7*t,27.7,3.36};fov=41;break;
 case 15:cam.eye=mix({19,24.3,1.54},{25,24.4,1.57},t);cam.aim={31+6*t,27.8,1.94};fov=50;break;
 case 0:cam.eye=mix({12,14,1.7},{18,15,1.6},t);cam.aim={29,27.5,3.2};fov=43;break;
 case 1:cam.eye=mix({13.6,21,1.55},{20,21.4,1.35},t);cam.aim={41,29.3,3};fov=49;break;
 case 2:cam.eye=mix({22.53,24.31,1.6},{25,24.35,1.57},t);cam.aim={24.27f+t*2.35f,27.25,1.49};fov=52;break;
 case 3:cam.eye=mix({26,14,2.34},{36,15,2.67},t);cam.aim={38,27.5,3.3};fov=46;break;
 case 4:cam.eye=mix({84,86,1.7},{76,86,1.72},t);cam.aim={66,79,3.35};fov=54;break;
 case 5:cam.eye=mix({35,24.75,1.69},{42,24.57,1.59},t);cam.aim={46+6*t,27.6,2};fov=57;break;
 case 6:cam.eye=mix({74,15,1.7},{65,16,1.6},t);cam.aim={57,27,3};fov=48;break;
 case 7:cam.eye=mix({25,10,9.4},{19,13,6.2},t);cam.aim={43,28,4};fov=45;break;
 case 8:cam.eye=mix({28,24,1.6},{31,24,1.6},t);cam.aim={29+3*t,27.3,1.54};fov=49;break;
 case 9:cam.eye=mix({18.95,18.65,.65},{22,18.55,.68},t);cam.aim={25+5*t,25,1.27};fov=49;break;
 default:cam.eye={14,24.5,1.7};cam.aim={27,27,2};fov=53;
 }
 cam.front=norm(cam.aim-cam.eye);cam.right=norm(cross(cam.front,{0,0,1}));cam.up=cross(cam.right,cam.front);
 cam.lens=.5f/tanf(.00872664626f*fov);aspect=float(width)/height;
}
bool outOfView(V p){
 V v=p-cam.eye;float d=dot(v,cam.front);
 return d<=0||abs(dot(v,cam.up))*cam.lens>d*.5f||abs(dot(v,cam.right))*cam.lens>d*.5f*aspect;}
V sky(V dir){
 float elev=sat(dir.z);float d=sat(dot(dir,sun));float mu=sq(dir.x-sun.x)+sq(dir.y-sun.y)+sq(dir.z-sun.z);
 float nearH=expf(-elev*6.2f);
 V v=mix(highsky,horizon,nearH);
 v+=glow*((.26f+nearH*.9f)*(.12f+1.18f*powf(d,6)+.72f*powf(d,47)));
 float u=dir.x/(elev+.11f)*2.45f+11,vv=dir.y/(elev+.11f)*3.5f+28;
 float cloud=noise(u,vv)*.44f+noise(u*2.4f+13,vv*2.8f)*.29f+noise(u*5.1f,vv*5.9f)*.15f+noise(u*12,vv*11)*.075f+noise(u*24,vv*26)*.045f;
 float amount=sm(.43f,.76f,cloud)*sm(.002f,.12f,elev);
 V c=mix(highsky*.94f+horizon*.42f+glow*(.65f+d*.62f),highsky*.39f+horizon*.26f+glow*.15f,sm(.45f,.78f,cloud));
 v=mix(v,c,amount);
 if(!blue)v+=V(1,.63,.33)*(expf(-mu*68)*3.4f+expf(-mu*940)*9+sm(.000056f,.00002f,mu)*125)*(1-amount*.96f);
 return mix(v,horizon*.69f+glow*(.14f+.86f*powf(d,6)),1.f*sm(.097f,-.003f,elev));}
V air(V c,float t,V dir,float z){
 float f=expf(-t*(.0053f+.002f*blue)*expf(-max(0.f,z)*.00205f));
 float h=sat(dot(sun,dir));V mist=(horizon*.69f+glow*(.14f+.86f*powf(h,6)));
 return c*f+mist*(1-f)*(.25f+.74f*(1-f));}
V tone(V v){
 auto film=[](float x){x=max(0.f,x);float m=x*(2.51f*x+.03f)/(x*(2.43f*x+.59f)+.14f);
 return powf(sat(m),.4545f);};v=v*exposure*.58f;
 return {film(v.x),film(v.y),film(v.z)};}
struct Layers{
 V c[7];
 void add(Layers b,float m){for(int i=0;i<7;i++)c[i]+=b.c[i]*m;}
 void scale(float m){for(auto&v:c)v=v*m;}
 V sum(){V v;for(auto x:c)v+=x;return v;}
};
int shop(float x){return x<34.45?1:x<50.3?2:x<63.92?3:4;}
V warmth(int i){return i==1?V(1,.48,.17):i==2?V(1,.69,.39):i==3?V(1,.36,.095):V(1,.57,.28);}
V mirror(V d,V n){return d-n*(2*dot(d,n));}
Layers shade(V org,V d,int dep,int seed){
 Layers L;Hit h;V p;uint col;int m;
 for(int k=0;;k++){
 if(!trace(org,d,h)){L.c[0]=pass>=13||(pass==12&&!dep)?evening::sample(d):sky(d);return L;}
 p=org+d*h.ray.far;m=h.geom;col=sampleAt(h);
 if(m!=137||col>>24>=120||k>16)break;
 org=p;}
 V n=normal(h),q=p+n*.001f;float facing=sat(-dot(d,n));
 V a=rgb(col);float r=0;V nr=n;
 bool pane=m==138&&((col&255)==56||(col&255)==66||(col&255)==48);
 bool leaf=m==137||m==117,road=m<=6||m==90||m==100;
 float al=blue?(1+.32f*dark):.08f;
 if(m>=craft::Coal)a=craft::material(m,p,n);else if(m>=140){
 V mat[]={V(.029,.024,.02),V(.32,.19,.085),V(.64,.51,.37),V(.34,.1,.052),V(.05,.18,.148),V(.05),V(.08),V(.23),V(.12,.07,.046),V(.13,.22,.049),V(.06)};
 a=mat[m-140];if(m==Leaves){a=a*(.4+1.5*R(h.prim/2));leaf=true;}
 if(m==Clock){
 float x=p.y-tower.y,y=p.z-14.1f,r=sqrtf(x*x+y*y),ang=atan2f(x,y);
 if(r>1.6)a=mat[3];else if(r<1.47&&!(r>1.21&&cosf(ang*12)>.92)&&!(r<1.22&&abs(y+.35*x)<.076&&x<0)&&!(r<.9&&abs(y-.46*x)<.094&&x>0))L.c[6]=V(3,1.53,.59)*al;}
 if(m==Lantern)L.c[6]=V(1,.43,.11)*al;
 if(m==Lightbulb)L.c[6]=V(16,8,2)*al;
 }
 if(m==125){
 if(dep<3){L.add(shade(p,d,dep+1,seed),.90f);
 float f=.064f+.77f*powf(1-facing,4);
 if(pass>=11){f=.097f+.78f*powf(1-facing,3.2f);float t=noise(p.x*3,p.z*1.6f);
 n=norm(n+V(.008f*(t-.5f),0,.004f*(noise(p.x*1.7,p.z*3)-.5f)));}
 L.scale(1-f);L.add(shade(q,mirror(d,n),dep+1,seed),f);}return L;}
 if(road&&n.z>.91f){
 float u=p.x,v=p.y;float g=noise(u*2,v*2),b=noise(34*u,v*34),w=noise(u*8,v*8);
 float wet=sm(.38,.62,noise(u*.6,v*.8)*.55+g*.34+w*.11);
 if(m==5||m==6){
 float gap=min(abs(frac(u/1.43)-.5f),abs(frac(v/1.25)-.5f));
 a=a*(.26f+.74f*sm(.001,.008,gap))*(.79f+.3f*R(floorf(u/1.43+.5),floorf(v/1.25+.5)));wet*=.55;}
 a=a*((.42f+.58f*b)*(1-.48f*wet));
 float amp=(1-.86f*wet)*(.013f+.038f*b);
 nr=norm(n+V(noise(u*45,v*71)-.5f,noise(u*66+17,v*82)-.5f,0)*amp);
 r=(.056f+.70f*powf(1-facing,4))*(.26f+.74f*wet);
 }else if(m==118||m==119){r=m==118?.3f:.11f;r+=.34f*powf(1-facing,4);}
 else if(m==22||m==45||pane||m==33){
 a={.03,.045,.068};r=.38;
 if(pane){
 auto &a0=original[m];auto k=a0.ix[h.prim];V c=(a0.v[k.a].p+a0.v[k.b].p+a0.v[k.c].p)/3;
 int i=int(roundf((c.x-.47f)*.36f)),j=int((c.z+.25f)/3);
 float y=p.z-floorf((p.z+.04f)/3)*3-1.86f;
 if(R(i,j,4)>.39){
 float shade=sm(.025,.0,y-.85f+R(i,j)*1.25f)*.66f+.34f;
 float curtain=.56f+.18f*sinf(p.x*27)+.26f*sm(.25,.3,frac(p.x*.7f));
 L.c[5]+=mix(V(1,.52,.235),V(.51,.69,1),powf(R(i,j,35),4))*al*(.82f+R(i,j,3)*1.24f)*curtain*shade*(1+.25f*y);r=.1;}}
 if(m==22){
 auto&mesh=original[22];int i=h.prim/2;
 V c=(mesh.v[i*4].p+mesh.v[i*4+2].p)*.5f;
 float x=p.x-c.x,y=p.z-c.z;
 if(R(i,17)>.47f){
 float curtain=abs(x)>.26+.04*sinf(y*4+i)?.34f+.21f*sinf(x*50):1;
 if(y>.48-.85*R(i,23))curtain*=.46+.21*cosf(y*102);
 L.c[5]+=mix(V(1,.47,.16),V(.61,.76,1),sq(R(i,55)))*al*(.64f+R(i,51)*1.6f)*curtain*(1+.28f*y);r=.12;}}}
 float occ=1;
 bool display=pass>=10 && (m==123||m==122||m==124||(p.y>=27.04&&p.z<2.46&&p.y<27.57));
 if(!dep||display){
 V z={R(seed,2)*2-1,R(seed,3)*2-1,R(seed,4)*2-1};
 V e=norm(n+norm(z));Hit o;
 if(trace(q,e,o,display?.36:3)&&!(display&&o.geom==125))occ=display?.08f+.92f*sm(0,.27,o.ray.far):.23f+.77f*sm(0,3,o.ray.far);}
 float lightdot=max(0.f,dot(n,sun));
 V env=ambient*((.62f+.36f*n.z)*occ+(.07f+leaf*.21f));
 if(pass>=13)env=evening::bounce(n)*(.85f*occ+.078f+leaf*.28f);
 if(!blue&&lightdot>0&&!blocked(q,sun))env+=light*lightdot;
 L.c[0]=env*a;
 if(m==Brick||m==Limestone||m==Copper){
 float x=(abs(n.x)>.7?p.y-tower.y:p.x-tower.x);
 L.c[6]+=a*V(1,.56,.22)*al*(.23f+.87f*sq(sinf(x*1.58)))*sm(0,10,p.z)*sm(23,14,p.z);}
 if(m==123&&n.z<-.8)a=a*.3f;
 int id=shop(p.x);V warm=warmth(id)*al;
 if(m>=craft::Coal)craft::finish(m,p,n,d,a,L.c[0],L.c[id],occ);
 if(pass>=14&&m==135&&p.y<26.99f&&p.y>26.05f&&p.z>.724f&&p.z<1.51f&&p.x>22&&p.x<27){
  bool flower=a.x>.44f;V dir=norm(V(.05,1,.46));float thin=abs(dot(dir,n));
  L.c[id]+=warm*a*(flower?.38f:.105f)*(.57f+.65f*thin)*(.67f+.33f*occ);
  L.c[0]+=a*evening::bounce(V(0,0,1))*(flower?.32f:.16f);}
 if(pass==15&&m==122){float h=powf(sat(dot(n,norm(V(-.4,-.55,.72)-d))),36);L.c[0]+=V(.15,.17,.2)*h;}
 if(m==124)L.c[id]+=warm*14;
 if(m>=126&&m<=133)L.c[id]+=a*warm*1.95;
 if(m==93&&n.z<-.5)L.c[6]+=V(9,6,3)*al;
 if(m==102)L.c[0]+=V(6,.04,.001);
 if(p.y>13&&p.y<28&&p.z<9){
 if(m==123||m==122||(p.y>=27.04&&p.z<2.46&&p.y<27.57)){
 if(pass<10){
 float t=sm(.2,2.4,p.z);
 L.c[id]+=a*warm*(.15f+1.47f*t)*(.25f+.75f*occ)*(.94f+.23f*cosf(p.x*6));}
 else{
 bool finish=pass>=11;
 bool stock=m==123 && p.y<27.383f && p.y>27.11f;
 V N=(finish&&stock)?smoothNormal(h,n):n;
 V key=mix(warm,V(1,.72,.45)*al,.47f);
 V acc;
 float fill=(.13f+.23f*sat(N.z+.42f)+.12f*sat(-N.y))*(.24f+.76f*occ);
 if(finish){
 float gray=dot(a,{.25,.62,.13});a=mix(a,V(gray),stock?.12f:.16f);
 float grain=noise(p.x*32+p.y*20,p.z*650)*.13f+noise(p.x*10,p.z*120)*.18f;
 if(!stock)a=a*(.77f+grain);
 if(m==123&&p.y>27.38)a=a*.57f;
 }
 acc+=a*key*fill;
 for(auto fixture:spots){
 if(abs(fixture.x-p.x)>1.7)continue;
 V lamp=fixture+V(.114f*(R(seed,7)-.5f),.094f*(R(seed,9)-.5f),0);
 V v=lamp-q;float dist=len(v);V wi=v/dist;
 float e=sat(dot(N,wi));if(e<.001f||wi.z<0)continue;
 if(blocked(q,wi,dist-.003f))continue;
 float strength=(.26f+.74f*wi.z)*.52f/(.052f+dist*dist);
 V brdf=a*e;
 if(finish){float sheen=powf(sat(dot(norm(wi-d),N)),stock?96:27);
 brdf+=V(sheen*(stock?.87f:.105f));}
 acc+=brdf*key*strength;
 }
 // Diffuse return from the front edge of the adjacent shelf.
 if(m==123){
 float edge=.5f+.5f*cosf((p.z-.99f)*10.74f);
 float facing=sat(dot(N,norm(V(.6f*sinf(5*p.x),-1,.4))));
 acc+=key*a*(.14f+.47f*edge)*facing*occ;
 if(finish&&stock){
 float edgeHighlight=powf(sat(dot(N,norm(V(-.86,-1,.28)-d))),86);
 acc+=key*occ*(.19f*edgeHighlight+.084f*powf(1-sat(-dot(N,d)),3));
 }}
 L.c[id]+=acc;
 }}
 if(p.y<26.97)for(auto l:windows){
 V v=l.pos-p;v.x*=.73f;float r2=dot(v,v);
 if(r2>118)continue;
 float dd=1/sqrtf(.1f+r2);float cosNL=max(.0f,dot(n,v)*dd);
 if(cosNL>0){
 V vv=l.pos-q;float dist=len(vv);
 if(!dep&&blocked(q,vv/dist,dist-.02f))continue;
 float e=al*5.f*min(3.f,l.w)*cosNL*max(.18f,v.y*dd)/(r2+1.35f);
 L.c[shop(l.pos.x)]+=warmth(shop(l.pos.x))*a*e;}}
 }
 for(auto l:fixtures){
 V v=l.pos-q;float d2=dot(v,v);if(d2>245||v.z<0)continue;
 float dd=sqrtf(d2);V u=v/dd;float k=max(0.f,dot(n,u));
 float glint=road?powf(sat(dot(mirror(d,nr),u)),330)*.88f:0;
 if((k>0||glint>.001)&&!blocked(q,u,dd-.05f))L.c[6]+=V(1,.73,.43)*al*(a*k+V(glint))*(93*sq(u.z)/(d2+2));}
 if(r>0&&dep<2){
 mirrorRays++;V refl=mirror(d,nr);
 L.scale(1-r);L.add(shade(q,refl,dep+1,seed),r);}
 float dist=len(p-org);
 if(!dep)for(auto l:fixtures){
 V v=l.pos-org;float t=dot(v,d);if(t<0||t>dist+.25f)continue;
 float r2=dot(v-d*t,v-d*t);
 if(r2<7)L.c[6]+=V(1,.74,.43)*al*(.032f/(r2+.042f)*expf(-r2*.66f)+9.f*expf(-r2*120));}
 if(pass>=13){
 float lo=expf(-max(p.z,0.f)*.127f);
 float fog=1-expf(-dist*(.0021f+.0039f*lo));
 V m=evening::sample(norm({d.x,d.y,.072f}));
 L.scale(1-fog);L.c[0]+=m*(fog*(.12f+.57f*fog));return L;}
 L.scale(expf(-dist*(.0053f+.002f*blue)));
 L.c[0]+=air(V(),dist,d,p.z);return L;
}
V radiance(V p,V d,int dep,int seed){return shade(p,d,dep,seed).sum();}
