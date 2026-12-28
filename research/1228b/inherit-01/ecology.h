constexpr int M=144,S=M*M,K=4,T=60;
constexpr float dx=.09f;
struct Plot{float b[K],seed[K],litter,grazed;};
struct Site{float x,z,water,light,grass,bank,patch,gully,rise;};
Site soil[S];
vector<Plot> states[2];
float seconds(int j){return j/float(T);}
float trough(float x){return -.14+.41*sinf(x*1.65f+.24f)+.084*sinf(x*3.3f);}
float channel(float x,float z){return smooth(.52,.11,abs(z-trough(x))+.125f*fb(x,z,.28,711,3));}
float bell(float a){return expf(-a*a);}
float season(int t){return bell((t-14)/12.f)+.99*bell((t-60)/9.f);}
float sunny(float x,float z){return .34+.66*smooth(-.16,.17,fb(x+3,z,3.7,75,5)+.22*fb(x,z,.87,35,3)+.09);}
float mound(float x,float z){return .106*fb(x,z,2,26,5)+.034*fb(x,z,.56,29,4)+.044*z;}
void sites(){
 for(int i=0;i<S;i++){
 int a=i%M,j=i/M;
 float x=(a-72+.98f*(rnd(i,14)-.5f))*dx,z=(j-72+.98f*(rnd(i,39)-.5f))*dx;
 float w=sat(.52+.74*fb(x,z,3.64,81,4)+.38*fb(x,z,.89,19,4));
 float grass=sat(.49+.9*fb(x,z,1.43,27,4)),bank=sat(.45+1.1*fb(x,z,1.05,90,4)),patch=sat(.41+1.14*fb(x,z,1.72,128,4));
 soil[i]={x,z,w,sunny(x,z),grass,bank,patch,channel(x,z),mound(x,z)};}}
void update(vector<Plot>&out,int mask){
 out.assign((T+1)*S,{});
 bool compete=mask&1,graze=mask&2,spread=mask&4;
 for(int i=0;i<S;i++){
 auto&p=out[i];auto s=soil[i];
 p.b[0]=.21+.36*s.grass;
 p.b[1]=.055+.28*s.water*sq(s.bank);
 p.b[2]=.015+.34*sq(s.bank)*s.light;
 p.b[3]=.018+.38*sq(s.patch);
 for(int a=0;a<K;a++)p.seed[a]=p.b[a]*.35f;
 }
 for(int t=1;t<=T;t++){
 Plot *last=&out[(t-1)*S],*now=last+S;
 float spring=season(t),autumn=bell((t-41)/6.f),germ=smooth(47,54,t);
 for(int i=0;i<S;i++){
 auto s=soil[i];auto &b=last[i],&p=now[i];
 float herbivore=graze?.74f*s.gully*bell((t-22.f-1.25*s.x)/1.37f):0;
 float n[K]={};float pressure=0;
 for(int step:{-1,1,-M,M}){
 int j=i+step;if(j<0||j>=S||abs(j%M-i%M)>1)j=i;
 for(int a=0;a<K;a++)n[a]+=.25*last[j].b[a];}
 for(int a=0;a<K;a++)pressure+=.68*b.b[a]+.32*n[a];
 float access=sat(1-pressure);
 float quality[]={.5f+.72f*s.grass,.2f+1.26f*s.water,.21f+.66f*s.light+.51f*s.bank,.33f+1.15f*s.patch};
 p.litter=b.litter*(.973-.052*s.water);
 p.grazed=b.grazed*.954+herbivore*.63;
 for(int a=0;a<K;a++){
 float own=b.b[a],capacity=compete?pressure:own;
 float vitality=quality[a]*(1-.28*b.litter)*(.61+.49*s.light);
 float growth=(.037+.117*spring)*own*(vitality-capacity);
 float die=(.008+.141*autumn)*own;
 float bite=herbivore*(a==0?1:a==1?.73f:a==2?.47f:.36f)*own;
 float recruit=germ*.31*b.seed[a]*(compete?access:1-own)*quality[a];
 p.b[a]=clamp(own+growth-die-bite+recruit,0.f,1.f);
 p.seed[a]=b.seed[a]*(1-.036f-.30f*germ);
 p.litter+=die*.84+bite*.15;
 }}
 // Four simultaneous deposition pulses. Without transport all kernels fall locally.
 if(t>=30&&t<=33)for(int i=0;i<S;i++)for(int a=0;a<K;a++){
 float seed=last[i].b[a]*(a>=2?.58f:.15f);
 int tx=i%M+int(rnd(i,a+7*t)*8)-1,tz=i/M+int(rnd(i,a+11*t)*7)-3;
 int j=clamp(tz,0,M-1)*M+clamp(tx,0,M-1);
 now[i].seed[a]+=seed*(spread?.23f:1.f);if(spread)now[j].seed[a]+=seed*.77f;
 }
 }}
