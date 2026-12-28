#include "grid.h"
const char* materials[]={"Weathered cedar","Split slate","Patinated copper","Indigo weave","Beach sand","Red clay"};
const char* labels[]={"Dry","Rain","Pressure","Released","Drained","Dry again"};
#include "panel.h"
struct State{float skin,pore,depth;};
struct Field{V c;float h,seal,bead,grain;};
vector<Field> base(N*N);
const float PI=3.14159265f;
float frac(float x){return x-floorf(x);}
float band(float x,float a,float b){return 1-smooth(a,b,abs(x));}
float relief(float x,float y){
 float r=hypotf(x,y),a=atan2f(y,x);
 float k=remainderf(a,2*PI/6);
 float u=r*cosf(k),v=r*sinf(k);
 float petal=hypotf((u-.015f)/.010f,v/.0053f);
 float rim=band(r-.032,.00085,.0016);
 float emblem=max(band(r-.0277,.00047,.0009),max(band(r,.0029,.0038),smooth(1.05,.81,petal)));
 float gap=band(v,.00031,.0008)*smooth(.009,.015,u)*smooth(.023,.021,u);
 return max(rim,emblem*(1-gap))-.14f*band(r-.0344,.0003,.0011);
}
float droplet(float x,float z,float cell,int seed){
 int i=floorf(x/cell),j=floorf(z/cell);
 float q=rnd(i,j,seed);if(q<.58)return 0;
 float a=frac(x/cell)-.31-.38*rnd(i,j,seed+1),b=frac(z/cell)-.31-.38*rnd(i,j,seed+2);
 float rad=.065+.228*sq((q-.58f)/.42f);
 return rad*cell*sqrtf(sat(1-(a*a+1.13f*b*b)/sq(rad)));
}
void make(int m){
#pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 float x=world(i),y=world(j),z=y+.17*x;
 float a=fb(x,y,.055,9,6),b=fb(x,y,.011,47,5,.63),f=fb(x,y,.0015,71,4,.74),n=fb(x,y,.00045,16,3,.7);
 V c;float h=0;
 if(m==0){
 float knot=hypotf((x+.038f)*.68f,z-.016f);
 float u=z+.0019f*a+.014f*expf(-sq(knot/.016f))+.000085f*f;
 float g=fb(x*.075,u,.0038,22,5,.62),fiber=fb(x*.065,u,.00071,84,4,.77);
 float ring=powf(.5+.5*sinf(1220*u+4*g+.9*a),5);
 float split=band(u+.014+.00042*g,.00011,.00041)*smooth(-.066,.01,x);
 float knotMask=smooth(.009,.003,knot);
 c=mix({93,44,20},{219,153,88},sat(.67+g*.52+fiber*.6+.15*a-.44*ring));
 c=mix(c,{59,29,19},sat(knotMask+.86*split));
 c=c*(1+.16*f+.1*n);
 h=.00095*g+.00037*fiber+.00013*f-.00019*ring-.0011*split-.0008*knotMask;
 }else if(m==1){
 float q=fb(.68*x,1.4*z,.039,51,6)+.34*a;
 float seam=abs(.48*a+.65*b+z*15-.04);
 float vein=band(seam,.018,.057);
 float layers=floorf(7*q+.21*b);
 c=mix({32,44,55},{125,146,153},sat(.47+.42*a+.45*q+.29*b+.31*f));
 c=mix(c,{210,208,178},.78*vein);
 h=.00055*layers+.0013*a+.00036*b+.00018*f+.00014*n+.00011*vein;
 }else if(m==2){
 float pat=smooth(.035,.29,a*.84+b*.52+f*.36+n*.15);
 float u=x+.041,y0=y-.017,rad=hypotf(u,y0);
 float score=powf(.5+.5*cosf(rad*4800+f*.66),14);
 float ham=fb(x,y,.0077,81,4);
 float pit=smooth(.44,.69,b*.69+f*.72);
 c=mix(V{203,109,59}*(.89+.29*ham+.46*a-.43*score),mix({29,70,55},{77,181,151},sat(.47+b+.8*f)),pat);
 c=c*(1-.48*pit+.17*n);
 h=.00072*ham+.00005*f+.000085*pat-.00045*pit-.000018*score;
 }else if(m==3){
 float u=(x-.28*y+.00073*a)/.0018f,w=(y+.28*x+.00042*b)/.0018f;
 float v1=cosf(PI*u),v2=cosf(PI*w),cross=cosf(2*PI*(u+w)*1.73+.3*f);
 float top1=.00036*abs(v1)+.00015*v1*v2,top2=.00036*abs(v2)-.00015*v1*v2;
 float dye=smooth(.0014,.00105,abs(remainderf(y+.28*x+.057f,.092f)));
 c=mix(top1>top2?V{34,71,105}:V{66,102,144},{218,189,131},dye);
 float fold=expf(-sq((z-.026+.007*a)/.008f));
 c=c*(.83+.14*cross+.21*a+.22*f+.28*n);
 h=max(top1,top2)+.00005*f+.000028*n+.00011*b+.0037*fold+.0019*a;
 }else if(m==4){
 float u=x/.00069f,w=y/.00069f,d=3,shade=0;
 for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){
 int ix=floorf(u)+dx,iy=floorf(w)+dy;
 float r=sq(u-ix-rnd(ix,iy,26))+sq(w-iy-rnd(ix,iy,33));
 if(r<d){d=r;shade=rnd(ix,iy,19);}
 }
 float grit=sqrtf(sat(1-2.3*d));
 c=mix({113,69,28},{243,205,138},sat(.19+.79*shade+.28*f+.27*a));
 if(shade<.084)c={64,48,39};
 c=c*(.73+.36*grit+.14*n);
 h=.003*a+.00093*b+.00048*grit+.00022*f+.00015*n;
 }else{
 float u=(x+.003*b+.00044*f)/.036f,w=(y+.003*a+.0008*b)/.036f,d=4,e=4;
 for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){
 int ix=floorf(u)+dx,iy=floorf(w)+dy;
 float r=sq(u-ix-rnd(ix,iy,96))+sq(w-iy-rnd(ix,iy,25));
 if(r<d){e=d;d=r;}else if(r<e)e=r;
 }
 float crack=smooth(.068,.006,sqrtf(e)-sqrtf(d))*smooth(-.36,.14,a+.04);
 c=mix({120,52,30},{216,118,71},sat(.53+.5*a+.36*b+.26*f+.18*n))*(1-.59*crack);
 h=.0019*a+.00087*b+.00022*f+.000091*n-.0013*crack;
 }
 float bead=droplet(x,y,.012,57)+droplet(x,y,.0042,71)+droplet(x,y,.0018,88);
 base[j*N+i]={c,h,relief(x,y),bead,n};
 }}
void bake(Surface& dest,int m,State state){
 auto &p=dest.p;
 float moisture=state.pore,film=state.skin,depth=state.depth;
#pragma omp parallel for
 for(int k=0;k<N*N;k++){
 auto &f=base[k];float imprint=f.seal*depth;
 float wet=sat(moisture+film*.43f);
 float drop=film*f.bead;
 p[k].h=f.h*(1-.6f*sat(imprint))-.00265f*imprint+drop;
 p[k].c=f.c*(1-.38*wet-.21*sat(imprint)+.035*f.grain);
 }
#pragma omp parallel for
 for(int j=0;j<N;j++)for(int i=0;i<N;i++){
 int k=j*N+i;auto &q=p[k];
 float x=world(i),z=world(j);
 float dx=(p[k-(i>0)].h-p[k+(i<N-1)].h)*.5f/ds;
 float dz=(p[k-(j>0)*N].h-p[k+(j<N-1)*N].h)*.5f/ds;
 float l=1/sqrtf(1+dx*dx+dz*dz),nd=sat((-.761f*dx+.34f*dz+.552f)*l);
 float oc=0,cast=0;
 for(int n=1;n<=32;n*=2){
 float dh=(p[min(N-1,j+n/2)*N+max(0,i-n)].h-q.h)/(ds*n);
 cast=max(cast,smooth(.45,.95,dh));
 oc+=.068f*sat(dh)+.052f*sat((p[j*N+min(N-1,i+n)].h-q.h)/(ds*n));
 }
 float sun=(1-cast)*nd,sky=(1-oc)*(.55+.45*l);
 V c=q.c;
 c={c.r*(.50f*sky+1.16f*sun),c.g*(.56f*sky+1.04f*sun),c.b*(.72f*sky+.88f*sun)};
 float glint=powf(sat(l*(-.48*dx-.11*dz+.87)),46);
 float filmAt=sat(film*(base[k].bead>0?.99:.40)+.1*moisture);
 float metallic=m==2?sat((q.c.r-q.c.g)/80):0;
 float env=smooth(.007,.014,abs(z-.46*x+.022*dx+.06*dz-.003));
 float reflection=.21*filmAt+.31*metallic;
 c=mix(c,mix({58,83,105},{211,227,242},1-env),reflection);
 c=c+V{252,229,184}*(glint*(.08+filmAt*1.7+metallic*.69)*(1-cast));
 if(base[k].bead>.00001&&film>.01)c=c+V{135,183,226}*(film*(.37*sat(dz)+.17*(1-l)));
 q.c=c*(1-.41*sq(x/D)-.33*sq(z/D));
 }}
int main(int argc,char**argv){
 State states[6][4][6];
 for(auto &a:states)for(auto &b:a)for(auto &s:b)if(!(cin>>s.skin>>s.pore>>s.depth))return 1;
 int m=atoi(argv[1]);vector<RGB> pixels(W*H*2);vector<Surface> stage(6);
 for(int lens=0;lens<2;lens++){
 D=lens?.046f:.20f;ds=1.36f*D/N;make(m);
 for(int branch=3;branch>=0;branch--){
 for(int t=0;t<6;t++){
 bool reused=false;
 for(int earlier=0;earlier<t;earlier++){
 auto x=states[m][branch][earlier],y=states[m][branch][t];
 if(x.depth==y.depth&&x.pore==y.pore&&x.skin==y.skin){stage[t]=stage[earlier];reused=true;break;}
 }
 if(!reused)bake(stage[t],m,states[m][branch][t]);
 render(pixels.data(),2*W,stage[t],stage[t],0,.55);
 save("still/"+to_string(m)+to_string(lens)+to_string(branch)+to_string(t)+".webp",pixels.data(),W,H,W*2);
 }}
 if(!lens&&argc>2){
 for(int k=0;k<frames;k++){
 int t=k/40;float f=smooth(0,14,k%40);
 float cam=k/(frames-1.f);
 render(pixels.data(),2*W,stage[0],stage[0],0,cam);
 render(pixels.data()+W,2*W,stage[max(0,t-1)],stage[t],f,cam);
 movie(m,k,pixels.data(),t);
 }}
 }}
